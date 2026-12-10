import * as T from "three";
import type { Atmosphere } from "./worlds";
/** Billboard vapor occupies the actual 3D scene, including in front of the cabinet. */
export function createSceneWeather(scene: T.Scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, "#fff9f0b0");
  g.addColorStop(0.35, "#fff4ee70");
  g.addColorStop(1, "#fff4ee00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const root = new T.Group(),
    sprites: T.Sprite[] = [];
  root.visible = false;
  scene.add(root);
  for (let i = 0; i < 8; i++) {
    const material = new T.SpriteMaterial({
      map: texture,
      color: i % 2 ? "#d2c2dd" : "#f6e4d5",
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      depthTest: true,
    });
    const sprite = new T.Sprite(material);
    sprite.scale.set(5 + (i % 3), 1.5 + (i % 2) * 0.8, 1);
    sprite.position.set(
      Math.sin(i * 2.4) * 4,
      -2.3 + (i % 3) * 1.5,
      i % 2 ? 2.1 : -1.5,
    );
    root.add(sprite);
    sprites.push(sprite);
  }
  return {
    mode(mode: Atmosphere) {
      root.visible = mode === "haze";
    },
    update(t: number) {
      sprites.forEach((s, i) => {
        s.position.x = Math.sin(t * 0.065 + i * 2.4) * 4;
        s.position.y = -2.3 + (i % 3) * 1.5 + Math.cos(t * 0.08 + i) * 0.3;
        (s.material as T.SpriteMaterial).rotation =
          Math.sin(t * 0.02 + i) * 0.12;
      });
    },
    dispose() {
      scene.remove(root);
      sprites.forEach((s) => (s.material as T.SpriteMaterial).dispose());
      texture.dispose();
    },
  };
}
