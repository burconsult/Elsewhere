import type { Atmosphere, World } from "./worlds";
export const atmospheres: {
  id: Atmosphere;
  name: string;
  condition: string;
  note: string;
  sky: string;
  sticker: string[];
}[] = [
  {
    id: "day",
    name: "Day",
    condition: "MOSTLY ORDINARY",
    note: "Physics behaving. More or less.",
    sky: "#dedce6",
    sticker: ["NOTHING", "urgent", "INSIDE"],
  },
  {
    id: "dark",
    name: "Dark",
    condition: "AFTER-HOURS SERVICE",
    note: "The world is asleep. We’re not.",
    sky: "#182327",
    sticker: ["STILL", "open", "AFTER DARK"],
  },
  {
    id: "haze",
    name: "Haze",
    condition: "VISIBILITY: VAGUELY",
    note: "For softer edges and slower thoughts.",
    sky: "#e5d8df",
    sticker: ["SOFT", "focus", "PLEASE"],
  },
  {
    id: "wtf",
    name: "WTF",
    condition: "REALITY: UNSUPERVISED",
    note: "Management is no longer in control.",
    sky: "#d8dfad",
    sticker: ["PHYSICS", "optional", "IN HERE"],
  },
];
export function sceneSky(world: World, mode: Atmosphere): string {
  if (mode === "dark")
    return ["#222b40", "#203436", "#352a3a"][world.number % 3];
  if (mode === "haze")
    return ["#e6cbd3", "#d8ccdf", "#d4d6c4"][world.number % 3];
  if (mode === "wtf")
    return ["#ddd7a4", "#c8b4da", "#b9d7ba", "#e2b69c"][world.number % 4];
  return world.sky;
}
export function loadAtmosphere(): Atmosphere {
  try {
    const saved = localStorage.getItem("elsewhere-atmosphere-v1");
    if (atmospheres.some((a) => a.id === saved)) return saved as Atmosphere;
  } catch {
    /* Private browsing can disable storage. */
  }
  return typeof matchMedia === "function" &&
    matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "day";
}
