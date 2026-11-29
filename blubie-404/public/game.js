(() => {
  const $ = id => document.getElementById(id);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // page chrome
  $('path').textContent = location.pathname;
  $('retry').onclick = () => location.reload();
  $('back').onclick = () => history.length > 1 ? history.back() : window.open('/', '_blank', 'noopener');
  // intro: cute search -> death -> ghost (direct visits only; skipped after the home search)
  const intro = $('intro'), face = $('face'), imsg = $('imsg');
  const phase = (p, glyph, text, cls) => { intro.dataset.p = p; face.className = 'blubie ' + cls; void face.offsetWidth; face.classList.add('pop'); face.textContent = glyph; imsg.textContent = text; };
  if (!document.documentElement.classList.contains('skip')) {
    setTimeout(() => phase('dead', '×_×', 'Blubie fell in the stacks.', 'dead'), 1400);
    setTimeout(() => phase('ghost', '✳', 'The ghost rose. It is still searching.', 'ghost'), 2700);
    setTimeout(() => intro.dataset.p = 'done', 4000);
    intro.onclick = () => intro.dataset.p = 'done';
  }
  // game
  const cv = $('game'), ctx = cv.getContext('2d'), frame = $('frame'), cover = $('cover');
  let W = 0, H = 0, grid, mode = 'idle', last = 0, t = 0, score = 0, lane = 1, py = 0, bullets = [], bits = [], spawn = .8, lockUntil = 0;
  const ys = () => [H * .24, H * .5, H * .76], PX = 70;
  function resize() {
    const r = frame.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    grid = document.createElement('canvas'); grid.width = W; grid.height = H;
    const g = grid.getContext('2d'); g.fillStyle = '#f1e6d61c';
    for (let x = 10; x < W; x += 16) for (let y = 10; y < H; y += 16) { g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); }
    py = ys()[lane];
  }
  function ghost(x, y, bob) {
    ctx.save(); ctx.translate(x, y + bob); ctx.shadowColor = '#9dff7a80'; ctx.shadowBlur = 16; ctx.fillStyle = '#f1e6d6';
    ctx.beginPath(); ctx.moveTo(-15, 11); ctx.quadraticCurveTo(-19, -13, -7, -18); ctx.quadraticCurveTo(4, -25, 14, -13); ctx.quadraticCurveTo(21, 2, 14, 13); ctx.lineTo(8, 8); ctx.lineTo(2, 15); ctx.lineTo(-4, 8); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#12090c'; ctx.beginPath(); ctx.arc(-5, -5, 2.4, 0, 7); ctx.arc(6, -5, 2.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#12090c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(.5, 1, 4, .2, Math.PI - .2); ctx.stroke(); ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.drawImage(grid, 0, 0);
    ys().forEach((y, i) => { ctx.fillStyle = i === lane ? '#9dff7a55' : '#f1e6d622'; for (let x = 0; x < W; x += 12) ctx.fillRect(x, y + 22, 3, 1.5); });
    ctx.fillStyle = '#ff5c61'; ctx.shadowColor = '#ff5c61'; ctx.shadowBlur = 12;
    bullets.forEach(b => { for (let k = 0; k < 6; k++) { ctx.globalAlpha = 1 - k * .13; ctx.beginPath(); ctx.arc(b.x + k * 7, b.y, 4 - k * .5, 0, 7); ctx.fill(); } });
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    bits.forEach(p => { ctx.globalAlpha = Math.max(0, p.l / .6); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 3, 3); }); ctx.globalAlpha = 1;
    ghost(PX, py, calm() ? 0 : Math.sin(t * 3) * 2.5);
  }
  function setLane(n) { lane = Math.max(0, Math.min(2, n)); if (calm()) py = ys()[lane]; }
  function start() {
    if (performance.now() < lockUntil) return;
    mode = calm() ? 'still' : 'play'; score = 0; bullets = []; bits = []; spawn = .7; lane = 1; $('score').textContent = '0000';
    cover.classList.add('off'); $('hint').textContent = calm() ? 'Reduced motion: bullets stay still. Move freely.' : 'Keep moving. The search never ends.';
  }
  function die() {
    mode = 'idle'; lockUntil = performance.now() + 500;
    for (let i = 0; i < 18; i++) bits.push({ x: PX, y: py, vx: (Math.random() - .5) * 170, vy: (Math.random() - .5) * 170, l: .6, c: i % 2 ? '#ff5c61' : '#f1e6d6' });
    const h = $('hit'); h.classList.remove('on'); void h.offsetWidth; if (!calm()) h.classList.add('on');
    $('ct').textContent = 'Blubie found a clue.'; $('cc').textContent = `You searched ${String(Math.floor(score)).padStart(4, '0')} sectors. The stacks are still waiting.`;
    $('cb').firstChild.textContent = 'Search again '; setTimeout(() => cover.classList.remove('off'), 450);
    $('hint').textContent = 'Click or press an arrow key to go again.';
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, .04); last = now; t += dt;
    py += (ys()[lane] - py) * Math.min(1, dt * 18);
    if (mode === 'play') {
      score += dt * 12; const lv = Math.min(1.7, score / 60 * 1.1); spawn -= dt;
      if (spawn <= 0) { const l = Math.random() * 3 | 0; bullets.push({ x: W + 20, y: ys()[l], l, v: 210 + lv * 115 + Math.random() * 40 }); spawn = Math.max(.47, 1.1 - lv * .35) + Math.random() * .4; }
      bullets.forEach(b => { b.x -= b.v * dt; if (mode === 'play' && b.l === lane && b.x < PX + 14 && b.x + 34 > PX - 16) die(); });
      bullets = bullets.filter(b => b.x > -50); $('score').textContent = String(Math.floor(score)).padStart(4, '0').slice(-4);
    }
    bits.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }); bits = bits.filter(p => p.l > 0);
    draw(); requestAnimationFrame(tick);
  }
  // one input scheme for start AND play: click/tap a lane, or arrow keys (W/S too)
  cover.addEventListener('click', start);
  cv.addEventListener('pointerdown', e => { const y = e.clientY - cv.getBoundingClientRect().top; setLane(Math.min(2, Math.floor(y / (H / 3)))); });
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase(), up = k === 'arrowup' || k === 'w', dn = k === 'arrowdown' || k === 's', side = k === 'arrowleft' || k === 'arrowright';
    if (!up && !dn && !side) return; if (e.target.closest && e.target.closest('a,button') && e.target !== cover) return;
    e.preventDefault(); const idle = mode === 'idle'; if (idle) start();
    if (up) setLane(idle ? 0 : lane - 1); else if (dn) setLane(idle ? 2 : lane + 1);
  });
  addEventListener('resize', resize); resize(); requestAnimationFrame(n => { last = n; tick(n); });
})();
