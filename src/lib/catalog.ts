// Нийтэд харагдах хэргийн жагсаалт (бөмбөрцөг, хэргийн дэлгэрэнгүй цонх).
// Энд нууц мэдээлэл, алуурчин, хариулт ХЭЗЭЭ Ч бүү бич. Энэ файл хөтөч рүү очдог.
// gameCaseId нь cases/*.json доторх "id". Тоглоомын JSON бэлэн болоогүй бол null.

export type CatalogCase = {
  id: string;
  gameCaseId: string | null;
  slug: string;
  no: string;
  title: string;
  short: string; // бөмбөрцгийн хавтсан дээрх товч нэр
  tagline: string;
  blurb: string;
  players: string;
  time: string;
  price: string;
  free: boolean;
  cover: string | null;
  tiles: { img: string; label: string }[];
};

export const CASES: CatalogCase[] = [
  {
    id: "001",
    gameCaseId: null,
    slug: "zaisan",
    no: "ХЭРЭГ №001",
    title: "Зайсангийн\nсүүлчийн зоог",
    short: "Зайсан",
    tagline: "Найман зочин. Нэг хор. Арван хоёр минутын харанхуй.",
    blurb:
      "Галерейн эзэн төрсөн өдрийн зоогийн дараа ажлын өрөөндөө нас барав. Хүн бүр нууцтай, гэхдээ худал хэлэх эрхтэй нь ганцхан.",
    players: "5-8",
    time: "75 мин",
    price: "9,900₮",
    free: false,
    cover: "/portraits/selenge.jpg",
    tiles: [
      { img: "/portraits/selenge.jpg", label: "Сэлэнгэ" },
      { img: "/portraits/munkh.jpg", label: "Мөнх" },
      { img: "/portraits/tenuun.jpg", label: "Тэнүүн" },
      { img: "/portraits/ariun.jpg", label: "Ариун" },
      { img: "/portraits/davaa.jpg", label: "Даваа" },
      { img: "/portraits/khulan.jpg", label: "Хулан" },
      { img: "/portraits/battsetseg.jpg", label: "Батцэцэг" },
      { img: "/portraits/oyun.jpg", label: "Оюун" },
    ],
  },
  {
    id: "000",
    gameCaseId: null,
    slug: "terelj",
    no: "ХЭРЭГ №000",
    title: "Тэрэлжийн\nшөнө",
    short: "Тэрэлж",
    tagline: "Цас. Мөр. Нэг худал.",
    blurb:
      "Цасан шөнө амралтын газрын байшинд барилгын компанийн захирал олдов. Анхан шатны мөрдөгчдөд зориулсан үнэгүй хэрэг.",
    players: "2-8",
    time: "45 мин",
    price: "Үнэгүй",
    free: true,
    cover: null,
    tiles: [],
  },
  {
    id: "003",
    gameCaseId: "ulaan-vagon",
    slug: "ulaan-vagon",
    no: "ХЭРЭГ №003",
    title: "Улаан\nвагон",
    short: "Улаан вагон",
    tagline: "Бээжин. Москва. Гурван шөнө.",
    blurb:
      "Эрээнд дугуй солих үеэр түгжээтэй вагонд зорчигч нас барав. Өдөр бүр сэжигтнээ сонгоно. Буруу сонговол шөнө дахин хүн алагдаж, сүнс болно.",
    players: "6-8",
    time: "3 шөнө",
    price: "Үнэгүй",
    free: true,
    cover: null,
    tiles: [],
  },
];

export const COMING_SOON: CatalogCase = {
  id: "soon",
  gameCaseId: null,
  slug: "soon",
  no: "ТУН УДАХГҮЙ",
  title: "Шинэ\nхэрэг",
  short: "Удахгүй",
  tagline: "Архивт шинэ хавтас нэмэгдэж байна.",
  blurb: "Дараагийн хэрэг бэлтгэгдэж байна. Гарахад танд мэдэгдэнэ.",
  players: "5-8",
  time: "60 мин",
  price: "Удахгүй",
  free: false,
  cover: null,
  tiles: [],
};
