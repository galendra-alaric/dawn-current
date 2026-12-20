// Deterministic archipelago: islands, lighthouse, clouds and spray are
// placed from a seeded generator so every sortie looks the same on retry
// and screenshots are reproducible.

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildWorld(sortieIndex, routeLength) {
  const rng = makeRng(20261220 + sortieIndex * 7919);
  const islands = [];
  for (let d = 500; d < routeLength + 2600; d += 620 + rng() * 700) {
    const side = rng() < 0.5 ? -1 : 1;
    islands.push({
      at: d,
      x: side * (330 + rng() * 620),
      w: 240 + rng() * 420,
      h: 46 + rng() * 120,
      palms: 3 + Math.floor(rng() * 6),
      hue: rng(),
      village: rng() < 0.45,
    });
  }
  // One near island early, so the first screenshot has recognisable land.
  islands.push({ at: 1250, x: -430, w: 520, h: 130, palms: 7, hue: 0.3, village: true });
  islands.push({ at: 2350, x: 470, w: 460, h: 105, palms: 6, hue: 0.6, village: false });
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      at: rng() * (routeLength + 3000),
      x: (rng() - 0.5) * 2600,
      alt: 520 + rng() * 520,
      w: 260 + rng() * 520,
      dark: rng(),
    });
  }
  const buoys = [];
  for (let d = 350; d < routeLength + 1200; d += 430) {
    buoys.push({ at: d, x: (rng() - 0.5) * 520, blink: rng() * 6.28 });
  }
  return { islands, clouds, buoys, lighthouseAt: 3050 + sortieIndex * 130 };
}

export function project(cam, objAt, objX, objAlt) {
  // Pseudo-3D projection: distance ahead shrinks toward the horizon,
  // lateral offset and altitude spread as objects approach.
  const dz = objAt - cam.dist;
  if (dz < -160) return null;
  const depth = Math.max(dz, 1);
  const scale = 620 / (depth + 620);
  const horizonY = 408 + cam.pitchView;
  const x = 640 + (objX - cam.x) * scale * 1.55;
  const y = horizonY + (cam.alt - objAlt) * scale * 0.92;
  return { x, y, scale, dz };
}
