// HABLA B2 모노그램 로고
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo-svg">
      <rect x="0.5" y="0.5" width="39" height="39" rx="10" fill="#9E5866" />
      <text
        x="20"
        y="28"
        textAnchor="middle"
        fontFamily="'Cormorant Garamond', Georgia, 'Times New Roman', serif"
        fontSize="25"
        fontWeight="600"
        fill="#FFFDF9"
      >
        H
      </text>
      <circle cx="29.5" cy="27" r="1.6" fill="#E8BFC4" />
    </svg>
  );
}
