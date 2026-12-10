import { worldById } from "./worlds.ts";
import type { World } from "./worlds";
export const EDITION_STORAGE = "elsewhere-atelier-v1";
export type EditionId =
  | "studio"
  | "afterglow"
  | "holographic"
  | "auric"
  | "japan"
  | "singular";
export interface Edition {
  id: EditionId;
  name: string;
  rarity: string;
  rank: number;
  weight: number;
  cap: number | null;
  color: string;
  paper: string;
  mark: string;
  description: string;
  condition: string;
}
export const editions: readonly Edition[] = [
  {
    id: "studio",
    name: "The studio pressing",
    rarity: "ORIGINAL",
    rank: 0,
    weight: 52,
    cap: null,
    color: "#657657",
    paper: "#e9e6d4",
    mark: "e",
    description:
      "The original little impossibility. Warm enamel, honest colors, absolutely no resale value.",
    condition: "Freshly impossible",
  },
  {
    id: "afterglow",
    name: "Afterglow pearl",
    rarity: "UNCOMMON",
    rank: 1,
    weight: 26,
    cap: 144,
    color: "#725185",
    paper: "#e5d8ed",
    mark: "◒",
    description:
      "A pearlescent skin that holds onto the last light of a very long afternoon.",
    condition: "Pearlescent & pristine",
  },
  {
    id: "holographic",
    name: "Prismatic misprint",
    rarity: "RARE",
    rank: 2,
    weight: 14,
    cap: 72,
    color: "#36747a",
    paper: "#d2e5df",
    mark: "◇",
    description:
      "Reality went through the printer twice. The colors disagree beautifully as you turn it.",
    condition: "Impossibly pristine",
  },
  {
    id: "auric",
    name: "The gilded absurdity",
    rarity: "LEGENDARY",
    rank: 3,
    weight: 5,
    cap: 24,
    color: "#8c641f",
    paper: "#eee0b5",
    mark: "✦",
    description:
      "Champagne gold, dark enamel and the gravitas of a museum object that really should not exist.",
    condition: "Museum-grade nonsense",
  },
  {
    id: "japan",
    name: "夢の特装版",
    rarity: "LEGENDARY · 日本語",
    rank: 4,
    weight: 2.5,
    cap: 12,
    color: "#365e94",
    paper: "#dde5ee",
    mark: "夢",
    description:
      "A Japanese-language special pressing in porcelain, cobalt and fine gold. An imagined edition, made in your browser—not a claim of Japanese manufacture.",
    condition: "極美品 · Immaculate",
  },
  {
    id: "singular",
    name: "The singularity proof",
    rarity: "ONE OF ONE",
    rank: 5,
    weight: 0.5,
    cap: 1,
    color: "#80529d",
    paper: "#e1d5e9",
    mark: "1/1",
    description:
      "Obsidian, spectral edges, and one deeply unreasonable little certificate. Only one is pressed by each passport. Not one in the world.",
    condition: "Cosmically pristine",
  },
];
export const editionById = new Map(editions.map((e) => [e.id, e]));
export interface Pressing {
  worldId: string;
  edition: EditionId;
  serial: string;
  origin: string;
  number: number;
  index: number;
  issuedAt: string;
  source: "dispensed" | "legacy" | "preview";
}
export interface AtelierPassport {
  version: 1;
  id: string;
  total: number;
  usage: Record<EditionId, number>;
  copies: Record<string, Pressing>;
}
export function editionOf(copy?: Pressing | null): Edition {
  return editionById.get(copy?.edition || "studio")!;
}
const zeroUsage = (): Record<EditionId, number> => ({
  studio: 0,
  afterglow: 0,
  holographic: 0,
  auric: 0,
  japan: 0,
  singular: 0,
});
function newId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 8).toUpperCase()
    : Math.floor(Math.random() * 0xffffffff)
        .toString(16)
        .padStart(8, "0")
        .toUpperCase();
}
export function originalCopy(world: World, origin: string): Pressing {
  return {
    worldId: world.id,
    edition: "studio",
    serial: `EW-${origin}-ORIGINAL-${String(world.number).padStart(3, "0")}`,
    origin,
    number: 0,
    index: 0,
    issuedAt: "",
    source: "legacy",
  };
}
export function previewCopy(world: World, edition: EditionId): Pressing {
  return {
    worldId: world.id,
    edition,
    serial: "EXHIBITION PROOF · NOT COLLECTED",
    origin: "PREVIEW",
    number: 0,
    index: 0,
    issuedAt: "",
    source: "preview",
  };
}
export function createPassport(
  ids: readonly string[] = [],
  id = newId(),
): AtelierPassport {
  const passport: AtelierPassport = {
    version: 1,
    id,
    total: 0,
    usage: zeroUsage(),
    copies: {},
  };
  for (const key of ids) {
    const world = worldById.get(key);
    if (world) passport.copies[key] = originalCopy(world, id);
  }
  return passport;
}
/** Validate imported/local data. Edition caps describe each origin passport, not global scarcity. */
export function parsePassport(value: unknown): AtelierPassport | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Record<string, unknown>;
  if (
    p.version !== 1 ||
    typeof p.id !== "string" ||
    !/^[A-F0-9]{8}$/.test(p.id) ||
    !Number.isSafeInteger(p.total) ||
    (p.total as number) < 0 ||
    (p.total as number) > 10000000 ||
    !p.usage ||
    typeof p.usage !== "object" ||
    !p.copies ||
    typeof p.copies !== "object" ||
    Array.isArray(p.copies)
  )
    return null;
  const usage = zeroUsage();
  for (const edition of editions) {
    const n = (p.usage as Record<string, unknown>)[edition.id];
    if (
      !Number.isSafeInteger(n) ||
      (n as number) < 0 ||
      (n as number) > (edition.cap ?? 10000000)
    )
      return null;
    usage[edition.id] = n as number;
  }
  if (Object.values(usage).reduce((a, b) => a + b, 0) !== p.total) return null;
  const copies: Record<string, Pressing> = {};
  const entries = Object.entries(p.copies);
  if (entries.length > 72) return null;
  const singularOrigins = new Set<string>(),
    numbers = new Set<string>(),
    serials = new Set<string>();
  for (const [id, raw] of entries) {
    if (!worldById.has(id) || !raw || typeof raw !== "object") return null;
    const c = raw as Pressing,
      e = editionById.get(c.edition);
    if (
      !e ||
      c.worldId !== id ||
      typeof c.origin !== "string" ||
      !/^[A-F0-9]{8}$/.test(c.origin) ||
      typeof c.serial !== "string" ||
      c.serial.length > 80 ||
      !Number.isSafeInteger(c.number) ||
      c.number < 0 ||
      !Number.isSafeInteger(c.index) ||
      c.index < 0 ||
      c.index > 10000000 ||
      typeof c.issuedAt !== "string" ||
      c.issuedAt.length > 35 ||
      !["dispensed", "legacy"].includes(c.source)
    )
      return null;
    if (serials.has(c.serial)) return null;
    serials.add(c.serial);
    if (c.source === "legacy") {
      if (
        c.edition !== "studio" ||
        c.index !== 0 ||
        c.number !== 0 ||
        c.serial !==
          `EW-${c.origin}-ORIGINAL-${String(worldById.get(id)!.number).padStart(3, "0")}`
      )
        return null;
    } else {
      if (
        c.index < 1 ||
        c.number < 1 ||
        (e.cap !== null && c.number > e.cap) ||
        c.serial !== `EW-${c.origin}-${String(c.index).padStart(6, "0")}` ||
        !Number.isFinite(Date.parse(c.issuedAt))
      )
        return null;
      const key = `${c.origin}:${c.edition}:${c.number}`;
      if (numbers.has(key)) return null;
      numbers.add(key);
      if (
        c.origin === p.id &&
        (c.index > (p.total as number) || c.number > usage[c.edition])
      )
        return null;
    }
    if (c.edition === "singular") {
      if (singularOrigins.has(c.origin)) return null;
      singularOrigins.add(c.origin);
    }
    copies[id] = {
      worldId: id,
      edition: c.edition,
      serial: c.serial,
      origin: c.origin,
      number: c.number,
      index: c.index,
      issuedAt: c.issuedAt,
      source: c.source,
    };
  }
  return { version: 1, id: p.id, total: p.total as number, usage, copies };
}
export function loadPassport(ids: readonly string[]): AtelierPassport {
  try {
    const parsed = parsePassport(
      JSON.parse(localStorage.getItem(EDITION_STORAGE) || "null"),
    );
    if (parsed) {
      for (const id of ids) {
        const w = worldById.get(id);
        if (w && !parsed.copies[id])
          parsed.copies[id] = originalCopy(w, parsed.id);
      }
      return parsed;
    }
  } catch {}
  return createPassport(ids);
}
export function availableEditions(passport: AtelierPassport) {
  const available = editions.filter(
      (e) => e.cap === null || passport.usage[e.id] < e.cap,
    ),
    weight = available.reduce((n, e) => n + e.weight, 0);
  return available.map((e) => ({ ...e, chance: (e.weight / weight) * 100 }));
}
export function pressCopy(
  passport: AtelierPassport,
  world: World,
  random = Math.random,
  now = new Date().toISOString(),
): { passport: AtelierPassport; copy: Pressing; upgraded: boolean } {
  const available = availableEditions(passport);
  let roll =
      Math.max(0, Math.min(0.999999999, random())) *
      available.reduce((n, e) => n + e.weight, 0),
    edition = available[0];
  for (const e of available) {
    roll -= e.weight;
    if (roll < 0) {
      edition = e;
      break;
    }
  }
  const index = passport.total + 1,
    number = passport.usage[edition.id] + 1,
    copy: Pressing = {
      worldId: world.id,
      edition: edition.id,
      serial: `EW-${passport.id}-${String(index).padStart(6, "0")}`,
      origin: passport.id,
      number,
      index,
      issuedAt: now,
      source: "dispensed",
    };
  const previous = passport.copies[world.id],
    upgraded = !previous || edition.rank > editionOf(previous).rank;
  return {
    passport: {
      ...passport,
      total: index,
      usage: { ...passport.usage, [edition.id]: number },
      copies: { ...passport.copies, ...(upgraded ? { [world.id]: copy } : {}) },
    },
    copy,
    upgraded,
  };
}
export function mergePassports(
  current: AtelierPassport,
  incoming: AtelierPassport | undefined,
  ids: readonly string[],
): AtelierPassport {
  if (
    incoming &&
    current.total === 0 &&
    Object.keys(current.copies).length === 0
  )
    return mergePassports(incoming, undefined, ids);
  const copies = { ...current.copies },
    usage = { ...current.usage };
  let total = current.total;
  if (incoming) {
    for (const [id, copy] of Object.entries(incoming.copies)) {
      const conflict = Object.entries(copies).some(
        ([other, c]) =>
          other !== id &&
          (c.serial === copy.serial ||
            (c.source === "dispensed" &&
              copy.source === "dispensed" &&
              c.origin === copy.origin &&
              c.edition === copy.edition &&
              c.number === copy.number) ||
            (c.edition === "singular" &&
              copy.edition === "singular" &&
              c.origin === copy.origin)),
      );
      if (
        !conflict &&
        (!copies[id] || editionOf(copy).rank > editionOf(copies[id]).rank)
      )
        copies[id] = copy;
    }
    if (incoming.id === current.id) {
      for (const e of editions)
        usage[e.id] = Math.max(usage[e.id], incoming.usage[e.id]);
      total = Object.values(usage).reduce((a, b) => a + b, 0);
    }
  }
  for (const id of ids) {
    const world = worldById.get(id);
    if (world && !copies[id]) copies[id] = originalCopy(world, current.id);
  }
  return { ...current, total, usage, copies };
}
export function pressingLabel(copy: Pressing) {
  const e = editionOf(copy);
  if (copy.source === "preview") return "EXHIBITION PROOF · NOT COLLECTED";
  if (copy.source === "legacy") return "ORIGINAL PRESSING · PRESERVED";
  return e.cap
    ? `${String(copy.number).padStart(2, "0")} / ${e.cap} · IN ORIGIN PASSPORT`
    : "OPEN STUDIO EDITION";
}
