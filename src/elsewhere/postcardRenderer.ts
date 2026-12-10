import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
let renderer: T.WebGLRenderer | null = null;
let environment: T.WebGLRenderTarget | null = null;
let idle: ReturnType<typeof setTimeout> | null = null;
/** Reuse one context and one lighting environment across consecutive postcards. */
export function acquirePostcardRenderer() {
  if (idle) {
    clearTimeout(idle);
    idle = null;
  }
  if (!renderer) {
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const pmrem = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment();
    environment = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
  }
  return { renderer, environment: environment!.texture };
}
export function releasePostcardRenderer() {
  renderer?.renderLists.dispose();
  idle = setTimeout(() => {
    environment?.dispose();
    environment = null;
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer = null;
    idle = null;
  }, 30000);
}
