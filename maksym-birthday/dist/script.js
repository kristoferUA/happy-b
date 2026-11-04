(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js-ready');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  } else document.querySelectorAll('.reveal').forEach(element => element.classList.add('is-visible'));

  let scrollQueued = false;
  const updateProgress = () => {
    const range = document.documentElement.scrollHeight - innerHeight;
    $('.reading-progress').style.transform = `scaleX(${range > 0 ? Math.min(1, scrollY / range) : 0})`;
    scrollQueued = false;
  };
  addEventListener('scroll', () => {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();

  const scene = $('.mike-scene');
  scene.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    const rect = scene.getBoundingClientRect();
    scene.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width - 0.5) * 14}px`);
    scene.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height - 0.5) * 10}px`);
  });
  scene.addEventListener('pointerleave', () => {
    scene.style.setProperty('--mx', '0px'); scene.style.setProperty('--my', '0px');
  });

  const config = window.birthdayLetter || {};
  $('#dialog-title').textContent = typeof config.greeting === 'string' && config.greeting.trim() ? config.greeting : 'Максиме, з твоїм днем!';
  const paragraphs = Array.isArray(config.paragraphs) ? config.paragraphs.filter(text => typeof text === 'string' && text.trim()) : [];
  paragraphs.forEach(text => {
    const paragraph = document.createElement('p'); paragraph.textContent = text;
    $('#personal-message').append(paragraph);
  });
  $('#blank-letter').hidden = paragraphs.length > 0;
  $('#personal-signature').textContent = typeof config.signature === 'string' ? config.signature : '';
  $('#personal-signature').hidden = !$('#personal-signature').textContent.trim();

  const dialog = $('#letter-dialog');
  const envelope = $('.envelope');
  const openers = [...document.querySelectorAll('[data-open-letter]')];
  let letterBusy = false;
  let letterTrigger = null;
  const waitForTransition = (element, property) => new Promise(resolve => {
    if (motion.matches) { resolve(); return; }
    let timeout;
    const finish = () => { element.removeEventListener('transitionend', onEnd); clearTimeout(timeout); resolve(); };
    const onEnd = event => { if (event.target === element && event.propertyName === property) finish(); };
    element.addEventListener('transitionend', onEnd);
    timeout = setTimeout(finish, 800);
  });
  const lockLetter = locked => openers.forEach(button => { button.disabled = locked; });
  async function openLetter(event) {
    if (letterBusy || dialog.open) return;
    letterBusy = true; letterTrigger = event.currentTarget; lockLetter(true);
    envelope.classList.add('is-open');
    await waitForTransition($('.envelope-flap'), 'transform');
    envelope.classList.add('is-flap-behind');
    envelope.classList.add('is-extracting');
    await waitForTransition($('.paper-peek'), 'transform');
    envelope.classList.add('is-away');
    dialog.showModal();
    $('#close-letter').focus({ preventScroll: true });
  }
  openers.forEach(button => button.addEventListener('click', openLetter));
  $('#close-letter').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', async () => {
    envelope.classList.remove('is-away');
    await waitForTransition($('.paper-peek'), 'opacity');
    envelope.classList.remove('is-extracting');
    await waitForTransition($('.paper-peek'), 'transform');
    envelope.classList.remove('is-flap-behind');
    envelope.classList.remove('is-open');
    await waitForTransition($('.envelope-flap'), 'transform');
    letterBusy = false; lockLetter(false);
    if (letterTrigger && (document.activeElement === document.body || openers.includes(document.activeElement))) letterTrigger.focus({ preventScroll: true });
  });

  const canvas = $('#confetti');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let animation = 0;
  let previousFrame = 0;
  let viewportWidth = innerWidth;
  let viewportHeight = innerHeight;
  const colors = ['#d0f266', '#eeefdf', '#97b354', '#d8bc83', '#6f8f68'];
  function sizeCanvas() {
    viewportWidth = innerWidth; viewportHeight = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = viewportWidth * dpr; canvas.height = viewportHeight * dpr;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function stopConfetti() {
    cancelAnimationFrame(animation); animation = 0; particles = []; previousFrame = 0;
    if (ctx) ctx.clearRect(0, 0, viewportWidth, viewportHeight);
  }
  sizeCanvas(); addEventListener('resize', sizeCanvas);
  function drawFrame(time) {
    const step = previousFrame ? Math.min((time - previousFrame) / 16.67, 2.5) : 1;
    previousFrame = time;
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);
    particles = particles.filter(p => p.life > 0 && p.y < viewportHeight + 40);
    particles.forEach(p => {
      p.x += p.vx * step; p.y += p.vy * step; p.vy += 0.075 * step;
      p.vx *= Math.pow(0.993, step); p.angle += p.spin * step; p.life -= step;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      ctx.globalAlpha = Math.min(1, p.life / 35); ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, Math.cos(p.angle) * p.size * 0.65);
      ctx.restore();
    });
    if (particles.length) animation = requestAnimationFrame(drawFrame);
    else stopConfetti();
  }
  function burst() {
    if (motion.matches || !ctx) return;
    const count = viewportWidth < 600 ? 90 : 160;
    for (let i = 0; i < count; i++) {
      const side = Math.random() > 0.5;
      particles.push({ x: side ? viewportWidth * 0.94 : viewportWidth * 0.06, y: viewportHeight * 0.64,
        vx: (side ? -1 : 1) * (2 + Math.random() * 7), vy: -5 - Math.random() * 9,
        angle: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.15,
        color: colors[Math.floor(Math.random() * colors.length)], size: 4 + Math.random() * 6, life: 200 + Math.random() * 65 });
    }
    particles = particles.slice(-450);
    if (!animation) { previousFrame = 0; animation = requestAnimationFrame(drawFrame); }
  }
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer); $('.toast').textContent = message; $('.toast').classList.add('visible');
    toastTimer = setTimeout(() => $('.toast').classList.remove('visible'), 2800);
  }
  document.querySelectorAll('[data-confetti]').forEach(button => button.addEventListener('click', () => {
    burst(); toast('Максиме, нехай цей рік буде монструозно крутим!');
  }));
  let blown = false;
  function blow() {
    if (blown) return;
    blown = true; $('.cake-scene').classList.add('is-blown');
    $('#blow-button').hidden = true; $('#relight-button').hidden = false;
    $('#cake-button').setAttribute('aria-label', 'Запалити свічку ще раз');
    $('.cake-art').setAttribute('aria-label', 'Фісташковий торт із задмуханою свічкою');
    $('#wish-status').textContent = 'Бажання загадано. Тепер — назустріч йому!';
    burst();
    if (document.activeElement === $('#blow-button')) $('#relight-button').focus({ preventScroll: true });
  }
  function relight() {
    blown = false; $('.cake-scene').classList.remove('is-blown');
    $('#blow-button').hidden = false; $('#relight-button').hidden = true;
    $('#cake-button').setAttribute('aria-label', 'Задмухати свічку на торті');
    $('.cake-art').setAttribute('aria-label', 'Фісташковий торт з однією запаленою свічкою');
    $('#wish-status').replaceChildren(document.createTextNode('Подумай про те саме бажання.'), document.createElement('br'), document.createTextNode('І нехай усе складеться.'));
    if (document.activeElement === $('#relight-button')) $('#blow-button').focus({ preventScroll: true });
  }
  $('#cake-button').addEventListener('click', () => blown ? relight() : blow());
  $('#blow-button').addEventListener('click', blow);
  $('#relight-button').addEventListener('click', relight);
  motion.addEventListener('change', () => {
    if (motion.matches) { stopConfetti(); scene.style.setProperty('--mx', '0px'); scene.style.setProperty('--my', '0px'); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopConfetti(); });
})();
