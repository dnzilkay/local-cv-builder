export function BrandLogo({ className = "brand-logo" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 44 44"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="44" height="44" rx="13" fill="currentColor" />
      <path d="M13 8.5h13.3L33 15.2v20.3H13z" fill="#fffdf8" />
      <path d="M26.3 8.5v6.7H33" fill="#dce9e3" />
      <path d="M26.3 8.5v6.7H33" fill="none" stroke="#173f35" strokeWidth="1.4" />
      <path d="M17.5 21h10M17.5 25h7" stroke="#96aaa1" strokeLinecap="round" strokeWidth="1.6" />
      <path d="m18 30 2.3 2.2 5.2-5.4" fill="none" stroke="#df6b3c" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
    </svg>
  );
}
