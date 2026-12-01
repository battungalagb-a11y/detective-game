// Хэрэг бүрийн хэргийн газрын зураг (байшин, вагон г.м.).
// Энэ нь НИЙТЭД харагдах мэдээлэл, хөтөч рүү очно. Нууц, сэжүүр, хариулт БҮҮ бич.
// Зөвхөн оршил (intro) болон дүрийн нийтийн танилцуулгад байгаа зүйлийг тэмдэглэнэ.
//
// Бүтэц
//   key             cases/*.json доторх "id"
//   width, height   Координатын хэмжээ. Бодит пиксел биш, харьцаа л чухал.
//   floors          Давхар/хэсэг бүр тусдаа таб болно.
//     rooms         x, y, w, h. kind: room | outdoor | stairs | small. note: товч тайлбар. accent: улаанаар тодруулна.
//     markers       type: window | camera.

export type MapRoom = {
  id: string; label: string; short?: string; x: number; y: number; w: number; h: number;
  kind: "room" | "outdoor" | "stairs" | "small"; note?: string; accent?: boolean;
};
export type MapMarker = { id: string; type: "window" | "camera"; x: number; y: number; w?: number; h?: number; label: string };
export type CaseMap = {
  title: string;
  placeTimeLabel?: string; // "Би хаана байсан бэ" асуултын цаг
  width: number;
  height: number;
  floors: { id: string; label: string; rooms: MapRoom[]; markers: MapMarker[] }[];
};

// Улаан вагоны 9 купе (зүүн талд), коридор (баруун талд)
const KUPE_TOP = 250;
const KUPE_H = 74;
const kupeNotes: Record<number, { note: string; accent?: boolean }> = {
  2: { note: "Гомбо гуай ганцаараа явсан. Өглөө 06:00-д энд нас барсан олдов.", accent: true },
  3: { note: "Солонгын купе" },
  6: { note: "Ганаа ганцаараа явж байгаа" },
};
const kupes: MapRoom[] = Array.from({ length: 9 }, (_, i) => {
  const n = i + 1;
  return {
    id: `kupe${n}`,
    label: `${n}-р купе`,
    x: 0, y: KUPE_TOP + i * (KUPE_H + 6), w: 232, h: KUPE_H,
    kind: "room" as const,
    ...kupeNotes[n],
  };
});
const kupeWindows: MapMarker[] = kupes.map((k) => ({
  id: `${k.id}-win`, type: "window", x: 0, y: k.y + 18, w: 6, h: KUPE_H - 36, label: "Цонх",
}));
const KUPE_END = KUPE_TOP + 9 * (KUPE_H + 6); // 970

export const MAPS: Record<string, CaseMap> = {
  "ulaan-vagon": {
    title: "Бээжин-Москва, 4-р вагон",
    placeTimeLabel: "Эрээнд дугуй солих үеэр вагон хоёр цаг түгжээтэй байхад",
    width: 360,
    height: KUPE_END + 190,
    floors: [
      {
        id: "car4",
        label: "4-р вагон",
        rooms: [
          { id: "diner", label: "Зоогийн вагон руу", x: 0, y: 0, w: 360, h: 56, kind: "outdoor", note: "Тогооч Мөнхөөгийн гал тогоо. Вагоны дарга нарт буцалсан ус өгдөг." },
          { id: "tambur1", label: "Тамбур", x: 0, y: 66, w: 360, h: 44, kind: "small" },
          { id: "wc1", label: "Жорлон", x: 0, y: 120, w: 110, h: 54, kind: "small" },
          { id: "conductor", label: "Вагоны даргын купе", short: "Дарга", x: 120, y: 120, w: 112, h: 54, kind: "room", note: "Лхагвын купе. Вагоны бүх түлхүүр энд." },
          { id: "service", label: "Үйлчилгээний купе", short: "Үйлчилгээ", x: 0, y: 184, w: 232, h: 56, kind: "room", note: "Олонхын сонгосон хүнийг энд түгжинэ." },
          ...kupes,
          { id: "corridor", label: "Коридор", x: 244, y: 120, w: 116, h: KUPE_END - 126, kind: "room" },
          { id: "wc2", label: "Жорлон", x: 0, y: KUPE_END + 4, w: 232, h: 54, kind: "small" },
          { id: "tambur2", label: "Тамбур", x: 0, y: KUPE_END + 68, w: 360, h: 44, kind: "small" },
          { id: "car5", label: "5-р вагон руу", x: 0, y: KUPE_END + 122, w: 360, h: 56, kind: "outdoor", note: "Эрээнд дугуй солих үеэр вагон хоёр цаг түгжээтэй байсан." },
        ],
        markers: kupeWindows,
      },
    ],
  },

  // Хэрэг №000 Тэрэлж (cases/terelj.json). Нэг дэлгэцийн хувилбарын газрын зурагтай ижил байрлал.
  terelj: {
    title: "\"Цагаан хад\" амралтын газар, Тэрэлж",
    placeTimeLabel: "00:15-01:00 хооронд",
    width: 400,
    height: 390,
    floors: [
      {
        id: "site",
        label: "Амралтын газар",
        rooms: [
          { id: "snow", label: "Гадаа, цасан талбай", short: "Цас", x: 10, y: 130, w: 380, h: 40, kind: "outdoor", note: "Цас 23:30-д зогссон. Түүнээс хойш алхсан хүн бүр мөрөө үлдээсэн." },
          { id: "cab2", label: "2-р байшин", x: 10, y: 20, w: 100, h: 90, kind: "room", note: "Тэмүүлэн хоносон" },
          { id: "walk1", label: "Дээвэртэй зам", short: "Зам", x: 110, y: 45, w: 40, h: 40, kind: "small", note: "2, 3, 4-р байшинг холбосон, дээрээ дээвэртэй модон зам" },
          { id: "cab3", label: "3-р байшин", x: 150, y: 20, w: 100, h: 90, kind: "room", accent: true, note: "Ганзориг хоносон. Өглөө 07:10-д энд олдсон." },
          { id: "walk2", label: "Дээвэртэй зам", short: "Зам", x: 250, y: 45, w: 40, h: 40, kind: "small", note: "2, 3, 4-р байшинг холбосон, дээрээ дээвэртэй модон зам" },
          { id: "cab4", label: "4-р байшин", x: 290, y: 20, w: 100, h: 90, kind: "room", note: "Анужин хоносон" },
          { id: "cab5", label: "5-р байшин", x: 10, y: 190, w: 130, h: 80, kind: "room", note: "Номин хоносон" },
          { id: "cab6", label: "6-р байшин", x: 10, y: 290, w: 130, h: 80, kind: "room", note: "Сарнай хоносон" },
          { id: "lodge", label: "Гол байр (ресторан, бар)", x: 160, y: 200, w: 120, h: 120, kind: "room" },
          { id: "shed", label: "Түлээний саравч", short: "Түлээ", x: 295, y: 190, w: 95, h: 60, kind: "small" },
          { id: "staff", label: "Ажилчдын байр", x: 295, y: 270, w: 95, h: 100, kind: "room", note: "Болд амьдардаг" },
        ],
        markers: [],
      },
    ],
  },

  // Хэрэг №001 Зайсан (cases/zaisan.json)
  zaisan: {
    title: "Эрдэнэбатын харш, Зайсан",
    placeTimeLabel: "21:40-21:52 цахилгаан тасарсан үед",
    width: 666,
    height: 664,
    floors: [
      {
        id: "ground",
        label: "Доод давхар",
        rooms: [
          { id: "garden", label: "Цэцэрлэг", x: 0, y: 0, w: 666, h: 100, kind: "outdoor" },
          { id: "greenhouse", label: "Хүлэмж", x: 0, y: 112, w: 220, h: 150, kind: "room" },
          { id: "terrace", label: "Дэнж", x: 0, y: 272, w: 220, h: 110, kind: "outdoor" },
          { id: "dining", label: "Зоогийн танхим", x: 232, y: 112, w: 240, h: 270, kind: "room" },
          { id: "study", label: "Ажлын өрөө", x: 484, y: 112, w: 182, h: 270, kind: "room", accent: true },
          { id: "corridor", label: "Коридор", x: 232, y: 394, w: 434, h: 56, kind: "room" },
          { id: "living", label: "Зочны өрөө", x: 0, y: 394, w: 220, h: 270, kind: "room" },
          { id: "stairs", label: "Шат", x: 232, y: 462, w: 120, h: 100, kind: "stairs" },
          { id: "kitchen", label: "Гал тогоо", x: 364, y: 462, w: 150, h: 100, kind: "room" },
          { id: "basement", label: "Подвалын хаалга", short: "Подвал", x: 526, y: 462, w: 140, h: 100, kind: "small" },
          { id: "maid", label: "Үйлчлэгчийн өрөө", short: "Үйлчлэгч", x: 364, y: 574, w: 150, h: 90, kind: "room" },
          { id: "guestwc", label: "Зочны бие засах", short: "Бие засах", x: 526, y: 574, w: 140, h: 90, kind: "small" },
        ],
        markers: [
          { id: "studywin", type: "window", x: 504, y: 106, w: 142, h: 12, label: "Цонх" },
          { id: "cam", type: "camera", x: 640, y: 422, label: "Камер" },
        ],
      },
      {
        id: "upper",
        label: "Дээд давхар",
        rooms: [
          { id: "balcony", label: "Тагт", x: 484, y: 20, w: 182, h: 80, kind: "outdoor", note: "Ажлын өрөөний цонхны яг дээр" },
          { id: "master", label: "Унтлагын өрөө", x: 232, y: 112, w: 240, h: 270, kind: "room" },
          { id: "ariunroom", label: "Ариуны өрөө", x: 484, y: 112, w: 182, h: 270, kind: "room" },
          { id: "guestroom", label: "Зочны унтлагын өрөө", x: 0, y: 112, w: 220, h: 270, kind: "room" },
          { id: "hall", label: "Дээд коридор", x: 0, y: 394, w: 666, h: 56, kind: "room" },
          { id: "stairs2", label: "Шат", x: 232, y: 462, w: 120, h: 100, kind: "stairs" },
        ],
        markers: [],
      },
    ],
  },
};

export function getMap(caseId: string | undefined | null): CaseMap | null {
  return (caseId && MAPS[caseId]) || null;
}
