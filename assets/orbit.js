(() => {
  'use strict';

  const dialog = document.getElementById('orbit-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const stage = document.getElementById('orbit-stage');
  const player = document.getElementById('orbit-player');
  const particles = document.getElementById('orbit-particles');
  const overlay = document.getElementById('orbit-overlay');
  const message = document.getElementById('orbit-message');
  const description = document.getElementById('orbit-description');
  const scoreDisplay = document.getElementById('orbit-score');
  const timeDisplay = document.getElementById('orbit-time');
  const bestDisplay = document.getElementById('orbit-best');
  const announcement = document.getElementById('orbit-announcement');
  const startButton = dialog.querySelector('[data-orbit-start]');
  const pauseButton = dialog.querySelector('[data-orbit-pause]');
  const launchButtons = [...document.querySelectorAll('[data-orbit-open]')];
  if ([stage, player, particles, overlay, message, description, scoreDisplay,
    timeDisplay, bestDisplay, announcement, startButton, pauseButton].some(element => !element)) return;

  const DURATION = 20;
  const STAR_SIZE = 22;
  const SPAWN_INTERVAL = 0.58;
  const SPECIAL_CHANCE = 0.17;
  const MAX_STARS = 24;
  const BEST_KEY = 'anoorag-orbit-best';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const heldKeys = new Set();
  const moveKeys = new Set(['arrowleft', 'arrowright', 'a', 'd']);

  let state = 'idle';
  let frameId = 0;
  let lastFrameTime = 0;
  let elapsed = 0;
  let spawnClock = 0;
  let score = 0;
  let best = 0;
  let width = 0;
  let height = 0;
  let playerWidth = 56;
  let playerTop = 0;
  let playerX = 0;
  let stars = [];
  let activePointerId = null;
  let lastLauncher = null;
  let catchTimer = 0;
  let combo = 0;
  let lastCatchAt = -Infinity;
  let spawnIndex = 0;

  try {
    const saved = Number(localStorage.getItem(BEST_KEY));
    if (Number.isFinite(saved) && saved >= 0) best = Math.min(999, Math.floor(saved));
  } catch { /* The game also works when browser storage is unavailable. */ }

  function setState(next) {
    state = next;
    dialog.dataset.state = next;
  }

  function setPauseLabel(label) {
    const text = pauseButton.querySelector('[data-orbit-pause-label]');
    if (text) text.textContent = label;
    else pauseButton.textContent = label;
    pauseButton.setAttribute('aria-label', `${label} mission`);
  }

  function updateHud() {
    scoreDisplay.textContent = String(score).padStart(2, '0');
    timeDisplay.textContent = String(Math.max(0, Math.ceil(DURATION - elapsed)));
    bestDisplay.textContent = String(best).padStart(2, '0');
  }

  function releasePointer() {
    if (activePointerId !== null && stage.hasPointerCapture?.(activePointerId)) {
      stage.releasePointerCapture(activePointerId);
    }
    activePointerId = null;
  }

  function stopLoop() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    clearTimeout(catchTimer);
    catchTimer = 0;
    player.classList.remove('is-catching');
    heldKeys.clear();
    releasePointer();
  }

  function clearStars() {
    stars.forEach(star => star.element.remove());
    stars = [];
  }

  function movePlayer(nextX) {
    const half = playerWidth / 2;
    playerX = width < playerWidth ? width / 2 : Math.max(half, Math.min(width - half, nextX));
    player.style.left = `${playerX}px`;
  }

  function measureStage() {
    if (!dialog.open) return;
    const oldWidth = width;
    const relativeX = oldWidth ? playerX / oldWidth : 0.5;
    const stageRect = stage.getBoundingClientRect();
    const playerRect = player.getBoundingClientRect();
    width = stage.clientWidth;
    height = stage.clientHeight;
    playerWidth = playerRect.width || 56;
    playerTop = playerRect.top - stageRect.top - stage.clientTop;
    movePlayer(relativeX * width);
    if (oldWidth) {
      stars.forEach(star => {
        star.x = Math.max(STAR_SIZE, Math.min(width - STAR_SIZE, star.x / oldWidth * width));
        paintStar(star);
      });
    }
  }

  function paintStar(star) {
    star.element.style.transform = `translate(${star.x - STAR_SIZE / 2}px, ${star.y}px) rotate(${star.rotation}deg)`;
  }

  function spawnStar() {
    if (stars.length >= MAX_STARS || !width || !height) return;
    const element = document.createElement('span');
    element.className = 'orbit-star';
    element.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('icon');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', 'assets/icons.svg#spark');
    svg.append(use);
    element.append(svg);
    const bonus = ++spawnIndex % 5 === 0 || Math.random() < SPECIAL_CHANCE;
    element.className = bonus ? 'orbit-comet' : 'orbit-star';
    const star = {
      element,
      x: STAR_SIZE + Math.random() * Math.max(0, width - STAR_SIZE * 2),
      y: -STAR_SIZE,
      bonus,
      speed: (height + STAR_SIZE) / (bonus ? 2.8 + Math.random() * .7 : Math.max(2.4, 3.8 - elapsed / 16) + Math.random() * .9),
      rotation: Math.random() * 90
    };
    stars.push(star);
    particles.append(element);
    paintStar(star);
  }

  function prepareIdle() {
    stopLoop();
    clearStars();
    elapsed = 0;
    score = 0;
    combo = 0;
    lastCatchAt = -Infinity;
    spawnIndex = 0;
    spawnClock = 0;
    setState('idle');
    message.textContent = 'A tiny mission awaits.';
    description.textContent = 'Catch stars, chase golden comets, and build a streak.';
    startButton.textContent = 'Start mission';
    pauseButton.disabled = true;
    setPauseLabel('Pause');
    overlay.hidden = false;
    announcement.textContent = '';
    updateHud();
  }

  function finish() {
    stopLoop();
    elapsed = DURATION;
    setState('finished');
    const newBest = score > best;
    if (newBest) {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* Keep the session score. */ }
    }
    const result = `You scored ${score} ${score === 1 ? 'point' : 'points'}${combo >= 3 ? ` with a ${combo}-catch streak` : ''}.`;
    message.textContent = score >= 24 ? 'A star is born.' : score >= 12 ? 'Stellar work, captain.' : score ? 'A lovely little orbit.' : 'Ready for another orbit?';
    description.textContent = `${result} ${newBest ? 'A new personal best!' : 'There’s always another constellation.'}`;
    startButton.textContent = 'Play again';
    pauseButton.disabled = true;
    setPauseLabel('Pause');
    overlay.hidden = false;
    announcement.textContent = `Mission complete. ${description.textContent}`;
    updateHud();
    startButton.focus({preventScroll:true});
  }

  function tick(now) {
    if (state !== 'playing') return;
    const realDelta = Math.max(0, (now - lastFrameTime) / 1000);
    const motionDelta = Math.min(realDelta, 0.05);
    lastFrameTime = now;
    elapsed = Math.min(DURATION, elapsed + realDelta);
    if (elapsed >= DURATION) { finish(); return; }

    const direction = Number(heldKeys.has('arrowright') || heldKeys.has('d')) -
      Number(heldKeys.has('arrowleft') || heldKeys.has('a'));
    if (direction) movePlayer(playerX + direction * Math.max(260, width * 0.85) * motionDelta);

    spawnClock += motionDelta;
    if (spawnClock >= SPAWN_INTERVAL) {
      spawnClock -= SPAWN_INTERVAL;
      spawnStar();
    }

    stars = stars.filter(star => {
      const previousBottom = star.y + STAR_SIZE;
      star.y += star.speed * motionDelta;
      star.rotation += 28 * motionDelta;
      const crossedPlayer = previousBottom < playerTop + 12 && star.y + STAR_SIZE >= playerTop + 12;
      const withinReach = Math.abs(star.x - playerX) <= playerWidth / 2 + STAR_SIZE / 3;
      if (crossedPlayer && withinReach) {
        const now = performance.now();
        combo = now - lastCatchAt < 1800 ? combo + 1 : 1;
        lastCatchAt = now;
        score += (star.bonus ? 3 : 1) + (combo >= 5 && combo % 5 === 0 ? 2 : 0);
        const marker = document.createElement('span');
        marker.className = `orbit-pop${star.bonus ? ' is-bonus' : ''}`;
        marker.setAttribute('aria-hidden', 'true');
        marker.textContent = `${star.bonus ? '+3 ✦' : '+1'}${combo >= 3 ? ` · ${combo}×` : ''}`;
        marker.style.left = `${playerX}px`;
        marker.style.top = `${playerTop - 5}px`;
        particles.append(marker);
        setTimeout(() => marker.remove(), 800);
        clearTimeout(catchTimer);
        player.classList.add('is-catching');
        catchTimer = setTimeout(() => {
          player.classList.remove('is-catching');
          catchTimer = 0;
        }, 140);
        star.element.remove();
        return false;
      }
      if (star.y > height + STAR_SIZE) {
        star.element.remove();
        return false;
      }
      paintStar(star);
      return true;
    });
    updateHud();
    frameId = requestAnimationFrame(tick);
  }

  function resume() {
    if (state !== 'paused') return;
    setState('playing');
    overlay.hidden = true;
    setPauseLabel('Pause');
    announcement.textContent = 'Mission resumed.';
    lastFrameTime = performance.now();
    stage.focus({preventScroll:true});
    frameId = requestAnimationFrame(tick);
  }

  function start() {
    if (state === 'paused') { resume(); return; }
    stopLoop();
    clearStars();
    score = 0;
    combo = 0;
    lastCatchAt = -Infinity;
    spawnIndex = 0;
    elapsed = 0;
    spawnClock = 0;
    measureStage();
    movePlayer(width / 2);
    setState('playing');
    overlay.hidden = true;
    pauseButton.disabled = false;
    setPauseLabel('Pause');
    announcement.textContent = 'Mission started. Catch regular stars and golden comets for bonus points.';
    updateHud();
    spawnStar();
    lastFrameTime = performance.now();
    stage.focus({preventScroll:true});
    frameId = requestAnimationFrame(tick);
  }

  function pause() {
    if (state !== 'playing') return;
    stopLoop();
    setState('paused');
    message.textContent = 'Mission paused.';
    description.textContent = 'Your stars are safe. Continue whenever you’re ready.';
    startButton.textContent = 'Resume mission';
    setPauseLabel('Resume');
    overlay.hidden = false;
    announcement.textContent = 'Mission paused.';
    if (!document.hidden) startButton.focus({preventScroll:true});
  }

  launchButtons.forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => {
      if (dialog.open) return;
      lastLauncher = button;
      prepareIdle();
      dialog.showModal();
      measureStage();
      movePlayer(width / 2);
      startButton.focus({preventScroll:true});
    });
  });
  startButton.addEventListener('click', start);
  pauseButton.addEventListener('click', () => state === 'playing' ? pause() : resume());
  dialog.querySelectorAll('[data-orbit-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('close', () => {
    prepareIdle();
    if (lastLauncher?.isConnected) lastLauncher.focus({preventScroll:true});
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  function followPointer(event) {
    if (state !== 'playing') return;
    if (event.pointerType !== 'mouse' && activePointerId !== event.pointerId) return;
    const rect = stage.getBoundingClientRect();
    movePlayer(event.clientX - rect.left - stage.clientLeft);
    if (event.cancelable) event.preventDefault();
  }
  stage.addEventListener('pointerdown', event => {
    if (state !== 'playing') return;
    activePointerId = event.pointerId;
    stage.setPointerCapture(event.pointerId);
    stage.focus({preventScroll:true});
    followPointer(event);
  });
  stage.addEventListener('pointermove', followPointer);
  stage.addEventListener('pointerup', releasePointer);
  stage.addEventListener('pointercancel', releasePointer);
  stage.addEventListener('lostpointercapture', () => { activePointerId = null; });
  stage.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (state === 'playing' && moveKeys.has(key)) {
      event.preventDefault();
      if (!event.repeat) movePlayer(playerX + (key === 'arrowright' || key === 'd' ? 12 : -12));
      heldKeys.add(key);
    }
  });
  document.addEventListener('keyup', event => heldKeys.delete(event.key.toLowerCase()));
  stage.addEventListener('blur', () => heldKeys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  if (typeof ResizeObserver === 'function') new ResizeObserver(measureStage).observe(stage);
  else window.addEventListener('resize', measureStage);

  prepareIdle();
})();
