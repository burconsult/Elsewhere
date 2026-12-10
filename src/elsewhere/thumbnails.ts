import * as T from "three";
import { makeWorld } from "./sculptures";
import { applyFinish } from "./finishes";
import type { EditionId } from "./editions";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { disposeObject } from "./geometry";
import { stageSpecimen } from "./specimenDisplay";
import type { World } from "./worlds";
const cache = new Map<string, string>();
let renderer: T.WebGLRenderer | null = null;
let failed = false;
let environment: T.WebGLRenderTarget | null = null;
/** One small context, shared by the whole collection. Never one WebGL canvas per card. */
export async function getThumbnail(
  world: World,
  edition: EditionId = "studio",
): Promise<string | null> {
  const cacheKey = `${world.id}:${edition}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey)!;
  if (failed) return null;
  try {
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "low-power",
      });
      renderer.setSize(256, 200, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      const pmrem = new T.PMREMGenerator(renderer),
        room = new RoomEnvironment();
      environment = pmrem.fromScene(room, 0.04);
      room.dispose();
      pmrem.dispose();
    }
    const scene = new T.Scene();
    scene.environment = environment!.texture;
    scene.environmentIntensity = 0.52;
    const camera = new T.PerspectiveCamera(34, 256 / 200, 0.1, 30);
    const object = applyFinish(makeWorld(world.id, true), edition);
    const stage = stageSpecimen(scene, object, world.sky);
    stage.frame(camera, 256 / 200);
    object.rotation.y = -0.35;
    renderer.render(scene, camera);
    const image = renderer.domElement.toDataURL("image/webp", 0.8);
    cache.set(cacheKey, image);
    if (cache.size > 250) cache.delete(cache.keys().next().value!);
    disposeObject(scene);
    stage.background.dispose();
    return image;
  } catch {
    failed = true;
    renderer?.dispose();
    renderer = null;
    return null;
  }
}
export function releaseThumbnailRenderer() {
  environment?.dispose();
  environment = null;
  renderer?.dispose();
  renderer?.forceContextLoss();
  renderer = null;
}
