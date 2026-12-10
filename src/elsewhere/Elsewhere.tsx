import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudFog,
  Download,
  Github,
  Moon,
  Orbit,
  PartyPopper,
  Pause,
  Play,
  Gem,
  Star,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import "@fontsource-variable/fraunces";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import {
  chooseShuffledWorld,
  chooseWorld,
  departments,
  getPool,
  shuffleCabinet,
  TOTAL,
  worldById,
  worlds,
} from "./worlds";
import type { Atmosphere, EscapeMode, World } from "./worlds";
import { atmospheres, loadAtmosphere, sceneSky } from "./atmospheres";
import { downloadPostcard } from "./postcards";
import AtmosphereEffects, { useReducedMotion } from "./AtmosphereEffects";
import {
  createPassport,
  EDITION_STORAGE,
  editionOf,
  loadPassport,
  mergePassports,
  originalCopy,
  pressCopy,
  pressingLabel,
  previewCopy,
} from "./editions";
import type { EditionId } from "./editions";
import type { Celebration } from "./AtmosphereEffects";
import { japaneseTitles } from "./japanese";
import "./elsewhere.css";
import "./expansion.css";
import "./atelier.css";
import "./vending.css";
import { CoinTray, MachineControls } from "./VendingControls";
import { MachineSound } from "./machineSound";
import { vendingTiming } from "./vending";
import type { MachineAnchors, VendPhase } from "./vending";
import type { Pressing } from "./editions";
const Machine = lazy(() => import("./Machine")),
  PostcardWorld = lazy(() => import("./PostcardWorld")),
  WorldGallery = lazy(() => import("./WorldGallery")),
  EditionDesk = lazy(() => import("./EditionDesk"));
const STORAGE = "elsewhere-collected-v1";
function loadIds(key: string): string[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data)
      ? [
          ...new Set<string>(
            data.filter(
              (id: unknown) => typeof id === "string" && worldById.has(id),
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
function OddWindow({
  children,
  title,
  onClose,
  className = "",
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    titleId = useId(),
    close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = (
        document.activeElement === document.body
          ? document.querySelector(".else-time-token")
          : document.activeElement
      ) as HTMLElement | null,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const siblings = [
      ...document.querySelectorAll<HTMLElement>(
        "#root > .else-app > :not(.else-overlay)",
      ),
    ].map((el) => ({ el, inert: el.inert }));
    siblings.forEach(({ el }) => {
      el.inert = true;
    });
    host.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key === "Tab") {
        const list = Array.from(
          host.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]),a[href],input:not([disabled]):not([hidden]),select:not([disabled]),summary,[tabindex="0"]',
          ) ?? [],
        ).filter(
          (el) =>
            el.getClientRects().length > 0 &&
            el.getAttribute("aria-disabled") !== "true",
        );
        if (!list?.length) return;
        const first = list[0],
          last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      siblings.forEach(({ el, inert }) => {
        el.inert = inert;
      });
      document.removeEventListener("keydown", key);
      if (
        previous &&
        previous.isConnected &&
        previous !== document.body &&
        !previous.matches(".else-pickup-target")
      )
        previous.focus();
      else
        document.querySelector<HTMLButtonElement>(".else-time-token")?.focus();
    };
  }, []);
  return (
    <div
      className="else-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={host}
        className={`else-window ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="else-window-top">
          <span id={titleId}>{title}</span>
          <button
            className="else-close"
            onClick={onClose}
            aria-label="Close window"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export default function Elsewhere() {
  const [mode, setMode] = useState<EscapeMode>("anything"),
    [atmosphere, setAtmosphere] = useState<Atmosphere>(loadAtmosphere),
    [cabinet, setCabinet] = useState("all"),
    [phase, setPhase] = useState<VendPhase>("idle"),
    [vend, setVend] = useState<{
      world: World;
      copy: Pressing;
      reduced: boolean;
    } | null>(null),
    [coin, setCoin] = useState(0),
    [shelf, setShelf] = useState<string | null>(null),
    [world, setWorld] = useState<World>(worlds[0]),
    [collected, setCollected] = useState<string[]>(() => loadIds(STORAGE)),
    [passport, setPassport] = useState(() => loadPassport(loadIds(STORAGE))),
    [copy, setCopy] = useState(() => originalCopy(worlds[0], passport.id)),
    [effectsEnabled, setEffectsEnabled] = useState(() => {
      try {
        return localStorage.getItem("elsewhere-effects-v1") !== "off";
      } catch {
        return true;
      }
    }),
    [celebration, setCelebration] = useState<Celebration>({
      id: 0,
      edition: "studio",
    }),
    [favorites, setFavorites] = useState<string[]>(() =>
      loadIds("elsewhere-favorites-v1"),
    ),
    [panel, setPanel] = useState<
      "result" | "collection" | "notes" | "editions" | null
    >(null),
    [sound, setSound] = useState(() => {
      try {
        return localStorage.getItem("elsewhere-sound-v1") !== "off";
      } catch {
        return true;
      }
    }),
    [ready, setReady] = useState(false),
    [downloaded, setDownloaded] = useState(false);
  const reducedMotion = useReducedMotion();
  const resultCanvas = useRef<HTMLCanvasElement | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    last = useRef(""),
    reserved = useRef<World | null>(null),
    phaseRef = useRef<VendPhase>("idle"),
    anchors = useRef<MachineAnchors>({}),
    pullMotion = useRef(0),
    wakeLever = useRef<(() => void) | null>(null),
    audio = useRef(new MachineSound());
  const dispensing = phase === "vending";
  function goPhase(next: VendPhase) {
    phaseRef.current = next;
    setPhase(next);
  }
  const currentAtmosphere = atmospheres.find((a) => a.id === atmosphere)!,
    cabinetIndex = departments.findIndex((d) => d.id === cabinet),
    activeDepartment =
      departments.find((d) => d.id === shelf) ??
      departments[Math.max(0, cabinetIndex)];
  const stock = useMemo(
      () => worlds.filter((w) => w.department === activeDepartment.id),
      [activeDepartment.id],
    ),
    pool = useMemo(() => getPool(mode, cabinet), [mode, cabinet]);
  const foundInPool = pool.filter((w) => collected.includes(w.id)).length,
    count = String(collected.length).padStart(2, "0"),
    favorite = favorites.includes(world.id);
  const edition = editionOf(copy),
    isPreview = copy.source === "preview";
  useEffect(() => {
    try {
      localStorage.setItem(EDITION_STORAGE, JSON.stringify(passport));
    } catch {}
  }, [passport]);
  useEffect(() => {
    try {
      localStorage.setItem(
        "elsewhere-effects-v1",
        effectsEnabled ? "on" : "off",
      );
    } catch {}
  }, [effectsEnabled]);
  useEffect(() => {
    audio.current.enable(sound);
    try {
      localStorage.setItem("elsewhere-sound-v1", sound ? "on" : "off");
    } catch {}
  }, [sound]);
  function toggleSound() {
    const next = !sound;
    audio.current.enable(next);
    setSound(next);
    if (next) {
      audio.current.prime();
      audio.current.play("switch", atmosphere);
    }
  }
  function switchAtmosphere(next: Atmosphere) {
    if (next === atmosphere) return;
    setAtmosphere(next);
    audio.current.prime();
    audio.current.play("switch", next);
  }
  function celebrate() {
    audio.current.prime();
    audio.current.play("party", atmosphere);
    setCelebration((c) => ({
      id: c.id + 1,
      edition: copy.edition,
      manual: true,
    }));
  }
  function inspectEdition(specimen: World, id: EditionId) {
    setWorld(specimen);
    setCopy(previewCopy(specimen, id));
    setDownloaded(false);
    setPanel("result");
  }
  useEffect(() => {
    document.title = "elsewhere — 72 small escapes from reality";
    document.documentElement.lang = "en";
    return () => {
      if (timer.current) clearTimeout(timer.current);
      audio.current.dispose();
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(collected));
    } catch {}
  }, [collected]);
  useEffect(() => {
    try {
      localStorage.setItem("elsewhere-favorites-v1", JSON.stringify(favorites));
    } catch {}
  }, [favorites]);
  useEffect(() => {
    try {
      localStorage.setItem("elsewhere-atmosphere-v1", atmosphere);
    } catch {}
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", currentAtmosphere.sky);
    document.body.style.background = currentAtmosphere.sky;
  }, [atmosphere, currentAtmosphere.sky]);
  function toggleFavorite(id: string) {
    setFavorites((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }
  function insertCoin(index: number, source: "drag" | "tap" | "key") {
    if (phaseRef.current !== "idle" || panel) return;
    const next =
      cabinet === "all"
        ? chooseShuffledWorld(pool, collected, shelf, last.current)
        : chooseWorld(pool, collected, last.current);
    if (!next) return;
    reserved.current = next;
    setShelf(next.department);
    setCoin(index);
    goPhase("credited");
    audio.current.prime();
    audio.current.play("coin", atmosphere);
    const lever = anchors.current.lever;
    if (lever && source === "key") {
      lever.focus({ preventScroll: true });
      lever.scrollIntoView({ block: "nearest" });
    } else if (lever) {
      const r = lever.getBoundingClientRect();
      if (r.bottom > innerHeight - 34 || r.top < 0)
        lever.scrollIntoView({
          block: "center",
          behavior: reducedMotion ? "instant" : "smooth",
        });
    }
  }
  function returnCoin() {
    if (phaseRef.current !== "credited") return;
    reserved.current = null;
    pullMotion.current = 0;
    goPhase("idle");
    audio.current.prime();
    audio.current.play("return", atmosphere);
    document
      .querySelector<HTMLButtonElement>("button.else-time-token")
      ?.focus({ preventScroll: true });
  }
  function moveLever(amount: number) {
    pullMotion.current = amount;
    wakeLever.current?.();
  }
  function dispense(keyboard: boolean) {
    if (phaseRef.current !== "credited" || panel) return;
    const next = reserved.current;
    if (!next) return;
    reserved.current = null;
    const pressing = pressCopy(passport, next);
    const reduced = reducedMotion;
    setVend({ world: next, copy: pressing.copy, reduced });
    last.current = next.id;
    goPhase("vending");
    audio.current.prime();
    audio.current.play("pull", atmosphere);
    audio.current.play("motor", atmosphere, 0, reduced);
    timer.current = setTimeout(() => {
      setCollected((ids) => (ids.includes(next.id) ? ids : [...ids, next.id]));
      setPassport(pressing.passport);
      audio.current.play("landing", atmosphere, editionOf(pressing.copy).rank);
      pullMotion.current = 0;
      goPhase("tray");
      const lever = anchors.current.lever;
      const tray = anchors.current.pickup;
      if (keyboard && document.activeElement === lever) tray?.focus();
      else if (
        matchMedia("(max-width: 900px) and (orientation: portrait)").matches &&
        lever &&
        tray
      ) {
        const handle = lever.getBoundingClientRect();
        const pickup = tray.getBoundingClientRect();
        // Guide a phone user who is still at the lever, without stealing their scroll.
        if (
          handle.bottom > 0 &&
          handle.top < innerHeight &&
          pickup.bottom + 24 > innerHeight
        )
          tray.scrollIntoView({
            block: "center",
            behavior: reduced ? "instant" : "smooth",
          });
      }
    }, vendingTiming(reduced).land);
  }
  function pickup() {
    if (phaseRef.current !== "tray" || !vend || panel) return;
    setWorld(vend.world);
    setCopy(vend.copy);
    setDownloaded(false);
    setVend(null);
    setCabinet("all");
    setShelf(
      shuffleCabinet(getPool(mode, "all"), collected, vend.world.department) ??
        null,
    );
    goPhase("idle");
    audio.current.prime();
    audio.current.play("pickup", atmosphere);
    setCelebration((c) => ({ id: c.id + 1, edition: vend.copy.edition }));
    setPanel("result");
  }
  function changeCabinet(id: string) {
    setShelf(null);
    setCabinet(id);
    setMode("anything");
  }
  function browseCabinet(direction: number) {
    const next =
      (activeDepartment.number - 1 + direction + departments.length) %
      departments.length;
    changeCabinet(departments[next].id);
  }
  return (
    <div
      className="else-app"
      data-atmosphere={atmosphere}
      data-vending={phase}
      data-effects={effectsEnabled && !reducedMotion ? "on" : "paused"}
    >
      <AtmosphereEffects
        atmosphere={atmosphere}
        enabled={effectsEnabled}
        reduced={reducedMotion}
        celebration={celebration}
      />
      <div className="else-atmosphere-art" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <a className="else-skip" href="#escape-controls">
        Skip to the machine controls
      </a>
      <header className="else-header">
        <a className="else-wordmark" href="/" aria-label="Elsewhere home">
          elsewhere<span>*</span>
        </a>
        <span className="else-header-note">
          PURVEYORS OF SMALL ESCAPES
          <br />
          AND OTHER NECESSARY NONSENSE.
        </span>
        <button
          className="else-collection-link"
          disabled={dispensing || phase === "credited"}
          onClick={() => setPanel("collection")}
        >
          Your collection{" "}
          <span>
            {count}
            <i>/{TOTAL}</i>
          </span>
          <ArrowUpRight size={16} />
        </button>
      </header>
      <div className="else-atmosphere-bar">
        <div className="else-conditions-group">
          <span className="else-conditions">
            <i />
            {currentAtmosphere.condition}
          </span>
          <div className="else-effects-controls">
            <button
              className="else-party-button"
              onClick={celebrate}
              aria-label="Launch confetti"
            >
              <PartyPopper size={13} />
              <span>
                {atmosphere === "wtf"
                  ? "Absolutely do not press"
                  : "Unnecessary celebration"}
              </span>
            </button>
            <button
              className="else-effects-toggle"
              onClick={() => setEffectsEnabled(!effectsEnabled)}
              aria-label={
                effectsEnabled
                  ? "Pause particle effects"
                  : "Resume particle effects"
              }
              aria-pressed={effectsEnabled}
              disabled={reducedMotion}
            >
              {effectsEnabled && !reducedMotion ? (
                <Pause size={11} />
              ) : (
                <Play size={11} />
              )}
              <span>
                {reducedMotion
                  ? "REDUCED MOTION"
                  : effectsEnabled
                    ? "FX ON"
                    : "FX OFF"}
              </span>
            </button>
            <button
              className="else-effects-toggle else-machine-audio"
              onClick={toggleSound}
              aria-pressed={sound}
              aria-label={`Turn sound ${sound ? "off" : "on"}`}
            >
              {sound ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>SOUND {sound ? "ON" : "OFF"}</span>
            </button>
          </div>
        </div>
        <div
          className="else-atmosphere-controls"
          role="group"
          aria-label="Atmosphere"
        >
          <span>REALITY SETTINGS</span>
          {atmospheres.map((a, i) => {
            const Icon = [Sun, Moon, CloudFog, Orbit][i];
            return (
              <button
                key={a.id}
                aria-pressed={atmosphere === a.id}
                aria-label={`${a.name} mode`}
                className={atmosphere === a.id ? "active" : ""}
                onClick={() => switchAtmosphere(a.id)}
                title={a.note}
              >
                <Icon size={13} />
                <span>{a.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <main className="else-main">
        <section className="else-copy" aria-labelledby="else-title">
          <div className="else-overline">
            <span className="else-open-dot" />
            THE WORLD CAN WAIT A MINUTE.
          </div>
          <h1 id="else-title">
            A small
            <br />
            <em>escape</em>
            <br />
            <span>from reality.</span>
          </h1>
          <p className="else-intro">
            Somewhere between here and absolutely
            <br className="else-desktop-br" /> nowhere. A little place, just for
            you.
          </p>
          <div className="else-controls" id="escape-controls">
            <fieldset>
              <legend>WHAT KIND OF ELSEWHERE?</legend>
              <div className="else-moods">
                {(
                  [
                    { id: "anything", label: "Surprise me" },
                    { id: "quiet", label: "Somewhere quiet" },
                    { id: "strange", label: "Something strange" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    className={mode === m.id ? "selected" : ""}
                    aria-pressed={mode === m.id}
                    onClick={() => setMode(m.id)}
                    disabled={dispensing || phase === "credited"}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <CoinTray
              phase={phase}
              available={pool.length > 0}
              anchors={anchors}
              onInsert={insertCoin}
              onLift={() => {
                audio.current.prime();
                audio.current.play("lift", atmosphere);
              }}
              onReturn={() => audio.current.play("return", atmosphere)}
            />
            <p className="else-fineprint">
              {phase === "credited" ? (
                <button
                  type="button"
                  className="else-coin-return"
                  onClick={returnCoin}
                >
                  Return coin
                </button>
              ) : cabinet === "all" ? (
                "No money. No email. No particular reason."
              ) : (
                `${pool.length} places in this feeling. ${pool.length - foundInPool} yet to find.`
              )}
            </p>
            {pool.length === 0 && (
              <button
                className="else-reset-mood"
                onClick={() => setMode("anything")}
              >
                Try a different kind of strange <ArrowRight size={12} />
              </button>
            )}
          </div>
          <div className="else-copy-bottom">
            <span>001 — 072</span>
            <p>
              Twelve cabinets. Seventy-two impossibilities.
              <br />
              Absolutely no sensible explanation.
            </p>
            <button
              onClick={() => setPanel("collection")}
              disabled={dispensing || phase === "credited"}
              aria-label="Browse all 72 collectibles"
            >
              <ArrowUpRight size={16} />
            </button>
          </div>
        </section>
        <section
          className="else-machine-stage"
          aria-label="The Elsewhere Machine"
        >
          <div className="else-machine-caption">
            <span>No. {String(activeDepartment.number).padStart(3, "0")}</span>
            {activeDepartment.name.toUpperCase()}
            <span className="else-caption-line" />
          </div>
          <div className="else-machine-shell">
            <Suspense
              fallback={
                <div className="else-loading">Unpacking the impossible…</div>
              }
            >
              <Machine
                phase={phase}
                vend={vend}
                coin={coin}
                anchors={anchors}
                pullMotion={pullMotion}
                wakeLever={wakeLever}
                reduced={reducedMotion}
                stock={stock}
                atmosphere={atmosphere}
                effects={effectsEnabled && !reducedMotion}
                onReady={() => setReady(true)}
              />
            </Suspense>
            <MachineControls
              phase={phase}
              available={pool.length > 0}
              anchors={anchors}
              specimen={vend?.world.name}
              onInsert={insertCoin}
              onPull={dispense}
              onPullMotion={moveLever}
              onPickup={pickup}
            />
          </div>
          <div className="else-sticker" aria-hidden="true">
            <span>{currentAtmosphere.sticker[0]}</span>
            <strong>{currentAtmosphere.sticker[1]}</strong>
            <span>{currentAtmosphere.sticker[2]}</span>
          </div>
          <div className="else-machine-under">
            <span>
              {!ready
                ? "ASSEMBLING…"
                : phase === "credited"
                  ? "CREDIT 01 / PULL THE LEVER."
                  : dispensing
                    ? "PLEASE STAND BY. REALITY IS SHIFTING."
                    : phase === "tray"
                      ? "YOUR ESCAPE IS IN THE COLLECTION TRAY."
                      : "DRAG THE CABINET TO TURN IT."}
            </span>
            <span className="else-machine-index">
              E—72 / MECHANICAL DISPENSARY
            </span>
          </div>
          <div className="else-cabinet-deck">
            <button
              aria-label="Previous cabinet"
              onClick={() => browseCabinet(-1)}
              disabled={dispensing || phase === "credited" || phase === "tray"}
            >
              <ChevronLeft size={17} />
            </button>
            <label>
              <span>NEXT DRAW</span>
              <select
                aria-label="Choose a cabinet"
                value={cabinet}
                onChange={(e) => changeCabinet(e.target.value)}
                disabled={
                  dispensing || phase === "credited" || phase === "tray"
                }
              >
                <option value="all">Shuffle · All 72 specimens</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {String(d.number).padStart(2, "0")} · {d.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              aria-label="Next cabinet"
              onClick={() => browseCabinet(1)}
              disabled={dispensing || phase === "credited" || phase === "tray"}
            >
              <ChevronRight size={17} />
            </button>
            <span className="else-cabinet-count">
              {cabinet === "all" ? "∞" : "1 DRAW"}
            </span>
          </div>
        </section>
      </main>
      <section className="else-dispatch">
        <span className="else-dispatch-title">
          A SMALL EXPANSION
          <br />
          OF THE POSSIBLE.
        </span>
        <div>
          <span className="else-dispatch-number">72</span>
          <p>
            individually peculiar
            <br />
            things to collect.
          </p>
        </div>
        <div>
          <span className="else-dispatch-number">12</span>
          <p>
            departments of
            <br />
            necessary nonsense.
          </p>
        </div>
        <p className="else-dispatch-note">
          A universe in a teacup.
          <br />A cactus with a ballet career.
          <br />
          Your usual Tuesday, elsewhere.
        </p>
        <button onClick={() => setPanel("collection")} disabled={dispensing}>
          Open the cabinet of curiosities <ArrowUpRight size={17} />
        </button>
      </section>
      <footer className="else-footer">
        <span>OPEN 24/7. IN NO PARTICULAR TIME ZONE.</span>
        <button onClick={() => setPanel("notes")}>
          A note from the management <ArrowUpRight size={14} />
        </button>
        <button
          className="else-edition-desk-link"
          onClick={() => setPanel("editions")}
        >
          <Gem size={13} />
          The edition desk <ArrowUpRight size={14} />
        </button>
        <a
          className="else-source-link"
          href="https://github.com/burconsult/Elsewhere"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Source on GitHub (opens in a new tab)"
        >
          <Github size={14} aria-hidden="true" />
          Source on GitHub <ArrowUpRight size={12} aria-hidden="true" />
        </a>
      </footer>
      <div className="else-screen-reader" role="status" aria-live="polite">
        {phase === "credited"
          ? "Coin accepted. Pull the lever."
          : dispensing
            ? "Your escape is being dispensed."
            : phase === "tray"
              ? "Your escape is in the collection tray. Pick it up to inspect it."
              : `${collected.length} of ${TOTAL} escapes collected. ${currentAtmosphere.name} atmosphere.`}
      </div>
      {panel === "result" && (
        <OddWindow
          title={`${isPreview ? "EXHIBITION PROOF" : edition.rank >= 3 ? "AN EXCEPTIONALLY UNREASONABLE PRESSING" : "DISPENSED SUCCESSFULLY"} / ${world.short}`}
          onClose={() => setPanel(null)}
          className={`else-result edition-${copy.edition}`}
        >
          <Suspense
            fallback={
              <div
                className="else-postcard-scene"
                style={{ background: sceneSky(world, atmosphere) }}
              />
            }
          >
            <PostcardWorld
              key={world.id}
              world={world}
              atmosphere={atmosphere}
              copy={copy}
              reducedMotion={reducedMotion}
              capture={(canvas) => {
                resultCanvas.current = canvas;
              }}
            />
          </Suspense>
          <div className="else-postcard-body">
            <div className="else-pressing-band">
              <span className="else-edition-chip">{edition.rarity}</span>
              <span lang={copy.edition === "japan" ? "ja" : undefined}>
                {edition.name}
              </span>
              <button
                onClick={() => setPanel("editions")}
                aria-label="About collectible editions"
              >
                <ArrowUpRight size={13} />
              </button>
            </div>
            {isPreview && (
              <p className="else-proof-notice">
                EXHIBITION PROOF · A finish preview, not a collected copy.
              </p>
            )}
            <div className="else-result-meta">
              <span className="else-coordinate">{world.coordinates}</span>
              <button
                className={favorite ? "is-favorite" : ""}
                onClick={() => toggleFavorite(world.id)}
                aria-label={
                  favorite ? "Unfavorite this place" : "Favorite this place"
                }
                aria-pressed={favorite}
                disabled={isPreview && !collected.includes(world.id)}
              >
                <Star size={15} fill={favorite ? "currentColor" : "none"} />
              </button>
            </div>
            {copy.edition === "japan" && (
              <div className="else-japanese-title" lang="ja">
                {japaneseTitles[world.id]}
              </div>
            )}
            <h2>{world.name}</h2>
            <p>{world.description}</p>
            <p className="else-result-aside">{world.detail}</p>
            <div className="else-copy-certificate">
              <span className="else-certificate-seal" aria-hidden="true">
                {edition.mark}
              </span>
              <div>
                <span>{pressingLabel(copy)}</span>
                <strong>{edition.condition}</strong>
                <small>
                  {isPreview
                    ? "FINISH STUDY / NO CERTIFICATE ISSUED"
                    : copy.serial}
                </small>
              </div>
              <button
                onClick={celebrate}
                aria-label="Celebrate this pressing"
                title="A little more confetti"
              >
                <PartyPopper size={17} />
              </button>
            </div>
            <div className="else-perforation" />
            <div className="else-receipt">
              <span>
                YOUR RECEIPT / SPECIMEN {String(world.number).padStart(3, "0")}{" "}
                OF {TOTAL}
              </span>
              <p>{world.receipt}</p>
              <span>AMOUNT DUE: ONE DEEP BREATH.</span>
            </div>
            <div className="else-result-actions">
              <button
                className="else-save"
                onClick={() => {
                  downloadPostcard(
                    world,
                    resultCanvas.current,
                    atmosphere,
                    copy,
                  );
                  setDownloaded(true);
                }}
              >
                {downloaded ? <Check size={16} /> : <Download size={16} />}{" "}
                {downloaded ? "Saved. Take it with you." : "Keep the postcard"}
              </button>
              <button
                className="else-again"
                onClick={() => {
                  setPanel(null);
                  if (isPreview) setPanel("editions");
                  else
                    requestAnimationFrame(() =>
                      document
                        .querySelector<HTMLButtonElement>(
                          "button.else-time-token",
                        )
                        ?.focus(),
                    );
                }}
              >
                {isPreview ? "Back to the desk" : "One more?"}{" "}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </OddWindow>
      )}
      {panel === "collection" && (
        <OddWindow
          title={`THE CABINET OF CURIOSITIES / ${count} OF ${TOTAL}`}
          onClose={() => setPanel(null)}
          className="else-collection else-archive"
        >
          <Suspense
            fallback={
              <div className="else-archive-loading">
                Opening the unlikely archives…
              </div>
            }
          >
            <WorldGallery
              collected={collected}
              favorites={favorites}
              passport={passport}
              onOpen={(w) => {
                setWorld(w);
                setCopy(passport.copies[w.id] ?? originalCopy(w, passport.id));
                setDownloaded(false);
                setPanel("result");
              }}
              onFavorite={toggleFavorite}
              onImport={(ids, incoming, stars = []) => {
                setCollected((old) => [...new Set([...old, ...ids])]);
                setFavorites((old) => [...new Set([...old, ...stars])]);
                setPassport((old) => mergePassports(old, incoming, ids));
              }}
              onReset={() => {
                setCollected([]);
                setFavorites([]);
                const fresh = createPassport();
                setPassport(fresh);
                setWorld(worlds[0]);
                setCopy(originalCopy(worlds[0], fresh.id));
                setDownloaded(false);
                setCoin(0);
                pullMotion.current = 0;
                changeCabinet("all");
                last.current = "";
                reserved.current = null;
                setVend(null);
                goPhase("idle");
              }}
              onClose={() => setPanel(null)}
            />
          </Suspense>
        </OddWindow>
      )}
      {panel === "editions" && (
        <OddWindow
          title="THE EDITION DESK / UNREASONABLY WELL PRESERVED"
          onClose={() => setPanel(null)}
          className="else-edition-desk"
        >
          <Suspense
            fallback={
              <div className="else-archive-loading">
                Unwrapping the unusually particular…
              </div>
            }
          >
            <EditionDesk
              passport={passport}
              world={world}
              onPreview={inspectEdition}
            />
          </Suspense>
        </OddWindow>
      )}
      {panel === "notes" && (
        <OddWindow
          title="A NOTE FROM THE MANAGEMENT"
          onClose={() => setPanel(null)}
          className="else-notes"
        >
          <span className="else-note-date">UNDATED. NATURALLY.</span>
          <h2>
            Not everything
            <br />
            has to be
            <br />
            <em>something.</em>
          </h2>
          <p>
            Most things on the internet would like a little more of your
            attention. An account. A purchase. A deeply unnecessary
            notification.
          </p>
          <p>
            This is a vending machine for imaginary places. It makes no money,
            gives no advice, and now contains {TOTAL} individually peculiar
            things. The expansion was, frankly, inevitable.
          </p>
          <p>
            Try the night shift. Drift into the haze. Let reality go
            unsupervised. There is no correct way to be elsewhere.
          </p>
          <p>
            Pick a feeling. Keep a postcard. Start a cabinet of curiosities.
            Then go do absolutely anything else.
          </p>
          <div className="else-signature">
            With no urgency whatsoever,
            <br />
            <strong>The Elsewhere Department</strong>
          </div>
          <div className="else-note-tech">
            An interactive browser artwork. Procedural 3D, not AI-generated. No
            payments, tracking or external services. Collection, favorites and
            atmosphere are saved locally. Export your passport to move between
            browsers. Special pressings and numbered runs are local to their
            origin passport, not globally scarce or financial objects. Sound
            starts with interaction and can be muted beside FX. Reduced motion
            is respected.
          </div>
        </OddWindow>
      )}
    </div>
  );
}
