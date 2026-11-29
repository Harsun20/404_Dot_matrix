(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduceMotion.matches;

  /* ------------------------------------------------------------------
     Page chrome
     ------------------------------------------------------------------ */

  $('path').textContent = window.location.pathname;

  $('retry').addEventListener('click', () => window.location.reload());

  $('back').addEventListener('click', () => {
    if (window.history.length > 1) window.history.back();
    else window.location.assign('/');
  });

  /* ------------------------------------------------------------------
     Opening death sequence — fresh on every load, reload, and retry
     ------------------------------------------------------------------ */

  const intro = $('intro');
  const introMessage = $('imsg');

  if (!document.documentElement.classList.contains('skip')) {
    const phase = (name, message) => {
      intro.dataset.p = name;
      introMessage.textContent = message;
    };

    window.setTimeout(() => phase('dead', 'Blubie fell in the stacks.'), 2050);
    window.setTimeout(() => phase('ghost', 'The ghost rose. It is still searching.'), 2750);
    window.setTimeout(() => { intro.dataset.p = 'done'; }, 4100);

    intro.addEventListener('click', () => { intro.dataset.p = 'done'; });
  }

  /* ------------------------------------------------------------------
     Endless ghost-dodging game
     ------------------------------------------------------------------ */

  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const frame = $('frame');
  const cover = $('cover');
  const scoreNode = $('score');
  const hint = $('hint');

  const LANES = 3;
  const PLAYER_X = 70;

  let width = 0;
  let height = 0;
  let backdrop = null;
  let mode = 'idle';
  let lastFrame = 0;
  let clock = 0;
  let score = 0;
  let lane = 1;
  let playerY = 0;
  let bullets = [];
  let sparks = [];
  let nextSpawn = .8;
  let restartLock = 0;

  const laneY = () => [height * .24, height * .5, height * .76];

  function resize() {
    const rect = frame.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    backdrop = document.createElement('canvas');
    backdrop.width = width;
    backdrop.height = height;
    const dots = backdrop.getContext('2d');
    dots.fillStyle = '#f1e6d61c';
    for (let x = 10; x < width; x += 16) {
      for (let y = 10; y < height; y += 16) {
        dots.beginPath();
        dots.arc(x, y, 1.1, 0, Math.PI * 2);
        dots.fill();
      }
    }
    playerY = laneY()[lane];
  }

  function drawGhost(x, y, bob) {
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.shadowColor = '#9dff7a80';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#f1e6d6';
    ctx.beginPath();
    ctx.moveTo(-15, 11);
    ctx.quadraticCurveTo(-19, -13, -7, -18);
    ctx.quadraticCurveTo(4, -25, 14, -13);
    ctx.quadraticCurveTo(21, 2, 14, 13);
    ctx.lineTo(8, 8);
    ctx.lineTo(2, 15);
    ctx.lineTo(-4, 8);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#12090c';
    ctx.beginPath();
    ctx.arc(-5, -5, 2.4, 0, Math.PI * 2);
    ctx.arc(6, -5, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#12090c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(.5, 1, 4, .2, Math.PI - .2);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(backdrop, 0, 0);

    laneY().forEach((y, index) => {
      ctx.fillStyle = index === lane ? '#9dff7a55' : '#f1e6d622';
      for (let x = 0; x < width; x += 12) ctx.fillRect(x, y + 22, 3, 1.5);
    });

    ctx.fillStyle = '#ff5c61';
    ctx.shadowColor = '#ff5c61';
    ctx.shadowBlur = 12;
    bullets.forEach(bullet => {
      for (let trail = 0; trail < 6; trail++) {
        ctx.globalAlpha = 1 - trail * .13;
        ctx.beginPath();
        ctx.arc(bullet.x + trail * 7, bullet.y, 4 - trail * .5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    sparks.forEach(spark => {
      ctx.globalAlpha = Math.max(0, spark.life / .6);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x, spark.y, 3, 3);
    });
    ctx.globalAlpha = 1;

    drawGhost(PLAYER_X, playerY, calm() ? 0 : Math.sin(clock * 3) * 2.5);
  }

  function setLane(index) {
    lane = Math.max(0, Math.min(LANES - 1, index));
    if (calm()) playerY = laneY()[lane];
  }

  function start() {
    if (performance.now() < restartLock) return;

    mode = calm() ? 'still' : 'play';
    score = 0;
    bullets = [];
    sparks = [];
    nextSpawn = .7;
    lane = 1;
    scoreNode.textContent = '0000';
    cover.classList.add('off');
    hint.textContent = calm()
      ? 'Reduced motion: bullets stay still. Move freely.'
      : 'Keep moving. The search never ends.';
  }

  function endRun() {
    mode = 'idle';
    restartLock = performance.now() + 500;

    for (let i = 0; i < 18; i++) {
      sparks.push({
        x: PLAYER_X,
        y: playerY,
        vx: (Math.random() - .5) * 170,
        vy: (Math.random() - .5) * 170,
        life: .6,
        color: i % 2 ? '#ff5c61' : '#f1e6d6'
      });
    }

    const flash = $('hit');
    flash.classList.remove('on');
    void flash.offsetWidth;
    if (!calm()) flash.classList.add('on');

    $('ct').textContent = 'Blubie found a clue.';
    $('cc').textContent = `You searched ${String(Math.floor(score)).padStart(4, '0')} sectors. The stacks are still waiting.`;
    $('cb').firstChild.textContent = 'Search again ';
    window.setTimeout(() => cover.classList.remove('off'), 450);
    hint.textContent = 'Click or press an arrow key to go again.';
  }

  function tick(now) {
    const dt = Math.min((now - lastFrame) / 1000, .04);
    lastFrame = now;
    clock += dt;
    playerY += (laneY()[lane] - playerY) * Math.min(1, dt * 18);

    if (mode === 'play') {
      score += dt * 12;
      const level = Math.min(1.7, score / 60 * 1.1);
      nextSpawn -= dt;

      if (nextSpawn <= 0) {
        const bulletLane = Math.floor(Math.random() * LANES);
        bullets.push({
          x: width + 20,
          y: laneY()[bulletLane],
          lane: bulletLane,
          speed: 210 + level * 115 + Math.random() * 40
        });
        nextSpawn = Math.max(.47, 1.1 - level * .35) + Math.random() * .4;
      }

      bullets.forEach(bullet => {
        bullet.x -= bullet.speed * dt;
        if (mode === 'play' && bullet.lane === lane &&
            bullet.x < PLAYER_X + 14 && bullet.x + 34 > PLAYER_X - 16) {
          endRun();
        }
      });

      bullets = bullets.filter(bullet => bullet.x > -50);
      scoreNode.textContent = String(Math.floor(score)).padStart(4, '0').slice(-4);
    }

    sparks.forEach(spark => {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.life -= dt;
    });
    sparks = sparks.filter(spark => spark.life > 0);

    draw();
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------
     One input scheme for starting AND playing:
     click/tap a lane, or arrow keys (W/S also work)
     ------------------------------------------------------------------ */

  function laneFromPointer(event) {
    const box = canvas.getBoundingClientRect();
    const y = event.clientY - box.top;
    return Math.floor(y / (box.height / LANES));
  }

  cover.addEventListener('click', start);

  canvas.addEventListener('pointerdown', event => {
    if (mode === 'idle') start();
    setLane(laneFromPointer(event));
  });

  window.addEventListener('keydown', event => {
    if (event.repeat) return;

    const key = (event.key || '').toLowerCase();
    const up = key === 'arrowup' || key === 'w';
    const down = key === 'arrowdown' || key === 's';
    const side = key === 'arrowleft' || key === 'arrowright';
    if (!up && !down && !side) return;

    const target = event.target;
    if (target && target.closest && target.closest('a, button') && target !== cover) return;

    event.preventDefault();
    const wasIdle = mode === 'idle';
    if (wasIdle) start();
    if (up) setLane(wasIdle ? 0 : lane - 1);
    else if (down) setLane(wasIdle ? LANES - 1 : lane + 1);
  });

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(now => {
    lastFrame = now;
    tick(now);
  });
})();
