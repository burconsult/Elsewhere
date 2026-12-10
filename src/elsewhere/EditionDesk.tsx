import { useEffect, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { availableEditions, editions } from "./editions";
import type { AtelierPassport, EditionId } from "./editions";
import { worlds, worldById } from "./worlds";
import type { World } from "./worlds";
import { getThumbnail, releaseThumbnailRenderer } from "./thumbnails";
export default function EditionDesk({
  passport,
  world,
  onPreview,
}: {
  passport: AtelierPassport;
  world: World;
  onPreview: (world: World, id: EditionId) => void;
}) {
  const [specimen, setSpecimen] = useState(world.id),
    [images, setImages] = useState<Record<string, string>>({});
  const chosen = worldById.get(specimen)!,
    chances = availableEditions(passport);
  useEffect(() => {
    let cancelled = false;
    async function draw() {
      for (const edition of editions) {
        const image = await getThumbnail(chosen, edition.id);
        if (cancelled) break;
        if (image)
          setImages((prev) => ({
            ...prev,
            [`${specimen}:${edition.id}`]: image,
          }));
        await new Promise((r) => setTimeout(r, 20));
      }
    }
    void draw();
    return () => {
      cancelled = true;
    };
  }, [chosen, specimen]);
  useEffect(() => () => releaseThumbnailRenderer(), []);
  return (
    <>
      <div className="else-desk-intro">
        <span className="else-eyebrow">
          THE DEPARTMENT OF HIGHLY PARTICULAR THINGS
        </span>
        <h2>
          Some elsewheres
          <br />
          are a little more
          <br />
          <em>elsewhere.</em>
        </h2>
        <p>
          Six finishes. One very serious lack of seriousness. Every pressing
          gets a serial; some get rather carried away.
        </p>
        <div className="else-desk-passport">
          <span>PASSPORT {passport.id}</span>
          <span>{passport.total} PRESSINGS MADE HERE</span>
        </div>
      </div>
      <div className="else-exhibition-picker">
        <label htmlFor="exhibition-specimen">ON THE EXHIBITION TABLE</label>
        <select
          id="exhibition-specimen"
          value={specimen}
          onChange={(e) => setSpecimen(e.target.value)}
        >
          {worlds.map((w) => (
            <option value={w.id} key={w.id}>
              {String(w.number).padStart(3, "0")} · {w.name}
            </option>
          ))}
        </select>
        <p>
          Inspect any finish, freely. Exhibition proofs do not count as
          collected copies.
        </p>
      </div>
      <div className="else-edition-grid">
        {editions.map((e) => {
          const available = chances.find((c) => c.id === e.id),
            remaining = e.cap === null ? null : e.cap - passport.usage[e.id],
            image = images[`${specimen}:${e.id}`];
          return (
            <article key={e.id} className={`else-edition-card edition-${e.id}`}>
              <div
                className="else-finish-picture"
                style={{ background: e.paper }}
              >
                {image ? (
                  <img
                    src={image}
                    width="256"
                    height="200"
                    alt={`${chosen.name} in ${e.name} finish`}
                  />
                ) : (
                  <span aria-hidden="true">{e.mark}</span>
                )}
                <span className="else-edition-chip">{e.rarity}</span>
              </div>
              <div className="else-finish-description">
                <h3 lang={e.id === "japan" ? "ja" : undefined}>{e.name}</h3>
                <p>{e.description}</p>
                <div className="else-finish-facts">
                  <span>
                    {remaining === null
                      ? "OPEN EDITION"
                      : `${remaining} / ${e.cap} LEFT IN THIS LOCAL RUN`}
                  </span>
                  <span>
                    {available
                      ? `${Number(available.chance.toFixed(2))}% CURRENT CHANCE`
                      : "LOCAL RUN COMPLETE"}
                  </span>
                </div>
                <button onClick={() => onPreview(chosen, e.id)}>
                  Inspect this finish <ArrowUpRight size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="else-edition-fineprint">
        <Check size={16} />
        <div>
          <strong>Beautifully fictional. Yours to enjoy.</strong>
          <p>
            Numbered runs and the one-of-one limit belong to the passport that
            pressed them—not the entire world. There is no marketplace, price,
            trading or real-world scarcity. Resetting starts a fresh local
            passport. Your best finish for each place is kept automatically; a
            lower-tier repeat never replaces it.
          </p>
          <p>
            Original collections remain original pressings. Export your passport
            to keep your special copies and their provenance.
          </p>
        </div>
      </div>
    </>
  );
}
