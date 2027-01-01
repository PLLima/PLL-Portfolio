// ==========================================
// 1. UTILITY TYPES (i18n & Primitives)
// ==========================================

/** 
 * Currently supported language codes.
 * The "string & {}" allows IDE autocomplete but accepts other languages in the future.
 */
export type LanguageCode = 'en' | 'fr' | 'pt-br' | (string & {});

export type LocalizedString = Record<LanguageCode, string>;
export type LocalizedArray = Record<LanguageCode, string[]>;

/** Format: "YYYY-MM" (e.g. "2024-01") */
export type YearMonth = string; 

// ==========================================
// 2. EMBEDDED SUB-DOCUMENTS (Portfolio Items)
// ==========================================

export interface FocusArea {
  _id: string;
  icon: string; // String reference to the LucideIcon
  title: LocalizedString;
  description: LocalizedString;
  metadata: {
    displayOrder: number;
    isActive: boolean;
  };
}

export interface Skill {
  _id: string;
  category: 'hard_skill' | 'soft_skill';
  subCategory: string; // e.g., "Languages", "Frameworks & Libraries", etc.
  name: LocalizedString;
  proficiencyLevel?: number; // 1-5 (Optional, useful for AI processing)
  metadata: {
    displayOrder: number;
  };
}

export interface Language {
  _id: string;
  language: LocalizedString;
  level: LocalizedString;
  frameworkOrStandard: string; // e.g., "CEFR"
  metadata: {
    displayOrder: number;
  };
}

export interface Experience {
  _id: string;
  companyUrl: string;
  timeline: {
    startDate: YearMonth;
    endDate: YearMonth | null; // null = "Present"
  };
  metadata: {
    showOnWebsite: boolean;
  };
  title: LocalizedString;
  company: LocalizedString;
  location: LocalizedString;
  briefDescription: LocalizedString;
  detailedDescription: LocalizedArray;
  techStackRefs: string[]; // Array of IDs referencing Skills
}

export interface Education {
  _id: string;
  institutionUrl: string;
  timeline: {
    startDate: YearMonth;
    courseworkEndDate?: YearMonth | null;
    endDate: YearMonth | null;
  };
  metadata: {
    ongoing: boolean;
    showOnWebsite: boolean;
    type: 'degree' | 'language_course' | 'certification' | (string & {});
  };
  degree: LocalizedString;
  institution: LocalizedString;
  country: LocalizedString;
  briefDescription: LocalizedString;
  highlights: LocalizedArray;
  detailedDescription: LocalizedArray;
  resumeDescription: LocalizedString;
}

export interface Project {
  _id: string;
  url: string;
  timeline: {
    startDate: YearMonth;
    endDate: YearMonth | null;
  };
  metadata: {
    showOnWebsite: boolean;
    priorityScore: number;
  };
  name: LocalizedString;
  briefDescription: LocalizedString;
  detailedDescription: LocalizedArray;
  techStackRefs: string[]; // Array of IDs referencing Skills
}

export interface Volunteering {
  _id: string;
  organizationUrl: string;
  timeline: {
    startDate: YearMonth;
    endDate: YearMonth | null;
  };
  metadata: {
    showOnWebsite: boolean;
  };
  roleTitle: LocalizedString;
  organization: LocalizedString;
  location: LocalizedString;
  briefDescription: LocalizedString;
  detailedDescription: LocalizedArray;
}

export interface Achievement {
  _id: string;
  link: string;
  dateIssued: YearMonth[];
  metadata: {
    displayTitle: LocalizedString;
    linkText: LocalizedString;
    showOnWebsite: boolean;
  };
  event: LocalizedString;
  eventType: LocalizedString;
  awardOrRole: LocalizedString;
  issuer: LocalizedString;
}

export interface Interest {
  _id: string;
  title: LocalizedString;
  description: LocalizedString;
  metadata: {
    showOnWebsite: boolean;
    displayOrder: number;
  };
}

// ==========================================
// 3. MAIN DOCUMENT (The Professional)
// ==========================================

export interface Professional {
  _id: string;
  name: string;
  contact: {
    email: string;
    phone?: string | null; // Excluded from public payloads by server/sanitizePortfolio.js
    website?: string | null; // Excluded from public payloads by server/sanitizePortfolio.js
    linkedin?: string | null;
    github?: string | null;
  };
  location: LocalizedString;
  metadata: {
    profilePicturePath: string;
    defaultLanguage: LanguageCode;
    websiteMaxProjects?: number; // 1-50; maximum number of projects shown on the website (defaults to 6 when missing or invalid)
  };
  i18n_strings: {
    tagline: LocalizedString;
    about: LocalizedString;
  };
  
  // Nested Arrays
  focusAreas: FocusArea[];
  skills: Skill[];
  languages: Language[];
  experiences: Experience[];
  education: Education[];
  projects: Project[];
  volunteering: Volunteering[];
  achievements: Achievement[];
  interests: Interest[];

  // Derived at build/API time from the `resumes` collection (not persisted on `professionals`)
  publicResumes?: Partial<Record<LanguageCode, string>>;
}

// ==========================================
// 4. EXTERNAL COLLECTIONS (AI History)
// ==========================================

export interface Resume {
  _id: string;
  professionalId: string; // Reference to Professional._id (ObjectId in MongoDB; readers also accept the string that older records hold)
  metadata: {
    generatedAt: Date | string; // Stored as an ISO 8601 string in UTC
    targetLanguage: LanguageCode;
    targetRole: string;
    targetCompany: string;
    targetCountry: string;
    templateUsed: string;
  };
  contentRefs?: { // Present only on the oldest resume records
    includedExperienceIds: string[];
    includedProjectIds: string[];
    includedEducationIds: string[];
    includedVolunteeringIds: string[];
    includedAchievementIds: string[];
    includedSkillIds: string[];
    includedInterestIds: string[];
  };
  resumeChoice?: { // Entries shown on a one-page resume (absent on master_cv and older records)
    entries: { section: string; id: string; title: string }[];
    about?: string; // Present only on generalist_online_resume
  };
  finalOutput: {
    latexPromptContext: string;
    rawLatexCode: string;
    pdfUrl: string;
  };
}

export interface CoverLetter {
  _id: string;
  professionalId: string; // Reference to Professional._id (ObjectId in MongoDB; readers also accept the string that older records hold)
  metadata: {
    generatedAt: Date | string; // Stored as an ISO 8601 string in UTC
    targetLanguage: LanguageCode;
    targetRole: string;
    targetCompany: string;
    targetCountry: string;
    templateUsed: string;
  };
  finalOutput: {
    latexPromptContext: string;
    rawLatexCode: string;
    pdfUrl: string;
  };
}

// ==========================================
// 5. PUBLIC PORTFOLIO PAYLOAD (Sanitized Allowlist)
// ==========================================

export interface PublicContact {
  email?: string;
  linkedin?: string | null;
  github?: string | null;
}

export interface PublicFocusArea {
  _id: string;
  icon: string;
  title: LocalizedString;
  description: LocalizedString;
  metadata: {
    displayOrder: number;
    isActive: boolean;
  };
}

export interface PublicSkill {
  _id: string;
  name: LocalizedString;
  category: Skill['category'];
}

export interface PublicLanguage {
  _id: string;
  language: LocalizedString;
  level: LocalizedString;
  metadata: {
    displayOrder: number;
  };
}

export interface PublicExperience {
  _id: string;
  title: LocalizedString;
  company: LocalizedString;
  companyUrl: string;
  location: LocalizedString;
  timeline: {
    startDate: YearMonth;
    endDate: YearMonth | null;
  };
  detailedDescription: LocalizedArray;
  metadata: {
    showOnWebsite: boolean;
  };
}

export interface PublicEducation {
  _id: string;
  degree: LocalizedString;
  institution: LocalizedString;
  institutionUrl: string;
  country: LocalizedString;
  timeline: {
    startDate: YearMonth;
    endDate: YearMonth | null;
    courseworkEndDate?: YearMonth | null;
  };
  briefDescription: LocalizedString;
  metadata: {
    ongoing: boolean;
    showOnWebsite: boolean;
  };
}

export interface PublicProject {
  _id: string;
  name: LocalizedString;
  url: string;
  briefDescription: LocalizedString;
  techStackRefs: string[];
  metadata: {
    priorityScore: number;
    showOnWebsite: boolean;
  };
}

export interface PublicVolunteering {
  _id: string;
  roleTitle: LocalizedString;
  organization: LocalizedString;
  organizationUrl: string;
  location: LocalizedString;
  timeline: {
    startDate: YearMonth;
    endDate: YearMonth | null;
  };
  briefDescription: LocalizedString;
  metadata: {
    showOnWebsite: boolean;
  };
}

export interface PublicAchievement {
  _id: string;
  link: string;
  dateIssued: YearMonth[];
  metadata: {
    displayTitle: LocalizedString;
    linkText: LocalizedString;
    showOnWebsite: boolean;
  };
}

export interface PublicPortfolio {
  name: string;
  contact: PublicContact;
  location: LocalizedString;
  i18n_strings: {
    tagline: LocalizedString;
    about: LocalizedString;
  };
  focusAreas: PublicFocusArea[];
  skills: PublicSkill[];
  languages: PublicLanguage[];
  experiences: PublicExperience[];
  education: PublicEducation[];
  projects: PublicProject[];
  volunteering?: PublicVolunteering[]; // Absent from snapshots written before the block existed
  achievements: PublicAchievement[];
  publicResumes?: Partial<Record<LanguageCode, string>>;
}
