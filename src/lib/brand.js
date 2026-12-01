// Брэндийн нэр, уриа. Сайтын бүх хэсэг нэрээ ЭНДЭЭС авна.
// Нэр солих бол зөвхөн энэ файлыг засна (лого, гарчиг, хэргийн дугаар бүгд дагаж өөрчлөгдөнө).

export const brand = {
  name: "Liar Night",
  tagline: "Ширээн дээр нэг худалч сууж байна.",
  // Нэг хэрэг = нэг "үдэш". Дугаарт ашиглана: "Үдэш 001"
  sessionWord: "Үдэш",
};

// Лого хоёр хэсэгтэй: эхний үг цагаан, сүүлийн үг улаан ("Liar" + "Night")
const words = brand.name.split(" ");
export const brandLogo = { first: words.slice(0, -1).join(" "), last: words[words.length - 1] };

/** "001" → "Үдэш 001" */
export function sessionNo(num) {
  return `${brand.sessionWord} ${num}`;
}
