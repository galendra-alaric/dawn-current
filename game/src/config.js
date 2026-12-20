// DAWN CURRENT — sortie, refit and feat data.
// Six medicine sorties across a fictional coral archipelago at dawn.
// Every objective is data: ring (fly through), drop (release the crate
// over the buoy raft with Space), land (touch down on the lit water lane).

export const SORTIES = [
  {
    name: "First Light to Tern Cay",
    brief: "Insulin for the clinic on Tern Cay. Calm sea, wide rings.",
    weather: "calm", wind: 0, monsoon: 0, fuel: 100, cargoLimit: 9,
    objectives: [
      { type: "ring", at: 900, x: 0, alt: 260, r: 95, label: "Dawn ring" },
      { type: "ring", at: 2100, x: -140, alt: 320, r: 90, label: "Reef ring" },
      { type: "ring", at: 3300, x: 150, alt: 240, r: 90, label: "Lagoon ring" },
      { type: "drop", at: 4600, x: 0, alt: 300, r: 150, label: "Clinic raft" },
      { type: "land", at: 5900, x: 0, alt: 0, r: 120, label: "Tern Cay water lane" },
    ],
  },
  {
    name: "Crosswind at Saffron Shoal",
    brief: "A crosswind pushes you off the line. Crab into it, drop low.",
    weather: "breeze", wind: 26, monsoon: 0, fuel: 95, cargoLimit: 8.5,
    objectives: [
      { type: "ring", at: 900, x: 120, alt: 300, r: 85, label: "Shoal ring" },
      { type: "ring", at: 2000, x: -180, alt: 380, r: 82, label: "High ring" },
      { type: "drop", at: 3200, x: 60, alt: 280, r: 135, label: "Fishing raft" },
      { type: "ring", at: 4400, x: -120, alt: 260, r: 82, label: "Channel ring" },
      { type: "land", at: 5700, x: 0, alt: 0, r: 110, label: "Saffron water lane" },
    ],
  },
  {
    name: "The Lighthouse Run",
    brief: "Night-fading light, the keeper's wife needs antivenom. Follow the beam.",
    weather: "dusk", wind: -18, monsoon: 1, fuel: 92, cargoLimit: 8,
    objectives: [
      { type: "ring", at: 950, x: -150, alt: 340, r: 80, label: "Beam ring" },
      { type: "ring", at: 2150, x: 170, alt: 280, r: 80, label: "Rock ring" },
      { type: "ring", at: 3350, x: 0, alt: 420, r: 78, label: "Crown ring" },
      { type: "drop", at: 4600, x: -40, alt: 300, r: 125, label: "Keeper's raft" },
      { type: "land", at: 5950, x: 0, alt: 0, r: 105, label: "Lighthouse lane" },
    ],
  },
  {
    name: "Monsoon Band One",
    brief: "The first monsoon band is closing. Rain, gusts, a warming crate.",
    weather: "rain", wind: 44, monsoon: 1, fuel: 90, cargoLimit: 7.5,
    objectives: [
      { type: "ring", at: 900, x: 160, alt: 300, r: 78, label: "Squall ring" },
      { type: "drop", at: 2100, x: -80, alt: 260, r: 120, label: "Village raft" },
      { type: "ring", at: 3300, x: -190, alt: 360, r: 76, label: "Gust ring" },
      { type: "ring", at: 4500, x: 140, alt: 250, r: 76, label: "Low ring" },
      { type: "land", at: 5850, x: 0, alt: 0, r: 100, label: "Monsoon lane" },
    ],
  },
  {
    name: "Push or Divert",
    brief: "Fuel is tight and the band is thick. Throttle discipline saves the crate.",
    weather: "storm", wind: -52, monsoon: 2, fuel: 82, cargoLimit: 7,
    objectives: [
      { type: "ring", at: 950, x: -170, alt: 320, r: 74, label: "Storm ring" },
      { type: "ring", at: 2150, x: 190, alt: 400, r: 72, label: "Tower ring" },
      { type: "drop", at: 3400, x: 0, alt: 280, r: 112, label: "Rescue raft" },
      { type: "ring", at: 4600, x: -150, alt: 260, r: 72, label: "Spray ring" },
      { type: "land", at: 6000, x: 0, alt: 0, r: 95, label: "Divert lane" },
    ],
  },
  {
    name: "Cold Chain, Last Dawn",
    brief: "Vaccines for three islands before the cold chain breaks. Everything at once.",
    weather: "storm", wind: 58, monsoon: 2, fuel: 88, cargoLimit: 7.4,
    objectives: [
      { type: "ring", at: 900, x: 180, alt: 340, r: 72, label: "First ring" },
      { type: "drop", at: 2050, x: -100, alt: 270, r: 108, label: "Island one raft" },
      { type: "ring", at: 3200, x: -200, alt: 420, r: 70, label: "Crown ring" },
      { type: "drop", at: 4400, x: 90, alt: 280, r: 108, label: "Island two raft" },
      { type: "ring", at: 5550, x: 0, alt: 300, r: 70, label: "Final ring" },
      { type: "land", at: 6900, x: 0, alt: 0, r: 92, label: "Home water lane" },
    ],
  },
];

// Twelve hangar refits; pick one of three between sorties. Each changes
// a real flight number, never just the paint.
export const REFITS = [
  { id: "tank", name: "Long-range tank", text: "+22 fuel every sortie", apply: (m) => { m.fuelBonus += 22; } },
  { id: "cooler", name: "Deep-freeze crate", text: "Cargo warms 35% slower", apply: (m) => { m.cargoRate *= 0.65; } },
  { id: "wing", name: "Reef wing tips", text: "Bank turns bite 25% harder", apply: (m) => { m.turnRate *= 1.25; } },
  { id: "hull", name: "Reinforced hull", text: "+30 hull, gentler touchdowns", apply: (m) => { m.hullBonus += 30; m.touchSoft += 14; } },
  { id: "prop", name: "Three-blade prop", text: "+12% top speed, thirstier", apply: (m) => { m.topSpeed *= 1.12; m.burnRate *= 1.15; } },
  { id: "sails", name: "Trim tabs", text: "Crosswind pushes 40% less", apply: (m) => { m.windGrip *= 0.6; } },
  { id: "lens", name: "Ring lens", text: "Rings count 18% wider", apply: (m) => { m.ringGrace *= 1.18; } },
  { id: "chute", name: "Steerable chute", text: "Drop zones count 25% wider", apply: (m) => { m.dropGrace *= 1.25; } },
  { id: "mix", name: "Lean mixture", text: "Fuel burns 22% slower", apply: (m) => { m.burnRate *= 0.78; } },
  { id: "gyro", name: "Dawn gyro", text: "Pitch answers 30% faster", apply: (m) => { m.pitchRate *= 1.3; } },
  { id: "patch", name: "Hangar patch-up", text: "Repair 45 hull right now", apply: (m, s) => { s.hull = Math.min(s.hullMax, s.hull + 45); } },
  { id: "flares", name: "Lane flares", text: "Landing lane counts 30% wider", apply: (m) => { m.laneGrace *= 1.3; } },
];

export function baseMods() {
  return {
    fuelBonus: 0, hullBonus: 0, cargoRate: 1, turnRate: 1, topSpeed: 1,
    burnRate: 1, windGrip: 1, ringGrace: 1, dropGrace: 1, laneGrace: 1,
    pitchRate: 1, touchSoft: 0,
  };
}

// Twelve feats, checked against real flight numbers at debrief.
export const FEATS = [
  { id: "thread", name: "Thread the Dawn", text: "Pass 4 rings in one sortie" },
  { id: "bullseye", name: "Bullseye Raft", text: "Drop within 25 m of the raft" },
  { id: "greased", name: "Greased Water", text: "Land with grade S" },
  { id: "frugal", name: "Frugal Pilot", text: "Finish with 35+ fuel left" },
  { id: "untouched", name: "Untouched", text: "Finish a sortie at full hull" },
  { id: "cold", name: "Cold Hands", text: "Deliver under 4.0 °C cargo" },
  { id: "swift", name: "Swift Current", text: "Finish a sortie in under 75 s" },
  { id: "crab", name: "Crab Walker", text: "Beat a crosswind sortie" },
  { id: "band", name: "Band Runner", text: "Beat a monsoon-band sortie" },
  { id: "perfect", name: "Perfect Sortie", text: "Hit every objective in a sortie" },
  { id: "veteran", name: "Three Dawns", text: "Complete 3 sorties" },
  { id: "saviour", name: "Cold-Chain Saviour", text: "Complete all 6 sorties" },
];

export const WEATHER_SKY = {
  calm:  { top: "#2b4a7a", mid: "#e8845c", low: "#ffd9a0", sea: "#1d6f7a", seaDeep: "#124a5e", sun: "#fff3c4", cloud: "rgba(255,214,178,0.85)" },
  breeze:{ top: "#33507e", mid: "#e07a52", low: "#ffcf96", sea: "#1a6575", seaDeep: "#0f4256", sun: "#ffeeb8", cloud: "rgba(255,205,170,0.8)" },
  dusk:  { top: "#1d2c52", mid: "#b45a6e", low: "#f2a56b", sea: "#175263", seaDeep: "#0c3547", sun: "#ffd9a8", cloud: "rgba(240,180,170,0.7)" },
  rain:  { top: "#2a3a52", mid: "#7a6a72", low: "#c99a7a", sea: "#1c5566", seaDeep: "#103c4c", sun: "#e8d9b0", cloud: "rgba(120,130,150,0.9)" },
  storm: { top: "#1c2a42", mid: "#5c5468", low: "#b98a72", sea: "#174b5c", seaDeep: "#0b3040", sun: "#d9c9a0", cloud: "rgba(90,100,125,0.95)" },
};
