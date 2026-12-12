export function LogoMark({ className = "size-8", framed = true }: { className?: string; framed?: boolean }) {
  const stroke = framed ? "#b9ff42" : "currentColor";

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      {framed && <rect width="64" height="64" rx="14" fill="#0b0d0c" />}
      <path
        d="M34.41 45.64A17.5 17.5 0 1 1 45.64 34.41"
        fill="none"
        stroke={stroke}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path d="M32.5 32.5 49 49" stroke={stroke} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M41 49H49V41" fill="none" stroke={stroke} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
