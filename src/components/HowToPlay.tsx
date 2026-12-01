// Нүүр хуудасны "Хэрхэн тоглох" хэсэг: явц, алтан дүрэм, илүү хөгжилтэй тоглох зөвлөмж.
// Бүх хэрэгт ерөнхий. Хэрэг тус бүрийн онцгой дүрэм (жишээ нь Улаан вагоны шөнө) тоглоом дотор гарна.
import type { CSSProperties } from "react";

const STEPS: [string, string][] = [
  ["Өрөө нээ", "Хост хэргээ сонгоод \"ӨРӨӨ НЭЭХ\" дарна. Том дэлгэц эсвэл ширээний голд тавьсан утсан дээр QR код гарна."],
  ["Утсаараа нэгд", "Хүн бүр QR уншуулж, нэрээ бичээд нэгдэнэ. Тоглоом эхлэхэд хүн бүрт нууц дүр санамсаргүй оногдоно. Таны дүрийг зөвхөн та харна."],
  ["Дүрээ унш", "\"Нууц\" хэсэгт таны хэн болох, юу нуух, юу мэдэх нь бичигдсэн. Нэг нь алуурчин, гэхдээ хэн гэдгийг зөвхөн тэр өөрөө мэднэ."],
  ["Ярилц, сэжиглэ", "Шат бүрт шинэ сэжүүр нээгдэнэ. Хүн бүр хаана байснаа хэлж, бусдаас асууж, зөрчил хайна. Байршил хэсэгт хаана байснаа тэмдэглэнэ."],
  ["Санал өг", "Сүүлийн шатны дараа хүн бүр утсаараа алуурчныг нууцаар сонгоно. Олонхын санал алуурчинд очвол бусад нь ялна."],
  ["Тайлал", "Хариулт, хүн бүрийн нууц нээгдэнэ. Тоглоомын хамгийн хөгжилтэй хэсэг бол энэ."],
];

const RULES = [
  "Алуурчнаас бусад нь аллагын тухай худал хэлж болохгүй.",
  "Харин нууцаа нуух, хариулахгүй байх, сэдвээ өөрчлөх эрхтэй.",
  "Карт тань \"заавал хэлнэ\" гэвэл тухайн шатандаа заавал хэлнэ.",
  "Нийтийн сэжүүр бол үнэн. Түүнийг хэн ч үгүйсгэж чадахгүй.",
  "Утсаа бусдад бүү үзүүл. Агуулгыг нь өөрийн үгээр хэлж болно.",
];

const TIPS: [string, string][] = [
  ["Дүрдээ бүрэн ор", "Өөрийн биш, дүрийнхээ нэрээр ярь. Зан авир, сэтгэл хөдлөлийг нь тогло. Боломжтой бол хувцаслаарай."],
  ["Гол асуулт тавь", "\"Тэр үед та хаана байсан бэ?\" Энэ бол бараг бүх хэргийн түлхүүр. Хүн бүрээс хариулт шаард."],
  ["Тодорхой асуу", "\"Та юу мэдэх вэ\" гэхээс \"Та 21:44-д хаана байсан бэ\" гэвэл үр дүнтэй."],
  ["Цагийн хэлхээс зур", "Цаасан дээр хэн хэдэн цагт хаана байсныг бич. Хоёр хүний хэлсэн зүйл таарахгүй бол нэг нь нуугаад байна."],
  ["Нууц = алуурчин биш", "Хүн бүрт нууц бий. Хэн нь аллагын тухай худал хэлж байгааг л хай."],
  ["Алуурчин бол тайван бай", "Хэт чимээгүй байвал сэжиг төрүүлнэ. Бусдын нууцыг ашиглаж анхаарлыг шилжүүл."],
  ["Хост яриаг чиглүүл", "Яриа гацвал \"Хэн тэр өрөөнд орох боломжтой байсан бэ?\" гэж асуу. Цаг хэмжигчийг сунгаж болно."],
  ["Орчноо бэлд", "Гэрлээ бүдгэрүүлж, лаа асааж, хэргийн цаг үед тохирох хөгжим тавиарай. Ундаа, зууш авч суу."],
];

export default function HowToPlay() {
  return (
    <section id="how-to-play" style={st.wrap}>
      <div className="kh-eyebrow">ХЭРХЭН ТОГЛОХ</div>
      <h2 style={st.h2}>Нэг ширээ. Нэг алуурчин.</h2>
      <p style={st.lead}>
        Найз нөхөдтэйгөө нэг дор цуглаад хүн бүр утсаа гаргана. Ширээний ард суугаа хүн бүр сэжигтэн, бүгд
        нууцтай. Харин тэдний нэг нь алуурчин бөгөөд зөвхөн тэр л худлаа ярих эрхтэй.
      </p>

      <div style={st.facts}>
        <span><b style={st.factNum}>4-8</b>тоглогч</span>
        <span><b style={st.factNum}>45-75</b>минут</span>
        <span><b style={st.factNum}>1</b>утас хүн бүрт</span>
      </div>

      <ol style={st.steps}>
        {STEPS.map(([t, d], i) => (
          <li key={t} style={st.step}>
            <span style={st.stepNo}>{String(i + 1).padStart(2, "0")}</span>
            <span>
              <span style={st.stepTitle}>{t}</span>
              <span style={st.stepText}>{d}</span>
            </span>
          </li>
        ))}
      </ol>

      <div style={st.rules}>
        <div className="kh-eyebrow" style={{ color: "var(--kh-gold)" }}>АЛТАН ДҮРЭМ</div>
        <ul style={st.ruleList}>
          {RULES.map((r) => (
            <li key={r} style={st.rule}>
              <span style={st.ruleMark}>—</span>
              {r}
            </li>
          ))}
        </ul>
      </div>

      <h3 style={st.h3}>Илүү сонирхолтой болгохын тулд</h3>
      <div style={st.tips}>
        {TIPS.map(([t, d]) => (
          <div key={t} style={st.tip}>
            <div style={st.tipTitle}>{t}</div>
            <div style={st.tipText}>{d}</div>
          </div>
        ))}
      </div>

      <a href="#all-cases" className="kh-btn kh-btn-primary" style={st.cta}>
        ХЭРЭГ СОНГОХ
      </a>
    </section>
  );
}

const st: Record<string, CSSProperties> = {
  wrap: { position: "relative", padding: "32px 24px 48px", borderTop: "1px solid var(--kh-line)" },
  h2: { margin: "6px 0 10px", fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 30, lineHeight: 1.05 },
  lead: { margin: 0, fontSize: 15, lineHeight: 1.6, color: "#cfc9c0" },
  facts: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", margin: "20px 0 8px", borderTop: "1px solid var(--kh-line)", borderBottom: "1px solid var(--kh-line)", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "var(--kh-muted)", textAlign: "center" },
  factNum: { display: "block", padding: "10px 0 2px", fontFamily: "var(--kh-serif)", fontSize: 24, fontWeight: 900, color: "var(--kh-ivory)", letterSpacing: 0 },
  steps: { listStyle: "none", margin: "20px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 16 },
  step: { display: "flex", gap: 14, alignItems: "flex-start" },
  stepNo: { flex: "none", width: 36, fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 22, color: "var(--kh-red)", lineHeight: 1 },
  stepTitle: { display: "block", fontSize: 13, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase" },
  stepText: { display: "block", marginTop: 4, fontSize: 14, lineHeight: 1.55, color: "#cfc9c0" },
  rules: { margin: "28px 0", padding: "18px 18px 16px", background: "var(--kh-panel)", borderLeft: "3px solid var(--kh-gold)" },
  ruleList: { listStyle: "none", margin: "10px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 8 },
  rule: { display: "flex", gap: 8, fontSize: 14, lineHeight: 1.5 },
  ruleMark: { color: "var(--kh-gold)", flex: "none" },
  h3: { margin: "0 0 14px", fontFamily: "var(--kh-serif)", fontWeight: 900, fontSize: 22 },
  tips: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 200px), 1fr))", gap: 10 },
  tip: { padding: "14px 14px 12px", background: "var(--kh-panel)", borderTop: "2px solid var(--kh-red)" },
  tipTitle: { fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" },
  tipText: { marginTop: 6, fontSize: 13, lineHeight: 1.5, color: "#cfc9c0" },
  cta: { marginTop: 28, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" },
};
