import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CircleDot,
  PackageOpen,
} from "lucide-react";
import type { MachineAnchors, VendPhase } from "./vending";

const coins = [
  { name: "A little time", mark: "e", kind: "brass" },
  { name: "A spare moment", mark: "✳", kind: "silver" },
  { name: "A quiet minute", mark: "☾", kind: "copper" },
] as const;

export function CoinTray({
  phase,
  available,
  anchors,
  onLift,
  onReturn,
  onInsert,
}: {
  phase: VendPhase;
  available: boolean;
  anchors: RefObject<MachineAnchors>;
  onLift: () => void;
  onReturn: () => void;
  onInsert: (coin: number, source: "drag" | "tap" | "key") => void;
}) {
  const [lifted, setLifted] = useState<number | null>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const drag = useRef<{
    id: number;
    index: number;
    sx: number;
    sy: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const frame = useRef(0),
    suppressClick = useRef(false);
  const canInsert = phase === "idle" && available;

  function overSlot(x: number, y: number) {
    const r = anchors.current.slot?.getBoundingClientRect();
    return (
      !!r &&
      r.width > 0 &&
      x >= r.left - 10 &&
      x <= r.right + 10 &&
      y >= r.top - 10 &&
      y <= r.bottom + 10
    );
  }
  function draw() {
    frame.current = 0;
    const d = drag.current;
    if (!d?.moved) return;
    if (ghost.current)
      ghost.current.style.transform = `translate3d(${d.x}px,${d.y}px,0) translate(-50%,-50%) rotate(-12deg)`;
    anchors.current.slot?.classList.toggle("is-over", overSlot(d.x, d.y));
    const edge = Math.min(innerHeight * 0.16, 108);
    const scroll =
      d.y > innerHeight - edge
        ? Math.min(15, (d.y - innerHeight + edge) * 0.22)
        : d.y < edge
          ? -Math.min(15, (edge - d.y) * 0.22)
          : 0;
    if (scroll) window.scrollBy({ top: scroll, behavior: "instant" });
    frame.current = requestAnimationFrame(draw);
  }
  function end(
    event: ReactPointerEvent<HTMLButtonElement>,
    cancelled: boolean,
  ) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    setLifted(null);
    anchors.current.slot?.classList.remove("is-over");
    if (d.moved) {
      suppressClick.current = true;
      if (!cancelled && canInsert && overSlot(event.clientX, event.clientY))
        onInsert(d.index, "drag");
      else if (!cancelled) onReturn();
    }
  }
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !drag.current) return;
      drag.current = null;
      suppressClick.current = true;
      cancelAnimationFrame(frame.current);
      setLifted(null);
      anchors.current.slot?.classList.remove("is-over");
    };
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      cancelAnimationFrame(frame.current);
    };
  }, [anchors]);

  return (
    <div className="else-time-drawer" data-lifted={lifted !== null}>
      <div className="else-drawer-title">
        <span>
          <CircleDot size={13} aria-hidden="true" /> THE TIME TRAY
        </span>
        <span>1 COIN / 1 ESCAPE</span>
      </div>
      <div className="else-drawer-well">
        <div className="else-time-coins" role="group" aria-label="Coins">
          {coins.map((coin, i) => (
            <button
              key={coin.kind}
              type="button"
              className={`else-time-token token-${coin.kind}${lifted === i ? " is-lifted" : ""}`}
              data-coin={i}
              aria-label={`Insert coin: ${coin.name}`}
              aria-disabled={!canInsert}
              aria-describedby="else-drawer-help"
              onPointerDown={(e) => {
                if (!canInsert || !e.isPrimary || e.button !== 0) return;
                suppressClick.current = false;
                drag.current = {
                  id: e.pointerId,
                  index: i,
                  sx: e.clientX,
                  sy: e.clientY,
                  x: e.clientX,
                  y: e.clientY,
                  moved: false,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== e.pointerId) return;
                d.x = e.clientX;
                d.y = e.clientY;
                if (!d.moved && Math.hypot(d.x - d.sx, d.y - d.sy) > 7) {
                  d.moved = true;
                  onLift();
                  setLifted(i);
                  frame.current = requestAnimationFrame(draw);
                }
              }}
              onPointerUp={(e) => end(e, false)}
              onPointerCancel={(e) => end(e, true)}
              onLostPointerCapture={(e) => end(e, true)}
              onClick={(e) => {
                if (e.detail && suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (canInsert) onInsert(i, e.detail ? "tap" : "key");
              }}
            >
              <span aria-hidden="true">{coin.mark}</span>
            </button>
          ))}
        </div>
        <div className="else-drawer-instruction" id="else-drawer-help">
          <strong>
            {phase === "credited"
              ? "Coin accepted."
              : phase === "vending"
                ? "Off it goes…"
                : phase === "tray"
                  ? "It’s in the tray."
                  : !available
                    ? "Nothing in this mood."
                    : "Insert a little time."}
          </strong>
          <span>
            {phase === "credited"
              ? "Pull the lever on the side."
              : phase === "vending"
                ? "The machine is doing its thing."
                : phase === "tray"
                  ? "Pick up your escape at the machine."
                  : !available
                    ? "Try another feeling."
                    : "Drag a coin to the slot, or tap a coin."}
          </span>
        </div>
        <ArrowDownRight
          className="else-drawer-arrow"
          size={17}
          aria-hidden="true"
        />
      </div>
      {lifted !== null && (
        <span
          ref={ghost}
          aria-hidden="true"
          className={`else-time-token else-flying-token token-${coins[lifted].kind}`}
          style={{
            transform: `translate3d(${drag.current?.x || 0}px,${drag.current?.y || 0}px,0) translate(-50%,-50%)`,
          }}
        >
          <span>{coins[lifted].mark}</span>
        </span>
      )}
    </div>
  );
}

export function MachineControls({
  phase,
  available,
  anchors,
  onInsert,
  onPull,
  onPullMotion,
  onPickup,
  specimen,
}: {
  phase: VendPhase;
  available: boolean;
  anchors: RefObject<MachineAnchors>;
  specimen?: string;
  onInsert: (coin: number, source: "tap" | "key") => void;
  onPull: (keyboard: boolean) => void;
  onPullMotion: (amount: number) => void;
  onPickup: () => void;
}) {
  const pointer = useRef<{
      id: number;
      y: number;
      x: number;
      progress: number;
    } | null>(null),
    suppressClick = useRef(false);
  function release(e: ReactPointerEvent<HTMLButtonElement>, cancel = false) {
    const start = pointer.current;
    if (!start || start.id !== e.pointerId) return;
    pointer.current = null;
    if (!cancel && start.progress >= 0.46) {
      suppressClick.current = true;
      onPull(false);
    } else {
      onPullMotion(0);
      if (
        cancel ||
        start.progress > 0.13 ||
        Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8
      )
        suppressClick.current = true;
    }
  }
  return (
    <div className="else-machine-targets" data-phase={phase}>
      <button
        type="button"
        ref={(el) => {
          anchors.current.slot = el;
        }}
        className="else-machine-target else-slot-target"
        aria-label="Insert a coin into the slot"
        aria-disabled={phase !== "idle" || !available}
        onClick={(e) => {
          if (phase === "idle" && available)
            onInsert(0, e.detail ? "tap" : "key");
        }}
      >
        <span className="else-slot-reticle" aria-hidden="true" />
        <span className="else-target-label" aria-hidden="true">
          {phase === "credited" ? <Check size={11} /> : <CircleDot size={11} />}{" "}
          {phase === "credited" ? "ACCEPTED" : "INSERT COIN"}
        </span>
      </button>
      <button
        type="button"
        ref={(el) => {
          anchors.current.lever = el;
        }}
        className="else-machine-target else-lever-target"
        aria-label="Pull the lever"
        aria-disabled={phase !== "credited" || !available}
        onPointerDown={(e) => {
          if (
            phase !== "credited" ||
            !available ||
            !e.isPrimary ||
            e.button !== 0
          )
            return;
          pointer.current = {
            id: e.pointerId,
            y: e.clientY,
            x: e.clientX,
            progress: 0,
          };
          suppressClick.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = pointer.current;
          if (!p || p.id !== e.pointerId) return;
          p.progress = Math.max(0, Math.min(1, (e.clientY - p.y) / 67));
          onPullMotion(p.progress);
        }}
        onPointerUp={(e) => release(e)}
        onPointerCancel={(e) => release(e, true)}
        onLostPointerCapture={(e) => release(e, true)}
        onClick={(e) => {
          if (e.detail && suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          if (phase === "credited" && available) onPull(!e.detail);
        }}
      >
        <span className="else-lever-reticle" aria-hidden="true" />
        <span className="else-target-label" aria-hidden="true">
          <ArrowDown size={12} /> PULL
        </span>
      </button>
      <button
        type="button"
        ref={(el) => {
          anchors.current.pickup = el;
        }}
        className="else-machine-target else-pickup-target"
        aria-label={
          phase === "tray" ? "Pick up your escape" : "Collection tray"
        }
        aria-disabled={phase !== "tray"}
        onClick={() => {
          if (phase === "tray") onPickup();
        }}
        title={specimen}
      >
        <span className="else-target-label" aria-hidden="true">
          <PackageOpen size={13} />{" "}
          {phase === "tray" ? "PICK UP" : "COLLECTION TRAY"}
          {phase === "tray" && <ArrowUpRight size={11} />}
        </span>
      </button>
    </div>
  );
}
