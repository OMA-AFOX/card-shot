// Tilts a flat picture in 3D. The maths is separate from the drawing so shadows can follow the same shape.
const RAD = Math.PI / 180;

/** Returns a function that takes a point on a w by h card (0,0 in the middle) to where it lands, with its depth */
export function lens(w, h, { x = 0, y = 0, z = 0 }) {
  const [sx, cx, sy, cy, sz, cz] = [x, y, z].flatMap((a) => [Math.sin(a * RAD), Math.cos(a * RAD)]), eye = Math.max(w, h) * 2.4;
  return (px, py) => {
    const ax = px * cz - py * sz, ay = px * sz + py * cz; // spin
    const by = ay * cx, bz = ay * sx; // lean back
    const qx = ax * cy + bz * sy, qz = -ax * sy + bz * cy, k = eye / (eye - qz); // turn to the side
    return { x: qx * k, y: by * k, k };
  };
}

/** The box around a tilted card */
export function bounds(w, h, turn) {
  const at = lens(w, h, turn), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at((a * w) / 2, (b * h) / 2)), xs = c.map((p) => p.x), ys = c.map((p) => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  return { w: right - left, h: bottom - top, x: (left + right) / 2, y: (top + bottom) / 2 };
}

/** Traces a rounded card as it looks once tilted */
export function outline(g, w, h, r, turn, ox, oy) {
  const at = lens(w, h, turn), pts = [], q = Math.min(r, w / 2, h / 2);
  for (const [cx, cy, a0] of [[w / 2 - q, -h / 2 + q, -90], [w / 2 - q, h / 2 - q, 0], [-w / 2 + q, h / 2 - q, 90], [-w / 2 + q, -h / 2 + q, 180]]) for (let i = 0; i <= 8; i++) { const a = (a0 + (i / 8) * 90) * RAD; pts.push(at(cx + Math.cos(a) * q, cy + Math.sin(a) * q)); }
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(ox + p.x, oy + p.y) : g.moveTo(ox + p.x, oy + p.y))); g.closePath();
}

let gl = null, canvas = null, program = null, texture = null, place = null;
function begin() {
  canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true }); if (!gl) return false;
  const part = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
  program = gl.createProgram();
  gl.attachShader(program, part(gl.VERTEX_SHADER, '#version 300 es\nin vec4 at; in vec2 uv; out vec2 t; void main(){ t = uv; gl_Position = at; }'));
  gl.attachShader(program, part(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; in vec2 t; uniform sampler2D pic; out vec4 c; void main(){ c = texture(pic, t); }'));
  gl.linkProgram(program); gl.useProgram(program); texture = gl.createTexture(); place = gl.createBuffer(); return true;
}

/** Draws `card` (a canvas with a clear margin of `m` pixels) tilted, on a clear canvas the size of the finished picture */
export function tilt(card, m, size, turn, W, H, ox, oy) {
  if (!gl && !begin()) return null;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, card); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  const at = lens(size.w, size.h, turn), fx = (card.width / (card.width - 2 * m)) * (size.w / 2), fy = (card.height / (card.height - 2 * m)) * (size.h / 2), data = [];
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = at(a * fx, b * fy), w = 1 / p.k; data.push((((ox + p.x) / W) * 2 - 1) * w, (1 - ((oy + p.y) / H) * 2) * w, 0, w, (a + 1) / 2, (b + 1) / 2); }
  gl.bindBuffer(gl.ARRAY_BUFFER, place); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
  for (const [name, n, off] of [['at', 4, 0], ['uv', 2, 16]]) { const l = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 24, off); }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return canvas;
}
