// Card Shot: everything is drawn on one canvas in the browser. No picture leaves the page.
const $ = (id) => document.getElementById(id);
const canvas = $('out'), g = canvas.getContext('2d');
const LONG = 1600; // pixels along the longest side of the saved picture
const RATIOS = { '3:2': 3 / 2, '16:9': 16 / 9, '1:1': 1, '4:5': 4 / 5, 'As it is': 0 };
const BACKS = {
  'From the picture': null, Dusk: ['#ff9a6b', '#7b3fe4'], Sea: ['#5ee7df', '#2660d8'], Moss: ['#d3e8a1', '#2f7d5b'], Sand: ['#fbe7c6', '#f2b8a0'], Ink: ['#3b3b4f', '#0f0f18'], White: ['#ffffff', '#ffffff'],
};
const s = { img: null, name: 'card-shot', ratio: '3:2', back: 'Dusk', x: 0.5, y: 0, own: ['#cccccc', '#888888'] };

function chips(id, items, key, paint) {
  $(id).append(...Object.keys(items).map((name) => {
    const b = document.createElement('button'); b.type = 'button';
    if (paint) { b.setAttribute('aria-label', name); b.title = name; paint(b, items[name]); } else b.textContent = name;
    b.setAttribute('aria-pressed', s[key] === name);
    b.addEventListener('click', () => { s[key] = name; for (const o of $(id).children) o.setAttribute('aria-pressed', o === b); draw(); });
    return b;
  }));
}
const css = (c) => `linear-gradient(135deg, ${c[0]}, ${c[1]})`;
chips('ratio', RATIOS, 'ratio');
chips('bg', BACKS, 'back', (b, c) => { b.style.background = c ? css(c) : css(s.own); });

function draw() {
  const { img } = s; if (!img) return;
  const pad = Number($('pad').value) / 100, bar = $('bar').checked, zoom = Number($('zoom').value);
  const own = img.width / img.height, ratio = RATIOS[s.ratio] || own;
  const w = ratio >= 1 ? LONG : Math.round(LONG * ratio), h = ratio >= 1 ? Math.round(LONG / ratio) : LONG;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const gap = LONG * pad, r = (LONG * Number($('round').value)) / 100, top = bar ? LONG * 0.032 : 0;
  const box = { x: gap, y: gap, w: w - gap * 2, h: h - gap * 2 };

  const [c1, c2] = BACKS[s.back] ?? s.own, back = g.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, c1); back.addColorStop(1, c2);
  g.fillStyle = back; g.fillRect(0, 0, w, h);

  const shape = () => { g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, r); };
  if ($('shadow').checked && gap) { g.save(); g.shadowColor = 'rgba(10, 8, 30, .42)'; g.shadowBlur = LONG * 0.035; g.shadowOffsetY = LONG * 0.014; g.fillStyle = '#fff'; shape(); g.fill(); g.restore(); }
  g.save(); shape(); g.clip();
  g.fillStyle = '#fff'; g.fillRect(box.x, box.y, box.w, box.h);
  if (bar) {
    g.fillStyle = '#f1f1f4'; g.fillRect(box.x, box.y, box.w, top);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(box.x + top * (0.75 + i * 0.62), box.y + top / 2, top * 0.18, 0, 7); g.fill(); });
  }
  // Fill the space, then let zoom and dragging choose which part shows
  const vh = box.h - top, scale = Math.max(box.w / img.width, vh / img.height) * zoom, iw = img.width * scale, ih = img.height * scale;
  s.room = { x: iw - box.w, y: ih - vh };
  g.beginPath(); g.rect(box.x, box.y + top, box.w, vh); g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, box.x - s.room.x * s.x, box.y + top - s.room.y * s.y, iw, ih);
  g.restore();
  $('size').textContent = `${w} × ${h} pixels`;
  $('tip').hidden = s.room.x < 1 && s.room.y < 1;
}

/** Two colours taken from the picture itself, for a background that matches */
function ownColours(img) {
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(img, 0, 0, 24, 24);
  const d = k.getImageData(0, 0, 24, 24).data; let best = [120, 130, 160], score = -1;
  for (let i = 0; i < d.length; i += 4) { const p = [d[i], d[i + 1], d[i + 2]], sat = Math.max(...p) - Math.min(...p); if (sat > score) { score = sat; best = p; } }
  const mix = (to, t) => `rgb(${best.map((v) => Math.round(v + (to - v) * t)).join(',')})`;
  return [mix(255, 0.45), mix(0, 0.35)];
}

function use(img, name) {
  s.img = img; s.name = name; s.x = 0.5; s.y = 0; $('zoom').value = 1; $('err').textContent = '';
  s.own = ownColours(img); $('bg').firstElementChild.style.background = css(s.own);
  draw();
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
addEventListener('paste', (e) => open([...e.clipboardData.files][0]));
addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', (e) => { e.preventDefault(); $('drop').classList.remove('over'); open(e.dataTransfer.files[0]); });
for (const id of ['zoom', 'pad', 'round', 'bar', 'shadow']) $(id).addEventListener('input', draw);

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

$('save').addEventListener('click', () => canvas.toBlob((blob) => {
  const a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = `${s.name}-card.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}, 'image/png'));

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
