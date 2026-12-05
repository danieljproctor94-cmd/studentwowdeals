export type CategoryId =
  | 'fashion'
  | 'food-drink'
  | 'entertainment'
  | 'health-fitness'
  | 'student-travel'
  | 'tech'
  | 'software'
  | 'study';

export type DealType = 'code' | 'local' | 'cashback' | 'free-trial' | 'exclusive';

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  iconName:
    | 'Laptop'
    | 'Shirt'
    | 'Utensils'
    | 'Ticket'
    | 'Code2'
    | 'Plane'
    | 'HeartPulse'
    | 'BookOpen';
}

export interface Deal {
  id: string;
  slug: string;
  brand: string;
  brandInitials: string;
  brandBg: string;
  brandText: string;
  logoUrl?: string;
  coverUrl?: string;
  location?: string;
  title: string;
  subtitle: string;
  discountBadge: string;
  discountValue: number;
  cashbackBonus?: string;
  category: CategoryId;
  type: DealType;
  code?: string;
  url: string;
  featuredCode?: boolean;
  featuredLocal?: boolean;
  trending?: boolean;
  verifiedCount: number;
  expiresInDays: number;
  requiresVerification: boolean;
  terms: string[];
  highlights: string[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning';
}

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  category: 'save-money' | 'make-money' | 'budgeting' | 'top-10-deals' | 'guides';
  categoryLabel: string;
  date: string;
  readTime: string;
  image: string;
  excerpt: string;
  featured?: boolean;
  content: string[];
}

export interface LocalListing {
  id: string;
  listingType: 'deals' | 'events' | 'rent';
  title: string;
  brand: string;
  category: string;
  location: string;
  country: string;
  phone?: string;
  badge: string;
  excerpt: string;
  coverUrl: string;
  logoUrl?: string;
  lat: number;
  lng: number;
  url: string;
}

export interface CountryItem {
  code: string;
  name: string;
  dealsCount: string;
  flag: string;
  image?: string;
  description: string;
}

export type UserRole = 'admin' | 'business' | 'student';

export interface UserProfileRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  studentEmail?: string | null;
  studentVerifiedAt?: string | null;
  wowId?: string | null;
  country: string;
  role: UserRole;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessDealAssignment {
  id: string;
  businessUserId: string;
  businessEmail?: string;
  businessName?: string;
  dealSlug: string;
  dealKind: string;
  dealBrand: string;
  dealTitle: string;
  createdAt: string;
}

export type DealEditRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ProposedDealChanges {
  brand?: string;
  title?: string;
  subtitle?: string;
  discountBadge?: string;
  location?: string;
  category?: CategoryId;
  terms?: string[];
  highlights?: string[];
  url?: string;
  coverUrl?: string;
  expiresInDays?: number;
}

export interface BusinessDealEditRequest {
  id: string;
  businessUserId: string;
  businessEmail: string;
  businessName: string;
  dealSlug: string;
  dealKind: string;
  requestType: 'edit' | 'new_deal';
  currentSnapshot: ProposedDealChanges;
  proposedChanges: ProposedDealChanges;
  changeSummary: string;
  status: DealEditRequestStatus;
  adminNote?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RedemptionMethod = 'qr' | 'manual' | 'nfc';

export interface InstoreRedemption {
  id: string;
  wowId: string;
  studentUserId?: string | null;
  studentName: string;
  studentInstitution?: string | null;
  businessUserId: string;
  businessName: string;
  dealSlug: string;
  dealTitle: string;
  discountBadge: string;
  method: RedemptionMethod;
  notes?: string | null;
  redeemedAt: string;
}

export type LeadStage =
  | 'new'
  | 'contacted'
  | 'meeting_scheduled'
  | 'proposal'
  | 'won'
  | 'lost';

export type LeadSource =
  | 'business_enquiry'
  | 'contact_form'
  | 'local_listing'
  | 'manual';

export interface LeadRecord {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  website: string;
  source: LeadSource;
  sourceRecordId?: string | null;
  stage: LeadStage;
  value: number;
  currency: string;
  lastContactedAt: string | null;
  nextMeetingAt: string | null;
  nextMeetingTitle: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
