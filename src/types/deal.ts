export type CategoryId =
  | 'tech'
  | 'fashion'
  | 'food'
  | 'streaming'
  | 'software'
  | 'travel'
  | 'fitness'
  | 'study';

export type DealType = 'code' | 'cashback' | 'free-trial' | 'exclusive';

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  iconName:
    | 'Laptop'
    | 'Shirt'
    | 'Utensils'
    | 'PlayCircle'
    | 'Code2'
    | 'Plane'
    | 'Dumbbell'
    | 'BookOpen';
  accent: string;
}

export interface Deal {
  id: string;
  slug: string;
  brand: string;
  brandInitials: string;
  brandBg: string;
  brandText: string;
  title: string;
  subtitle: string;
  discountBadge: string;
  discountValue: number;
  cashbackBonus?: string;
  category: CategoryId;
  type: DealType;
  code?: string;
  url: string;
  featured?: boolean;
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
