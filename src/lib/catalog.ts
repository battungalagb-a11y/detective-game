import { sessionNo } from "@/lib/brand";

// Нийтэд харагдах хэргийн жагсаалт (бөмбөрцөг, хэргийн дэлгэрэнгүй цонх, бүх хэргийн жагсаалт).
// Энд нууц мэдээлэл, алуурчин, хариулт ХЭЗЭЭ Ч бүү бич. Энэ файл хөтөч рүү очдог.
// gameCaseId нь cases/*.json доторх "id". Тоглоомын JSON бэлэн болоогүй бол null.

export type CastMember = {
  name: string;
  role: string; // нийтийн танилцуулгын нэг үг (жишээ "Эхнэр")
  img?: string; // public/portraits доторх зураг (байхгүй бол нэрээр нь харуулна)
};

export type CatalogCase = {
  id: string;
  gameCaseId: string | null;
  // Нэг дэлгэцийн хувилбар гэх мэт тусдаа хуудас. Хэргийн цонхонд холбоос болж гарна.
  playUrl?: string;
  slug: string;
  no: string;
  title: string;
  short: string;
  tagline: string;
  blurb: string;
  players: string;
  time: string;
  price: string;
  free: boolean;
  // Бөмбөрцгийн бичгэн хавтас: хоёр мөр бичиг, өнгө
  tile: { lines: [string, string]; theme: "ivory" | "red" | "black" };
  // Хэргийн цонхонд ээлжлэн гарах дүрүүд (нийтийн нэр, үүрэг)
  cast: CastMember[];
};

export const CASES: CatalogCase[] = [
  {
    id: "000",
    gameCaseId: "terelj",
    playUrl: "https://claude.ai/artifact/VqTWn7w6vLBqnbPe7eWXNc",
    slug: "terelj",
    no: sessionNo("000"),
    title: "Тэрэлжийн\nшөнө",
    short: "Тэрэлж",
    tagline: "Цас. Мөр. Нэг худал.",
    blurb:
      "Цасан шөнө амралтын газрын байшинд барилгын компанийн захирал олдов. Цас 23:30-д зогссон тул түүнээс хойших мөр бүр үлджээ. Та нарын нэг нь алуурчин. Анх удаа тоглож буй хүмүүст.",
    players: "4-6",
    time: "45-60 мин",
    price: "Үнэгүй",
    free: true,
    tile: { lines: ["ТЭР", "ЭЛЖ"], theme: "ivory" },
    cast: [
      { name: "Тэмүүлэн", role: "Хамтрагч" },
      { name: "Анужин", role: "Хүү" },
      { name: "Сарнай", role: "Туслах" },
      { name: "Болд", role: "Харуул" },
      { name: "Номин", role: "Эхнэр" },
      { name: "Оюунаа", role: "Бармен" },
    ],
  },
  {
    id: "001",
    gameCaseId: "zaisan",
    slug: "zaisan",
    no: sessionNo("001"),
    title: "Зайсангийн\nсүүлчийн зоог",
    short: "Зайсан",
    tagline: "Найман зочин. Нэг хор. Арван хоёр минутын харанхуй.",
    blurb:
      "Галерейн эзэн төрсөн өдрийн зоогийн дараа ажлын өрөөндөө нас барав. Хүн бүр нууцтай, гэхдээ худал хэлэх эрхтэй нь ганцхан.",
    players: "5-8",
    time: "60-75 мин",
    price: "Үнэгүй",
    free: true,
    tile: { lines: ["ЗАЙ", "САН"], theme: "black" },
    cast: [
      { name: "Сэлэнгэ", role: "Эхнэр", img: "/portraits/selenge.jpg" },
      { name: "Мөнх", role: "Гэр бүлийн эмч", img: "/portraits/munkh.jpg" },
      { name: "Тэнүүн", role: "Зээ хүү", img: "/portraits/tenuun.jpg" },
      { name: "Ариун", role: "Охин, зураач", img: "/portraits/ariun.jpg" },
      { name: "Даваа", role: "Сэргээн засварлагч", img: "/portraits/davaa.jpg" },
      { name: "Хулан", role: "Гэрийн үйлчлэгч", img: "/portraits/khulan.jpg" },
      { name: "Батцэцэг", role: "Гэр бүлийн хуульч", img: "/portraits/battsetseg.jpg" },
      { name: "Оюун", role: "Урлагийн сэтгүүлч", img: "/portraits/oyun.jpg" },
    ],
  },
  {
    id: "003",
    gameCaseId: "ulaan-vagon",
    slug: "ulaan-vagon",
    no: sessionNo("003"),
    title: "Улаан\nвагон",
    short: "Улаан вагон",
    tagline: "Бээжин. Москва. Гурван шөнө.",
    blurb:
      "Эрээнд дугуй солих үеэр түгжээтэй вагонд зорчигч нас барав. Өдөр бүр сэжигтнээ сонгоно. Буруу сонговол шөнө дахин хүн алагдаж, сүнс болно.",
    players: "6-8",
    time: "3 шөнө",
    price: "Үнэгүй",
    free: true,
    tile: { lines: ["УЛААН", "ВАГОН"], theme: "red" },
    cast: [
      { name: "Лхагва", role: "Вагоны дарга", img: "/portraits/lhagva.jpg" },
      { name: "Ван Лэй", role: "Худалдаачин", img: "/portraits/wang-lei.jpg" },
      { name: "Ирина", role: "Эмч", img: "/portraits/irina.jpg" },
      { name: "Батжаргал", role: "Хуучин цэрэг", img: "/portraits/batjargal.jpg" },
      { name: "Солонго", role: "Блогер оюутан", img: "/portraits/solongo.jpg" },
      { name: "Дмитрий", role: "Гэрэл зурагчин", img: "/portraits/dmitri.jpg" },
      { name: "Оюунчимэг", role: "Тэтгэвэрт багш" },
      { name: "Ганаа", role: "Хар хувцастай залуу" },
    ],
  },
  {
  id: "002",
  gameCaseId: "khuvsgul",        // cases/khuvsgul.json файлын id
  slug: "khuvsgul",
  no: sessionNo("002"),
  title: "Хөвсгөлийн\nбуудал",
  short: "Хөвсгөл",
  tagline: "Нэг товч өгүүлбэр",
  blurb: "Хэргийн товч танилцуулга (нууцгүй)",
  players: "5-8",
  time: "60 мин",
  price: "Үнэгүй",
  free: true,
  tile: { lines: ["ХӨВС", "ГӨЛ"], theme: "black" },   // бөмбөрцгийн хавтас
  cast: [
    { name: "Төгөлдөр", role: "Тогооч", img: "/portraits/tuguldur.jpg" },
    // ... бусад дүрүүд
  ],
},
];

// Тоглоомын хэргийн id-аар дүрийн нэр → хөрөг зураг (зураг дээрх тэмдэглэгээ, "Таны дүр" картанд)
export function portraitsFor(gameCaseId: string | undefined | null): Record<string, string> {
  const c = CASES.find((x) => x.gameCaseId === gameCaseId);
  return Object.fromEntries((c?.cast ?? []).filter((m) => m.img).map((m) => [m.name, m.img!]));
}

export const COMING_SOON: CatalogCase = {
  id: "soon",
  gameCaseId: null,
  slug: "soon",
  no: "ТУН УДАХГҮЙ",
  title: "Шинэ\nүдэш",
  short: "Удахгүй",
  tagline: "Шинэ үдэш бэлтгэгдэж байна.",
  blurb: "Дараагийн үдэш удахгүй нээгдэнэ. Гарахад танд мэдэгдэнэ.",
  players: "5-8",
  time: "60 мин",
  price: "Удахгүй",
  free: false,
  tile: { lines: ["?", ""], theme: "black" },
  cast: [],
};
