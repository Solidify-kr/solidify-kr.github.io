{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)');
// The same script serves index.html (Korean) and en.html (English).
const en = document.documentElement.lang === 'en';
const number = n => n.toLocaleString(en ? 'en-US' : 'ko-KR');
const wait = ms => new Promise(done => setTimeout(done, ms));

// Colours and days match src/features/achievements/gemStages.ts in the app.
const stages = [
  {days: 0, name: en ? 'Raw stone' : '원석', color: '#8B95A1', on: '#191F28'},
  {days: 3, name: en ? 'Amber' : '호박', color: '#FFA51F', on: '#191F28'},
  {days: 7, name: en ? 'Amethyst' : '자수정', color: '#8A54D4', on: '#FFFFFF'},
  {days: 30, name: en ? 'Peridot' : '페리도트', color: '#B5E02E', on: '#191F28'},
  {days: 60, name: en ? 'Aquamarine' : '아쿠아마린', color: '#6CC5FA', on: '#191F28'},
  {days: 100, name: en ? 'Sapphire' : '사파이어', color: '#2456D6', on: '#FFFFFF'},
  {days: 180, name: en ? 'Ruby' : '루비', color: '#D01F78', on: '#FFFFFF'},
  {days: 365, name: en ? 'Emerald' : '에메랄드', color: '#087F4F', on: '#FFFFFF'},
  {days: 730, name: en ? 'Alexandrite' : '알렉산드라이트', color: '#0E7C86', end: '#A8326E', on: '#FFFFFF'},
  {days: 1000, name: en ? 'Diamond' : '다이아몬드', color: '#E6F0F7', ground: '#191F28', on: '#FFFFFF'},
];

// The same cut and light as the gems in the app.
const light = [-.22, -.12, .05, .3, .5, .35, .1, -.1];
const ring = r => light.map((_, i) => [50 + Math.cos((i + .5) * Math.PI / 4) * r, 50 + Math.sin((i + .5) * Math.PI / 4) * r]);
const outer = ring(50), inner = ring(29);
const stone = (radii, turns, c) => radii.map((r, i) => {
  const a = (i + .5 + turns[i]) * Math.PI / 3;
  return [c + Math.cos(a) * r, c + Math.sin(a) * r];
});
const stoneOuter = stone([49, 43, 50, 43, 48.5, 43.5], [.08, -.1, .06, .1, -.08, 0], 50);
const stoneInner = stone([21, 25, 19, 25, 20, 23], [0, .1, -.1, 0, .1, -.1], 46);
const stoneLight = [-.2, -.1, .16, .36, .2, -.08];
const cut = raw => raw ? [stoneOuter, stoneInner, stoneLight, .14] : [outer, inner, light, .22];
const facet = (out, inn, i) => { const n = (i + 1) % out.length; return [out[i], out[n], inn[n], inn[i]]; };
const pts = list => list.map(p => p.map(v => v.toFixed(2)).join()).join(' ');
const shade = v => `fill="${v < 0 ? '#000' : '#fff'}" fill-opacity="${Math.abs(v)}"`;

let ids = 0;
function gemSvg(stage, raw = stage.days === 0) {
  const [out, inn, lights, top] = cut(raw);
  const id = `g${ids++}`;
  const fill = stage.end ? `url(#${id})` : stage.color;
  return `<svg viewBox="0 0 100 100">${stage.end ? `<defs><linearGradient id="${id}" x1="10" y1="15" x2="90" y2="85" gradientUnits="userSpaceOnUse"><stop offset=".25" stop-color="${stage.color}"/><stop offset=".75" stop-color="${stage.end}"/></linearGradient></defs>` : ''}`
    + `<polygon points="${pts(out)}" fill="${fill}"/>`
    + lights.map((v, i) => `<polygon points="${pts(facet(out, inn, i))}" ${shade(v)}/>`).join('')
    + `<polygon points="${pts(inn)}" ${shade(top)}/></svg>`;
}

/* First screen: the sentences are read on their own, as in the app. No speech is recognised here. */
const line = $('#line'), hero = $('.hero'), flood = $('.flood'), heroGem = $('.heroGem');
const order = [4, 6, 1, 7, 2, 3, 5].map(i => stages[i]);
// Always two lines on a phone, broken at \n, so the page below never moves.
const goals = en ? {
  'Exams': 'I will pass\nmy next exam',
  'Career': 'I will land\nmy dream job',
  'Confidence': 'I speak up\nwith confidence',
  'Health': 'I will reach\nmy goal weight',
} : {
  '시험': '나는 이번 시험에\n꼭 합격한다',
  '취업': '나는 올해 꼭\n취업에 성공한다',
  '자신감': '나는 떨려도\n당당하게 말한다',
  '건강': '나는 반드시\n다이어트에 성공한다',
};
let sentences = Object.values(goals);
let at = 0, said = 0, turnNo = 0, run = 0, playing = !still.matches, heroSeen = true, sentence = sentences[0];

function drawHeroGem() {
  // Each facet has its own colour, so that they can turn into the next gem one by one.
  heroGem.innerHTML = `<svg viewBox="0 0 100 100">${light.map((v, i) => `<polygon class="base" points="${pts(facet(outer, inner, i))}"/><polygon points="${pts(facet(outer, inner, i))}" ${shade(v)}/>`).join('')}<polygon class="base" points="${pts(inner)}"/><polygon points="${pts(inner)}" ${shade(.22)}/></svg>`;
  heroGem.querySelectorAll('.base').forEach(p => p.style.fill = order[at].color);
}
function paint(stage) {
  document.documentElement.style.setProperty('--key', stage.color);
  document.documentElement.style.setProperty('--on', stage.on);
}
function showLine() {
  line.textContent = '';
  // Latin letters are about half as wide as Korean ones.
  const size = /[가-힣]/.test(sentence) ? sentence.length : sentence.length * .55;
  line.className = 'line' + (size > 20 ? ' long' : size > 10 ? ' mid' : '') + (sentence.includes('\n') ? ' goal' : '');
  const hidden = document.createElement('span');
  hidden.setAttribute('aria-hidden', 'true');
  sentence.split(/( |\n)/).forEach(word => {
    if (word === ' ') { hidden.append(' '); return; }
    if (word === '\n') { hidden.append(' ', Object.assign(document.createElement('br'), {className: 'narrow'})); return; }
    const w = document.createElement('span');
    w.style.whiteSpace = 'nowrap';
    for (const c of word) { const l = document.createElement('i'); l.textContent = c; w.append(l); }
    hidden.append(w);
  });
  const spoken = document.createElement('span');
  spoken.className = 'sr';
  spoken.textContent = sentence;
  line.append(spoken, hidden);
  $$('.goals button').forEach(b => b.setAttribute('aria-pressed', goals[b.textContent] === sentence));
}
const reset = () => { said = 0; $$('.checks i').forEach(c => c.className = ''); drawHeroGem(); };

// Waits while the first screen is paused or out of sight. False once another run has begun.
async function pace(ms, mine) {
  await wait(ms);
  while (mine === run && (!playing || !heroSeen || document.hidden)) await wait(200);
  return mine === run;
}
async function play() {
  const mine = ++run;
  flood.classList.remove('go');
  heroGem.classList.remove('pop');
  line.classList.remove('on');
  showLine();
  reset();
  while (await pace(1100, mine)) {
    const next = order[(at + 1) % order.length];
    const letters = [...line.querySelectorAll('i')];
    const bases = [...heroGem.querySelectorAll('.base')];
    const step = Math.min(110, 1700 / letters.length);
    for (said = 0; said < 3; said++) {
      const from = said * 3;
      line.classList.add('on');
      for (let i = 0; i < letters.length; i++) {
        letters[i - 1]?.classList.remove('top');
        letters[i].classList.add('said', 'top');
        const lit = from + Math.ceil((i + 1) / letters.length * 3);
        for (let b = from; b < lit; b++) bases[b === 8 ? 8 : (b + 3) % 8].style.fill = next.color;
        if (!await pace(step, mine)) return;
      }
      line.classList.remove('on');
      letters.forEach(l => l.className = '');
      $$('.checks i')[said].className = 'done';
      if (!await pace(550, mine)) return;
    }
    heroGem.classList.add('pop');
    flood.style.setProperty('--to', next.color);
    flood.classList.add('go');
    if (!await pace(900, mine)) return;
    at = (at + 1) % order.length;
    paint(next);
    flood.classList.remove('go');
    heroGem.classList.remove('pop');
    sentence = sentences[++turnNo % sentences.length];
    showLine();
    reset();
  }
}
// The goals take turns until one is chosen; after that only the chosen one is read.
const readOnly = text => { sentence = text; sentences = [text]; setPlaying(!still.matches); play(); };
$('.goals').innerHTML = Object.keys(goals).map(g => `<button type="button">${g}</button>`).join('');
$('.goals').addEventListener('click', e => { const b = e.target.closest('button'); if (b) readOnly(goals[b.textContent]); });
const pause = $('#pause');
const setPlaying = on => {
  playing = on;
  pause.classList.toggle('off', !on);
  pause.setAttribute('aria-label', en ? (on ? 'Pause the motion' : 'Play the motion') : on ? '움직임 멈추기' : '움직임 보기');
};
pause.addEventListener('click', () => setPlaying(!playing));
new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; }).observe(hero);
setPlaying(playing);
play();

/* Sentences, from src/content/suggestions.ts in the app */
const topics = en ? {
  'Confidence': ['I believe in myself', 'I have the strength to do this', 'I speak my mind with confidence', 'I try even when I am afraid', 'I am stronger than yesterday'],
  'Morning': ['Good things come to me today', 'I start this day in a good mood', 'I open the morning with a light heart', 'I am cheering for myself today', 'I look forward to a new day'],
  'Habits': ['I take one step forward today', 'I keep going at my own pace', 'I keep my promises to myself', 'Small actions change me', 'I grow a little every day'],
  'Self-care': ['I am enough just as I am', 'I can always begin again', 'I speak to myself with kindness', 'I do not compare myself to others', 'I am grateful for who I am today'],
  'Work and study': ['I finish one thing at a time', 'I enjoy learning new things', 'I focus on the task in front of me', 'I am prepared and I will do well', 'My effort adds up every day'],
} : {
  '자신감': ['나는 나를 믿는다', '나는 해낼 힘이 있다', '나는 내 생각을 당당하게 말한다', '나는 두려워도 한번 해 본다', '나는 어제보다 더 단단하다'],
  '아침': ['오늘 나에게 좋은 일이 찾아온다', '나는 오늘 하루를 기분 좋게 시작한다', '나는 가벼운 마음으로 아침을 연다', '오늘도 나는 나를 응원한다', '나는 새로운 하루가 기대된다'],
  '습관': ['나는 오늘도 한 걸음 나아간다', '나는 내 속도로 꾸준히 간다', '나는 나와의 약속을 지킨다', '작은 실천이 나를 바꾼다', '나는 매일 조금씩 성장한다'],
  '마음 돌봄': ['나는 있는 그대로 충분하다', '나는 실수해도 다시 시작할 수 있다', '나는 나에게 다정하게 말한다', '나는 남과 나를 비교하지 않는다', '나는 오늘의 나에게 고맙다'],
  '일과 공부': ['나는 한 번에 하나씩 끝까지 해낸다', '나는 새로운 것을 즐겁게 배운다', '나는 지금 할 일에 집중한다', '나는 준비한 만큼 잘 해낸다', '나의 노력은 차곡차곡 쌓인다'],
};
const mine = $('#mine');
const count = () => { $('#count').textContent = mine.value.length; $('#use').disabled = !mine.value.trim(); };
function showTopic(topic) {
  $('.tabs').innerHTML = Object.keys(topics).map(t => `<button type="button" aria-pressed="${t === topic}">${t}</button>`).join('');
  $('.picks').innerHTML = topics[topic].map(t => `<li><button type="button">${t}</button></li>`).join('');
}
$('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  showTopic(b.textContent);
  $('.tabs [aria-pressed=true]').focus();
});
$('.picks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mine.value = b.textContent; count(); } });
mine.addEventListener('input', count);
mine.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) e.preventDefault(); });
$('#use').addEventListener('click', () => {
  readOnly(mine.value.trim().replace(/\s+/g, ' '));
  scrollTo({top: 0});
  pause.focus({preventScroll: true});
});
showTopic(en ? 'Habits' : '습관');
count();

/* Days to gems. The slider gives every stage the same width. */
const range = $('#day'), stagesBox = $('.stages');
const part = 100 / 9;
const daysAt = v => {
  const i = Math.min(8, Math.floor(v / part));
  return Math.round(stages[i].days + (stages[i + 1].days - stages[i].days) * (v / part - i));
};
const plural = n => n === 1 ? 'day' : 'days';
let shown = -1;
function showDays() {
  const days = daysAt(+range.value);
  const i = stages.findLastIndex(s => s.days <= days);
  const s = stages[i], next = stages[i + 1];
  $('#dayNo').textContent = number(days);
  if (en) $('#dayUnit').textContent = plural(days);
  range.setAttribute('aria-valuetext', en ? `${days} ${plural(days)}, ${s.name}` : `${days}일, ${s.name}`);
  const left = next && next.days - days;
  $('#next').textContent = en ? (next ? `${number(left)} ${plural(left)} to ${next.name}` : 'You have collected every gem')
    : next ? `${next.name}까지 ${number(left)}일` : '마지막 보석까지 모두 모았어요';
  if (i === shown) return;
  shown = i;
  $('#gemName').textContent = s.name;
  $('.stageGem').innerHTML = gemSvg(s);
  stagesBox.style.setProperty('--key', s.ground ?? s.color);
  stagesBox.style.setProperty('--on', s.on);
  $$('.row button').forEach((b, n) => b.setAttribute('aria-pressed', n === i));
}
$('.row').innerHTML = stages.map(s => `<button type="button">${gemSvg(s)}<span>${en ? (s.days ? 'Day ' + number(s.days) : 'Start') : s.days ? number(s.days) + '일' : '시작'}</span></button>`).join('');
$$('.row button').forEach((b, i) => { b.setAttribute('aria-label', stages[i].name); b.addEventListener('click', () => { range.value = Math.min(100, i * part + .05); showDays(); }); });
range.value = 4 * part + .05;
range.addEventListener('input', showDays);
showDays();

/* Gem box */
const canvas = $('#canvas'), ctx = canvas.getContext('2d');
const {Engine, Bodies, Body, Composite, Constraint, Query, Vertices} = Matter;
const radii = [14, 19, 22, 26, 30, 34, 39, 43, 47, 52];
const engine = Engine.create({enableSleeping: true});
// 745 days: four gems already made, and 40 raw stones worth 30 + 7 + 3 days.
const kept = [7, 6, 5, 4], made = [3, 2, 1], raw = Array(40).fill(0);
let swapped = false, W = 0, H = 0, walls = [], pieces = [], grab = null, running = false, seen = false;

function polygon(points, fill, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x - 50, y - 50));
  ctx.fill();
}
function draw() {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
  ctx.clearRect(0, 0, W, H);
  for (const p of pieces) {
    const s = stages[p.stage], [out, inn, lights, top] = cut(p.stage === 0);
    ctx.save();
    ctx.translate(p.position.x, p.position.y);
    ctx.rotate(p.angle);
    ctx.scale(radii[p.stage] / 50, radii[p.stage] / 50);
    polygon(out, s.color);
    lights.forEach((v, i) => polygon(facet(out, inn, i), v < 0 ? '#000' : '#fff', Math.abs(v)));
    polygon(inn, '#fff', top);
    ctx.restore();
  }
}
function tick() {
  if (!running) return;
  Engine.update(engine, 1000 / 60);
  // Nothing may leave the box, however hard it is thrown.
  for (const p of pieces) {
    const r = radii[p.stage], {x, y} = p.position;
    if (x < 0 || x > W || y > H) { Body.setPosition(p, {x: Math.min(W - r, Math.max(r, x)), y: Math.min(H - r, y)}); Body.setVelocity(p, {x: 0, y: 0}); }
  }
  draw();
  if (!grab && pieces.every(p => p.isSleeping)) { running = false; return; }
  requestAnimationFrame(tick);
}
function wake() {
  pieces.forEach(p => Matter.Sleeping.set(p, false));
  if (!seen) return;
  if (still.matches) { for (let i = 0; i < 400; i++) Engine.update(engine, 1000 / 60); draw(); return; }
  if (!running) { running = true; requestAnimationFrame(tick); }
}
function drop(stage, y = -40) {
  const r = radii[stage], shape = (stage ? outer : stoneOuter).map(([x, y]) => ({x: (x - 50) * r / 50, y: (y - 50) * r / 50}));
  const x = r + Math.random() * Math.max(1, W - 2 * r);
  const p = Bodies.fromVertices(x, y, [shape], {friction: .25, restitution: .15, frictionAir: .008, density: .002});
  Body.setAngle(p, Math.random() * 6);
  p.stage = stage;
  pieces.push(p);
  Composite.add(engine.world, p);
}
function showBox() {
  const held = stages.map((_, i) => [i, pieces.filter(p => p.stage === i).length]).filter(([, n]) => n).reverse();
  $('#held').innerHTML = held.map(([i, n]) => `<span>${gemSvg(stages[i])}${n}</span>`).join('');
}
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || (w === W && h === H)) return;
  W = w; H = h;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  Composite.remove(engine.world, walls);
  const fixed = {isStatic: true, friction: .3};
  walls = [Bodies.rectangle(W / 2, H + 100, W + 400, 200, fixed), Bodies.rectangle(-100, H / 2 - 500, 200, H + 1400, fixed), Bodies.rectangle(W + 100, H / 2 - 500, 200, H + 1400, fixed)];
  Composite.add(engine.world, walls);
  pieces.forEach(p => { if (p.position.x > W - 20) Body.setPosition(p, {x: W - 30, y: p.position.y}); });
  wake();
}
size();
// The large gems fall first and the raw stones settle around them.
kept.forEach((stage, i) => drop(stage, -50 - i * 80));
raw.forEach((stage, i) => drop(stage, -380 - i * 14));
showBox();
const boxSize = new ResizeObserver(size);
boxSize.observe(canvas);
const boxView = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; wake(); } }, {threshold: .15});
boxView.observe(canvas);

// One tap turns every raw stone into the gems its days are worth, and the next tap turns them back.
$('#swap').addEventListener('click', () => {
  release();
  swapped = !swapped;
  const [from, to] = swapped ? [raw, made] : [made, raw];
  const gone = from.map(stage => pieces.findLast(p => p.stage === stage && !p.gone && (p.gone = true)));
  Composite.remove(engine.world, gone);
  pieces = pieces.filter(p => !p.gone);
  to.forEach((stage, i) => drop(stage, -40 - i * (swapped ? 70 : 14)));
  $('#swap').textContent = en ? (swapped ? 'Turn back into stones' : 'Turn into gems') : swapped ? '원석으로 되돌리기' : '보석으로 바꾸기';
  $('#boxNote').textContent = en ? (swapped ? `${raw.length} raw stones became ${made.length} gems.` : `${made.length} gems became ${raw.length} raw stones again.`)
    : swapped ? `원석 ${raw.length}개가 보석 ${made.length}개로 바뀌었어요.` : `보석 ${made.length}개가 다시 원석 ${raw.length}개가 되었어요.`;
  showBox(); wake();
});
const point = e => { const r = canvas.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
canvas.addEventListener('pointerdown', e => {
  const at = point(e), hit = Query.point(pieces, at)[0];
  if (!hit) return;
  canvas.setPointerCapture(e.pointerId);
  grab = Constraint.create({pointA: at, bodyB: hit, pointB: {x: at.x - hit.position.x, y: at.y - hit.position.y}, length: 0, stiffness: .15, damping: .1});
  Composite.add(engine.world, grab);
  wake();
});
canvas.addEventListener('pointermove', e => {
  if (!grab) return;
  const at = point(e);
  grab.pointA = {x: Math.min(W, Math.max(0, at.x)), y: Math.min(H, Math.max(0, at.y))};
  wake();
});
const release = () => { if (grab) { Composite.remove(engine.world, grab); grab = null; wake(); } };
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);

/* Why: once in view, the harsh lines turn into kinder ones one by one */
$('.turns').innerHTML = (en ? [
  ['Why am I always like this', 'I get a little better each day', '#6CC5FA'],
  ['I will just fail again', 'I give it one more try', '#FFA51F'],
  ['What could I even do', 'I start with what I can do', '#B5E02E'],
  ['Today was a disaster', 'I begin again right now', '#FF8FC4'],
] : [
  ['나는 왜 맨날 이럴까', '나는 조금씩 나아지고 있다', '#6CC5FA'],
  ['어차피 또 못 할 거야', '나는 일단 한번 해 본다', '#FFA51F'],
  ['내가 뭘 할 수 있겠어', '나는 할 수 있는 일부터 한다', '#B5E02E'],
  ['오늘도 망했다', '나는 지금 다시 시작한다', '#FF8FC4'],
]).map(([harsh, kind, c]) => `<li style="--c:${c}"><span>${harsh}</span><span>${kind}</span></li>`).join('');
// They go back once out of sight, so that they turn again on the next visit.
let turning = [];
new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) {
    turning.forEach(clearTimeout);
    turning = [];
    $$('.turns li').forEach(li => li.classList.remove('turned'));
  } else if (e.intersectionRatio >= .6 && !turning.length) {
    turning = $$('.turns li').map((li, i) => setTimeout(() => li.classList.add('turned'), still.matches ? 0 : 1000 + i * 1200));
  }
}, {threshold: [0, .6]}).observe($('.turns'));
// The bars and the four ways of reading start to move once they are in view.
for (const list of $$('.scores, .ways')) {
  list.classList.add('wait');
  new IntersectionObserver(([e], self) => {
    if (e.isIntersecting) { list.classList.remove('wait'); self.disconnect(); }
  }, {threshold: .4}).observe(list);
}

/* Last section and header */
// The gems catch a light that follows the pointer and drifts on its own otherwise.
// Every so often, or when touched, a soft glow runs around the facets of one gem.
const end = $('.end');
$('.endGems').innerHTML = [[3, 58, -8, 46], [1, 12, -12, 17], [6, 40, 2, 13], [5, 27, -5, 21]].map(([i, left, bottom, w]) =>
  gemSvg(stages[i]).replace('<svg', `<svg style="left:${left}%;bottom:${bottom}%;width:max(${w}vw,${w * 7}px)"`)
    .replace('</svg>', '<path class="glint" fill="#fff" d="M0-17Q1.6-1.6 17 0 1.6 1.6 0 17-1.6 1.6-17 0-1.6-1.6 0-17Z" transform="scale(0)"/></svg>')).join('');
const shiny = $$('.endGems svg').map(svg => {
  const [, ...faces] = svg.querySelectorAll('polygon');
  return {svg, top: faces.pop(), faces, glint: svg.querySelector('.glint'), flashAt: -1e4, near: false};
});
const FLASH = 2000, GLINT = 550;
let lamp = null, aim = null, aimUntil = 0, nextFlash = 0, turn = 0, endSeen = false, endFrame = 0;
const setLight = (face, v) => {
  face.setAttribute('fill', v < 0 ? '#000' : '#fff');
  face.setAttribute('fill-opacity', Math.min(.95, Math.abs(v)).toFixed(3));
};
const measure = () => {
  const area = end.getBoundingClientRect();
  for (const g of shiny) {
    const r = g.svg.getBoundingClientRect();
    g.r = r.width / 2; g.x = r.left - area.left + g.r; g.y = r.top - area.top + g.r;
    g.star = (20 + .1 * g.r) / (.34 * g.r); // Keeps the glint from growing as fast as the gem.
  }
};
function shine(now) {
  const w = end.clientWidth, h = end.clientHeight, t = now / 1000;
  const to = aim && now < aimUntil ? aim : {x: w * (.5 + .48 * Math.cos(t * .8)), y: h * (.5 + .4 * Math.sin(t * 1.1))};
  lamp = lamp ? {x: lamp.x + (to.x - lamp.x) * .09, y: lamp.y + (to.y - lamp.y) * .09} : to;
  if (now > nextFlash) { shiny[turn++ % shiny.length].flashAt = now; nextFlash = now + 2400; }
  for (const g of shiny) {
    const angle = Math.atan2(lamp.y - g.y, lamp.x - g.x);
    const p = (now - g.flashAt) / FLASH, on = p >= 0 && p < 1, q = (now - g.flashAt) / GLINT;
    g.faces.forEach((face, i) => {
      const facing = Math.cos((i + 1) * Math.PI / 4 - angle);
      const glow = on ? .17 * Math.sin(p * Math.PI) * (.5 + .5 * Math.cos((i / 8 - p) * 2 * Math.PI)) ** 2 : 0;
      setLight(face, .13 + .37 * facing + glow);
    });
    setLight(g.top, .22 + (on ? .08 * Math.sin(p * Math.PI) ** 2 : 0));
    const corner = outer[Math.round(((angle / (Math.PI / 4)) - .5 + 16)) % 8];
    g.glint.setAttribute('transform', `translate(${corner.map(v => (50 + (v - 50) * .8).toFixed(1))}) scale(${q >= 0 && q < 1 ? (g.star * Math.sin(q * Math.PI)).toFixed(3) : 0})`);
  }
  endFrame = endSeen && !still.matches ? requestAnimationFrame(shine) : 0;
}
const touchGems = e => {
  const r = end.getBoundingClientRect(), now = performance.now();
  aim = {x: e.clientX - r.left, y: e.clientY - r.top};
  aimUntil = now + 2500;
  for (const g of shiny) {
    const near = Math.hypot(aim.x - g.x, aim.y - g.y) < g.r;
    if (near && (!g.near || e.type === 'pointerdown') && now - g.flashAt > FLASH * .6) { g.flashAt = now; nextFlash = now + 2600; }
    g.near = near;
  }
};
end.addEventListener('pointermove', touchGems);
end.addEventListener('pointerdown', touchGems);
addEventListener('resize', measure);
new IntersectionObserver(([e]) => {
  endSeen = e.isIntersecting;
  if (endSeen && !endFrame && !still.matches) { measure(); endFrame = requestAnimationFrame(shine); }
}).observe(end);

// The language menu closes like any other: a press elsewhere or the Escape key.
const lang = $('.lang');
addEventListener('pointerdown', e => { if (!lang.contains(e.target)) lang.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && lang.open) { lang.open = false; lang.firstElementChild.focus(); } });

const header = $('header');
const headerView = new IntersectionObserver(([e]) => header.classList.toggle('over', e.isIntersecting), {rootMargin: '-64px 0px 0px'});
headerView.observe(hero);
}
