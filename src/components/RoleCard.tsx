// "Таны дүр" карт: дүрийн хөрөг зураг (байвал), нэр, нийтийн танилцуулга, одоогийн шат.
// Тоглогчийн утас (/play) болон дүр шалгах хуудас (/preview) хоёулаа ашиглана.
import type { ReactNode } from "react";
import { Card } from "@/components/ui";

export function RoleCard({
  name,
  description,
  portrait,
  children,
}: {
  name: string;
  description: string;
  portrait?: string | null;
  children?: ReactNode; // доор нь нэмэх мөр (шат г.м.)
}) {
  return (
    <Card className="border-accent/60">
      <div className="flex gap-4">
        {portrait && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portrait}
            alt={name}
            className="h-28 w-20 flex-none border border-gold/50 object-cover object-[center_20%]"
          />
        )}
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-highlight">Таны дүр</p>
          <h1 className="mt-1 text-2xl font-bold">{name}</h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}
