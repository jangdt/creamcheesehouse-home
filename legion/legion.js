// The shared header also supplies the motion preference and still-frame clock.
(() => {
  const one = s => document.querySelector(s);
  const opening = one('.opening');
  const dialog = one('dialog');
  const film = dialog.querySelector('video');
  const sections = [...document.querySelectorAll('section')];
  const clips = [...document.querySelectorAll('video[data-src]')];
  const visible = new Set();
  const root = document.documentElement;
  root.classList.toggle('still', fixed);

  function addPieces(parent, count, build) {
    for (let i=0; i<count; i++) {
      const piece = document.createElement('span');
      build(piece.style, i);
      parent.append(piece);
    }
  }

  addPieces(one('.motes'), 21, (style,i) => {
    style.left = (3+(i*37%94))+'%';
    style.top = (11+(i*51%80))+'%';
    style.animationDelay = -(i*1.68%5)+'s';
  });

  // Scrub twelve frames of the original wall break without seeking a video on every scroll.
  const wall = one('.rocks');
  const paint = wall.getContext('2d');
  const frames = new Image();
  const farm = one('.farm');
  const farmClip = farm.querySelector('video');
  let progress = -1;
  const clamp = n => Math.min(1, Math.max(0, n));
  function drawBreak(p) {
    // Repaint the intact wall only when its source frame changes.
    if (p === progress || (p < .53 && progress < .53 &&
        Math.floor(p * 15) === Math.floor(progress * 15))) return;
    progress = p;
    paint.clearRect(0, 0, 800, 600);
    if (p === 1) return;
    const frame = Math.min(11, Math.floor(p * 15));
    const burst = clamp((p - .53) / .47);
    paint.drawImage(frames, frame % 4 * 800, Math.floor(frame / 4) * 600,
                    800, 600, 0, 0, 800, 600);
    if (!burst) return;

    // Open a jagged hole behind the ring of rubble. Reversing scroll retraces each chip.
    const radius = 650 * clamp((burst - .19) / .71);
    paint.save();
    paint.translate(400, 282);
    paint.globalCompositeOperation = 'destination-out';
    paint.beginPath();
    for (let i = 0; i < 44; i++) {
      const angle = Math.PI * i / 22;
      const length = radius * (.88 + .12 * Math.cos(i * 13.7));
      paint.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    }
    paint.fill();
    paint.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 56; i++) {
      const a = i * 2.4;
      const dust = i < 22;
      const d = dust ? radius : (300 + i % 9 * 49) * burst;
      paint.save();
      paint.translate(Math.cos(a) * d, Math.sin(a) * d + (dust ? -20 : 170) * burst * burst);
      paint.globalAlpha = Math.min(1, burst * 8, (1 - burst) * 2);
      if (dust) {
        const size = 52 + i % 5 * 12;
        const mist = paint.createRadialGradient(0,0,0,0,0,size);
        mist.addColorStop(0, '#fff4ccdc');
        mist.addColorStop(1, '#ffc99000');
        paint.fillStyle = mist;
        paint.fillRect(-size,-size,2*size,2*size);
      } else {
        const size = 3 + i % 6 * 3;
        paint.rotate(a + 5 * burst);
        paint.scale(size, size);
        paint.fillStyle = i%3 ? '#623f60' : '#ffcf53';
        paint.beginPath();
        paint.moveTo(-1, .2);
        paint.lineTo(-.4, -1);
        paint.lineTo(.85, -.6);
        paint.lineTo(1, .45);
        paint.lineTo(-.2, .9);
        paint.fill();
        paint.fillStyle = i%3 ? '#ba8492' : '#fff3a7';
        paint.beginPath();
        paint.moveTo(-1, .2);
        paint.lineTo(-.4, -1);
        paint.lineTo(.85, -.6);
        paint.fill();
      }
      paint.restore();
    }
    paint.restore();
  }

  frames.onload = () => syncClips(true);
  function syncWall(box) {
    if (low.matches || !paint) return false;
    if (!frames.src && box.top < innerHeight * 1.6) frames.src = '../media/lg-wall.webp';
    if (!frames.complete || !frames.naturalWidth || box.bottom <= 0 || box.top >= innerHeight) return false;
    const travel = Math.max(innerHeight * .32, innerHeight * .94 - (box.top - farm.getBoundingClientRect().top));
    drawBreak(clamp((innerHeight - box.top) / travel));
    return progress <= .53;
  }

  function playback() {
    const running = !document.hidden && !dialog.open;
    opening.classList.toggle('live', running && visible.has(opening));
    clips.forEach(clip => {
      if (!visible.has(clip) || !running || low.matches || (fixed && !time)) {
        clip.pause();
        return;
      }
      if (!clip.src) {
        clip.muted = true;
        clip.src = clip.dataset.src;
        if (fixed) clip.preload = 'auto';
        if (fixed) clip.addEventListener('loadedmetadata', () => {
          clip.currentTime = time % clip.duration;
        }, {once:true});
        clip.load();
      }
      if (!fixed) clip.play().catch(() => {}); // A blocked autoplay keeps its poster.
    });
  }

  function prepare(section) {
    if (section.classList.contains('near')) return;
    section.classList.add('near');
    section.querySelectorAll('[data-image]').forEach(image => image.src = image.dataset.image);
  }
  const enter = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) {
        prepare(e.target);
        enter.unobserve(e.target);
      }
    }
  }, {rootMargin:'50% 0px'});
  const appear = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.closest('section').classList.add('arrived');
      appear.unobserve(e.target);
    }
  }, {rootMargin:'0px 0px -18%'});
  sections.forEach(section => {
    enter.observe(section);
    const artwork = section.querySelector('.cards, .summon, .field');
    if (artwork) appear.observe(artwork);
  });
  // Deep links and restores may scroll before the next observer delivery.
  function syncViewport() {
    const height = innerHeight;
    for (const section of sections) {
      const box = section.getBoundingClientRect();
      if (box.bottom > -height * .9 && box.top < height * 1.9) prepare(section);
    }
    syncClips(true);
  }
  const players = [opening, ...clips];
  function syncClips(force=false) {
    let changed = force;
    for (const node of players) {
      const box = node.getBoundingClientRect();
      const covered = node === farmClip && syncWall(box);
      const showing = !covered && box.top < innerHeight && box.bottom > 0;
      if (showing === visible.has(node)) continue;
      changed = true;
      if (showing) visible.add(node);
      else visible.delete(node);
    }
    if (changed) playback();
  }
  syncViewport();
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (fixed) syncViewport();
      else syncClips();
    });
  }, {passive:true});
  window.addEventListener('resize', syncViewport);
  low.addEventListener('change', syncViewport);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) film.pause();
    playback();
  });
  window.addEventListener('pagehide', () => {
    film.pause();
    clips.forEach(v => v.pause());
    if (dialog.open) dialog.close();
  });
  window.addEventListener('pageshow', syncViewport);

  document.querySelectorAll('.play').forEach(button => {
    button.addEventListener('click', () => {
      dialog.showModal();
      playback();
      film.muted = false;
      film.currentTime = 0;
      film.play().catch(() => {});
    });
  });
  one('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    film.pause();
    playback();
  });

  if (fixed) return;
  let request, x=0, y=0;
  function move() {
    request = null;
    if (low.matches || dialog.open) return;
    const height = opening.offsetHeight;
    if (scrollY > height) return;
    opening.style.setProperty('--x', x);
    opening.style.setProperty('--y', y);
    opening.style.setProperty('--s', Math.max(0,scrollY)/height);
  }
  function schedule() {
    if (!request && !low.matches) request = requestAnimationFrame(move);
  }
  opening.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    x = 2*e.clientX/innerWidth-1;
    y = 2*e.clientY/innerHeight-1;
    schedule();
  });
  opening.addEventListener('pointerleave', () => {x=y=0; schedule();});
  window.addEventListener('scroll', schedule, {passive:true});
})();
