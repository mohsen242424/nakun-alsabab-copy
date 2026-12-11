interface BrandSparkProps {
  className?: string;
}

export function BrandSpark({ className = 'h-3 w-3' }: BrandSparkProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M8 0.75C8.55 5.45 10.55 7.45 15.25 8C10.55 8.55 8.55 10.55 8 15.25C7.45 10.55 5.45 8.55 0.75 8C5.45 7.45 7.45 5.45 8 0.75Z" />
    </svg>
  );
}
