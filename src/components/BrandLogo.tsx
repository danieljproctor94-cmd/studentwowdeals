interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 select-none font-extrabold tracking-tight leading-none ${className}`}
      aria-label="Student Wow Deals"
    >
      <span className="text-[22px] sm:text-[24px]">w</span>
      <svg
        viewBox="0 0 28 28"
        className="mx-[1px] h-[20px] w-[20px] sm:h-[22px] sm:w-[22px] shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="14"
          cy="14"
          r="9.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
        />
      </svg>
      <span className="text-[22px] sm:text-[24px]">wdeals</span>
    </span>
  );
}
