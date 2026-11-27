"use strict";

const KEY = "mision-matematica-v1";
const OPS = ["add", "sub", "mul", "div"];
const WORD = { add: "más", sub: "menos", mul: "por", div: "entre" };
const SYMBOL = { add: "+", sub: "−", mul: "×", div: "÷" };

const WORLDS = [
  { id: "luna", op: "add", name: "Luna Ámbar", opName: "Suma", symbol: "+", teaser: "Los cristales se juntan. Suma para abrir cada portal.", sky0: "#06122e", sky1: "#1d4f8c", glow: "#f0b429" },
  { id: "oxido", op: "sub", name: "Cinturón Óxido", opName: "Resta", symbol: "−", teaser: "Gastas energía al cruzar el polvo. Resta lo que se va.", sky0: "#160c10", sky1: "#7a3424", glow: "#ff6b4a" },
  { id: "nebula", op: "mul", name: "Nebulosa Violeta", opName: "Multiplicación", symbol: "×", teaser: "Las estrellas van en grupos iguales. Multiplica.", sky0: "#120818", sky1: "#3b1d78", glow: "#c084fc" },
  { id: "cometa", op: "div", name: "Puerto Cometa", opName: "División", symbol: "÷", teaser: "Reparte la energía del cometa en partes iguales.", sky0: "#041820", sky1: "#0f6f88", glow: "#3ec8e0" },
];

const RUSH = {
  id: "relampago",
  op: "add",
  name: "Cinturón Relámpago",
  opName: "Las cuatro",
  symbol: "MIX",
  teaser: "Suma, resta, multiplicación y división, una detrás de otra.",
  sky0: "#101018",
  sky1: "#243056",
  glow: "#f0b429",
};

const LEVELS = [
  { id: "explorador", label: "Explorador", hint: "1.º y 2.º" },
  { id: "piloto", label: "Piloto", hint: "3.º y 4.º" },
  { id: "comandante", label: "Comandante", hint: "5.º y 6.º" },
];

const SKINS = [
  { id: "clasica", name: "Clásica", cost: 0, body: "#f4f7ff", fin: "#2f6fed", nose: "#ff5a3c", glass: "#7ec8ff" },
  { id: "solar", name: "Solar", cost: 30, body: "#ffe08a", fin: "#f08a24", nose: "#ff5a3c", glass: "#fff6d4" },
  { id: "laguna", name: "Laguna", cost: 60, body: "#dffcf6", fin: "#0f9f8f", nose: "#3ec8e0", glass: "#bff6ff" },
  { id: "nova", name: "Nova", cost: 100, body: "#f6edff", fin: "#7c5cbf", nose: "#ff6b9a", glass: "#edd9ff" },
];

const BOSS = {
  add: (a, b) => `Hay ${a} cristales y llegan ${b} más. ¿Cuántos son ahora?`,
  sub: (a, b) => `Tienes ${a} de energía y gastas ${b}. ¿Cuánto te queda?`,
  mul: (a, b) => `${a} naves llevan ${b} cajas cada una. ¿Cuántas cajas son?`,
  div: (a, b) => `Repartes ${a} cristales entre ${b} naves iguales. ¿Cuántos le tocan a cada una?`,
};

function blankSave() {
  return {
    version: 1,
    pilot: "",
    crystals: 0,
    skin: "clasica",
    sound: true,
    difficulty: "explorador",
    worlds: {},
    owned: ["clasica"],
    tutorial: true,
    bestRush: 0,
  };
}

function loadSave() {
  const base = blankSave();
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!parsed || parsed.version !== 1) return base;
    const owned = new Set(Array.isArray(parsed.owned) ? parsed.owned : ["clasica"]);
    owned.add("clasica");
    const worlds = {};
    if (parsed.worlds && typeof parsed.worlds === "object") {
      for (const [id, record] of Object.entries(parsed.worlds)) {
        const stars = Math.max(0, Math.min(3, Math.floor(Number(record && record.stars) || 0)));
        worlds[id] = { stars };
      }
    }
    return {
      ...base,
      pilot: String(parsed.pilot || "").slice(0, 16),
      crystals: Math.max(0, Math.floor(Number(parsed.crystals) || 0)),
      skin: SKINS.some((item) => item.id === parsed.skin) ? parsed.skin : "clasica",
      sound: parsed.sound !== false,
      difficulty: LEVELS.some((item) => item.id === parsed.difficulty) ? parsed.difficulty : "explorador",
      worlds,
      owned: [...owned],
      tutorial: parsed.tutorial !== false,
      bestRush: Math.max(0, Math.floor(Number(parsed.bestRush) || 0)),
    };
  } catch {
    return base;
  }
}

function writeSave(save) {
  localStorage.setItem(KEY, JSON.stringify(save));
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle(items, rng) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function solve(op, a, b) {
  if (op === "add") return a + b;
  if (op === "sub") return a - b;
  if (op === "mul") return a * b;
  return a / b;
}

function pickPair(op, difficulty, index, rng) {
  if (op === "add") {
    if (difficulty === "explorador") {
      if (index < 3) return { a: int(rng, 1, 5), b: int(rng, 1, 5) };
      if (index < 6) return { a: int(rng, 2, 9), b: int(rng, 1, 9) };
      return { a: int(rng, 10, 15), b: int(rng, 1, 9) };
    }
    if (difficulty === "piloto") {
      if (index < 4) return { a: int(rng, 6, 20), b: int(rng, 4, 18) };
      return { a: int(rng, 12, 40), b: int(rng, 11, 39) };
    }
    return { a: int(rng, 28, 89), b: int(rng, 17, 79) };
  }
  if (op === "sub") {
    let a = 9;
    if (difficulty === "explorador") a = index < 4 ? int(rng, 5, 10) : int(rng, 8, 18);
    else if (difficulty === "piloto") a = index < 4 ? int(rng, 12, 30) : int(rng, 25, 70);
    else a = index < 4 ? int(rng, 40, 99) : int(rng, 80, 180);
    const b = int(rng, 1, Math.max(1, a - 1));
    return { a, b };
  }
  if (op === "mul") {
    if (difficulty === "explorador") return { a: [2, 5, 10][int(rng, 0, 2)], b: int(rng, 1, index < 4 ? 5 : 6) };
    if (difficulty === "piloto") return { a: int(rng, 2, 9), b: int(rng, 2, 9) };
    return { a: int(rng, 3, 12), b: int(rng, 3, 12) };
  }
  let divisor = 2;
  let quotient = 2;
  if (difficulty === "explorador") {
    divisor = [2, 5, 10][int(rng, 0, 2)];
    quotient = int(rng, 1, index < 4 ? 5 : 6);
  } else if (difficulty === "piloto") {
    divisor = int(rng, 2, 9);
    quotient = int(rng, 2, 9);
  } else {
    divisor = int(rng, 3, 12);
    quotient = int(rng, 3, 12);
  }
  return { a: divisor * quotient, b: divisor };
}

function deal(answer, rng) {
  const used = new Set([answer]);
  const distractors = [];
  const pool = shuffle([answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10, answer + 3], rng);
  for (const candidate of pool) {
    if (candidate >= 0 && Number.isInteger(candidate) && !used.has(candidate)) {
      used.add(candidate);
      distractors.push(candidate);
      if (distractors.length === 2) break;
    }
  }
  let extra = answer + 5;
  while (distractors.length < 2) {
    if (!used.has(extra) && extra >= 0) {
      used.add(extra);
      distractors.push(extra);
    }
    extra += 1;
  }
  const items = shuffle([answer, distractors[0], distractors[1]], rng);
  return { choices: items, lane: items.indexOf(answer) };
}

function makeQuestion(op, difficulty, index, rng, story) {
  const pair = pickPair(op, difficulty, index, rng);
  const answer = solve(op, pair.a, pair.b);
  const placed = deal(answer, rng);
  const prompt = story ? BOSS[op](pair.a, pair.b) : `${pair.a} ${SYMBOL[op]} ${pair.b}`;
  return {
    prompt,
    speak: `${pair.a} ${WORD[op]} ${pair.b}`,
    answer,
    choices: placed.choices,
    lane: placed.lane,
    story: Boolean(story),
  };
}

function makeDeck(world, difficulty, rng) {
  const mixed = world.id === "relampago";
  const count = mixed ? 10 : 8;
  const seen = new Set();
  const deck = [];
  let guard = 0;
  while (deck.length < count && guard < 80) {
    guard += 1;
    const op = mixed ? OPS[deck.length % 4] : world.op;
    const question = makeQuestion(op, difficulty, deck.length, rng);
    if (seen.has(question.prompt)) continue;
    seen.add(question.prompt);
    deck.push(question);
  }
  if (!mixed) deck.push(makeQuestion(world.op, difficulty, 8, rng, true));
  return deck;
}

function gateSeconds(difficulty, index) {
  const base = difficulty === "explorador" ? 6.4 : difficulty === "piloto" ? 5.1 : 4.2;
  const min = difficulty === "explorador" ? 3.6 : difficulty === "piloto" ? 2.9 : 2.35;
  return Math.max(min, base - index * 0.22);
}

function skinById(id) {
  return SKINS.find((item) => item.id === id) || SKINS[0];
}

function worldById(id) {
  return id === RUSH.id ? RUSH : WORLDS.find((item) => item.id === id) || WORLDS[0];
}

function starsOf(save) {
  return WORLDS.reduce((sum, world) => sum + ((save.worlds[world.id] && save.worlds[world.id].stars) || 0), 0);
}

let audioCtx = null;
function beep(kind) {
  if (!state.save.sound) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = kind === "bad" ? "triangle" : "sine";
  osc.frequency.setValueAtTime(kind === "bad" ? 180 : kind === "win" ? 523 : 660, now);
  if (kind === "win") osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "win" ? 0.35 : 0.16));
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}

const app = document.getElementById("app");
const state = {
  screen: "launch",
  save: loadSave(),
  draft: "",
  selected: "luna",
  hint: "",
  pending: null,
  run: null,
};

state.draft = state.save.pilot;

function h(tag, props, kids) {
  const node = document.createElement(tag);
  const attrs = props || {};
  Object.keys(attrs).forEach((key) => {
    const value = attrs[key];
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value == null ? "" : String(value);
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value != null) node.setAttribute(key, value);
  });
  (kids || []).forEach((kid) => {
    if (kid) node.append(kid);
  });
  return node;
}

function rocketSvg(skin, className) {
  const wrap = document.createElement("div");
  wrap.innerHTML = `<svg class="${className || ""}" viewBox="0 0 120 150" aria-hidden="true">
    <ellipse cx="60" cy="132" rx="10" ry="14" fill="#ff6b4a"/>
    <ellipse cx="60" cy="124" rx="5" ry="8" fill="#f0b429"/>
    <path d="M40 96 L22 124 L46 112 Z" fill="${skin.fin}"/>
    <path d="M80 96 L98 124 L74 112 Z" fill="${skin.fin}"/>
    <rect x="44" y="48" width="32" height="62" rx="16" fill="${skin.body}" stroke="#10244d" stroke-width="3"/>
    <path d="M44 58 Q60 18 76 58 Z" fill="${skin.nose}" stroke="#10244d" stroke-width="3"/>
    <circle cx="60" cy="78" r="10" fill="${skin.glass}" stroke="#10244d" stroke-width="3"/>
    <circle cx="56" cy="74" r="3" fill="#f4f7ff"/>
  </svg>`;
  return wrap.firstChild;
}

function mount(node) {
  app.replaceChildren(node);
}

function showLaunch() {
  state.screen = "launch";
  const save = state.save;
  const stars = starsOf(save);
  const root = h("main", { class: "sky" }, [
    h("div", { class: "stars" }),
    h("div", { class: "horizon" }),
    h("section", { class: "stage center" }, [
      h("p", { class: "badge", text: "Expedición primaria · Sector 04" }),
      stars ? h("p", { class: "ops", text: `${stars}/12 estrellas` }) : null,
      rocketSvg(skinById(save.skin), "rocket"),
      h("h1", {}, [h("span", { class: "word word-a", text: "Misión" }), h("span", { class: "word word-b", text: "Matemática" })]),
      h("p", {
        class: "lead",
        text: "Pilota tu nave por cuatro mundos, junta cristales de energía y demuestra que los números son tu mejor herramienta.",
      }),
      h("p", { class: "ops", text: "Suma · Resta · Multiplicación · División" }),
      h("form", { class: "panel", onsubmit: (event) => { event.preventDefault(); ignite(); } }, [
        h("label", { class: "kicker", for: "piloto", text: "Nombre del piloto" }),
        (() => {
          const input = h("input", { class: "name", id: "piloto", maxlength: "16", placeholder: "Tu nombre", autocomplete: "nickname" });
          input.value = state.draft;
          input.addEventListener("input", () => { state.draft = input.value; });
          return input;
        })(),
      ]),
      h("div", { class: "gap" }),
      h("button", { class: "btn", type: "button", onclick: ignite, text: "¡Encender motores!" }),
    ]),
  ]);
  mount(root);
}

function ignite() {
  const name = state.draft.trim().slice(0, 16) || "Piloto";
  state.draft = name;
  state.save = { ...state.save, pilot: name };
  writeSave(state.save);
  beep("ok");
  showMap();
}

function showMap() {
  state.screen = "map";
  const save = state.save;
  const world = worldById(state.selected);
  const root = h("main", { class: "sky" }, [
    h("section", { class: "stage" }, [
      h("header", { class: "row" }, [
        h("div", {}, [
          h("p", { class: "ops", text: "Hangar" }),
          h("h1", { text: `Hola, ${save.pilot || "piloto"}` }),
        ]),
        h("div", { class: "row" }, [
          h("p", { class: "wallet", text: `◆ ${save.crystals}` }),
          h("button", {
            class: "ghost icon",
            type: "button",
            text: save.sound ? "♪" : "×",
            onclick: () => {
              state.save = { ...state.save, sound: !state.save.sound };
              writeSave(state.save);
              showMap();
            },
          }),
        ]),
      ]),
      h("p", { class: "sub", text: `${starsOf(save)}/12 estrellas · elige la operación de hoy` }),
      h("button", { class: "rush", type: "button", onclick: () => launch("relampago") }, [
        h("span", {}, [
          h("strong", { text: "Cinturón Relámpago" }),
          h("small", { text: `Las 4 operaciones seguidas · récord ${save.bestRush}` }),
        ]),
        h("b", { text: "¡Ya!" }),
      ]),
      h("div", { class: "stack" }, WORLDS.map((item) => {
        const record = (save.worlds[item.id] && save.worlds[item.id].stars) || 0;
        return h("button", {
          class: `world${state.selected === item.id ? " on" : ""}`,
          type: "button",
          onclick: () => { state.selected = item.id; showMap(); },
        }, [
          h("span", { class: "medal", style: `color:${item.glow}`, text: item.symbol }),
          h("span", {}, [
            h("strong", { text: item.name }),
            h("span", { text: `${item.opName} · ${item.symbol}` }),
          ]),
          h("span", { class: "stars", text: "★★★".slice(0, record) + "☆☆☆".slice(record) }),
        ]);
      })),
      h("h2", { class: "ops", text: "Naves" }),
      h("div", { class: "skins" }, SKINS.map((skin) => {
        const owned = save.owned.includes(skin.id);
        return h("button", {
          class: `skin${save.skin === skin.id ? " on" : ""}`,
          type: "button",
          onclick: () => pickSkin(skin),
        }, [
          rocketSvg(skin),
          h("span", { text: skin.name }),
          h("small", { text: owned ? "Tuya" : String(skin.cost) }),
        ]);
      })),
      state.hint ? h("p", { class: "ops", text: state.hint }) : null,
      state.pending ? confirmBuy(state.pending) : null,
      h("p", { class: "sub", text: world.teaser }),
      h("button", { class: "linkish", type: "button", text: "Cambiar nombre", onclick: showLaunch }),
      h("div", { class: "dock" }, [
        h("div", { class: "levels" }, LEVELS.map((level) => h("button", {
          class: `level${save.difficulty === level.id ? " on" : ""}`,
          type: "button",
          onclick: () => {
            state.save = { ...state.save, difficulty: level.id };
            writeSave(state.save);
            showMap();
          },
        }, [h("span", { text: level.label }), h("small", { text: level.hint })]))),
        h("div", { class: "gap" }),
        h("button", { class: "btn", type: "button", text: "¡Despegar!", onclick: () => launch(state.selected) }),
      ]),
    ]),
  ]);
  mount(root);
}

function pickSkin(skin) {
  if (state.save.owned.includes(skin.id)) {
    state.save = { ...state.save, skin: skin.id };
    writeSave(state.save);
    state.hint = `${skin.name} lista`;
    state.pending = null;
    showMap();
    return;
  }
  if (state.save.crystals < skin.cost) {
    state.hint = `Te faltan ${skin.cost - state.save.crystals} cristales`;
    state.pending = null;
    showMap();
    return;
  }
  state.pending = skin.id;
  state.hint = "";
  showMap();
}

function confirmBuy(id) {
  const skin = SKINS.find((item) => item.id === id);
  return h("div", { class: "panel" }, [
    h("p", { text: `¿Gastar ${skin.cost} cristales en ${skin.name}?` }),
    h("div", { class: "gap" }),
    h("button", { class: "ghost", type: "button", text: "Ahora no", onclick: () => { state.pending = null; showMap(); } }),
    h("div", { class: "gap" }),
    h("button", { class: "btn", type: "button", text: "Comprar", onclick: () => {
      state.save = {
        ...state.save,
        crystals: state.save.crystals - skin.cost,
        skin: skin.id,
        owned: state.save.owned.concat(skin.id),
      };
      writeSave(state.save);
      state.pending = null;
      state.hint = `¡${skin.name} es tuya!`;
      beep("ok");
      showMap();
    } }),
  ]);
}

function launch(id) {
  beep("ok");
  const world = worldById(id);
  const rng = mulberry32((Date.now() ^ (id.length * 997)) >>> 0);
  const deck = makeDeck(world, state.save.difficulty, rng);
  state.run = {
    world,
    skin: skinById(state.save.skin),
    deck,
    index: 0,
    lane: 1,
    shields: state.save.difficulty === "explorador" ? 4 : 3,
    maxShields: state.save.difficulty === "explorador" ? 4 : 3,
    crystals: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    missed: [],
    phase: state.save.tutorial ? "coach" : "count",
    count: 3,
    time: 0,
    limit: gateSeconds(state.save.difficulty, 0),
    feedback: "",
    won: false,
    scroll: 0,
  };
  showFlight();
}

let raf = 0;
let last = 0;
const keys = new Set();

function showFlight() {
  state.screen = "flight";
  cancelAnimationFrame(raf);
  const run = state.run;
  const question = run.deck[run.index];
  const root = h("div", { class: "flight" });
  const header = h("header");
  const pause = h("button", { class: "ghost icon", type: "button", text: "II" });
  const shields = h("div", { class: "shields" });
  const crystals = h("p", { class: "crystals", text: "0" });
  header.append(pause, shields, crystals);
  const view = h("div", { class: "view" });
  const canvas = h("canvas");
  const hud = h("div", { class: "hud" });
  const kicker = h("p", { class: "k" });
  const eq = h("p", { class: "eq" });
  const speak = h("p", { class: "sub" });
  const bar = h("div", { class: "bar" }, [h("i")]);
  hud.append(kicker, eq, speak, bar);
  const veil = h("div", { class: "veil" });
  const count = h("div", { class: "count" });
  const toast = h("div", { class: "toast" });
  toast.hidden = true;
  view.append(canvas, hud, veil, count, toast);
  const choices = h("div", { class: "choices" });
  const buttons = [0, 1, 2].map((lane) => {
    const button = h("button", { class: "choice", type: "button" });
    button.addEventListener("click", () => choose(lane));
    choices.append(button);
    return button;
  });
  const hint = h("p", { class: "hintline", text: run.world.id === "relampago"
    ? "Diez portales. La racha paga más cristales."
    : "Toca el número correcto. También sirven 1, 2 y 3." });
  root.append(header, view, choices, hint);
  mount(root);

  const ctx = canvas.getContext("2d");
  const fit = () => {
    const rect = view.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  window.addEventListener("resize", fit);

  let shown = "";
  function syncChrome() {
    if (shown === run.phase) return;
    shown = run.phase;
    veil.hidden = run.phase !== "coach" && run.phase !== "pause";
    count.hidden = run.phase !== "count";
    if (run.phase === "coach") {
      veil.replaceChildren(h("div", { class: "panel" }, [
        h("p", { class: "badge", text: "Cómo volar" }),
        h("p", { class: "lead", text: "Lee la operación, toca el número correcto y tu nave entra a ese portal." }),
        h("div", { class: "gap" }),
        h("button", { class: "btn", type: "button", text: "¡A volar!", onclick: () => {
          state.save = { ...state.save, tutorial: false };
          writeSave(state.save);
          run.phase = "count";
          run.count = 3;
        } }),
      ]));
    } else if (run.phase === "pause") {
      veil.replaceChildren(h("div", { class: "panel" }, [
        h("h2", { text: "Pausa" }),
        h("p", { class: "sub", text: run.world.name }),
        h("div", { class: "gap" }),
        h("button", { class: "btn", type: "button", text: "Seguir volando", onclick: () => { run.phase = "fly"; } }),
        h("div", { class: "gap" }),
        h("button", { class: "ghost", type: "button", text: "Salir al mapa", onclick: () => { cleanup(); showMap(); } }),
      ]));
    }
  }
  function paint() {
    const rect = view.getBoundingClientRect();
    const w = rect.width;
    const hgt = rect.height;
    const q = run.deck[run.index];
    const total = run.deck.length;
    kicker.textContent = `${run.world.opName} · ${Math.min(run.index + 1, total)}/${total}`;
    eq.textContent = q.prompt;
    eq.style.fontSize = q.story ? "1.15rem" : "";
    eq.style.lineHeight = q.story ? "1.35" : "1";
    speak.textContent = state.save.difficulty === "explorador" && !q.story ? q.speak : "";
    speak.hidden = !speak.textContent;
    shields.replaceChildren(...Array.from({ length: run.maxShields }, (_, index) => h("span", { class: `pip${index < run.shields ? " on" : ""}` })));
    crystals.textContent = String(run.crystals);
    buttons.forEach((button, lane) => {
      button.textContent = String(q.choices[lane]);
      button.className = "choice";
      button.disabled = run.phase === "feedback" || run.phase === "coach" || run.phase === "pause" || run.phase === "count";
      if (run.phase !== "feedback" && run.lane === lane) button.classList.add("on");
      if (run.phase === "feedback" && lane === q.lane) button.classList.add("ok");
      if (run.phase === "feedback" && !run.ok && run.lane === lane) button.classList.add("bad");
    });
    const remain = run.phase === "fly" ? Math.max(0, 1 - run.time / run.limit) : run.phase === "count" ? 1 : 0;
    bar.firstChild.style.transform = `scaleX(${remain})`;
    toast.hidden = run.phase !== "feedback";
    toast.textContent = run.feedback;
    syncChrome();

    count.hidden = run.phase !== "count";
    count.textContent = run.count > 0 ? String(Math.ceil(run.count)) : "¡Ya!";
    ctx.clearRect(0, 0, w, hgt);
    const sky = ctx.createLinearGradient(0, 0, 0, hgt);
    sky.addColorStop(0, run.world.sky0);
    sky.addColorStop(1, "#071633");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hgt);
    for (let i = 0; i < 40; i++) {
      const y = ((i * 47 + run.scroll) % hgt + hgt) % hgt;
      ctx.fillStyle = "#f4f7ff";
      ctx.globalAlpha = 0.4 + (i % 5) * 0.1;
      ctx.fillRect((i * 97) % w, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    const qScale = run.phase === "count" ? 0.35 : Math.min(1, 0.35 + (run.time / run.limit) * 0.65);
    q.choices.forEach((value, lane) => {
      const x = w / 2 + (lane - 1) * w * 0.28 * qScale;
      const y = hgt * (0.28 + 0.32 * qScale);
      ctx.strokeStyle = run.world.glow;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, 42 * qScale + 18, 48 * qScale + 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    const skin = run.skin;
    const sx = w / 2 + (run.lane - 1) * w * 0.28;
    const sy = hgt * 0.78;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = "#ff8a3d";
    ctx.beginPath();
    ctx.ellipse(0, 28, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.fin;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(-26, 26);
    ctx.lineTo(-10, 18);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.lineTo(26, 26);
    ctx.lineTo(10, 18);
    ctx.fill();
    ctx.fillStyle = skin.body;
    ctx.strokeStyle = "#10244d";
    ctx.lineWidth = 3;
    roundRect(ctx, -13, -22, 26, 44, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin.nose;
    ctx.beginPath();
    ctx.moveTo(-11, -14);
    ctx.quadraticCurveTo(0, -42, 11, -14);
    ctx.fill();
    ctx.fillStyle = skin.glass;
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (run.phase === "count") {
      run.count -= dt;
      run.scroll += 20 * dt;
      if (run.count <= 0) {
        run.phase = "fly";
        run.time = 0;
        run.limit = gateSeconds(state.save.difficulty, Math.min(run.index, 8));
      }
    } else if (run.phase === "fly") {
      run.time += dt;
      run.scroll += 46 * dt;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) run.lane = Math.max(0, run.lane - 1), keys.delete("ArrowLeft"), keys.delete("KeyA");
      if (keys.has("ArrowRight") || keys.has("KeyD")) run.lane = Math.min(2, run.lane + 1), keys.delete("ArrowRight"), keys.delete("KeyD");
      if (keys.has("Digit1")) choose(0);
      if (keys.has("Digit2")) choose(1);
      if (keys.has("Digit3")) choose(2);
      if (run.time >= run.limit) resolve(false);
    } else if (run.phase === "feedback") {
      run.time += dt;
      if (run.time > (run.ok ? 0.65 : 1.1)) advance();
    }
    paint();
    raf = requestAnimationFrame(frame);
  }

  function onKey(event) {
    if (["ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "Space" || event.code === "Escape") {
      if (run.phase === "fly") run.phase = "pause";
      else if (run.phase === "pause") run.phase = "fly";
      return;
    }
    if (!event.repeat) keys.add(event.code);
  }
  function onUp(event) { keys.delete(event.code); }
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onUp);
  pause.addEventListener("click", () => {
    if (run.phase === "fly" || run.phase === "count") run.phase = "pause";
    else if (run.phase === "pause") run.phase = "fly";
  });

  function cleanup() {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onUp);
    window.removeEventListener("resize", fit);
  }
  state.cleanup = cleanup;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function choose(lane) {
  keys.delete("Digit1");
  keys.delete("Digit2");
  keys.delete("Digit3");
  const run = state.run;
  if (!run || run.phase === "feedback" || run.phase === "coach" || run.phase === "pause" || run.phase === "count") return;
  run.lane = lane;
  resolve(true);
}

function resolve() {
  const run = state.run;
  if (run.phase !== "fly") return;
  const question = run.deck[run.index];
  const ok = run.lane === question.lane;
  run.ok = ok;
  run.phase = "feedback";
  run.time = 0;
  if (ok) {
    run.combo += 1;
    run.maxCombo = Math.max(run.maxCombo, run.combo);
    const gain = 3 + Math.min(run.combo, 5);
    run.crystals += gain;
    run.correct += 1;
    if (run.combo % 5 === 0 && run.shields < run.maxShields) run.shields += 1;
    run.feedback = run.combo % 5 === 0 && run.shields ? `¡Correcto! +${gain}` : `+${gain}`;
    beep("ok");
  } else {
    run.combo = 0;
    run.shields -= 1;
    run.wrong += 1;
    run.missed.push({ prompt: question.prompt, answer: question.answer, picked: question.choices[run.lane] });
    run.feedback = `Casi. Era ${question.answer}`;
    beep("bad");
  }
}

function advance() {
  const run = state.run;
  if (run.shields <= 0) return finish(false);
  if (run.index >= run.deck.length - 1) return finish(true);
  run.index += 1;
  run.phase = "fly";
  run.time = 0;
  run.limit = gateSeconds(state.save.difficulty, Math.min(run.index, 8));
  run.lane = 1;
}

function finish(won) {
  const run = state.run;
  if (state.cleanup) state.cleanup();
  let stars = 0;
  if (won) stars = run.wrong === 0 ? 3 : run.wrong <= 2 ? 2 : 1;
  const bonus = won && run.wrong === 0 ? 12 : 0;
  const gained = run.crystals + bonus;
  const prev = (state.save.worlds[run.world.id] && state.save.worlds[run.world.id].stars) || 0;
  const worlds = { ...state.save.worlds, [run.world.id]: { stars: Math.max(prev, stars) } };
  state.save = {
    ...state.save,
    crystals: state.save.crystals + gained,
    worlds,
    tutorial: false,
    bestRush: run.world.id === "relampago" ? Math.max(state.save.bestRush, gained) : state.save.bestRush,
  };
  writeSave(state.save);
  if (won) beep("win");
  state.result = { won, stars, gained, correct: run.correct, wrong: run.wrong, maxCombo: run.maxCombo, missed: run.missed.slice(0, 4), world: run.world };
  showResult();
}

function showResult() {
  state.screen = "result";
  const result = state.result;
  const title = !result.won ? "Hay que reparar la nave" : result.stars === 3 ? "¡Misión perfecta!" : result.stars === 2 ? "¡Buen vuelo!" : "Misión cumplida";
  const index = WORLDS.findIndex((item) => item.id === result.world.id);
  const next = index >= 0 ? WORLDS[index + 1] : null;
  mount(h("main", { class: "sky" }, [
    h("section", { class: "stage center" }, [
      h("p", { class: "ops", text: result.world.name }),
      h("h1", { text: title }),
      h("p", { class: "word word-b", text: "★★★☆☆☆".slice(3 - result.stars, 6 - result.stars) }),
      h("p", { class: "lead", text: result.won
        ? `Acertaste ${result.correct}. Cristales nuevos: ${result.gained}.`
        : "Se acabaron los escudos. Revisa la operación y despega otra vez." }),
      result.maxCombo >= 2 ? h("p", { class: "ops", text: `Mejor racha ×${result.maxCombo}` }) : null,
      result.missed.length ? h("div", { class: "panel" }, [
        h("p", { class: "ops", text: "Para la próxima" }),
        ...result.missed.map((miss) => h("p", { class: "sub", text: `${miss.prompt} = ${miss.answer}` })),
      ]) : null,
      h("div", { class: "gap" }),
      h("button", { class: "btn", type: "button", text: "Otra vez", onclick: () => launch(result.world.id) }),
      next ? h("button", { class: "ghost", type: "button", text: "Siguiente mundo", onclick: () => launch(next.id) }) : null,
      h("button", { class: "ghost", type: "button", text: "Volver al mapa", onclick: showMap }),
    ]),
  ]));
}

window.__mision = { solve, makeDeck, WORLDS, RUSH };
showLaunch();
