import { CHARACTERS, type TerritoryId, type UnitType } from "@13k/engine";
import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();

export function getKingStandeeTexture(characterId: TerritoryId): THREE.CanvasTexture {
  const key = `king-${characterId}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const c = CHARACTERS[characterId];
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 256, 320);

  // Subtle gold aura behind king
  const grad = ctx.createRadialGradient(128, 160, 15, 128, 160, 110);
  grad.addColorStop(0, `${c.accent}88`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 320);

  // Royal robe body
  ctx.fillStyle = "#1c1510";
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 295);
  ctx.quadraticCurveTo(72, 175, 128, 168);
  ctx.quadraticCurveTo(184, 175, 192, 295);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Colored sash
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.moveTo(100, 175);
  ctx.lineTo(156, 175);
  ctx.lineTo(142, 290);
  ctx.lineTo(114, 290);
  ctx.closePath();
  ctx.fill();

  // Gold medallion
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.arc(128, 210, 14, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = c.skin;
  ctx.strokeStyle = "#3a2110";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(128, 125, 38, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = "#150e08";
  ctx.beginPath();
  ctx.arc(112, 120, 5, 0, Math.PI * 2);
  ctx.arc(144, 120, 5, 0, Math.PI * 2);
  ctx.fill();

  // Mustache / mouth
  ctx.strokeStyle = c.gender === "m" ? "#150e08" : "#8d2b2b";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (c.gender === "m") {
    ctx.moveTo(104, 142);
    ctx.quadraticCurveTo(116, 134, 128, 142);
    ctx.quadraticCurveTo(140, 134, 152, 142);
  } else {
    ctx.moveTo(116, 144);
    ctx.quadraticCurveTo(128, 152, 140, 144);
  }
  ctx.stroke();

  // Crown / Headwear
  ctx.fillStyle = c.accent;
  ctx.strokeStyle = "#4d3006";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(82, 98);
  ctx.lineTo(92, 46);
  ctx.lineTo(112, 74);
  ctx.lineTo(128, 34);
  ctx.lineTo(144, 74);
  ctx.lineTo(164, 46);
  ctx.lineTo(174, 98);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gem
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(128, 76, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getUnitStandeeTexture(unit: UnitType): THREE.CanvasTexture {
  const key = `unit-${unit}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 192, 240);

  if (unit === "pocong") {
    // Iconic hopping white Pocong!
    ctx.fillStyle = "#f4f1ea";
    ctx.strokeStyle = "#9e9788";
    ctx.lineWidth = 5;
    // Top knot
    ctx.beginPath();
    ctx.moveTo(96, 20);
    ctx.lineTo(114, 54);
    ctx.lineTo(78, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Shroud body
    ctx.beginPath();
    ctx.ellipse(96, 138, 42, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tie bands
    ctx.strokeStyle = "#7a7265";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(76, 56);
    ctx.lineTo(116, 56);
    ctx.moveTo(64, 150);
    ctx.lineTo(128, 150);
    ctx.stroke();
    // Cute spooky face
    ctx.fillStyle = "#1b1b1b";
    ctx.beginPath();
    ctx.arc(82, 100, 6, 0, Math.PI * 2);
    ctx.arc(110, 100, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.arc(96, 118, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit === "illusionist") {
    // Purple glowing Illusionist
    const g = ctx.createRadialGradient(96, 120, 10, 96, 120, 88);
    g.addColorStop(0, "rgba(155, 93, 229, 0.7)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 192, 240);
    ctx.fillStyle = "#3c096c";
    ctx.strokeStyle = "#e0aaff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(46, 220);
    ctx.lineTo(96, 65);
    ctx.lineTo(146, 220);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Floating orb
    ctx.fillStyle = "#c77dff";
    ctx.beginPath();
    ctx.arc(96, 56, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit === "fireArcher") {
    // Fire Archer with glowing flame tip
    ctx.fillStyle = "#7f1d1d";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(62, 105, 68, 110, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d49a6a";
    ctx.beginPath();
    ctx.arc(96, 76, 26, 0, Math.PI * 2);
    ctx.fill();
    // Bow + Fire
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(134, 130, 36, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = "#ff5400";
    ctx.beginPath();
    ctx.arc(166, 130, 14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Warrior / Infantry / Cavalry / Cheerleader / Scarecrow
    const color =
      unit === "cavalry"
        ? "#b45309"
        : unit === "cheerleader"
          ? "#db2777"
          : unit === "scarecrow"
            ? "#92400e"
            : "#1e3a5f";
    ctx.fillStyle = color;
    ctx.strokeStyle = "#e4c56a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(60, 105, 72, 110, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = unit === "scarecrow" ? "#d97706" : "#d49a6a";
    ctx.beginPath();
    ctx.arc(96, 74, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
