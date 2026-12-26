// The petal field: one canvas behind the page, thousands of small petals.
// Every element with data-stage is a place where the petals land and form a picture.
// Between two places they fly, driven only by how far you have scrolled.
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const VERT = `
attribute vec4 a, b;      // x, y in the shape (-1..1), angle, size
attribute vec3 ca, cb;    // colour in each shape
attribute vec2 r;         // two random numbers per petal
uniform vec4 ra, rb;      // landing box: centre x, centre y, half width, half height
uniform float seen_;      // how visible the petals are
uniform vec2 view, mouse;
uniform float mix_, time, dpr;
varying vec3 col; varying float ang, alpha;
void main() {
  float k = clamp(mix_ * 1.7 - r.x * .7, 0., 1.);
  k = k * k * (3. - 2. * k);
  vec2 pa = ra.xy + a.xy * ra.zw, pb = rb.xy + b.xy * rb.zw;
  vec2 p = mix(pa, pb, k);
  float fly = sin(k * 3.14159);
  float t = time * .5 + r.y * 40.;
  p += fly * vec2(sin(t + p.y * .004) * 190. + (r.y - .5) * view.x * .5, cos(t * .8 + p.x * .004) * 130.);
  float breathe = time * .9 + a.x * 3. + a.y * 2.;
  p += (1. - fly) * vec2(sin(breathe), cos(breathe * 1.1)) * 1.6;
  vec2 d = p - mouse; float l = length(d);
  float push = smoothstep(130., 0., l);
  p += d / max(l, 1.) * push * 58.;
  gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.);
  float size = mix(a.w * sqrt(ra.z * ra.w), b.w * sqrt(rb.z * rb.w), k);
  gl_PointSize = clamp(size * dpr * (1. + fly * .5 + push * .5), 1., 64.);
  ang = mix(a.z, b.z, k) + fly * (r.x * 9. - 4.) + push * 2. + sin(time + r.y * 6.28) * .1;
  col = mix(ca, cb, k);
  alpha = seen_ * (1. - fly * .82);
}`;
const FRAG = `
precision mediump float;
varying vec3 col; varying float ang, alpha;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float c = cos(ang), s = sin(ang);
  p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
  float w = .46 * (p.x * .5 + .5) + .06;          // narrow at the root, wide at the tip
  float e = max(abs(p.y) - w * (1. - smoothstep(.55, .98, p.x)), abs(p.x) - .96);
  float m = 1. - smoothstep(-.06, .06, e);
  if (m * alpha < .02) discard;
  gl_FragColor = vec4(col * m * alpha, m * alpha);
}`;

const RES = 300;
const lookAhead = document.createElement('canvas');
lookAhead.width = lookAhead.height = RES;

// Turns any drawing into landing spots. draw(ctx) paints in a box from -1 to 1.
export function shapeFrom(draw, n, { radial = true } = {}) {
  const c = lookAhead.getContext('2d', { willReadFrequently: true });
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, RES, RES);
  c.setTransform(RES / 2, 0, 0, RES / 2, RES / 2, RES / 2); draw(c);
  const px = c.getImageData(0, 0, RES, RES).data;
  const spots = [];
  for (let i = 0; i < RES * RES; i++) if (px[i * 4 + 3] > 110) spots.push(i);
  const at = new Float32Array(n * 4), color = new Float32Array(n * 3);
  if (!spots.length) return { at, color };
  const size = Math.sqrt((4 * spots.length) / (RES * RES) / n) * 2.5;
  const order = [];
  for (let i = 0; i < n; i++) order.push(spots[Math.floor(((i + Math.random()) / n) * spots.length)]);
  // Neighbours in one shape stay near each other in the next.
  const turn = (i) => Math.atan2(((i / RES) | 0) - RES / 2, (i % RES) - RES / 2);
  order.sort((x, y) => turn(x) - turn(y));
  order.forEach((s, i) => {
    const x = (((s % RES) + Math.random()) / RES) * 2 - 1, y = ((((s / RES) | 0) + Math.random()) / RES) * 2 - 1;
    at.set([x, y, radial ? Math.atan2(y, x) : -1.57 + (Math.random() - 0.5), size * (0.75 + Math.random() * 0.6)], i * 4);
    const shade = 0.86 + Math.random() * 0.2;
    color.set([0, 1, 2].map((k) => Math.min(1, (px[s * 4 + k] / 255) * shade)), i * 3);
  });
  return { at, color };
}

export function startField(canvas, shapes) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const small = innerWidth < 760;
  const N = small ? 5200 : 13000;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const U = Object.fromEntries(['ra', 'rb', 'view', 'mouse', 'mix_', 'time', 'dpr', 'seen_'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const attr = (name, size) => {
    const buf = gl.createBuffer(), loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    return (data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); };
  };
  const put = { a: attr('a', 4), ca: attr('ca', 3), b: attr('b', 4), cb: attr('cb', 3), r: attr('r', 2) };
  put.r(Float32Array.from({ length: N * 2 }, Math.random));

  const stages = [...document.querySelectorAll('[data-stage]')].map((el) => ({ el, shape: shapeFrom(shapes[el.dataset.stage](), N, shapes[el.dataset.stage].opts) }));
  const mouse = { x: -999, y: -999, tx: -999, ty: -999 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { if (mouse.x < -900) { mouse.x = e.clientX; mouse.y = e.clientY; } mouse.tx = e.clientX; mouse.ty = e.clientY; } }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.tx = -999; });

  let W, H, D, held = [-1, -1], dirty = true;
  const size = () => {
    D = Math.min(devicePixelRatio || 1, small ? 2 : 1.5); W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * D; canvas.height = H * D; gl.viewport(0, 0, canvas.width, canvas.height);
  };
  addEventListener('resize', size); size();

  const box = (s) => {
    const q = s.el.getBoundingClientRect();
    return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width / 2, h: q.height / 2 };
  };
  function frame(now) {
    const boxes = stages.map(box), mid = H / 2;
    let i = 0;
    while (i < stages.length - 2 && boxes[i + 1].y < mid) i++;
    const A = boxes[i], B = boxes[i + 1];
    const raw = (mid - A.y) / (B.y - A.y || 1);
    // Fly during the middle part of the trip only, so each picture holds still while you read.
    const gap = B.y - A.y, pad = Math.min(0.42, (H * 0.34) / Math.max(1, gap));
    const k = Math.min(1, Math.max(0, (raw - pad) / Math.max(0.1, 1 - pad * 2)));
    if (held[0] !== i || dirty) { put.a(stages[i].shape.at); put.ca(stages[i].shape.color); put.b(stages[i + 1].shape.at); put.cb(stages[i + 1].shape.color); held = [i]; dirty = false; }
    mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // While travelling, both boxes are held near the screen so the petals stay in sight.
    const near = (y) => Math.min(H * 1.1, Math.max(-H * 0.1, y));
    const ease = Math.sin(k * Math.PI);
    gl.uniform4f(U.ra, A.x, k > 0 ? A.y + (near(A.y) - A.y) * Math.min(1, k * 4) : A.y, A.w, A.h);
    gl.uniform4f(U.rb, B.x, k < 1 ? B.y + (near(B.y) - B.y) * Math.min(1, (1 - k) * 4) : B.y, B.w, B.h);
    gl.uniform1f(U.seen_, 1 - ease * (small ? 0.62 : 0.45));
    gl.uniform2f(U.view, W, H); gl.uniform2f(U.mouse, mouse.x, mouse.y);
    gl.uniform1f(U.mix_, k); gl.uniform1f(U.time, now / 1000); gl.uniform1f(U.dpr, D);
    gl.drawArrays(gl.POINTS, 0, N);
  }
  const still = calm();
  let running = false;
  const loop = (t) => { if (!running) return; frame(t); requestAnimationFrame(loop); };
  const run = (on) => { if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false; };
  if (still) { frame(0); addEventListener('scroll', () => requestAnimationFrame(() => frame(0)), { passive: true }); addEventListener('resize', () => frame(0)); }
  else { run(true); document.addEventListener('visibilitychange', () => run(!document.hidden)); }

  return {
    // Give one place a new picture; its petals rearrange over about a second.
    set(name, draw, opts) {
      const s = stages.find((x) => x.el.dataset.stage === name);
      if (!s) return;
      const to = shapeFrom(draw, N, opts);
      if (still) { s.shape = to; dirty = true; return frame(0); }
      const from = s.shape, now = { at: new Float32Array(N * 4), color: new Float32Array(N * 3) };
      const ticket = (s.ticket = {}); let t0;
      const step = (t) => {
        if (s.ticket !== ticket) return;
        t0 ??= t; const u = Math.min(1, (t - t0) / 1300);
        for (let i = 0; i < N; i++) {
          const w = Math.min(1, Math.max(0, u * 1.6 - (i / N) * 0.6)), e = w * w * (3 - 2 * w), out = Math.sin(e * 3.1416) * 0.28;
          const x = from.at[i * 4] + (to.at[i * 4] - from.at[i * 4]) * e, y = from.at[i * 4 + 1] + (to.at[i * 4 + 1] - from.at[i * 4 + 1]) * e;
          now.at[i * 4] = x - y * out; now.at[i * 4 + 1] = y + x * out;
          for (const j of [2, 3]) now.at[i * 4 + j] = from.at[i * 4 + j] + (to.at[i * 4 + j] - from.at[i * 4 + j]) * e;
          for (const j of [0, 1, 2]) now.color[i * 3 + j] = from.color[i * 3 + j] + (to.color[i * 3 + j] - from.color[i * 3 + j]) * e;
        }
        s.shape = u < 1 ? now : to; dirty = true;
        if (u < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  };
}
