"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CatalogCase } from "@/lib/catalog";
import { api, normalizeCode, storageKeys, writeStored, CODE_LENGTH } from "@/lib/room";
import { isSupabaseConfigured } from "@/lib/supabase/client";

// Бөмбөрцгийн эгнээ: [өргөрөг, хавтасны тоо]
const ROWS: [number, number][] = [[-60, 8], [-30, 14], [0, 16], [30, 14], [60, 8]];
const RADIUS = 175;
// Хавтаснууд энэ дарааллаар давтагдана
const PATTERN = ["zaisan", "terelj", "zaisan", "soon", "zaisan", "ulaan-vagon", "soon"];

type Tile = { key: number; caseId: string; slug: string; img: string | null; label: string; transform: string };

function buildTiles(cases: CatalogCase[]): Tile[] {
  const out: Tile[] = [];
  let k = 0;
  let p = 0;
  ROWS.forEach(([lat, n], ri) => {
    for (let i = 0; i < n; i++) {
      const lon = (i * 360) / n + (ri % 2 ? 180 / n : 0);
      const slug = PATTERN[k % PATTERN.length];
      const c = cases.find((x) => x.slug === slug);
      let tile: Omit<Tile, "key" | "transform">;
      if (!c) tile = { caseId: "soon", slug: "soon", img: null, label: "Удахгүй" };
      else if (c.tiles.length) {
        const t = c.tiles[p++ % c.tiles.length];
        tile = { caseId: c.id, slug: c.slug, img: t.img, label: t.label };
      } else tile = { caseId: c.id, slug: c.slug, img: null, label: c.short };
      out.push({ ...tile, key: k, transform: `rotateY(${lon}deg) rotateX(${-lat}deg) translateZ(${RADIUS}px)` });
      k++;
    }
  });
  return out;
}

export default function SphereSelector({
  cases,
  comingSoon,
  playable,
}: {
  cases: CatalogCase[];
  comingSoon: CatalogCase;
  playable: string[]; // cases/*.json-д бэлэн байгаа тоглоомын id-ууд
}) {
  const tiles = useMemo(() => buildTiles(cases), [cases]);
  const [rot, setRot] = useState({ x: -12, y: 0 });
  const [hover, setHover] = useState<number | null>(null);
  const [selected, setSelected] = useState<CatalogCase | null>(null);
  const [joining, setJoining] = useState(false);
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const moved = useRef(false);
  const paused = useRef(false);

  paused.current = hover !== null || selected !== null || joining;

  useEffect(() => {
    let raf: number;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = () => {
      if (!drag.current && !paused.current && !reduce) setRot((r) => ({ ...r, y: r.y + 0.18 }));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, rx: rot.x, ry: rot.y };
    moved.current = false;
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved.current = true;
    setRot({ y: drag.current.ry + dx * 0.4, x: Math.max(-50, Math.min(50, drag.current.rx - dy * 0.3)) });
  };
  const onUp = () => {
    drag.current = null;
    setTimeout(() => (moved.current = false), 50);
  };

  const pick = (caseId: string) => {
    if (moved.current) return;
    setHover(null);
    setSelected(caseId === "soon" ? comingSoon : cases.find((c) => c.id === caseId) ?? null);
  };

  const openCount = cases.filter((c) => c.gameCaseId && playable.includes(c.gameCaseId)).length;

  return (
    <div className="kh" style={styles.screen}>
      <div style={styles.backdrop} />
      <div style={styles.glow} />
      <div style={styles.topLine} />
      <header style={styles.header}>
        <div style={styles.logo}>
          Хавтаст <span style={{ color: "var(--kh-red)" }}>хэрэг</span>
        </div>
        <button type="button" style={styles.login} onClick={() => setJoining(true)}>
          КОДООР НЭГДЭХ
        </button>
      </header>

      <section style={styles.hero}>
        <div className="kh-eyebrow">ХЭРГИЙН АРХИВ</div>
        <h1 style={styles.h1}>
          Аль хэргийг
          <br />
          <i style={{ fontWeight: 700, color: "var(--kh-red)" }}>тайлах</i> вэ?
        </h1>
      </section>

      <div style={styles.stage} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
        <div style={{ ...styles.sphere, transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>
          {tiles.map((t) => {
            const active = hover === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-label={t.label}
                onClick={() => pick(t.caseId)}
                onMouseEnter={() => setHover(t.key)}
                onMouseLeave={() => setHover((h) => (h === t.key ? null : h))}
                style={{
                  ...styles.tile,
                  transform: t.transform + (active ? " translateZ(60px) scale(1.9)" : ""),
                  borderColor: active ? "#ff3b3b" : "rgba(201,164,92,0.35)",
                  boxShadow: active ? "0 0 26px rgba(200,16,30,0.9)" : "0 4px 14px rgba(0,0,0,0.7)",
                }}
              >
                {t.img && <img src={t.img} alt="" style={styles.tileImg} draggable={false} />}
                {!t.img && t.slug === "terelj" && <div style={styles.tereljTile}>ТЭР<br />ЭЛЖ</div>}
                {!t.img && t.slug === "ulaan-vagon" && <div style={styles.vagonTile}>УЛААН<br />ВАГОН</div>}
                {!t.img && t.slug === "soon" && <div style={styles.soonTile}>?</div>}
                <span style={styles.tileLabel}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <footer style={styles.footer}>
        <span>{openCount} ХЭРЭГ НЭЭЛТТЭЙ</span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 7, height: 7, background: "var(--kh-red)", display: "inline-block" }} />
          ШИНЭ ХЭРЭГ УДАХГҮЙ
        </span>
      </footer>

      {selected && (
        <CaseSheet
          c={selected}
          ready={Boolean(selected.gameCaseId && playable.includes(selected.gameCaseId))}
          onClose={() => setSelected(null)}
        />
      )}
      {joining && <JoinSheet onClose={() => setJoining(false)} />}
    </div>
  );
}

function CaseSheet({ c, ready, onClose }: { c: CatalogCase; ready: boolean; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Өрөө нээх: сервер Supabase-д өрөө үүсгээд код, хостын түлхүүр буцаана
  const openRoom = async () => {
    if (!c.gameCaseId) return;
    if (!isSupabaseConfigured()) {
      setError("Supabase холбогдоогүй байна. .env.local файлаа шалгана уу.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { code, hostToken } = await api<{ code: string; hostToken: string }>("/api/rooms", {
        method: "POST",
        body: { caseId: c.gameCaseId },
      });
      writeStored(storageKeys.host(code), hostToken);
      router.push(`/host/${code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const label = busy ? "ӨРӨӨ НЭЭЖ БАЙНА…" : ready ? "ӨРӨӨ НЭЭХ" : c.id === "soon" ? "МЭДЭГДЭЛ АВАХ" : "УДАХГҮЙ НЭЭГДЭНЭ";

  return (
    <>
      <div style={styles.scrim} onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={c.title.replace("\n", " ")} style={styles.sheet}>
        <div style={{ ...styles.cover, background: c.cover ? "#000" : c.slug === "ulaan-vagon" ? "#3a0508" : "#120405" }}>
          {c.cover && <img src={c.cover} alt="" style={styles.coverImg} />}
          <div style={styles.coverShade} />
          <div className="kh-eyebrow" style={{ position: "absolute", left: 24, top: 22 }}>{c.no}</div>
          <div style={{ position: "absolute", left: 24, right: 24, bottom: 22 }}>
            <div style={styles.sheetTitle}>{c.title}</div>
            <div style={styles.tagline}>{c.tagline}</div>
          </div>
        </div>
        <div style={{ padding: "18px 24px 30px", display: "flex", flexDirection: "column", gap: 16 }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#cfc9c0" }}>{c.blurb}</p>
          <div style={styles.facts}>
            <Fact label="ТОГЛОГЧ" value={c.players} />
            <Fact label="ХУГАЦАА" value={c.time} />
            <Fact label="ҮНЭ" value={c.price} red />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="kh-btn kh-btn-primary"
              style={{ flex: 1, opacity: ready && !busy ? 1 : 0.5 }}
              disabled={!ready || busy}
              onClick={openRoom}
            >
              {label}
            </button>
            <button type="button" className="kh-btn kh-btn-ghost" onClick={onClose}>ХААХ</button>
          </div>
          {error && <p role="alert" style={styles.error}>{error}</p>}
        </div>
      </div>
    </>
  );
}

function JoinSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <>
      <div style={styles.scrim} onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Кодоор нэгдэх" style={{ ...styles.sheet, padding: "26px 24px 30px" }}>
        <div className="kh-eyebrow">ӨРӨӨНД НЭГДЭХ</div>
        <div style={{ ...styles.sheetTitle, fontSize: 30, margin: "8px 0 18px" }}>Өрөөний код</div>
        <form
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            const c = normalizeCode(code);
            if (c.length === CODE_LENGTH) router.push(`/join/${c}`);
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="ABCD"
            maxLength={CODE_LENGTH}
            autoCapitalize="characters"
            autoComplete="off"
            autoFocus
            aria-label="Өрөөний код"
            style={styles.codeInput}
          />
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="submit"
              className="kh-btn kh-btn-primary"
              style={{ flex: 1, opacity: code.length === CODE_LENGTH ? 1 : 0.5 }}
              disabled={code.length !== CODE_LENGTH}
            >
              НЭГДЭХ
            </button>
            <button type="button" className="kh-btn kh-btn-ghost" onClick={onClose}>ХААХ</button>
          </div>
        </form>
      </div>
    </>
  );
}

function Fact({ label, value, red }: { label: string; value: string; red?: boolean }) {
  return (
    <div style={{ padding: "10px 0" }}>
      <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", color: "var(--kh-muted)" }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2, color: red ? "var(--kh-red-soft)" : "var(--kh-ivory)" }}>{value}</div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  // Layout-ийн px-4 py-6 зайг нөхөж бүтэн дэлгэцэнд гаргана
  screen: { position: "relative", minHeight: "100dvh", margin: "-24px -16px", overflow: "hidden", userSelect: "none", color: "var(--kh-ivory)", fontFamily: "var(--kh-sans)" },
  backdrop: { position: "fixed", inset: 0, background: "var(--kh-black)", zIndex: -1 },
  glow: { position: "absolute", left: -80, right: -80, top: 190, height: 460, background: "radial-gradient(closest-side, rgba(200,16,30,0.45), rgba(110,11,20,0.15) 60%, rgba(7,7,7,0) 100%)", pointerEvents: "none" },
  topLine: { position: "absolute", left: 0, right: 0, top: 0, height: 2, background: "var(--kh-red)" },
  header: { position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "44px 24px 0" },
  logo: { fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 20 },
  login: { fontSize: 11, fontWeight: 600, letterSpacing: "0.18em", color: "var(--kh-gold)", background: "transparent", border: 0, padding: "10px 0", cursor: "pointer" },
  hero: { position: "relative", padding: "28px 24px 0" },
  h1: { margin: "6px 0 0", fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 40, lineHeight: 1 },
  stage: { position: "relative", height: 480, perspective: 1100, touchAction: "none", cursor: "grab" },
  sphere: { position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transformStyle: "preserve-3d" },
  tile: { position: "absolute", left: -28, top: -39, width: 56, height: 78, padding: 0, borderRadius: 3, overflow: "hidden", borderWidth: 1, borderStyle: "solid", background: "#141416", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", cursor: "pointer", transition: "transform 0.25s ease, box-shadow 0.25s ease", color: "var(--kh-ivory)" },
  tileImg: { width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%", display: "block" },
  tileLabel: { position: "absolute", left: 0, right: 0, bottom: 0, padding: "10px 3px 3px", background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.9))", fontSize: 7, fontWeight: 800, letterSpacing: "0.08em", textAlign: "center" },
  tereljTile: { position: "absolute", inset: 0, background: "#e9e4dc", color: "#070707", borderTop: "4px solid var(--kh-red)", fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 15, lineHeight: 0.95, padding: "18px 5px 0", textAlign: "left" },
  vagonTile: { position: "absolute", inset: 0, background: "#8c0a14", color: "var(--kh-ivory)", borderTop: "4px solid var(--kh-gold)", fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 12, lineHeight: 1, padding: "18px 5px 0", textAlign: "left" },
  soonTile: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 30, color: "var(--kh-red)" },
  footer: { display: "flex", justifyContent: "space-between", padding: "0 24px 34px", fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", color: "var(--kh-muted)" },
  scrim: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 10 },
  sheet: { position: "fixed", left: "50%", bottom: 0, transform: "translateX(-50%)", width: "100%", maxWidth: 480, background: "var(--kh-panel)", borderTop: "2px solid var(--kh-red)", zIndex: 11, maxHeight: "100dvh", overflowY: "auto" },
  cover: { position: "relative", height: 300, overflow: "hidden" },
  coverImg: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 25%" },
  coverShade: { position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(7,7,7,0.2) 0%, rgba(7,7,7,0) 30%, rgba(7,7,7,0.95) 100%)" },
  sheetTitle: { fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 44, lineHeight: 0.95, whiteSpace: "pre-line" },
  tagline: { marginTop: 10, fontFamily: "var(--kh-serif)", fontStyle: "italic", fontSize: 16, color: "var(--kh-gold)" },
  facts: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", borderTop: "1px solid var(--kh-line)", borderBottom: "1px solid var(--kh-line)" },
  error: { margin: 0, fontSize: 13, color: "var(--kh-red-soft)" },
  codeInput: { height: 60, width: "100%", border: "1px solid var(--kh-line)", borderRadius: 4, background: "var(--kh-black)", color: "var(--kh-ivory)", textAlign: "center", fontSize: 28, fontWeight: 800, letterSpacing: "0.4em", outline: "none" },
};
