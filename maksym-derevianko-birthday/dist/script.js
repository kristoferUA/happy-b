const get = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const letter = window.birthdayLetter;
const dialog = get('dialog');
const sound = get('#sound');
const cake = get('#cake');

get('#greeting').textContent = letter.greeting;
get('#signature').textContent = letter.signature;
for (const text of letter.paragraphs) {
  const p = document.createElement('p');
  p.textContent = text;
  get('#paragraphs').append(p);
}

for (let i = 0; i < 66; i++) {
  const star = document.createElement('i');
  const fly = i < 30;
  if (fly) star.className = 'fly';
  star.style.left = Math.random() * 100 + '%';
  star.style.top = (fly ? 74 + Math.random() * 26 : Math.random() * 42) + '%';
  star.style.animationDelay = -Math.random() * 7 + 's';
  star.style.animationDuration = (fly ? 4 : 1.5) + Math.random() * 3 + 's';
  get('#lights').append(star);
}

// Short original chiptune cues, played only after opting in.
let audio;
function chime(notes) {
  if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
  audio.resume();
  notes.forEach((note, i) => {
    const start = audio.currentTime + i * .105;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'square';
    osc.frequency.value = note;
    gain.gain.setValueAtTime(.026, start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .28);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + .29);
  });
}
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  if (enabled) audio ??= new AudioContext();
  sound.setAttribute('aria-pressed', String(enabled));
  sound.title = enabled ? 'Вимкнути звук' : 'Увімкнути звук';
  if (!enabled) audio.suspend();
  chime([523, 784, 1047]);
};

let reveal;
get('#open').onclick = () => {
  chime([392, 523, 659]);
  dialog.classList.toggle('opening', !reduced.matches);
  dialog.showModal();
  get('article').scrollTop = 0;
  if (!reduced.matches) {
    reveal = setTimeout(() => {
      dialog.classList.remove('opening');
      get('#close').focus({preventScroll: true});
      chime([784, 988, 1047]);
    }, 1540);
  }
};
dialog.onclose = () => clearTimeout(reveal);
get('#close').onclick = () => dialog.close();
dialog.onclick = e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
};

const canvas = get('#confetti');
const ctx = canvas.getContext('2d');
let frame;
function celebrate() {
  cancelAnimationFrame(frame);
  const w = canvas.width = innerWidth;
  const h = canvas.height = innerHeight;
  const colors = ['#ff4868','#ffcb36','#77f4fb','#fff7d5','#ca92ff','#79ffa9'];
  const start = performance.now();
  const bits = Array.from({length: Math.min(240, w / 3)}, (_, i) => ({
    side: i % 2,
    speed: .05 + Math.random() * .48,
    height: .38 + Math.random() * .76,
    spin: Math.random() * 10,
    size: 4 + Math.random() * 7,
    color: colors[i % colors.length]
  }));
  function draw(now) {
    const t = (now - start) / 1000;
    ctx.clearRect(0,0,w,h);
    if (t > 2.6 || reduced.matches) return;
    // Pieces flutter down more slowly than they shoot up.
    const arc = (t - .75) / (t < .75 ? .75 : 1.65);
    for (const b of bits) {
      const dx = w * b.speed * (1 - Math.exp(-1.4*t)) + 15 * Math.sin(t*5+b.spin);
      const y = h * (.97 - b.height * (1 - arc * arc));
      ctx.save();
      ctx.translate(b.side ? w-dx : dx, y);
      ctx.rotate(b.spin + t*6);
      ctx.fillStyle = b.color;
      ctx.fillRect(0,0,b.size, b.size * 1.45 * Math.cos(t*7+b.spin));
      ctx.restore();
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
let clearNotice;
function toggleCandle() {
  const out = cake.classList.toggle('out');
  const label = out ? 'Запалити знову' : 'Задмухати свічку';
  cake.setAttribute('aria-label',label);
  get('#blow span').textContent = label;
  get('#notice').textContent = out ? 'Нехай здійсниться!' : '';
  clearTimeout(clearNotice);
  clearNotice = setTimeout(() => get('#notice').textContent = '', 4500);
  chime(out ? [523,659,784,1047,988,1047,1319] : [440,659]);
  if (out && !reduced.matches) celebrate();
}
cake.onclick = get('#blow').onclick = toggleCandle;
