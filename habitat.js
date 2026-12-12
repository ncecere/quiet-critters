// Each route is anchored to a feature of its painting. Positions are percentages
// at ground or water contact, followed by travel radius and apparent height.
const routes = {
  swamp: [
    [27, 84, 4, 18, "hop"],
    [55, 79, 15, 25, "paddle"],
    [27, 42, 16, 14, "fly"],
    [68, 85, 5, 17, "paddle"],
    [34, 70, 9, 17, "paddle"],
    [66, 64, 10, 14, "paddle"],
    [47, 60, 8, 13, "paddle"],
    [14, 78, 3, 18, "hide"],
    [76, 72, 5, 17, "wade"],
    [83, 32, 7, 14, "fly"],
    [81, 88, 4, 18, "hide"],
    [89, 65, 3, 16, "hide"],
    [66, 46, 17, 15, "fly"],
    [16, 57, 5, 9, "fly"],
    [10, 39, 3, 13, "hide"],
    [39, 54, 9, 9, "fly"],
    [19, 67, 4, 14, "hide"],
    [47, 36, 12, 13, "fly"],
    [54, 51, 12, 15, "fly"],
  ],
  snow: [
    [32, 76, 4, 20, "roll"],
    [59, 66, 9, 14, "skate"],
    [26, 46, 17, 15, "fly"],
    [51, 84, 19, 22, "skate"],
    [74, 79, 8, 20, "skate"],
    [17, 72, 4, 16, "walk"],
    [82, 87, 4, 17, "hop"],
    [73, 34, 13, 12, "fly"],
    [39, 62, 7, 13, "walk"],
    [12, 36, 5, 13, "fly"],
    [27, 88, 5, 18, "hop"],
    [87, 67, 3, 15, "walk"],
    [65, 88, 6, 17, "walk"],
    [72, 60, 6, 13, "walk"],
    [44, 72, 5, 12, "skate"],
    [19, 59, 4, 13, "walk"],
    [56, 45, 14, 18, "fly"],
    [86, 49, 6, 13, "fly"],
    [47, 28, 5, 15, "orbit"],
  ],
  reef: [
    [42, 48, 17, 19, "swim"],
    [68, 59, 17, 22, "swim"],
    [28, 75, 7, 18, "pulse"],
    [63, 32, 17, 15, "swim"],
    [37, 85, 6, 16, "crawl"],
    [81, 45, 7, 17, "swim"],
    [18, 54, 3, 19, "pulse"],
    [48, 70, 15, 19, "swim"],
    [77, 86, 4, 16, "crawl"],
    [29, 30, 12, 17, "swim"],
    [60, 85, 7, 18, "crawl"],
    [14, 81, 5, 15, "crawl"],
    [42, 29, 17, 15, "swim"],
    [85, 72, 5, 18, "pulse"],
    [29, 59, 12, 15, "swim"],
    [70, 77, 5, 13, "crawl"],
    [56, 51, 14, 15, "swim"],
    [75, 24, 12, 14, "swim"],
    [50, 59, 8, 21, "pulse"],
  ],
  space: [
    [41, 82, 7, 20, "moon"],
    [64, 70, 9, 16, "walk"],
    [25, 67, 4, 16, "hide"],
    [81, 80, 5, 18, "moon"],
    [31, 34, 18, 14, "orbit"],
    [76, 45, 8, 15, "orbit"],
    [38, 60, 5, 12, "walk"],
    [52, 33, 16, 15, "orbit"],
    [19, 84, 5, 16, "moon"],
    [73, 61, 6, 12, "walk"],
    [62, 48, 9, 16, "orbit"],
    [54, 86, 7, 18, "moon"],
    [85, 57, 4, 14, "hide"],
    [16, 49, 9, 16, "fly"],
    [49, 66, 4, 15, "hide"],
    [37, 47, 7, 12, "orbit"],
    [69, 87, 6, 18, "walk"],
    [13, 70, 4, 15, "moon"],
    [50, 51, 17, 19, "fly"],
  ],
};
const { sin, cos, PI, abs, min, max } = Math;
const clamp = (x) => max(0, min(1, x));
const ease = (x) => x * x * (3 - 2 * x);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function oval(ctx, x, y, rx, ry, color, line = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
export class Habitat {
  constructor(canvas, world, asset) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.world = world;
    this.asset = asset;
    this.actors = [];
    this.time = 0;
    this.last = performance.now();
    this.width = 0;
    this.frame = this.frame.bind(this);
    this.request = requestAnimationFrame(this.frame);
  }
  add(id) {
    const img = new Image();
    img.src = this.asset("friends/" + id + ".webp");
    const [x, y, range, size, action] =
      routes[this.world.id][id - this.world.ids[0]];
    const actor = {
      id,
      img,
      x,
      y,
      range,
      size,
      action,
      born: this.time,
      seed: id * 2.399 + Math.random(),
      trail: [],
    };
    this.actors.push(actor);
    this.actors.sort((a, b) => a.y - b.y);
    img.onload = () => (this.dirty = true);
    this.dirty = true;
  }
  leave() {
    this.departure = this.time;
    for (const a of this.actors) {
      a.exitSide = (a.lastX ?? a.x / 100) < 0.5 ? -1 : 1;
      a.exitStart = a.lastX ?? a.x / 100;
    }
    this.dirty = true;
  }
  dispose() {
    cancelAnimationFrame(this.request);
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
  frame(now) {
    this.request = requestAnimationFrame(this.frame);
    if (now - this.last < 32) return;
    const still = reduced.matches || document.body.classList.contains("still");
    const frozen = still || document.body.classList.contains("paused");
    if (!frozen) this.time += min(0.08, (now - this.last) / 1000);
    this.last = now;
    if (innerWidth !== this.width || innerHeight !== this.height) {
      this.width = innerWidth;
      this.height = innerHeight;
      const dpr = min(1.5, devicePixelRatio);
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.scale(dpr, dpr);
      for (const a of this.actors) a.trail = [];
      this.dirty = true;
    }
    if (still !== this.still) {
      this.dirty = true;
      for (const a of this.actors) {
        a.offset = 0;
        a.trail = [];
      }
    }
    this.still = still;
    if (!this.dirty && (frozen || !this.actors.length)) return;
    this.dirty = false;
    this.ctx.clearRect(0, 0, this.width, this.height);
    if (this.departure != null && (still || this.time - this.departure > 2.2)) {
      this.actors = [];
      return;
    }
    this.occupied = [];
    for (const a of this.actors) if (a.img.naturalWidth) this.draw(a);
  }
  draw(a) {
    const { id, img, action, seed } = a;
    const ctx = this.ctx,
      W = this.width,
      H = this.height;
    const still = this.still;
    const age = this.time - a.born;
    const t = still ? 0 : age;
    const departing = this.departure != null;
    const exit = departing
      ? clamp((this.time - this.departure - (id % 6) * 0.08) / 1.55)
      : 0;
    const enter = still ? 1 : ease(clamp(age / 1.65));
    const group = this.world.id;
    const water = action === "paddle" || action === "wade";
    const air = action === "fly" || action === "orbit";
    const ocean = group === "reef";
    const glide = air || action === "swim" || action === "pulse";
    const freq = (0.22 + (id % 5) * 0.038) * (glide ? 1.15 : 1);
    const phase = t * freq + seed;
    const stride = sin(phase);
    const dx = cos(phase);
    const resting = !departing && enter === 1 && (still || abs(dx) < 0.31);
    let facing = dx > 0 ? 1 : -1;
    const size = (min(H, W * 0.86) * a.size) / 100;
    const baseX = (a.x * W) / 100;
    const baseY =
      (a.y * H) / 100 - (W < H && !glide ? (90 - a.y) * H * 0.003 : 0);
    const hiding = action === "hide";
    const anchored = hiding || id === 0;
    let x = anchored ? baseX : baseX + (a.range * stride * W) / 100;
    let y = anchored ? baseY : baseY + sin(phase * 1.8) * 0.0155 * H;
    if (glide) y += sin(phase * 2.3) * 0.032 * H;
    a.entrySide ??= x < W / 2 ? -1 : 1;
    const edge = departing ? a.exitSide : a.entrySide;
    if (enter < 1 && !water && action !== "hide") {
      facing = -edge;
      x += edge * (1 - enter) * min(0.32 * W, size * 2.6);
    }
    if (departing && !hiding) {
      facing = edge;
      x = a.exitStart * W + edge * exit * exit * (0.62 * W + size);
      if (air) y -= exit * H * 0.35;
    }
    // Steer away from neighbours at the same depth. Ease back to the
    // painted route once they pass, without snapping between sides.
    const center = y - size * (water ? 0.19 : 0.37);
    let steer = 0;
    for (const other of this.occupied) {
      const distance = (other.size + size) * 0.336;
      const dy = abs(other.center - center);
      if (dy >= distance) continue;
      const gap = x + (a.offset || 0) - other.x;
      if (abs(gap) < distance) {
        const required = Math.sqrt(distance * distance - dy * dy);
        steer += Math.sign(gap || 1) * max(0, required - abs(gap));
      }
    }
    const previous = a.offset || 0;
    const correction = steer ? previous + steer : previous * 0.92;
    a.offset = still
      ? steer
      : max(
          -size * 0.85,
          min(size * 0.85, previous + (correction - previous) * 0.13),
        );
    if (!departing && enter === 1) {
      if (!anchored) x = max(0.36 * size, min(W - 0.36 * size, x + a.offset));
      this.occupied.push({ x, center, size });
    }
    a.lastX = x / W;
    const step =
      t * (departing ? 16 : action === "moon" ? 2 : action === "hop" ? 4 : 7);
    const hop = abs(sin(step));
    let lift = 0,
      tilt = 0;
    if (!resting) {
      if (action === "moon" || action === "hop")
        lift = size * hop * (action === "moon" ? 0.49 : 0.22);
      if (action === "walk" || action === "crawl") lift = size * hop * 0.048;
      if (action === "skate") tilt = dx * 0.18;
      if (glide) tilt = sin(phase * 2.3) * 0.13;
    }
    if (air && id === 35) tilt = 0;
    const blink = (t + id * 0.73) % 4.8 < 0.14;
    const pose = resting
      ? blink
        ? 5
        : sin(t * 2 + seed) > 0.85
          ? 2
          : 0
      : 7 + Math.round(sin(step));
    const sw = img.naturalHeight;
    const stamp = () =>
      ctx.drawImage(
        img,
        pose * sw,
        0,
        sw,
        sw,
        -size / 2,
        -size * 0.815,
        size,
        size,
      );
    ctx.save();
    ctx.globalAlpha = still ? 1 : clamp(enter * 3);
    // Trail samples remain where the feet or fins passed.
    if (
      !still &&
      (water ||
        action === "skate" ||
        action === "moon" ||
        action === "orbit" ||
        action === "walk")
    ) {
      a.trail = a.trail.filter((p) => t - p.at < 2.1);
      if (!a.trail.length || t - a.trail.at(-1).at > 0.13)
        a.trail.push({ x, y, at: t, lift });
      for (const p of a.trail) {
        const f = (t - p.at) / 2.1;
        if (water)
          oval(
            ctx,
            p.x,
            p.y,
            size * (0.25 + 0.34 * f),
            size * (0.028 + 0.052 * f),
            `rgba(209,255,255,${0.39 * (1 - f)})`,
            1.35,
          );
        else if (action === "orbit")
          oval(
            ctx,
            p.x,
            p.y - size * 0.36,
            size * 0.022 * (1 - f),
            size * 0.022 * (1 - f),
            "#fff6a9",
          );
        else if (p.lift < size * 0.07)
          oval(
            ctx,
            p.x,
            p.y,
            size * 0.042,
            size * 0.013,
            `rgba(255,255,255,${0.82 * (1 - f)})`,
          );
      }
    }
    if (id === 0) {
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.globalAlpha *= 1 - ease(clamp((exit - 0.7) / 0.3));
      oval(ctx, 0, 2, size * 0.43, size * 0.079, "#268650");
      oval(ctx, 0, 0, size * 0.43, size * 0.067, "#96ca36");
      oval(ctx, 0, 0, size * 0.41, size * 0.058, "#b3dd43", 1.4);
      ctx.restore();
    }
    ctx.translate(x, y);
    if (!glide && !water && !hiding)
      oval(
        ctx,
        0,
        0,
        size * 0.32,
        size * 0.055,
        group === "snow" ? "#315e8a54" : "#12234255",
      );
    if ((group === "snow" && !air) || water) {
      ctx.save();
      ctx.globalAlpha *= water ? 0.2 : 0.16;
      ctx.scale(facing, -0.38);
      ctx.translate(0, water ? size * 0.24 : 0);
      stamp();
      ctx.restore();
    }
    ctx.save();
    if (water || action === "hide") {
      ctx.beginPath();
      ctx.rect(-size, -size * 1.5, size * 2, size * 1.5);
      ctx.clip();
      if (hiding) ctx.globalAlpha *= 1 - exit;
      const dip = hiding
        ? 0.16 + exit * 0.9 + 0.16 * max(0, sin(phase * 2.8)) ** 5
        : 0.164 + 0.027 * sin(t * 2 + seed);
      ctx.translate(0, size * (dip + (1 - enter) * 0.65));
    }
    ctx.save();
    ctx.translate(0, -lift);
    ctx.rotate(tilt);
    ctx.scale(facing, 1);
    stamp();
    ctx.restore();
    ctx.restore();
    if (hiding) {
      ctx.globalAlpha *= 1 - ease(clamp((exit - 0.7) / 0.3));
      if (group === "swamp") {
        for (const side of [-1, 1]) {
          for (let j = 0; j < 4; j++) {
            ctx.save();
            ctx.translate(side * size * 0.17, size * 0.03);
            ctx.rotate(side * (0.32 + j * 0.47));
            oval(
              ctx,
              0,
              -size * 0.1,
              size * 0.045,
              size * 0.142,
              ["#228352", "#a7cb27", "#4dab40", "#167456"][j],
            );
            ctx.restore();
          }
        }
      } else {
        oval(ctx, 0, 0, size * 0.36, size * 0.056, "#7b4caa");
        oval(ctx, 0, size * 0.036, size * 0.39, size * 0.045, "#cc8edc");
      }
    }
    if (id === 35) {
      // Santa rides in the sleigh, just above its curved runners.
      ctx.save();
      ctx.scale(facing * size, size);
      ctx.beginPath();
      ctx.moveTo(-0.4, -0.25);
      ctx.quadraticCurveTo(0.15, -0.11, 0.42, -0.22);
      ctx.quadraticCurveTo(0.34, 0.08, -0.33, -0.046);
      ctx.closePath();
      ctx.fillStyle = "#c33136";
      ctx.fill();
      ctx.strokeStyle = "#ffd05b";
      ctx.lineWidth = 0.025;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.39, 0);
      ctx.lineTo(0.32, 0);
      ctx.quadraticCurveTo(0.47, 0, 0.45, -0.1);
      ctx.stroke();
      ctx.restore();
    }
    if (ocean && !still) {
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.36 + i * 0.32 + id * 0.45) % 1;
        const r = size * (0.014 + 0.024 * u);
        oval(
          ctx,
          size * (facing * 0.23 + sin(u * 6) * 0.08),
          -size * (0.47 + 0.63 * u),
          r,
          r,
          `rgba(235,255,255,${1 - u})`,
          1.6,
        );
      }
    }
    if (action === "roll") {
      const r = size * 0.112;
      oval(ctx, facing * size * 0.37, -r, r, r, "#c6e6f7");
      oval(
        ctx,
        facing * size * 0.37 - r * 0.12,
        -r * 1.22,
        r * 0.84,
        r * 0.75,
        "#fffafa",
      );
    }
    ctx.restore();
    if (water) oval(ctx, x, y, size * 0.34, size * 0.034, "#caffffbd", 1.6);
  }
}
