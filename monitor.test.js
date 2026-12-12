import test from "node:test";
import assert from "node:assert/strict";
import { Monitor } from "./monitor.js";
import { loadSettings, worlds, lineup } from "./worlds.js";
test("sneeze is credited after calm, even across the reward boundary", () => {
  const m = new Monitor();
  m.update(4.5, false, 5, 3);
  m.update(1, true, 5, 3);
  assert.ok(!m.update(0.25, false, 5, 3));
  assert.ok(m.update(0.25, false, 5, 3));
  assert.equal(m.elapsed, 0);
});
test("talking with small gaps never erases or earns progress", () => {
  const m = new Monitor();
  m.update(3, false, 5, 3);
  for (let i = 0; i < 40; i++) {
    m.update(1.2, true, 5, 3);
    m.update(0.08, false, 5, 3);
  }
  assert.ok(m.blocked);
  assert.equal(m.elapsed, 3);
  m.update(0.42, false, 5, 3);
  assert.equal(m.elapsed, 3.5);
});
test("long protection cannot earn a whole interval from noise", () => {
  for (const grace of [2, 3, 5, 8]) {
    const m = new Monitor();
    m.update(5, true, 5, grace);
    m.update(1, false, 5, grace);
    assert.equal(m.elapsed, 1);
  }
});
test("legacy saves migrate and unknown ids are dropped", () => {
  const opts = loadSettings('{"theme":1,"found":[6,3]}');
  assert.equal(opts.theme, "snow");
  assert.deepEqual(opts.found.snow, [19, 20, 21]);
  assert.deepEqual(opts.found.swamp, [0, 1, 2, 3, 4, 5]);
  opts.found.space = [75, 75, 9999];
  assert.deepEqual(loadSettings(JSON.stringify(opts)).found.space, [75]);
  for (const raw of ["{", "null", '{"version":2,"theme":"bad"}'])
    assert.equal(loadSettings(raw).theme, "swamp");
});
test("no repeated friends within a round, unseen friends first", () => {
  for (const w of worlds) {
    const found = w.ids.slice(0, 12);
    const ids = lineup(w, found);
    assert.equal(new Set(ids).size, 18);
    assert.ok(ids.slice(0, 6).every((x) => !found.includes(x)));
  }
});
test("frequent talking with distinct pauses gets limited credit", () => {
  for (const grace of [2, 3, 8]) {
    const m = new Monitor();
    let earned = 0;
    for (let i = 0; i < 80; i++) {
      m.update(grace - 0.3, true, 30, grace);
      if (m.update(0.65, false, 30, grace)) earned++;
    }
    assert.ok(earned * 30 + m.elapsed <= 80 * 0.65 * 1.25 + grace);
  }
});
test("unversioned theme records retain earned ids", () => {
  const saved = loadSettings('{"theme":"reef","found":{"reef":[38,39]}}');
  assert.equal(saved.theme, "reef");
  assert.deepEqual(saved.found.reef, [38, 39]);
});
import { arrivalDelay } from "./worlds.js";
test("first arrival and variable default pace keep old collections", () => {
  const old = loadSettings('{"version":2,"interval":30,"found":{"swamp":[2]}}');
  assert.equal(old.interval, 8);
  assert.deepEqual(old.found.swamp, [2]);
  assert.equal(arrivalDelay(true, 8, 0), 2);
  assert.equal(arrivalDelay(true, 8, 1), 4);
  assert.equal(arrivalDelay(false, 8, 0), 5);
  assert.equal(arrivalDelay(false, 8, 1), 11);
  assert.equal(loadSettings('{"version":3,"interval":30}').interval, 30);
});
test("retreat counts loud samples across speech gaps, not isolated sneezes", () => {
  const m = new Monitor();
  m.update(0.8, true, 8, 3);
  m.update(2, false, 8, 3);
  assert.equal(m.sustained, 0);
  m.update(9.5, true, 8, 3);
  m.update(0.65, false, 8, 3);
  assert.ok(m.blocked);
  assert.ok(!m.shouldRetreat(10));
  m.update(0.5, true, 8, 3);
  assert.ok(m.shouldRetreat(10));
  m.update(1.6, false, 8, 3);
  assert.ok(!m.blocked && !m.shouldRetreat(10));
});
test("pausing clears noise history but preserves quiet time", () => {
  const m = new Monitor();
  m.update(2, false, 8, 3);
  m.update(9.95, true, 8, 3);
  m.pause();
  m.update(0.1, true, 8, 3);
  assert.ok(!m.shouldRetreat(10));
  assert.equal(m.elapsed, 2);
});
test("credit cannot reveal two friends on adjacent ticks", () => {
  const m = new Monitor();
  m.update(10.9, false, 11, 8);
  m.update(7.9, true, 11, 8);
  assert.ok(m.update(0.5, false, 11, 8));
  assert.ok(!m.update(0.08, false, 5, 8));
});
