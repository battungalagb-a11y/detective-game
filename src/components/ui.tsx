// Дахин ашиглагдах энгийн UI хэсгүүд: товч, карт, гарчиг
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "flex h-14 w-full items-center justify-center rounded-2xl text-lg font-semibold transition active:scale-[0.98] disabled:opacity-50";
const variants = {
  primary: "bg-accent text-black",
  secondary: "border border-border bg-surface text-foreground",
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
    <div className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>
      {children}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <Card className="border-accent/40 text-sm leading-relaxed text-muted">{children}</Card>
  );
}
