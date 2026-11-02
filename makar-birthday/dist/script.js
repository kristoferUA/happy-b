(() => {
  'use strict';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.querySelector('#confetti');
  const context = canvas.getContext('2d');
  const toast = document.querySelector('#party-toast');
  const dialog = document.querySelector('#letter-dialog');
  const envelope = document.querySelector('.envelope');
  const openButtons = [...document.querySelectorAll('[data-open-letter]')];
  const cake = document.querySelector('#cake-button');
  const blowButton = document.querySelector('#blow-button');
  const relightButton = document.querySelector('#relight-button');
  const wishStatus = document.querySelector('#wish-status');
  const cakeImage = cake.querySelector('[role="img"]');
  const stage = document.querySelector('.stage');
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = [...document.querySelectorAll('[role="tabpanel"]')];
  const plane = document.querySelector('.plane-wrap');
  const flybyButton = document.querySelector('#flyby-button');
  let toastTimer, previousFocus, particles = [], frameId = 0, lastTime = 0, candleLit = true;
  let letterState = 'closed';

  function selectView(tab, focus = false) {
    if (letterState !== 'closed') return;
    const view = tab.dataset.view;
    stage.dataset.view = view;
    for (const item of tabs) { item.setAttribute('aria-selected', String(item === tab)); item.tabIndex = item === tab ? 0 : -1; }
    for (const panel of panels) panel.hidden = panel.id !== tab.getAttribute('aria-controls');
    document.querySelector('#view-coordinate').textContent = { flight: 'ПОЛІТ НОВОГО РОКУ ЖИТТЯ', mail: 'СВЯТКОВА АВІАПОШТА', wish: 'ВІДПРАВЛЕННЯ БАЖАНЬ' }[view];
    if (focus) tab.focus({ preventScroll: true });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectView(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectView(tabs[next], true); }
    });
  });
  stage.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse' || stage.dataset.view !== 'flight') return;
    const rect = stage.getBoundingClientRect();
    plane.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width - .5) * 18}px`);
    plane.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height - .5) * 12}px`);
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { plane.style.setProperty('--mx', '0px'); plane.style.setProperty('--my', '0px'); });
  flybyButton.addEventListener('click', () => {
    if (motion.matches) { notify('Макаре, тільки вгору!'); return; }
    if (plane.classList.contains('is-flying')) return;
    plane.classList.add('is-flying');
    flybyButton.disabled = true;
  });
  plane.addEventListener('animationend', event => {
    if (event.animationName === 'flyby') { plane.classList.remove('is-flying'); flybyButton.disabled = false; }
  });

  // All personal wishes and the signature live in wishes.js.
  const letter = window.birthdayLetter || {};
  const paragraphs = Array.isArray(letter.paragraphs) ? letter.paragraphs.filter(p => typeof p === 'string' && p.trim()) : [];
  document.querySelector('#dialog-heading').textContent = typeof letter.greeting === 'string' && letter.greeting.trim() ? letter.greeting : 'Макаре!';
  const letterContent = document.querySelector('#letter-content');
  if (paragraphs.length) {
    for (const paragraph of paragraphs) {
      const p = document.createElement('p');
      p.textContent = paragraph;
      letterContent.append(p);
    }
  } else {
    const empty = document.createElement('div');
    empty.className = 'empty-letter';
    const p = document.createElement('p');
    p.textContent = 'Цей лист ще чекає на свої слова.';
    empty.append(p);
    for (let n = 0; n < 3; n++) { const line = document.createElement('i'); line.setAttribute('aria-hidden', 'true'); empty.append(line); }
    letterContent.append(empty);
  }
  const signature = document.querySelector('#letter-signature');
  signature.textContent = typeof letter.signature === 'string' ? letter.signature : '';
  signature.hidden = !signature.textContent.trim();

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3800);
  }

  function setLetterState(state) {
    letterState = state;
    envelope.dataset.phase = state;
  }

  async function finishTransition(element) {
    // getAnimations flushes the new styles. Wait for actual completion, including
    // reduced-motion changes, rather than guessing the duration with a timer.
    await Promise.all(element.getAnimations().map(animation => animation.finished.catch(() => {})));
  }

  async function openLetter(event) {
    if (letterState !== 'closed') return;
    previousFocus = event.currentTarget;
    setLetterState('opening-flap');
    openButtons.forEach(button => button.disabled = true);
    envelope.classList.add('is-opening');
    envelope.classList.add('is-flap-open');
    await finishTransition(envelope.querySelector('.envelope-flap'));

    // Move the fully opened flap behind the paper before sliding the paper out.
    envelope.classList.add('is-flap-behind');
    setLetterState('extracting-letter');
    envelope.classList.add('is-letter-out');
    await finishTransition(envelope.querySelector('.letter-peek'));

    setLetterState('open');
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    dialog.scrollTop = 0;
    dialog.querySelector('.dialog-close').focus();
  }
  openButtons.forEach(button => button.addEventListener('click', openLetter));
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', async () => {
    document.body.style.overflow = '';
    setLetterState('returning-letter');
    envelope.classList.remove('is-letter-out');
    await finishTransition(envelope.querySelector('.letter-peek'));

    // The paper is fully inside before the flap comes forward and folds shut.
    setLetterState('closing-flap');
    envelope.classList.remove('is-flap-behind', 'is-flap-open');
    await finishTransition(envelope.querySelector('.envelope-flap'));

    setLetterState('settling');
    envelope.classList.remove('is-opening');
    await finishTransition(envelope);
    setLetterState('closed');
    openButtons.forEach(button => button.disabled = false);
    previousFocus?.focus({ preventScroll: true });
  });

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(innerWidth * ratio);
    canvas.height = Math.floor(innerHeight * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });

  function drawParticles(time) {
    if (!context) return;
    const step = lastTime ? Math.min((time - lastTime) / 16.67, 2.5) : 1;
    lastTime = time;
    context.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter(p => p.life > 0 && p.y < innerHeight + 35);
    for (const p of particles) {
      p.x += p.vx * step; p.y += p.vy * step; p.vy += .08 * step;
      p.vx *= Math.pow(.994, step); p.rotation += p.spin * step; p.life -= step;
      context.save();
      context.translate(p.x, p.y); context.rotate(p.rotation);
      context.globalAlpha = Math.min(1, p.life / 40);
      context.fillStyle = p.color;
      context.fillRect(-p.size / 2, -p.size / 2, p.size, Math.cos(p.rotation) * p.size * .65);
      context.restore();
    }
    if (particles.length) frameId = requestAnimationFrame(drawParticles);
    else { frameId = 0; lastTime = 0; context.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function celebrate(message = 'Макаре, це твій день! ✳') {
    notify(message);
    if (!context || motion.matches || document.hidden) return;
    const colors = ['#f0cb65', '#f9e8ae', '#6eacc8', '#2778b1', '#f1eddf'];
    for (let n = 0; n < 145; n++) {
      const left = n % 2 === 0;
      particles.push({ x: left ? -15 : innerWidth + 15, y: innerHeight * (.25 + Math.random() * .4), vx: (left ? 1 : -1) * (3 + Math.random() * 11), vy: -3 - Math.random() * 8, size: 4 + Math.random() * 6, spin: (Math.random() - .5) * .2, rotation: Math.random() * Math.PI, color: colors[n % colors.length], life: 150 + Math.random() * 70 });
    }
    particles = particles.slice(-450);
    if (!frameId) frameId = requestAnimationFrame(drawParticles);
  }
  document.querySelectorAll('[data-confetti]').forEach(button => button.addEventListener('click', () => celebrate()));
  function blowCandle() {
    if (!candleLit) return;
    const restoreFocus = document.activeElement === blowButton;
    candleLit = false;
    cake.classList.add('is-blown');
    cake.setAttribute('aria-label', 'Свічку задмухнуто. Запалити ще раз');
    cakeImage.setAttribute('aria-label', 'Святковий торт із задмухнутою свічкою');
    blowButton.hidden = true;
    relightButton.hidden = false;
    wishStatus.textContent = 'Бажання відправлено в небо. Нехай знайде свою висоту!';
    document.querySelector('.wish-panel').classList.add('is-celebrating');
    document.querySelector('#wish-indicator-text').textContent = 'ВІДПРАВЛЕНО В НЕБО';
    if (restoreFocus) relightButton.focus({ preventScroll: true });
    celebrate('Бажання - в небо. З днем народження!');
  }
  function relightCandle() {
    const restoreFocus = document.activeElement === relightButton;
    candleLit = true;
    cake.classList.remove('is-blown');
    cake.setAttribute('aria-label', 'Задмухати свічку на святковому торті');
    cakeImage.setAttribute('aria-label', 'Святковий синьо-жовтий торт з однією запаленою свічкою');
    blowButton.hidden = false;
    relightButton.hidden = true;
    wishStatus.textContent = 'Твоє бажання знаєш лише ти.';
    document.querySelector('.wish-panel').classList.remove('is-celebrating');
    document.querySelector('#wish-indicator-text').textContent = 'ГОТОВЕ ДО ЗЛЬОТУ';
    if (restoreFocus) blowButton.focus({ preventScroll: true });
  }
  blowButton.addEventListener('click', blowCandle);
  cake.addEventListener('click', () => candleLit ? blowCandle() : relightCandle());
  relightButton.addEventListener('click', relightCandle);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frameId) { cancelAnimationFrame(frameId); frameId = 0; particles = []; lastTime = 0; context?.clearRect(0, 0, innerWidth, innerHeight); }
  });
  motion.addEventListener('change', () => {
    if (motion.matches) { plane.classList.remove('is-flying'); flybyButton.disabled = false; }
    if (motion.matches && frameId) { cancelAnimationFrame(frameId); frameId = 0; particles = []; lastTime = 0; context?.clearRect(0, 0, innerWidth, innerHeight); }
  });
})();
