// Canvas renderer: dawn sky, coral sea, islands, rings, the seaplane in
// frame, lit instruments and every screen (title, hangar, debrief, end).
// Buttons are registered into a shared array for mouse hit-testing.

import { SORTIES, REFITS, FEATS, WEATHER_SKY } from "./config.js";
import { project } from "./world.js";
import { currentObjective, clamp } from "./flight.js";

export const W = 1280;
export const H = 720;
const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = "rgba(10,26,40,0.78)") {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,205,150,0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, s, x, y, size, color = "#fff7e8", align = "left", weight = "700") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
export function button(ctx, buttons, id, x, y, w, h, label, sub = "") {
  rr(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "#ffb35c");
  grad.addColorStop(1, "#e8743c");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,240,210,0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), 21, "#2a1608", "center", "800");
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 16, 13, "#5a2c10", "center", "600");
  buttons.push({ id, x, y, w, h });
}

// ---------- scenery ----------
function drawSky(ctx, weather, time) {
  const sky = WEATHER_SKY[weather];
  const grad = ctx.createLinearGradient(0, 0, 0, 430);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 432);
  // Sun low over the water with a halo.
  const sunX = 880, sunY = 372;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 210);
  halo.addColorStop(0, "rgba(255,240,190,0.95)");
  halo.addColorStop(0.25, "rgba(255,190,110,0.5)");
  halo.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, 6.29);
  ctx.fillStyle = sky.sun;
  ctx.fill();
  // Dawn birds.
  ctx.strokeStyle = "rgba(30,30,50,0.65)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const bx = 150 + i * 62 + Math.sin(time * 0.7 + i) * 9;
    const by = 120 + (i % 3) * 26 + Math.cos(time + i * 1.7) * 5;
    const flap = Math.sin(time * 6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx, by - 6, bx + 1, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 13, by + flap);
    ctx.stroke();
  }
  return sky;
}

function drawSea(ctx, sky, cam, time) {
  const grad = ctx.createLinearGradient(0, 408, 0, H);
  grad.addColorStop(0, sky.sea);
  grad.addColorStop(1, sky.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 408 + cam.pitchView, W, H);
  // Sun glitter path.
  ctx.fillStyle = "rgba(255,205,130,0.20)";
  ctx.beginPath();
  ctx.moveTo(838, 412 + cam.pitchView);
  ctx.lineTo(926, 412 + cam.pitchView);
  ctx.lineTo(1010, H);
  ctx.lineTo(720, H);
  ctx.closePath();
  ctx.fill();
  // Perspective wave bands rushing under the plane.
  for (let i = 0; i < 15; i++) {
    const phase = ((cam.dist * 0.9 + i * 190) % 2850) / 2850;
    const y = 414 + cam.pitchView + phase * phase * 330;
    const alpha = 0.05 + phase * 0.3;
    ctx.strokeStyle = `rgba(210,245,245,${alpha})`;
    ctx.lineWidth = 1 + phase * 3.4;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 64) {
      const wy = y + Math.sin(x * 0.012 + time * 2 + i) * (2 + phase * 5);
      if (x === -40) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  // Coral patches glowing through shallow water.
  for (let i = 0; i < 9; i++) {
    const phase = ((cam.dist * 0.55 + i * 470) % 4200) / 4200;
    const y = 430 + cam.pitchView + phase * phase * 300;
    const x = ((i * 331 + 120 - cam.x * (0.2 + phase)) % 1400 + 1400) % 1400 - 60;
    ctx.fillStyle = `rgba(255,150,120,${0.05 + phase * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 60 + phase * 190, 7 + phase * 26, 0, 0, 6.29);
    ctx.fill();
  }
}

function drawIsland(ctx, p, island) {
  const w = island.w * p.scale * 1.7;
  const h = island.h * p.scale * 1.9;
  if (w < 8) return;
  // Sand rim, then green dome.
  ctx.fillStyle = "#e8c98f";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, w * 0.62, h * 0.24, 0, 0, 6.29);
  ctx.fill();
  const green = island.hue < 0.5 ? "#2e7d52" : "#3a8a4e";
  ctx.fillStyle = green;
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.55, p.y);
  ctx.quadraticCurveTo(p.x - w * 0.28, p.y - h, p.x, p.y - h * 1.05);
  ctx.quadraticCurveTo(p.x + w * 0.3, p.y - h * 0.9, p.x + w * 0.55, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,190,120,0.35)";
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - h * 1.05);
  ctx.quadraticCurveTo(p.x + w * 0.3, p.y - h * 0.9, p.x + w * 0.55, p.y);
  ctx.lineTo(p.x + w * 0.1, p.y);
  ctx.closePath();
  ctx.fill();
  // Palms.
  ctx.strokeStyle = "#1e5638";
  ctx.lineWidth = Math.max(1, 3.2 * p.scale);
  for (let i = 0; i < island.palms; i++) {
    const px = p.x + (i / Math.max(1, island.palms - 1) - 0.5) * w * 0.72;
    const py = p.y - h * (0.55 + 0.3 * Math.sin(i * 2.3));
    const ph = h * 0.42;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + ph * 0.16, py - ph * 0.6, px + ph * 0.3, py - ph);
    ctx.stroke();
    for (let f = 0; f < 5; f++) {
      const a = -2.6 + f * 0.62;
      ctx.beginPath();
      ctx.moveTo(px + ph * 0.3, py - ph);
      ctx.quadraticCurveTo(px + ph * 0.3 + Math.cos(a) * ph * 0.4, py - ph + Math.sin(a) * ph * 0.34,
        px + ph * 0.3 + Math.cos(a) * ph * 0.62, py - ph + Math.sin(a) * ph * 0.34 + ph * 0.22);
      ctx.stroke();
    }
  }
  // Village huts with lit windows.
  if (island.village && p.scale > 0.14) {
    for (let i = 0; i < 4; i++) {
      const hx = p.x - w * 0.3 + i * w * 0.19;
      const hy = p.y - h * 0.16;
      const hw = w * 0.11, hh = h * 0.3;
      ctx.fillStyle = "#f4e3c2";
      ctx.fillRect(hx, hy - hh, hw, hh);
      ctx.fillStyle = "#a34a2e";
      ctx.beginPath();
      ctx.moveTo(hx - 3, hy - hh);
      ctx.lineTo(hx + hw / 2, hy - hh * 1.55);
      ctx.lineTo(hx + hw + 3, hy - hh);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd76a";
      ctx.fillRect(hx + hw * 0.32, hy - hh * 0.62, hw * 0.3, hh * 0.34);
    }
  }
}

function drawLighthouse(ctx, p, time) {
  if (!p || p.scale < 0.05) return;
  const h = 300 * p.scale;
  const w = 44 * p.scale;
  ctx.fillStyle = "#5a4a42";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, w * 2.4, h * 0.09, 0, 0, 6.29);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#d84f3a" : "#f7efe0";
    const y0 = p.y - (h / 5) * (i + 1);
    const inset = (i / 5) * w * 0.24;
    ctx.fillRect(p.x - w / 2 + inset, y0, w - inset * 2, h / 5 + 1);
  }
  ctx.fillStyle = "#2a2a3a";
  ctx.fillRect(p.x - w * 0.34, p.y - h - 16 * p.scale, w * 0.68, 18 * p.scale);
  ctx.fillStyle = "#ffe98a";
  ctx.beginPath();
  ctx.arc(p.x, p.y - h - 7 * p.scale, 7 * p.scale + 1.5, 0, 6.29);
  ctx.fill();
  // Rotating beam.
  const a = time * 0.55;
  const beam = ctx.createLinearGradient(p.x, p.y - h, p.x + Math.cos(a) * 520 * p.scale, p.y - h + Math.sin(a) * 120 * p.scale);
  beam.addColorStop(0, "rgba(255,235,160,0.5)");
  beam.addColorStop(1, "rgba(255,235,160,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - h - 8 * p.scale);
  ctx.lineTo(p.x + Math.cos(a) * 540 * p.scale, p.y - h + Math.sin(a) * 130 * p.scale - 34 * p.scale);
  ctx.lineTo(p.x + Math.cos(a) * 540 * p.scale, p.y - h + Math.sin(a) * 130 * p.scale + 34 * p.scale);
  ctx.closePath();
  ctx.fill();
}

function drawRing(ctx, p, obj, time, isCurrent) {
  const r = obj.r * p.scale * 1.9;
  if (r < 4) return;
  const pulse = 1 + Math.sin(time * 4) * 0.035;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = isCurrent ? "#ffb35c" : "rgba(140,220,255,0.8)";
  ctx.shadowBlur = isCurrent ? 26 : 10;
  ctx.strokeStyle = isCurrent ? "#ffc46b" : "rgba(160,225,255,0.75)";
  ctx.lineWidth = Math.max(2, 13 * p.scale);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 6.29);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,250,230,0.95)";
  ctx.lineWidth = Math.max(1, 3.4 * p.scale);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 6.29);
  ctx.stroke();
  // Chevrons pointing through the middle.
  if (isCurrent && r > 26) {
    ctx.fillStyle = "rgba(255,220,150,0.95)";
    for (let i = -1; i <= 1; i++) {
      const cy = i * r * 0.42;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, cy - r * 0.14);
      ctx.lineTo(r * 0.14, cy);
      ctx.lineTo(-r * 0.2, cy + r * 0.14);
      ctx.lineTo(-r * 0.08, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRaft(ctx, p, time, isCurrent) {
  const w = 300 * p.scale;
  if (w < 6) return;
  ctx.fillStyle = "#8a5a34";
  ctx.fillRect(p.x - w / 2, p.y - 6 * p.scale, w, 12 * p.scale + 2);
  ctx.fillStyle = "#a87444";
  for (let i = 0; i < 6; i++) ctx.fillRect(p.x - w / 2 + (i * w) / 6 + 1, p.y - 6 * p.scale, w / 6 - 2, 4 * p.scale + 1);
  // Red cross flag + blinking buoy lights.
  ctx.strokeStyle = "#3a3a3a";
  ctx.lineWidth = Math.max(1, 3 * p.scale);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x, p.y - 92 * p.scale);
  ctx.stroke();
  ctx.fillStyle = "#f7f2e8";
  ctx.fillRect(p.x, p.y - 92 * p.scale, 56 * p.scale, 38 * p.scale);
  ctx.fillStyle = "#d83a3a";
  ctx.fillRect(p.x + 22 * p.scale, p.y - 88 * p.scale, 12 * p.scale, 30 * p.scale);
  ctx.fillRect(p.x + 13 * p.scale, p.y - 79 * p.scale, 30 * p.scale, 12 * p.scale);
  if (isCurrent) {
    ctx.strokeStyle = `rgba(255,210,110,${0.55 + Math.sin(time * 5) * 0.35})`;
    ctx.lineWidth = Math.max(1.5, 4 * p.scale);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, w * 0.85, w * 0.2, 0, 0, 6.29);
    ctx.stroke();
  }
}

function drawLane(ctx, cam, obj, time) {
  // Lit water lane: two rows of buoys converging to the touchdown zone.
  for (let i = 0; i < 9; i++) {
    const at = obj.at - 760 + i * 110;
    for (const side of [-1, 1]) {
      const p = project(cam, at, obj.x + side * obj.r, 0);
      if (!p || p.dz < -40) continue;
      const s = Math.max(1.6, 15 * p.scale);
      ctx.fillStyle = Math.sin(time * 6 + i) > 0 ? "#ffe98a" : "#ff9a4a";
      ctx.shadowColor = "#ffca6a";
      ctx.shadowBlur = 12 * p.scale;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s, 0, 6.29);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + s * 1.2, s * 2.2, s * 0.5, 0, 0, 6.29);
      ctx.fill();
    }
  }
  const centre = project(cam, obj.at, obj.x, 0);
  if (centre && centre.dz > -60) {
    ctx.fillStyle = "rgba(255,230,170,0.30)";
    ctx.beginPath();
    ctx.ellipse(centre.x, centre.y, obj.r * centre.scale * 1.8, 26 * centre.scale + 4, 0, 0, 6.29);
    ctx.fill();
    text(ctx, "▼ TOUCHDOWN", centre.x, centre.y - 58 * centre.scale - 12, Math.max(11, 21 * centre.scale), "#ffe9b0", "center", "800");
  }
}

// ---------- the seaplane ----------
export function drawPlane(ctx, cx, cy, scale, bank, pitch, throttle, time, crateAboard) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank * 0.62);
  ctx.scale(scale, scale);
  const bob = Math.sin(time * 7) * 2.2;
  ctx.translate(0, bob - pitch * 16);

  // Wings behind fuselage, dawn-lit top surface.
  const wingGrad = ctx.createLinearGradient(-300, 0, 300, 0);
  wingGrad.addColorStop(0, "#c94f36");
  wingGrad.addColorStop(0.5, "#f07a4a");
  wingGrad.addColorStop(1, "#c94f36");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-308, 26);
  ctx.quadraticCurveTo(-190, -26, -46, -16);
  ctx.lineTo(46, -16);
  ctx.quadraticCurveTo(190, -26, 308, 26);
  ctx.quadraticCurveTo(190, 16, 52, 22);
  ctx.lineTo(-52, 22);
  ctx.quadraticCurveTo(-190, 16, -308, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd9a0";
  ctx.fillRect(-308, 20, 52, 9);
  ctx.fillRect(256, 20, 52, 9);
  // Aileron lines.
  ctx.strokeStyle = "rgba(90,30,20,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-250, 2); ctx.lineTo(-120, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(250, 2); ctx.lineTo(120, -6); ctx.stroke();

  // Tailplane.
  ctx.fillStyle = "#d85f3c";
  ctx.beginPath();
  ctx.moveTo(-118, 96);
  ctx.quadraticCurveTo(0, 74, 118, 96);
  ctx.quadraticCurveTo(60, 108, 0, 106);
  ctx.quadraticCurveTo(-60, 108, -118, 96);
  ctx.closePath();
  ctx.fill();

  // Fuselage.
  const body = ctx.createLinearGradient(-52, 0, 52, 0);
  body.addColorStop(0, "#e8e0cc");
  body.addColorStop(0.45, "#fffaf0");
  body.addColorStop(1, "#d8cbb0");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(48, -96, 50, -20);
  ctx.quadraticCurveTo(48, 70, 22, 112);
  ctx.quadraticCurveTo(0, 124, -22, 112);
  ctx.quadraticCurveTo(-48, 70, -50, -20);
  ctx.quadraticCurveTo(-48, -96, 0, -118);
  ctx.closePath();
  ctx.fill();
  // Coral cheatline.
  ctx.fillStyle = "#e8743c";
  ctx.beginPath();
  ctx.moveTo(-50, 18);
  ctx.quadraticCurveTo(0, 34, 50, 18);
  ctx.lineTo(48, 40);
  ctx.quadraticCurveTo(0, 56, -48, 40);
  ctx.closePath();
  ctx.fill();
  // Vertical fin.
  ctx.fillStyle = "#c94f36";
  ctx.beginPath();
  ctx.moveTo(-7, 58);
  ctx.lineTo(0, 6);
  ctx.lineTo(9, 58);
  ctx.quadraticCurveTo(0, 66, -7, 58);
  ctx.closePath();
  ctx.fill();
  text(ctx, "DC-6", 0, 88, 15, "#8a4a2a", "center", "800");

  // Canopy glass with dawn reflection.
  const glass = ctx.createLinearGradient(-34, -92, 34, -30);
  glass.addColorStop(0, "#bfe6f2");
  glass.addColorStop(0.55, "#4a7a96");
  glass.addColorStop(1, "#2c4a63");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.quadraticCurveTo(34, -88, 33, -44);
  ctx.quadraticCurveTo(0, -30, -33, -44);
  ctx.quadraticCurveTo(-34, -88, 0, -104);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,220,170,0.75)";
  ctx.beginPath();
  ctx.ellipse(-13, -80, 9, 20, 0.5, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "rgba(40,50,60,0.7)";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, -36); ctx.stroke();

  // Pontoons + struts.
  ctx.strokeStyle = "#6a5a48";
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 30, 46); ctx.lineTo(side * 88, 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 36, 6); ctx.lineTo(side * 88, 100); ctx.stroke();
    const pont = ctx.createLinearGradient(side * 88 - 22, 0, side * 88 + 22, 0);
    pont.addColorStop(0, "#d85f3c");
    pont.addColorStop(0.5, "#f59a5c");
    pont.addColorStop(1, "#c94f36");
    ctx.fillStyle = pont;
    ctx.beginPath();
    ctx.ellipse(side * 88, 116, 23, 52, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = "#fff3da";
    ctx.fillRect(side * 88 - 23, 96, 46, 8);
  }

  // Medicine crate slung under the belly.
  if (crateAboard) {
    ctx.fillStyle = "#f7f2e8";
    rr(ctx, -26, 66, 52, 40, 5);
    ctx.fill();
    ctx.strokeStyle = "#b09a78";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#d83a3a";
    ctx.fillRect(-5, 72, 10, 28);
    ctx.fillRect(-14, 81, 28, 10);
  }

  // Propeller blur at the nose (top of frame in chase view).
  ctx.save();
  ctx.translate(0, -122);
  ctx.fillStyle = `rgba(240,240,235,${0.10 + throttle * 0.16})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 96, 13, 0, 0, 6.29);
  ctx.fill();
  ctx.rotate(time * (14 + throttle * 30));
  ctx.fillStyle = "rgba(60,50,45,0.55)";
  ctx.fillRect(-96, -4, 192, 8);
  ctx.restore();
  ctx.fillStyle = "#3a3a42";
  ctx.beginPath();
  ctx.arc(0, -122, 9, 0, 6.29);
  ctx.fill();
  ctx.restore();
}

// ---------- instruments & HUD ----------
function gauge(ctx, x, y, r, label, value, min, max, unit) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.29);
  ctx.fillStyle = "#12242f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,205,150,0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
    const inner = i % 5 === 0 ? r * 0.74 : r * 0.84;
    ctx.strokeStyle = "#ffe9c4";
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const frac = clamp((value - min) / (max - min), 0, 1);
  const a = Math.PI * 0.78 + frac * Math.PI * 1.44;
  ctx.strokeStyle = "#ffb35c";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
  ctx.stroke();
  ctx.fillStyle = "#ffe9c4";
  ctx.beginPath(); ctx.arc(x, y, 4.4, 0, 6.29); ctx.fill();
  text(ctx, label, x, y + r * 0.44, 10.5, "#ffd9a0", "center", "800");
  text(ctx, `${Math.round(value)}${unit}`, x, y - r * 0.48, 15, "#ffffff", "center", "800");
}

function bar(ctx, x, y, w, label, frac, color, valueText) {
  text(ctx, label, x, y, 12.5, "#ffd9a0", "left", "800");
  rr(ctx, x + 64, y - 8, w, 16, 7);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  rr(ctx, x + 64, y - 8, Math.max(4, w * clamp(frac, 0, 1)), 16, 7);
  ctx.fillStyle = color;
  ctx.fill();
  text(ctx, valueText, x + 72 + w, y, 13.5, "#ffffff", "left", "800");
}

function drawInstruments(ctx, campaign, flight) {
  panel(ctx, 26, 566, 1228, 138, "rgba(8,22,34,0.86)");
  gauge(ctx, 118, 634, 54, "ALTITUDE m", flight.alt, 0, 900, "");
  gauge(ctx, 258, 634, 54, "SPEED km/h", flight.speed, 0, 280, "");
  gauge(ctx, 398, 634, 54, "HEADING °", flight.heading, 0, 360, "°");
  const tempFrac = flight.cargoTemp / flight.sortie.cargoLimit;
  bar(ctx, 492, 600, 210, "FUEL", flight.fuel / flight.fuelMax,
    flight.fuel < 18 ? "#ff6a5a" : "#7ad98a", `${Math.max(0, Math.round(flight.fuel))}`);
  bar(ctx, 492, 634, 210, "HULL", flight.hull / flight.hullMax,
    flight.hull < 30 ? "#ff6a5a" : "#6ac8e8", `${Math.max(0, Math.round(flight.hull))}`);
  bar(ctx, 492, 668, 210, "CARGO °C", tempFrac,
    tempFrac > 0.82 ? "#ff6a5a" : "#ffd76a", `${flight.cargoTemp.toFixed(1)} / ${flight.sortie.cargoLimit}`);
  // Throttle quadrant.
  text(ctx, "THROTTLE  W/S", 862, 588, 12.5, "#ffd9a0", "left", "800");
  rr(ctx, 862, 602, 210, 22, 9);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  rr(ctx, 862, 602, 210 * flight.throttle, 22, 9);
  const tg = ctx.createLinearGradient(862, 0, 1072, 0);
  tg.addColorStop(0, "#7ad98a");
  tg.addColorStop(0.75, "#ffd76a");
  tg.addColorStop(1, "#ff8a5a");
  ctx.fillStyle = tg;
  ctx.fill();
  text(ctx, `${Math.round(flight.throttle * 100)}%`, 1084, 613, 15, "#ffffff", "left", "800");
  text(ctx, "◀ ▶ bank · ▲ ▼ pitch · SPACE drop · P pause · M mute", 862, 648, 13.5, "#cfe4ee", "left", "600");
  text(ctx, `SCORE ${campaign.totalScore + flight.score}`, 862, 678, 19, "#ffe9b0", "left", "800");
  const obj = currentObjective(flight);
  if (obj) {
    const dist = Math.max(0, Math.round(obj.at - flight.dist));
    text(ctx, `▶ ${obj.label}  ${dist} m`, 1136, 678, 14.5, "#ffd9a0", "right", "800");
  }
}

function drawHudTop(ctx, campaign, flight) {
  panel(ctx, 26, 20, 560, 62);
  text(ctx, `SORTIE ${campaign.sortieIndex + 1}/6 — ${flight.sortie.name}`, 46, 42, 18, "#ffe9b0", "left", "800");
  const obj = currentObjective(flight);
  const hint = !obj ? "Sortie complete"
    : obj.type === "ring" ? `Fly through the ${obj.label.toLowerCase()}`
    : obj.type === "drop" ? "Press SPACE over the raft to drop the crate"
    : "Slow to ~90, descend onto the lit water lane";
  text(ctx, hint, 46, 66, 14.5, "#e8f2f8", "left", "600");
  // Objective pips.
  flight.sortie.objectives.forEach((o, i) => {
    const x = 640 + i * 34;
    ctx.beginPath();
    ctx.arc(x, 44, 11, 0, 6.29);
    const done = flight.results[i];
    ctx.fillStyle = done ? (done.hit ? "#7ad98a" : "#ff6a5a") : i === flight.objectiveIndex ? "#ffd76a" : "rgba(255,255,255,0.35)";
    ctx.fill();
    text(ctx, o.type === "ring" ? "◎" : o.type === "drop" ? "✚" : "≋", x, 45, 12, "#20303c", "center", "800");
  });
  // Compass strip.
  panel(ctx, 920, 20, 334, 62);
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  for (let point = 0; point < 360; point += 15) {
    let d = point - flight.heading;
    d = ((d + 540) % 360) - 180;
    if (Math.abs(d) > 62) continue;
    const x = 1087 + d * 2.55;
    const major = point % 45 === 0;
    ctx.strokeStyle = "rgba(255,233,196,0.8)";
    ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.lineTo(x, major ? 48 : 43);
    ctx.stroke();
    if (major) text(ctx, dirs[point / 45], x, 64, 14, "#ffe9b0", "center", "800");
  }
  ctx.fillStyle = "#ffb35c";
  ctx.beginPath();
  ctx.moveTo(1087, 26);
  ctx.lineTo(1079, 14);
  ctx.lineTo(1095, 14);
  ctx.closePath();
  ctx.fill();
  // Wind callout.
  if (flight.sortie.wind !== 0) {
    const dir = flight.sortie.wind > 0 ? "→" : "←";
    text(ctx, `WIND ${dir} ${Math.abs(flight.sortie.wind)}`, 1087, 100, 13, "#cfe4ee", "center", "800");
  }
}

// ---------- flying scene ----------
export function drawFlight(ctx, campaign, flight, time) {
  const cam = { dist: flight.dist, x: flight.x, alt: flight.alt, pitchView: -flight.pitch * 46 };
  const shakeX = flight.shake > 0 ? (Math.random() - 0.5) * 14 * flight.shake : 0;
  const shakeY = flight.shake > 0 ? (Math.random() - 0.5) * 10 * flight.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  const sky = drawSky(ctx, flight.sortie.weather, time);
  drawSea(ctx, sky, cam, time);

  // Far-to-near: clouds, islands, lighthouse, buoys, objectives.
  const drawables = [];
  for (const c of flight.world.clouds) {
    const p = project(cam, c.at, c.x, c.alt);
    if (p && p.dz > -300 && p.dz < 5200) drawables.push({ dz: p.dz, fn: () => {
      const w = c.w * p.scale * 1.18;
      ctx.fillStyle = sky.cloud;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(p.x + (i - 1.5) * w * 0.22, p.y + Math.sin(i * 2.1) * w * 0.05, w * (0.34 - Math.abs(i - 1.5) * 0.07), w * 0.13, 0, 0, 6.29);
        ctx.fill();
      }
      if (flight.sortie.monsoon) {
        ctx.fillStyle = "rgba(70,80,105,0.55)";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + w * 0.06, w * 0.5, w * 0.12, 0, 0, 6.29);
        ctx.fill();
      }
    } });
  }
  for (const isl of flight.world.islands) {
    const p = project(cam, isl.at, isl.x, 0);
    if (p && p.dz > -500 && p.dz < 5600) drawables.push({ dz: p.dz, fn: () => drawIsland(ctx, p, isl) });
  }
  const lh = project(cam, flight.world.lighthouseAt, -560, 0);
  if (lh && lh.dz > -400 && lh.dz < 5600) drawables.push({ dz: lh.dz, fn: () => drawLighthouse(ctx, lh, time) });
  for (const b of flight.world.buoys) {
    const p = project(cam, b.at, b.x, 0);
    if (p && p.dz > 0 && p.dz < 2600) drawables.push({ dz: p.dz, fn: () => {
      const s = Math.max(1.4, 11 * p.scale);
      ctx.fillStyle = Math.sin(time * 4 + b.blink) > 0.2 ? "#ffe98a" : "#c94f36";
      ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, 6.29); ctx.fill();
    } });
  }
  flight.sortie.objectives.forEach((obj, i) => {
    if (i < flight.objectiveIndex) return;
    const isCurrent = i === flight.objectiveIndex;
    if (obj.type === "ring") {
      const p = project(cam, obj.at, obj.x, obj.alt);
      if (p && p.dz > -120) drawables.push({ dz: p.dz, fn: () => drawRing(ctx, p, obj, time, isCurrent) });
    } else if (obj.type === "drop") {
      const p = project(cam, obj.at, obj.x, 0);
      if (p && p.dz > -200) drawables.push({ dz: p.dz, fn: () => drawRaft(ctx, p, time, isCurrent) });
    } else if (obj.type === "land" && isCurrent) {
      drawables.push({ dz: obj.at - flight.dist, fn: () => drawLane(ctx, cam, obj, time) });
    }
  });
  drawables.sort((a, b) => b.dz - a.dz).forEach((d) => d.fn());

  // Crate under chute.
  if (flight.crate) {
    const p = project(cam, flight.dist + 130, flight.crate.x, flight.crate.alt);
    if (p) {
      ctx.strokeStyle = "rgba(255,250,235,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x - 34, p.y - 30); ctx.lineTo(p.x, p.y + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + 34, p.y - 30); ctx.lineTo(p.x, p.y + 8); ctx.stroke();
      ctx.fillStyle = "#e8743c";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 28, 38, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f7f2e8";
      rr(ctx, p.x - 17, p.y + 6, 34, 27, 4);
      ctx.fill();
      ctx.fillStyle = "#d83a3a";
      ctx.fillRect(p.x - 3.5, p.y + 10, 7, 19);
      ctx.fillRect(p.x - 10, p.y + 16, 20, 7);
    }
  }

  // Rain streaks in monsoon bands.
  if (flight.sortie.monsoon) {
    ctx.strokeStyle = "rgba(200,225,245,0.4)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const rx = ((i * 173 + time * 900) % 1400) - 60;
      const ry = ((i * 269 + time * 1500) % 760) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 30);
    }
    ctx.stroke();
  }

  // Spray behind the pontoons.
  ctx.fillStyle = "rgba(240,252,255,0.85)";
  for (const p of flight.spray) {
    ctx.beginPath();
    ctx.arc(640 + p.x, 560 - p.y, 3.4, 0, 6.29);
    ctx.fill();
  }

  const crateAboard = flight.sortie.objectives.some((o, i) => o.type === "drop" && i >= flight.objectiveIndex) && !flight.crate;
  drawPlane(ctx, 640 - flight.bank * 46, 452, 1.06, flight.bank, flight.pitch, flight.throttle, time, crateAboard);
  ctx.restore();

  drawHudTop(ctx, campaign, flight);
  drawInstruments(ctx, campaign, flight);

  if (flight.time < flight.bannerUntil && flight.banner) {
    panel(ctx, 340, 108, 600, 52, "rgba(20,36,52,0.72)");
    text(ctx, flight.banner, 640, 134, 22, "#ffe9b0", "center", "800");
  }
  if (flight.paused) {
    ctx.fillStyle = "rgba(6,16,26,0.55)";
    ctx.fillRect(0, 0, W, H);
    text(ctx, "PAUSED", 640, 320, 54, "#ffe9b0", "center", "800");
    text(ctx, "Press P to keep flying", 640, 376, 20, "#e8f2f8", "center", "600");
  }
  if (flight.speed < 72 && !flight.finished) {
    text(ctx, "⚠ STALL — nose down, add throttle", 640, 196, 21, "#ff9a7a", "center", "800");
  }
}

// ---------- menu screens ----------
function backdrop(ctx, time, weather = "calm") {
  const sky = drawSky(ctx, weather, time);
  drawSea(ctx, sky, { dist: time * 130, x: 0, alt: 300, pitchView: 0 }, time);
  const cam = { dist: 0, x: 0, alt: 300, pitchView: 0 };
  drawIsland(ctx, project(cam, 1500, -520, 0), { w: 560, h: 140, palms: 7, hue: 0.3, village: true });
  drawIsland(ctx, project(cam, 2100, 560, 0), { w: 480, h: 110, palms: 6, hue: 0.6, village: false });
  drawLighthouse(ctx, project(cam, 2600, -700, 0), time);
  drawRing(ctx, project(cam, 1500, 130, 330), { r: 95 }, time, true);
}

export function drawTitle(ctx, campaign, buttons, time) {
  backdrop(ctx, time);
  drawPlane(ctx, 640, 470, 0.92, Math.sin(time * 0.8) * 0.08, 0, 0.6, time, true);
  panel(ctx, 190, 44, 900, 196, "rgba(8,24,40,0.72)");
  text(ctx, "DAWN CURRENT", 640, 104, 68, "#ffe9b0", "center", "800");
  text(ctx, "Coral Isles Medicine Run", 640, 156, 27, "#ffd0a0", "center", "700");
  text(ctx, "6 sorties · 3 monsoon bands · 12 refits · 12 feats — deliver the crate before the cold chain breaks", 640, 198, 16.5, "#e8f2f8", "center", "600");
  panel(ctx, 906, 262, 348, 330, "rgba(8,24,40,0.78)");
  text(ctx, "THE SIX SORTIES", 1080, 292, 16, "#ffd9a0", "center", "800");
  SORTIES.forEach((s, i) => {
    text(ctx, `${i + 1}. ${s.name}`, 932, 330 + i * 40, 15.5, "#f4f8fa", "left", "700");
    text(ctx, s.weather === "calm" ? "calm dawn" : s.monsoon ? `monsoon band ${s.monsoon}` : s.weather,
      1232, 330 + i * 40, 13, "#ffd0a0", "right", "600");
  });
  if (campaign.bestScore > 0) text(ctx, `Best campaign: ${campaign.bestScore}`, 1080, 574, 14.5, "#ffe9b0", "center", "700");
  button(ctx, buttons, "start", 420, 592, 440, 64, "▶  START THE DAWN RUN", "Enter — keyboard + mouse");
  button(ctx, buttons, "help", 66, 592, 220, 64, "HOW TO FLY", "H");
}

export function drawHelp(ctx, buttons, time) {
  backdrop(ctx, time, "breeze");
  panel(ctx, 240, 70, 800, 520, "rgba(8,24,40,0.88)");
  text(ctx, "HOW TO FLY", 640, 118, 38, "#ffe9b0", "center", "800");
  const lines = [
    ["◀ ▶  or A / D", "Bank left and right (or steer with the mouse)"],
    ["▲ ▼", "Pitch — climb bleeds speed, dive gains it"],
    ["W / S", "Throttle up and down; fuel and speed follow"],
    ["SPACE", "Release the medicine crate over the raft"],
    ["P · M", "Pause · mute the engine"],
    ["", ""],
    ["◎ Rings", "Thread the glowing ring at its altitude"],
    ["✚ Raft", "Drop early — the crate drifts with the wind"],
    ["≋ Lane", "Touch down slow (~90 km/h) between the buoys"],
    ["", ""],
    ["", "Watch three clocks: fuel, hull, and the crate warming"],
    ["", "toward its limit. Between sorties, pick 1 of 3 refits."],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, 330, 172 + i * 34, 17, "#ffd9a0", "left", "800");
    text(ctx, v, 520, 172 + i * 34, 16.5, "#eef6fa", "left", "600");
  });
  button(ctx, buttons, "back", 500, 612, 280, 58, "BACK", "Esc");
}

export function drawHangar(ctx, campaign, choices, buttons, time) {
  backdrop(ctx, time, "dusk");
  panel(ctx, 90, 40, 1100, 108, "rgba(8,24,40,0.8)");
  text(ctx, `HANGAR — before Sortie ${campaign.sortieIndex + 1}: ${SORTIES[campaign.sortieIndex].name}`, 640, 78, 27, "#ffe9b0", "center", "800");
  text(ctx, SORTIES[campaign.sortieIndex].brief, 640, 116, 17, "#e8f2f8", "center", "600");
  drawPlane(ctx, 640, 318, 0.72, 0, 0, 0.25, time, true);
  panel(ctx, 430, 456, 420, 40, "rgba(8,24,40,0.82)");
  text(ctx, "PICK ONE REFIT  (keys 1–3 or click)", 640, 477, 18, "#ffd9a0", "center", "800");
  choices.forEach((refit, i) => {
    const x = 130 + i * 356;
    panel(ctx, x, 506, 324, 128, "rgba(10,30,48,0.9)");
    text(ctx, `${i + 1}`, x + 34, 544, 30, "#ffb35c", "center", "800");
    text(ctx, refit.name, x + 64, 540, 20, "#ffe9b0", "left", "800");
    text(ctx, refit.text, x + 64, 574, 15.5, "#e8f2f8", "left", "600");
    text(ctx, campaign.refitsTaken.includes(refit.id) ? "fitted before — stacks" : "new fitting", x + 64, 602, 13, "#9fc4d4", "left", "600");
    buttons.push({ id: `refit-${i}`, x, y: 506, w: 324, h: 128 });
  });
  const featRow = (list) => list.map((f) => `${campaign.feats.has(f.id) ? "★" : "☆"} ${f.name}`).join("   ");
  text(ctx, featRow(FEATS.slice(0, 6)), 640, 656, 13.5, "#cfe4ee", "center", "600");
  text(ctx, featRow(FEATS.slice(6)), 640, 678, 13.5, "#cfe4ee", "center", "600");
  text(ctx, `Campaign score ${campaign.totalScore} · refits fitted: ${campaign.refitsTaken.length}`, 640, 702, 14, "#ffd9a0", "center", "700");
}

export function drawDebrief(ctx, campaign, flight, freshFeats, buttons, time) {
  backdrop(ctx, time, flight.sortie.weather);
  panel(ctx, 190, 52, 900, 560, "rgba(8,24,40,0.9)");
  const won = flight.finished.won;
  text(ctx, won ? `SORTIE COMPLETE — GRADE ${flight.grade}` : "SORTIE LOST", 640, 104, 38, won ? "#ffe9b0" : "#ff9a7a", "center", "800");
  text(ctx, flight.finished.reason, 640, 144, 17.5, "#e8f2f8", "center", "600");
  // Flight recorder graph.
  panel(ctx, 260, 176, 480, 210, "rgba(255,255,255,0.06)");
  text(ctx, "FLIGHT RECORDER — altitude (gold) · speed (blue)", 500, 198, 13, "#ffd9a0", "center", "800");
  const rec = flight.recorder;
  if (rec.length > 1) {
    const maxT = Math.max(1, rec[rec.length - 1].t);
    const line = (pick, max, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      rec.forEach((r, i) => {
        const x = 282 + (r.t / maxT) * 436;
        const y = 368 - clamp(pick(r) / max, 0, 1) * 140;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    line((r) => r.alt, 900, "#ffd76a");
    line((r) => r.speed, 280, "#6ac8e8");
  }
  // Objective results.
  text(ctx, "OBJECTIVES", 920, 198, 14, "#ffd9a0", "center", "800");
  flight.results.forEach((r, i) => {
    text(ctx, `${r.hit ? "✓" : "✗"} ${r.label}`, 800, 232 + i * 32, 15.5, r.hit ? "#b8e8c4" : "#ffab9a", "left", "700");
    text(ctx, r.pts ? `+${r.pts}` : "0", 1024, 232 + i * 32, 15.5, "#ffe9b0", "right", "800");
  });
  const stats = [
    `Sortie score ${flight.score}  (bonus ${flight.finished.bonus})`,
    `Time ${flight.time.toFixed(0)} s · fuel left ${Math.max(0, Math.round(flight.fuel))} · hull ${Math.max(0, Math.round(flight.hull))}`,
    `Cargo delivered at ${flight.cargoTemp.toFixed(1)} °C (limit ${flight.sortie.cargoLimit})`,
    flight.landingGrade ? `Landing grade ${flight.landingGrade}` : "No graded landing",
    `Campaign score ${campaign.totalScore}`,
  ];
  stats.forEach((s, i) => text(ctx, s, 640, 424 + i * 30, 16.5, "#eef6fa", "center", "600"));
  if (freshFeats.length) {
    const names = freshFeats.map((id) => FEATS.find((f) => f.id === id)?.name).filter(Boolean);
    text(ctx, `★ New feat${names.length > 1 ? "s" : ""}: ${names.join(" · ")}`, 640, 582, 16.5, "#ffd76a", "center", "800");
  }
  if (won && campaign.sortieIndex < SORTIES.length - 1) {
    button(ctx, buttons, "next", 450, 628, 380, 60, "TO THE HANGAR ▶", "Enter");
  } else if (won) {
    button(ctx, buttons, "victory", 450, 628, 380, 60, "SEE THE DAWN ▶", "Enter");
  } else {
    button(ctx, buttons, "retry", 450, 628, 380, 60, "↻  RETRY SORTIE", "Enter");
  }
}

export function drawEnd(ctx, campaign, buttons, time) {
  backdrop(ctx, time, "calm");
  drawPlane(ctx, 640, 500, 0.95, Math.sin(time * 0.7) * 0.06, 0, 0.5, time, false);
  panel(ctx, 240, 56, 800, 360, "rgba(8,24,40,0.85)");
  text(ctx, "☀ COLD CHAIN SAVED", 640, 122, 46, "#ffe9b0", "center", "800");
  text(ctx, "All six sorties delivered before the monsoon closed the sky.", 640, 172, 18, "#e8f2f8", "center", "600");
  text(ctx, `Campaign score ${campaign.totalScore}`, 640, 226, 30, "#ffd76a", "center", "800");
  text(ctx, `Best ${Math.max(campaign.bestScore, campaign.totalScore)} · refits fitted ${campaign.refitsTaken.length} of ${REFITS.length}`, 640, 268, 16.5, "#cfe4ee", "center", "600");
  const earned = FEATS.filter((f) => campaign.feats.has(f.id));
  text(ctx, `Feats earned ${earned.length}/${FEATS.length}`, 640, 312, 17, "#ffd9a0", "center", "800");
  text(ctx, earned.map((f) => `★ ${f.name}`).join("   ") || "—", 640, 348, 14.5, "#eef6fa", "center", "600");
  button(ctx, buttons, "again", 450, 600, 380, 62, "↻  FLY A NEW DAWN", "Enter");
}
