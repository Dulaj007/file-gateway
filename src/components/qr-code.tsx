import { encode } from "uqr";

export function QrCode({ text, className }: { text: string; className?: string }) {
  const { data, size } = encode(text, { border: 0 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label="QR code of the link"
      shapeRendering="crispEdges"
      className={className}
    >
      {/* Always dark on white, whatever the theme: some cameras read nothing else. */}
      <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
