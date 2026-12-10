import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Download,
  LockKeyhole,
  RotateCcw,
  Search,
  Star,
  Upload,
  X,
} from "lucide-react";
import { departments, TOTAL, worlds, worldById } from "./worlds";
import type { World } from "./worlds";
import { getThumbnail, releaseThumbnailRenderer } from "./thumbnails";
import DepartureReceipt from "./DepartureReceipt";
import { editionOf, editions, parsePassport } from "./editions";
import type { AtelierPassport, EditionId } from "./editions";

type Props = {
  collected: string[];
  favorites: string[];
  passport: AtelierPassport;
  onOpen: (world: World) => void;
  onFavorite: (id: string) => void;
  onImport: (
    ids: string[],
    passport?: AtelierPassport,
    stars?: string[],
  ) => void;
  onReset: () => void;
  onClose: () => void;
};
export default function WorldGallery({
  collected,
  favorites,
  passport,
  onOpen,
  onFavorite,
  onImport,
  onReset,
  onClose,
}: Props) {
  const [query, setQuery] = useState(""),
    [cabinet, setCabinet] = useState("all"),
    [finish, setFinish] = useState("all"),
    [view, setView] = useState<"all" | "found" | "favorites">(() =>
      collected.length ? "found" : "all",
    ),
    [limit, setLimit] = useState(24),
    [images, setImages] = useState<Record<string, string>>({}),
    [resetArmed, setResetArmed] = useState(false),
    [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null),
    maintenance = useRef<HTMLDetailsElement>(null),
    maintenanceTitle = useRef<HTMLElement>(null),
    arm = useRef<HTMLButtonElement>(null),
    safe = useRef<HTMLButtonElement>(null),
    importEpoch = useRef(0);
  const hasProgress =
    collected.length > 0 || favorites.length > 0 || passport.total > 0;
  useEffect(() => {
    if (resetArmed) safe.current?.focus();
  }, [resetArmed]);
  useEffect(
    () => () => {
      importEpoch.current++;
    },
    [],
  );
  const filtered = useMemo(
    () =>
      worlds.filter(
        (w) =>
          (cabinet === "all" || w.department === cabinet) &&
          (finish === "all" ||
            (collected.includes(w.id) &&
              (passport.copies[w.id]?.edition || "studio") === finish)) &&
          (view !== "found" || collected.includes(w.id)) &&
          (view !== "favorites" || favorites.includes(w.id)) &&
          `${w.name} ${w.short} ${w.number} ${departments.find((d) => d.id === w.department)?.name}`
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
      ),
    [query, cabinet, view, collected, favorites, finish, passport.copies],
  );
  const visible = filtered.slice(0, limit);
  const key = visible
    .map((w) => `${w.id}:${passport.copies[w.id]?.edition || "studio"}`)
    .join(",");
  useEffect(() => {
    let cancelled = false;
    async function generate() {
      for (const entry of key.split(",")) {
        if (cancelled || !entry) break;
        const [id, edition] = entry.split(":");
        const image = await getThumbnail(
          worldById.get(id)!,
          edition as EditionId,
        );
        if (cancelled) break;
        if (image) setImages((prev) => ({ ...prev, [entry]: image }));
        await new Promise((resolve) => setTimeout(resolve, 12));
      }
    }
    void generate();
    return () => {
      cancelled = true;
    };
  }, [key]);
  useEffect(() => () => releaseThumbnailRenderer(), []);
  function exportPassport() {
    const blob = new Blob(
        [
          JSON.stringify(
            {
              version: 1,
              collection: collected,
              favorites: favorites.filter((id) => collected.includes(id)),
              atelier: passport,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "elsewhere-passport.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Passport packed. Take your elsewheres with you.");
  }
  async function importPassport(input: HTMLInputElement) {
    const f = input.files?.[0];
    if (!f) return;
    const epoch = ++importEpoch.current;
    input.value = "";
    try {
      if (f.size > 150000) throw new Error();
      const text = await f.text();
      if (epoch !== importEpoch.current) return;
      const data = JSON.parse(text);
      if (
        data.version !== 1 ||
        !Array.isArray(data.collection) ||
        !data.collection.every(
          (id: unknown) => typeof id === "string" && worldById.has(id),
        )
      )
        throw new Error();
      const incoming =
        data.atelier === undefined ? undefined : parsePassport(data.atelier);
      if (
        data.atelier !== undefined &&
        (!incoming ||
          Object.keys(incoming.copies).some(
            (id) => !data.collection.includes(id),
          ))
      )
        throw new Error();
      const ids = [...new Set<string>(data.collection)];
      const stars: string[] =
        data.favorites === undefined ? [] : data.favorites;
      if (
        !Array.isArray(stars) ||
        !stars.every((id) => typeof id === "string" && ids.includes(id))
      )
        throw new Error();
      onImport(ids, incoming || undefined, [...new Set(stars)]);
      setNotice("Passport accepted. Welcome back, wanderer.");
    } catch {
      setNotice("That isn’t an Elsewhere passport. Nothing was changed.");
    }
  }
  function clearCatalogue() {
    importEpoch.current++;
    onReset();
    setResetArmed(false);
    setQuery("");
    setCabinet("all");
    setFinish("all");
    setView("all");
    setLimit(24);
    setNotice("Catalogue reset. A fresh passport is ready.");
    if (maintenance.current) maintenance.current.open = false;
    maintenanceTitle.current?.focus();
  }
  const completed = departments.filter((d) =>
    worlds
      .filter((w) => w.department === d.id)
      .every((w) => collected.includes(w.id)),
  ).length;
  return (
    <>
      <div className="else-archive-intro">
        <div>
          <span className="else-eyebrow">
            THE POCKET-SIZED IMPOSSIBLE / VOL. I—XII
          </span>
          <h2>
            A cabinet of
            <br />
            <em>almost everything.</em>
          </h2>
          <p>
            {collected.length === 0
              ? "Your pockets are empty. The universe emphatically isn’t."
              : collected.length === TOTAL
                ? "You found every last nowhere. The management is quietly astonished."
                : "No boarding passes. No return dates. Just yours."}
          </p>
        </div>
        <div className="else-archive-seal">
          <strong>{String(collected.length).padStart(2, "0")}</strong>
          <span>OF {TOTAL} FOUND</span>
          <div className="else-progress-track">
            <i style={{ width: `${(collected.length / TOTAL) * 100}%` }} />
          </div>
          <span>{completed}/12 CABINETS COMPLETE</span>
        </div>
      </div>
      {collected.length === TOTAL && completed === departments.length && (
        <DepartureReceipt />
      )}
      <div className="else-archive-toolbar">
        <label className="else-search">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search the collection"
            placeholder="Find a little something…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(24);
            }}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")}>
              <X size={14} />
            </button>
          )}
        </label>
        <select
          aria-label="Filter collection by cabinet"
          value={cabinet}
          onChange={(e) => {
            setCabinet(e.target.value);
            setLimit(24);
          }}
        >
          <option value="all">All twelve cabinets</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {String(d.number).padStart(2, "0")} · {d.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter collection by finish"
          className="else-finish-filter"
          value={finish}
          onChange={(e) => {
            setFinish(e.target.value);
            setLimit(24);
          }}
        >
          <option value="all">Every finish</option>
          {editions.map((e) => (
            <option key={e.id} value={e.id}>
              {e.rarity} · {e.name}
            </option>
          ))}
        </select>
      </div>
      <div
        className="else-archive-tabs"
        role="group"
        aria-label="Collection view"
      >
        {(
          [
            { id: "all", label: `All ${TOTAL}` },
            { id: "found", label: `Found ${collected.length}` },
            { id: "favorites", label: `Favorites ${favorites.length}` },
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            aria-pressed={view === v.id}
            className={view === v.id ? "active" : ""}
            onClick={() => {
              setView(v.id);
              setLimit(24);
            }}
          >
            {v.id === "favorites" && <Star size={12} />} {v.label}
          </button>
        ))}
        <span>{filtered.length} SPECIMENS</span>
      </div>
      <div className="else-specimen-grid">
        {visible.map((w) => {
          const unlocked = collected.includes(w.id),
            favorite = favorites.includes(w.id);
          const edition = editionOf(passport.copies[w.id]),
            imageKey = `${w.id}:${edition.id}`;
          return (
            <article
              className={`else-specimen ${unlocked ? "found" : "unfound"} edition-${edition.id}`}
              key={w.id}
            >
              <button
                className="else-specimen-open"
                disabled={!unlocked}
                onClick={() => onOpen(w)}
                aria-label={
                  unlocked ? `Open ${w.name}` : `Uncollected: ${w.name}`
                }
              >
                <div
                  className="else-specimen-image"
                  style={{ background: w.sky }}
                >
                  {images[imageKey] ? (
                    <img
                      src={images[imageKey]}
                      alt=""
                      width="256"
                      height="200"
                      loading="lazy"
                    />
                  ) : (
                    <span className="else-specimen-placeholder">e</span>
                  )}
                  <span className="else-specimen-id">
                    {String(w.number).padStart(3, "0")}
                  </span>
                  <span className="else-found-mark">
                    {unlocked ? <Check size={11} /> : <LockKeyhole size={10} />}
                  </span>
                </div>
                <div className="else-specimen-text">
                  <span>
                    {departments.find((d) => d.id === w.department)?.name}
                  </span>
                  <h3>{w.name}</h3>
                  {unlocked && (
                    <span className="else-card-edition">
                      <i />
                      {edition.rarity}
                    </span>
                  )}
                  <small>
                    {unlocked ? "YOURS TO GET LOST IN" : "STILL IN THE MACHINE"}
                    {unlocked && <ArrowUpRight size={13} />}
                  </small>
                </div>
              </button>
              {unlocked && (
                <button
                  className={`else-card-star ${favorite ? "is-favorite" : ""}`}
                  onClick={() => onFavorite(w.id)}
                  aria-label={`${favorite ? "Unfavorite" : "Favorite"} ${w.name}`}
                  aria-pressed={favorite}
                >
                  <Star size={13} fill={favorite ? "currentColor" : "none"} />
                </button>
              )}
            </article>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <div className="else-archive-empty">
          <span>Nothing here. Yet.</span>
          <p>
            {view === "favorites"
              ? "Star a collected place to keep it close."
              : view === "found"
                ? "Turn a little time into somewhere new."
                : "Even the impossible has its limits. Try another search."}
          </p>
          <button
            onClick={() => {
              setQuery("");
              setCabinet("all");
              setFinish("all");
              setView("all");
            }}
          >
            Show all the possibilities <ArrowRight size={15} />
          </button>
        </div>
      )}
      {filtered.length > limit && (
        <button
          className="else-load-more"
          onClick={() => setLimit((n) => n + 24)}
        >
          Unpack {Math.min(24, filtered.length - limit)} more curiosities{" "}
          <ArrowRight size={15} />
        </button>
      )}
      <div className="else-archive-tools">
        <div>
          <button onClick={exportPassport}>
            <Download size={13} />
            Export passport
          </button>
          <button onClick={() => file.current?.click()}>
            <Upload size={13} />
            Import passport
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void importPassport(e.target)}
            hidden
          />
        </div>
        <button className="else-back-machine" onClick={onClose}>
          Back to the machine <ArrowRight size={14} />
        </button>
      </div>
      <p className="else-archive-notice" role="status">
        {notice ||
          "Collection, favorites and edition certificates stay in this browser. No account, no tracking."}
      </p>
      <details
        className="else-maintenance"
        ref={maintenance}
        onToggle={(e) => {
          if (!e.currentTarget.open) setResetArmed(false);
        }}
      >
        <summary ref={maintenanceTitle}>
          <ChevronRight size={12} aria-hidden="true" /> Catalogue maintenance
        </summary>
        <div className="else-maintenance-sheet">
          {!hasProgress ? (
            <p>The catalogue is already empty. A perfectly good beginning.</p>
          ) : resetArmed ? (
            <>
              <p id="else-reset-warning">
                <strong>Start over on this browser?</strong> This clears your
                finds, favorites, edition certificates and numbered runs. It
                issues a fresh passport and keeps your atmosphere, sound and FX
                settings. Export a passport first if you want to keep a copy.
              </p>
              <div className="else-maintenance-actions">
                <button
                  ref={safe}
                  type="button"
                  onClick={() => {
                    setResetArmed(false);
                    requestAnimationFrame(() => arm.current?.focus());
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="else-confirm-reset"
                  aria-describedby="else-reset-warning"
                  onClick={clearCatalogue}
                >
                  Yes, start over
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                For a clean slate. This does not remove downloads or affect
                another browser.
              </p>
              <button
                type="button"
                ref={arm}
                onClick={() => setResetArmed(true)}
              >
                <RotateCcw size={12} aria-hidden="true" /> Reset catalogue
              </button>
            </>
          )}
        </div>
      </details>
    </>
  );
}
