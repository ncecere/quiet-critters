import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/nunito/latin-800.css";
import "./style.css";
import {
  createIcons,
  BookOpen,
  Settings,
  Maximize,
  Minimize,
  ChevronDown,
  Mic,
  ShieldCheck,
  CircleHelp,
  X,
  Pause,
  Play,
  Square,
  Check,
  LockKeyhole,
  RotateCcw,
} from "lucide";
import { Habitat } from "./habitat.js";
import { Monitor } from "./monitor.js";
const icons = () =>
  createIcons({
    icons: {
      BookOpen,
      Settings,
      Maximize,
      Minimize,
      ChevronDown,
      Mic,
      ShieldCheck,
      CircleHelp,
      X,
      Pause,
      Play,
      Square,
      Check,
      LockKeyhole,
      RotateCcw,
    },
  });
const $ = (q) => document.querySelector(q);
const asset = (path) => window.artwork?.[path] || "./" + path;
import { visitor } from "./visitors.js";
import {
  worlds,
  name,
  findWorld,
  lineup,
  loadSettings,
  arrivalDelay,
} from "./worlds.js";
let stored;
try {
  stored = localStorage.getItem("quiet-critters");
} catch {}
const opts = loadSettings(stored);
let world = findWorld(opts.theme),
  game,
  audio,
  stream,
  analyser,
  samples,
  timer,
  last,
  hello = 0;
function save() {
  try {
    localStorage.setItem("quiet-critters", JSON.stringify(opts));
  } catch {}
}
const dialog = $("dialog");
function show(title, html, type = "") {
  dialog.className = type;
  $("article").innerHTML = '<h2 id="heading">' + title + "</h2>" + html;
  icons();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
const total = (w) => w.ids.filter((id) => opts.found[w.id].includes(id)).length;
const sprite = (id) =>
  `<span class="sprite" style="background-image:url('${asset("friends/" + id + ".webp")}')" role="img" aria-label="${name(id)}"></span>`;
function weather() {
  document.body.classList.toggle("still", !opts.motion);
  $("#weather").hidden = !opts.atmosphere;
  $("#weather").innerHTML = Array.from(
    { length: 32 },
    (_, i) =>
      `<b style="left:${(i * 37) % 101}%;top:${(i * 71) % 101}%;--size:${4 + (i % 7)}px;animation-duration:${6 + (i % 9)}s;animation-delay:-${i * 3.17}s"></b>`,
  ).join("");
}
function scene() {
  document.querySelectorAll("#sky .burst").forEach((fx) => fx.remove());
  hello = 0;
  $("#mascot").classList.remove("secret");
  $("#mascot .sprite")?.remove();
  $("#announce").textContent = "";
  document.body.dataset.world = world.id;
  const bg = asset(world.id + ".webp");
  $("#scene").style.backgroundImage = "url(" + bg + ")";
  $("#thumbnail").src = bg;
  $("#crew").src = asset(world.id + "-crew.webp");
  $("#theme span").textContent = world.title;
  weather();
}
scene();
$("#theme").onclick = () => {
  show(
    "Choose a scene",
    '<div class="choices">' +
      worlds
        .map(
          (w) =>
            `<button class="choice" aria-pressed="${w === world}"><img src="${asset(w.id + ".webp")}" alt=""><strong>${w.title}</strong><small>${total(w)} / ${w.ids.length} friends</small>${w === world ? '<i data-lucide="check"></i>' : ""}</button>`,
        )
        .join("") +
      "</div>" +
      (game && !game.fled && !(game.preview && game.done)
        ? "<p>Switching scenes starts a new round. Your collection is saved.</p>"
        : ""),
    "gallery",
  );
  document.querySelectorAll(".choice").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (world !== worlds[i]) {
          world = worlds[i];
          opts.theme = world.id;
          save();
          scene();
          if (game) {
            if (game.fled || (game.done && game.preview)) end();
            else {
              newRound(game.preview, game.paused);
              if (game.preview && !game.paused) reveal();
            }
          }
        }
        dialog.close();
      }),
  );
};
$("#help").onclick = () =>
  show(
    "How to play",
    `<p>Pick a scene and press <b>Start listening</b>. Allow microphone access. Stay quiet and see who comes out to play.</p>
<p>A quick sneeze is okay! If it gets loud, let’s use quiet voices. After ${opts.retreat} seconds of loud noise, the friends head home. Press Restart to try again. Your collection stays safe.</p>
<p>Meet everyone for a secret guest. Listening continues until you pause, end, or the friends leave. Try saying hello three times to the friends on the welcome screen, too!</p>
<p><b>Preview</b> plays a quick practice round without a microphone or saved rewards. Audio is never recorded or sent anywhere.</p>`,
  );
function collection(w) {
  const known = opts.found[w.id];
  show(
    "Collection",
    `<div class="tabs">${worlds.map((v) => `<button aria-label="${v.title}" aria-pressed="${v === w}"><img alt="" src="${asset(v.id + ".webp")}"></button>`).join("")}</div>
 <h3>${w.title} · ${total(w)}/${w.ids.length}</h3>
 <div class="grid">${w.ids.map((id) => (known.includes(id) ? `<button class="card" data-id="${id}">${sprite(id)}${name(id)}</button>` : '<div aria-label="Hidden friend"><i data-lucide="lock-keyhole"></i></div>')).join("")}</div>
 ${known.includes(w.secret) ? `<button class="card bonus" data-id="${w.secret}">${sprite(w.secret)}Secret guest · ${name(w.secret)}</button>` : '<p class="hint">✦ Finish a listening round to meet the secret guest.</p>'}`,
    "gallery",
  );
  document
    .querySelectorAll(".tabs button")
    .forEach((b, i) => (b.onclick = () => collection(worlds[i])));
  document.querySelectorAll(".card").forEach(
    (b) =>
      (b.onclick = () => {
        const id = Number(b.dataset.id);
        show(
          name(id),
          `<div class="portrait">${sprite(id)}</div><button id="back">Back to collection</button>`,
        );
        $("#back").onclick = () => collection(w);
      }),
  );
}
$("#collection").onclick = () => collection(world);
function duration() {
  const seconds = 3 + (opts.length - 1) * opts.interval;
  $("#duration").textContent =
    "About this much quiet time to meet everyone · " +
    (seconds >= 60 ? Math.round(seconds / 6) / 10 + " min" : seconds + " sec");
  $("#graceNote").textContent =
    "An isolated sound under " +
    opts.grace +
    " seconds counts as quiet. Longer sounds pause arrivals. If the noise continues, restart to bring friends back.";
}
$("#settings").onclick = () => {
  const select = (key, label, values, unit = "") =>
    `<label>${label}<select id="${key}">${values.map((n) => `<option value="${n}">${unit && n >= 60 ? n / 60 + " min" : n + unit}</option>`).join("")}</select></label>`;
  show(
    "Teacher settings",
    `
 <label for="goal">Volume goal <output>${opts.goal}</output></label>
 <input id="goal" type="range" min="5" max="95" value="${opts.goal}">
 <div class="ends"><span>Quieter</span><span>Louder</span></div>
 <meter min="0" max="100" value="0" aria-label="Room volume"></meter>
 <small id="reading">Start listening to check the room volume.</small>
 ${select("length", game ? "Friends next round" : "Friends per round", [6, 12, 18])}
 ${select("interval", "Average gap", [5, 8, 15, 30, 60, 120, 300], " sec")}
 <small id="duration"></small>
 ${select("grace", "Sneeze protection", [2, 3, 5, 8], " sec")}
 ${select("retreat", "Friends leave after", [10, 15, 20, 30], " sec")}
 <small id="graceNote"></small>
 <label>Animations<input id="motion" type="checkbox"></label>
 <label>${world.weather}<input id="atmosphere" type="checkbox"></label>
 <button id="done">Done</button>`,
  );
  duration();
  for (const key of [
    "goal",
    "interval",
    "grace",
    "retreat",
    "length",
    "motion",
    "atmosphere",
  ]) {
    const field = $("#" + key),
      toggle = field.type === "checkbox";
    field[toggle ? "checked" : "value"] = opts[key];
    field.oninput = () => {
      if (game && game.count && !game.preview && key === "interval") {
        const delay = arrivalDelay(false, Number(field.value));
        game.meter.elapsed *= delay / game.delay;
        game.delay = delay;
      }
      opts[key] = toggle ? field.checked : Number(field.value);
      if (toggle) weather();
      $("output").textContent = opts.goal;
      duration();
      save();
    };
  }
  $("#done").onclick = () => dialog.close();
};
$("#full").hidden = !document.fullscreenEnabled;
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
document.onfullscreenchange = () => {
  const on = !!document.fullscreenElement,
    btn = $("#full");
  btn.innerHTML =
    '<i data-lucide="' + (on ? "minimize" : "maximize") + '"></i>';
  btn.title = btn.ariaLabel = on ? "Exit full screen" : "Full screen";
  icons();
};
function stopMic() {
  clearInterval(timer);
  stream?.getTracks().forEach((t) => t.stop());
  audio?.close();
  audio = stream = null;
}
function end() {
  stopMic();
  game?.habitat.dispose();
  game = null;
  document.body.classList.remove("paused", "playing");
  document.body.dataset.stage = 0;
  $("#session").hidden = true;
  $("#home").hidden = false;
  $("#friends").replaceChildren();

  $("#mascot").classList.remove("secret");
  hello = 0;
}
function newRound(preview = false, paused = false) {
  clearInterval(timer);
  game?.habitat.dispose();
  game = {
    habitat: new Habitat($("#habitat"), world, asset),
    delay: arrivalDelay(true),
    fled: false,
    preview,
    paused,
    count: 0,
    done: false,
    meter: new Monitor(),
    ids: lineup(world, opts.found[world.id]).slice(0, opts.length),
  };
  document.body.classList.add("playing");
  document.body.dataset.stage = 0;
  $("#friends").replaceChildren();
  $("#announce").textContent = "";

  $("#session").hidden = false;
  $("#home").hidden = true;

  $("#next").hidden = !preview;
  setPaused(paused);
  timer = setInterval(tick, 80);
}
function setPaused(value) {
  game.paused = value;
  if (value) game.meter.pause();
  document.body.classList.toggle("paused", value);
  stream?.getTracks().forEach((t) => (t.enabled = !value));
  last = performance.now();
  $("#next").disabled = value;
  $("#pause").innerHTML = value
    ? '<i data-lucide="play"></i>Resume'
    : '<i data-lucide="pause"></i>Pause';
  icons();
  status();
}
function status() {
  const { paused, meter, fled, count, preview } = game;
  const text = fled
    ? "Let’s try again together!"
    : paused
      ? preview
        ? "Preview paused"
        : "Listening paused"
      : meter.blocked
        ? "Let’s use quiet voices."
        : !count
          ? "Waiting for our first friend…"
          : "";
  $("#progress").hidden = !text;
  if ($("#progress h2").textContent !== text)
    $("#progress h2").textContent = text;
}
function retreat() {
  game.fled = true;
  game.habitat.leave();
  stopMic();
  $("#friends").replaceChildren();
  $("#sky")
    .querySelectorAll(".burst")
    .forEach((fx) => fx.remove());
  $("#announce").textContent =
    "The friends went home. Restart to bring them back.";
  $("#pause").innerHTML = '<i data-lucide="rotate-ccw"></i>Restart';
  icons();
  status();
}
function introduce(id) {
  game.habitat.add(id);
  const item = document.createElement("span");
  item.className = "friend";
  item.textContent = name(id);
  $("#friends").append(item);
}
function reveal() {
  if (game.fled || game.paused || game.done) return;
  const id = game.ids[game.count++];
  if (game.count === 1) game.meter.sustained = 0;
  introduce(id);
  game.delay = game.preview ? 1.7 : arrivalDelay(false, opts.interval);
  $("#announce").textContent = name(id) + " arrived.";
  const milestone = game.count % (game.ids.length / 3) === 0;
  if (milestone) {
    document.body.dataset.stage = game.count / (game.ids.length / 3);
    burst();
  }
  game.done = game.count === game.ids.length;
  if (!game.preview) {
    const found = opts.found[world.id];
    if (!found.includes(id)) found.push(id);
    if (game.done && !found.includes(world.secret)) found.push(world.secret);
    save();
  }
  if (game.done) {
    $("#announce").textContent =
      name(id) + " arrived with secret guest " + name(world.secret);
    introduce(world.secret);
    if (game.preview) {
      clearInterval(timer);
      $("#next").hidden = true;
      $("#pause").innerHTML = '<i data-lucide="rotate-ccw"></i>Play again';
      icons();
    }
  }
  status();
}
function burst() {
  const fx = document.createElement("div");
  fx.className = "burst";
  fx.ariaHidden = "true";
  fx.innerHTML = Array.from(
    { length: 18 },
    (_, i) =>
      `<span style="--x:${i * 5.6}vw;--d:${((i * 13) % 10) * 0.1}s">${["✿", "❄", "○", "✦"][worlds.indexOf(world)]}</span>`,
  ).join("");
  if (!$("#sky .visitor"))
    fx.insertAdjacentHTML("beforeend", visitor(world.id));
  $("#sky").append(fx);
  setTimeout(() => fx.remove(), 6500);
}
$("#mascot").onclick = () => {
  hello++;
  burst();
  if (hello % 3 === 0) {
    $("#announce").textContent = "Hello, " + name(world.secret) + "!";
    $("#mascot").classList.add("secret");
    $("#mascot").querySelector(".sprite")?.remove();
    $("#mascot").insertAdjacentHTML("beforeend", sprite(world.secret));
  } else {
    $("#mascot").classList.remove("secret");
    $("#announce").textContent = "Hello " + hello;
  }
};
function tick() {
  if (!game || game.paused || game.fled) return;
  const now = performance.now(),
    dt = Math.min(0.2, (now - last) / 1000);
  last = now;
  let level = 0;
  if (!game.preview) {
    if (audio.state !== "running" || stream.getAudioTracks()[0].muted) return;
    analyser.getFloatTimeDomainData(samples);
    let power = 0;
    for (const x of samples) power += x * x;
    level = Math.max(
      0,
      Math.round(100 + 10 * Math.log10(power / samples.length)),
    );
    if (dialog.open && $("meter")) {
      $("meter").value = level;
      $("#reading").textContent =
        "Room volume " +
        level +
        (level > opts.goal ? " · Above goal" : " · Within goal");
    }
  }
  const ready = game.meter.update(
    dt,
    level > opts.goal,
    game.delay,
    opts.grace,
  );
  if (!game.preview && game.count && game.meter.shouldRetreat(opts.retreat))
    retreat();
  else if (ready && !game.done) reveal();
  else status();
}
async function start() {
  const btn = $("#start");
  btn.disabled = $("#preview").disabled = true;
  $("#start span").textContent = "Connecting…";
  try {
    audio = new AudioContext();
    await audio.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        autoGainControl: false,
        noiseSuppression: false,
        echoCancellation: false,
      },
    });
    stream.getAudioTracks()[0].onended = () => {
      end();
      show(
        "Microphone disconnected",
        "<p>Reconnect your microphone and start listening again.</p>",
      );
    };
    analyser = audio.createAnalyser();
    analyser.fftSize = 4096;
    audio.createMediaStreamSource(stream).connect(analyser);
    samples = new Float32Array(analyser.fftSize);
    newRound();
  } catch {
    end();
    show(
      "Microphone needed",
      '<p>Connect a microphone and allow microphone access in your browser settings. You can also use Preview without a microphone.</p><button id="retry">Try again</button>',
    );
    $("#retry").onclick = () => {
      dialog.close();
      start();
    };
  } finally {
    btn.disabled = $("#preview").disabled = false;
    $("#start span").textContent = "Start listening";
  }
}
$("#start").onclick = start;
$("#preview").onclick = () => {
  newRound(true);
  reveal();
};
$("#next").onclick = () => {
  game.meter.elapsed = 0;
  reveal();
};
$("#pause").onclick = () => {
  if (!game.fled && !(game.done && game.preview)) setPaused(!game.paused);
  else if (game.preview) {
    newRound(true);
    reveal();
  } else {
    end();
    start();
  }
};
$("#end").onclick = end;
window.addEventListener("pagehide", end);
icons();
