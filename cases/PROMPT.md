# Claude чатад хэрэг бэлдүүлэх заавар

Доорх текстийг Claude чатад хуулж, `[...]` хэсгийг өөрийн санаагаар солиод илгээнэ.

---

Мөрдөгч тоглоомд зориулж монгол хэлээр хэрэг зохиож, **зөвхөн нэг JSON** хэлбэрээр гаргаж өгөөч.

Хэргийн санаа: [жишээ: Зайсан толгойн орчимд болсон хэрэг, 5 тоглогч, 3 шат]

Дүрэм:
- Түлхүүр үгс (id, title гэх мэт) англиар, бүх агуулга монголоор.
- Бүх `id` зөвхөн латин жижиг үсэг, тоо, `-` эсвэл `_` (жишээ: `bat-erdene`, `stage1`).
- Хэргийн `id` = `[zaisan]`.
- `playable: true` дүрийн тоо `maxPlayers`-ээс цөөнгүй байна.
- `npcStatements` зөвхөн `playable: false` дүрийнх; `privateInfo` зөвхөн `playable: true` дүрийнх.
- Сэжүүрийн `id` бүх шатанд давхардахгүй.
- `solution.culpritId` нь дүрүүдийн нэгийн `id`.
- Хувийн мэдээлэлд дүр бүр нуух зүйлтэй, гэмт этгээд худлаа ярих шалтгаантай байг.

Бүтэц:
```json
{
  "id": "zaisan",
  "title": "Хэргийн нэр",
  "intro": "Бүгдэд уншиж өгөх оршил",
  "minPlayers": 4,
  "maxPlayers": 6,
  "characters": [
    { "id": "bold", "name": "Болд", "playable": true, "publicDescription": "Бүгдэд харагдах танилцуулга" },
    { "id": "manaach", "name": "Манаач", "playable": false, "publicDescription": "..." }
  ],
  "stages": [
    {
      "id": "stage1",
      "title": "1-р шат: ...",
      "publicClues": [ { "id": "c1", "title": "Сэжүүрийн нэр", "text": "..." } ],
      "npcStatements": [ { "characterId": "manaach", "text": "Мэдүүлэг..." } ],
      "privateInfo": { "bold": "Зөвхөн Болдод харагдах мэдээлэл" }
    }
  ],
  "solution": {
    "culpritId": "bold",
    "motive": "Сэдэл",
    "method": "Хэрхэн үйлдсэн",
    "explanation": "Сэжүүрүүд яагаад түүн рүү заадаг вэ"
  }
}
```
