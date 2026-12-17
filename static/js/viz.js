/* LayersAsFrames project page: interactive figures. No dependencies. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const COL = { I: '#1d232c', L4: '#1f4e99', L3: '#3b6fc4', L2: '#6b93d6', L1: '#9db5df' };
const use = (id, x, y, w, h, extra = '') => `<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
const tsym = k => (k === 'L1' ? 'L1' : 'T' + k[1]);
const onView = (el, fn, th = 0.3) => {
  const io = new IntersectionObserver(es => { for (const e of es) fn(e.isIntersecting); }, { threshold: th });
  io.observe(el);
  return io;
};
const press = (btns, on) => btns.forEach(b => b.setAttribute('aria-pressed', String(on(b))));

/* noise pattern used for latents */
{
  let s = 11;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  let h = '';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++)
    h += `<rect x="${x * 4}" y="${y * 4}" width="4" height="4" fill="hsl(218 12% ${38 + r() * 50 | 0}%)"/>`;
  const p = $('#nz');
  if (p) p.innerHTML = h;
}

/* ---------- 1. Hero: layers <-> frames ---------- */
function hero() {
  const st = $('#h-stage');
  if (!st) return;
  const sl = $('#h-t'), bL = $('#h-layers'), bF = $('#h-frames'), bP = $('#h-play');
  const items = [
    { k: 'I', sym: 'I', l0: 'Input image', l1: 'I (condition)', slot: 0, d: -1 },
    { k: 'L1', sym: 'L1', l0: 'L1 (back)', l1: 'L1', slot: 4, d: 0 },
    { k: 'L2', sym: 'T2', l0: 'L2', l1: 'L2', slot: 3, d: 1 },
    { k: 'L3', sym: 'T3', l0: 'L3', l1: 'L3', slot: 2, d: 2 },
    { k: 'L4', sym: 'T4', l0: 'L4 (front)', l1: 'L4', slot: 1, d: 3 }
  ];
  const film = document.createElement('div');
  film.className = 'h-film';
  st.append(film);
  const cap = document.createElement('div');
  cap.className = 'h-cap';
  cap.innerHTML = '<b>Layer decomposition:</b> one flat image in, an ordered stack of RGBA layers out';
  st.append(cap);
  const dec = document.createElement('div');
  dec.className = 'h-lab';
  dec.style.color = '#2f5fb3';
  dec.textContent = 'decompose →';
  st.append(dec);
  const axis = document.createElement('div');
  axis.className = 'h-axis';
  axis.innerHTML = '<span>earlier</span><i></i><span>frames, ordered by time</span><i class="arr"></i><span>later</span>';
  st.append(axis);
  for (const it of items) {
    const c = document.createElement('div');
    c.className = 'h-card';
    c.style.setProperty('--c', COL[it.k]);
    c.innerHTML = `<svg viewBox="0 0 160 100" aria-hidden="true">${use(it.sym, 0, 0, 160, 100)}</svg>`;
    st.append(c);
    it.el = c;
    const l = document.createElement('div');
    l.className = 'h-lab';
    st.append(l);
    it.lab = l;
  }
  let t = 0, W = 0, H = 0, L = null;
  function measure() {
    W = st.clientWidth; H = st.clientHeight;
    const nar = W < 640, pad = nar ? 2 : 16, gap = nar ? 5 : 14;
    const cw = Math.min(180, (W - 2 * pad - 4 * gap) / 5), ch = cw * 0.625;
    L = {
      nar, cw, ch, gap, x0: (W - (5 * cw + 4 * gap)) / 2, cy: H * 0.47 - ch / 2,
      is: nar ? 1.3 : 1.5, ix: nar ? 2 : W * 0.05, ss: nar ? 1.55 : 1.3, scx: W * (nar ? 0.6 : 0.6)
    };
    for (const it of items) { it.el.style.width = cw + 'px'; it.el.style.height = ch + 'px'; }
    film.style.top = (L.cy - 16) + 'px';
    film.style.height = (ch + 32) + 'px';
    axis.style.top = (L.cy + ch + 50) + 'px';
    render();
  }
  function render() {
    if (!L) return;
    const { cw, ch, gap, x0, cy, is, ix, ss, scx } = L;
    const midY = H * 0.53 - ch / 2, dy = ch * ss * 0.38;
    for (const it of items) {
      const lt = ease(clamp((t - it.slot * 0.05) / 0.8));
      const x1 = x0 + it.slot * (cw + gap), y1 = cy;
      let xs, ys, rx = 0, rz = 0, sc;
      if (it.d < 0) { sc = is; xs = ix + (cw * is - cw) / 2; ys = midY; }
      else { sc = ss; xs = scx - cw / 2; ys = midY + (1.5 - it.d) * dy; rx = 60; rz = -42; }
      it.el.style.transform = `translate(${lerp(xs, x1, lt)}px,${lerp(ys, y1, lt)}px) rotateX(${lerp(rx, 0, lt)}deg) rotateZ(${lerp(rz, 0, lt)}deg) scale(${lerp(sc, 1, lt)})`;
      let px0, py0, al0;
      if (it.d < 0) { px0 = xs + cw / 2; py0 = ys + ch / 2 + ch * is / 2 + 16; al0 = 50; }
      else { px0 = scx + cw * ss * 0.5 + 12; py0 = ys + ch / 2; al0 = 0; }
      const px1 = x1 + cw / 2, py1 = cy + ch + 30;
      it.lab.style.transform = `translate(${lerp(px0, px1, lt)}px,${lerp(py0, py1, lt)}px) translate(${-lerp(al0, 50, lt)}%,-50%)`;
      it.lab.textContent = lt < 0.5 ? it.l0 : it.l1;
    }
    film.style.opacity = clamp((t - 0.45) / 0.55);
    cap.style.opacity = 1 - clamp(t * 2.2);
    axis.style.opacity = clamp((t - 0.6) / 0.4);
    const dx = (ix + cw * is + scx - cw * ss * 0.48) / 2;
    dec.style.transform = `translate(${dx}px,${midY + ch / 2}px) translate(-50%,-50%)`;
    dec.style.opacity = L.nar ? 0 : 1 - clamp(t * 3);
  }
  let raf = 0, auto = !RM, tm = 0;
  const set = v => { t = v; sl.value = Math.round(t * 1000); press([bL], () => t < 0.5); press([bF], () => t >= 0.5); render(); };
  const go = (to, dur = 1700) => {
    cancelAnimationFrame(raf);
    const from = t, t0 = performance.now();
    const f = n => { const p = clamp((n - t0) / dur); set(lerp(from, to, ease(p))); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  const stop = () => { auto = false; clearTimeout(tm); bP.setAttribute('aria-pressed', 'false'); };
  const cycle = () => { if (!auto) return; go(t < 0.5 ? 1 : 0); tm = setTimeout(cycle, 4300); };
  sl.addEventListener('input', () => { stop(); cancelAnimationFrame(raf); set(sl.value / 1000); });
  bL.addEventListener('click', () => { stop(); go(0); });
  bF.addEventListener('click', () => { stop(); go(1); });
  bP.addEventListener('click', () => { if (auto) stop(); else { auto = true; bP.setAttribute('aria-pressed', 'true'); cycle(); } });
  const roHero = new ResizeObserver(measure);
  roHero.observe(st);
  measure();
  set(0);
  if (auto) { bP.setAttribute('aria-pressed', 'true'); tm = setTimeout(cycle, 900); }
}

/* ---------- 2. Layer editor ---------- */
function editor() {
  const ed = $('#ed');
  if (!ed) return;
  const poster = $('#ed-poster'), msg = $('#ed-msg'), stack = $('#ed-stack');
  const PAL = [
    ['#f2b234', '#ea6a2a', '#d8412f'], ['#5ab0ff', '#2f6fe8', '#1d3fa8'],
    ['#7fd18b', '#2e9e5b', '#1f6b3f'], ['#f4a6c8', '#c0479a', '#6d2a8c']
  ];
  const sw = $('#ed-sw');
  sw.innerHTML = PAL.map((p, i) => `<button type="button" class="sw" aria-label="Palette ${i + 1}" aria-pressed="${i === 0}" style="background:linear-gradient(135deg,${p[0]} 0 33%,${p[1]} 33% 66%,${p[2]} 66%)"></button>`).join('');
  const swb = $$('.sw', sw);
  swb.forEach((b, i) => b.addEventListener('click', () => {
    const p = PAL[i];
    ed.style.setProperty('--py', p[0]); ed.style.setProperty('--po', p[1]); ed.style.setProperty('--pr', p[2]);
    press(swb, x => x === b);
    say('Recolored L2. The photo and lettering are untouched.');
  }));
  const ms = [['L1', use('L1', 0, 0, 160, 100)], ['L2', '<rect width="160" height="100" fill="url(#ck)"/>' + use('L2', 0, 0, 160, 100)],
    ['L3', '<rect width="160" height="100" fill="url(#ck)"/>' + use('L3', 0, 0, 160, 100, 'class="l3"')], ['L4', '<rect width="160" height="100" fill="url(#ck)"/>' + use('L4', 0, 0, 160, 100)]];
  stack.innerHTML = ms.map(([k, h], i) => `<div class="ms" data-i="${i}" style="--c:${COL[k]}"><svg viewBox="0 0 160 100" ${k === 'L4' ? 'class="l4"' : ''}>${h}</svg></div>`).join('') + `<div class="ms comp" style="--c:#1d232c"><svg viewBox="0 0 160 100">${use('L1', 0, 0, 160, 100)}${use('L2', 0, 0, 160, 100)}${use('L3', 0, 0, 160, 100, 'class="l3"')}<g class="l4">${use('L4', 0, 0, 160, 100)}</g></svg></div><div class="ms-cap"></div>`;
  const cards = $$('.ms', stack), mcap = $('.ms-cap', stack);
  let flat = false, dx = 0, dy = 0, drag = null;
  const say = s => { msg.textContent = s; };
  const layout = () => {
    cards.forEach((c, i) => { c.style.transform = `translateY(${flat || i > 3 ? 0 : (1.5 - i) * 30}px) rotateX(58deg) rotateZ(-40deg)`; });
    mcap.textContent = flat ? '1 flat image' : '4 RGBA layers';
  };
  const apply = () => $$('.l3', ed).forEach(u => u.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`));
  const mode = $$('[data-m]', ed);
  mode.forEach(b => b.addEventListener('click', () => {
    flat = b.dataset.m === 'flat';
    ed.classList.toggle('flat', flat);
    press(mode, x => x === b);
    layout();
    say(flat ? 'One flat image. The layers are gone, so every edit means repainting pixels.' : 'Layers are back. Drag the photo, recolor the blocks, or remove the lettering.');
  }));
  const shake = () => { poster.classList.remove('shake'); void poster.offsetWidth; poster.classList.add('shake'); say('One flat image. There is no photo layer to grab.'); };
  const units = e => { const r = poster.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 160, (e.clientY - r.top) / r.height * 100]; };
  poster.addEventListener('pointerdown', e => {
    if (flat) { shake(); return; }
    const [ux, uy] = units(e);
    if (ux < 57 + dx || ux > 105 + dx || uy < 22 + dy || uy > 83 + dy) { say('Grab the photo in the middle to move it.'); return; }
    drag = { x: ux - dx, y: uy - dy };
    poster.setPointerCapture(e.pointerId);
    poster.classList.add('drag');
  });
  poster.addEventListener('pointermove', e => {
    if (!drag) return;
    const [ux, uy] = units(e);
    dx = clamp(ux - drag.x, -56, 54); dy = clamp(uy - drag.y, -21, 16);
    apply();
  });
  const end = () => { if (drag) say('Moved L3. Nothing else changed, and what was behind it is already complete.'); drag = null; poster.classList.remove('drag'); };
  poster.addEventListener('pointerup', end);
  poster.addEventListener('pointercancel', end);
  poster.addEventListener('keydown', e => {
    const m = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
    if (!m) return;
    e.preventDefault();
    if (flat) { shake(); return; }
    dx = clamp(dx + m[0], -56, 54); dy = clamp(dy + m[1], -21, 16);
    apply();
  });
  $('#ed-reset').addEventListener('click', () => { dx = 0; dy = 0; apply(); say('Photo back in place.'); });
  const rm = $('#ed-rm');
  rm.addEventListener('click', () => {
    const on = !ed.classList.contains('no4');
    ed.classList.toggle('no4', on);
    rm.setAttribute('aria-pressed', String(on));
    rm.textContent = on ? 'Restore' : 'Remove';
    say(on ? 'Removed L4. The blocks and photo underneath are intact.' : 'Lettering restored.');
  });
  layout();
  say('Drag the photo, recolor the blocks, or remove the lettering.');
  /* a one-time nudge so the photo looks movable */
  if (!RM) {
    let done = false;
    const io = onView(ed, v => {
      if (!v || done) return;
      done = true; io.disconnect();
      const t0 = performance.now();
      const f = n => { const p = clamp((n - t0) / 1600); if (drag) return; dx = Math.sin(p * Math.PI * 2) * 14 * (1 - p); apply(); if (p < 1) requestAnimationFrame(f); };
      setTimeout(() => requestAnimationFrame(f), 500);
    }, 0.6);
  }
}

/* ---------- 3. Probe scrubber ---------- */
function probe() {
  const view = $('#pr-view');
  if (!view) return;
  const F = [
    { f: 0, h: 'Input', p: 'The design the model is conditioned on.' },
    { f: 8, h: 'Occlusion', p: 'The text in front starts to go.' },
    { f: 10, h: 'Depth order', p: 'Overlays leave one by one.' },
    { f: 24, h: 'Completion', p: 'What was hidden is filled in.' }
  ];
  const imgs = $$('img', view), sl = $('#pr-t'), n = $('#pr-n'), th = $('#pr-thumbs'), play = $('#pr-play');
  th.innerHTML = F.map((x, i) => `<button type="button" aria-pressed="${i === 0}" aria-label="Frame ${x.f}: ${x.h}"><img src="${imgs[i].getAttribute('src')}" alt=""><span>${x.f === 0 ? 'Input' : 'Frame ' + x.f}</span></button>`).join('');
  const tb = $$('button', th);
  let cur = -1, raf = 0;
  const show = v => {
    sl.value = v; n.textContent = Math.round(v);
    let i = 0;
    F.forEach((x, j) => { if (v >= x.f) i = j; });
    if (i === cur) return;
    cur = i;
    imgs.forEach((im, j) => im.classList.toggle('on', j === i));
    press(tb, b => b === tb[i]);
    $('#pr-fr').textContent = F[i].f === 0 ? 'Frame 0' : 'Frame ' + F[i].f;
    $('#pr-h').textContent = F[i].h;
    $('#pr-p').textContent = F[i].p;
  };
  const run = () => {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), D = 4800;
    const f = now => { const p = clamp((now - t0) / D); show(p * 24); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  sl.addEventListener('input', () => { cancelAnimationFrame(raf); show(+sl.value); });
  tb.forEach((b, i) => b.addEventListener('click', () => { cancelAnimationFrame(raf); show(F[i].f); }));
  play.addEventListener('click', run);
  show(0);
  if (!RM) { let once = false; const io = onView(view, v => { if (v && !once) { once = true; io.disconnect(); setTimeout(run, 400); } }, 0.6); }
}

/* ---------- 4. Method: five steps ---------- */
function method() {
  const svg = $('#m-svg');
  if (!svg) return;
  const LAY = ['L4', 'L3', 'L2', 'L1'], CX = [250, 455, 660, 865];
  const tx = (x, y, s, a = '') => `<text x="${x}" y="${y}" ${a}>${s}</text>`;
  let g1 = '', gF = '', g2 = '', gL = '', gC = '', g3 = '', g4 = '', g5 = '';
  /* step 1: layers, canvases, clip */
  g1 += tx(72, 30, 'Composite I', 'text-anchor="middle" font-size="13" font-weight="700"') + use('I', 22, 38, 100, 62.5) +
    '<rect x="22" y="38" width="100" height="62.5" fill="none" stroke="#1d232c" stroke-width="1.5"/><path d="M72 101 V176 H48.4 V196" stroke="#a7b0bd" fill="none"/>';
  LAY.forEach((k, i) => {
    const x = CX[i], c = COL[k], B = k === 'L1' ? 'L1' : 'B' + k[1], Wt = k === 'L1' ? 'L1' : 'W' + k[1];
    g1 += tx(x, 30, k + (k === 'L4' ? ' (front)' : k === 'L1' ? ' (back)' : ''), `text-anchor="middle" font-size="13" font-weight="700"`) +
      use(tsym(k), x - 50, 38, 100, 62.5) + `<rect x="${x - 50}" y="38" width="100" height="62.5" fill="none" stroke="${c}" stroke-width="1.5"/>` +
      `<path d="M${x} 101 V111 M${x - 36} 119 V111 H${x + 36} V119" stroke="#a7b0bd" fill="none"/>` +
      use(B, x - 66, 120, 60, 37.5) + use(Wt, x + 6, 120, 60, 37.5) +
      `<rect x="${x - 66}" y="120" width="60" height="37.5" fill="none" stroke="#c9d0d9"/><rect x="${x + 6}" y="120" width="60" height="37.5" fill="none" stroke="#c9d0d9"/>` +
      tx(x - 36, 172, 'over black', 'text-anchor="middle" font-size="11" class="mu"') + tx(x + 36, 172, 'over white', 'text-anchor="middle" font-size="11" class="mu"');
  });
  gF += '<rect x="14" y="186" width="972" height="54" rx="4" fill="#2b2f36" stroke="#2b2f36"/><rect x="14" y="189" width="972" height="5" fill="url(#spk)"/><rect x="14" y="232" width="972" height="5" fill="url(#spk)"/>';
  gF += `<g class="fr" style="transition-delay:0ms">${use('I', 26, 198, 44.8, 28)}<rect x="26" y="198" width="44.8" height="28" fill="none" stroke="#1d232c"/></g>` + tx(48.4, 258, 'frame 0', 'text-anchor="middle" font-size="11.5" class="mu"');
  const frameX = [];
  LAY.forEach((k, i) => {
    const x0 = CX[i] - 95, c = COL[k];
    for (let j = 0; j < 4; j++) {
      const fx = x0 + j * 48.3, id = k === 'L1' ? 'L1' : (j < 2 ? 'B' : 'W') + k[1];
      frameX.push([fx + 22.4, i]);
      gF += `<g class="fr" style="transition-delay:${(1 + i * 4 + j) * 70}ms">${use(id, fx, 198, 44.8, 28)}<rect x="${fx}" y="198" width="44.8" height="28" fill="none" stroke="${c}" stroke-opacity=".7"/></g>`;
    }
    gF += `<path d="M${x0} 245 H${x0 + 189.7}" stroke="${c}" stroke-width="2"/>` + tx(CX[i], 259, `${k}: 2 × black, 2 × white`, `text-anchor="middle" font-size="11.5"`);
  });
  /* step 2: VAE and latents */
  g2 += '<path class="fan" d="M48.4 227 V284"/>';
  frameX.forEach(([fx, i]) => { g2 += `<path class="fan" d="M${fx} 227 L${CX[i]} 284"/>`; });
  g2 += '<rect x="14" y="284" width="972" height="30" rx="6" fill="#eaf0fa" stroke="#2f5fb3"/>' +
    tx(500, 304, 'Video VAE encoder<tspan class="mu" font-weight="400">   frozen · 4 frames → 1 latent</tspan>', 'text-anchor="middle" font-size="14" font-weight="700"') +
    '<path d="M50 314 V340" stroke="#a7b0bd"/>' + CX.map(x => `<path d="M${x} 314 V338" stroke="#a7b0bd"/>`).join('');
  gL += use('I', 22, 342, 56, 35) + '<rect x="22" y="342" width="56" height="35" fill="none" stroke="#1d232c"/>' + tx(86, 362, 'c', 'font-size="15" font-weight="700" font-style="italic"');
  LAY.forEach((k, i) => {
    const x = CX[i] - 30, y = 344, c = COL[k];
    gL += `<path d="M${x} ${y} l8 -7 h60 l-8 7 z" fill="${c}" opacity=".55"/><path d="M${x + 60} ${y} l8 -7 v37.5 l-8 7 z" fill="${c}" opacity=".3"/>` +
      use(tsym(k), x, y, 60, 37.5) + `<rect class="nzr" x="${x}" y="${y}" width="60" height="37.5" fill="url(#nz)" opacity="0"/>` +
      `<rect x="${x}" y="${y}" width="60" height="37.5" fill="none" stroke="${c}" stroke-width="1.5"/>` +
      tx(CX[i], 400, 'latent of ' + k, `text-anchor="middle" font-size="11.5"`);
  });
  gC += tx(86, 377, 'clean', 'font-size="11.5" font-weight="700" class="ac"');
  /* step 3: noise */
  g3 += CX.map(x => tx(x + 44, 368, '+ ε', 'font-size="14" font-weight="700" class="ac"')).join('') +
    `<text x="560" y="440" text-anchor="middle" font-family="Noto Serif, Georgia, serif" font-size="22">x<tspan font-size="14" dy="5">σ</tspan><tspan dy="-5"> = (1 − σ) x</tspan><tspan font-size="14" dy="5">0</tspan><tspan dy="-5"> + σ ε</tspan></text>`;
  /* step 4: composite guidance */
  const pbox = (x, lab, hot) => `<rect x="${x - 14}" y="446" width="${hot ? 32 : 28}" height="22" rx="5" fill="#ffffff" stroke="#2f5fb3"/>` +
    `<text x="${x + (hot ? 2 : 0)}" y="461.5" text-anchor="middle" font-family="Noto Serif, Georgia, serif" font-style="italic" font-size="14">${lab}</text>` +
    (hot ? `<circle cx="${x + 18}" cy="446" r="4" fill="#2f5fb3"/>` : '');
  g4 += '<path d="M50 378 V446 M50 432 H95 V446" stroke="#2f5fb3" fill="none" stroke-width="1.5"/>' + pbox(50, 'P') + pbox(95, 'P<tspan font-size="10" dy="3">c</tspan>', true);
  CX.forEach(x => { g4 += `<path d="M${x} 386 V446" stroke="#a7b0bd"/>` + pbox(x, 'P') + `<path d="M${x} 468 V492" stroke="#a7b0bd"/>`; });
  g4 += '<path d="M50 468 V492" stroke="#a7b0bd"/><path d="M95 468 V500" stroke="#2f5fb3" stroke-width="1.5"/>' +
    '<path d="M50 500 H865" stroke="#2f5fb3" stroke-width="2"/><path class="bus-flow" d="M95 500 H865"/>' +
    [50, ...CX].map(x => `<circle cx="${x}" cy="500" r="8" fill="#ffffff" stroke="#2f5fb3" stroke-width="1.5"/><path d="M${x - 4.5} 500 H${x + 4.5} M${x} 495.5 V504.5" stroke="#2f5fb3" stroke-width="1.5"/>`).join('') +
    tx(557, 461, 'patch embedding', 'text-anchor="middle" font-size="12" class="ac"') +
    tx(557, 524, 'added to every frame’s tokens', 'text-anchor="middle" font-size="12" class="ac"') +
    tx(762, 524, 'only ~0.6M parameters', 'text-anchor="middle" font-size="12" class="ac"');
  /* step 5: DiT and outputs */
  g5 += [50, ...CX].map(x => `<path d="M${x} 508 V540" stroke="#a7b0bd"/>`).join('') +
    '<rect x="14" y="540" width="972" height="36" rx="8" fill="#eaf0fa" stroke="#2f5fb3"/>' +
    tx(30, 563, 'Video Diffusion Transformer', 'font-size="14" font-weight="700"') + tx(232, 563, 'frozen', 'font-size="12" class="mu"') +
    '<rect x="300" y="549" width="118" height="19" rx="9.5" fill="#ffffff" stroke="#2f5fb3"/>' + tx(359, 562.5, 'LoRA, trained', 'text-anchor="middle" font-size="11.5" class="ac"') +
    tx(968, 556, 'denoising step <tspan id="m-ktxt">30</tspan> / 30', 'text-anchor="end" font-size="12" class="mu"') +
    '<rect x="768" y="562" width="200" height="5" rx="2.5" fill="#d5deec"/><rect id="m-kbar" x="768" y="562" width="200" height="5" rx="2.5" fill="#2f5fb3"/>' +
    tx(30, 612, 'decode +', 'font-size="12" class="mu"') + tx(30, 628, 'matting →', 'font-size="12" class="mu"');
  LAY.forEach((k, i) => {
    const x = CX[i], c = COL[k];
    g5 += `<path d="M${x} 576 V590" stroke="#a7b0bd"/>` + use(tsym(k), x - 40, 592, 80, 50) +
      `<rect class="nzo" x="${x - 40}" y="592" width="80" height="50" fill="url(#nz)" opacity="0"/>` +
      `<rect x="${x - 40}" y="592" width="80" height="50" fill="none" stroke="${c}" stroke-width="1.5"/>` +
      `<text x="${x + 48}" y="622" font-size="14" font-weight="700">L̂<tspan font-size="10" dy="3">${k[1]}</tspan></text>`;
  });
  const G = [[g1, 1, 0, 0], [gF, 1, 0, 0], [g2, 2, 0, 0], [gL, 2, 0, 1], [gC, 3, 0, 1], [g3, 3, 3, 1], [g4, 4, 0, 0], [g5, 5, 0, 1]];
  svg.innerHTML = '<defs><pattern id="spk" width="12" height="5" patternUnits="userSpaceOnUse"><rect x="3" width="6" height="5" rx="1" fill="#e9ecf0"/></pattern></defs>' +
    G.map(([h, from, only, keep]) => `<g class="g" data-from="${from}" data-only="${only}" data-keep="${keep}">${h}</g>`).join('');
  const groups = $$('g.g', svg), nzr = $$('.nzr', svg), nzo = $$('.nzo', svg);
  const S = [
    ['A layered image becomes a video clip', 'The composite is frame 0. Each layer is rendered over a black and a white canvas and follows as r frames (r = 4 for Wan2.2, 8 for LTX-2.5).'],
    ['The frozen video VAE encodes the clip', 'The causal VAE compresses each group of r frames into one latent, so a K-layer image becomes 1 + K latents.'],
    ['Noise goes on the layers only', 'In training, noise is added to the layer latents. The composite latent c stays clean. Drag σ to see it.'],
    ['Composite guidance', 'A small trainable patch embedding adds the clean composite to the tokens of every frame.'],
    ['All layers are denoised jointly', 'At inference, the transformer with LoRA denoises every layer together from pure noise in 30 steps. Triangulation matting then recovers each RGBA layer.']
  ];
  const tabs = $('#m-steps');
  tabs.innerHTML = S.map((s, i) => `<button type="button" class="sbtn" aria-pressed="${i === 0}" aria-label="Step ${i + 1}: ${s[0]}">${i + 1}</button>`).join('');
  const tb = $$('button', tabs), sig = $('#m-sig'), kk = $('#m-k');
  let step = 1, k = 30, raf = 0, playT = 0;
  const sigma = () => +sig.value / 100;
  const sk = kv => { const u = 1 - kv / 30, s = 3; return s * u / (1 + (s - 1) * u); };
  const noise = () => {
    const nv = step < 3 ? 0 : step < 5 ? sigma() : sk(k);
    nzr.forEach(r => r.setAttribute('opacity', nv.toFixed(3)));
    nzo.forEach(r => r.setAttribute('opacity', (step === 5 ? sk(k) : 0).toFixed(3)));
    $('#m-ktxt').textContent = k;
    $('#m-kbar').setAttribute('width', (200 * k / 30).toFixed(1));
    $('#m-kv').textContent = k + '/30';
    $('#m-sigv').textContent = sigma().toFixed(2);
  };
  const show = n => {
    step = n;
    svg.classList.toggle('s1up', n >= 1);
    svg.classList.toggle('s2up', n >= 2);
    for (const g of groups) {
      const from = +g.dataset.from, only = +g.dataset.only, keep = g.dataset.keep === '1';
      const vis = only ? n === only : n >= from;
      g.style.opacity = vis ? (from < n && !keep ? 0.45 : 1) : (only ? 0 : 0.08);
    }
    $('#m-title').innerHTML = `<span class="n">${n}</span>${S[n - 1][0]}`;
    $('#m-text').textContent = S[n - 1][1];
    press(tb, b => b === tb[n - 1]);
    $$('.m-ctl').forEach(c => c.classList.toggle('on', +c.dataset.step === n));
    $('#m-prev').disabled = n === 1;
    $('#m-next').disabled = n === 5;
    noise();
  };
  const denoise = () => {
    cancelAnimationFrame(raf);
    if (RM) { k = 30; kk.value = 30; noise(); return; }
    const t0 = performance.now(), D = 3600;
    const f = now => { const p = clamp((now - t0) / D); k = Math.round(p * 30); kk.value = k; noise(); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  const goStep = n => { show(n); if (n === 5) denoise(); };
  const stopPlay = () => { clearTimeout(playT); $('#m-play').classList.remove('on'); };
  tb.forEach((b, i) => b.addEventListener('click', () => { stopPlay(); goStep(i + 1); }));
  $('#m-prev').addEventListener('click', () => { stopPlay(); goStep(Math.max(1, step - 1)); });
  $('#m-next').addEventListener('click', () => { stopPlay(); goStep(Math.min(5, step + 1)); });
  sig.addEventListener('input', noise);
  kk.addEventListener('input', () => { cancelAnimationFrame(raf); k = +kk.value; noise(); });
  $('#m-run').addEventListener('click', denoise);
  const play = () => {
    stopPlay();
    $('#m-play').classList.add('on');
    let n = 1;
    goStep(1);
    const next = () => { n++; if (n > 5) { stopPlay(); return; } goStep(n); playT = setTimeout(next, n === 5 ? 5200 : 4300); };
    playT = setTimeout(next, 4300);
  };
  $('#m-play').addEventListener('click', () => { if ($('#m-play').classList.contains('on')) stopPlay(); else play(); });
  show(1);
  if (!RM) { let once = false; const io = onView(svg, v => { if (v && !once) { once = true; io.disconnect(); play(); } }, 0.5); }
}

/* ---------- 4b. Triangulation matting, per pixel ---------- */
function matting() {
  const cb = $('#tm-b');
  if (!cb) return;
  const W = 240, H = 150;
  const src = document.createElement('canvas');
  src.width = W; src.height = H;
  const sx = src.getContext('2d', { willReadFrequently: true });
  const ctx = id => $(id).getContext('2d');
  const [xb, xw, xa, xc] = ['#tm-b', '#tm-w', '#tm-a', '#tm-c'].map(ctx);
  const col = $('#tm-col'), op = $('#tm-op');
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function draw() {
    const [r, g, b] = hex(col.value), o = +op.value / 100;
    $('#tm-opv').textContent = o.toFixed(2);
    sx.clearRect(0, 0, W, H);
    const gr = sx.createRadialGradient(88, 75, 0, 88, 75, 64);
    gr.addColorStop(0, `rgba(${r},${g},${b},${o})`);
    gr.addColorStop(0.5, `rgba(${r},${g},${b},${o * 0.8})`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    sx.fillStyle = gr;
    sx.beginPath(); sx.arc(88, 75, 64, 0, Math.PI * 2); sx.fill();
    sx.globalAlpha = o;
    sx.fillStyle = `rgb(${r},${g},${b})`;
    sx.beginPath(); sx.roundRect ? sx.roundRect(140, 42, 84, 66, 10) : sx.rect(140, 42, 84, 66); sx.fill();
    sx.fillStyle = '#ffffff';
    sx.font = '800 20px Inter, Arial, sans-serif';
    sx.textAlign = 'center';
    sx.fillText('RGBA', 182, 82);
    sx.globalAlpha = 1;
    const D = sx.getImageData(0, 0, W, H).data;
    const B = xb.createImageData(W, H), Wi = xw.createImageData(W, H), A = xa.createImageData(W, H), C = xc.createImageData(W, H);
    let err = 0;
    for (let i = 0, p = 0; i < D.length; i += 4, p++) {
      const a = D[i + 3] / 255;
      let s = 0;
      const ib = [], iw = [];
      for (let c = 0; c < 3; c++) {
        const v = D[i + c] / 255;
        ib[c] = Math.round(255 * a * v) / 255;
        iw[c] = Math.round(255 * (a * v + 1 - a)) / 255;
        B.data[i + c] = ib[c] * 255; Wi.data[i + c] = iw[c] * 255;
        s += iw[c] - ib[c];
      }
      const ar = clamp(1 - s / 3);
      err = Math.max(err, Math.abs(ar - a));
      const x = p % W, y = (p / W) | 0, ck = ((x >> 3) + (y >> 3)) & 1 ? 236 : 214;
      for (let c = 0; c < 3; c++) {
        const cr = ar > 1e-3 ? clamp((ib[c] + iw[c] - 1 + ar) / (2 * ar)) : 0;
        A.data[i + c] = ar * 255;
        C.data[i + c] = cr * 255 * ar + ck * (1 - ar);
      }
      B.data[i + 3] = Wi.data[i + 3] = A.data[i + 3] = C.data[i + 3] = 255;
    }
    xb.putImageData(B, 0, 0); xw.putImageData(Wi, 0, 0); xa.putImageData(A, 0, 0); xc.putImageData(C, 0, 0);
    $('#tm-err').textContent = `Largest alpha error: ${err.toFixed(3)}, from 8-bit rounding only.`;
  }
  col.addEventListener('input', draw);
  op.addEventListener('input', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  draw();
}

/* ---------- 5. Prior vs ours ---------- */
function priorOurs() {
  const pv = $('#pv');
  if (!pv) return;
  const out = $('#pv-out');
  const stackA = ['L1', 'T2', 'T3', 'T4'].map((s, i) => `<svg viewBox="0 0 160 100" style="position:absolute;left:25px;top:22px;width:120px;height:75px;outline:1.5px solid #9aa3af;transform:translateY(${(1.5 - i) * 16}px) rotateX(58deg) rotateZ(-40deg)">${use(s, 0, 0, 160, 100)}</svg>`).join('');
  const strip = ['I', 'T4', 'T3', 'T2', 'L1'].map((s, i) => `<svg viewBox="0 0 160 100" style="position:absolute;left:${6 + i * 32.5}px;top:39px;width:30px;height:19px">${use(s, 0, 0, 160, 100)}</svg>`).join('');
  out.innerHTML = `<div class="o-a">${stackA}</div><div class="o-b"><div style="position:absolute;left:0;right:0;top:31px;height:35px;background:#2b2f36;border-radius:3px;background-image:repeating-linear-gradient(90deg,transparent 0 5px,#e9ecf0 5px 10px,transparent 10px 14px);background-size:14px 3px;background-repeat:repeat-x;background-position:0 1px"></div>${strip}</div>`;
  const btn = $$('[data-v]', pv);
  let auto = !RM, tm = 0;
  const set = v => {
    const ours = v === 'ours';
    pv.classList.toggle('ours', ours);
    pv.classList.toggle('prior', !ours);
    press(btn, b => b.dataset.v === v);
    $('#pv-title').textContent = ours ? 'LayersAsFrames reuses a video model as is' : 'Prior layer models retrofit an image model';
    $('#pv-sec').textContent = ours ? '8.0 s' : '62.1 s';
    $('#pv-secl').textContent = ours ? 'per design, LayersAsFrames (Wan2.2): 7.8× faster' : 'per design, Qwen-Image-Layered';
  };
  btn.forEach(b => b.addEventListener('click', () => { auto = false; clearTimeout(tm); set(b.dataset.v); }));
  set('prior');
  const loop = () => { if (!auto) return; set(pv.classList.contains('ours') ? 'prior' : 'ours'); tm = setTimeout(loop, 3800); };
  if (auto) onView(pv, v => { clearTimeout(tm); if (v && auto) tm = setTimeout(loop, 2200); }, 0.5);
}

/* ---------- 6. Stat cards ---------- */
function cards() {
  const cs = $$('#cards .card');
  if (!cs.length) return;
  const t3 = $('#t3');
  const ltx = t3 && [...t3.tBodies[0].rows].find(r => /LTX/.test(r.cells[0].textContent));
  cs.forEach(c => c.addEventListener('click', () => {
    if (!ltx) return;
    const td = ltx.cells[+c.dataset.cell];
    td.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center', inline: 'center' });
    td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash');
  }));
  if (RM) return;
  let done = false;
  const io = onView($('#cards'), v => {
    if (!v || done) return;
    done = true; io.disconnect();
    const vs = $$('.v[data-to]', $('#cards')), t0 = performance.now();
    const f = now => {
      const p = ease(clamp((now - t0) / 1400));
      vs.forEach(el => { const d = el.dataset; el.textContent = (d.pre || '') + (+d.to * p).toFixed(+d.dp) + (d.suf || ''); });
      if (p < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, 0.5);
}

/* ---------- 7. Comparison viewers ---------- */
function viewers() {
  const CFG = {
    lica: { img: 'decomp', cols: ['L4 (front)', 'L3', 'L2', 'L1 (back)'], metric: 'IoU@0', max: 1, dp: 3, unit: '', start: 1,
      rows: [['gt', 'Ground truth', null, '#1d232c'], ['qwen', 'Qwen-Image-Layered', 0.474, '#8a94a3'], ['wan', 'Ours, Wan2.2', 0.957, '#2f5fb3'], ['ltx', 'Ours, LTX-2.5', 0.967, '#2f5fb3']] },
    crello: { img: 'crello', cols: ['L5 (front)', 'L4', 'L3', 'L2', 'L1 (back)'], metric: 'IoU@0', max: 1, dp: 3, unit: '', start: 1,
      rows: [['gt', 'Ground truth', null, '#1d232c'], ['qwen', 'Qwen-Image-Layered', 0.456, '#8a94a3'], ['wan', 'Ours, Wan2.2', 0.936, '#2f5fb3'], ['ltx', 'Ours, LTX-2.5', 0.940, '#2f5fb3']] },
    art: { img: 'artwork', cols: ['L3 (front)', 'L2', 'L1 (back)', 'Recomposite'], metric: 'recomposite PSNR', max: 40, dp: 1, unit: ' dB', start: 0,
      rows: [['qwen', 'Qwen-Image-Layered', 22.2, '#8a94a3'], ['wan', 'Ours, Wan2.2', 38.4, '#2f5fb3']] }
  };
  $$('[data-cv]').forEach(host => {
    const c = CFG[host.dataset.cv];
    if (!c) return;
    const base = 'static/images/cmp/' + c.img;
    const box = document.createElement('div');
    box.innerHTML = `<div class="cv"><div class="cv-in"><div class="pr-lab">Input</div><img src="${base}_input.webp" alt="Input design" loading="lazy"></div>
      <div><div class="cv-hd" style="grid-template-columns:repeat(${c.cols.length},minmax(0,1fr))">${c.cols.map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cv-view">${c.rows.map(r => `<img src="${base}_${r[0]}.webp" alt="${r[1]} layers" loading="lazy">`).join('')}</div></div></div>
      <div class="cv-tabs">${c.rows.map(r => `<button type="button" class="tab" style="--rc:${r[3]}" aria-pressed="false"><div class="nm">${r[1]}</div><div class="sc">${r[2] == null ? 'reference' : r[2].toFixed(c.dp) + c.unit}</div><div class="bar"><i style="width:${r[2] == null ? 100 : (r[2] / c.max * 100).toFixed(1)}%"></i></div></button>`).join('')}</div>
      <p class="note">${c.metric === 'IoU@0' ? 'IoU@0, higher is better.' : 'PSNR of the recomposited layers against the input, higher is better.'}</p>`;
    host.append(box);
    const imgs = $$('.cv-view img', host), tabs = $$('.tab', host), view = $('.cv-view', host);
    let cur = 0, auto = !RM, tm = 0;
    const show = i => {
      cur = i;
      imgs.forEach((im, j) => im.classList.toggle('on', j === i));
      press(tabs, b => b === tabs[i]);
      view.style.setProperty('--rc', c.rows[i][3]);
    };
    tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; clearTimeout(tm); show(i); }));
    show(c.start);
    const loop = () => { if (!auto) return; show((cur + 1) % c.rows.length); tm = setTimeout(loop, 2600); };
    if (auto) onView(host, v => { clearTimeout(tm); if (v && auto) tm = setTimeout(loop, 2000); }, 0.5);
  });
}

/* ---------- shared line chart (SVG, drawn at real pixel size) ---------- */
function lineChart(o) {
  const svg = o.svg, fig = o.fig, N = o.x.length;
  let data = o.data, from = null, tw = 1, sel = o.sel, raf = 0;
  const f = o.log ? Math.log10 : (v => v);
  function draw() {
    const W = fig.clientWidth, H = fig.clientHeight, nar = W < 520;
    const m = { l: 54, r: nar ? 14 : 156, t: 14, b: 44 };
    const X = i => m.l + (W - m.l - m.r) * i / (N - 1);
    const [y0, y1] = o.y;
    const Y = v => m.t + (H - m.t - m.b) * (1 - (f(v) - f(y0)) / (f(y1) - f(y0)));
    let h = '';
    for (const t of o.ticks) h += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="#e1e5ea"/><text x="${m.l - 8}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end" class="tk">${o.tfmt(t)}</text>`;
    o.x.forEach((lab, i) => { h += `<text x="${X(i).toFixed(1)}" y="${H - m.b + 20}" text-anchor="middle" class="tk">${lab}</text>`; });
    h += `<text x="${((m.l + W - m.r) / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="ax">${o.xt}</text>`;
    h += `<text transform="translate(14 ${((m.t + H - m.b) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" class="ax">${o.yt}</text>`;
    h += `<rect x="${(X(sel) - 16).toFixed(1)}" y="${m.t}" width="32" height="${H - m.t - m.b}" rx="6" fill="#2f5fb3" fill-opacity=".07"/>`;
    for (const [k, name, c, dash] of o.series) {
      const v = data[k].map((y, i) => (from ? lerp(from[k][i], y, tw) : y));
      h += `<path d="${v.map((y, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(y).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2.5" ${dash ? 'stroke-dasharray="7 5"' : ''}/>`;
      v.forEach((y, i) => { h += `<circle cx="${X(i).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${i === sel ? 6 : 4}" fill="${i === sel ? c : '#fff'}" stroke="${c}" stroke-width="2"/>`; });
      if (!nar) h += `<text x="${W - m.r + 12}" y="${(Y(v[N - 1]) + 4).toFixed(1)}" class="sl" style="fill:${c}">${name}</text>`;
    }
    svg.innerHTML = h;
    svg._X = X;
  }
  const near = e => {
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left;
    let best = 0;
    for (let i = 1; i < N; i++) if (Math.abs(svg._X(i) - x) < Math.abs(svg._X(best) - x)) best = i;
    return best;
  };
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const i = near(e); if (i !== sel) o.onSel(i); } });
  svg.addEventListener('click', e => o.onSel(near(e)));
  const roChart = new ResizeObserver(draw);
  roChart.observe(fig);
  return {
    setSel(i) { sel = i; draw(); },
    setData(d) {
      cancelAnimationFrame(raf);
      const cur = {};
      for (const k in data) cur[k] = data[k].map((y, i) => (from ? lerp(from[k][i], y, tw) : y));
      from = cur;
      data = d;
      if (RM) { from = null; draw(); return; }
      const t0 = performance.now();
      const step = now => { tw = ease(clamp((now - t0) / 650)); draw(); if (tw < 1) raf = requestAnimationFrame(step); else from = null; };
      tw = 0;
      raf = requestAnimationFrame(step);
    }
  };
}

/* ---------- 8. Speed by number of layers and resolution ---------- */
function speed() {
  const svg = $('#sp-svg');
  if (!svg) return;
  /* Median seconds per design, K = 2..8. Read from Fig. S4; K = 8 at default resolution as stated in the paper. */
  const SP = {
    def: { wan: [5.0, 6.9, 8.9, 10.7, 12.7, 14.8, 17], ltx: [10.0, 13.3, 16.3, 19.5, 23.0, 26.7, 30], qwen: [41.3, 54.5, 67.3, 83.2, 100.5, 117.4, 121] },
    mp1: { wan: [5.9, 8.0, 10.3, 12.6, 15.0, 17.3, 20.2], ltx: [11.2, 14.6, 18.7, 22.4, 26.4, 30.9, 35.3], qwen: [141, 195, 262, 330, 413, 499, 602] }
  };
  const SER = [['qwen', 'Qwen-Image-Layered', '#8a94a3', 1], ['ltx', 'Ours, LTX-2.5', '#6b93d6', 0], ['wan', 'Ours, Wan2.2', '#2f5fb3', 0]];
  const sl = $('#sp-k'), kv = $('#sp-kv'), rd = $('#sp-read'), btn = $$('[data-res]');
  let res = 'def';
  const fmt = v => (v < 100 ? v.toFixed(1) : String(Math.round(v)));
  const ch = lineChart({
    svg, fig: $('#sp-fig'), x: [2, 3, 4, 5, 6, 7, 8], y: [3, 900], log: true, ticks: [3, 10, 30, 100, 300], tfmt: t => t,
    xt: 'number of layers K', yt: 'seconds per design', series: SER, data: SP.def, sel: 3,
    onSel: i => { sl.value = i + 2; read(); }
  });
  function read() {
    const i = +sl.value - 2, d = SP[res], exact = res === 'def' && i === 6;
    kv.textContent = sl.value;
    ch.setSel(i);
    rd.innerHTML = `<div class="rk">K = ${i + 2} layers, ${res === 'def' ? 'default resolution' : 'all at 1 MP'}</div>` +
      SER.slice().reverse().map(([k, n, c]) => `<div class="rr"><i style="background:${c}"></i><span>${n}</span><b>${exact ? '' : '≈ '}${fmt(d[k][i])} s</b></div>`).join('') +
      `<p class="sx">Wan2.2 is <b>${(d.qwen[i] / d.wan[i]).toFixed(1)}×</b> and LTX-2.5 <b>${(d.qwen[i] / d.ltx[i]).toFixed(1)}×</b> faster than Qwen-Image-Layered.</p>`;
  }
  sl.addEventListener('input', read);
  btn.forEach(b => b.addEventListener('click', () => { res = b.dataset.res; press(btn, x => x === b); ch.setData(SP[res]); read(); }));
  read();
}

/* ---------- 9. Data efficiency ---------- */
function dataEff() {
  const svg = $('#de-svg');
  if (!svg) return;
  /* Crello, Wan2.2, reduced budget. 100 and 1K values for IoU@0 and IoU@5 are stated in the paper; others read from Fig. 8a. */
  const X = ['100', '1K', '5K', '10K', '19.3K'], FULL = ['100', '1,000', '5,000', '10,000', '19.3K (all)'];
  const D = { i5: [0.886, 0.904, 0.904, 0.903, 0.900], i0: [0.743, 0.809, 0.811, 0.808, 0.802], k5: [0.607, 0.690, 0.692, 0.684, 0.680] };
  const SER = [['i5', 'IoU@5', '#9db5df', 0], ['i0', 'IoU@0', '#2f5fb3', 0], ['k5', 'IoU@0, K ≥ 5', '#8a94a3', 0]];
  const box = $('#de-btns'), rd = $('#de-read');
  box.innerHTML = X.map((x, i) => `<button type="button" class="sbtn" aria-pressed="${i === 1}">${x}</button>`).join('');
  const btn = $$('button', box);
  const NOTE = [
    'Even 100 designs give a usable model.',
    'About 5% of the data, already at full-data accuracy.',
    'More data adds almost nothing.',
    'More data adds almost nothing.',
    'The full public Crello training set.'
  ];
  const ch = lineChart({
    svg, fig: $('#de-fig'), x: X, y: [0.55, 0.95], log: false, ticks: [0.6, 0.7, 0.8, 0.9], tfmt: t => t.toFixed(1),
    xt: 'training designs', yt: 'alpha IoU', series: SER, data: D, sel: 1, onSel: i => pick(i)
  });
  function pick(i) {
    press(btn, b => b === btn[i]);
    ch.setSel(i);
    rd.innerHTML = `<div class="rk">${FULL[i]} training designs</div>` +
      SER.map(([k, n, c]) => `<div class="rr"><i style="background:${c}"></i><span>${n}</span><b>${(k !== 'k5' && i < 2) ? '' : '≈ '}${D[k][i].toFixed(3)}</b></div>`).join('') +
      `<p class="sx">${NOTE[i]}</p>`;
  }
  btn.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  pick(1);
}

/* ---------- tab groups ---------- */
function tabs(rootSel, key, paneSel, subSel) {
  const root = $(rootSel);
  if (!root) return;
  const btns = $$('button[data-' + key + ']', root), panes = $$(paneSel, root), sub = $(subSel);
  const pk = p => p.dataset[key] ?? p.dataset.cv;
  const show = v => {
    press(btns, b => b.dataset[key] === v);
    panes.forEach(p => { p.hidden = pk(p) !== v; if (!p.hidden && sub) sub.textContent = p.dataset.sub || ''; });
  };
  btns.forEach(b => b.addEventListener('click', () => show(b.dataset[key])));
  show(btns[0].dataset[key]);
}

/* ---------- data-scale squares ---------- */
function dataScale() {
  const sq = $('.dv-sq');
  if (!sq) return;
  const S = sq.clientWidth;
  const b = $('.b', sq), c = $('.c', sq), lb = $('.lb', sq), lc = $('.lc', sq);
  const sb = S * Math.sqrt(4e6 / 1e7), sc = Math.max(4, S * Math.sqrt(19.3e3 / 1e7));
  b.style.width = b.style.height = sb + 'px';
  c.style.width = c.style.height = sc + 'px';
  lb.style.left = '8px'; lb.style.bottom = (sb - 22) + 'px';
  lc.style.left = (sc + 10) + 'px'; lc.style.bottom = '-3px';
}

const run = f => { try { f(); } catch (e) { console.error(e); } };
[hero, editor, probe, method, matting, priorOurs, cards, viewers, speed, dataEff, dataScale,
  () => tabs('#qual', 'q', '.qpane', '#qual-sub'), () => tabs('#dom', 'd', '.dpane', '#dom-sub')].forEach(run);

/* ---------- results tabs ---------- */
(() => {
  const bar = $('.rtabs');
  if (!bar) return;
  const tabs = $$('[role=tab]', bar);
  const show = (t, focus) => {
    tabs.forEach(b => {
      const on = b === t;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      $('#' + b.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  const fromHash = () => { const t = tabs.find(b => '#' + b.getAttribute('aria-controls') === location.hash); if (t) show(t); };
  addEventListener('hashchange', fromHash);
  fromHash();
})();
})();
