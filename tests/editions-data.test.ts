import test from "node:test";
import assert from "node:assert/strict";
import {
  availableEditions,
  createPassport,
  editions,
  mergePassports,
  parsePassport,
  pressCopy,
  previewCopy,
} from "../src/elsewhere/editions.ts";
import { worlds } from "../src/elsewhere/worlds.ts";
import { japaneseTitles } from "../src/elsewhere/japanese.ts";
const fresh = () => createPassport([], "ABCDEF12");
test("six finish weights sum to 100 and all 72 have Japanese titles", () => {
  assert.equal(editions.length, 6);
  assert.equal(
    editions.reduce((a, e) => a + e.weight, 0),
    100,
  );
  assert.equal(Object.keys(japaneseTitles).length, 72);
  for (const w of worlds) assert.ok(japaneseTitles[w.id]?.length > 3, w.id);
});
test("known probability intervals produce each distinct finish", () => {
  for (const [r, edition] of [
    [0, "studio"],
    [0.6, "afterglow"],
    [0.85, "holographic"],
    [0.94, "auric"],
    [0.98, "japan"],
    [0.999, "singular"],
  ] as const) {
    const draw = pressCopy(fresh(), worlds[0], () => r);
    assert.equal(draw.copy.edition, edition);
    assert.equal(draw.copy.number, 1);
    assert.equal(draw.copy.serial, "EW-ABCDEF12-000001");
    assert.ok(parsePassport(draw.passport));
  }
});
test("one singular proof is issued per origin passport, even after many draws", () => {
  let p = fresh();
  let count = 0;
  for (let i = 0; i < 500; i++) {
    const result = pressCopy(p, worlds[i % 72], () => 0.9999);
    p = result.passport;
    if (result.copy.edition === "singular") count++;
  }
  assert.equal(count, 1);
  assert.equal(p.usage.singular, 1);
  assert.ok(!availableEditions(p).some((e) => e.id === "singular"));
  assert.ok(parsePassport(p));
});
test("all limited local runs honor their caps and studio remains available", () => {
  let p = fresh();
  for (let i = 0; i < 600; i++)
    p = pressCopy(p, worlds[i % 72], () => 0.999999).passport;
  for (const e of editions)
    if (e.cap !== null) assert.equal(p.usage[e.id], e.cap, e.id);
  assert.equal(availableEditions(p).length, 1);
  assert.equal(availableEditions(p)[0].chance, 100);
  assert.equal(p.total, 600);
});
test("a lower-tier duplicate cannot overwrite a pristine higher edition", () => {
  const rare = pressCopy(fresh(), worlds[0], () => 0.98);
  const ordinary = pressCopy(rare.passport, worlds[0], () => 0);
  assert.equal(ordinary.copy.edition, "studio");
  assert.equal(ordinary.upgraded, false);
  assert.deepEqual(ordinary.passport.copies.island, rare.copy);
  assert.equal(ordinary.passport.total, 2);
});
test("legacy collections migrate without inventing rare pressings", () => {
  const p = createPassport(
    worlds.slice(0, 6).map((w) => w.id),
    "ABCDEF12",
  );
  assert.equal(Object.keys(p.copies).length, 6);
  assert.equal(p.total, 0);
  assert.ok(
    Object.values(p.copies).every(
      (c) => c.edition === "studio" && c.source === "legacy",
    ),
  );
  assert.ok(parsePassport(p));
});
test("passports round-trip with immutable copy numbers and provenance", () => {
  let p = fresh();
  p = pressCopy(p, worlds[0], () => 0.999).passport;
  p = pressCopy(p, worlds[1], () => 0.98).passport;
  const parsed = parsePassport(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(parsed, p);
  const imported = mergePassports(createPassport([], "1234ABCD"), parsed!, [
    "island",
    "saturn",
  ]);
  assert.equal(imported.id, p.id);
  assert.deepEqual(imported.copies, p.copies);
});
test("finish previews cannot be imported as owned copies", () => {
  const p = fresh();
  p.copies.island = previewCopy(worlds[0], "singular");
  assert.equal(parsePassport(p), null);
});
test("invalid caps, IDs, serials and duplicate singular proofs are rejected", () => {
  const draw = pressCopy(fresh(), worlds[0], () => 0.999).passport;
  for (const change of [
    (p: typeof draw) => {
      p.usage.singular = 2;
      p.total = 2;
    },
    (p: typeof draw) => {
      p.copies.island.serial = "fake";
    },
    (p: typeof draw) => {
      p.copies.island.number = 2;
    },
    (p: typeof draw) => {
      p.copies.island.worldId = "not-real";
    },
    (p: typeof draw) => {
      p.copies.moon = { ...p.copies.island, worldId: "moon" };
    },
  ]) {
    const p = structuredClone(draw);
    change(p);
    assert.equal(parsePassport(p), null);
  }
});
test("merging forked passports cannot duplicate serials or one-of-one origins", () => {
  const original = fresh(),
    left = pressCopy(original, worlds[0], () => 0.999).passport,
    right = pressCopy(original, worlds[1], () => 0.999).passport;
  const merged = mergePassports(left, right, ["island", "saturn"]);
  assert.equal(
    Object.values(merged.copies).filter((c) => c.edition === "singular").length,
    1,
  );
  assert.ok(parsePassport(merged));
  assert.equal(merged.copies.saturn.source, "legacy");
});
test("importing a different origin preserves its certificate instead of renumbering it", () => {
  const current = pressCopy(fresh(), worlds[0], () => 0.98).passport,
    incoming = pressCopy(
      createPassport([], "1234ABCD"),
      worlds[1],
      () => 0.999,
    ).passport;
  const merged = mergePassports(current, incoming, ["island", "saturn"]);
  assert.deepEqual(merged.copies.saturn, incoming.copies.saturn);
  assert.equal(merged.id, current.id);
  assert.ok(parsePassport(merged));
});
