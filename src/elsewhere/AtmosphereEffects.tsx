import { useEffect, useRef, useState } from "react";
import type { Atmosphere } from "./worlds";
import { editionOf, editions } from "./editions";
import type { EditionId } from "./editions";
export type Celebration = { id: number; edition: EditionId; manual?: boolean };
export function useReducedMotion() {
  const [value, setValue] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)"),
      change = () => setValue(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  return value;
}
type Paper = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  born: number;
  life: number;
  color: string;
  shape: number;
  seed: number;
};
type Props = {
  atmosphere: Atmosphere;
  enabled: boolean;
  reduced: boolean;
  celebration: Celebration;
};
export default function AtmosphereEffects({
  atmosphere,
  enabled,
  reduced,
  celebration,
}: Props) {
  const ambient = useRef<HTMLCanvasElement>(null),
    foreground = useRef<HTMLCanvasElement>(null),
    engine = useRef<{
      mode: (mode: Atmosphere) => void;
      pause: (value: boolean) => void;
      burst: (edition: EditionId, manual?: boolean) => void;
    } | null>(null),
    props = useRef({ atmosphere, enabled, reduced }),
    [announcement, setAnnouncement] = useState("");
  props.current = { atmosphere, enabled, reduced };
  useEffect(() => {
    engine.current?.mode(atmosphere);
  }, [atmosphere]);
  useEffect(() => {
    engine.current?.pause(!enabled || reduced);
  }, [enabled, reduced]);
  useEffect(() => {
    if (celebration.id) {
      engine.current?.burst(celebration.edition, celebration.manual);
      const edition = editions.find((e) => e.id === celebration.edition)!;
      setAnnouncement(
        reduced
          ? "Quietly celebrated. Still completely deserved."
          : celebration.manual
            ? "Entirely unnecessary. Entirely deserved."
            : edition.rank >= 2
              ? `${edition.rarity} PRESSING · ${edition.name}`
              : "One small escape. Freshly pressed.",
      );
      const timer = setTimeout(() => setAnnouncement(""), 3500);
      return () => clearTimeout(timer);
    }
  }, [celebration.id, celebration.edition, celebration.manual]);
  useEffect(() => {
    const a = ambient.current,
      f = foreground.current;
    if (!a || !f) return;
    const ctx = a.getContext("2d"),
      fx = f.getContext("2d");
    if (!ctx || !fx) return;
    let width = innerWidth,
      height = innerHeight,
      mode = props.current.atmosphere,
      paused = !props.current.enabled || props.current.reduced,
      frame = 0,
      last = 0,
      disposed = false,
      papers: Paper[] = [],
      waveBorn = -10000;
    const pointer = { x: width * 0.6, y: height * 0.4, dx: 0, dy: 0 },
      motes = Array.from({ length: innerWidth < 600 ? 44 : 90 }, (_, i) => ({
        x: Math.sin(i * 17.3) * 0.5 + 0.5,
        y: Math.cos(i * 7.7) * 0.5 + 0.5,
        s: 1 + (i % 4) * 0.45,
        phase: i * 2.399,
      }));
    const smoke = ["#fff4e7", "#d5bfdc", "#c5c8df"].map((color) => {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const paint = c.getContext("2d")!,
        gradient = paint.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, color + "75");
      gradient.addColorStop(0.35, color + "40");
      gradient.addColorStop(1, color + "00");
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, 256, 256);
      return c;
    });
    function resize() {
      width = innerWidth;
      height = innerHeight;
      const dpr = Math.min(devicePixelRatio, innerWidth < 600 ? 1.25 : 1.5);
      for (const c of [a!, f!]) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
        c.style.width = width + "px";
        c.style.height = height + "px";
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawAmbient(performance.now());
      wake();
    }
    function drawAmbient(now: number) {
      a!.dataset.frames = String(Number(a!.dataset.frames || 0) + 1);
      ctx!.clearRect(0, 0, width, height);
      const t = paused ? 12 : now * 0.001;
      if (mode === "haze") {
        for (let i = 0; i < 12; i++) {
          const r = Math.max(width * 0.36, 250) + (i % 3) * 90,
            x =
              ((i * 0.173 * width + t * (5 + (i % 3) * 3)) % (width + r * 2)) -
              r,
            y =
              height * (0.2 + (i % 4) * 0.24) +
              Math.sin(t * 0.09 + i) * 70 +
              pointer.dy * 1.5;
          ctx!.globalAlpha = 0.48 + (i % 3) * 0.09;
          ctx!.drawImage(smoke[i % 3], x - r, y - r * 0.52, r * 2, r * 1.15);
        }
        ctx!.globalAlpha = 1;
      }
      if (mode === "wtf") {
        ctx!.save();
        ctx!.translate(width * 0.72, height * 0.48);
        ctx!.rotate(Math.sin(t * 0.09) * 0.18);
        for (let i = 0; i < 3; i++) {
          ctx!.beginPath();
          ctx!.ellipse(
            0,
            0,
            Math.min(width * 0.36, 390) + i * 30,
            Math.min(height * 0.31, 230) + i * 15,
            Math.sin(t * 0.04 + i) * 0.5,
            0,
            Math.PI * 2,
          );
          ctx!.strokeStyle = ["#88539b22", "#73844726", "#e0a06730"][i];
          ctx!.lineWidth = 1;
          ctx!.stroke();
        }
        ctx!.restore();
      }
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i],
          speed = mode === "wtf" ? 16 : mode === "haze" ? 6 : 2,
          x =
            ((m.x * width +
              Math.sin(t * 0.13 + m.phase) * (mode === "wtf" ? 70 : 20) +
              t * speed) %
              (width + 40)) -
            20,
          y =
            ((m.y * height - t * (mode === "wtf" ? 11 : 3) + height * 20) %
              (height + 40)) -
            20;
        ctx!.globalAlpha =
          mode === "day"
            ? 0.16
            : mode === "dark"
              ? 0.3 + Math.sin(t * 0.7 + i) * 0.12
              : 0.28;
        if (mode === "wtf" && i % 5 === 0) {
          ctx!.save();
          ctx!.translate(x, y);
          ctx!.rotate(t * 0.12 + m.phase);
          ctx!.font = `${13 + (i % 4) * 3}px Georgia`;
          ctx!.fillStyle = ["#735283", "#67773f", "#b16a4b"][i % 3];
          ctx!.fillText(["∞", "?!", "夢", "⊙"][i % 4], 0, 0);
          ctx!.restore();
        } else {
          ctx!.beginPath();
          ctx!.arc(x, y, m.s * (mode === "dark" ? 0.7 : 1), 0, Math.PI * 2);
          ctx!.fillStyle =
            mode === "dark"
              ? "#e5cf9c"
              : mode === "haze"
                ? "#9c7c9f"
                : mode === "wtf"
                  ? ["#8f559f", "#a1ac65", "#c79a65"][i % 3]
                  : "#8b967a";
          ctx!.fill();
        }
      }
      ctx!.globalAlpha = 1;
    }
    function burst(edition: EditionId, manual = false) {
      if (paused || !props.current.enabled || props.current.reduced) return;
      const rank = editionOf({ edition } as Parameters<
          typeof editionOf
        >[0]).rank,
        amount = Math.min(
          width < 600 ? 320 : 760,
          (manual ? 380 : 90) + rank * 65,
        ),
        now = performance.now(),
        colors =
          edition === "auric"
            ? ["#d3ae59", "#f1d98f", "#f1ead2", "#6f7354"]
            : edition === "japan"
              ? ["#355c91", "#e8dfc5", "#ba6259", "#cbb57f"]
              : edition === "singular"
                ? ["#9275ba", "#d8cfeb", "#6fbdaf", "#d9b95d"]
                : ["#ac5c9e", "#c4cf79", "#e0a16f", "#8eb8b3", "#e9d7ab"];
      for (let i = 0; i < amount; i++) {
        const left = i % 2 === 0,
          angle = left
            ? -0.35 - Math.random() * 1.05
            : Math.PI + 0.35 + Math.random() * 1.05,
          speed = (width < 600 ? 220 : 330) + Math.random() * 420;
        papers.push({
          x: left ? width * 0.12 : width * 0.88,
          y: height * (manual ? 0.67 : 0.38),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 7,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 8,
          born: now,
          life: 3500 + Math.random() * 2200,
          color: colors[i % colors.length],
          shape: i % (mode === "wtf" ? 6 : 4),
          seed: Math.random() * 7,
        });
      }
      papers = papers.slice(-(width < 600 ? 500 : 1000));
      if (mode === "wtf" || rank >= 3) waveBorn = now;
      wake();
    }
    function drawPaper(now: number, dt: number) {
      fx!.clearRect(0, 0, width, height);
      papers = papers.filter((p) => now - p.born < p.life && p.y < height + 80);
      for (const p of papers) {
        const age = now - p.born;
        p.vx *= Math.pow(0.985, dt * 60);
        p.vy += 140 * dt;
        p.x += p.vx * dt + Math.sin(age * 0.003 + p.seed) * dt * 15;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        const near = Math.hypot(p.x - pointer.x, p.y - pointer.y);
        if (near < 130) {
          p.vx += pointer.dx * 0.06;
          p.vy += pointer.dy * 0.04;
        }
        fx!.save();
        fx!.translate(p.x, p.y);
        fx!.rotate(p.angle);
        fx!.globalAlpha = Math.min(1, (p.life - age) / 700);
        fx!.fillStyle = p.color;
        fx!.strokeStyle = p.color;
        if (p.shape === 0) {
          fx!.scale(Math.cos(age * 0.005 + p.seed), 1);
          fx!.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        } else if (p.shape === 1) {
          fx!.beginPath();
          fx!.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
          fx!.fill();
        } else if (p.shape === 2) {
          fx!.lineWidth = 1.8;
          fx!.beginPath();
          fx!.moveTo(-p.size, -p.size);
          fx!.quadraticCurveTo(p.size, -p.size, 0, 0);
          fx!.quadraticCurveTo(-p.size, p.size, p.size, p.size);
          fx!.stroke();
        } else if (p.shape === 3) {
          fx!.beginPath();
          for (let k = 0; k < 10; k++) {
            const r = k % 2 ? p.size * 0.23 : p.size * 0.55,
              a = (k * Math.PI) / 5;
            fx!.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          fx!.fill();
        } else if (p.shape === 4) {
          fx!.font = `${p.size * 2}px Georgia`;
          fx!.fillText("?!", -p.size, 0);
        } else {
          fx!.lineWidth = 1.5;
          fx!.beginPath();
          fx!.ellipse(0, 0, p.size, p.size * 0.35, 0.4, 0, Math.PI * 2);
          fx!.stroke();
          fx!.beginPath();
          fx!.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
          fx!.fill();
        }
        fx!.restore();
      }
      f!.dataset.particles = String(papers.length);
      const phase = (now - waveBorn) / 2600;
      if (phase >= 0 && phase < 1) {
        fx!.save();
        fx!.translate(width * 0.5, height * 0.4);
        fx!.globalAlpha = (1 - phase) * 0.34;
        for (let i = 0; i < 3; i++) {
          fx!.strokeStyle = ["#b49bcd", "#b4c775", "#e0b56f"][i];
          fx!.lineWidth = 1.4;
          fx!.beginPath();
          fx!.ellipse(
            0,
            0,
            40 + phase * (width * 0.65) + i * 23,
            25 + phase * (height * 0.38) + i * 12,
            i * 0.6 + phase * 0.2,
            0,
            Math.PI * 2,
          );
          fx!.stroke();
        }
        fx!.restore();
      }
    }
    function tick(now: number) {
      frame = 0;
      if (disposed || document.hidden || paused) return;
      if (now - last < 1000 / 30) {
        wake();
        return;
      }
      const dt = Math.min(0.04, (now - last) / 1000 || 0.03);
      last = now;
      drawAmbient(now);
      drawPaper(now, dt);
      pointer.dx *= 0.9;
      pointer.dy *= 0.9;
      wake();
    }
    function wake() {
      if (!frame && !disposed && !paused && !document.hidden)
        frame = requestAnimationFrame(tick);
    }
    engine.current = {
      mode(next) {
        const previous = mode;
        mode = next;
        drawAmbient(performance.now());
        if (next === "wtf" && previous !== "wtf") burst("holographic", true);
        wake();
      },
      pause(value) {
        paused = value;
        if (paused) {
          cancelAnimationFrame(frame);
          frame = 0;
          papers = [];
          f!.dataset.particles = "0";
          fx!.clearRect(0, 0, width, height);
          drawAmbient(performance.now());
        } else {
          last = performance.now();
          wake();
        }
      },
      burst,
    };
    const move = (e: PointerEvent) => {
        pointer.dx = Math.max(-25, Math.min(25, e.clientX - pointer.x));
        pointer.dy = Math.max(-25, Math.min(25, e.clientY - pointer.y));
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      },
      visibility = () => {
        if (document.hidden) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else {
          last = performance.now();
          wake();
        }
      };
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    resize();
    if (mode === "wtf") burst("holographic", true);
    wake();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      engine.current = null;
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return (
    <>
      <canvas
        ref={ambient}
        className="else-ambient-particles"
        data-mode={atmosphere}
        data-running={enabled && !reduced}
        aria-hidden="true"
      />
      <canvas ref={foreground} className="else-confetti" aria-hidden="true" />
      {announcement && (
        <div className="else-celebration-toast" role="status">
          <span aria-hidden="true">✳</span>
          {announcement}
        </div>
      )}
    </>
  );
}
