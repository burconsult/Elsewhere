import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MoveUp, Pause, Play } from "lucide-react";
import * as T from "three";
import {
  acquirePostcardRenderer,
  releasePostcardRenderer,
} from "./postcardRenderer";
import { makeWorld } from "./sculptures";
import { applyFinish } from "./finishes";
import type { Pressing } from "./editions";
import { editionOf } from "./editions";
import { disposeObject } from "./geometry";
import { stageSpecimen } from "./specimenDisplay";
import { sceneSky } from "./atmospheres";
import type { Atmosphere, World } from "./worlds";
export default function PostcardWorld({
  world,
  atmosphere,
  capture,
  copy,
  reducedMotion,
}: {
  world: World;
  copy: Pressing;
  reducedMotion: boolean;
  atmosphere: Atmosphere;
  capture: (canvas: HTMLCanvasElement | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    callback = useRef(capture),
    commands = useRef<{
      turn: (amount: number) => void;
      gravity: () => void;
      play: (value: boolean) => void;
    } | null>(null);
  const [rotating, setRotating] = useState(
      () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [reversed, setReversed] = useState(false);
  useEffect(() => {
    if (reducedMotion) setRotating(false);
  }, [reducedMotion]);
  callback.current = capture;
  useEffect(() => {
    commands.current?.play(rotating);
  }, [rotating]);
  useEffect(() => {
    if (!host.current) return;
    let renderer: T.WebGLRenderer;
    let environment: T.Texture;
    try {
      const acquired = acquirePostcardRenderer();
      renderer = acquired.renderer;
      environment = acquired.environment;
    } catch {
      return;
    }
    const el = host.current;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    renderer.setClearColor(sceneSky(world, atmosphere));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = atmosphere === "dark" ? 1.15 : 1.08;
    el.appendChild(renderer.domElement);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(34, 1, 0.1, 50);
    scene.environment = environment;
    scene.environmentIntensity = 0.52;
    const group = applyFinish(makeWorld(world.id, true), copy.edition);
    const stage = stageSpecimen(
      scene,
      group,
      sceneSky(world, atmosphere),
      atmosphere,
    );
    let frame = 0,
      visible = true,
      drag = false,
      lastX = 0,
      rotation = -0.35,
      disposed = false,
      playing = rotating,
      gravity = 0,
      targetGravity = 0;
    const reduced = reducedMotion;
    function render() {
      if (disposed) return;
      group.rotation.y = rotation;
      group.rotation.z = gravity;
      stage.shadow.visible = Math.abs(gravity) < 0.12;
      renderer.render(scene, camera);
    }
    function resize() {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      stage.frame(camera, width / height);
      render();
    }
    function wake() {
      if (!frame && !disposed && visible && !document.hidden)
        frame = requestAnimationFrame(tick);
    }
    function tick() {
      frame = 0;
      if (!visible || document.hidden || disposed) return;
      if (!drag && playing) rotation += 0.0025;
      gravity = reduced
        ? targetGravity
        : gravity + (targetGravity - gravity) * 0.09;
      render();
      if (playing || Math.abs(targetGravity - gravity) > 0.001) wake();
    }
    commands.current = {
      turn(amount) {
        rotation += amount;
        render();
      },
      gravity() {
        targetGravity = targetGravity === 0 ? Math.PI : 0;
        wake();
      },
      play(value) {
        playing = value;
        wake();
      },
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const down = (e: PointerEvent) => {
        drag = true;
        lastX = e.clientX;
        renderer.domElement.setPointerCapture(e.pointerId);
      },
      move = (e: PointerEvent) => {
        if (!drag) return;
        rotation += (e.clientX - lastX) * 0.012;
        lastX = e.clientX;
        render();
      },
      up = () => {
        drag = false;
      },
      visibility = () => {
        visible = !document.hidden;
        if (visible) wake();
      };
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", visibility);
    resize();
    if (playing) wake();
    callback.current(renderer.domElement);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      callback.current(null);
      commands.current = null;
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      disposeObject(scene);
      stage.background.dispose();
      releasePostcardRenderer();
      renderer.domElement.remove();
    };
    // Rotation is controlled imperatively without recreating the WebGL scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, atmosphere, copy.edition, reducedMotion]);
  useEffect(() => {
    setReversed(false);
  }, [world]);
  return (
    <div className={`else-postcard-frame edition-${copy.edition}`}>
      <div
        className="else-postcard-scene"
        ref={host}
        style={{ background: sceneSky(world, atmosphere) }}
        role="img"
        aria-label={`A three-dimensional miniature: ${world.name}`}
      >
        <span className="else-scene-fallback">{world.short}</span>
        <span className="else-scene-number">
          SPECIMEN {String(world.number).padStart(3, "0")} ·{" "}
          {editionOf(copy).rarity}
        </span>
      </div>
      <div className="else-scene-tools">
        <div>
          <button
            onClick={() => commands.current?.turn(-0.4)}
            aria-label="Rotate miniature left"
          >
            <ArrowLeft size={13} />
          </button>
          <button
            onClick={() => setRotating(!rotating)}
            aria-pressed={rotating}
            aria-label={
              rotating ? "Pause miniature rotation" : "Play miniature rotation"
            }
          >
            {rotating ? <Pause size={12} /> : <Play size={12} />}
          </button>
          <button
            onClick={() => commands.current?.turn(0.4)}
            aria-label="Rotate miniature right"
          >
            <ArrowRight size={13} />
          </button>
          <span>LOOK A LITTLE CLOSER</span>
        </div>
        <button
          className="else-gravity"
          aria-pressed={reversed}
          onClick={() => {
            setReversed(!reversed);
            commands.current?.gravity();
          }}
        >
          <MoveUp size={12} />
          {reversed ? "Gravity restored?" : "Defy gravity"}
        </button>
      </div>
    </div>
  );
}
