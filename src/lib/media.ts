import type { CategoryId } from '../types/deal';

/**
 * High-resolution (1376x768) flagship brand feature covers.
 * Brand-specific covers (Woolworths, Coles, Temu, Uber, Wolt, Grill'd, Australia Zoo, etc.)
 * are only assigned to their matching brand — never leaked into generic category fallback pools.
 */
export const BRAND_FEATURE_COVERS: Record<string, string> = {
  'aliexpress-student-discount-code': '/images/deals/brand-aliexpress.jpg',
  zalando: '/images/deals/brand-zalando.jpg',
  'canva-student-discount-code': '/images/deals/brand-canva.jpg',
  'hm-student-discount-code': '/images/deals/brand-hm.jpg',
  'uber-eats': '/images/deals/brand-ubereats.jpg',
  'asos-student-discount-code': '/images/deals/brand-asos.jpg',
  'australia-zoo': '/images/deals/brand-australia-zoo.jpg',
  'decathlon-student-discount': '/images/deals/brand-decathlon.jpg',
  'event-cinemas-student-discount': '/images/deals/brand-event-cinemas.jpg',
  'asus-student-discount': '/images/deals/brand-asus.jpg',
  'temu-student-discount-code': '/images/feat-temu-shopping.jpg',
  uber: '/images/feat-uber-rides.jpg',
  'wolt-student-discount': '/images/feat-wolt-delivery.jpg',
  'coles-student-discount-code': '/images/feat-coles-groceries.jpg',
  woolworths: '/images/feat-woolworths-groceries.jpg',
  'woolworths-student-discount': '/images/feat-woolworths-groceries.jpg',
  'grilld-student-discount': '/images/hero-grilld.jpg',
  'anytime-fitness-maroochydore': '/images/deals/brand-anytime-fitness.jpg',
  'subway-australia': '/images/deals/brand-subway.jpg',
  'grammarly-student-discount': '/images/deals/brand-grammarly.jpg',
  'emirates-student-discount': '/images/deals/brand-emirates.jpg',
};

/**
 * Legacy low-resolution or mismatched cover URLs that may still exist in Supabase,
 * localStorage overrides, or older seed records. When encountered, we automatically
 * upgrade them to high-resolution brand/niche-matched covers.
 */
const LEGACY_LOW_RES_COVERS = new Set<string>([
  '/images/blog-asus.avif',
  '/images/blog-budget.avif',
  '/images/blog-christmas.avif',
  '/images/blog-clothing.avif',
  '/images/blog-earn.avif',
  '/images/blog-europe.avif',
  '/images/blog-events.avif',
  '/images/blog-grocery.avif',
  '/images/blog-gym.avif',
  '/images/card-event.png',
  '/images/card-temu.png',
  '/images/card-uber.png',
  '/images/card-wolt.png',
  '/images/local-asus-cover.png',
  '/images/local-auszoo-cover.jpg',
  '/images/local-cinebuzz-cover.jpg',
  '/images/local-decathlon-cover.jpg',
  '/images/why-wow-deals.jpg',
  '/images/feat-creative-tech.jpg',
  '/images/feat-fashion-boutique.jpg',
  '/images/feat-fashion-streetwear.jpg',
  '/images/feat-food-cafe.jpg',
  '/images/feat-food-delivery.jpg',
  '/images/feat-health-beauty.jpg',
  '/images/feat-health-fitness.jpg',
  '/images/feat-travel-flights.jpg',
  '/images/country-au.jpg',
  '/images/country-ca.jpg',
  '/images/country-dk.jpg',
  '/images/country-es.jpg',
  '/images/country-fr.jpg',
  '/images/country-nz.jpg',
  '/images/country-uk.jpg',
  '/images/country-us.jpg',
]);

/**
 * Clean, unbranded 1376x768 category fallback pools — strictly on-topic per category.
 */
const CATEGORY_COVER_POOLS: Record<string, string[]> = {
  fashion: [
    '/images/deals/niche-womens-fashion.jpg',
    '/images/deals/brand-hm.jpg',
    '/images/deals/brand-zalando.jpg',
    '/images/deals/niche-mens-fashion.jpg',
    '/images/deals/niche-footwear-sneakers.jpg',
    '/images/deals/niche-surf-streetwear.jpg',
    '/images/deals/niche-luxury-fashion.jpg',
    '/images/deals/niche-accessories-jewellery.jpg',
  ],
  'food-drink': [
    '/images/deals/niche-fastfood-burgers.jpg',
    '/images/deals/niche-cafe-coffee.jpg',
    '/images/deals/brand-ubereats.jpg',
    '/images/deals/niche-pizza.jpg',
    '/images/deals/niche-asian-dining.jpg',
    '/images/deals/niche-groceries-mealkits.jpg',
    '/images/deals/niche-bars-bistro.jpg',
    '/images/deals/brand-subway.jpg',
  ],
  entertainment: [
    '/images/deals/niche-software-coding.jpg',
    '/images/deals/brand-asus.jpg',
    '/images/deals/niche-gaming-streaming.jpg',
    '/images/deals/niche-mobile-audio.jpg',
    '/images/deals/brand-event-cinemas.jpg',
    '/images/deals/niche-attractions-adventure.jpg',
    '/images/deals/niche-books-stationery.jpg',
    '/images/deals/niche-online-retail.jpg',
  ],
  'health-fitness': [
    '/images/deals/niche-activewear-running.jpg',
    '/images/deals/brand-anytime-fitness.jpg',
    '/images/deals/niche-skincare-beauty.jpg',
    '/images/deals/niche-makeup-haircare.jpg',
    '/images/deals/niche-supplements-nutrition.jpg',
    '/images/deals/niche-eyewear-optical.jpg',
    '/images/deals/niche-cycling.jpg',
    '/images/deals/brand-decathlon.jpg',
  ],
  'student-travel': [
    '/images/deals/brand-emirates.jpg',
    '/images/deals/niche-hotels-hostels.jpg',
    '/images/deals/niche-tours-backpacking.jpg',
    '/images/deals/niche-rides-carrental.jpg',
    '/images/deals/niche-student-accommodation.jpg',
  ],
};

/**
 * Brand & niche matcher returning an ordered list of 1376x768 covers that genuinely
 * represent what the brand sells — catching brands even when their raw catalog tag is generic.
 */
function pickNicheCovers(input: {
  slug: string;
  brand?: string;
  title?: string;
  tags?: string[];
  category?: CategoryId | string;
}): string[] | undefined {
  const brandSlug = `${input.slug} ${input.brand ?? ''} ${input.title ?? ''}`.toLowerCase();
  const tagText = (input.tags ?? []).join(' ').toLowerCase();
  const all = `${brandSlug} ${tagText}`;

  // 1. Specific brand & product overrides (checked BEFORE broad tags so false-positive tags like
  //    "mcafee" -> cafe or "ted-baker" -> baker or "aldi" -> fashion are always fixed!)

  // Cybersecurity, software, web hosting, VPN, AI, domains, productivity
  if (
    /(mcafee|norton|kaspersky|nordvpn|expressvpn|surfshark|atlas-vpn|vpn|antivirus|siteground|bluehost|namecheap|wp-engine|crazy-domains|perfmatters|wix|squarespace|shopify|autodesk|adobe|microsoft|canva|grammarly|fiverr|chegg|rosetta-stone|skillshare|coursera|udemy|notion|dropbox|1password|lastpass|hostinger|godaddy|digitalocean|github)/.test(
      brandSlug,
    )
  ) {
    if (/(grammarly|chegg|rosetta-stone|skillshare|coursera|udemy)/.test(brandSlug)) {
      return ['/images/deals/brand-grammarly.jpg', '/images/deals/niche-books-stationery.jpg', '/images/deals/niche-software-coding.jpg'];
    }
    return ['/images/deals/niche-software-coding.jpg', '/images/deals/brand-canva.jpg', '/images/deals/brand-asus.jpg'];
  }

  // Laptops, computers, electronics stores
  if (
    /(apple|samsung|dell|lenovo|acer|hp\b|asus|razer|msi\b|logitech|becextech|jb-hi-fi|best-buy|harvey-norman|officeworks|xiaomi|surface|alienware|corsair|gigabyte|intel|amd\b|newegg|micro-center|currys|ebuyer)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/brand-asus.jpg', '/images/deals/niche-mobile-audio.jpg', '/images/deals/niche-software-coding.jpg'];
  }

  // Cameras & drones
  if (/(dji|camera-house|canon|nikon|sony-camera|gopro|insta360|fujifilm|jessops|teds-camera|photography|drone)/.test(brandSlug)) {
    return ['/images/deals/niche-cameras-drones.jpg', '/images/deals/niche-mobile-audio.jpg'];
  }

  // Telecom, smartphones, headphones, phone cases & tech accessories
  if (
    /(optus|telstra|vodafone|amaysim|verizon|at&t|atandt|t-mobile|three\b|o2\b|belkin|casetify|otterbox|mous|dbrand|bose|beats|sennheiser|jbl|skullcandy|anker|ugreen|sonos|marshall|garmin|suunto|fitbit|whoop|tomtom)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-mobile-audio.jpg', '/images/deals/brand-asus.jpg'];
  }

  // Gaming, streaming, music & entertainment subscriptions
  if (
    /(netflix|disney|hulu|paramount|stan\b|binge|spotify|deezer|tidal|audible|ozgameshop|zavvi|playstation|xbox|nintendo|steam|epic-games|ubisoft|ea-sports|eb-games|gamestop|green-man-gaming|cdkeys|humble-bundle|fanatical|zager-guitars|guitar|music)/.test(
      brandSlug,
    )
  ) {
    if (/(spotify|deezer|tidal|zager-guitars|guitar|music)/.test(brandSlug)) {
      return ['/images/deals/niche-live-events.jpg', '/images/deals/niche-mobile-audio.jpg', '/images/deals/niche-gaming-streaming.jpg'];
    }
    return ['/images/deals/niche-gaming-streaming.jpg', '/images/deals/brand-event-cinemas.jpg'];
  }

  // Books, textbooks & stationery
  if (/(booktopia|book-depository|angus-robertson|dymocks|waterstones|barnes|scholastic|textbook|typo|staples|kikki|moleskine|paperchase|curio-press|audible)/.test(brandSlug)) {
    return ['/images/deals/niche-books-stationery.jpg', '/images/deals/brand-grammarly.jpg'];
  }

  // Cinemas & movie theatres
  if (/(cinema|cinebuzz|hoyts|village-cinema|dendy|palace-cinema|vue\b|odeon|cineworld|amc-theatres|regal-cinema|imax|movie)/.test(brandSlug)) {
    return ['/images/deals/brand-event-cinemas.jpg', '/images/deals/niche-live-events.jpg'];
  }

  // Live events, concerts, tickets & festivals
  if (/(stubhub|ticketek|ticketmaster|moshtix|oztix|eventbrite|upw|o-week|festival|concert|live-music|gig|comedy)/.test(brandSlug)) {
    return ['/images/deals/niche-live-events.jpg', '/images/deals/niche-attractions-adventure.jpg'];
  }

  // Wildlife parks, theme parks, skydiving, bowling & attractions
  if (/(australia-zoo|taronga|sea-life|seaworld|dreamworld|movie-world|wet-n-wild|aussie-world|skydive|adrenaline|madame-tussauds|bowling|laser|escape-room|trampoline|bounce|go-kart|aqua-park|theme-park|attraction|zoo)/.test(brandSlug)) {
    return ['/images/deals/niche-attractions-adventure.jpg', '/images/deals/niche-tours-backpacking.jpg'];
  }

  // Student accommodation & rentals
  if (/(scape|varsity|iglu|unilodge|urbanest|student-one|accommodation|student-living|student-housing|dorm)/.test(brandSlug)) {
    return ['/images/deals/niche-student-accommodation.jpg', '/images/deals/niche-hotels-hostels.jpg'];
  }

  // Homeware, bedding, mattresses, kitchenware, flowers, gifts & general department stores
  if (
    /(adairs|koala-mattress|nectar-sleep|emma-sleep|eva-mattress|casper|west-elm|wayfair|ikea|pottery-barn|bed-bath|sheridan|linen-house|the-home-depot|bunnings|kitchen-warehouse|bodum|hydro-flask|stanley|yeti|calyx-flowers|interflora|moonpig|bockers|identity-direct|mr-toys|toyworld|stickeryou|costumes|lovehoney|adultshop|heaven-gifts|costway|50five|ancestry|circledna|bugaboo)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-homeware-bedding.jpg', '/images/deals/niche-online-retail.jpg'];
  }

  if (/(amazon|target|walmart|kmart|big-w|catch|ebay|dhgate|bobshop|cudo|groupon|scoopon|debenhams|john-lewis|argos|myer|david-jones)/.test(brandSlug)) {
    return ['/images/deals/niche-online-retail.jpg', '/images/deals/brand-aliexpress.jpg'];
  }

  // Eyewear, glasses & contact lenses
  if (/(clearly|smartbuyglasses|quicklens|specsavers|opsm|bailey-nelson|oscar-wylee|banbe|feelgoodcontacts|glasseslit|mojoglasses|overnightglasses|vision-direct|sunglass|eyewear|ray-ban|oakley|le-specs|quay)/.test(brandSlug)) {
    return ['/images/deals/niche-eyewear-optical.jpg', '/images/deals/niche-accessories-jewellery.jpg'];
  }

  // Cycling & bikes
  if (/(probikekit|reid-cycles|chain-reaction|wiggle|99-bikes|trek|specialized|rapha|proviz|bike|cycling|cycle|skatepro)/.test(brandSlug)) {
    return ['/images/deals/niche-cycling.jpg', '/images/deals/brand-decathlon.jpg'];
  }

  // Gyms & fitness clubs
  if (/(anytime-fitness|fitness-first|goodlife|snap-fitness|plus-fitness|jetts|f45|barrys|orangetheory|puregym|planet-fitness|gym\b|pilates|yoga-studio|crossfit|boxing)/.test(brandSlug)) {
    return ['/images/deals/brand-anytime-fitness.jpg', '/images/deals/niche-activewear-running.jpg'];
  }

  // Protein, supplements & sports nutrition
  if (
    /(myprotein|bulksupplements|bulk-supplements|180-nutrition|muscle-nation|la-muscle|lamuscle|cellucor|optimum-nutrition|ghost-lifestyle|maxinutrition|nutrition-warehouse|elite-supps|ehplabs|the-lady-shake|the-man-shake|healthexpress|healthpost|comvita|protein|supplement|vitamin|nutrition|gat-sports)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-supplements-nutrition.jpg', '/images/deals/niche-activewear-running.jpg'];
  }

  // Makeup, haircare, fragrance, tanning & cosmetics
  if (
    /(sephora|mecca|benefit-cosmetics|armani-beauty|bobbi-brown|beauty-bay|lookfantastic|ry-recreate|ghd|dyson|olaplex|kerastase|bondi-sands|elfcosmetics|kiko|mcobeauty|nude-by-nature|tarte|maelys|fragrancedirect|long-lashes|modelco|shavershop|bellabox|beautyaffairs|beauty-store-depot|beautytheshop|ontrendbeauty|redefiningbeauty|cosmetic|makeup|hair|salon|barber|lash|fragrance|perfume)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-makeup-haircare.jpg', '/images/deals/niche-skincare-beauty.jpg'];
  }

  // Skincare, pharmacy, dental & clean beauty
  if (
    /(adore-beauty|111skin|allies-of-skin|clarins|cosme-de|credo-beauty|dopeskin|dr-hauschka|dermatica|biotherm|burts-bees|boniik|cocunat|farmacy-beauty|foreo|kiehls|revive-skincare|rituals|the-body-shop|airyday|alteya|blancsom|bondi-smile|oral-b|priceline|chemist-warehouse|boots\b|superdrug|skincare|skin|beauty|pharmacy|dental|clinique|aesop|ordinary)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-skincare-beauty.jpg', '/images/deals/niche-makeup-haircare.jpg'];
  }

  // Activewear & sports retailers
  if (
    /(athleta|brooks-running|doyoueven|elite-sports|gymshark|hoka|insport|intersport|jd-sports|lorna-jane|mode-sportif|onsport|reebok|shefit|sportsdirect|sweaty-betty|trsports|lululemon|under-armour|asics|new-balance|puma|adidas|nike|rebel-sport|activewear|sportswear|running|athletic)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-activewear-running.jpg', '/images/deals/niche-footwear-sneakers.jpg', '/images/deals/brand-decathlon.jpg'];
  }

  // Groceries, supermarkets & meal kits
  if (
    /(marley-spoon|hellofresh|dinnerly|everyplate|youfoodz|muscle-meals|my-muscle-chef|coles|woolworths|aldi|iga\b|7-eleven|instacart|tesco|sainsbury|waitrose|ocado|trader-joes|maggiebeer|grocer|meal-kit|supermarket)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-groceries-mealkits.jpg', '/images/deals/brand-ubereats.jpg'];
  }

  // Food delivery apps
  if (/(uber-eats|deliveroo|doordash|menulog|just-eat|grubhub|wolt|foodpanda|postmates|seamless|delivery)/.test(brandSlug)) {
    return ['/images/deals/brand-ubereats.jpg', '/images/deals/niche-fastfood-burgers.jpg', '/images/deals/niche-pizza.jpg'];
  }

  // Pizza
  if (/(domino|pizza-hut|crust-pizza|papa-john|little-caesars|pizza|pizzeria|italian)/.test(brandSlug)) {
    return ['/images/deals/niche-pizza.jpg', '/images/deals/brand-ubereats.jpg'];
  }

  // Asian, Mexican & noodle dining
  if (/(thai|sushi|ramen|noodle|dumpling|poke|gyg|guzman|taco-bell|zambrero|mad-mex|wok|curry|indian|vietnamese|banh-mi|korean|japanese|chinese|bento)/.test(brandSlug)) {
    return ['/images/deals/niche-asian-dining.jpg', '/images/deals/brand-ubereats.jpg'];
  }

  // Sandwiches, subs & fast food burgers / chicken
  if (/(subway|sandwich|bagel|wrap)/.test(brandSlug)) {
    return ['/images/deals/brand-subway.jpg', '/images/deals/niche-cafe-coffee.jpg'];
  }
  if (/(kfc|mcdonald|burger-king|hungry-jack|nandos|grilld|bettys-burger|oporto|red-rooster|five-guys|shake-shack|wendys|chick-fil-a|chipotle|burger|chicken|fries|kebab|fish-and-chips)/.test(brandSlug)) {
    return ['/images/deals/niche-fastfood-burgers.jpg', '/images/deals/brand-ubereats.jpg'];
  }

  // Cafes, coffee, smoothies, bakery, gelato & candy
  if (/(boost-juice|coffee|starbucks|gloria-jean|zarraffa|donut|krispy-kreme|gelato|ice-cream|baskin|yogurt|smoothie|juice|cafe|bakery|patisserie|candy|chocolate|boba|bubble-tea|tea\b|espresso)/.test(brandSlug)) {
    return ['/images/deals/niche-cafe-coffee.jpg', '/images/deals/brand-subway.jpg'];
  }

  // Pubs, taverns, bars & bistro dining
  if (/(tavern|pub\b|bar\b|bistro|brewery|club\b|hotel-dining|steakhouse|grill\b|restaurant|dining)/.test(brandSlug)) {
    return ['/images/deals/niche-bars-bistro.jpg', '/images/deals/niche-fastfood-burgers.jpg'];
  }

  // Airlines & flights
  if (/(emirates|etihad|qantas|jetstar|virgin-australia|qatar|singapore-airlines|lufthansa|british-airways|ryanair|easyjet|delta|united-airlines|liberty-flights|expedia|tripcom|trip-com|skyscanner|studentuniverse|flight-centre|webjet|lastminute|flight|airline)/.test(brandSlug)) {
    return ['/images/deals/brand-emirates.jpg', '/images/deals/niche-tours-backpacking.jpg'];
  }

  // Hotels, hostels & stays
  if (/(bookingcom|booking-com|airbnb|bwh-hotels|clink-hostels|derby-hotels|hotelopia|hostelworld|yha\b|agoda|hotels-com|trivago|marriott|hilton|accor|ibis|selina|hotel|hostel|resort|motel)/.test(brandSlug)) {
    return ['/images/deals/niche-hotels-hostels.jpg', '/images/deals/niche-tours-backpacking.jpg'];
  }

  // Car rental, rideshare, buses, rail & airport parking
  if (/(avis|hertz|budget-car|europcar|sixt|enterprise|lyft|didi|ola\b|uber|flixbus|greyhound|megabus|national-express|conxion|transport-for-wales|eurail|interrail|rail|train|bus\b|airport-parking|park-ride|parking|shuttle)/.test(brandSlug)) {
    return ['/images/deals/niche-rides-carrental.jpg', '/images/deals/niche-tours-backpacking.jpg'];
  }

  // Tours, travel insurance & adventure holidays
  if (/(klook|topdeck|contiki|g-adventures|intrepid|lonely-planet|cover-more|fast-cover|travel-supermarket|world-nomads|tour|reef|island|safari|cruise|travel)/.test(brandSlug)) {
    return ['/images/deals/niche-tours-backpacking.jpg', '/images/deals/niche-hotels-hostels.jpg'];
  }

  // Outdoor, hiking, winter & surf adventure apparel
  if (
    /(the-north-face|patagonia|kathmandu|macpac|anaconda|cotswold-outdoor|craghoppers|dare-2b|wild-earth|canada-goose|sun-ski-sports|simply-scuba|camelbak|columbia|salomon|arc-teryx|burton|quiksilver|billabong|roxy|rip-curl|surfstitch|surf-dive-n-ski|city-beach)/.test(
      brandSlug,
    )
  ) {
    if (/(billabong|quiksilver|roxy|rip-curl|surfstitch|surf-dive-n-ski|city-beach|burton)/.test(brandSlug)) {
      return ['/images/deals/niche-surf-streetwear.jpg', '/images/deals/niche-outdoor-apparel.jpg'];
    }
    return ['/images/deals/niche-outdoor-apparel.jpg', '/images/deals/brand-decathlon.jpg'];
  }

  // Footwear & sneakers
  if (
    /(converse|vans|dr-martens|birkenstock|clarks|crocs|billini|dcshoes|sperry|allsole|colehaan|donald-pliner|casadei|combatflipflops|the-trybe|foot-locker|platypus|hype-dc|skechers|timberland|ugg|steve-madden|aldo|kurt-geiger|schuh|office-shoes|shoe|sneaker|boot|footwear)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-footwear-sneakers.jpg', '/images/deals/brand-zalando.jpg'];
  }

  // Jewellery, watches, bags & accessories
  if (
    /(missoma|daniel-wellington|astley-clarke|amber-sceats|colette-hayman|claires|crumpler|coccinelle|charles-keith|bailey-hats|pilgrim|pandora|lovisa|swarovski|mimco|fossil|mvmt|bellroy|herschel|fjallraven|samsonite|antler|watch|jewel|necklace|ring|handbag|backpack|luggage|bag|hat)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-accessories-jewellery.jpg', '/images/deals/niche-luxury-fashion.jpg'];
  }

  // Swimwear, lingerie & intimates
  if (/(cupshe|seafolly|beachsissi|aerie|agent-provocateur|belle-lingerie|bendon-lingerie|bluebella|bouxavenue|boux-avenue|calvin-klein|marlies-dekkers|boody|bn3th|bras-n-things|victorias-secret|lounge-underwear|savagex|swim|bikini|lingerie|underwear|intimate)/.test(brandSlug)) {
    return ['/images/deals/niche-swim-beachwear.jpg', '/images/deals/niche-womens-fashion.jpg'];
  }

  // Streetwear & skate fashion
  if (/(culture-kings|blvck|bench|dangerfield|universal-store|glue-store|general-pants|stussy|supreme|carhartt|dickies|champion|fila|kappa|streetwear|skate)/.test(brandSlug)) {
    return ['/images/deals/niche-surf-streetwear.jpg', '/images/deals/brand-asos.jpg'];
  }

  // Luxury & designer fashion houses
  if (/(farfetch|mytheresa|nordstrom|bloomingdales|yoox|24s\b|allsaints|arket|coggles|clubmonaco|claudiepierlot|dkny|ralph-lauren|tommy-hilfiger|hugo-boss|ted-baker|coach|kate-spade|michael-kors|net-a-porter|ssense|matchesfashion|selfridges|harrods|revolve)/.test(brandSlug)) {
    return ['/images/deals/niche-luxury-fashion.jpg', '/images/deals/brand-zalando.jpg'];
  }

  // Menswear-focused brands
  if (/(boohooman|ben-sherman|bensherman|brooks-brothers|dockers|davidlawrance|david-lawrance|american-trench|blacksocks|happy-socks|politix|tarocash|yd\b|connor|mj-bale|charles-tyrwhitt|tm-lewin|moss-bros|bonobos|menswear)/.test(brandSlug)) {
    return ['/images/deals/niche-mens-fashion.jpg', '/images/deals/brand-zalando.jpg'];
  }

  // Women's fashion & boutiques
  if (
    /(amaroso|beginning-boutique|black-swallow|blue-illusion|bluevanilla|bnkr|boohoo|cotton-on|cue\b|curvy|czarina|dissh|dorothyperkins|dotti|dresslily|eliya|esther-co|everlane|express-factory|fae-house|fairyseason|loft-outlet|meshki|midsummer-star|misha|miz-casa|modlily|newchic|popcherry|princess-polly|pretty-little-thing|river-island|shein|showpo|spell-the-gypsy|white-fox|xenia|yoins|zara|mango|missguided|nasty-gal|oh-polly|glassons|sportsgirl|kookai|witchery|seed-heritage|country-road|forever-new|boutique)/.test(
      brandSlug,
    )
  ) {
    return ['/images/deals/niche-womens-fashion.jpg', '/images/deals/brand-hm.jpg', '/images/deals/brand-asos.jpg'];
  }

  // 2. Fallback to structured catalog tags (cleanly mapped to high-res niches)
  if (/(beauty|skincare)/.test(tagText)) return ['/images/deals/niche-skincare-beauty.jpg', '/images/deals/niche-makeup-haircare.jpg'];
  if (/(gyms|clubs)/.test(tagText)) return ['/images/deals/brand-anytime-fitness.jpg', '/images/deals/niche-activewear-running.jpg'];
  if (/(nutrition|wellness)/.test(tagText)) return ['/images/deals/niche-supplements-nutrition.jpg', '/images/deals/niche-activewear-running.jpg'];
  if (/(health & clinics)/.test(tagText)) return ['/images/deals/niche-eyewear-optical.jpg', '/images/deals/niche-skincare-beauty.jpg'];
  if (/(activewear|sports)/.test(tagText)) return ['/images/deals/niche-activewear-running.jpg', '/images/deals/brand-decathlon.jpg'];
  if (/(flights)/.test(tagText)) return ['/images/deals/brand-emirates.jpg', '/images/deals/niche-tours-backpacking.jpg'];
  if (/(hotels|stays)/.test(tagText)) return ['/images/deals/niche-hotels-hostels.jpg', '/images/deals/niche-student-accommodation.jpg'];
  if (/(transport|rides)/.test(tagText)) return ['/images/deals/niche-rides-carrental.jpg', '/images/deals/niche-tours-backpacking.jpg'];
  if (/(tours|adventures)/.test(tagText)) return ['/images/deals/niche-tours-backpacking.jpg', '/images/deals/niche-attractions-adventure.jpg'];
  if (/(travel gear|insurance)/.test(tagText)) return ['/images/deals/niche-tours-backpacking.jpg', '/images/deals/niche-outdoor-apparel.jpg'];
  if (/(groceries|meal kits)/.test(tagText)) return ['/images/deals/niche-groceries-mealkits.jpg', '/images/deals/brand-ubereats.jpg'];
  if (/(food delivery)/.test(tagText)) return ['/images/deals/brand-ubereats.jpg', '/images/deals/niche-fastfood-burgers.jpg'];
  if (/(cafes|treats)/.test(tagText)) return ['/images/deals/niche-cafe-coffee.jpg', '/images/deals/brand-subway.jpg'];
  if (/(bars|pubs)/.test(tagText)) return ['/images/deals/niche-bars-bistro.jpg', '/images/deals/niche-fastfood-burgers.jpg'];
  if (/(fast food|dining)/.test(tagText)) return ['/images/deals/niche-fastfood-burgers.jpg', '/images/deals/niche-asian-dining.jpg', '/images/deals/niche-pizza.jpg'];
  if (/(tech|electronics)/.test(tagText)) return ['/images/deals/brand-asus.jpg', '/images/deals/niche-mobile-audio.jpg'];
  if (/(software|study)/.test(tagText)) return ['/images/deals/niche-software-coding.jpg', '/images/deals/niche-books-stationery.jpg'];
  if (/(streaming|gaming)/.test(tagText)) return ['/images/deals/niche-gaming-streaming.jpg', '/images/deals/niche-live-events.jpg'];
  if (/(cinema|attractions)/.test(tagText)) return ['/images/deals/brand-event-cinemas.jpg', '/images/deals/niche-attractions-adventure.jpg'];
  if (/(lifestyle|shopping)/.test(tagText)) return ['/images/deals/niche-online-retail.jpg', '/images/deals/niche-homeware-bedding.jpg'];
  if (/(streetwear)/.test(tagText)) return ['/images/deals/niche-surf-streetwear.jpg', '/images/deals/brand-asos.jpg'];
  if (/(footwear)/.test(tagText)) return ['/images/deals/niche-footwear-sneakers.jpg', '/images/deals/brand-zalando.jpg'];
  if (/(accessories)/.test(tagText)) return ['/images/deals/niche-accessories-jewellery.jpg', '/images/deals/niche-luxury-fashion.jpg'];
  if (/(swim|intimates)/.test(tagText)) return ['/images/deals/niche-swim-beachwear.jpg', '/images/deals/niche-womens-fashion.jpg'];

  // 3. Extra check on full text for any remaining generic fashion/local deals
  if (/(barber|haircut|salon)/.test(all)) return ['/images/deals/niche-makeup-haircare.jpg'];
  if (/(surf|beach|swim)/.test(all)) return ['/images/deals/niche-surf-streetwear.jpg', '/images/deals/niche-swim-beachwear.jpg'];

  return undefined;
}

function stableHash(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function resolveDealCover(input: {
  slug: string;
  brand?: string;
  title?: string;
  category?: CategoryId | string;
  coverUrl?: string;
  tags?: string[];
  usedCovers?: Set<string>;
}): string {
  const used = input.usedCovers;
  const isAvailable = (url: string) => !used || !used.has(url);

  const slugKey = input.slug.toLowerCase();
  const explicit = BRAND_FEATURE_COVERS[slugKey];

  // Treat known legacy low-res or generic fallback URLs as upgradeable rather than sticky custom uploads
  const customCover =
    input.coverUrl && !LEGACY_LOW_RES_COVERS.has(input.coverUrl)
      ? input.coverUrl
      : undefined;

  // 1. Custom high-resolution admin/editorial cover takes top priority
  if (customCover) {
    used?.add(customCover);
    return customCover;
  }

  // 2. Flagship brand cover always matches its exact brand
  if (explicit) {
    used?.add(explicit);
    return explicit;
  }

  // 3. Brand/niche-matched high-res pool — always prefer index 0 (exact primary match),
  //    stepping to secondary compatible covers only if usedCovers already claimed index 0.
  const hash = stableHash(slugKey);
  const nichePool = pickNicheCovers(input);
  if (nichePool && nichePool.length > 0) {
    for (let i = 0; i < nichePool.length; i++) {
      const candidate = nichePool[i];
      if (isAvailable(candidate)) {
        used?.add(candidate);
        return candidate;
      }
    }
    // Never leave the niche for an unrelated category cover just to avoid reuse
    const nicheFallback = nichePool[0];
    used?.add(nicheFallback);
    return nicheFallback;
  }

  // 4. Strictly on-topic category pool (all 1376x768)
  const pool = CATEGORY_COVER_POOLS[input.category ?? 'fashion'] ?? CATEGORY_COVER_POOLS.fashion;
  for (let offset = 0; offset < pool.length; offset++) {
    const candidate = pool[(hash + offset) % pool.length];
    if (isAvailable(candidate)) {
      used?.add(candidate);
      return candidate;
    }
  }

  const fallback = pool[hash % pool.length];
  used?.add(fallback);
  return fallback;
}
