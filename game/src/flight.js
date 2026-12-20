// Flight model: throttle, bank, pitch, crosswind, fuel, hull and the
// warming medicine crate. Deliberately readable — every number on the
// HUD comes from here.

import { SORTIES, baseMods } from "./config.js";
import { buildWorld } from "./world.js";

export function newCampaign() {
  return {
    screen: "title",
    sortieIndex: 0,
    mods: baseMods(),
    refitsTaken: [],
    feats: new Set(),
    totalScore: 0,
    completed: 0,
    bestScore: Number(localStorageSafe("dawn-current-best") || 0),
    message: "",
    messageUntil: 0,
  };
}

function localStorageSafe(key) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
export function saveBest(score) {
  try { window.localStorage.setItem("dawn-current-best", String(score)); } catch { /* offline file play */ }
}

export function startSortie(campaign) {
  const sortie = SORTIES[campaign.sortieIndex];
  const routeLength = sortie.objectives[sortie.objectives.length - 1].at + 900;
  const hullMax = 100 + campaign.mods.hullBonus;
  return {
    sortie,
    world: buildWorld(campaign.sortieIndex, routeLength),
    routeLength,
    dist: 0,
    x: 0,
    alt: 280,
    speed: 118,
    throttle: 0.62,
    bank: 0,
    pitch: 0,
    heading: 42 + campaign.sortieIndex * 37,
    fuel: sortie.fuel + campaign.mods.fuelBonus,
    fuelMax: sortie.fuel + campaign.mods.fuelBonus,
    hull: hullMax,
    hullMax,
    cargoTemp: 2.0,
    score: 0,
    time: 0,
    objectiveIndex: 0,
    results: [],
    ringsHit: 0,
    drops: [],
    recorder: [],
    recordTimer: 0,
    alarmTimer: 0,
    spray: [],
    crate: null,
    finished: null,
    paused: false,
    shake: 0,
    banner: sortie.name,
    bannerUntil: 3.2,
  };
}

export function currentObjective(flight) {
  return flight.sortie.objectives[flight.objectiveIndex] || null;
}

function say(campaign, flight, text) {
  flight.banner = text;
  flight.bannerUntil = flight.time + 2.4;
  campaign.message = text;
}

// One simulation step. input: {bank, pitch, throttleDelta, drop}
export function stepFlight(campaign, flight, input, dt) {
  if (flight.finished || flight.paused) return;
  const mods = campaign.mods;
  const sortie = flight.sortie;
  flight.time += dt;

  // Controls answer at every speed, softer when slow (stall mush).
  const authority = Math.min(1, 0.45 + flight.speed / 190);
  flight.bank += (input.bank * 0.85 - flight.bank) * Math.min(1, dt * 4.2 * authority);
  flight.pitch += (input.pitch - flight.pitch) * Math.min(1, dt * 3.6 * mods.pitchRate * authority);
  flight.throttle = clamp(flight.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  // Speed chases throttle; climbing bleeds it, diving gains it.
  const targetSpeed = (46 + flight.throttle * 168) * mods.topSpeed - flight.pitch * 34;
  flight.speed += (targetSpeed - flight.speed) * Math.min(1, dt * 0.75);
  flight.speed = clamp(flight.speed, 28, 258 * mods.topSpeed);

  // Crosswind plus bank drift; heading wanders with the bank.
  const gust = sortie.monsoon ? Math.sin(flight.time * 0.9) * 16 * sortie.monsoon : 0;
  flight.x += (flight.bank * 235 * mods.turnRate + (sortie.wind + gust) * mods.windGrip) * dt;
  flight.x = clamp(flight.x, -640, 640);
  flight.heading = (flight.heading + flight.bank * 16 * dt + 360) % 360;

  const climb = flight.pitch * 118 * authority - Math.max(0, 78 - flight.speed) * 0.9;
  flight.alt += climb * dt;
  flight.alt = clamp(flight.alt, 0, 860);
  flight.dist += flight.speed * dt * 1.25;

  // Fuel and the cold chain: the two clocks of every sortie.
  flight.fuel -= dt * (0.55 + flight.throttle * 1.5) * mods.burnRate;
  const warmRate = (0.055 + sortie.monsoon * 0.035 + Math.max(0, flight.alt - 480) / 9000) * mods.cargoRate;
  flight.cargoTemp += warmRate * dt;
  if (flight.cargoTemp > sortie.cargoLimit - 1.2) {
    flight.alarmTimer -= dt;
    if (flight.alarmTimer <= 0) { flight.alarmTimer = 1.1; flight.alarmPulse = true; }
  }

  // Flight recorder for the debrief graph.
  flight.recordTimer -= dt;
  if (flight.recordTimer <= 0) {
    flight.recordTimer = 0.5;
    flight.recorder.push({ t: flight.time, alt: flight.alt, speed: flight.speed });
  }

  // Spray particles when skimming the sea.
  if (flight.alt < 46 && flight.speed > 80) {
    for (let i = 0; i < 3; i++) {
      flight.spray.push({ x: (Math.random() - 0.5) * 320, y: 0, vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130, life: 0.55 });
    }
  }
  flight.spray = flight.spray.filter((p) => (p.life -= dt) > 0);
  for (const p of flight.spray) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 320 * dt; }

  // Crate under its chute after a drop.
  if (flight.crate) {
    flight.crate.alt -= 95 * dt;
    flight.crate.x += (sortie.wind * 0.35) * dt;
    if (flight.crate.alt <= 0) {
      const miss = Math.abs(flight.crate.x - flight.crate.targetX);
      const pts = Math.max(0, Math.round(420 - miss * 1.6));
      flight.score += pts;
      flight.drops.push(miss);
      say(campaign, flight, miss < 40 ? `Crate on the raft! +${pts}` : `Crate splashed ${Math.round(miss)} m out  +${pts}`);
      flight.crate = null;
      flight.dropSplash = true;
    }
  }

  // Objectives resolve as the plane crosses their distance.
  const obj = currentObjective(flight);
  if (obj && flight.dist >= obj.at) resolveObjective(campaign, flight, obj, input);
  else if (obj && obj.type === "drop" && input.drop && flight.dist > obj.at - 620 && !flight.crate) {
    flight.crate = { x: flight.x, alt: flight.alt, targetX: obj.x };
    say(campaign, flight, "Crate away!");
    flight.dropReleased = true;
  }

  // Failure states, each with a readable cause.
  if (flight.fuel <= 0 && flight.alt > 8) return finish(campaign, flight, false, "The tank ran dry over the reef.");
  if (flight.cargoTemp >= sortie.cargoLimit) return finish(campaign, flight, false, "The cold chain broke — the crate warmed past its limit.");
  if (flight.hull <= 0) return finish(campaign, flight, false, "The hull gave up. The sea keeps the crate.");
  if (flight.alt <= 1 && flight.speed > 150) {
    flight.hull -= 26;
    flight.shake = 0.7;
    flight.alt = 26;
    say(campaign, flight, "Hard skip off the water! Hull damaged.");
    flight.hardSkip = true;
  }
}

function resolveObjective(campaign, flight, obj, input) {
  const mods = campaign.mods;
  let hit = false;
  let pts = 0;
  let note = "";
  if (obj.type === "ring") {
    const dx = flight.x - obj.x;
    const dy = flight.alt - obj.alt;
    const miss = Math.hypot(dx, dy);
    hit = miss <= obj.r * mods.ringGrace;
    pts = hit ? Math.round(300 + (1 - miss / (obj.r * mods.ringGrace)) * 260) : 0;
    note = hit ? `${obj.label} threaded  +${pts}` : `${obj.label} missed`;
    if (hit) { flight.ringsHit++; flight.ringChime = true; }
  } else if (obj.type === "drop") {
    if (!flight.crate && flight.drops.length === flight.results.filter((r) => r.type === "drop").length) {
      // Never released: the crate rides home, no points.
      note = "Crate never released";
      hit = false;
    } else {
      hit = true;
      note = "Crate delivered";
    }
  } else if (obj.type === "land") {
    const laneHalf = obj.r * mods.laneGrace;
    const aligned = Math.abs(flight.x - obj.x) <= laneHalf;
    const gentle = flight.speed <= 132 + mods.touchSoft;
    const low = flight.alt <= 64;
    if (aligned && low) {
      hit = true;
      const softness = clamp(1 - Math.abs(flight.speed - 88) / 90, 0, 1);
      const centring = clamp(1 - Math.abs(flight.x - obj.x) / laneHalf, 0, 1);
      pts = Math.round(320 + softness * 330 + centring * 220);
      flight.landingGrade = pts >= 780 ? "S" : pts >= 640 ? "A" : pts >= 500 ? "B" : "C";
      if (!gentle) { flight.hull -= 18; flight.shake = 0.8; note = `Fast touchdown — hull bent  +${pts}`; }
      else note = `Water landing grade ${flight.landingGrade}  +${pts}`;
      flight.splashNow = true;
    } else {
      note = aligned ? "Too high over the lane — go around failed" : "Missed the water lane";
      flight.hull -= 12;
      flight.shake = 0.6;
    }
  }
  flight.score += pts;
  flight.results.push({ type: obj.type, label: obj.label, hit, pts });
  say(campaign, flight, note);
  flight.objectiveIndex++;

  if (obj.type === "land") {
    const delivered = flight.results.some((r) => r.type === "drop" && r.hit) || !flight.sortie.objectives.some((o) => o.type === "drop");
    finish(campaign, flight, hit && delivered, hit ? "Delivered before the cold chain broke." : "The lane slipped past in the spray.");
  }
}

function finish(campaign, flight, won, reason) {
  if (flight.finished) return;
  const bonus = won ? Math.round(Math.max(0, flight.fuel) * 6 + flight.hull * 4 + Math.max(0, flight.sortie.cargoLimit - flight.cargoTemp) * 60) : 0;
  flight.score += bonus;
  flight.finished = { won, reason, bonus };
  flight.grade = !won ? "—" : flight.score >= 3400 ? "S" : flight.score >= 2700 ? "A" : flight.score >= 2000 ? "B" : "C";
}

export function awardFeats(campaign, flight) {
  const fresh = [];
  const add = (id) => { if (!campaign.feats.has(id)) { campaign.feats.add(id); fresh.push(id); } };
  if (flight.ringsHit >= 4) add("thread");
  if (flight.drops.some((m) => m <= 25)) add("bullseye");
  if (flight.landingGrade === "S") add("greased");
  if (flight.finished?.won && flight.fuel >= 35) add("frugal");
  if (flight.finished?.won && flight.hull >= flight.hullMax) add("untouched");
  if (flight.finished?.won && flight.cargoTemp < 4) add("cold");
  if (flight.finished?.won && flight.time < 75) add("swift");
  if (flight.finished?.won && Math.abs(flight.sortie.wind) >= 24) add("crab");
  if (flight.finished?.won && flight.sortie.monsoon >= 1) add("band");
  if (flight.results.length && flight.results.every((r) => r.hit)) add("perfect");
  if (campaign.completed >= 3) add("veteran");
  if (campaign.completed >= 6) add("saviour");
  return fresh;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
