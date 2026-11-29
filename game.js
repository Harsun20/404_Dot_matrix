(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const frame = document.getElementById('game-frame');
  const overlay = document.getElementById('game-overlay');
  const title = document.getElementById('overlay-title');
  const copy = document.getElementById('overlay-copy');
  const startButton = document.getElementById('start-button');
  const scoreNode = document.getElementById('score');
  const hint = document.getElementById('game-hint');
  const flash = document.getElementById('hit-flash');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, dpr = 1, running = false, last = 0, elapsed = 0, score = 0, mode = 'idle';
  let bullets = [], particles = [], playerLane = 1, spawnIn = .8;
  const reduced = () => reducedMotion.matches;
  const lanes = () => [height * .27, height * .5, height * .73];

  function resize() {
    const rect = frame.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function drawBackground() {
    ctx.fillStyle = '#10090c'; ctx.fillRect(0, 0, width, height);
    const rows = lanes();
    ctx.save(); ctx.setLineDash([2, 9]); ctx.lineWidth = 1;
    rows.forEach((y, i) => { ctx.strokeStyle = i === playerLane ? '#9dff7a28' : '#f1e6d612'; ctx.beginPath(); ctx.moveTo(0, y + 19); ctx.lineTo(width, y + 19); ctx.stroke(); });
    ctx.restore();
    for (let i = 0; i < 13; i++) {
      const x = (i * 97 + 23) % Math.max(width, 1), y = (i * 43 + 17) % Math.max(height, 1);
      ctx.fillStyle = i % 4 === 0 ? '#ff5c6140' : '#f1e6d623'; ctx.fillRect(x, y, 2, 2);
    }
    ctx.fillStyle = '#f1e6d630'; ctx.font = '9px monospace'; ctx.fillText('SECTOR  ' + String(Math.floor(score / 5) + 1).padStart(2, '0'), 14, 18);
  }
  function drawBlubie(x = 67, y = lanes()[playerLane]) {
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = '#9dff7a70'; ctx.shadowBlur = 15;
    ctx.fillStyle = '#f1e6d6';
    ctx.beginPath(); ctx.moveTo(-15, 11); ctx.quadraticCurveTo(-19, -13, -7, -18); ctx.quadraticCurveTo(4, -25, 14, -13); ctx.quadraticCurveTo(21, 2, 14, 13); ctx.lineTo(8, 8); ctx.lineTo(2, 15); ctx.lineTo(-4, 8); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#12090c'; ctx.beginPath(); ctx.ellipse(-5, -5, 2, 3, 0, 0, Math.PI * 2); ctx.ellipse(6, -5, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#12090c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(.5, 1, 4, .2, Math.PI - .2); ctx.stroke();
    ctx.restore();
  }
  function drawBullet(b) {
    ctx.save(); ctx.shadowColor = '#ff5c61'; ctx.shadowBlur = 13;
    ctx.fillStyle = '#ff5c61'; ctx.beginPath(); ctx.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, b.h / 2); ctx.fill();
    ctx.fillStyle = '#ffd2bf'; ctx.fillRect(b.x - b.w / 2 + 3, b.y - 1, b.w * .35, 2); ctx.restore();
  }
  function draw() {
    if (!width || !height) return;
    drawBackground();
    bullets.forEach(drawBullet);
    particles.forEach(p => { ctx.globalAlpha = Math.max(0, p.life / .55); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); }); ctx.globalAlpha = 1;
    drawBlubie();
  }
  function moveBlubie(direction) {
    playerLane = Math.max(0, Math.min(2, playerLane + direction));
    draw();
  }
  function start() {
    running = false; last = performance.now(); elapsed = 0; score = 0; playerLane = 1; bullets = []; particles = []; spawnIn = .65;
    scoreNode.textContent = '0000'; overlay.classList.add('is-hidden');
    canvas.focus({ preventScroll: true });
    if (reduced()) {
      mode = 'still';
      hint.textContent = 'Reduced motion is on, so the bullets stay still. Use ↑/↓ or W/S to move Blubie.';
      draw();
      return;
    }
    mode = 'playing'; running = true;
    hint.textContent = 'Keep moving between the three lanes. The search never ends.';
    requestAnimationFrame(loop);
  }
  function end() {
    running = false; mode = 'idle';
    if (!reduced()) { flash.classList.remove('pulse'); void flash.offsetWidth; flash.classList.add('pulse'); }
    title.textContent = 'Blubie found a clue.'; copy.textContent = `You searched ${String(score).padStart(4, '0')} sectors. The stacks are still waiting.`;
    startButton.innerHTML = 'SEARCH AGAIN <span aria-hidden="true">↻</span>'; overlay.classList.remove('is-hidden');
    hint.textContent = 'That bullet got close. Start again whenever you like.';
    for (let i = 0; i < 16; i++) particles.push({ x: 67, y: lanes()[playerLane], vx: (Math.random() - .5) * 150, vy: (Math.random() - .5) * 150, life: .55, color: i % 2 ? '#ff5c61' : '#f1e6d6' });
    draw();
  }
  function loop(now) {
    if (!running || reduced()) return;
    const dt = Math.min((now - last) / 1000, .04); last = now; elapsed += dt; score += dt * 12;
    const difficulty = Math.min(1.7, elapsed / 55);
    spawnIn -= dt;
    if (spawnIn <= 0) {
      const bulletLane = Math.floor(Math.random() * 3);
      bullets.push({ x: width + 25, y: lanes()[bulletLane], lane: bulletLane, w: 26, h: 8, speed: 205 + difficulty * 115 + Math.random() * 40 });
      spawnIn = Math.max(.47, 1.12 - difficulty * .35) + Math.random() * .42;
    }
    bullets.forEach(b => {
      b.x -= b.speed * dt;
      if (running && b.x < 81 && b.x > 48 && playerLane === b.lane) end();
    });
    bullets = bullets.filter(b => b.x > -40);
    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); particles = particles.filter(p => p.life > 0);
    scoreNode.textContent = String(Math.floor(score)).padStart(4, '0').slice(-4);
    draw();
    if (running) requestAnimationFrame(loop);
  }

  function handleMotionChange() {
    if (reduced() && mode === 'playing') {
      running = false; mode = 'still'; bullets = []; particles = [];
      flash.classList.remove('pulse');
      hint.textContent = 'Reduced motion is on now. The bullets stopped; use ↑/↓ or W/S to move Blubie.';
      draw();
    } else if (!reduced() && mode === 'still') {
      mode = 'idle';
      startButton.innerHTML = 'RESUME SEARCH <span aria-hidden="true">→</span>';
      overlay.classList.remove('is-hidden');
      hint.textContent = 'Motion is back on. Press resume to dodge the bullets.';
    }
  }
  if (typeof reducedMotion.addEventListener === 'function') reducedMotion.addEventListener('change', handleMotionChange);
  else if (typeof reducedMotion.addListener === 'function') reducedMotion.addListener(handleMotionChange);

  startButton.addEventListener('click', start);
  window.addEventListener('keydown', e => {
    if ((!running && mode !== 'still') || e.repeat) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      moveBlubie(-1);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      moveBlubie(1);
    }
  });
  document.querySelectorAll('[data-move]').forEach(button => button.addEventListener('click', () => moveBlubie(button.dataset.move === 'up' ? -1 : 1)));
  document.getElementById('back-button').addEventListener('click', () => {
    if (window.history.length > 1) window.history.back(); else window.location.assign('home.html');
  });
  document.getElementById('reload-button').addEventListener('click', () => window.location.reload());
  let displayPath = window.location.pathname;
  try { displayPath = decodeURIComponent(displayPath); } catch (_) { /* Keep the encoded path readable if it contains malformed escapes. */ }
  document.getElementById('missing-path').textContent = displayPath;
  new ResizeObserver(resize).observe(frame); resize();
  if (reduced()) hint.textContent = 'Reduced motion is on. START SEARCH opens a still board; use ↑/↓ or W/S to move Blubie.';
})();
