(() => {
  'use strict';
  const canvas = document.querySelector('#scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const countdownEl = document.querySelector('#countdown');
  const intro = document.querySelector('#introCopy');
  const greeting = document.querySelector('#greeting');
  const soundBtn = document.querySelector('#sound');
  const replayBtn = document.querySelector('#replay');
  const shareBtn = document.querySelector('#share');
  const toast = document.querySelector('#toast');
  const editNameBtn = document.querySelector('#editName');
  const nameModal = document.querySelector('#nameModal');
  const nameForm = document.querySelector('#nameForm');
  const nameInput = document.querySelector('#nameInput');
  const senderName = document.querySelector('#senderName');
  const defaultSenderName = 'Ghulam Mustafa Malik';
  let currentSenderName = defaultSenderName;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palette = ['#f8d99b', '#ffb36b', '#ff8f9b', '#c3a0ff', '#8bdfff', '#fff4d6', '#e8b6dc'];
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  let width = 0, height = 0, pixelRatio = 1;
  let stars = [], particles = [], rockets = [];
  let phase = 'idle', startedAt = 0, lastSecond = -1, lastLaunch = 0;
  let raf = 0, musicOn = true, musicStarted = false, toastTimer = 0;
  const backgroundMusic = document.querySelector('#backgroundMusic');
  backgroundMusic.volume = 0.52;
  backgroundMusic.preload = 'auto';

  function updateMusicButton() {
    soundBtn.setAttribute('aria-pressed', String(musicOn));
    soundBtn.innerHTML = musicOn ? '<span class="control-icon">♫</span> Music On' : '<span class="control-icon">♪</span> Music Off';
  }
  async function startMusic() {
    musicOn = true;
    updateMusicButton();
    try {
      await backgroundMusic.play();
      musicStarted = true;
    } catch (error) {
      // Browsers may block audible autoplay until the visitor interacts.
      musicStarted = false;
    }
  }
  let pointerX = 0, pointerY = 0;

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    stars = Array.from({ length: Math.min(170, Math.floor(width * height / 4800)) }, () => ({
      x: rand(0, width), y: rand(0, height), radius: rand(.35, 1.35), alpha: rand(.2, .8), phase: rand(0, 7), drift: rand(.04, .2)
    }));
  }
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', event => {
    pointerX = (event.clientX / Math.max(1, width) - .5) * 2;
    pointerY = (event.clientY / Math.max(1, height) - .5) * 2;
  }, { passive: true });
  resize();

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200);
  }
  function burst(x, y, color = pick(palette), amount = 105) {
    const count = reducedMotion ? Math.min(38, amount) : amount;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(1.1, 6.5);
      const life = rand(48, 94);
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, maxLife: life, radius: rand(.8, 2.3), color: Math.random() < .2 ? '#fff7df' : color, drag: .985, gravity: .035 });
    }
    for (let i = 0; i < (reducedMotion ? 5 : 18); i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(4, 8), life = rand(22, 40);
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, maxLife: life, radius: 1.4, color: '#fff0bd', drag: .97, gravity: .04 });
    }
  }
  function launch() {
    if (rockets.length > 9) return;
    rockets.push({ x: rand(width * .1, width * .9), y: height + 8, tx: rand(width * .12, width * .88), ty: rand(height * .12, height * .53), color: pick(palette), trail: [] });
  }
  function drawBackground(time) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#090811');
    gradient.addColorStop(.5, '#100e19');
    gradient.addColorStop(1, '#07070d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * (.5 + pointerX * .035), height * (.43 + pointerY * .025), 0, width * .5, height * .45, Math.max(width, height) * .7);
    glow.addColorStop(0, 'rgba(116,79,91,.13)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    for (const star of stars) {
      star.y += star.drift * .12;
      if (star.y > height) { star.y = 0; star.x = rand(0, width); }
      const alpha = star.alpha * (.65 + .35 * Math.sin(time * .0014 + star.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff0d2';
      ctx.fillRect(star.x + pointerX * 2, star.y + pointerY * 2, star.radius, star.radius);
    }
    ctx.globalAlpha = 1;
  }
  function drawRockets() {
    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      const dx = rocket.tx - rocket.x, dy = rocket.ty - rocket.y;
      const distance = Math.hypot(dx, dy) || 1;
      rocket.trail.push([rocket.x, rocket.y]);
      if (rocket.trail.length > 13) rocket.trail.shift();
      rocket.x += dx / distance * 9;
      rocket.y += dy / distance * 9;
      rocket.trail.forEach((point, index) => {
        ctx.globalAlpha = index / rocket.trail.length * .75;
        ctx.fillStyle = rocket.color;
        ctx.fillRect(point[0], point[1], 2, 3);
      });
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 15;
      ctx.shadowColor = rocket.color;
      ctx.fillStyle = '#fff';
      ctx.fillRect(rocket.x, rocket.y, 3, 4);
      ctx.shadowBlur = 0;
      if (distance < 13) {
        burst(rocket.x, rocket.y, rocket.color, 112);
        rockets.splice(i, 1);
      }
    }
  }
  function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vx *= particle.drag;
      particle.vy = particle.vy * particle.drag + particle.gravity;
      particle.life--;
      if (particle.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.shadowBlur = 9;
      ctx.shadowColor = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  function showNumber(number) {
    countdownEl.textContent = number;
    countdownEl.classList.remove('pop');
    void countdownEl.offsetWidth;
    countdownEl.classList.add('pop');
  }
  function startExperience() {
    cancelAnimationFrame(raf);
    particles = [];
    rockets = [];
    phase = 'countdown';
    startedAt = performance.now();
    lastSecond = -1;
    lastLaunch = 0;
    greeting.classList.remove('show');
    greeting.setAttribute('aria-hidden', 'true');
    intro.classList.add('active');
    countdownEl.textContent = '';
    countdownEl.classList.remove('pop');
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    drawBackground(now);
    drawRockets();
    drawParticles();
    const elapsed = now - startedAt;
    if (phase === 'countdown') {
      const second = Math.floor(elapsed / 1000);
      const number = 3 - second;
      if (number > 0) {
        if (second !== lastSecond) { lastSecond = second; showNumber(number); }
      } else {
        phase = 'celebration';
        countdownEl.classList.remove('pop');
        countdownEl.textContent = '';
        intro.classList.remove('active');
        for (let i = 0; i < 7; i++) window.setTimeout(launch, i * 125);
        burst(width * .5, height * .34, '#f8d99b', 155);
      }
    } else if (phase === 'celebration') {
      if (now - lastLaunch > 470) { launch(); lastLaunch = now; }
      if (elapsed > 4300) {
        phase = 'final';
        greeting.classList.add('show');
        greeting.setAttribute('aria-hidden', 'false');
      }
    } else if (phase === 'final') {
      if (now - lastLaunch > rand(650, 1100)) {
        launch();
        lastLaunch = now;
        if (Math.random() < .3) window.setTimeout(launch, 180);
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function openNameEditor() {
    nameInput.value = currentSenderName;
    nameModal.classList.add('open');
    nameModal.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => nameInput.focus(), 80);
  }
  function closeNameEditor() {
    nameModal.classList.remove('open');
    nameModal.setAttribute('aria-hidden', 'true');
    editNameBtn.focus();
  }
  function applySenderName(name) {
    const cleanName = name.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!cleanName) return;
    currentSenderName = cleanName;
    senderName.textContent = cleanName;
    try { localStorage.setItem('newYear2027SenderName', cleanName); } catch (error) {}
  }
  try {
    const savedName = localStorage.getItem('newYear2027SenderName');
    if (savedName) applySenderName(savedName);
  } catch (error) {}
  editNameBtn.addEventListener('click', openNameEditor);
  document.querySelector('#cancelName').addEventListener('click', closeNameEditor);
  nameModal.addEventListener('click', event => {
    if (event.target === nameModal) closeNameEditor();
  });
  nameForm.addEventListener('submit', event => {
    event.preventDefault();
    applySenderName(nameInput.value);
    closeNameEditor();
    showToast('Your greeting name has been updated!');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nameModal.classList.contains('open')) closeNameEditor();
  });

  replayBtn.addEventListener('click', startExperience);
  soundBtn.addEventListener('click', async () => {
    if (musicOn && musicStarted) {
      musicOn = false;
      musicStarted = false;
      backgroundMusic.pause();
      updateMusicButton();
    } else {
      await startMusic();
      if (!musicStarted) showToast('Your browser blocked autoplay. Tap Music On to start.');
    }
  });
  // Try to start with the countdown. If autoplay is blocked, the first
  // visitor interaction starts the soundtrack without needing a second tap.
  window.addEventListener('pointerdown', () => {
    if (musicOn && !musicStarted) startMusic();
  }, { once: true });
  window.addEventListener('keydown', () => {
    if (musicOn && !musicStarted) startMusic();
  }, { once: true });
  shareBtn.addEventListener('click', async () => {
    const message = '🎆 Happy New Year 2027! May your year bring happiness, success, peace and endless new opportunities.\n\nWith warm wishes from ' + currentSenderName + '.\n\n' + window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Happy New Year 2027', text: message, url: window.location.href });
      } else if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(message);
        showToast('Greeting and website link copied');
      } else {
        window.prompt('Copy your greeting and website link:', message);
      }
    } catch (error) {
      if (error && error.name !== 'AbortError') showToast('Sharing is unavailable on this browser');
    }
  });
  window.addEventListener('load', () => {
    updateMusicButton();
    startMusic();
    window.setTimeout(startExperience, 450);
  }, { once: true });
})();
