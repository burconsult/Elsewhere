import * as T from "three";
import type { Atmosphere } from "./worlds";

function sequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function canvas(width: number, height: number) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return surface.getContext("2d")!;
}
function texture(ctx: CanvasRenderingContext2D) {
  const image = new T.CanvasTexture(ctx.canvas);
  image.colorSpace = T.SRGBColorSpace;
  image.anisotropy = 4;
  return image;
}
const signs = {
  day: [
    "#4d2426",
    "#874636",
    "#fae7b9",
    "#d0a569",
    "SMALL ESCAPES  /  SINCE BEFORE",
  ],
  dark: [
    "#25262d",
    "#443740",
    "#ffdfaf",
    "#dba783",
    "SMALL ESCAPES  /  EVEN AFTER HOURS",
  ],
  haze: [
    "#493044",
    "#75485c",
    "#f5e2cf",
    "#cca788",
    "SMALL ESCAPES  /  OUT OF FOCUS SINCE BEFORE",
  ],
  wtf: [
    "#34243f",
    "#674172",
    "#fbf0b1",
    "#ccad75",
    "SMALL ESCAPES  /  GRAVITY SOLD SEPARATELY",
  ],
} as const;

/** A painted, double-ruled collector's plate, drawn once per atmosphere. */
export function marqueeTexture(atmosphere: Atmosphere) {
  const ctx = canvas(1280, 256),
    rand = sequence(72015);
  const [shade, glow, ink, foil, motto] = signs[atmosphere];
  const field = ctx.createLinearGradient(0, 0, 0, 256);
  field.addColorStop(0, shade);
  field.addColorStop(0.56, glow);
  field.addColorStop(1, shade);
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, 1280, 256);
  for (let i = 0; i < 9200; i++) {
    ctx.fillStyle = i % 3 ? "#ffd9aa12" : "#140d201a";
    ctx.fillRect(rand() * 1280, rand() * 256, 0.6 + rand() * 2, 0.4 + rand());
  }
  for (const [inset, width, opacity] of [
    [13, 3, 0.94],
    [23, 1.25, 0.65],
  ]) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.roundRect(
      inset,
      inset,
      1280 - 2 * inset,
      256 - 2 * inset,
      17 - inset / 3,
    );
    ctx.lineWidth = width;
    ctx.strokeStyle = foil;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = '650 158px "Fraunces Variable", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const word = "elsewhere";
  const w = ctx.measureText(word).width;
  ctx.fillStyle = "#2a171b";
  ctx.fillText(word, 620, 171);
  ctx.fillStyle = ink;
  ctx.fillText(word, 620, 165);
  const starX = 620 + w / 2 + 32;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8 - Math.PI / 2,
      r = i % 2 ? 6.8 : i % 4 === 0 ? 25 : 15;
    ctx.lineTo(starX + Math.cos(a) * r, 86 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = foil;
  ctx.fill();
  for (const x of [110, 1170]) {
    ctx.beginPath();
    ctx.ellipse(x, 123, 27, 9, -0.34, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = foil;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, 123, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '600 20px "Space Mono", monospace';
  ctx.fillStyle = ink;
  ctx.fillText(motto, 640, 209);
  for (let i = 0; i < 132; i++) {
    const x = rand() * 1280,
      y = i % 2 ? 8 + rand() * 23 : 228 + rand() * 21;
    ctx.fillStyle = i % 3 ? "#d2a4758a" : "#2f2428bd";
    ctx.fillRect(x, y, 0.5 + rand() * 8, 0.4 + rand() * 1.9);
  }
  return texture(ctx);
}

/** Neutral texture lets atmosphere colors show through the same worn enamel. */
export function wornEnamel() {
  const ctx = canvas(256, 256),
    rand = sequence(19072);
  ctx.fillStyle = "#f2ede4";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 22; i++) {
    const x = rand() * 256,
      y = rand() * 256,
      r = 25 + rand() * 55;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
    stain.addColorStop(0, i % 3 ? "#9e80500d" : "#84634e16");
    stain.addColorStop(1, "#9e805000");
    ctx.fillStyle = stain;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = i % 3 ? "#faf8eb25" : "#54452d1d";
    ctx.fillRect(
      rand() * 256,
      rand() * 256,
      0.4 + rand() * 1.4,
      0.5 + rand() * 0.9,
    );
  }
  return texture(ctx);
}

/** Translucent localized scuffs and chipped edges attached to the cabinet geometry. */
export function addCabinetWear(cabinet: T.Group) {
  const ctx = canvas(128, 512),
    rand = sequence(8291);
  for (let i = 0; i < 32; i++) {
    const x = 10 + rand() * 101,
      y = rand() * 512,
      r = 9 + rand() * 25;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
    stain.addColorStop(0, i % 4 === 0 ? "#38483a36" : "#62453128");
    stain.addColorStop(1, "#64483100");
    ctx.fillStyle = stain;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 134; i++) {
    const x = rand() ** 2 * 108 + 6,
      y = rand() * 512,
      r = 0.7 + rand() * 3.7,
      l = 1.5 + rand() * 12;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r * 0.65, y - l * 0.12);
    ctx.lineTo(x + r, y + l * 0.49);
    ctx.lineTo(x - r * 0.3, y + l);
    ctx.closePath();
    ctx.fillStyle =
      i % 4 === 0 ? "#545450aa" : i % 3 ? "#8059438f" : "#372f2bae";
    ctx.fill();
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(x - r, y + 1);
      ctx.lineTo(x - r * 0.3, y + l);
      ctx.lineTo(x + r * 0.65, y + l * 0.51);
      ctx.strokeStyle = "#fbe5b375";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }
  const wear = new T.MeshStandardMaterial({
    map: texture(ctx),
    transparent: true,
    depthWrite: false,
    roughness: 0.89,
    color: "#ded4c0",
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  function scuff(
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rz = 0,
    ry = 0,
  ) {
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), wear);
    plane.position.set(x, y, z);
    plane.rotation.set(0, ry, rz);
    plane.renderOrder = 1;
    cabinet.add(plane);
  }
  scuff(0.18, 3.97, -1.46, -0.12, 1.217);
  scuff(0.19, 3.51, 1.46, -0.25, 1.217, Math.PI);
  scuff(0.26, 2.35, -0.1, -2.67, 1.299, Math.PI / 2);
  scuff(0.27, 3.17, 1.651, -0.7, -0.77, 0, Math.PI / 2);
  scuff(0.2, 2.08, 1.651, -0.9, 0.34, Math.PI, Math.PI / 2);
  scuff(0.24, 2.48, 0, 2.18, 1.131, Math.PI / 2);
}

/** Soft glazing reflections: edge-lit, not a glossy strip crossing the stock. */
export function glassReflection() {
  const ctx = canvas(320, 400);
  ctx.fillStyle = "#edf6f911";
  ctx.fillRect(0, 0, 320, 400);
  const graze = ctx.createLinearGradient(0, 0, 63, 0);
  graze.addColorStop(0, "#f7fcff63");
  graze.addColorStop(0.36, "#f7fcff24");
  graze.addColorStop(1, "#f7fcff00");
  ctx.fillStyle = graze;
  ctx.fillRect(0, 0, 64, 400);
  ctx.save();
  ctx.translate(267, 64);
  ctx.rotate(-0.6);
  const shine = ctx.createLinearGradient(-16, 0, 32, 0);
  shine.addColorStop(0, "#fffbef00");
  shine.addColorStop(0.48, "#fffbef43");
  shine.addColorStop(1, "#fffbef00");
  ctx.fillStyle = shine;
  ctx.fillRect(-16, -155, 48, 240);
  ctx.restore();
  return texture(ctx);
}

export function specimenPlaque(number: number) {
  const ctx = canvas(256, 104);
  const fade = ctx.createLinearGradient(0, 0, 0, 104);
  fade.addColorStop(0, "#e8dec0");
  fade.addColorStop(1, "#bdb48d");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 256, 104);
  ctx.strokeStyle = "#687059";
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 7, 244, 90);
  ctx.fillStyle = "#3c4838";
  for (const x of [24, 232]) {
    ctx.beginPath();
    ctx.arc(x, 52, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 64px monospace";
  ctx.fillText(String(number).padStart(3, "0"), 128, 55);
  return texture(ctx);
}
