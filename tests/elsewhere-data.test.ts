import test from "node:test";
import assert from "node:assert/strict";
import {
  chooseShuffledWorld,
  chooseWorld,
  departments,
  getPool,
  shuffleCabinet,
  TOTAL,
  worlds,
} from "../src/elsewhere/worlds.ts";
test("72 original collectibles have unique identities, stories, and complete metadata", () => {
  assert.equal(TOTAL, 72);
  for (const field of [
    "id",
    "name",
    "short",
    "description",
    "receipt",
  ] as const)
    assert.equal(new Set(worlds.map((w) => w[field])).size, 72, field);
  for (const w of worlds) {
    assert.ok(w.description.length > 60, w.id);
    assert.ok(w.detail.length > 12, w.id);
    assert.ok(w.receipt.length > 10, w.id);
    assert.ok(/^#[0-9a-f]{6}$/i.test(w.sky));
    assert.ok(departments.some((d) => d.id === w.department));
    assert.equal(w.number, worlds.indexOf(w) + 1);
  }
});
test("twelve cabinets each contain six different collectible sculptures", () => {
  assert.equal(departments.length, 12);
  for (const d of departments)
    assert.equal(getPool("anything", d.id).length, 6, d.id);
});
test("every collectible is reachable and no specimen repeats until its pool is exhausted", () => {
  for (const cabinet of ["all", ...departments.map((d) => d.id)])
    for (const mood of ["anything", "quiet", "strange"] as const) {
      const pool = getPool(mood, cabinet),
        collected: string[] = [];
      for (let i = 0; i < pool.length; i++) {
        const w = chooseWorld(pool, collected, "", () => 0.37)!;
        assert.ok(w);
        assert.ok(!collected.includes(w.id));
        collected.push(w.id);
      }
      assert.equal(collected.length, pool.length);
      if (pool.length > 1) {
        const previous = collected.at(-1)!;
        assert.notEqual(
          chooseWorld(pool, collected, previous, () => 0.99999)?.id,
          previous,
        );
      }
    }
});
test("empty pools and one-item pools are handled safely", () => {
  assert.equal(chooseWorld([], []), undefined);
  assert.equal(chooseWorld([worlds[0]], ["island"], "island")?.id, "island");
  assert.equal(getPool("quiet", "glitch").length, 0);
});
test("the original six IDs remain valid for existing collections", () => {
  assert.deepEqual(
    worlds.slice(0, 6).map((w) => w.id),
    ["island", "saturn", "cabin", "moon", "garden", "lake"],
  );
});

test("a shuffle explores different cabinets without losing unseen specimens or the mood", () => {
  for (const mood of ["anything", "quiet", "strange"] as const) {
    const pool = getPool(mood, "all"),
      collected: string[] = [];
    let last = "",
      shelf: string | null = null;
    for (let i = 0; i <= pool.length; i++) {
      const previous = worlds.find((w) => w.id === last)?.department;
      const pick = chooseShuffledWorld(pool, collected, shelf, last, () => 0)!;
      if (shelf) assert.equal(pick.department, shelf);
      if (
        pool.some((w) => !collected.includes(w.id) && w.department !== previous)
      )
        assert.notEqual(pick.department, previous);
      if (i < pool.length) assert.ok(!collected.includes(pick.id));
      assert.notEqual(pick.id, last);
      last = pick.id;
      collected.push(pick.id);
      shelf = shuffleCabinet(pool, collected, pick.department, () => 0) ?? null;
    }
  }
});

test("the last unseen piece takes priority over an already completed displayed cabinet", () => {
  const lastUnseen = worlds[1];
  const found = worlds.filter((w) => w !== lastUnseen).map((w) => w.id);
  assert.equal(shuffleCabinet(worlds, found, "familiar"), "familiar");
  assert.equal(
    chooseShuffledWorld(worlds, found, "cosmic", "island")?.id,
    lastUnseen.id,
  );
  assert.equal(shuffleCabinet([], []), undefined);
  assert.equal(chooseShuffledWorld([], [], null), undefined);
});
