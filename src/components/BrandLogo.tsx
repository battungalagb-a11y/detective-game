// Лого: brand.name-ээс. Эхний үг цагаан, сүүлийн үг улаан ("Liar Night").
import { brandLogo } from "@/lib/brand";

export function BrandLogo({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={className} style={style}>
      <span style={{ color: "#fff" }}>{brandLogo.first}</span>{" "}
      <span style={{ color: "#c8101e" }}>{brandLogo.last}</span>
    </span>
  );
}
