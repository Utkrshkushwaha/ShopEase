import "./catalogArt.css";
import classic from "../../assets/catalog.webp";
import extra from "../../assets/collection.webp";

// The first four tiles use the original 2 x 2 sheet. The rest use a 4 x 4 sheet.
const rules = [
  [/\b(?:earbuds?|earphones?|airpods?|tws)\b/, 10],
  [/\b(?:headphones?|headsets?)\b/, 2],
  [/\b(?:watches|watch|smartwatch|wristwatch|timepieces?)\b/, 4],
  [/\b(?:sunglasses|shades|eyewear|glasses)\b/, 5],
  [/\b(?:wallets?|purses?)\b/, 6],
  [/\b(?:bags?|backpacks?|rucksacks?)\b/, 7],
  [/\b(?:laptops?|notebooks? pc|macbooks?)\b/, 9],
  [/\b(?:mouse|mice)\b/, 11],
  [/\b(?:phones?|smartphones?|mobiles?|iphone\w*)\b/, 8],
  [/\b(?:jeans|denim|pants|trousers)\b/, 12],
  [/\b(?:hoodies?|sweatshirts?)\b/, 13],
  [/\b(?:caps?|hats?)\b/, 14],
  [/\b(?:sandals?|slippers?|slides?)\b/, 15],
  [/\b(?:perfumes?|fragrances?|cologne|beauty)\b/, 16],
  [/\b(?:bottles?|flasks?|drinkware)\b/, 17],
  [/\b(?:cameras?|dslr|photography)\b/, 18],
  [/\b(?:books?|novels?|fiction|literature)\b/, 3],
  [/\b(?:shoes?|sneakers?|trainers?|footwear)\b/, 1],
  [/\b(?:shirts?|tshirts?|tees?|clothing|apparel|fashion)\b/, 0],
  [/\b(?:accessories|accessory)\b/, 4],
  [/\b(?:electronics|audio)\b/, 2],
];
const colors = [
  "#d5efdc",
  "#bde3fb",
  "#e6d2fa",
  "#ffdabf",
  "#ffe8cb",
  "#e3e7fc",
  "#ffdfcf",
  "#cfeddf",
  "#ccdefa",
  "#dce9f7",
  "#dedffa",
  "#d4eced",
  "#d9ebff",
  "#dfdff6",
  "#ffdad8",
  "#f8e3cf",
  "#ffe0ed",
  "#d4eee9",
  "#dfebfa",
  "#ffe6d6",
];
function match(text) {
  const key = String(text ?? "")
    .toLowerCase()
    .replace(/[_-]/g, " ");
  return rules.find(([pattern]) => pattern.test(key))?.[1];
}

const files = import.meta.glob("../../assets/products/*.{webp,png,jpg,jpeg}", {
  eager: true,
  import: "default",
});
export function catalogArt(name, category, id) {
  const own =
    id &&
    Object.entries(files).find(
      ([path]) => path.split("/").pop().split(".")[0] === String(id),
    )?.[1];
  const index = match(name) ?? match(category) ?? 19;
  const size = index < 4 ? 2 : 4;
  const slot = index < 4 ? index : index - 4;
  const x = ((slot % size) * 100) / (size - 1);
  const y = (Math.floor(slot / size) * 100) / (size - 1);
  return {
    tint: {
      "--tint": colors[index],
      "--studio-tint": colors[match(category) ?? index],
    },
    style: {
      background: own
        ? 'url("' + own + '") center / contain no-repeat'
        : 'url("' +
          (size === 2 ? classic : extra) +
          '") ' +
          x +
          "% " +
          y +
          "% / " +
          size * 100 +
          "% " +
          size * 100 +
          "% no-repeat",
      borderRadius: 0,
      maskImage: own || size === 4 ? "none" : undefined,
      filter: !own && size === 4 ? "brightness(1.07)" : undefined,
      mixBlendMode: !own && size === 4 ? "multiply" : "normal",
    },
    label: own
      ? "Product photo"
      : index === 19
        ? "General illustration"
        : match(name) != null
          ? "Name match"
          : "Category match",
  };
}
