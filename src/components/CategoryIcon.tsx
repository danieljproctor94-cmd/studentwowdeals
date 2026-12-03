import {
  BookOpen,
  Code2,
  Dumbbell,
  Laptop,
  Plane,
  PlayCircle,
  Shirt,
  Utensils,
} from 'lucide-react';
import type { CategoryInfo } from '../types/deal';

const ICON_MAP = {
  Laptop,
  Shirt,
  Utensils,
  PlayCircle,
  Code2,
  Plane,
  Dumbbell,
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
