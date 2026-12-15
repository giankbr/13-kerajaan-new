import type { TerritoryId } from "./types.js";

export type HeadwearStyle =
  | "crown"
  | "blangkon"
  | "iket"
  | "odheng"
  | "udeng"
  | "sapuk"
  | "siga"
  | "suntiang"
  | "sortali"
  | "passapu"
  | "dayak"
  | "sorban"
  | "cendrawasih";

export interface CharacterProfile {
  id: TerritoryId;
  kingName: string;
  title: string;
  region: string;
  traitName: string;
  traitDesc: string;
  quote: string;
  color: string;
  accent: string;
  skin: string;
  headwear: HeadwearStyle;
  gender: "m" | "f";
}

export const CHARACTERS: Record<TerritoryId, CharacterProfile> = {
  nusa: {
    id: "nusa",
    kingName: "Prabu Suryawisesa",
    title: "Raja Emas Nusantara",
    region: "Nusa Dwipa",
    traitName: "Pajak Kemakmuran",
    traitDesc: "+20% pendapatan emas setiap giliran",
    quote: "Emas mengalir, kerajaan berdiri tegak.",
    color: "#c9a227",
    accent: "#f5d76e",
    skin: "#d49a6a",
    headwear: "crown",
    gender: "m",
  },
  merapi: {
    id: "merapi",
    kingName: "Panembahan Senopati",
    title: "Penguasa Merapi",
    region: "Merapi",
    traitName: "Lahar Membara",
    traitDesc: "+15% kekuatan serangan seluruh pasukan",
    quote: "Jangan bangunkan gunung yang sedang tidur.",
    color: "#d9534f",
    accent: "#ff9b71",
    skin: "#c98b5b",
    headwear: "blangkon",
    gender: "m",
  },
  sunda: {
    id: "sunda",
    kingName: "Prabu Siliwangi",
    title: "Harimau Pajajaran",
    region: "Sunda",
    traitName: "Taktik Rimba",
    traitDesc: "+15% pertahanan & bonus hasil perburuan",
    quote: "Tenang seperti kabut, cepat seperti maung.",
    color: "#2a9d8f",
    accent: "#72efdd",
    skin: "#d6a072",
    headwear: "iket",
    gender: "m",
  },
  madura: {
    id: "madura",
    kingName: "Raden Trunojoyo",
    title: "Panglima Selat",
    region: "Madura",
    traitName: "Semangat Selat",
    traitDesc: "Infantri & Kavaleri +20% kekuatan tempur",
    quote: "Mundur tidak pernah ada dalam kamus kami!",
    color: "#e76f51",
    accent: "#ffbe76",
    skin: "#c68652",
    headwear: "odheng",
    gender: "m",
  },
  bali: {
    id: "bali",
    kingName: "Dalem Waturenggong",
    title: "Raja Dewata",
    region: "Bali",
    traitName: "Mantra Agung",
    traitDesc: "Pasukan khusus 25% lebih murah",
    quote: "Ilusi dan doa sama tajamnya dengan keris.",
    color: "#9b5de5",
    accent: "#e0aaff",
    skin: "#d49c6e",
    headwear: "udeng",
    gender: "m",
  },
  lombok: {
    id: "lombok",
    kingName: "Datu Selaparang",
    title: "Penjaga Rinjani",
    region: "Lombok",
    traitName: "Panah Angin",
    traitDesc: "Pemanah & Pemanah Api +20% kekuatan",
    quote: "Satu anak panah api, seribu cerita.",
    color: "#457b9d",
    accent: "#a8dadc",
    skin: "#c98e5e",
    headwear: "sapuk",
    gender: "m",
  },
  sumba: {
    id: "sumba",
    kingName: "Maramba Sandalwood",
    title: "Penunggang Sabana",
    region: "Sumba",
    traitName: "Kavaleri Sabana",
    traitDesc: "Kavaleri +20% kekuatan tempur",
    quote: "Debu sabana adalah bendera kemenangan kami.",
    color: "#f4a261",
    accent: "#ffe5b4",
    skin: "#b57647",
    headwear: "siga",
    gender: "m",
  },
  minang: {
    id: "minang",
    kingName: "Bundo Kanduang",
    title: "Ratu Pagaruyung",
    region: "Minang",
    traitName: "Diplomasi Adat",
    traitDesc: "Aksi politik lebih murah 25% & lebih tajam",
    quote: "Alam takambang jadi guru, politik jadi senjata.",
    color: "#e63946",
    accent: "#ffd166",
    skin: "#dca87e",
    headwear: "suntiang",
    gender: "f",
  },
  batak: {
    id: "batak",
    kingName: "Sisingamangaraja",
    title: "Singa Toba",
    region: "Batak",
    traitName: "Benteng Danau",
    traitDesc: "Bonus tembok pertahanan 2x lipat",
    quote: "Batu Toba tak retak diterjang seribu badai.",
    color: "#3a5a98",
    accent: "#90e0ef",
    skin: "#c48454",
    headwear: "sortali",
    gender: "m",
  },
  bugis: {
    id: "bugis",
    kingName: "Arung Palakka",
    title: "Laksamana Phinisi",
    region: "Bugis",
    traitName: "Layar Terkembang",
    traitDesc: "Batas rekrut +4 prajurit per giliran",
    quote: "Sekali layar terkembang, pantang biduk surut.",
    color: "#06d6a0",
    accent: "#b5ffe1",
    skin: "#c98b5b",
    headwear: "passapu",
    gender: "m",
  },
  dayak: {
    id: "dayak",
    kingName: "Panglima Burung",
    title: "Penjaga Rimba",
    region: "Dayak",
    traitName: "Sumpit Senyap",
    traitDesc: "Perburuan & sabotase hasil 2x lipat",
    quote: "Hutan melihat segalanya sebelum musuh tiba.",
    color: "#118ab2",
    accent: "#8ecae6",
    skin: "#c88d5d",
    headwear: "dayak",
    gender: "m",
  },
  maluku: {
    id: "maluku",
    kingName: "Sultan Baabullah",
    title: "Penguasa Rempah",
    region: "Maluku",
    traitName: "Monopoli Cengkeh",
    traitDesc: "+15 emas ekstra per wilayah tiap giliran",
    quote: "Dunia datang mencari rempah kami, bukan sebaliknya.",
    color: "#ef476f",
    accent: "#ffafcc",
    skin: "#b27245",
    headwear: "sorban",
    gender: "m",
  },
  papua: {
    id: "papua",
    kingName: "Korano Cendrawasih",
    title: "Penjaga Timur",
    region: "Papua",
    traitName: "Roh Leluhur",
    traitDesc: "Pocong & Ahli Ilusi +35% kekuatan",
    quote: "Di ujung timur, matahari lahir bersama kami.",
    color: "#ffb703",
    accent: "#fb8500",
    skin: "#8d5524",
    headwear: "cendrawasih",
    gender: "m",
  },
};

export const CHARACTER_LIST: CharacterProfile[] = Object.values(CHARACTERS);
