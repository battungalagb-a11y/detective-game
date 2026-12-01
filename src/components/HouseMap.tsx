"use client";

import { useState, type CSSProperties } from "react";
import type { CaseMap, MapRoom } from "@/lib/maps";

// mine: энэ утасны тоглогчийн өөрийн тэмдэглэгээ (өөр өнгөөр)
export type MapToken = { id: string; name: string; short?: string; portrait?: string | null; roomId: string; mine?: boolean };
// Зураг дээр гарах сэжүүр (одоогийн шат хүртэл нээгдсэн, room-той нийтийн сэжүүр)
export type MapClue = { id: string; title: string; text: string; room?: string; stageIndex: number; stageTitle: string };

// Бүх хэрэгт ижил ажиллах хэргийн газрын зураг (байшин, вагон г.м.).
// Өнгө: алт = өгөгдсөн мэдээлэл (maps.ts), зааны яс = нээгдсэн сэжүүр, улаан = тоглогчийн тэмдэглэл.
// props
//   map           lib/maps.ts доторх нэг хэргийн зураг
//   tokens        тоглогчдын тэмдэглэсэн байршил (Supabase-ээр бүх утсанд)
//   clues         нээгдсэн сэжүүрүүд (room-той нь зураг дээр гарна)
//   currentStage  одоогийн шат (шинэ сэжүүрийг тодруулна)
//   onRoomTap     өрөө дээр дарахад (өгөөгүй бол өрөөний мэдээллийг доор жагсаана)
//   selectedRoom  гаднаас тодруулах өрөөний id
//   onPin         өгвөл "БИ ЭНД БАЙСАН" товч гарна (null = арилгах)
//   myRoomId      миний тэмдэглэсэн өрөө
export default function HouseMap({
  map,
  tokens = [],
  clues = [],
  currentStage,
  onRoomTap,
  selectedRoom,
  onPin,
  myRoomId,
  pinBusy,
}: {
  map: CaseMap;
  tokens?: MapToken[];
  clues?: MapClue[];
  currentStage?: number;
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
  const cluesIn = (roomId: string) => clues.filter((c) => c.room === roomId).sort((a, b) => b.stageIndex - a.stageIndex);
  const floorOfRoom = (roomId: string) => map.floors.find((f) => f.rooms.some((r) => r.id === roomId))?.id;
  const isNew = (c: MapClue) => currentStage !== undefined && c.stageIndex === currentStage && currentStage > 0;

  const tap = (r: MapRoom) => {
    if (onRoomTap) onRoomTap(r);
    else setPicked((p) => (p?.id === r.id ? null : r));
  };

  const here = picked ? tokensIn(picked.id) : [];
  const roomClues = picked ? cluesIn(picked.id) : [];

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

      <div style={s.legend} aria-hidden>
        <span style={s.legendItem}><span style={{ ...s.legendDot, background: "var(--gold)" }} />Өгөгдсөн</span>
        <span style={s.legendItem}><span style={{ ...s.legendBadge }}>🔎</span>Сэжүүр</span>
        <span style={s.legendItem}><span style={{ ...s.legendDot, background: "#3a0a10", outline: "1.5px solid var(--highlight)" }} />Тоглогч</span>
        {onPin && <span style={s.legendItem}><span style={{ ...s.legendDot, background: "var(--accent)" }} />Би</span>}
      </div>

      <div style={{ ...s.frame, aspectRatio: `${map.width} / ${map.height}` }}>
        {floor.rooms.map((r) => {
          const ppl = tokensIn(r.id);
          const cl = cluesIn(r.id);
          const fresh = cl.some(isNew);
          const on = active === r.id;
          return (
            <button
              key={r.id}
              type="button"
              className="map-room"
              onClick={() => tap(r)}
              aria-pressed={on}
              aria-label={r.label + (cl.length ? `, ${cl.length} сэжүүр` : "") + (ppl.length ? `, ${ppl.length} хүн` : "")}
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
              {/* Хайрцаг жижиг бол үсэг жижгэрч, бүр жижиг бол товч нэр гарна (globals.css .map-room) */}
              <span className="map-label map-label-full">{r.label}</span>
              <span className="map-label map-label-short">{r.short ?? r.label}</span>
              {r.note && <span style={s.noteDot} aria-hidden />}
              {cl.length > 0 && (
                <span style={{ ...s.clueBadge, ...(fresh ? s.clueBadgeNew : null) }} aria-hidden>
                  🔎{cl.length > 1 ? cl.length : ""}
                </span>
              )}
              {ppl.length > 0 && (
                <span style={s.tokens}>
                  {ppl.map((t) =>
                    t.portrait ? (
                      <img key={t.id} src={t.portrait} alt={t.name} title={t.name} style={{ ...s.token, ...(t.mine ? s.tokenMine : null) }} />
                    ) : (
                      <span key={t.id} title={t.name} style={{ ...s.token, ...s.tokenText, ...(t.mine ? s.tokenMine : null) }}>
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

      {/* Сонгосон өрөөний мэдээлэл: өгөгдсөн, сэжүүр, тоглогчид */}
      {!onRoomTap && (
        <div style={s.info} aria-live="polite">
          {picked ? (
            <>
              <div style={s.infoTitle}>{picked.label}</div>

              {picked.note && (
                <div style={s.infoBlock}>
                  <span style={s.infoTag}>Өгөгдсөн</span>
                  <div style={s.infoNote}>{picked.note}</div>
                </div>
              )}

              {roomClues.map((c) => (
                <div key={c.id} style={s.infoBlock}>
                  <span style={{ ...s.infoTag, ...s.infoTagClue }}>
                    Сэжүүр · {c.stageTitle.split(":")[0]}
                    {isNew(c) && " · шинэ"}
                  </span>
                  <div style={s.clueTitle}>{c.title}</div>
                  <div style={s.clueText}>{c.text}</div>
                </div>
              ))}

              {here.length > 0 && (
                <div style={s.infoBlock}>
                  <span style={{ ...s.infoTag, ...s.infoTagPlayer }}>Тоглогчид</span>
                  <div style={s.infoWho}>
                    Энд байсан гэж: {here.map((t) => (t.mine ? `${t.name} (та)` : t.name)).join(", ")}
                  </div>
                </div>
              )}

              {!picked.note && roomClues.length === 0 && here.length === 0 && (
                <div style={{ ...s.infoHint, marginTop: 6 }}>Энэ газарт одоогоор мэдээлэл алга.</div>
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
                ? `${map.placeTimeLabel} та хаана байсан бэ? Өрөөгөө сонгоод тэмдэглэ. `
                : ""}
              Өрөө дээр дарахад тэр газрын өгөгдсөн мэдээлэл, сэжүүр, тоглогчид жагсаалтаар гарна.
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
  legend: { display: "flex", flexWrap: "wrap", gap: "6px 14px", marginBottom: 8, fontSize: 11, color: "var(--muted)" },
  legendItem: { display: "inline-flex", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: "50%", display: "inline-block" },
  legendBadge: { display: "inline-flex", alignItems: "center", justifyContent: "center", height: 14, padding: "0 3px", fontSize: 9, background: "var(--foreground)", color: "#070707" },
  frame: { position: "relative", width: "100%", background: "#0a0a0b", border: "1px solid var(--border)", overflow: "hidden" },
  room: { position: "absolute", overflow: "visible", borderWidth: 1, borderStyle: "solid", borderColor: "#3a3a3e", background: "#111113", color: "var(--foreground)", padding: 4, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, cursor: "pointer", fontSize: 11, fontWeight: 600, textAlign: "center", transition: "box-shadow .2s, border-color .2s" },
  roomOn: { borderColor: "#ff3b3b", boxShadow: "inset 0 0 0 2px rgba(255,59,59,0.6), 0 0 18px rgba(200,16,30,0.5)", zIndex: 2 },
  noteDot: { position: "absolute", top: 4, left: 4, width: 7, height: 7, borderRadius: "50%", background: "var(--gold)", boxShadow: "0 0 6px rgba(201,164,92,0.7)" },
  clueBadge: { position: "absolute", top: 3, right: 3, display: "inline-flex", alignItems: "center", height: 15, padding: "0 3px", fontSize: 9, fontWeight: 800, background: "var(--foreground)", color: "#070707" },
  clueBadgeNew: { boxShadow: "0 0 0 2px var(--accent), 0 0 10px rgba(200,16,30,0.8)" },
  tokens: { display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "center", maxWidth: "100%" },
  token: { width: 22, height: 22, borderRadius: "50%", objectFit: "cover", objectPosition: "center 20%", border: "1.5px solid var(--highlight)" },
  tokenText: { display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#3a0a10", color: "var(--foreground)", fontSize: 9, fontWeight: 800 },
  tokenMine: { background: "var(--accent)", color: "#fff", border: "2px solid #fff" },
  window: { position: "absolute", background: "#8f6bff", pointerEvents: "none" },
  camera: { position: "absolute", transform: "translate(-50%, -50%)", display: "flex", alignItems: "center", gap: 4, color: "var(--highlight)", fontSize: 9, fontWeight: 800, letterSpacing: "0.1em", pointerEvents: "none" },
  camDot: { width: 8, height: 8, borderRadius: "50%", background: "var(--accent)", boxShadow: "0 0 8px var(--accent)" },
  // Урт зураг дээр ч мэдээлэл харагдахаар дэлгэцийн доод хэсэгт наалдана. Олон сэжүүртэй бол дотроо гүйлгэнэ.
  info: { position: "sticky", bottom: 0, zIndex: 3, marginTop: 12, borderTop: "2px solid var(--accent)", padding: "12px 4px 14px", minHeight: 56, maxHeight: "55vh", overflowY: "auto", background: "var(--surface)" },
  infoTitle: { fontFamily: "var(--kh-serif), Georgia, serif", fontWeight: 900, fontSize: 20 },
  infoBlock: { marginTop: 10 },
  infoTag: { display: "inline-block", padding: "1px 5px", fontSize: 9, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", borderWidth: 1, borderStyle: "solid", borderColor: "var(--gold)", color: "var(--gold)" },
  infoTagClue: { borderColor: "var(--foreground)", color: "var(--foreground)" },
  infoTagPlayer: { borderColor: "var(--highlight)", color: "var(--highlight)" },
  infoNote: { marginTop: 4, fontSize: 14, lineHeight: 1.5, color: "var(--gold)", fontStyle: "italic" },
  clueTitle: { marginTop: 4, fontSize: 14, fontWeight: 800 },
  clueText: { marginTop: 2, fontSize: 13, lineHeight: 1.5, whiteSpace: "pre-line", color: "#d9d3c9" },
  infoHint: { fontSize: 13, lineHeight: 1.5, color: "var(--muted)" },
  infoWho: { marginTop: 4, fontSize: 13, lineHeight: 1.5, color: "var(--foreground)" },
  pinBtn: { marginTop: 12, width: "100%", minHeight: 46, borderWidth: 0, borderStyle: "solid", borderColor: "var(--gold)", background: "var(--accent)", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: "0.16em", cursor: "pointer" },
  pinBtnOff: { borderWidth: 1, background: "transparent", color: "var(--gold)" },
};
