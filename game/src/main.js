// DAWN CURRENT — game loop, input, screen flow and the autopilot that
// play-tests sorties (also used for ?demo= screenshot states, which run
// the real simulation, never a mockup).

import { SORTIES, REFITS } from "./config.js";
import { newCampaign, startSortie, stepFlight, currentObjective, awardFeats, saveBest, clamp } from "./flight.js";
import { drawFlight, drawTitle, drawHelp, drawHangar, drawDebrief, drawEnd, W, H } from "./render.js";
import { ensureAudio, setEngine, chimeRing, chimeDrop, thud, splash, alarm, fanfare, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const demo = params.get("demo");

let campaign = newCampaign();
let flight = null;
let hangarChoices = [];
let freshFeats = [];
let buttons = [];
const keys = new Set();
let mouseSteer = null;
let dropQueued = false;
let lastTs = performance.now();
let elapsed = 0;

window.__dawn = { get campaign() { return campaign; }, get flight() { return flight; } };

function pickHangarChoices() {
  const pool = [...REFITS];
  const seed = campaign.sortieIndex * 5 + campaign.refitsTaken.length * 3;
  hangarChoices = [0, 1, 2].map((i) => pool[(seed + i * 4) % pool.length]);
}

function beginSortie() {
  flight = startSortie(campaign);
  campaign.screen = "flying";
  freshFeats = [];
}

function completeSortie() {
  const won = flight.finished.won;
  if (won) {
    campaign.totalScore += flight.score;
    campaign.completed = Math.max(campaign.completed, campaign.sortieIndex + 1);
  }
  freshFeats = awardFeats(campaign, flight);
  campaign.screen = "debrief";
  setEngine(0, 0, false);
  if (won) fanfare(); else thud();
}

function handleAction(id) {
  ensureAudio();
  if (id === "start") { campaign = newCampaign(); beginSortie(); }
  else if (id === "help") campaign.screen = "help";
  else if (id === "back") campaign.screen = "title";
  else if (id.startsWith("refit-")) {
    const refit = hangarChoices[Number(id.slice(6))];
    if (refit) {
      refit.apply(campaign.mods, flight || { hull: 100, hullMax: 100 });
      campaign.refitsTaken.push(refit.id);
      beginSortie();
    }
  } else if (id === "next") {
    campaign.sortieIndex++;
    pickHangarChoices();
    campaign.screen = "hangar";
  } else if (id === "victory") {
    campaign.screen = "end";
    if (campaign.totalScore > campaign.bestScore) { campaign.bestScore = campaign.totalScore; saveBest(campaign.bestScore); }
  } else if (id === "retry") beginSortie();
  else if (id === "again") { campaign = newCampaign(); campaign.screen = "title"; }
}

// Autopilot: flies the same controls a player has — bank toward the
// objective, pitch to its altitude, throttle for the landing, drop early.
function autopilotInput() {
  const obj = currentObjective(flight);
  if (!obj) return { bank: 0, pitch: 0, throttleDelta: 0, drop: false };
  const targetX = obj.x;
  const targetAlt = obj.type === "land" ? clamp((obj.at - flight.dist) / 9, 6, 240) : obj.type === "drop" ? 270 : obj.alt;
  const bank = clamp((targetX - flight.x) / 190 - flight.bank * 0.4, -1, 1);
  const pitch = clamp((targetAlt - flight.alt) / 130, -1, 1);
  let throttleDelta = 0;
  const wantSpeed = obj.type === "land" && obj.at - flight.dist < 1500 ? 92 : 158;
  if (flight.speed < wantSpeed - 6) throttleDelta = 1;
  else if (flight.speed > wantSpeed + 6) throttleDelta = -1;
  const drop = obj.type === "drop" && flight.dist > obj.at - 330 && Math.abs(flight.x - obj.x) < 120;
  return { bank, pitch, throttleDelta, drop };
}

function playerInput() {
  let bank = 0, pitch = 0, throttleDelta = 0;
  if (keys.has("arrowleft") || keys.has("a")) bank -= 1;
  if (keys.has("arrowright") || keys.has("d")) bank += 1;
  if (keys.has("arrowup")) pitch += 1;
  if (keys.has("arrowdown")) pitch -= 1;
  if (keys.has("w")) throttleDelta += 1;
  if (keys.has("s")) throttleDelta -= 1;
  if (mouseSteer && bank === 0 && pitch === 0) {
    bank = clamp((mouseSteer.x - W / 2) / 340, -1, 1);
    pitch = clamp((H / 2 - 60 - mouseSteer.y) / 260, -1, 1);
  }
  const drop = dropQueued;
  dropQueued = false;
  return { bank, pitch, throttleDelta, drop };
}

function consumeFlightEvents() {
  if (!flight) return;
  if (flight.ringChime) { flight.ringChime = false; chimeRing(); }
  if (flight.dropReleased) { flight.dropReleased = false; chimeDrop(); }
  if (flight.dropSplash) { flight.dropSplash = false; splash(); }
  if (flight.splashNow) { flight.splashNow = false; splash(); }
  if (flight.hardSkip) { flight.hardSkip = false; thud(); }
  if (flight.alarmPulse) { flight.alarmPulse = false; alarm(); }
  if (flight.shake > 0) flight.shake = Math.max(0, flight.shake - 0.016);
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  elapsed += dt;
  buttons = [];

  if (campaign.screen === "flying" && flight) {
    const input = demo === "ring" || demo === "storm" || demo === "auto" ? autopilotInput() : playerInput();
    stepFlight(campaign, flight, input, dt);
    consumeFlightEvents();
    setEngine(flight.throttle, flight.speed, !flight.finished);
    drawFlight(ctx, campaign, flight, elapsed);
    if (flight.finished) completeSortie();
  } else if (campaign.screen === "title") {
    drawTitle(ctx, campaign, buttons, elapsed);
  } else if (campaign.screen === "help") {
    drawHelp(ctx, buttons, elapsed);
  } else if (campaign.screen === "hangar") {
    drawHangar(ctx, campaign, hangarChoices, buttons, elapsed);
  } else if (campaign.screen === "debrief" && flight) {
    drawDebrief(ctx, campaign, flight, freshFeats, buttons, elapsed);
  } else if (campaign.screen === "end") {
    drawEnd(ctx, campaign, buttons, elapsed);
  }
  requestAnimationFrame(frame);
}

// Demo states for screenshots: each runs the real game. "debrief"
// fast-forwards a full autopilot sortie through stepFlight.
function setupDemo() {
  if (!demo) return;
  if (demo === "ring") {
    campaign.sortieIndex = 0;
    beginSortie();
    for (let i = 0; i < 60 * 8.6; i++) stepFlight(campaign, flight, autopilotInput(), 1 / 60);
  } else if (demo === "storm") {
    campaign.sortieIndex = 4;
    campaign.totalScore = 5120;
    beginSortie();
    flight.objectiveIndex = 4; // final landing objective
    flight.results = flight.sortie.objectives.slice(0, 4).map((o) => ({ type: o.type, label: o.label, hit: true, pts: 400 }));
    flight.ringsHit = 3;
    flight.dist = flight.sortie.objectives[4].at - 1320;
    flight.alt = 155;
    flight.speed = 104;
    flight.throttle = 0.34;
    for (let i = 0; i < 60 * 3; i++) stepFlight(campaign, flight, autopilotInput(), 1 / 60);
  } else if (demo === "hangar") {
    campaign.sortieIndex = 2;
    campaign.totalScore = 4380;
    campaign.refitsTaken = ["tank", "cooler"];
    campaign.feats = new Set(["thread", "bullseye", "crab"]);
    flight = startSortie(campaign);
    pickHangarChoices();
    campaign.screen = "hangar";
  } else if (demo === "debrief") {
    campaign.sortieIndex = 0;
    beginSortie();
    for (let i = 0; i < 60 * 240 && !flight.finished; i++) stepFlight(campaign, flight, autopilotInput(), 1 / 60);
    completeSortie();
  } else if (demo === "end") {
    campaign.totalScore = 12840;
    campaign.bestScore = 11200;
    campaign.refitsTaken = ["tank", "cooler", "wing", "hull", "lens"];
    campaign.feats = new Set(["thread", "bullseye", "greased", "cold", "crab", "band", "perfect", "veteran", "saviour"]);
    campaign.screen = "end";
  }
}

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) e.preventDefault();
  ensureAudio();
  if (key === " ") dropQueued = true;
  if (key === "m") toggleMute();
  if (key === "p" && flight && campaign.screen === "flying") flight.paused = !flight.paused;
  if (key === "h" && campaign.screen === "title") campaign.screen = "help";
  if (key === "escape" && campaign.screen === "help") campaign.screen = "title";
  if (key === "enter") {
    if (campaign.screen === "title") handleAction("start");
    else if (campaign.screen === "debrief") handleAction(buttons[0]?.id || "next");
    else if (campaign.screen === "end") handleAction("again");
  }
  if (campaign.screen === "hangar" && ["1", "2", "3"].includes(key)) handleAction(`refit-${Number(key) - 1}`);
  keys.add(key);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
}
canvas.addEventListener("mousemove", (e) => { mouseSteer = canvasPos(e); });
canvas.addEventListener("mouseleave", () => { mouseSteer = null; });
canvas.addEventListener("click", (e) => {
  ensureAudio();
  const pos = canvasPos(e);
  const hit = buttons.find((b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
  if (hit) handleAction(hit.id);
  else if (campaign.screen === "flying") dropQueued = true;
});

setupDemo();
requestAnimationFrame(frame);
