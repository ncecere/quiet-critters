import cast from "./cast.json" with { type: "json" };
export const worlds = [
  ["swamp", "Florida Swamp", "Fireflies", "lotus"],
  ["snow", "Christmas Village", "Snowflakes", "snowflake"],
  ["reef", "Coral Reef", "Bubbles", "shell"],
  ["space", "Outer Space", "Starlight", "star"],
].map(([id, title, weather, token], i) => {
  const ids = Array.from({ length: 18 }, (_, j) => 19 * i + j);
  return { id, title, weather, token, ids, secret: i * 19 + 18 };
});
export const name = (id) => cast[id];
export const findWorld = (id) => worlds.find((w) => w.id === id) ?? worlds[0];
export function loadSettings(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {}
  const old = Array.isArray(data?.found) || typeof data?.theme === "number";
  const theme = old
    ? worlds[data?.theme === 1 ? 1 : 0]
    : findWorld(data?.theme);
  const result = {
    version: 3,
    theme: theme.id,
    found: {},
    motion: data?.motion !== false,
    atmosphere: data?.atmosphere !== false,
  };
  for (const [key, values] of Object.entries({
    interval: [8, 5, 15, 30, 60, 120, 300],
    retreat: [10, 15, 20, 30],
    grace: [3, 2, 5, 8],
    length: [18, 6, 12],
  })) {
    result[key] = values.includes(data?.[key]) ? data[key] : values[0];
  }
  if (data?.version !== 3 && result.interval === 30) result.interval = 8;
  result.goal = Number.isInteger(data?.goal)
    ? Math.min(95, Math.max(5, data.goal))
    : 60;
  worlds.forEach(({ id, ids, secret }, index) => {
    const known = data?.found?.[id];
    const count = data?.found?.[index];
    result.found[id] = old
      ? index < 2 && Number.isInteger(count)
        ? ids.slice(0, Math.min(6, Math.max(0, count)))
        : []
      : [...ids, secret].filter(
          (x) => Array.isArray(known) && known.includes(x),
        );
  });
  return result;
}
export function lineup(world, found) {
  const shuffled = world.ids.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.sort(
    (a, b) => Number(found.includes(a)) - Number(found.includes(b)),
  );
}

// The first encounter is always quick. Vary later gaps around the teacher's pace.
export function arrivalDelay(first, pace, random = Math.random()) {
  if (first) return 2 + random * 2;
  const spread = Math.min(pace * 0.375, pace - 3.5);
  return pace + (random * 2 - 1) * spread;
}
