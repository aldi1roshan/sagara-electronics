// Original, generic 3D product models for the demo catalog. They illustrate a
// product category; they are not photographs and carry no brand logos.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const M = (color, roughness = 0.5, metalness = 0, extra = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...extra });
const glass = () => M("#0a0f1c", 0.08, 0.2, { clearcoat: 1, clearcoatRoughness: 0.05 });
const dark = () => M("#0b0d12", 0.75);
const chrome = () => M("#c9ced6", 0.2, 1);
const led = (c) => new THREE.MeshBasicMaterial({ color: c });

const box = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.02) => {
  const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, rr), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, axis = "y") => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 72), mat);
  if (axis === "z") m.rotation.x = Math.PI / 2;
  if (axis === "x") m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const sph = (r, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const lathe = (pts, mat) => {
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 96), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const tube = (pts, r, mat) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 96, r, 20), mat);
  m.castShadow = true;
  return m;
};
const G = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };

// Screen content: an abstract depth-contour wallpaper, or a camera grid.
function screenTexture(kind, w, h, hue = 0) {
  const c = document.createElement("canvas");
  c.width = 1600; c.height = Math.round((1600 * h) / w);
  const x = c.getContext("2d");
  const pal = [["#06122e", "#0f4bd8", "#28c3f0"], ["#0a1430", "#1a3a8f", "#7fb2ff"], ["#04202b", "#0a7d94", "#8ce9e4"]][hue % 3];
  const g = x.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, pal[0]); g.addColorStop(0.62, pal[1]); g.addColorStop(1, pal[2]);
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 26; i++) {
    x.beginPath();
    for (let px = 0; px <= c.width; px += 8) {
      const t = px / c.width;
      const y = c.height * (0.18 + i * 0.035) + Math.sin(t * 5 + i * 0.16 + hue) * c.height * 0.12 * (1 - i / 40) + Math.sin(t * 11 - i * 0.1) * 18;
      if (px) x.lineTo(px, y); else x.moveTo(px, y);
    }
    x.strokeStyle = `rgba(255,255,255,${0.05 + i * 0.008})`; x.lineWidth = 2.5; x.stroke();
  }
  if (kind === "desktop") {
    x.fillStyle = "rgba(5,12,32,.55)"; x.fillRect(0, c.height - 62, c.width, 62);
    for (let i = 0; i < 7; i++) { x.fillStyle = i ? "rgba(255,255,255,.55)" : "#4aa3ff"; x.beginPath(); x.roundRect(c.width / 2 - 190 + i * 56, c.height - 46, 30, 30, 7); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}
const screen = (w, h, x, y, z, kind = "desktop", hue = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: screenTexture(kind, w, h, hue), toneMapped: false }));
  m.position.set(x, y, z);
  return m;
};
const vents = (n, w, h, gap, x, y, z, vertical = false) => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) g.add(vertical ? box(h, w, 0.02, dark(), x + i * gap, y, z, 0.005) : box(w, h, 0.02, dark(), x, y + i * gap, z, 0.005));
  return g;
};
const rj45 = (x, y, z, s = 1) => {
  const g = G(box(0.15 * s, 0.13 * s, 0.03, M("#8d949e", 0.35, 0.9), x, y, z, 0.005), box(0.115 * s, 0.085 * s, 0.035, dark(), x, y - 0.008 * s, z + 0.003, 0.003));
  return g;
};
const keys = (cols, rows, kw, kd, gap, mat, y, x0 = 0, z0 = 0, bottomSpace = true) => {
  const g = new THREE.Group();
  const W = cols * (kw + gap) - gap;
  for (let r = 0; r < rows; r++) {
    if (bottomSpace && r === rows - 1) {
      const widths = [1, 1, 1, 1.2, cols - 8.4, 1.2, 1, 1, 1];
      let x = -W / 2;
      for (const u of widths) { const w = u * (kw + gap) - gap; g.add(box(w, 0.025, kd, mat, x0 + x + w / 2, y, z0 + r * (kd + gap), 0.012)); x += w + gap; }
      continue;
    }
    for (let c = 0; c < cols; c++) g.add(box(kw, 0.025, kd, mat, x0 - W / 2 + kw / 2 + c * (kw + gap), y, z0 + r * (kd + gap), 0.012));
  }
  return g;
};

export const models = {
  laptop({ body = "#23262c", key = "#121419", accent, hue = 0, open = 108 } = {}) {
    const m = M(body, 0.42, 0.55), g = new THREE.Group();
    g.add(box(3.2, 0.09, 2.2, m, 0, 0.075, 0, 0.045));
    g.add(box(2.86, 0.01, 0.98, M("#0d0f13", 0.8), 0, 0.121, -0.36, 0.004));
    g.add(keys(14, 5, 0.172, 0.158, 0.03, M(key, 0.6), 0.13, 0, -0.74));
    g.add(box(1.05, 0.006, 0.62, M(body, 0.3, 0.5), 0, 0.121, 0.62, 0.003));
    if (accent) g.add(cyl(0.03, 0.03, 0.05, M(accent, 0.6), 0.0, 0.14, -0.36));
    for (const s of [-1, 1]) g.add(box(0.02, 0.035, 0.2, dark(), 1.6 * s, 0.075, -0.45, 0.004), box(0.02, 0.03, 0.12, dark(), 1.6 * s, 0.075, -0.15, 0.004));
    const lid = G(box(3.2, 2.06, 0.055, m, 0, 1.03, 0, 0.027), box(3.12, 1.98, 0.012, glass(), 0, 1.03, 0.026, 0.006), screen(2.98, 1.8, 0, 1.07, 0.034, "desktop", hue), cyl(0.014, 0.014, 0.004, dark(), 0, 2.01, 0.033, "z"));
    lid.position.set(0, 0.1, -1.08);
    lid.rotation.x = -((open - 90) * Math.PI) / 180;
    g.add(lid, cyl(0.045, 0.045, 2.2, M("#15171b", 0.5, 0.3), 0, 0.1, -1.08, "x"));
    return g;
  },
  monitor({ body = "#15171c", stand = "#2a2d34", bezel = 0.03, w = 3.6, h = 2.06, hue = 1, foot = "rect" } = {}) {
    const g = new THREE.Group(), y = 1.85;
    g.add(box(w, h, 0.1, M(body, 0.5), 0, y, 0, 0.03), box(w * 0.55, h * 0.55, 0.16, M(body, 0.55), 0, y, -0.1, 0.06));
    g.add(screen(w - bezel * 2, h - bezel * 2 - 0.07, 0, y + 0.035, 0.0515, "desktop", hue));
    g.add(box(0.34, 1.75, 0.09, M(stand, 0.35, 0.6), 0, 0.92, -0.22, 0.03));
    g.add(foot === "round" ? cyl(0.78, 0.8, 0.05, M(stand, 0.35, 0.6), 0, 0.025, -0.05) : box(1.5, 0.05, 1.0, M(stand, 0.35, 0.6), 0, 0.025, -0.02, 0.02));
    g.add(cyl(0.012, 0.012, 0.01, led("#7cc4ff"), w / 2 - 0.12, y - h / 2 + 0.035, 0.052, "z"));
    return g;
  },
  tower({ body = "#17191e", server = false, stripe = "#2b2f37" } = {}) {
    const g = new THREE.Group(), w = server ? 1.15 : 1.0, h = server ? 2.35 : 2.1, d = server ? 2.5 : 1.95, f = d / 2;
    g.add(box(w, h, d, M(body, 0.5, 0.35), 0, h / 2 + 0.04, 0, 0.03));
    g.add(box(w - 0.04, h - 0.04, 0.06, M(stripe, 0.55, 0.1), 0, h / 2 + 0.04, f + 0.02, 0.025));
    if (server) {
      for (let r = 0; r < 26; r++) for (let c = 0; c < 9; c++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.02, 6), dark());
        m.rotation.x = Math.PI / 2; m.position.set(-0.42 + c * 0.1 + (r % 2 ? 0.05 : 0), 0.22 + r * 0.062, f + 0.05); if (m.position.x < 0.47) g.add(m);
      }
      g.add(box(0.95, 0.17, 0.02, M("#0f1114", 0.5), 0, 2.23, f + 0.05, 0.01));
    } else {
      g.add(box(0.8, 0.13, 0.02, M("#0e1013", 0.4), 0, 1.92, f + 0.05, 0.01));
      g.add(vents(16, 0.78, 0.022, 0.055, 0, 0.3, f + 0.05));
    }
    const y = server ? 2.0 : 1.62;
    g.add(cyl(0.05, 0.05, 0.02, M("#3a3f49", 0.3, 0.6), 0.32, y, f + 0.055, "z"), cyl(0.02, 0.02, 0.022, led("#5db4ff"), 0.32, y, f + 0.058, "z"));
    for (let i = 0; i < 4; i++) g.add(box(0.09, 0.035, 0.02, dark(), -0.34 + i * 0.14, y, f + 0.055, 0.004), box(0.07, 0.012, 0.022, M(i > 1 ? "#2f7fe0" : "#e9edf2", 0.5), -0.34 + i * 0.14, y, f + 0.056, 0.002));
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cyl(0.06, 0.06, 0.05, dark(), a * (w / 2 - 0.12), 0.02, b * (d / 2 - 0.18)));
    return g;
  },
  rack({ u = 1, body = "#1a1c21", bays = 8, face = "#2a2d33", style = "sff" } = {}) {
    const g = new THREE.Group(), w = 4.4, h = 0.42 * u, d = u > 1 ? 3.0 : 2.8, f = d / 2, cy = h / 2 + 0.02;
    g.add(box(w, h, d, M("#9aa0a9", 0.4, 0.85), 0, cy, 0, 0.012), box(w, h - 0.01, 0.1, M(body, 0.5, 0.4), 0, cy, f, 0.012));
    for (const s of [-1, 1]) g.add(box(0.22, h, 0.06, M(face, 0.4, 0.6), s * (w / 2 + 0.1), cy, f + 0.03, 0.015), box(0.09, h * 0.62, 0.04, M("#3e434c", 0.35, 0.7), s * (w / 2 + 0.1), cy, f + 0.07, 0.015));
    const X0 = -w / 2 + 0.16, W = w - 0.32;
    if (style === "lff") {
      const cols = 4, rows = u > 1 ? 3 : 1, cw = W / cols, ch = (h - 0.08) / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = X0 + cw * (c + 0.5), y = cy - h / 2 + 0.04 + ch * (r + 0.5);
        g.add(box(cw - 0.03, ch - 0.025, 0.05, M("#3a3e46", 0.42, 0.65), x, y, f + 0.06, 0.012), box(cw * 0.62, ch * 0.62, 0.012, dark(), x + cw * 0.1, y, f + 0.085, 0.005), box(0.09, ch * 0.5, 0.02, M("#2c62c9", 0.4, 0.3), x - cw * 0.38, y, f + 0.085, 0.008));
        for (let i = 0; i < 3; i++) g.add(box(cw * 0.56, 0.01, 0.014, M("#5b616c", 0.4, 0.7), x + cw * 0.1, y - ch * 0.17 + i * ch * 0.17, f + 0.088, 0.002));
        g.add(sph(0.012, led("#62e08a"), x + cw * 0.44, y + ch * 0.2, f + 0.088));
      }
    } else {
      const bw = 0.155, n = bays;
      for (let c = 0; c < n; c++) {
        const x = X0 + bw * (c + 0.5);
        g.add(box(bw - 0.02, h - 0.09, 0.05, M("#40454e", 0.42, 0.65), x, cy, f + 0.06, 0.01), box(bw - 0.07, h * 0.5, 0.012, dark(), x, cy + h * 0.08, f + 0.086, 0.004), box(bw - 0.07, 0.04, 0.02, M("#2c62c9", 0.4, 0.3), x, cy - h * 0.3, f + 0.086, 0.004), sph(0.01, led("#62e08a"), x, cy + h * 0.38, f + 0.088));
      }
      const x1 = X0 + bw * n + 0.08, rem = W / 2 - x1 - 0.32, rows = Math.max(3, Math.round((h - 0.1) / 0.075));
      for (let r = 0; r < rows; r++) for (let c = 0; c < Math.floor(rem / 0.085); c++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 6), dark());
        m.rotation.x = Math.PI / 2; m.position.set(x1 + c * 0.085 + (r % 2 ? 0.042 : 0), cy - h / 2 + 0.08 + r * 0.075, f + 0.052); if (m.position.y < cy + h / 2 - 0.04) g.add(m);
      }
      g.add(box(0.1, 0.035, 0.02, dark(), W / 2 - 0.12, cy, f + 0.055, 0.003), cyl(0.028, 0.028, 0.02, led("#5db4ff"), W / 2 + 0.02, cy, f + 0.055, "z"));
    }
    return g;
  },
  switch24({ body = "#1d3148", sfp = 0, poe = false } = {}) {
    const g = new THREE.Group(), w = 4.4, h = 0.42, d = poe ? 2.1 : 1.6, f = d / 2;
    g.add(box(w, h, d, M(body, 0.45, 0.6), 0, h / 2 + 0.03, 0, 0.012), box(w - 0.02, h - 0.02, 0.03, M("#0f1216", 0.5, 0.3), 0, h / 2 + 0.03, f + 0.005, 0.008));
    for (const s of [-1, 1]) { g.add(box(0.28, h, 0.03, M(body, 0.45, 0.6), s * (w / 2 + 0.12), h / 2 + 0.03, f - 0.02, 0.01)); for (const y of [0.13, 0.35]) g.add(box(0.13, 0.05, 0.034, dark(), s * (w / 2 + 0.13), y, f - 0.018, 0.02)); }
    const x0 = -1.45;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 12; c++) { const x = x0 + c * 0.185 + Math.floor(c / 4) * 0.07; g.add(rj45(x, 0.16 + r * 0.165, f + 0.02), sph(0.008, led(c % 5 ? "#6fe58f" : "#f2b84b"), x + 0.05, 0.16 + r * 0.165 + 0.055, f + 0.04)); }
    for (let i = 0; i < sfp; i++) { const x = 1.12 + i * 0.2; g.add(box(0.17, 0.13, 0.03, M("#a4abb5", 0.3, 0.95), x, 0.17, f + 0.02, 0.005), box(0.14, 0.1, 0.034, dark(), x, 0.17, f + 0.023, 0.003)); }
    for (let i = 0; i < 6; i++) g.add(sph(0.012, led(i < 2 ? "#6fe58f" : "#36506e"), -2.0, 0.09 + i * 0.055, f + 0.022));
    for (let i = 0; i < 9; i++) g.add(box(0.02, 0.22, 0.05, dark(), w / 2, 0.24, -d / 2 + 0.35 + i * 0.1, 0.004));
    return g;
  },
  gateway({ body = "#17191d" } = {}) {
    const g = new THREE.Group();
    g.add(box(2.6, 0.45, 1.6, M(body, 0.42, 0.55), 0, 0.26, 0, 0.05), box(2.45, 0.32, 0.03, M("#0c0e11", 0.5), 0, 0.26, 0.8, 0.015));
    for (let i = 0; i < 5; i++) g.add(rj45(-0.35 + i * 0.27, 0.25, 0.815, 1.35), sph(0.012, led(i < 3 ? "#6fe58f" : "#36506e"), -0.35 + i * 0.27, 0.375, 0.82));
    g.add(box(0.19, 0.08, 0.03, M("#a4abb5", 0.3, 0.95), -0.78, 0.25, 0.815, 0.006), box(0.16, 0.05, 0.034, dark(), -0.78, 0.25, 0.817, 0.004), sph(0.014, led("#5db4ff"), -1.08, 0.25, 0.82));
    for (let i = 0; i < 12; i++) g.add(box(0.02, 0.012, 0.6, dark(), -0.8 + i * 0.145, 0.483, -0.1, 0.004));
    return g;
  },
  accessPoint() {
    const g = lathe([[0, 0.5], [0.9, 0.49], [1.35, 0.43], [1.58, 0.32], [1.62, 0.2], [1.55, 0.08], [1.4, 0.03], [0, 0.03]], M("#c9cfd7", 0.42, 0, { clearcoat: 0.3 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.008, 12, 96), M("#cfd5dc", 0.4)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.493;
    const o = G(g, ring, cyl(0.035, 0.035, 0.012, led("#49a8ff"), 0, 0.5, 1.02));
    o.rotation.x = 0.62; o.position.y = 0.88; const s = G(o); return s;
  },
  router() {
    const g = new THREE.Group(), b = M("#15171b", 0.4, 0.1, { clearcoat: 0.5, clearcoatRoughness: 0.3 });
    g.add(box(2.9, 0.26, 1.7, b, 0, 0.2, 0, 0.1));
    for (let i = 0; i < 13; i++) { for (const s of [-1, 1]) { const v = box(0.62, 0.012, 0.03, dark(), s * 0.95, 0.333, -0.6 + i * 0.1, 0.005); v.rotation.y = s * 0.5; g.add(v); } }
    g.add(box(0.75, 0.02, 1.62, M("#22252b", 0.18, 0.4, { clearcoat: 1 }), 0, 0.33, 0, 0.008));
    for (let i = 0; i < 5; i++) g.add(box(0.05, 0.008, 0.014, led("#7cc4ff"), -0.2 + i * 0.1, 0.342, 0.62, 0.003));
    for (const x of [-1.25, -0.45, 0.45, 1.25]) { const a = G(cyl(0.055, 0.06, 0.18, M("#0f1114", 0.5), 0, 0.09, 0), box(0.16, 1.75, 0.06, b, 0, 1.02, 0, 0.03)); a.position.set(x, 0.24, -0.88); a.rotation.set(-0.1, 0, -x * 0.13); g.add(a); }
    return g;
  },
  inkPrinter({ body = "#17191d" } = {}) {
    const g = new THREE.Group(), b = M(body, 0.5, 0, { clearcoat: 0.25 });
    g.add(box(3.0, 0.95, 2.2, b, 0, 0.52, 0, 0.09), box(2.96, 0.22, 2.16, M("#1f2227", 0.45), 0, 1.1, 0, 0.07), box(2.5, 0.02, 1.7, M("#262a30", 0.3), 0, 1.215, -0.05, 0.01));
    g.add(box(2.15, 0.3, 0.08, dark(), -0.28, 0.42, 1.08, 0.02), box(1.95, 0.04, 0.9, M("#24272d", 0.5), -0.28, 0.24, 1.35, 0.02), box(1.5, 0.012, 0.95, M("#dfe3e8", 0.9), -0.28, 0.275, 1.32, 0.002));
    const p = box(1.0, 0.03, 0.34, M("#0e1013", 0.25), -0.6, 0.9, 1.1, 0.012); p.rotation.x = 1.15; g.add(p);
    for (let i = 0; i < 5; i++) g.add(cyl(0.035, 0.035, 0.02, M(i ? "#555b66" : "#5db4ff", 0.4), -0.95 + i * 0.17, 0.9, 1.135, "z"));
    g.add(box(0.62, 0.52, 0.1, M("#22262c", 0.3), 1.14, 0.52, 1.1, 0.03));
    ["#101114", "#10a5dc", "#df2f86", "#f3c81e"].forEach((c, i) => g.add(box(0.11, 0.38, 0.03, M("#e9eef4", 0.1, 0, { transparent: true, opacity: 0.35 }), 0.94 + i * 0.135, 0.52, 1.155, 0.01), box(0.09, 0.2 + i * 0.03, 0.034, M(c, 0.2), 0.94 + i * 0.135, 0.44 + i * 0.015, 1.157, 0.008)));
    return g;
  },
  laserPrinter({ mfp = false, body = "#ccd1d8", trim = "#2a2e35" } = {}) {
    const g = new THREE.Group(), b = M(body, 0.5);
    g.add(box(2.6, 1.35, 2.3, b, 0, 0.72, 0, 0.09), box(2.62, 0.4, 2.32, M(trim, 0.5), 0, 0.25, 0, 0.05), box(1.5, 0.06, 0.03, dark(), 0, 0.3, 1.17, 0.01));
    if (mfp) {
      g.add(box(1.9, 0.34, 0.3, dark(), 0, 1.38, 0.95, 0.03), box(2.4, 0.3, 2.0, M(trim, 0.6), 0, 1.45, -0.1, 0.03), box(2.7, 0.24, 2.3, b, 0, 1.72, 0, 0.06), box(2.55, 0.26, 1.95, M(trim, 0.45), 0, 1.95, -0.12, 0.08));
      g.add(box(1.7, 0.16, 1.1, M(body, 0.5), -0.2, 2.12, -0.3, 0.05), box(1.4, 0.012, 1.0, M("#dfe3e8", 0.9), -0.2, 1.42, 0.55, 0.002));
      const p = G(box(1.3, 0.44, 0.06, M("#15181d", 0.35), 0, 0, 0, 0.03), screen(0.5, 0.26, -0.3, 0, 0.035, "plain", 0)); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) p.add(cyl(0.035, 0.035, 0.01, M("#7d8592", 0.5), 0.12 + c * 0.12, 0.11 - r * 0.11, 0.035, "z")); p.position.set(0.55, 1.74, 1.18); p.rotation.x = -0.35; g.add(p);
    } else {
      g.add(box(1.8, 0.03, 1.15, M(trim, 0.6), 0, 1.4, 0.15, 0.012), box(1.7, 0.012, 1.0, M("#dfe3e8", 0.9), 0, 1.44, 0.2, 0.002));
      const s = box(1.8, 0.5, 0.05, M(trim, 0.55), 0, 1.6, -0.5, 0.02); s.rotation.x = -0.6; g.add(s);
      const p = G(box(0.7, 0.03, 0.42, M("#15181d", 0.35), 0, 0, 0, 0.012), box(0.3, 0.01, 0.13, M("#a9c7e8", 0.3), -0.1, 0.02, -0.06, 0.003)); for (let i = 0; i < 4; i++) p.add(cyl(0.028, 0.028, 0.012, M(i === 3 ? "#5db4ff" : "#7d8592", 0.5), -0.22 + i * 0.14, 0.02, 0.1)); p.position.set(0.88, 1.42, 0.85); p.rotation.x = 0.12; g.add(p);
    }
    return g;
  },
  scanner({ body = "#ccd1d8", trim = "#1e2126", upright = false } = {}) {
    const g = new THREE.Group(), b = M(body, 0.45), t = M(trim, 0.45);
    if (upright) {
      g.add(box(2.6, 1.5, 0.95, t, 0, 0.8, 0, 0.12), box(2.5, 1.35, 0.1, b, 0, 0.85, 0.47, 0.05), box(2.2, 0.07, 0.35, dark(), 0, 1.56, 0, 0.02), box(2.8, 0.09, 1.25, t, 0, 0.045, 0.1, 0.04));
      const f = box(2.0, 1.05, 0.05, t, 0, 2.05, -0.3, 0.03); f.rotation.x = -0.28; g.add(f); const p = box(1.65, 1.3, 0.012, M("#dfe3e8", 0.9), 0, 2.15, -0.22, 0.002); p.rotation.x = -0.28; g.add(p);
      g.add(box(2.1, 0.05, 0.04, dark(), 0, 0.3, 0.52, 0.01));
    } else {
      const bdy = box(2.75, 1.15, 1.15, b, 0, 0.7, 0, 0.14); bdy.rotation.x = -0.35; g.add(bdy, box(2.8, 0.3, 1.4, t, 0, 0.16, 0, 0.08));
      const f = box(2.1, 1.25, 0.05, t, 0, 1.7, -0.72, 0.03); f.rotation.x = -0.6; g.add(f); const p = box(1.65, 1.2, 0.014, M("#dfe3e8", 0.9), 0, 1.72, -0.66, 0.002); p.rotation.x = -0.6; g.add(p);
      g.add(box(1.95, 0.035, 1.0, t, 0, 0.07, 0.95, 0.015));
    }
    const y = upright ? 1.15 : 0.92, z = upright ? 0.53 : 0.52;
    for (let i = 0; i < 3; i++) { const k = cyl(0.055, 0.055, 0.03, M(i ? "#8a93a0" : "#3a8dff", 0.35), 0.8 + i * 0.17, y, z, "z"); if (!upright) k.rotation.x = Math.PI / 2 - 0.35; g.add(k); }
    return g;
  },
  ssdM2() {
    const g = new THREE.Group();
    g.add(box(2.9, 0.035, 0.8, M("#0b2a22", 0.5), 0, 0, 0, 0.008), box(2.3, 0.05, 0.7, M("#101216", 0.35, 0.2), 0.05, 0.035, 0, 0.012), box(1.0, 0.052, 0.7, M("#1a1d23", 0.3, 0.4), 0.55, 0.0365, 0, 0.01), box(0.05, 0.053, 0.7, M("#2563eb", 0.4), -0.05, 0.037, 0, 0.004));
    for (let i = 0; i < 26; i++) if (i !== 19) g.add(box(0.12, 0.038, 0.018, M("#e2b84e", 0.25, 1), -1.4, 0, -0.34 + i * 0.027, 0.002));
    for (let i = 0; i < 9; i++) g.add(box(0.025, 0.02, 0.045, M("#b9a27a", 0.5), -1.18, 0.028, -0.3 + i * 0.07, 0.003));
    const h = G(g); g.rotation.set(0.95, 0, 0.16); g.position.y = 0.75; return h;
  },
  ssd25({ body = "#1b1d22", label = "#2b2f37", stripe = "#3b82f6" } = {}) {
    const g = G(box(2.8, 0.2, 2.0, M(body, 0.35, 0.75), 0, 0, 0, 0.05), box(2.45, 0.01, 1.65, M(label, 0.45, 0.4), 0, 0.103, 0, 0.004), box(0.3, 0.012, 0.3, M(stripe, 0.4, 0.2), -0.95, 0.105, 0.55, 0.004), box(1.0, 0.012, 0.05, M("#9aa3b0", 0.5), -0.15, 0.105, 0.6, 0.004), box(0.7, 0.012, 0.035, M("#6b7482", 0.5), -0.3, 0.105, 0.72, 0.004));
    for (const [x, z] of [[-1.28, -0.88], [1.28, -0.88], [-1.28, 0.88], [1.28, 0.88]]) g.add(cyl(0.05, 0.05, 0.012, chrome(), x, 0.1, z));
    g.add(box(1.2, 0.1, 0.03, dark(), 0.3, 0, -1.0, 0.01));
    g.rotation.set(0.85, 0, 0.1); g.position.y = 0.88; return G(g);
  },
  ssdPortable() {
    const b = M("#26436b", 0.75), g = G(box(2.3, 0.34, 1.55, b, 0, 0, 0, 0.14));
    for (let i = 0; i < 13; i++) g.add(box(0.05, 0.03, 1.3, M("#1d3557", 0.8), -0.72 + i * 0.15, 0.17, 0, 0.012));
    g.add(box(0.22, 0.09, 0.03, dark(), 1.15, 0, 0, 0.03));
    const p = g.children.at(-1); p.rotation.y = Math.PI / 2; g.rotation.set(0.9, 0.15, 0.12); g.position.y = 0.78;
    return G(g, tube([[1.3, 0.95, -0.1], [1.9, 0.8, 0.1], [2.1, 0.15, 0.5], [1.4, 0.05, 1.1], [0.4, 0.05, 1.25]], 0.035, M("#15171b", 0.6)));
  },
  bulletCam() {
    const w = M("#c9cfd7", 0.45), g = new THREE.Group(), h = new THREE.Group();
    h.add(cyl(0.46, 0.46, 1.9, w, 0, 0, 0, "z"), cyl(0.42, 0.42, 0.06, glass(), 0, 0, 0.94, "z"), cyl(0.17, 0.17, 0.05, M("#2b3140", 0.15, 0.6), 0, 0, 0.965, "z"), sph(0.13, glass(), 0, 0, 0.94));
    for (const s of [-1, 1]) h.add(cyl(0.075, 0.075, 0.04, M("#3c4250", 0.3), s * 0.28, 0, 0.965, "z"));
    const v = box(1.02, 0.05, 2.2, w, 0, 0.46, 0.1, 0.02); h.add(v);
    h.rotation.x = 0.16; h.position.set(0, 1.45, 0.4);
    g.add(h, cyl(0.12, 0.12, 0.7, w, 0, 0.85, -0.15), sph(0.17, w, 0, 1.12, -0.05), cyl(0.5, 0.55, 0.2, w, 0, 0.45, -0.2), box(0.3, 0.02, 0.02, dark(), 0, 0.45, 0.35, 0.004));
    g.children.at(-1).visible = false; g.position.y = -0.34; return G(g);
  },
  turretCam() {
    const w = M("#c9cfd7", 0.45), g = G(lathe([[0, 0.55], [0.75, 0.55], [1.05, 0.45], [1.15, 0.2], [1.15, 0.02], [0, 0.02]], w));
    const b = G(sph(0.82, w), cyl(0.56, 0.62, 0.14, w, 0, 0, 0.68, "z"), cyl(0.54, 0.54, 0.05, glass(), 0, 0, 0.75, "z"), cyl(0.16, 0.16, 0.05, M("#2b3140", 0.15, 0.6), 0, 0.05, 0.765, "z"), sph(0.115, glass(), 0, 0.05, 0.74));
    for (const s of [-1, 1]) b.add(cyl(0.085, 0.085, 0.03, M("#3c4250", 0.3), s * 0.32, -0.02, 0.775, "z")); b.position.y = 0.95; b.rotation.x = 0.1; g.add(b); return g;
  },
  ptzCam() {
    const w = M("#c9cfd7", 0.45), g = new THREE.Group();
    g.add(cyl(0.72, 0.8, 0.35, w, 0, 0.18, 0), cyl(0.58, 0.58, 0.18, M("#dfe3e8", 0.5), 0, 0.42, 0));
    for (const s of [-1, 1]) g.add(box(0.2, 1.15, 0.8, w, s * 0.75, 1.0, 0, 0.09)); g.add(box(1.6, 0.22, 0.8, w, 0, 0.56, 0, 0.09));
    const b = G(sph(0.62, w), cyl(0.44, 0.48, 0.12, w, 0, 0, 0.5, "z"), cyl(0.42, 0.42, 0.05, glass(), 0, 0, 0.56, "z"), cyl(0.15, 0.15, 0.05, M("#2b3140", 0.15, 0.6), 0, 0, 0.575, "z"), sph(0.11, glass(), 0, 0, 0.55)); for (const s of [-1, 1]) b.add(cyl(0.05, 0.05, 0.03, M("#dfe7f2", 0.2), s * 0.26, 0, 0.58, "z")); b.position.y = 1.2; b.rotation.x = 0.08; g.add(b);
    for (const s of [-1, 1]) { const a = cyl(0.05, 0.05, 1.2, w, s * 0.62, 1.75, -0.32); a.rotation.z = -s * 0.18; g.add(a); } return g;
  },
  nvr({ w = 3.0, bays = 1 } = {}) {
    const g = new THREE.Group();
    g.add(box(w, 0.5, 2.1, M("#1a1c21", 0.45, 0.5), 0, 0.29, 0, 0.03), box(w - 0.02, 0.48, 0.05, M("#0f1115", 0.3, 0.1, { clearcoat: 0.8 }), 0, 0.29, 1.05, 0.02));
    for (let i = 0; i < 4; i++) g.add(box(0.05, 0.012, 0.012, led(i < 3 ? "#5db4ff" : "#36506e"), -w / 2 + 0.3 + i * 0.13, 0.33, 1.078, 0.003));
    g.add(box(0.11, 0.045, 0.02, M("#3a3f49", 0.4), w / 2 - 0.3, 0.29, 1.075, 0.005)); if (bays > 1) g.add(box(1.2, 0.015, 0.015, M("#2d5fc4", 0.4), 0, 0.29, 1.078, 0.004));
    for (let i = 0; i < 16; i++) g.add(box(0.02, 0.2, 0.03, dark(), w / 2, 0.3, -0.8 + i * 0.09, 0.004)); for (let i = 0; i < 20; i++) g.add(box(0.5, 0.01, 0.022, dark(), -w * 0.22, 0.542, -0.7 + i * 0.06, 0.003), box(0.5, 0.01, 0.022, dark(), w * 0.22, 0.542, -0.7 + i * 0.06, 0.003)); return g;
  },
  keyboard({ body = "#3a3e46", key = "#24272d", numpad = true, x = 0, z = 0 } = {}) {
    const g = new THREE.Group(); g.add(box(4.3, 0.1, 1.35, M(body, 0.4, 0.5), 0, 0.1, 0, 0.05));
    const k = M(key, 0.6); g.add(keys(15, 5, 0.172, 0.17, 0.032, k, 0.16, -0.55, -0.32), keys(15, 1, 0.172, 0.1, 0.032, k, 0.16, -0.55, -0.5, false));
    if (numpad) g.add(keys(4, 5, 0.172, 0.17, 0.032, k, 0.16, 1.62, -0.32, false), keys(4, 1, 0.172, 0.1, 0.032, k, 0.16, 1.62, -0.5, false));
    g.rotation.x = 0.07; g.position.set(x, 0.03, z); return G(g);
  },
  mouse({ body = "#2b2e35", x = 0, z = 0, s = 1, basic = false } = {}) {
    // A dome sculpted into a palm rest: narrower and lower toward the buttons.
    const geo = new THREE.SphereGeometry(1, 128, 64, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
    const W = basic ? 0.62 : 0.72, H = basic ? 0.5 : 0.7, L = 1.15;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;
      const front = Math.max(0, -pz), hump = 1 - front * 0.38;
      p.setXYZ(i, sq(px, 0.82) * W * (1 - front * 0.06) + (basic ? 0 : py * -0.06), sq(py, 0.72) * H * hump, sq(pz, 0.86) * L);
    }
    geo.computeVertexNormals();
    const shell = new THREE.Mesh(geo, M(body, 0.6)); shell.castShadow = shell.receiveShadow = true;
    const g = G(shell), top = basic ? 0.36 : 0.5;
    g.add(cyl(basic ? 0.12 : 0.17, basic ? 0.12 : 0.17, 0.13, basic ? M("#4b515c", 0.5) : chrome(), 0, top - 0.04, -0.68, "x"));
    g.add(box(0.014, 0.05, 0.4, dark(), 0, top + 0.02, -0.36, 0.004));
    if (!basic) g.add(box(0.5, 0.1, 1.2, M("#1f2227", 0.85), -0.66, 0.08, 0.1, 0.05), cyl(0.12, 0.12, 0.08, chrome(), -0.68, 0.36, -0.1, "x"));
    g.scale.setScalar(s); g.position.set(x, 0.02, z); return G(g);
  },
  combo() { return G(models.keyboard({ body: "#16181c", key: "#24272d", x: -0.5 }), models.mouse({ body: "#1b1d22", x: 2.35, z: 0.15, s: 0.5, basic: true })); },
  webcam() {
    const g = new THREE.Group(), b = M("#16181c", 0.45);
    g.add(box(2.6, 0.62, 0.55, b, 0, 1.25, 0, 0.27), box(2.45, 0.5, 0.04, glass(), 0, 1.25, 0.27, 0.2), cyl(0.29, 0.29, 0.08, M("#272b33", 0.3, 0.6), 0, 1.25, 0.29, "z"), cyl(0.2, 0.2, 0.04, glass(), 0, 1.25, 0.335, "z"), sph(0.13, glass(), 0, 1.25, 0.29), cyl(0.05, 0.05, 0.02, M("#5b3a78", 0.1, 0.8), 0.02, 1.27, 0.42, "z"));
    for (const s of [-1, 1]) { g.add(box(0.05, 0.16, 0.02, led("#cfe6ff"), s * 0.5, 1.25, 0.295, 0.01)); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) g.add(sph(0.012, dark(), s * (0.72 + c * 0.055), 1.17 + r * 0.055, 0.29)); }
    g.add(box(0.7, 0.62, 0.12, b, 0, 0.72, -0.1, 0.04), box(1.0, 0.09, 1.0, b, 0, 0.42, 0.1, 0.03), box(0.95, 0.42, 0.1, b, 0, 0.21, -0.35, 0.03)); return g;
  },
  headset() {
    const g = new THREE.Group(), b = M("#1c1e23", 0.5), pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); pts.push([Math.cos(a) * 1.12, 1.35 + Math.sin(a) * 1.3, 0]); }
    g.add(tube(pts, 0.075, b)); const pad = pts.slice(6, 19).map(([x, y]) => [x * 0.93, 1.35 + (y - 1.35) * 0.93, 0]); const p = tube(pad, 0.1, M("#2b2e35", 0.95)); g.add(p);
    for (const s of [-1, 1]) { const c = G(cyl(0.58, 0.58, 0.2, b, 0, 0, 0, "x"), cyl(0.44, 0.44, 0.03, M("#30343c", 0.3, 0.5), s * 0.11, 0, 0, "x")); const cu = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.17, 24, 64), M("#0f1013", 0.95)); cu.rotation.y = Math.PI / 2; cu.position.x = -s * 0.17; cu.castShadow = true; c.add(cu); c.position.set(s * 1.12, 0.95, 0); c.rotation.z = s * 0.08; g.add(c, box(0.1, 0.55, 0.16, chrome(), s * 1.13, 1.42, 0, 0.03)); }
    g.add(tube([[1.2, 0.75, 0.15], [1.15, 0.4, 0.75], [0.7, 0.3, 1.25], [0.25, 0.38, 1.4]], 0.032, b)); const mic = box(0.3, 0.13, 0.13, M("#0f1013", 0.9), 0.15, 0.4, 1.42, 0.06); g.add(mic); g.position.y = -0.2; return G(g);
  },
  tablet({ body = "#8d9691" } = {}) {
    const mk = () => { const t = G(box(3.1, 2.1, 0.08, M(body, 0.35, 0.8), 0, 0, 0, 0.04), box(3.02, 2.02, 0.012, glass(), 0, 0, 0.037, 0.006), screen(2.8, 1.8, 0, 0, 0.0445, "plain", 2), cyl(0.014, 0.014, 0.006, dark(), 0, 0.96, 0.044, "z")); return t; };
    const a = mk(); a.rotation.x = -0.28; a.position.y = 1.03; const pen = cyl(0.045, 0.045, 1.9, M("#eef0f2", 0.4), 0.3, 0.05, 1.05, "x"); pen.rotation.y = 0.2; const prop = box(1.2, 1.3, 0.05, M("#3a4042", 0.6), 0, 0.6, -0.62, 0.02); prop.rotation.x = 0.35; return G(a, pen, prop);
  },
  projector() {
    const g = new THREE.Group(), w = M("#c9cfd7", 0.45); g.add(box(3.1, 0.82, 2.2, w, 0, 0.5, 0, 0.12), box(3.12, 0.1, 2.22, M("#d5dae0", 0.5), 0, 0.42, 0, 0.05));
    g.add(cyl(0.44, 0.44, 0.16, M("#22252b", 0.4, 0.3), 0.85, 0.55, 1.1, "z"), cyl(0.36, 0.36, 0.05, M("#0c0e12", 0.3), 0.85, 0.55, 1.17, "z")); const l = sph(0.33, M("#16264a", 0.03, 0.3, { clearcoat: 1 }), 0.85, 0.55, 1.02); l.scale.z = 0.65; g.add(l);
    g.add(vents(9, 1.4, 0.022, 0.05, -0.6, 0.35, 1.105), box(0.85, 0.02, 0.45, M("#e3e7ec", 0.5), -0.75, 0.915, 0.35, 0.008)); for (let i = 0; i < 6; i++) g.add(cyl(0.05, 0.05, 0.02, M(i ? "#9aa3b0" : "#3a8dff", 0.4), -1.05 + (i % 3) * 0.28, 0.93, 0.25 + Math.floor(i / 3) * 0.2)); g.add(box(0.5, 0.02, 0.2, M("#d5dae0", 0.5), 0.85, 0.915, 0.75, 0.01));
    for (const x of [-1.25, 1.25]) g.add(cyl(0.08, 0.08, 0.1, dark(), x, 0.05, 0.85)); return g;
  },
};

// Homepage hero: one composed desk of catalog equipment.
models.heroScene = () => {
  const place = (o, x, y, z, ry = 0, s = 1) => { o.position.x += x; o.position.y += y; o.position.z += z; o.rotation.y += ry; o.scale.multiplyScalar(s); return o; };
  return G(
    place(models.monitor({ w: 4.0, h: 2.28, hue: 0 }), -0.35, 0, -1.3, 0.16, 1.15),
    place(models.laptop({ body: "#8b919b", key: "#1c1f25", hue: 1 }), 1.95, 0, 0.75, -0.42, 0.88),
    place(models.tower({ server: true, body: "#1b2029", stripe: "#2a303b" }), -3.6, 0, -0.9, 0.42, 1.08),
    place(models.switch24({ sfp: 4, body: "#20344d" }), -2.35, 0, 1.25, 0.34, 0.62),
    place(models.gateway({ body: "#2a2f39" }), -2.4, 0.3, 1.2, 0.34, 0.55),
    place(models.turretCam(), 4.35, 0, 0.1, -0.5, 0.62),
  );
};
