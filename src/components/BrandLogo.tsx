interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-9 w-auto' }: BrandLogoProps) {
  return (
    <img
      src="/student-wow-deals-logo.svg"
      alt="Student Wow Deals"
      width={184}
      height={36}
      decoding="async"
      fetchPriority="high"
      className={`block select-none object-contain ${className}`}
    />
  );
}
