export interface CountryDetailContent {
  code: string;
  aboutBadge: string;
  aboutTitle: string;
  aboutParagraphs: string[];
  studentCities: string[];
  highlights: { label: string; detail: string }[];
  faqTitle: string;
  faqs: { q: string; a: string }[];
}

export const COUNTRY_DETAILS: Record<string, CountryDetailContent> = {
  au: {
    code: 'au',
    aboutBadge: 'About Australia Student Deals',
    aboutTitle: "Australia's Fastest Growing Student Club",
    aboutParagraphs: [
      'Founded on the Sunshine Coast in 2014, Student Wow Deals has grown into one of Australia’s favourite free student discount platforms with over 400,000 members nationwide. Whether you are studying at UQ, QUT, UniSC, USYD, UNSW, UniMelb, Monash, UWA, or TAFE, you can unlock instant online promo codes and local in-store deals.',
      'From 2-for-1 Grill’d burgers and $11 Event Cinemas student tickets to 15% off ASOS, Decathlon, and ASUS laptops, our Australian directory brings together both national retail codes and neighbourhood campus perks across Brisbane, Sydney, Melbourne, Perth, Adelaide, and the Sunshine Coast.',
    ],
    studentCities: ['Brisbane', 'Sunshine Coast', 'Sydney', 'Melbourne', 'Perth', 'Adelaide'],
    highlights: [
      { label: '100% Free Membership', detail: 'Open to Australian university, TAFE, high school & online students.' },
      { label: 'In-Store & Online', detail: 'Flash your student ID locally or copy verified AU promo codes online.' },
      { label: '400+ AU Offers', detail: 'Food, fashion, gyms, cinemas, tech & student travel tours.' },
    ],
    faqTitle: "Australia Student Discount FAQ's",
    faqs: [
      {
        q: 'How do I redeem an online student discount in Australia?',
        a: 'Browse our Australian deals, click any brand to open the deal page, and copy the verified promo code or activate the student offer link at checkout. Some retailers may ask you to confirm your .edu.au email or student status.',
      },
      {
        q: 'Who is entitled to receive Student Discounts in Australia?',
        a: 'University, TAFE, college, high school, primary school, and accredited online students in Australia are eligible. For in-store offers, simply present your current physical or digital student ID card.',
      },
      {
        q: 'How do I find the best local student discounts near my campus?',
        a: 'Use our interactive Local Deals Map (/local-deals) or Brisbane & Sunshine Coast hubs to discover cafés, restaurants, gyms, and attractions offering everyday student savings near you.',
      },
      {
        q: 'Can I also add a local business deal to Student Wow Deals?',
        a: 'Yes! Local cafés, gyms, venues, and student event organisers across Australia can submit a listing for free via our Add Listing page so nearby students can find your offer.',
      },
      {
        q: 'Do international students studying in Australia qualify?',
        a: 'Absolutely. As long as you hold a valid student ID or enrolment email from an Australian institution, you can access every online code and in-store student deal for free.',
      },
    ],
  },
  uk: {
    code: 'uk',
    aboutBadge: 'About UK Student Deals',
    aboutTitle: 'United Kingdom Student Discounts',
    aboutParagraphs: [
      'Student life in the United Kingdom adds up fast — from London rent and rail fares to textbooks, fashion, and late-night takeaways. Student Wow Deals UK curates verified student promo codes and UK-exclusive brand offers so university, sixth-form, and college students can keep more cash in their pocket every term.',
      'Explore year-round savings across top UK favourites in fashion, beauty, tech, fitness, and food delivery — all accessible without paying any annual membership fee.',
    ],
    studentCities: ['London', 'Manchester', 'Edinburgh', 'Birmingham', 'Leeds', 'Bristol'],
    highlights: [
      { label: 'UK-Verified Codes', detail: 'Curated student promo codes for top British high-street & online retailers.' },
      { label: 'No Membership Fee', detail: 'Free for UK university, college, sixth-form & apprenticeship learners.' },
      { label: '200+ UK Offers', detail: 'Fashion, tech, beauty, streaming, food delivery & travel deals.' },
    ],
    faqTitle: "UK Student Discount FAQ's",
    faqs: [
      {
        q: 'How do I redeem an online student discount in the UK?',
        a: 'Choose any UK deal on Student Wow Deals, reveal and copy your promo code, then apply it in the discount box at checkout on the retailer’s UK website.',
      },
      {
        q: 'Who is eligible for student discounts in the United Kingdom?',
        a: 'Full-time and part-time university students, college learners, sixth-form students, and eligible apprentices across England, Scotland, Wales, and Northern Ireland can claim UK student offers.',
      },
      {
        q: 'Do I need a .ac.uk email address to claim UK deals?',
        a: 'Many Student Wow Deals codes work immediately without verification, while select UK partners verify student status using your .ac.uk email address or student ID card.',
      },
      {
        q: 'How do I find the best student discounts in the UK?',
        a: 'Bookmark this UK hub and filter by Fashion, Food & Drink, Entertainment, Health & Fitness, or Travel to compare verified offers updated regularly throughout the academic year.',
      },
      {
        q: 'Can UK businesses list a local student offer on Student Wow Deals?',
        a: 'Yes! UK restaurants, gyms, venues, and brands can submit student promotions directly through our Add Listing or Advertise pages.',
      },
    ],
  },
  es: {
    code: 'es',
    aboutBadge: 'Sobre Descuento Estudiantes España',
    aboutTitle: 'Student Discounts Spain — Descuentos para Estudiantes',
    aboutParagraphs: [
      '¿Estudias en Madrid, Barcelona, Valencia, Sevilla, Granada o Salamanca? Student Wow Deals reúne los mejores códigos promocionales y descuentos para estudiantes universitarios, de FP y Erasmus en toda España.',
      'Ahorra cada semana en moda online (ASOS, Zalando, H&M), tecnología para clase, transporte, viajes por Europa y comida a domicilio — 100% gratis y sin cuotas de suscripción.',
    ],
    studentCities: ['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Granada', 'Bilbao'],
    highlights: [
      { label: '100% Gratis', detail: 'Sin cuotas anuales para universitarios, estudiantes de FP y Erasmus.' },
      { label: 'Marcas Europeas', detail: 'Códigos verificados en moda, tecnología, comida y viajes.' },
      { label: '100+ Ofertas ES', detail: 'Descuentos actualizados para tu día a día en el campus.' },
    ],
    faqTitle: 'Preguntas Frecuentes — Descuentos Estudiantes España',
    faqs: [
      {
        q: '¿Cómo canjear un código de descuento para estudiantes en España?',
        a: 'Selecciona la oferta que te interese, copia el código promocional verificado y pégalo en el carrito de la tienda online antes de finalizar tu compra.',
      },
      {
        q: '¿Quién puede acceder a los descuentos para estudiantes?',
        a: 'Todos los estudiantes universitarios, de bachillerato, formación profesional (FP) y estudiantes internacionales o Erasmus en España con correo educativo o carné de estudiante.',
      },
      {
        q: '¿Funcionan estos descuentos para estudiantes Erasmus en España?',
        a: 'Sí. Tanto si estudias un semestre Erasmus como una carrera completa en España, puedes usar los códigos online y mostrar tu carné universitario o tarjeta ISIC en tiendas locales.',
      },
      {
        q: '¿Tiene algún coste registrarse en Student Wow Deals?',
        a: 'No, Student Wow Deals es completamente gratuito para siempre para todos los estudiantes.',
      },
    ],
  },
  dk: {
    code: 'dk',
    aboutBadge: 'Om Studierabatter i Danmark',
    aboutTitle: 'Student Discounts Denmark — Studierabatter',
    aboutParagraphs: [
      'Studerende i København, Aarhus, Odense og Aalborg ved, at SU’en skal strække langt. Student Wow Deals samler verificerede studierabatter og rabatkoder på alt fra Wolt og Zalando til elektronik, fitness og rejser i hele Danmark.',
      'Uanset om du går på universitetet, erhvervsakademi, professionshøjskole eller gymnasium, kan du bruge vores danske studierabatter helt gratis — både online og ved fremvisning af dit studiekort.',
    ],
    studentCities: ['København', 'Aarhus', 'Odense', 'Aalborg', 'Roskilde', 'Esbjerg'],
    highlights: [
      { label: 'Gratis Medlemskab', detail: 'Helt gratis adgang til rabatkoder for danske og internationale studerende.' },
      { label: 'Populære Brands', detail: 'Spar på Wolt, Zalando, ASOS, Canva, tech og studierejser.' },
      { label: '100+ DK Tilbud', detail: 'Opdaterede studierabatter der får SU’en til at række længere.' },
    ],
    faqTitle: 'Ofte Stillede Spørgsmål — Studierabatter Danmark',
    faqs: [
      {
        q: 'Hvordan bruger jeg en studierabatkode i Danmark?',
        a: 'Klik på det tilbud du ønsker, kopier rabatkoden og indsæt den i rabatfeltet ved betaling på forhandlerens hjemmeside.',
      },
      {
        q: 'Hvem kan få studierabat i Danmark?',
        a: 'Alle studerende på videregående uddannelser, gymnasier, erhvervsuddannelser samt internationale udvekslingsstuderende i Danmark med gyldigt studiekort eller studie-email.',
      },
      {
        q: 'Kan jeg bruge rabatter hos Wolt og Zalando i Danmark?',
        a: 'Ja! Wolt, Zalando, ASOS og mange andre populære brands i Danmark har løbende studietilbud og velkomstkoder samlet her på Student Wow Deals.',
      },
      {
        q: 'Koster det noget at være medlem af Student Wow Deals?',
        a: 'Nej, medlemskabet er 100% gratis for alle studerende.',
      },
    ],
  },
  nz: {
    code: 'nz',
    aboutBadge: 'About New Zealand Student Deals',
    aboutTitle: 'Student Discounts New Zealand',
    aboutParagraphs: [
      'Studying at the University of Auckland, Victoria University of Wellington, Canterbury, Otago, Massey, or AUT? Student Wow Deals New Zealand helps Kiwi and international students stretch their weekly budget with verified online promo codes and student exclusives.',
      'Save on campus wardrobe staples, laptops and study software, gym memberships, food delivery, and trans-Tasman flights — all 100% free to join.',
    ],
    studentCities: ['Auckland', 'Wellington', 'Christchurch', 'Dunedin', 'Hamilton', 'Tauranga'],
    highlights: [
      { label: 'Free for Kiwi Students', detail: 'University, polytechnic, high school & international students welcome.' },
      { label: 'Online & Trans-Tasman', detail: 'Save with top NZ & AU-shipping fashion, tech and travel brands.' },
      { label: '120+ NZ Offers', detail: 'Verified codes across fashion, food, fitness, tech & travel.' },
    ],
    faqTitle: "New Zealand Student Discount FAQ's",
    faqs: [
      {
        q: 'How do I claim student discounts in New Zealand?',
        a: 'Pick any deal on Student Wow Deals New Zealand, copy the verified discount code, and apply it at checkout on the retailer’s NZ store. For in-store offers, show your current student ID card.',
      },
      {
        q: 'Who qualifies for NZ student discounts?',
        a: 'Students enrolled at any New Zealand university, Te Pūkenga / polytechnic, private training establishment (PTE), or secondary school qualify for free access.',
      },
      {
        q: 'Do international students in New Zealand get the same deals?',
        a: 'Yes! International students studying in New Zealand with a valid student ID or institution email can access all online codes and campus deals.',
      },
      {
        q: 'Can NZ businesses add a student deal?',
        a: 'Yes — local New Zealand cafés, gyms, tour operators, and brands can submit student offers anytime via our Add Listing page.',
      },
    ],
  },
  us: {
    code: 'us',
    aboutBadge: 'About US College Student Deals',
    aboutTitle: 'United States College Student Discounts',
    aboutParagraphs: [
      'College costs in the United States go far beyond tuition. Student Wow Deals US brings together verified college student promo codes on laptops, creative software, streetwear, food delivery, streaming subscriptions, and spring break travel.',
      'Whether you attend a four-year university, community college, grad school, or high school anywhere across the 50 states, join free to unlock instant checkout codes and student-only offers.',
    ],
    studentCities: ['New York', 'Los Angeles', 'Boston', 'Chicago', 'Austin', 'Seattle'],
    highlights: [
      { label: 'Nationwide Coverage', detail: 'Works for college, community college, grad & high school students.' },
      { label: 'Top US Brands', detail: 'Savings on fashion, tech, delivery apps, fitness & streaming.' },
      { label: '250+ US Deals', detail: 'Updated student codes and free trials verified for 2026.' },
    ],
    faqTitle: "US College Student Discount FAQ's",
    faqs: [
      {
        q: 'How do I redeem a college student discount code in the US?',
        a: 'Select any deal, copy the promo code, and paste it at checkout on the merchant’s US store. Some brands also let you verify directly with your .edu email address.',
      },
      {
        q: 'Do community college and high school students qualify?',
        a: 'Yes! Most online student offers on Student Wow Deals are available to university, community college, trade school, and high school students.',
      },
      {
        q: 'What are the biggest savings for US college students?',
        a: 'Tech & study tools (ASUS, Lenovo, Canva, Grammarly), fashion brands (ASOS, H&M, Nike, Vans), food delivery (Uber Eats, DoorDash), and travel deals deliver the highest yearly savings.',
      },
      {
        q: 'Is Student Wow Deals free to use in the United States?',
        a: 'Yes, creating an account and unlocking student discount codes is completely free forever.',
      },
    ],
  },
  ca: {
    code: 'ca',
    aboutBadge: 'About Canada Student Deals',
    aboutTitle: 'Student Discounts Canada',
    aboutParagraphs: [
      'From U of T, UBC, and McGill to Waterloo, Western, and Dalhousie, Student Wow Deals Canada helps Canadian university and college students save on everyday essentials all year round.',
      'Unlock verified promo codes for fashion, winter outerwear, laptops, study tools, food delivery, and student flights across Toronto, Vancouver, Montreal, Ottawa, and Calgary — 100% free.',
    ],
    studentCities: ['Toronto', 'Vancouver', 'Montreal', 'Ottawa', 'Calgary', 'Edmonton'],
    highlights: [
      { label: 'Canada-Wide Deals', detail: 'Valid for university, college, CEGEP & high school students.' },
      { label: 'Zero Subscription Cost', detail: 'Free forever — no paid discount card required.' },
      { label: '140+ CA Offers', detail: 'Verified fashion, tech, food delivery, gym & travel codes.' },
    ],
    faqTitle: "Canada Student Discount FAQ's",
    faqs: [
      {
        q: 'How do I use student discount codes in Canada?',
        a: 'Click any deal to reveal and copy the code, then enter it at checkout on the brand’s Canadian online store. For in-store offers, show your student ID card before paying.',
      },
      {
        q: 'Who can join Student Wow Deals in Canada?',
        a: 'All Canadian university, college, CEGEP, polytechnic, high school, and international students studying in Canada can join for free.',
      },
      {
        q: 'Do I need an SPC card to use these discounts?',
        a: 'No! Student Wow Deals is 100% free — you do not need to buy a paid student discount card to claim codes listed on our site.',
      },
      {
        q: 'Can Canadian local businesses list a student offer?',
        a: 'Yes, Canadian cafés, gyms, and brands can submit student promotions via our Add Listing page.',
      },
    ],
  },
  fr: {
    code: 'fr',
    aboutBadge: 'À Propos des Réductions Étudiantes en France',
    aboutTitle: 'Student Discounts France — Réductions Étudiantes',
    aboutParagraphs: [
      'Étudiant à Paris, Lyon, Marseille, Toulouse, Lille ou Bordeaux ? Student Wow Deals France regroupe les meilleurs codes promo et réductions étudiantes sur la mode, la tech, les sorties, les voyages et la livraison de repas.',
      'Accédez gratuitement à des dizaines d’offres vérifiées chez ASOS, Zalando, H&M, Canva, Uber Eats et bien plus encore, sans abonnement et en quelques secondes.',
    ],
    studentCities: ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Lille', 'Bordeaux'],
    highlights: [
      { label: '100% Gratuit', detail: 'Ouvert aux étudiants d’université, grandes écoles, BTS, IUT et lycées.' },
      { label: 'Grandes Marques', detail: 'Mode, high-tech, culture, livraison et voyages étudiants.' },
      { label: '90+ Offres FR', detail: 'Codes promo vérifiés pour réduire votre budget étudiant.' },
    ],
    faqTitle: 'FAQ — Réductions Étudiantes France',
    faqs: [
      {
        q: 'Comment profiter d’un code promo étudiant en France ?',
        a: 'Choisissez une marque sur Student Wow Deals France, copiez le code vérifié puis collez-le dans votre panier sur le site de la boutique avant de payer.',
      },
      {
        q: 'Qui peut bénéficier des réductions étudiantes ?',
        a: 'Tous les étudiants inscrits à l’université, en grande école, BTS, IUT, classe préparatoire, lycée ou en échange Erasmus en France peuvent en profiter gratuitement.',
      },
      {
        q: 'Ma carte étudiante suffit-elle en magasin ?',
        a: 'Oui, pour les offres locales en magasin, présentez simplement votre carte étudiante ou votre certificat de scolarité en cours de validité.',
      },
      {
        q: 'L’inscription sur Student Wow Deals est-elle payante ?',
        a: 'Non, l’accès aux codes et bons plans étudiants est totalement gratuit pour toujours.',
      },
    ],
  },
  th: {
    code: 'th',
    aboutBadge: 'About Thailand Student Deals',
    aboutTitle: 'Thailand Student Discounts & Campus Perks',
    aboutParagraphs: [
      'Studying in Bangkok, Chiang Mai, Phuket, Pattaya, Khon Kaen, or Hat Yai? Student Wow Deals Thailand brings together verified online student promo codes, travel savings, tech perks, and local student deals for Thai university students and international exchange students.',
      'Save every week on global fashion, creative software, flights, island getaways, study tools, and everyday student essentials across Chulalongkorn, Thammasat, Mahidol, Kasetsart, Chiang Mai University, and campuses nationwide, 100% free with no membership fees.',
    ],
    studentCities: ['Bangkok', 'Chiang Mai', 'Phuket', 'Pattaya', 'Khon Kaen', 'Hat Yai'],
    highlights: [
      { label: '100% Free to Join', detail: 'Open to Thai university, college, high school & international exchange students.' },
      { label: 'Online & Local Perks', detail: 'Verified promo codes plus student food, coffee, and travel deals across Thailand.' },
      { label: '80+ Thailand Offers', detail: 'Tech, fashion, flights, tours, software, and campus essentials.' },
    ],
    faqTitle: "Thailand Student Discount FAQ's",
    faqs: [
      {
        q: 'How do I claim a student discount in Thailand?',
        a: 'Pick any deal on Student Wow Deals Thailand, copy the verified code or click through the student offer link, and apply it at checkout. For local offers in Bangkok, Chiang Mai, or Phuket, show your student ID or digital WOW ID.',
      },
      {
        q: 'Who is eligible for Thailand student discounts?',
        a: 'Full-time and part-time university students, college learners, high school students, and international or exchange students studying in Thailand can access all offers for free.',
      },
      {
        q: 'Do international and exchange students in Thailand qualify?',
        a: 'Yes! Whether you study at a Thai university with an .ac.th email or are visiting Thailand on exchange with an overseas student ID, you can claim student deals on Student Wow Deals.',
      },
      {
        q: 'Can local cafes, hostels, or gyms in Thailand list a student deal?',
        a: 'Yes, local businesses and event organisers in Bangkok, Chiang Mai, Phuket, and across Thailand can submit student deals through our Add Listing page.',
      },
    ],
  },
  pl: {
    code: 'pl',
    aboutBadge: 'O zniżkach studenckich w Polsce',
    aboutTitle: 'Zniżki Studenckie w Polsce i Kody Rabatowe',
    aboutParagraphs: [
      'Studiujesz w Warszawie, Krakowie, Wrocławiu, Gdańsku, Poznaniu lub Łodzi? Student Wow Deals Polska zbiera w jednym miejscu sprawdzone kody rabatowe i zniżki studenckie dla studentów polskich uczelni oraz uczestników programu Erasmus.',
      'Oszczędzaj każdego tygodnia na dostawach jedzenia w Wolt, modzie na Zalando i ASOS, laptopach, aplikacjach do nauki, lotach i codziennych zakupach na Uniwersytecie Warszawskim, Uniwersytecie Jagiellońskim, AGH, Politechnice Wrocławskiej i uczelniach w całej Polsce, w 100% za darmo.',
    ],
    studentCities: ['Warszawa', 'Kraków', 'Wrocław', 'Gdańsk', 'Poznań', 'Łódź'],
    highlights: [
      {
        label: '100% Za Darmo',
        detail: 'Dostępne dla studentów uczelni wyższych, politechnik, uczniów szkół średnich i studentów Erasmusa.',
      },
      {
        label: 'Topowe Marki Online',
        detail: 'Sprawdzone kody studenckie na Wolt, Zalando, ASOS, Canva, technologię i podróże.',
      },
      {
        label: '95+ Ofert w Polsce',
        detail: 'Regularnie aktualizowane rabaty, które pomagają oszczędzać w studenckim budżecie.',
      },
    ],
    faqTitle: 'Najczęstsze pytania o zniżki studenckie w Polsce',
    faqs: [
      {
        q: 'Jak skorzystać ze zniżki studenckiej w Polsce?',
        a: 'Wybierz interesującą Cię ofertę na Student Wow Deals Polska, skopiuj zweryfikowany kod rabatowy lub przejdź przez link z promocją i użyj go w koszyku. Część marek wymaga potwierdzenia adresu e-mail z uczelni lub ważnej legitymacji studenckiej.',
      },
      {
        q: 'Kto może korzystać ze zniżek studenckich w Polsce?',
        a: 'Z naszych ofert mogą korzystać całkowicie za darmo studenci uczelni wyższych i politechnik, uczniowie szkół średnich oraz studenci zagraniczni i uczestnicy programu Erasmus w Polsce.',
      },
      {
        q: 'Czy kody studenckie na Wolt i Zalando działają w Polsce?',
        a: 'Tak! Wolt, Zalando, ASOS oraz wiele innych popularnych marek europejskich i globalnych na Student Wow Deals Polska oferuje aktywne zniżki i kody powitalne dla studentów.',
      },
      {
        q: 'Czy lokalne firmy w Polsce mogą dodać swoją ofertę studencką?',
        a: 'Tak, kawiarnie, restauracje, siłownie, kluby i organizatorzy wydarzeń studenckich w Polsce mogą zgłosić swoją zniżkę przez stronę Dodaj ofertę (/add-listing/).',
      },
    ],
  },
};

export function getCountryDetail(code?: string): CountryDetailContent | undefined {
  if (!code) return undefined;
  const lower = code.toLowerCase();
  if (lower === 'gb') return COUNTRY_DETAILS.uk;
  return COUNTRY_DETAILS[lower];
}
