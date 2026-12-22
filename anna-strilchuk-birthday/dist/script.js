'use strict';
const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ns = 'http://www.w3.org/2000/svg';
function svg(parent, tag, attributes) {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  parent.append(el);
  return el;
}

// Stationery accents. Keep the middle clear for the greeting.
const flecks = [
  [21,14,11,2,24],[85,13,9,0,-18],[10,24,12,1,-22],[91,56,10,2,45],
  [7,68,17,0,14],[55,90,9,1,30],[88,79,17,0,-14],[28,9,14,0,53],
  [72,12,8,1,-51],[6,15,8,2,-12],[14,52,12,0,34],[68,86,10,2,-20],
  [18,83,13,1,-32],[91,33,10,0,15],[30,93,10,1,30],
  [33,15,23],[68,23,31],[29,56,34],[65,62,19],[75,72,29],[78,17,15],
  [25,33,13],[30,59,12],[69,26,12],[37,87,13],[60,9,13],[87,61,17],
  [39,8,10,0,42],[24,24,10,2,-36],[94,48,11,0,-25],[30,67,12,2,25],
  [69,69,9,1,39],[58,87,10,0,53],[67,31,12,2,-22],[32,28,11,1,38],
  [71,33,10,0,27],[47,9,10,1,41],[94,21,9,1,-34],[28,40,9,0,16],
  [70,56,10,2,-38],[72,76,9,1,-43],[33,59,8,0,43],[22,8,9,0,-28]
];
flecks.forEach(([x,y,h,t,r], i) => {
  const spark = t === undefined;
  const el = document.createElementNS(spark ? ns : 'http://www.w3.org/1999/xhtml', spark ? 'svg' : 'i');
  const color = ['#c69135','#bf5238','#618270'][t ?? 0];
  if (spark) svg(el,'use',{href:'#star',width:'100%',height:'100%'});
  el.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+h*(spark ? .84 : .41)+'px;height:'+h+'px;color:'+color+
    ';background:'+(spark?'none':color)+';transform:rotate('+(r||0)+'deg);animation-delay:-'+(i%11)*.52+'s';
  $('#sprinkles').append(el);
});

// Confetti is moved into the active dialog so it stays above the backdrop.
const canvas = $('#confetti'), ctx = canvas.getContext('2d');
let pieces = [], frame = 0;
function confetti(x=innerWidth/2,y=innerHeight*.7,count=130) {
  const host = $('dialog[open]') || document.body;
  if (canvas.parentNode !== host) host.append(canvas);
  const ratio = Math.min(devicePixelRatio,2);
  canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const colors = ['#e19d28','#ba4831','#40715b','#88ac6a','#ffc451','#e87958'];
  const now = performance.now();
  for (let i=0;i<count;i++) {
    const theta = Math.random()*Math.PI;
    const speed = (280+Math.random()*760)*(count<100 ? .6 : 1);
    pieces.push({x,y,time:now, vx:Math.cos(theta)*speed, vy:-Math.sin(theta)*speed-140,
      hue:colors[i%colors.length],angle:Math.random()*12,size:4+Math.random()*6});
  }
  pieces = pieces.slice(-450);
  if (!frame) frame = requestAnimationFrame(draw);
}
function draw(now) {
  ctx.clearRect(0,0,innerWidth,innerHeight);
  pieces = pieces.filter(p => {
    const t = Math.max(0,(now-p.time)/1000);
    const dx = reduced.matches ? .16 : (1-Math.exp(-1.7*t))/1.7;
    const x = p.x+p.vx*dx, y = p.y+(reduced.matches ? .13*p.vy+60 : p.vy*t+495*t*t);
    if (reduced.matches ? t>.65 : y>innerHeight+20 || t>3.2) return false;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(p.angle+(reduced.matches ? 0 : 6*t));
    ctx.fillStyle = p.hue;
    ctx.globalAlpha = reduced.matches ? 1-t/.65 : 1;
    ctx.fillRect(-p.size/2,-p.size,p.size*(reduced.matches?1:Math.cos(t*9+p.angle)),p.size*1.7);
    ctx.restore();
    return true;
  });
  frame = pieces.length ? requestAnimationFrame(draw) : 0;
}

// Score by the actual radius in the rotated SVG, including on touch screens.
const rings = $('#rings'), target = $('.target');
for (let n=1; n<=10; n++) {
  const radius = (11-n)*9.6, dark = n>=6;
  svg(rings,'circle',{r:radius,fill:n===10?'#d44c30':dark?'#252e28':'none',
    stroke:n>6?'#fffbe7':'#28312b','stroke-width':n===1?1.5:.8});
  if (n<10) for (const dir of [-1,1]) {
    const label = svg(rings,'text',{x:dir*(radius-4.8),y:2.55,fill:dark?'#fffbe7':'#222',
      'text-anchor':'middle','font-family':'serif','font-size':7.8});
    label.textContent = n;
  }
}
const shots = svg(rings,'g',{});
let score = 0, attempts = 0;
target.addEventListener('click', e => {
  if (attempts===3) return;
  const point = e.detail===0 ? new DOMPoint(0,0) :
    new DOMPoint(e.clientX,e.clientY).matrixTransform(rings.getScreenCTM().inverse());
  const points = Math.max(0,10-Math.floor(Math.hypot(point.x,point.y)/9.6));
  score += points; attempts++;
  const hole = svg(shots,'g',{transform:'translate('+point.x+' '+point.y+')'});
  svg(hole,'path',{d:'M-5 -2L-3 -3 -2 -6 1 -4 4 -5 4 -2 6 0 4 2 3 5 0 4 -3 6 -4 2 -6 1Z',fill:'#fdf5d8'});
  svg(hole,'circle',{r:3.2,fill:'#332319'});
  if (!reduced.matches) target.animate([{scale:'.95'},{scale:'1'}],{duration:230});
  $('.sport').classList.add('played');
  $('#result').textContent = attempts===3 ? (score===30?'Усі в десятку!':score+' з 30!') :
    (points===10?'Десятка!':points===0?'Мимо!':'+'+points)+' · '+attempts+'/3';
  if (attempts===3) {
    $('#again').hidden = false;
    target.setAttribute('aria-disabled','true');
    confetti();
  } else if (points===10) {
    const box = rings.getBoundingClientRect();
    confetti(box.x+box.width/2,box.y+box.height/2,55);
  }
});
$('#again').onclick = () => {
  attempts = score = 0; shots.replaceChildren();
  target.removeAttribute('aria-disabled');
  $('.sport').classList.remove('played');
  $('#result').textContent = 'Влуч у десятку!';
  $('#again').hidden = true; target.focus({preventScroll:true});
};

const mailbox = $('#mailbox'), dessert = $('#dessert');
for (const line of window.birthdayLetter.paragraphs) {
  const p = document.createElement('p');
  p.textContent = line;
  $('#paragraphs').append(p);
}
$('#signature').textContent = window.birthdayLetter.signature || '';
$('.delivery').append($('.envelope').cloneNode(true));
function finishOpening() {
  mailbox.classList.remove('opening');
}
$('.delivery .sheet').addEventListener('animationend', finishOpening);
reduced.addEventListener('change', event => {
  if (event.matches) finishOpening();
});
function openLetter() {
  if (mailbox.open) return;
  const origin = $('.post').getBoundingClientRect();
  if (!reduced.matches) mailbox.classList.add('opening');
  mailbox.showModal();
  $('.paper').scrollTop = 0;
  if (reduced.matches) return;
  const item = $('.delivery .envelope');
  const end = item.getBoundingClientRect();
  const x = origin.x+origin.width/2-end.x-end.width/2;
  const y = origin.y+origin.height/2-end.y-end.height/2;
  item.animate([{transform:'translate('+x+'px,'+y+'px) rotate(-13deg) scale('+$('.post').offsetWidth/end.width+')'},
    {transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.7,.3,1)'});
}
document.querySelectorAll('[data-letter]').forEach(btn => btn.onclick = openLetter);
mailbox.onclose = finishOpening;
for (const dialog of [mailbox,dessert]) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target!==dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dialog.close();
  });
}
$('#wish').onclick = () => dessert.showModal();
function toggleFlame() {
  const out = dessert.classList.toggle('out');
  $('#dessert-title').textContent = out ? 'Хай здійсниться!' : 'Загадай бажання!';
  $('#blow').textContent = out ? 'Запалити ще раз' : 'Задмухати свічку';
  $('#treat').setAttribute('aria-label',$('#blow').textContent);
  if (out) confetti(innerWidth/2,innerHeight*.53,190);
}
$('#blow').onclick = $('#treat').onclick = toggleFlame;
dessert.onclose = () => {
  if (canvas.parentNode===dessert) {
    pieces = []; ctx.clearRect(0,0,innerWidth,innerHeight); document.body.append(canvas);
  }
};
