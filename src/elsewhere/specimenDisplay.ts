import * as T from "three";
import type { Atmosphere } from "./worlds";

export type Footprint = {
  width: number;
  height: number;
  depth: number;
  bottom: number;
};
export function displayFootprint(model: T.Object3D): Footprint {
  return model.userData.footprint as Footprint;
}
/** The model's lowest point goes exactly on the support, regardless of its silhouette. */
export function seatedHeight(floor: number, bottom: number, scale: number) {
  return floor - bottom * scale;
}

function paint(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

export function contactMap() {
  const ctx = paint(96, 96),
    glow = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
  glow.addColorStop(0, "#242a27b8");
  glow.addColorStop(0.43, "#242a2764");
  glow.addColorStop(1, "#242a2700");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(ctx.canvas);
}

export function studioBackdrop(sky: string, dark: boolean) {
  const ctx = paint(384, 256);
  const base = new T.Color(sky);
  const lighter = base
    .clone()
    .lerp(new T.Color(dark ? "#b1aeb8" : "#fff8e2"), dark ? 0.2 : 0.44)
    .getStyle();
  const deeper = base
    .clone()
    .lerp(new T.Color(dark ? "#101721" : "#46515f"), dark ? 0.37 : 0.15)
    .getStyle();
  const field = ctx.createRadialGradient(175, 102, 8, 188, 120, 251);
  field.addColorStop(0, lighter);
  field.addColorStop(0.48, sky);
  field.addColorStop(1, deeper);
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, 384, 256);
  // Fixed fine grain keeps gradients from banding without moving as the piece turns.
  let seed = 441;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 5600; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff0b" : "#17212a09";
    ctx.fillRect(random() * 384, random() * 256, 1, 1);
  }
  const backdrop = new T.CanvasTexture(ctx.canvas);
  backdrop.colorSpace = T.SRGBColorSpace;
  return backdrop;
}

/** The tray, thumbnails and inspection use the same model, but the studio adds photographic grounding. */
export function stageSpecimen(
  scene: T.Scene,
  model: T.Group,
  sky: string,
  mode: Atmosphere = "day",
) {
  const dark = mode === "dark";
  const background = studioBackdrop(sky, dark);
  scene.background = background;
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  const midpoint = (bounds.min.y + bounds.max.y) / 2;
  const shadowMap = contactMap();
  const shadow = new T.Group();
  const footprint = displayFootprint(model);
  const major = Math.max(footprint.width, footprint.depth) * model.scale.x;
  const near = Math.max(0.9, major * 0.81),
    far = Math.max(2.3, major * 1.32);
  const halo = new T.Mesh(
    new T.PlaneGeometry(far, far * 0.91),
    new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      opacity: dark ? 0.66 : 0.47,
      depthWrite: false,
    }),
  );
  const contact = new T.Mesh(
    new T.PlaneGeometry(near, near * 0.8),
    new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      opacity: dark ? 0.55 : 0.45,
      depthWrite: false,
    }),
  );
  halo.rotation.x = contact.rotation.x = -Math.PI / 2;
  halo.position.set(0.2, -0.008, 0.04);
  contact.position.y = 0.002;
  shadow.add(halo, contact);
  shadow.position.y = bounds.min.y - 0.012;
  scene.add(shadow, model);

  scene.add(
    new T.HemisphereLight(
      dark ? "#d5d9f1" : "#fff5df",
      dark ? "#575a78" : "#797584",
      1.28,
    ),
  );
  const key = new T.DirectionalLight("#fff1d6", 2.4),
    fill = new T.DirectionalLight("#eef3ff", 0.45),
    rim = new T.DirectionalLight(mode === "wtf" ? "#f5bfff" : "#cadbff", 1.4);
  key.position.set(-3.9, 5.5, 4);
  fill.position.set(4, 1.2, 3);
  rim.position.set(1.5, 4, -4.5);
  scene.add(key, fill, rim);
  const eye = new T.Vector3(0.5, 0.355, 1).normalize();
  return {
    background,
    shadow,
    frame(camera: T.PerspectiveCamera, aspect: number) {
      camera.aspect = aspect;
      const face = Math.max(size.y, Math.max(size.x, size.z) * 0.93);
      const distance =
        Math.max(5.8, face * 2.45) *
        Math.max(1, 1.055 / Math.max(0.45, aspect));
      camera.position.copy(eye).multiplyScalar(distance);
      camera.position.y += midpoint * 0.6;
      camera.lookAt(0, midpoint * 0.6 - 0.06, 0);
      camera.updateProjectionMatrix();
    },
  };
}
