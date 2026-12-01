// Дахин ашиглагдах энгийн UI хэсгүүд: товч, карт, гарчиг (Liar Night загвар, нэр нь lib/brand.js-ээс)
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import type { ButtonHTMLAttributes, ReactNode } from "react";

// Хурц булантай, үсэг хоорондын зайтай том үсэгтэй товч
const base =
  "flex h-14 w-full items-center justify-center px-4 text-center text-[13px] font-extrabold uppercase tracking-[0.16em] transition active:scale-[0.98] disabled:opacity-50";
const variants = {
  primary: "bg-accent text-white shadow-[0_8px_24px_rgba(200,16,30,0.35)]",
  secondary: "border border-gold bg-transparent text-gold",
};

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}

export function LinkButton({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`border border-border bg-surface p-5 ${className}`}>
      {children}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <Card className="border-accent/50 text-sm leading-relaxed text-muted">{children}</Card>
  );
}

// Хуудасны дээд хэсэг: улаан зураас, лого (нүүр хуудас руу буцна), жижиг улаан шошго
export function BrandBar({ eyebrow }: { eyebrow?: ReactNode }) {
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-20 h-0.5 bg-accent" />
      <header className="flex items-center justify-between pt-2">
        <Link href="/" className="font-serif text-lg font-black">
          <BrandLogo />
        </Link>
        {eyebrow && <span className="text-[11px] font-extrabold tracking-[0.22em] text-highlight">{eyebrow}</span>}
      </header>
    </>
  );
}

// Жижиг улаан том үсэгтэй шошго (жишээ нь "ӨРӨӨНИЙ КОД")
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[11px] font-extrabold uppercase tracking-[0.28em] text-highlight ${className}`}>{children}</p>;
}
