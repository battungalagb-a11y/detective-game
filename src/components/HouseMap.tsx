"use client";

import { useState, type CSSProperties } from "react";
import type { CaseMap, MapRoom } from "@/lib/maps";

export type MapToken = { id: string; name: string; short?: string; portrait?: string | null; roomId: string };

// Бүх хэрэгт ижил ажиллах хэргийн газрын зураг (байшин, вагон г.м.).
// props
//   map           lib/maps.ts доторх нэг хэргийн зураг
//   tokens        тоглогчдын тэмдэглэсэн байршил (дараагийн шатанд Supabase-ээр)
//   onRoomTap     өрөө дээр дарахад (өгөөгүй бол өрөөний тайлбарыг доор харуулна)
//   selectedRoom  гаднаас тодруулах өрөөний id
//   onPin         өгвөл тайлбарын доор "БИ ЭНД БАЙСАН" товч гарна (null = арилгах)
//   myRoomId      миний тэмдэглэсэн өрөө
export default function HouseMap({
  map,
  tokens = [],
  onRoomTap,
  selectedRoom,
  onPin,
  myRoomId,
  pinBusy,
}: {
  map: CaseMap;
  tokens?: MapToken[];
  onRoomTap?: (room: MapRoom) => void;
  selectedRoom?: string | null;
  onPin?: (roomId: string | null) => void;
  myRoomId?: string | null;
  pinBusy?: boolean;
}) {
  const [floorId, setFloorId] = useState(map.floors[0].id);
  const [picked, setPicked] = useState<MapRoom | null>(null);
  const floor = map.floors.find((f) => f.id === floorId) ?? map.floors[0];
  const active = selectedRoom ?? picked?.id ?? null;

  const tokensIn = (roomId: string) => tokens.filter((t) => t.roomId === roomId);
  const floorOfRoom = (roomId: string) => map.floors.find((f) => f.rooms.some((r) => r.id === roomId))?.id;

  const tap = (r: MapRoom) => {
    if (onRoomTap) onRoomTap(r);
    else setPicked((p) => (p?.id === r.id ? null : r));
  };

  return (
    <div>
      {map.floors.length > 1 && (
        <div role="tablist" style={s.tabs}>
          {map.floors.map((f) => {
            const count = tokens.filter((t) => floorOfRoom(t.roomId) === f.id).length;
            const on = f.id === floor.id;
            return (
              <button key={f.id} type="button" role="tab" aria-selected={on} onClick={() => setFloorId(f.id)} style={{ ...s.tab, ...(on ? s.tabOn : null) }}>
                {f.label}
                {count > 0 && <span style={s.tabCount}>{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div style={{ ...s.frame, aspectRatio: `${map.width} / ${map.height}` }}>
        {floor.rooms.map((r) => {
          const here = tokensIn(r.id);
          const on = active === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => tap(r)}
              aria-pressed={on}
              aria-label={r.label + (here.length ? `, ${here.length} хүн` : "")}
              style={{
                ...s.room,
                ...kindStyle(r),
                left: pct(r.x, map.width),
                top: pct(r.y, map.height),
                width: pct(r.w, map.width),
                height: pct(r.h, map.height),
                ...(on ? s.roomOn : null),
              }}
            >
              <span style={s.roomLabel}>{r.label}</span>
              {r.note && !here.length && <span style={s.noteDot} aria-hidden />}
              {here.length > 0 && (
                <span style={s.tokens}>
                  {here.map((t) =>
                    t.portrait ? (
                      <img key={t.id} src={t.portrait} alt={t.name} title={t.name} style={s.token} />
                    ) : (
                      <span
                        key={t.id}
                        title={t.name}
                        style={{ ...s.token, ...s.tokenText }}
                      >
                        {(t.short ?? t.name).slice(0, 2)}
                      </span>
                    ),
                  )}
                </span>
              )}
            </button>
          );
        })}

        {floor.markers.map((m) =>
          m.type === "camera" ? (
            <span key={m.id} style={{ ...s.camera, left: pct(m.x, map.width), top: pct(m.y, map.height) }} title={m.label}>
              <span style={s.camDot} />
              {m.label}
            </span>
          ) : (
            <span
              key={m.id}
              title={m.label}
              style={{ ...s.window, left: pct(m.x, map.width), top: pct(m.y, map.height), width: pct(m.w ?? 0, map.width), height: pct(m.h ?? 0, map.height) }}
            />
          ),
        )}
      </div>

      {!onRoomTap && (
        <div style={s.info} aria-live="polite">
          {picked ? (
            <>
              <div style={s.infoTitle}>{picked.label}</div>
              {picked.note && <div style={s.infoNote}>{picked.note}</div>}
              {tokensIn(picked.id).length > 0 ? (
                <div style={s.infoWho}>Энд байсан гэж: {tokensIn(picked.id).map((t) => t.name).join(", ")}</div>
              ) : (
                !picked.note && <div style={s.infoHint}>Энд хэн ч тэмдэглээгүй байна.</div>
              )}
              {onPin && (
                <button
                  type="button"
                  disabled={pinBusy}
                  onClick={() => onPin(myRoomId === picked.id ? null : picked.id)}
                  style={{ ...s.pinBtn, ...(myRoomId === picked.id ? s.pinBtnOff : null), opacity: pinBusy ? 0.5 : 1 }}
                >
                  {myRoomId === picked.id ? "ТЭМДЭГЛЭГЭЭГ АРИЛГАХ" : "📍 БИ ЭНД БАЙСАН"}
                </button>
              )}
            </>
          ) : (
            <div style={s.infoHint}>
              {onPin && map.placeTimeLabel
                ? `${map.placeTimeLabel} та хаана байсан бэ? Өрөөгөө сонгоод тэмдэглэ.`
                : "Өрөө дээр дарж тайлбарыг харна. Улаан цэгтэй газарт тэмдэглэл бий."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

function kindStyle(r: MapRoom): CSSProperties | null {
  if (r.accent) return { background: "#2a0a0e", borderColor: "var(--accent)" };
  if (r.kind === "outdoor") return { background: "#0d0d0e", borderStyle: "dashed", borderColor: "#3a3a3e", color: "var(--muted)" };
  if (r.kind === "stairs") return { background: "repeating-linear-gradient(0deg, #141416 0 9px, #222226 9px 11px)" };
  if (r.kind === "small") return { background: "#17171a", color: "var(--muted)" };
  return null;
}

const s: Record<string, CSSProperties> = {
  tabs: { display: "flex", gap: 6, marginBottom: 10 },
  tab: { flex: 1, minHeight: 44, borderWidth: 1, borderStyle: "solid", borderColor: "var(--border)", background: "transparent", color: "var(--muted)", fontWeight: 800, fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 },
  tabOn: { borderColor: "var(--accent)", color: "var(--foreground)", background: "#160506" },
  tabCount: { minWidth: 18, height: 18, borderRadius: 9, background: "var(--accent)", color: "#fff", fontSize: 11, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 5px" },
  frame: { position: "relative", width: "100%", background: "#0a0a0b", border: "1px solid var(--border)", overflow: "hidden" },
  room: { position: "absolute", borderWidth: 1, borderStyle: "solid", borderColor: "#3a3a3e", background: "#111113", color: "var(--foreground)", padding: 4, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, cursor: "pointer", fontSize: 11, fontWeight: 600, textAlign: "center", transition: "box-shadow .2s, border-color .2s" },
  roomOn: { borderColor: "#ff3b3b", boxShadow: "inset 0 0 0 2px rgba(255,59,59,0.6), 0 0 18px rgba(200,16,30,0.5)", zIndex: 2 },
  roomLabel: { lineHeight: 1.15 },
  noteDot: { width: 6, height: 6, borderRadius: "50%", background: "var(--highlight)" },
  tokens: { display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "center", maxWidth: "100%" },
  token: { width: 22, height: 22, borderRadius: "50%", objectFit: "cover", objectPosition: "center 25%", border: "1.5px solid var(--gold)" },
  tokenText: { display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#3a0a10", color: "var(--foreground)", fontSize: 9, fontWeight: 800 },
  window: { position: "absolute", background: "#8f6bff", pointerEvents: "none" },
  camera: { position: "absolute", transform: "translate(-50%, -50%)", display: "flex", alignItems: "center", gap: 4, color: "var(--highlight)", fontSize: 9, fontWeight: 800, letterSpacing: "0.1em", pointerEvents: "none" },
  camDot: { width: 8, height: 8, borderRadius: "50%", background: "var(--accent)", boxShadow: "0 0 8px var(--accent)" },
  // Урт зураг дээр ч тайлбар харагдахаар дэлгэцийн доод хэсэгт наалдана
  info: { position: "sticky", bottom: 0, zIndex: 3, marginTop: 12, borderTop: "2px solid var(--accent)", padding: "12px 4px 14px", minHeight: 56, background: "var(--surface)" },
  infoTitle: { fontFamily: "var(--kh-serif), Georgia, serif", fontWeight: 900, fontSize: 20 },
  infoNote: { marginTop: 4, fontSize: 14, lineHeight: 1.5, color: "var(--gold)", fontStyle: "italic" },
  infoHint: { fontSize: 13, lineHeight: 1.5, color: "var(--muted)" },
  infoWho: { marginTop: 6, fontSize: 13, lineHeight: 1.5, color: "var(--foreground)" },
  pinBtn: { marginTop: 10, width: "100%", minHeight: 46, borderWidth: 0, borderStyle: "solid", borderColor: "var(--gold)", background: "var(--accent)", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: "0.16em", cursor: "pointer" },
  pinBtnOff: { borderWidth: 1, background: "transparent", color: "var(--gold)" },
};
