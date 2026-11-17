const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const letterCard = document.querySelector("#letter");
const envelopeFlap = letterCard.querySelector(".envelope-flap");
const envelopePaper = letterCard.querySelector(".envelope-paper");
const letterDialog = document.querySelector("#letter-dialog");
const letterBody = document.querySelector("#letter-body");
const { paragraphs, signature } = window.birthdayLetter;
const wishes = paragraphs.map((text) => text.trim()).filter(Boolean);

for (const text of wishes) {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  letterBody.append(paragraph);
}

if (signature.trim()) {
  const byline = document.createElement("p");
  byline.className = "signature";
  byline.textContent = signature.trim();
  letterBody.append(byline);
}

letterBody.classList.toggle("is-blank", !letterBody.hasChildNodes());
letterBody.classList.toggle("has-space", wishes.length < 2 && !signature.trim());

for (const button of document.querySelectorAll("[data-open-letter]")) {
  button.addEventListener("click", () => {
    if (letterDialog.open || letterCard.classList.contains("is-opening")) return;

    if (reducedMotion.matches) {
      letterDialog.showModal();
      return;
    }

    letterCard.classList.add("is-opening");
  });
}

envelopeFlap.addEventListener("animationend", () => {
  letterCard.classList.add("is-unsealed");
});

envelopePaper.addEventListener("animationend", () => {
  letterDialog.showModal();
});

letterDialog.addEventListener("close", () => {
  letterCard.classList.remove("is-opening", "is-unsealed");
});

let pressedBackdrop = false;
letterDialog.addEventListener("pointerdown", (event) => {
  pressedBackdrop = event.target === letterDialog;
});
letterDialog.addEventListener("click", (event) => {
  if (pressedBackdrop && event.target === letterDialog) letterDialog.close();
  pressedBackdrop = false;
});

const cakeCard = document.querySelector("#cake");
const cakeArt = document.querySelector("#cake-art-button");
const candleControl = document.querySelector("#candle-button");
const candleLabel = document.querySelector("#candle-label");
const cakeNote = document.querySelector("#cake-note");
const flame = document.querySelector(".flame");

function toggleCandle() {
  const extinguished = cakeCard.classList.toggle("is-out");
  const action = extinguished ? "Запалити ще раз" : "Задмухнути свічку";
  candleLabel.textContent = action;
  cakeArt.setAttribute("aria-label", action);
  cakeNote.textContent = extinguished ? "Нехай здійсниться!" : "Свічка знову горить.";
  if (extinguished) throwConfetti(flame, 84);
}

cakeArt.addEventListener("click", toggleCandle);
candleControl.addEventListener("click", toggleCandle);

const confettiButton = document.querySelector("#confetti-button");
const canvas = document.querySelector("#confetti");
const context = canvas.getContext("2d");
const colors = ["#9874ce", "#ec785a", "#f6c64d", "#71976b", "#db83aa", "#7751ab"];
let particles = [];
let frameId = 0;
let clearTimer = 0;
let lastFrame = 0;
let width = 0;
let height = 0;

confettiButton.addEventListener("click", () => {
  confettiButton.classList.add("pop");
  throwConfetti(confettiButton, 105);
});
confettiButton.addEventListener("animationend", () => confettiButton.classList.remove("pop"));

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const { width: nextWidth, height: nextHeight } = canvas.getBoundingClientRect();
  width = nextWidth;
  height = nextHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function clearConfetti() {
  cancelAnimationFrame(frameId);
  clearTimeout(clearTimer);
  frameId = 0;
  particles = [];
  context?.clearRect(0, 0, width, height);
}

function drawParticle(piece) {
  context.save();
  context.translate(piece.x, piece.y);
  context.rotate(piece.angle);
  context.globalAlpha = Math.min(1, piece.life / 24);
  context.fillStyle = piece.color;
  if (piece.round) {
    context.beginPath();
    context.ellipse(0, 0, piece.size * .43, piece.size * .65, 0, 0, Math.PI * 2);
    context.fill();
  } else {
    context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * .65);
  }
  context.restore();
}

function animateConfetti(now) {
  const elapsed = Math.min((now - lastFrame) / 16.67, 2);
  lastFrame = now;
  context.clearRect(0, 0, width, height);

  for (const piece of particles) {
    piece.vx *= .984 ** elapsed;
    piece.vy += .25 * elapsed;
    piece.x += piece.vx * elapsed;
    piece.y += piece.vy * elapsed;
    piece.angle += piece.spin * elapsed;
    piece.life -= elapsed;
    if (piece.life > 0) drawParticle(piece);
  }

  particles = particles.filter((piece) => piece.life > 0 && piece.y < height + 25);
  if (particles.length) frameId = requestAnimationFrame(animateConfetti);
  else clearConfetti();
}

function throwConfetti(source, count) {
  if (!context) return;
  if (!frameId) resizeCanvas();
  const origin = source.getBoundingClientRect();
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;

  if (reducedMotion.matches) clearConfetti();
  const visibleCount = reducedMotion.matches ? 26 : count;

  for (let i = 0; i < visibleCount; i += 1) {
    const piece = {
      x,
      y,
      vx: (Math.random() - .5) * 15,
      vy: -(3 + Math.random() * 9),
      spin: (Math.random() - .5) * .45,
      angle: Math.random() * Math.PI,
      life: 80 + Math.random() * 30,
      size: 4 + Math.random() * 6,
      color: colors[i % colors.length],
      round: i % 3 === 0,
    };
    if (reducedMotion.matches) {
      piece.x = Math.max(8, Math.min(width - 8, x + piece.vx * 14));
      piece.y = Math.max(8, Math.min(height - 8, y + (Math.random() - .5) * 160));
      drawParticle(piece);
    } else {
      particles.push(piece);
    }
  }

  if (reducedMotion.matches) {
    clearTimer = setTimeout(clearConfetti, 675);
  } else if (!frameId) {
    lastFrame = performance.now();
    frameId = requestAnimationFrame(animateConfetti);
  }
  particles = particles.slice(-360);
}

window.addEventListener("resize", clearConfetti);
reducedMotion.addEventListener("change", clearConfetti);
