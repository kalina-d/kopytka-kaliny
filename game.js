"use strict";

const $ = selector => document.querySelector(selector);
const horses = {
  malina: "Malinka", blekit: "Błękitek", listek: "Listek",
  fiolek: "Fiołek", kasztan: "Kasztanek", slonko: "Słonko"
};
const foods = [
  ["woda", "Woda w wiadrze", 1],
  ["jablko", "Jabłko", 5],
  ["siano", "Siano", 10],
  ["cukier", "Kostki cukru", 5],
  ["winogrona", "Winogrona", 10]
];
const dialog = $("dialog");
const player = $("#player");
const horse = $("#horse");
const held = new Map();
const stable = Object.fromEntries(Object.keys(horses).map(id => [id, {wins: 0, grapes: false}]));
const switchPrice = 50;
let selected = null;
let paused = false;
let carrots = 0;
let score = 0;
let x = 120;
let lane = 1;
let jump = 0;
let notice = "";
let remaining = 0;
const gates = [];
const duration = 1;
let jumpRange = 0;

function refreshHorse() {
  const {wins, grapes} = stable[selected];
  $("#energy").textContent = `${horses[selected]} · ${wins}/10 udanych skoków od karmienia` +
    (wins === 10 ? " · Nakarm w sklepie!" : grapes ? " · 🍇 Skok ×2" : "");
  for (const gate of gates) {
    const zone = gate.el.querySelector(".zone");
    zone.style.width = `${(grapes ? 180 : 90) / 11}cqw`;
    zone.style.left = `${(grapes ? -300 : -150) / 11}cqw`;
  }
}

function choose(id) {
  selected = id;
  horse.src = `img/${id}.png`;
  horse.alt = horses[id];
  for (const button of $("#stable").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", button.value === id);
    button.querySelector(".price").innerHTML = `${switchPrice} <img src="img/marchew.png" alt="marchewek">`;
  }
  document.body.classList.remove("choosing");
  refreshHorse();
  if (!paused) update(0);
}

for (const [id, name] of Object.entries(horses)) {
  const button = document.createElement("button");
  button.value = id;
  button.innerHTML = `<img src="img/${id}.png" alt=""><span class="trough" aria-hidden="true"></span>
    <span class="name">${name}</span><span class="price">Gratis</span>
    <span class="current">✓ Twój</span>`;
  button.onclick = () => {
    if (button.disabled || selected === id) return;
    if (selected) carrots -= switchPrice;
    remaining = 0;
    choose(id);
    wallet();
  };
  $("#stable").append(button);
}

function wallet() {
  for (const button of $("#stable").querySelectorAll("button")) {
    button.disabled = selected !== null && button.value !== selected && (carrots < switchPrice || jump > 0);
  }
  for (const el of document.querySelectorAll(".balance")) el.textContent = carrots;
  $("#score b").textContent = score;
  for (const button of document.querySelectorAll("[data-price]")) {
    button.disabled = carrots < Number(button.dataset.price);
  }
}

for (const [id, name, price] of foods) {
  const row = document.createElement("div");
  row.innerHTML = `<img src="img/${id}.png" alt=""><span>${name} (<b>0</b>)</span>
    <button data-price="${price}">Kup · ${price} 🥕</button><button disabled>${id === "woda" ? "Napój" : "Nakarm"}</button>`;
  const [buy, feed] = row.querySelectorAll("button");
  let count = 0;
  buy.onclick = () => {
    if (carrots < price) return;
    carrots -= price;
    row.querySelector("b").textContent = ++count;
    feed.disabled = false;
    $("#message").textContent = `W koszyku: ${name.toLowerCase()}!`;
    wallet();
  };
  feed.onclick = () => {
    if (!count) return;
    row.querySelector("b").textContent = --count;
    feed.disabled = !count;
    stable[selected].wins = 0;
    stable[selected].grapes = id === "winogrona";
    refreshHorse();
    $("#message").textContent = id === "woda" ? `${horses[selected]} pije wodę z wiadra!` :
      `${horses[selected]} chrupie: ${name.toLowerCase()}. ` +
      (stable[selected].grapes ? "Skok ×2!" : "Mniam! ♥");
  };
  $("#foods").append(row);
}
wallet();
$("#shop").onclick = () => {
  held.clear();
  $("#message").textContent = `Karmisz konika: ${horses[selected]} (${stable[selected].wins}/10)`;
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();

function addGate(at, track) {
  const el = document.createElement("div");
  el.className = "gate";
  el.innerHTML = '<div class="zone">↗</div><i class="post"></i><i class="post"></i><i class="rail"></i><i class="rail"></i>';
  el.style.top = `${(280 + track * 90) / 5.1}%`;
  el.style.zIndex = track * 2 + 1;
  $("#course").append(el);
  gates.push({at, track, el});
}
addGate(510, 1);
addGate(945, 0);

function press(key, action) {
  if (!selected || paused) return;
  held.set(key, action);
  if (jump || stable[selected].wins === 10) return;
  if (action === "jump") {
    jump = duration;
    jumpRange = stable[selected].grapes ? 420 : 210;
    wallet();
    remaining = 0;
  }
  if (action === "up" || action === "down") {
    lane = Math.max(0, Math.min(2, lane + (action === "up" ? -1 : 1)));
    remaining = 0;
  }
}

const keys = {
  ArrowLeft:"left", ArrowRight:"right", ArrowUp:"up", ArrowDown:"down",
  KeyA:"left", KeyD:"right", KeyW:"up", KeyS:"down", Space:"jump"
};
window.addEventListener("keydown", event => {
  if (!selected || dialog.open || !keys[event.code] || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (!event.repeat) press(event.code, keys[event.code]);
});
window.addEventListener("keyup", event => held.delete(event.code));
window.addEventListener("blur", () => held.clear());
const controls = document.querySelectorAll("[data-action]");
const pause = $("#pause");
pause.onclick = () => {
  paused = !paused;
  held.clear();
  for (const button of controls) {
    button.disabled = paused;
    button.classList.remove("pressed");
  }
  pause.setAttribute("aria-label", paused ? "Wio – kontynuuj grę" : "Prrr – pauza");
  pause.innerHTML = paused ? "▶ <span>Wio</span>" : "Ⅱ <span>Prrr</span>";
  if (paused) $("#hint").textContent = "Pauza";
  else update(0);
};
for (const button of controls) {
  button.onpointerdown = event => {
    if (event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    press(event.pointerId, button.dataset.action);
  };
  button.onlostpointercapture = event => held.delete(event.pointerId);
  button.onclick = event => {
    if (event.detail === 0) {
      press("keyboard", button.dataset.action);
      held.delete("keyboard");
    }
  };
}

function update(dt) {
  const actions = [...held.values()];
  for (const button of controls) button.classList.toggle("pressed", actions.includes(button.dataset.action));
  const state = stable[selected];
  const speed = state.wins === 10 ? 0 : actions.includes("left") ? -180 : actions.includes("right") ? 300 : 160;
  const gate = gates[0];
  const previous = x;
  const flying = Math.min(jump, dt);
  x = Math.max(75, gate.at - 825, x + jumpRange * flying / duration + speed * (dt - flying));
  jump -= flying;
  if (flying && !jump) wallet();
  const height = 135 * Math.sin(Math.PI * jump / duration);
  remaining -= dt;

  if (previous < gate.at && x >= gate.at) {
    if (lane === gate.track && height >= 78) {
      carrots += 5;
      score++;
      state.wins++;
      wallet();
      notice = "Brawo! +5 🥕";
    } else {
      notice = lane !== gate.track ? "Inny tor! Celuj w żółte pole" : "Skocz w żółtym polu!";
    }
    remaining = .85;
    gate.el.remove();
    gates.shift();
    const last = gates[gates.length - 1];
    addGate(last.at + 580, (last.track + 1 + Math.floor(Math.random() * 2)) % 3);
    refreshHorse();
  }

  const camera = Math.max(0, x - 240);
  for (const item of gates) item.el.style.left = `${(item.at - camera) / 11}%`;
  player.style.left = `${(x - camera) / 11}%`;
  player.style.top = `${(280 + lane * 90) / 5.1}%`;
  player.style.zIndex = lane * 2 + 2;
  const bounce = speed ? Math.abs(Math.sin(x / 21)) * 7 : 0;
  const tilt = jump ? 15 * Math.sin(2 * Math.PI * jump / duration) : bounce - 3;
  horse.style.transform = `translateY(-${(height || bounce) / 11}cqw) rotate(${tilt}deg)`;
  const next = gates[0];
  const distance = (next.at - x) / (state.grapes ? 2 : 1);
  let hint = "Galop →";
  if (lane !== next.track) hint = lane > next.track ? "↑ Wyżej" : "↓ Niżej";
  else if (jump) hint = "W locie!";
  else if (distance <= 150 && distance >= 60) hint = "Teraz skok!";
  const text = state.wins === 10 && !jump ? "Głodny! Otwórz sklep" : remaining > 0 ? notice : hint;
  if ($("#hint").textContent !== text) $("#hint").textContent = text;
}

let lastTime = performance.now();
function frame(time) {
  if (selected && !paused && !dialog.open) update(Math.max(0, Math.min(.04, (time - lastTime) / 1000)));
  lastTime = time;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
