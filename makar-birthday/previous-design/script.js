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
  let toastTimer, openingTimer, previousFocus, particles = [], frameId = 0, lastTime = 0, candleLit = true;

  // All letter content lives in wishes.js. No personal wishes are pre-filled.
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

  function openLetter(event) {
    if (dialog.open || openingTimer) return;
    previousFocus = event.currentTarget;
    envelope.classList.add('is-opening');
    openButtons.forEach(button => button.disabled = true);
    openingTimer = setTimeout(() => {
      openingTimer = undefined;
      openButtons.forEach(button => button.disabled = false);
      dialog.showModal();
      document.body.style.overflow = 'hidden';
      dialog.scrollTop = 0;
      dialog.querySelector('.dialog-close').focus();
    }, motion.matches ? 0 : 850);
  }
  openButtons.forEach(button => button.addEventListener('click', openLetter));
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    envelope.classList.remove('is-opening');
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
    document.querySelector('.wish-copy').classList.add('is-celebrating');
    if (restoreFocus) relightButton.focus({ preventScroll: true });
    celebrate('Бажання — в небо. З днем народження!');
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
    document.querySelector('.wish-copy').classList.remove('is-celebrating');
    if (restoreFocus) blowButton.focus({ preventScroll: true });
  }
  blowButton.addEventListener('click', blowCandle);
  cake.addEventListener('click', () => candleLit ? blowCandle() : relightCandle());
  relightButton.addEventListener('click', relightCandle);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }, { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
    document.documentElement.classList.add('js-ready');
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frameId) { cancelAnimationFrame(frameId); frameId = 0; particles = []; lastTime = 0; context?.clearRect(0, 0, innerWidth, innerHeight); }
  });
  motion.addEventListener('change', () => {
    if (motion.matches && frameId) { cancelAnimationFrame(frameId); frameId = 0; particles = []; lastTime = 0; context?.clearRect(0, 0, innerWidth, innerHeight); }
  });
})();
