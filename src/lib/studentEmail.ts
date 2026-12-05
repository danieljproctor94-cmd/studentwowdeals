export interface EducationEmailValidation {
  valid: boolean;
  normalized: string;
  domain: string;
  institutionName?: string;
  error?: string;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Explicitly blocked personal / free consumer email providers
const CONSUMER_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'outlook.com.au',
  'hotmail.com',
  'hotmail.co.uk',
  'hotmail.com.au',
  'live.com',
  'live.com.au',
  'live.co.uk',
  'msn.com',
  'yahoo.com',
  'yahoo.com.au',
  'yahoo.co.uk',
  'ymail.com',
  'rocketmail.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'protonmail.com',
  'proton.me',
  'pm.me',
  'aol.com',
  'zoho.com',
  'yandex.com',
  'gmx.com',
  'gmx.net',
  'mail.com',
  'fastmail.com',
  'tutanota.com',
  'tuta.io',
  'hey.com',
  'bigpond.com',
  'bigpond.net.au',
  'optusnet.com.au',
  'tpg.com.au',
  'iinet.net.au',
  'internode.on.net',
  'btinternet.com',
  'sky.com',
  'virginmedia.com',
  'comcast.net',
  'verizon.net',
  'att.net',
  'sbcglobal.net',
  'cox.net',
]);

// Known non-.edu/.ac university & college root domains across Student Wow Deals markets
const KNOWN_UNIVERSITY_ROOT_DOMAINS: Record<string, string> = {
  // Australia
  'uq.net.au': 'University of Queensland',
  'usc.edu.au': 'University of the Sunshine Coast',
  'unisc.edu.au': 'University of the Sunshine Coast',
  'uq.edu.au': 'University of Queensland',
  'uqconnect.edu.au': 'University of Queensland',
  'qut.edu.au': 'Queensland University of Technology',
  'griffith.edu.au': 'Griffith University',
  'griffithuni.edu.au': 'Griffith University',
  'sydney.edu.au': 'University of Sydney',
  'unsw.edu.au': 'UNSW Sydney',
  'unimelb.edu.au': 'University of Melbourne',
  'monash.edu': 'Monash University',
  'rmit.edu.au': 'RMIT University',
  'deakin.edu.au': 'Deakin University',
  'anu.edu.au': 'Australian National University',
  'uts.edu.au': 'University of Technology Sydney',
  'mq.edu.au': 'Macquarie University',
  'adelaide.edu.au': 'University of Adelaide',
  'uwa.edu.au': 'University of Western Australia',
  'curtin.edu.au': 'Curtin University',
  'latrobe.edu.au': 'La Trobe University',
  'swin.edu.au': 'Swinburne University of Technology',
  'bond.edu.au': 'Bond University',
  'jcu.edu.au': 'James Cook University',
  'cqu.edu.au': 'CQUniversity',
  'unisq.edu.au': 'University of Southern Queensland',
  'usq.edu.au': 'University of Southern Queensland',
  'flinders.edu.au': 'Flinders University',
  'uow.edu.au': 'University of Wollongong',
  'newcastle.edu.au': 'University of Newcastle',
  'utas.edu.au': 'University of Tasmania',
  'vu.edu.au': 'Victoria University',
  'ecu.edu.au': 'Edith Cowan University',
  'murdoch.edu.au': 'Murdoch University',
  'canberra.edu.au': 'University of Canberra',
  'acu.edu.au': 'Australian Catholic University',
  'tafeqld.edu.au': 'TAFE Queensland',
  'tafensw.edu.au': 'TAFE NSW',
  'eq.edu.au': 'Education Queensland',
  // UK
  'ox.ac.uk': 'University of Oxford',
  'cam.ac.uk': 'University of Cambridge',
  'ucl.ac.uk': 'University College London',
  'imperial.ac.uk': 'Imperial College London',
  'manchester.ac.uk': 'University of Manchester',
  'ed.ac.uk': 'University of Edinburgh',
  'kcl.ac.uk': "King's College London",
  'lse.ac.uk': 'London School of Economics',
  'bristol.ac.uk': 'University of Bristol',
  'warwick.ac.uk': 'University of Warwick',
  'leeds.ac.uk': 'University of Leeds',
  'gla.ac.uk': 'University of Glasgow',
  'bham.ac.uk': 'University of Birmingham',
  'sheffield.ac.uk': 'University of Sheffield',
  'nottingham.ac.uk': 'University of Nottingham',
  'soton.ac.uk': 'University of Southampton',
  // Canada
  'utoronto.ca': 'University of Toronto',
  'ubc.ca': 'University of British Columbia',
  'mcgill.ca': 'McGill University',
  'uwaterloo.ca': 'University of Waterloo',
  'ualberta.ca': 'University of Alberta',
  'ucalgary.ca': 'University of Calgary',
  'uottawa.ca': 'University of Ottawa',
  'queensu.ca': "Queen's University",
  'mcmaster.ca': 'McMaster University',
  'uwo.ca': 'Western University',
  'sfu.ca': 'Simon Fraser University',
  'yorku.ca': 'York University',
  'dal.ca': 'Dalhousie University',
  'uvic.ca': 'University of Victoria',
  'concordia.ca': 'Concordia University',
  'carleton.ca': 'Carleton University',
  'torontomu.ca': 'Toronto Metropolitan University',
  'usask.ca': 'University of Saskatchewan',
  'umanitoba.ca': 'University of Manitoba',
  'mun.ca': 'Memorial University',
  'ulaval.ca': 'Université Laval',
  'umontreal.ca': 'Université de Montréal',
  // Denmark
  'ku.dk': 'University of Copenhagen',
  'dtu.dk': 'Technical University of Denmark',
  'au.dk': 'Aarhus University',
  'aau.dk': 'Aalborg University',
  'sdu.dk': 'University of Southern Denmark',
  'cbs.dk': 'Copenhagen Business School',
  'ruc.dk': 'Roskilde University',
  'itu.dk': 'IT University of Copenhagen',
  'via.dk': 'VIA University College',
  'kea.dk': 'KEA Copenhagen',
  'cphbusiness.dk': 'Cphbusiness',
  // Spain
  'ucm.es': 'Universidad Complutense de Madrid',
  'uam.es': 'Universidad Autónoma de Madrid',
  'upm.es': 'Universidad Politécnica de Madrid',
  'uc3m.es': 'Universidad Carlos III de Madrid',
  'uv.es': 'Universitat de València',
  'upv.es': 'Universitat Politècnica de València',
  'us.es': 'Universidad de Sevilla',
  'ugr.es': 'Universidad de Granada',
  'usal.es': 'Universidad de Salamanca',
  'unizar.es': 'Universidad de Zaragoza',
  'uab.cat': 'Universitat Autònoma de Barcelona',
  'ub.edu': 'Universitat de Barcelona',
  'upc.edu': 'Universitat Politècnica de Catalunya',
  'upf.edu': 'Universitat Pompeu Fabra',
  // France
  'sorbonne-universite.fr': 'Sorbonne Université',
  'sciencespo.fr': 'Sciences Po',
  'ens.fr': 'École Normale Supérieure',
  'psl.eu': 'Université PSL',
  'u-paris.fr': 'Université Paris Cité',
  'universite-paris-saclay.fr': 'Université Paris-Saclay',
  // New Zealand
  'auckland.ac.nz': 'University of Auckland',
  'otago.ac.nz': 'University of Otago',
  'vuw.ac.nz': 'Victoria University of Wellington',
  'canterbury.ac.nz': 'University of Canterbury',
  'massey.ac.nz': 'Massey University',
  'waikato.ac.nz': 'University of Waikato',
  'aut.ac.nz': 'Auckland University of Technology',
  // Europe / Ireland
  'tcd.ie': 'Trinity College Dublin',
  'ucd.ie': 'University College Dublin',
  'ucc.ie': 'University College Cork',
  'dcu.ie': 'Dublin City University',
  'ethz.ch': 'ETH Zurich',
  'epfl.ch': 'EPFL',
  'tum.de': 'Technical University of Munich',
  'lmu.de': 'LMU Munich',
  'rwth-aachen.de': 'RWTH Aachen University',
  'uva.nl': 'University of Amsterdam',
  'tudelft.nl': 'Delft University of Technology',
  'kth.se': 'KTH Royal Institute of Technology',
  'lu.se': 'Lund University',
  'uu.se': 'Uppsala University',
  'ntnu.no': 'NTNU',
  'uio.no': 'University of Oslo',
};

// Standard education TLD / SLD patterns accepted worldwide
const EDUCATION_DOMAIN_PATTERNS: RegExp[] = [
  /\.edu$/i,
  /\.edu\.[a-z]{2,3}$/i, // .edu.au, .edu.nz, .edu.sg, .edu.my, .edu.hk, .edu.cn, .edu.in, .edu.ph, etc.
  /\.ac\.[a-z]{2,3}$/i, // .ac.uk, .ac.nz, .ac.jp, .ac.kr, .ac.in, .ac.za, .ac.th, .ac.id, etc.
  /\.sch\.[a-z]{2,3}$/i, // .sch.uk, .sch.id, etc.
  /\.school\.[a-z]{2,3}$/i, // .school.nz, .school.za, etc.
  /\.schools\.[a-z]{2,3}\.edu\.au$/i,
  /\.education\.[a-z]{2,3}\.gov\.au$/i,
  /\.k12\.[a-z]{2}\.us$/i, // US K-12 school districts
  /(^|\.)uni-[a-z0-9-]+\.de$/i, // German universities (uni-heidelberg.de, etc.)
  /(^|\.)tu-[a-z0-9-]+\.de$/i, // German technical universities
  /(^|\.)univ-[a-z0-9-]+\.fr$/i, // French universities (univ-lyon1.fr, etc.)
  /\.university$/i,
  /\.college$/i,
];

function matchKnownInstitution(domain: string): string | null {
  const lower = domain.toLowerCase();
  if (KNOWN_UNIVERSITY_ROOT_DOMAINS[lower]) {
    return KNOWN_UNIVERSITY_ROOT_DOMAINS[lower];
  }
  for (const [root, label] of Object.entries(KNOWN_UNIVERSITY_ROOT_DOMAINS)) {
    if (lower.endsWith(`.${root}`)) {
      return label;
    }
  }
  return null;
}

function formatFallbackInstitution(domain: string): string {
  const cleaned = domain
    .toLowerCase()
    .replace(/^(student|students|my|mail|email|alumni|ugrad|postgrad|grad|etu|etudiant)\./, '')
    .replace(/\.(edu|ac|sch|school)(\.[a-z]{2,3})?$/, '')
    .replace(/\.(gov\.au|net\.au|ca|dk|es|fr|de|nl|se|no|ie|ch|eu|cat|university|college)$/, '');

  const core = cleaned.split('.').pop() || domain;
  if (!core) return domain;
  if (core.length <= 4) return core.toUpperCase();
  return core
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function validateEducationEmail(rawEmail: string): EducationEmailValidation {
  const normalized = rawEmail.trim().toLowerCase();

  if (!normalized) {
    return {
      valid: false,
      normalized: '',
      domain: '',
      error: 'Please enter your student education email address.',
    };
  }

  if (!BASIC_EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      domain: '',
      error: 'Please enter a valid email address (for example, name@university.edu.au).',
    };
  }

  const domain = normalized.split('@')[1] ?? '';

  if (CONSUMER_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      normalized,
      domain,
      error: `Personal email addresses (@${domain}) are not accepted. Please enter an official education email address (e.g. .edu, .edu.au, .ac.uk, .edu.nz, or your university/TAFE email).`,
    };
  }

  const knownInstitution = matchKnownInstitution(domain);
  const matchesEduPattern = EDUCATION_DOMAIN_PATTERNS.some((pattern) => pattern.test(domain));

  if (!knownInstitution && !matchesEduPattern) {
    return {
      valid: false,
      normalized,
      domain,
      error: `"@${domain}" is not recognised as an education email domain. Only official student education emails (.edu, .edu.au, .ac.uk, .ac.nz, .sch.uk, or recognised university/TAFE domains) are accepted.`,
    };
  }

  return {
    valid: true,
    normalized,
    domain,
    institutionName: knownInstitution ?? formatFallbackInstitution(domain),
  };
}

export function isEducationEmail(rawEmail: string | null | undefined): boolean {
  if (!rawEmail) return false;
  return validateEducationEmail(rawEmail).valid;
}

export function getInstitutionFromEmail(rawEmail: string | null | undefined): string | null {
  if (!rawEmail) return null;
  const result = validateEducationEmail(rawEmail);
  return result.valid ? (result.institutionName ?? result.domain) : null;
}

export const ACCEPTED_EDU_EXAMPLES = [
  '.edu.au',
  '.edu',
  '.ac.uk',
  '.ac.nz',
  '.edu.sg',
  '.sch.uk',
  'TAFE / Uni',
];
