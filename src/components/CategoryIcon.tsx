import {
  BookOpen,
  Code2,
  HeartPulse,
  Laptop,
  Plane,
  Shirt,
  Ticket,
  Utensils,
} from 'lucide-react';
import type { CategoryInfo } from '../types/deal';

const ICON_MAP = {
  Laptop,
  Shirt,
  Utensils,
  Ticket,
  Code2,
  Plane,
  HeartPulse,
  BookOpen,
} as const;

interface CategoryIconProps {
  name: CategoryInfo['iconName'];
  className?: string;
}

export function CategoryIcon({ name, className = 'h-4 w-4' }: CategoryIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}
