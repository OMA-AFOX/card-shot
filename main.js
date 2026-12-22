// Card Shot: everything is drawn in the browser. No picture leaves the page.
import { bounds, outline, tilt } from './tilt.js';

const $ = (id) => document.getElementById(id), canvas = $('out');
const LONG = 1800; // pixels along the longest side of the saved picture
const RATIOS = { 'Website 3:2': 3 / 2, 'LinkedIn or X': 1200 / 627, Square: 1, 'Instagram 4:5': 4 / 5, 'Story 9:16': 9 / 16, 'As it is': 0 };
const FRAMES = { None: 'none', Browser: 'browser', Phone: 'phone', Laptop: 'laptop' };
// Each background is a base colour and a few soft lights: [colour, across, down, size]
const BACKS = {
  'From the picture': null,
  Dusk: ['#7b3fe4', ['#ff9a6b', 0, 0, 1], ['#ff5f8f', 0.75, 0.05, 0.75], ['#4326b8', 1, 1, 0.9]],
  Sea: ['#1f5fd6', ['#5ee7df', 0, 0, 0.95], ['#7fb2ff', 0.9, 0.1, 0.6], ['#10318f', 1, 1, 0.9]],
  Aurora: ['#0d1236', ['#19e0a5', 0.15, 0.1, 0.7], ['#7a4bff', 0.85, 0.2, 0.75], ['#0a7bd1', 0.4, 1, 0.7]],
  Candy: ['#ffb3d1', ['#ffe29a', 0, 0.1, 0.8], ['#ff7ab8', 1, 0, 0.8], ['#b79bff', 0.8, 1, 0.8]],
  Moss: ['#3d8d68', ['#d9efa5', 0, 0, 0.95], ['#1d5c4a', 1, 1, 0.9]],
  Sand: ['#f4c5a8', ['#fff0d6', 0, 0, 1], ['#f2a48c', 1, 1, 0.8]],
  Ink: ['#15151f', ['#4a4a66', 0.1, 0, 0.9], ['#26263a', 1, 0.6, 0.7]],
  White: ['#ffffff'],
};
const LOOKS = {
  Tilted: { frame: 'Browser', back: 'Dusk', ty: -22, tx: 14, tz: 4, pad: 7 }, Neat: { frame: 'Browser', back: 'Sea', ty: 0, tx: 0, tz: 0, pad: 7 },
  Phone: { frame: 'Phone', back: 'Candy', ty: 24, tx: 10, tz: -6, pad: 5 }, Laptop: { frame: 'Laptop', back: 'Aurora', ty: 0, tx: 0, tz: 0, pad: 7 },
};
const s = { img: null, name: 'card-shot', ratio: 'Website 3:2', back: 'Dusk', frame: 'Browser', x: 0.5, y: 0, own: null };

const paintBack = (g, w, h, name, own) => {
  const [base, ...lights] = BACKS[name] ?? own ?? ['#99a']; g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const [c, x, y, r] of lights) { const R = Math.hypot(w, h) * r * 0.85, l = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, R); l.addColorStop(0, c); l.addColorStop(1, `${c}00`); g.fillStyle = l; g.fillRect(0, 0, w, h); }
};
const small = (name) => { const c = document.createElement('canvas'); c.width = c.height = 38; paintBack(c.getContext('2d'), 38, 38, name, s.own); return `url(${c.toDataURL()})`; };

function chips(id, items, key, swatch) {
  $(id).append(...Object.keys(items).map((name) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.name = name;
    if (swatch) { b.setAttribute('aria-label', name); b.title = name; b.style.backgroundImage = small(name); } else b.textContent = name;
    b.addEventListener('click', () => { s[key] = name; sync(); }); return b;
  }));
}
chips('ratio', RATIOS, 'ratio'); chips('frame', FRAMES, 'frame'); chips('bg', BACKS, 'back', true);
function sync() {
  for (const [id, key] of [['ratio', 'ratio'], ['frame', 'frame'], ['bg', 'back']]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.name === s[key]);
  $('urlRow').hidden = s.frame !== 'Browser'; draw();
}

const settings = () => ({ ratio: s.ratio, frame: FRAMES[s.frame], back: s.back, pad: +$('pad').value / 100, round: +$('round').value / 100, zoom: +$('zoom').value, turn: { x: +$('tx').value, y: +$('ty').value, z: +$('tz').value }, caption: $('caption').value.trim(), url: $('url').value.trim(), shadow: $('shadow').checked });

/** Paints the whole picture onto `out`. `long` is its longest side in pixels. */
function paint(out, o, long) {
  const { img } = s, own = img.width / img.height, ratio = RATIOS[o.ratio] || own, W = Math.round(ratio >= 1 ? long : long * ratio), H = Math.round(ratio >= 1 ? long / ratio : long), g = out.getContext('2d', { willReadFrequently: false });
  if (out.width !== W || out.height !== H) { out.width = W; out.height = H; }
  paintBack(g, W, H, o.back, s.own);

  // Caption
  const gap = long * o.pad; let top = gap;
  if (o.caption) {
    let size = long * 0.048; g.font = `700 ${size}px "Segoe UI", "Helvetica Neue", system-ui, sans-serif`; const wide = g.measureText(o.caption).width, room = W - Math.max(gap, long * 0.05) * 2; if (wide > room) { size *= room / wide; g.font = `700 ${size}px "Segoe UI", "Helvetica Neue", system-ui, sans-serif`; }
    const mark = Math.max(gap, long * 0.045), p = g.getImageData(Math.floor(W / 2), Math.floor(mark + size / 2), 1, 1).data; g.fillStyle = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11 > 165 ? '#16161d' : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(o.caption, W / 2, mark); top = mark + size * 1.2 + long * 0.035;
  }
  const box = { w: W - gap * 2, h: H - top - gap, x: W / 2, y: (top + H - gap) / 2 };

  // How big the card is: as large as fits once tilted
  const shape = o.frame === 'phone' ? 9 / 19.2 : o.frame === 'laptop' ? 1.5 : Math.min(2.2, Math.max(0.5, box.w / box.h)), b = bounds(shape, 1, o.turn), fit = Math.min(box.w / b.w, box.h / b.h), cw = shape * fit, ch = fit, ox = box.x - b.x * fit, oy = box.y - b.y * fit;
  const flat = !o.turn.x && !o.turn.y && !o.turn.z, k = flat ? 1 : 1.25, m = flat ? 0 : 6, card = flat ? null : document.createElement('canvas'), c = flat ? g : card.getContext('2d');
  if (card) { card.width = Math.round(cw * k + m * 2); card.height = Math.round(ch * k + m * 2); }
  const r = o.frame === 'phone' ? cw * 0.155 : o.frame === 'laptop' ? cw * 0.022 : long * o.round, solid = o.frame !== 'laptop';
  if (o.shadow && gap && solid) for (const [blur, drop, dark] of [[0.045, 0.022, 0.36], [0.012, 0.006, 0.22]]) { g.save(); g.shadowColor = `rgba(8, 6, 28, ${dark})`; g.shadowBlur = long * blur; g.shadowOffsetY = long * drop; g.shadowOffsetX = o.turn.y ? -Math.sign(o.turn.y) * long * drop * 0.6 : 0; g.fillStyle = '#333'; outline(g, cw, ch, r, o.turn, ox, oy); g.fill(); g.restore(); }

  c.save(); if (flat) c.translate(ox - cw / 2, oy - ch / 2); else { c.translate(m, m); c.scale(k, k); }
  s.room = frame(c, o, cw, ch, r, long); c.restore();
  if (!flat) { const t = tilt(card, m, { w: cw, h: ch }, o.turn, W, H, ox, oy); if (t) g.drawImage(t, 0, 0); else g.drawImage(card, ox - cw / 2, oy - ch / 2, cw, ch); }
  return { W, H };
}

/** Draws the card face-on: the frame, then the picture inside it. Returns how far the picture can be dragged. */
function frame(c, o, w, h, r, long) {
  const round = (x, y, ww, hh, rr) => { c.beginPath(); c.roundRect(x, y, ww, hh, rr); };
  let view = { x: 0, y: 0, w, h, r };
  if (o.frame === 'browser') {
    const bar = long * 0.036; round(0, 0, w, h, r); c.fillStyle = '#f3f3f6'; c.fill(); view = { x: 0, y: bar, w, h: h - bar, r: [0, 0, r, r] };
    ['#ff5f57', '#febc2e', '#28c840'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(bar * (0.7 + i * 0.55), bar / 2, bar * 0.165, 0, 7); c.fill(); });
    round(w * 0.27, bar * 0.2, w * 0.46, bar * 0.6, bar * 0.3); c.fillStyle = '#e3e3ea'; c.fill(); c.save(); c.clip(); c.fillStyle = '#5d5d6b'; c.font = `500 ${bar * 0.36}px "Segoe UI", "Helvetica Neue", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.url, w / 2, bar * 0.52); c.restore();
  } else if (o.frame === 'phone') {
    const e = w * 0.036, metal = c.createLinearGradient(0, 0, w, h); metal.addColorStop(0, '#5a5a63'); metal.addColorStop(0.5, '#1d1d22'); metal.addColorStop(1, '#4a4a52'); round(0, 0, w, h, r); c.fillStyle = metal; c.fill(); round(e * 0.35, e * 0.35, w - e * 0.7, h - e * 0.7, r * 0.96); c.fillStyle = '#060608'; c.fill(); view = { x: e, y: e, w: w - e * 2, h: h - e * 2, r: r - e };
  } else if (o.frame === 'laptop') {
    const lid = { x: w * 0.09, y: 0, w: w * 0.82, h: h * 0.885 }, e = lid.w * 0.016, base = h * 0.885, shade = c.createRadialGradient(w / 2, h * 0.975, 0, w / 2, h * 0.975, w * 0.5);
    if (o.shadow) { c.save(); c.shadowColor = 'rgba(5, 4, 20, .55)'; c.shadowBlur = long * 0.04; c.shadowOffsetY = long * 0.018; c.fillStyle = '#222'; round(w * 0.02, base + h * 0.02, w * 0.96, h * 0.035, h * 0.02); c.fill(); c.restore(); }
    round(lid.x, 0, lid.w, lid.h, [r, r, 0, 0]); c.fillStyle = '#0c0c10'; c.fill(); c.strokeStyle = '#6f6f7a'; c.lineWidth = Math.max(1, w * 0.0018); c.stroke();
    const metal = c.createLinearGradient(0, base, 0, h * 0.955); metal.addColorStop(0, '#e4e4ea'); metal.addColorStop(0.35, '#c2c2cb'); metal.addColorStop(1, '#84848f'); round(0, base, w, h * 0.055, [h * 0.006, h * 0.006, h * 0.05, h * 0.05]); c.fillStyle = metal; c.fill(); round(w * 0.42, base, w * 0.16, h * 0.02, [0, 0, h * 0.018, h * 0.018]); c.fillStyle = '#a5a5af'; c.fill(); shade.addColorStop(0, '#000');
    view = { x: lid.x + e, y: e, w: lid.w - e * 2, h: lid.h - e * 2.2, r: r * 0.5 };
  }
  c.save(); round(view.x, view.y, view.w, view.h, view.r); c.clip(); c.fillStyle = '#fff'; c.fillRect(view.x, view.y, view.w, view.h);
  // Fill the space, then let zoom and dragging choose which part shows
  const { img } = s, scale = Math.max(view.w / img.width, view.h / img.height) * o.zoom, iw = img.width * scale, ih = img.height * scale, room = { x: iw - view.w, y: ih - view.h };
  c.imageSmoothingQuality = 'high'; c.drawImage(img, view.x - room.x * s.x, view.y - room.y * s.y, iw, ih);
  if (o.frame === 'phone' || o.frame === 'laptop') { const shine = c.createLinearGradient(view.x, view.y, view.x + view.w, view.y + view.h); shine.addColorStop(0, 'rgba(255,255,255,.13)'); shine.addColorStop(0.35, 'rgba(255,255,255,.03)'); shine.addColorStop(0.36, 'rgba(255,255,255,0)'); c.fillStyle = shine; c.fillRect(view.x, view.y, view.w, view.h); }
  c.restore();
  if (o.frame === 'phone') { round(w * 0.36, w * 0.075, w * 0.28, w * 0.078, w * 0.04); c.fillStyle = '#060608'; c.fill(); }
  return room;
}

let waiting = 0;
function draw() { if (!s.img || waiting) return; waiting = requestAnimationFrame(() => { waiting = 0; const { W, H } = paint(canvas, settings(), LONG); $('size').textContent = `${W} × ${H} pixels`; $('tip').hidden = s.room.x < 1 && s.room.y < 1; }); }

function looks() {
  $('looks').replaceChildren(...Object.entries(LOOKS).map(([name, l]) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'), keep = s.room; b.type = 'button'; t.textContent = name; b.append(c, t);
    paint(c, { ...settings(), ratio: 'Website 3:2', caption: '', zoom: 1, round: 0.016, shadow: true, frame: FRAMES[l.frame], back: l.back, pad: l.pad / 100, turn: { x: l.tx, y: l.ty, z: l.tz } }, 220); s.room = keep;
    b.addEventListener('click', () => { s.frame = l.frame; s.back = l.back; for (const k of ['tx', 'ty', 'tz', 'pad']) $(k).value = l[k]; sync(); }); return b;
  }));
}

/** Colours taken from the picture itself, for a background that matches */
function ownColours(img) {
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(img, 0, 0, 24, 24);
  const d = k.getImageData(0, 0, 24, 24).data; let best = [120, 130, 160], score = -1;
  for (let i = 0; i < d.length; i += 4) { const p = [d[i], d[i + 1], d[i + 2]], sat = Math.max(...p) - Math.min(...p); if (sat > score) { score = sat; best = p; } }
  const mix = (to, t) => `#${best.map((v) => Math.round(v + (to - v) * t).toString(16).padStart(2, '0')).join('')}`;
  return [mix(0, 0.12), [mix(255, 0.62), 0, 0, 1], [mix(0, 0.5), 1, 1, 0.9]];
}

function use(img, name) {
  s.img = img; s.name = name; s.x = 0.5; s.y = 0; $('zoom').value = 1; $('err').textContent = '';
  s.own = ownColours(img); $('bg').firstElementChild.style.backgroundImage = small('From the picture'); looks(); sync();
}

async function open(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { $('err').textContent = 'That isn’t a picture. Try a PNG or JPG.'; return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { if (img.width && img.height) use(img, file.name.replace(/\.[^.]+$/, '')); else img.onerror(); URL.revokeObjectURL(url); };
  img.onerror = () => { $('err').textContent = 'That picture wouldn’t open. Try saving it as a PNG first.'; };
  img.src = url;
}

$('file').addEventListener('change', (e) => { open(e.target.files[0]); e.target.value = ''; });
addEventListener('paste', (e) => { if (e.clipboardData.files.length) open(e.clipboardData.files[0]); });
addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', (e) => { e.preventDefault(); $('drop').classList.remove('over'); open(e.dataTransfer.files[0]); });
for (const id of ['zoom', 'pad', 'round', 'shadow', 'tx', 'ty', 'tz', 'caption', 'url']) $(id).addEventListener('input', draw);

let grab = null;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); grab = { x: e.clientX, y: e.clientY, sx: s.x, sy: s.y }; });
canvas.addEventListener('pointermove', (e) => {
  if (!grab) return;
  const k = canvas.width / canvas.getBoundingClientRect().width, keep = (n) => Math.min(1, Math.max(0, n));
  if (s.room.x > 1) s.x = keep(grab.sx - ((e.clientX - grab.x) * k) / s.room.x);
  if (s.room.y > 1) s.y = keep(grab.sy - ((e.clientY - grab.y) * k) / s.room.y);
  draw();
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { grab = null; });

const png = () => new Promise((done) => { canvas.toBlob(done, 'image/png'); });
$('save').addEventListener('click', async () => { const a = document.createElement('a'), url = URL.createObjectURL(await png()); a.href = url; a.download = `${s.name}-card.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); });
$('copy').addEventListener('click', async (e) => {
  const b = e.currentTarget; b.textContent = 'Copying…';
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); b.textContent = 'Copied'; } catch { b.textContent = 'Can’t copy here'; }
  setTimeout(() => { b.textContent = 'Copy picture'; }, 1800);
});

// A made-up screenshot to play with until you add your own
const demo = document.createElement('canvas'); demo.width = 1440; demo.height = 1100;
const d = demo.getContext('2d'), rect = (c, x, y, w, h, r = 10) => { d.fillStyle = c; d.beginPath(); d.roundRect(x, y, w, h, r); d.fill(); };
d.fillStyle = '#fbfbfd'; d.fillRect(0, 0, 1440, 1100); rect('#20223a', 0, 0, 250, 1100, 0);
rect('#ff7a59', 40, 44, 44, 44, 22); for (let i = 0; i < 6; i++) rect(i === 1 ? '#ffffff' : '#565a7d', 44, 150 + i * 58, 100 + ((i * 37) % 60), 14);
rect('#20223a', 310, 64, 330, 30); rect('#c5c7d6', 310, 116, 470, 14); rect('#ff7a59', 1220, 60, 160, 48, 12);
[['#e9e6ff', '#6a5cff'], ['#dff5ea', '#1f9d6b'], ['#ffeadf', '#ff7a59']].forEach(([a, b], i) => { rect(a, 310 + i * 365, 180, 340, 150, 18); rect(b, 340 + i * 365, 214, 120, 28); rect(b, 340 + i * 365, 268, 200, 12); });
rect('#ffffff', 310, 370, 1070, 380, 18); d.strokeStyle = '#e4e5ee'; d.lineWidth = 2; d.stroke();
[120, 190, 150, 240, 210, 280, 230, 310, 260, 330].forEach((v, i) => rect(i === 9 ? '#ff7a59' : '#6a5cff', 352 + i * 101, 720 - v, 60, v - 10, 8));
for (let i = 0; i < 4; i++) { rect('#e4e5ee', 310, 800 + i * 70, 1070, 2, 0); rect('#20223a', 330, 826 + i * 70, 180 + i * 34, 14); rect('#c5c7d6', 1180, 826 + i * 70, 160, 14); }
use(demo, 'example');
