const buttons = [...document.querySelectorAll('.markets button')];
const body = document.body;
const initial = (() => {
  if (fixed) return time % 14 >= 7;
  try {
    const market = sessionStorage.getItem('fromWindow');
    sessionStorage.removeItem('fromWindow');
    if (market) body.classList.add('arriving');
    return market === 'us';
  } catch { return false; }
})();

function setMarket(us) {
  body.classList.toggle('us', us);
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === +us));
  for (const selector of ['.word span', '.view img']) {
    document.querySelectorAll(selector).forEach((el, i) => el.setAttribute('aria-hidden', i !== +us));
  }
  document.querySelectorAll('[data-us]').forEach(el => {
    el.textContent = us ? el.dataset.us : el.dataset.kr;
  });
}

// The domestic example is already present in the static markup.
document.querySelectorAll('[data-us]').forEach(el => el.dataset.kr = el.textContent);
// Keep the written page legible while the next sheet settles over it.
const page = document.querySelector('.notebook');
const sheet = page.cloneNode(true);
sheet.setAttribute('aria-hidden', 'true');
sheet.classList.add('sheet');
page.after(sheet);
setMarket(initial);
buttons.forEach((button, i) => {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'false') {
      setMarket(i === 1);
      magnify(focusedTile);
    }
  });
});
requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('ready')));

const signal = document.querySelector('#signal');
const strategy = document.querySelector('#strategy');
const map = document.querySelector('.map');
const lens = map.querySelector('.lens');
const tiles = [...map.querySelectorAll('.mosaic b')];
const labels = ['양호','주의','위험'];
function illuminate(step) {
  signal.dataset.step = step;
  signal.querySelectorAll('.light b:last-child').forEach(el => el.textContent = labels[step]);
}
let focusedTile = 0;
function magnify(index) {
  focusedTile = index;
  const target = tiles[index];
  tiles.forEach(tile => tile.classList.toggle('zoom', tile === target));
  const icon = target.firstElementChild;
  const x = target.offsetLeft + icon.offsetLeft + icon.offsetWidth / 2;
  const y = target.offsetTop + icon.offsetTop + icon.offsetHeight / 2 - map.offsetHeight * .018;
  lens.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  lens.replaceChildren(icon.cloneNode());
  const mini = lens.firstElementChild;
  mini.style.backgroundPosition = getComputedStyle(icon).backgroundPosition;
  mini.style.width = icon.offsetWidth * 1.35 + 'px';
  mini.style.setProperty('--crop', lens.offsetWidth * .237 + 'px');
  if (map.parentElement.classList.contains('playing') && !low.matches) {
    mini.animate([{opacity:0}, {opacity:0, offset:.6}, {opacity:1}], {duration:800});
  }
}
new ResizeObserver(() => magnify(focusedTile)).observe(map);
document.querySelectorAll('.flask').forEach(glass => {
  for (let i = 0; i < 8; i++) {
    const bubble = document.createElement('span');
    bubble.className = 'bubble';
    bubble.style.setProperty('--x', (32 + i * 17 % 32) + '%');
    bubble.style.setProperty('--d', (4 + i % 4) + '%');
    bubble.style.setProperty('--delay', -i * .41 + 's');
    glass.append(bubble);
  }
});

const order = [0,1,2,4,5,3];
const compass = [1,2,1,0];
const seconds = fixed ? Math.max(0, time % 7) : 0;
const motion = document.querySelector('.motion button');
let paused = false;
motion.addEventListener('click', () => {
  paused = !paused;
  motion.classList.toggle('paused', paused);
  motion.setAttribute('aria-label', paused ? '움직임 재생하기' : '움직임 멈추기');
  visible.forEach(play);
});
illuminate(Math.floor(seconds / 3));
strategy.dataset.step = compass[Math.floor(seconds / 3)];
magnify(order[Math.floor(seconds / 2)]);
const timers = new Map();
const visible = new Set();
let direction = 0;
function play(section) {
  clearInterval(timers.get(section));
  const run = !paused && visible.has(section) && !low.matches && !fixed && !document.hidden;
  section.classList.toggle('playing', run);
  if (!run) return;
  if (section === signal) {
    timers.set(section, setInterval(() => illuminate((Number(signal.dataset.step) + 1) % 3), 3600));
  } else if (section === strategy) {
    timers.set(section, setInterval(() => strategy.dataset.step = compass[++direction % compass.length], 3200));
  } else if (section.id === 'watch') {
    timers.set(section, setInterval(() => magnify(order[(order.indexOf(focusedTile) + 1) % tiles.length]), 2900));
  }
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio >= .25) visible.add(entry.target);
    else visible.delete(entry.target);
    play(entry.target);
  }
}, {threshold:.25});
document.querySelectorAll('.features section').forEach(section => observer.observe(section));
document.addEventListener('visibilitychange', () => visible.forEach(play));
low.addEventListener('change', () => visible.forEach(play));
