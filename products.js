(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const t = new URLSearchParams(location.search).get('t');
  const review = t !== null && t.trim() !== '' && Number.isFinite(+t);
  const menuButton = document.querySelector('.menu-btn');
  const menu = document.querySelector('#menu');
  const jump = document.querySelector('.jumpbar');
  const chapters = [...document.querySelectorAll('.chap')];
  const shortcuts = document.querySelectorAll('a[data-ch]');
  const viewer = document.querySelector('#viewer');
  const film = viewer.querySelector('video');
  const still = viewer.querySelector('img');

  // 느린 연결에서도 첫 화면에 큰 게임 원화와 아래쪽 표를 함께 요청하지 않는다.
  const pending = new Set(document.querySelectorAll('main img[data-src]'));
  function loadPicture(img) {
    pending.delete(img);
    const source = img.parentElement.querySelector('source[data-srcset]');
    if (source) source.srcset = source.dataset.srcset;
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
  }

  // 첫 화면이 다 뜬 뒤 한가할 때 나머지 그림을 둘씩 미리 받는다 — 메뉴로 건너뛰어도 빈 칸이 보이지 않게.
  function warm() {
    const img = pending.values().next().value;
    if (!img) return;
    const next = () => setTimeout(warm, 60);
    img.addEventListener('load', next, {once: true});
    img.addEventListener('error', next, {once: true});
    loadPicture(img);
  }
  if (!(navigator.connection && navigator.connection.saveData)) {
    addEventListener('load', () => setTimeout(() => { warm(); warm(); }, 900), {once: true});
  }

  function closeMenu() {
    menu.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  }
  menuButton.addEventListener('click', () => {
    const opened = menu.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(opened));
    if (opened) menu.querySelector('a').focus();
  });
  document.addEventListener('click', event => {
    if (!menuButton.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      closeMenu();
      menuButton.focus();
    }
  });

  // 첫 장면은 항상 이미지로 보인다. 영상 주소는 재생할 때만 연결한다.
  function prepareClip(box) {
    const video = box.querySelector('video');
    const button = box.querySelector('button');
    const title = box.querySelector('img').alt.replace(' 게임 화면', '');
    let visible = false;
    let paused = review || reduce.matches;
    let loading = false;
    video.muted = true;
    button.hidden = false;
    function controls() {
      button.classList.toggle('playing', !video.paused);
      button.setAttribute('aria-label', title + (video.paused ? ' 재생' : ' 일시 정지'));
    }
    // 바이트 범위를 지원하지 않는 정적 서버에서도 지정 초로 이동하고 반복할 수 있다.
    async function attach() {
      loading = true;
      let url = video.dataset.src;
      if (location.protocol !== 'file:') {
        try {
          const response = await fetch(url);
          if (response.ok) url = URL.createObjectURL(await response.blob());
        } catch { /* 원본 주소를 직접 사용한다. */ }
      }
      if (review && +t > 0) {
        video.addEventListener('loadedmetadata', () => {
          video.currentTime = +t % video.duration;
        }, {once: true});
      }
      video.src = url;
      loading = false;
      if (review) video.load();
      sync();
    }
    function sync() {
      if (!visible || document.hidden || viewer.open || paused) {
        if (!video.paused) video.pause();
        return;
      }
      if (loading) return;
      if (!video.src) return attach();
      if (video.paused) video.play().catch(error => {
        // 빠르게 지나쳐 끊긴 재생(AbortError)은 다시 틀고, 브라우저가 막은 재생만 멈춤으로 둔다.
        if (error && error.name === 'NotAllowedError') paused = true;
        else if (visible && !paused) setTimeout(sync, 150);
        controls();
      });
    }
    video.addEventListener('loadeddata', () => video.classList.add('ready'));
    video.addEventListener('play', controls);
    video.addEventListener('pause', controls);
    video.addEventListener('error', () => {
      paused = true;
      button.hidden = true;
      video.classList.remove('ready');
    });
    button.addEventListener('click', () => {
      paused = !video.paused;
      sync();
    });
    reduce.addEventListener('change', () => {
      paused = review || reduce.matches;
      sync();
    });
    return {
      box,
      update(inView) {
        visible = inView;
        if (review && visible && !video.src && !loading && +t > 0) attach();
        sync();
      }
    };
  }
  const clips = [...document.querySelectorAll('.clip')].map(prepareClip);

  // 고정 메뉴가 가리는 면적을 빼고, 위치는 한 프레임에 한 번만 읽는다.
  let frame = 0;
  let active;
  let edge;
  const first = chapters[0];
  function viewport() {
    frame = 0;
    const top = jump.getBoundingClientRect().bottom;
    const line = Math.max(top + 1, innerHeight * .3);
    const chapter = chapters.find(el => {
      const r = el.getBoundingClientRect();
      return r.top <= line && r.bottom > line;
    });
    const id = chapter ? chapter.id : null;
    // 한 번에 하나만 튼다 — 화면 가운데에 가장 가까운 영상. 04의 네 장은 한 묶음이라 함께 튼다.
    const middle = (top + innerHeight) / 2;
    let best = -1;
    let gap = Infinity;
    const shown = [];
    clips.forEach(({box}, i) => {
      const r = box.getBoundingClientRect();
      shown[i] = r.bottom > top + r.height * .4 && r.top < innerHeight - r.height * .4;
      const away = Math.abs((r.top + r.bottom) / 2 - middle);
      if (shown[i] && away < gap) { best = i; gap = away; }
    });
    const group = best < 0 ? null : clips[best].box.closest('.gallery');
    const inView = clips.map(({box}, i) => i === best || (group !== null && shown[i] && group.contains(box)));
    const near = [...pending].filter(img => {
      const r = img.getBoundingClientRect();
      return r.bottom >= top - 900 && r.top < innerHeight + 900;
    });
    // 첫 장면을 넘긴 뒤에는 메뉴와 국장 제목 사이에 색 띠가 남지 않는다.
    const join = Math.min(1, Math.max(0, (first.getBoundingClientRect().top - top) / 80));
    if (join !== edge) {
      edge = join;
      first.style.setProperty('--edge', join);
    }
    near.forEach(loadPicture);
    if (id !== active) {
      active = id;
      shortcuts.forEach(a => a.setAttribute('aria-current', String(a.dataset.ch === id)));
    }
    clips.forEach((clip, i) => clip.update(inView[i] && !viewer.open && !document.hidden));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(viewport);
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  addEventListener('pageshow', viewport);
  addEventListener('hashchange', viewport);
  document.addEventListener('visibilitychange', viewport);
  viewport();

  if (!review && 'IntersectionObserver' in window) {
    const settle = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        settle.unobserve(entry.target);
        if (!reduce.matches) entry.target.classList.add('settle');
      }
    });
    document.querySelectorAll('.shot').forEach(shot => settle.observe(shot));
  }

  // 기본 링크로도 원본을 열 수 있다. 대화상자는 닫을 때 영상 자원을 반환한다.
  if (!viewer.showModal) return;
  document.querySelectorAll('.trailer, .gallery a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const isTrailer = link.classList.contains('trailer');
      const isFilm = isTrailer || link.closest('.clip') !== null;
      still.hidden = isFilm;
      film.hidden = !isFilm;
      viewer.setAttribute('aria-label', isTrailer ? '나는 군단이다! 홍보 영상' : '게임 화면');
      film.setAttribute('aria-label', viewer.getAttribute('aria-label'));
      if (!isFilm) still.src = link.href;
      viewer.showModal();
      viewport();
      if (isFilm) {
        film.muted = !isTrailer;
        film.loop = !isTrailer;
        film.poster = isTrailer ? 'lg-trailer.webp?v=1230e' : link.querySelector('img').currentSrc || link.querySelector('img').dataset.src;
        film.src = link.href;
        film.play().catch(() => {
          if (!viewer.open || film.hidden) return;
          film.muted = true;
          film.play().catch(() => {});
        });
      }
    });
  });
  function dismiss() {
    if (viewer.open) viewer.close();
    if (film.src) {
      film.pause();
      film.removeAttribute('src');
      film.removeAttribute('poster');
      film.load();
    }
    still.removeAttribute('src');
    viewport();
  }
  viewer.querySelector('.close').addEventListener('click', dismiss);
  viewer.addEventListener('click', event => {
    if (event.target === viewer) dismiss();
  });
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
})();
