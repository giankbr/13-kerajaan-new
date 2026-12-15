import type { TerritoryId } from "@13k/engine";

/** SVG viewBox coords for 13 territories — stylized archipelago */
export const TERRITORY_PATHS: Record<
  TerritoryId,
  { d: string; label: [number, number] }
> = {
  batak: {
    d: "M 80 40 L 160 30 L 190 70 L 140 95 L 70 85 Z",
    label: [125, 60],
  },
  minang: {
    d: "M 70 85 L 140 95 L 150 140 L 90 155 L 50 120 Z",
    label: [100, 115],
  },
  merapi: {
    d: "M 140 95 L 190 70 L 230 100 L 210 150 L 150 140 Z",
    label: [180, 115],
  },
  nusa: {
    d: "M 150 140 L 210 150 L 230 190 L 170 210 L 130 180 Z",
    label: [180, 175],
  },
  sunda: {
    d: "M 170 210 L 230 190 L 270 220 L 240 260 L 180 250 Z",
    label: [215, 230],
  },
  madura: {
    d: "M 230 190 L 290 170 L 310 210 L 270 220 Z",
    label: [275, 198],
  },
  bali: {
    d: "M 240 260 L 270 220 L 320 240 L 310 290 L 250 285 Z",
    label: [280, 260],
  },
  lombok: {
    d: "M 310 210 L 360 200 L 380 245 L 320 240 Z",
    label: [340, 225],
  },
  sumba: {
    d: "M 310 290 L 320 240 L 380 245 L 390 300 L 330 320 Z",
    label: [345, 280],
  },
  dayak: {
    d: "M 190 70 L 280 50 L 300 100 L 230 100 Z",
    label: [245, 80],
  },
  bugis: {
    d: "M 300 100 L 360 90 L 380 150 L 360 200 L 310 210 L 290 170 L 280 120 Z",
    label: [330, 145],
  },
  maluku: {
    d: "M 380 150 L 450 140 L 470 200 L 420 230 L 380 245 L 360 200 Z",
    label: [415, 185],
  },
  papua: {
    d: "M 450 140 L 540 120 L 560 190 L 500 230 L 470 200 Z",
    label: [505, 170],
  },
};

export const MAP_VIEWBOX = "40 20 540 320";
