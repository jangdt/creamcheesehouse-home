(() => {
  const get = (selector) => document.querySelector(selector);
  const links = [...document.querySelectorAll("nav a")];
  const panels = links.map((a) => get(a.hash));
  const screen = get(".stage");
  const dialog = get("dialog");
  const film = get("video");
  const time = get(".clock time");
  const markets = [...document.querySelectorAll(".markets button")];
  let current = 0;
  let market = "kr";
  const city = {
    kr: {
      zone: "Asia/Seoul",
      name: "서울",
      title: "국장",
      file: "seoul",
      exchange: "국내",
    },
    us: {
      zone: "America/New_York",
      name: "뉴욕",
      title: "미장",
      file: "ny",
      exchange: "미국",
    },
  };
  const clocks = Object.fromEntries(
    Object.entries(city).map(([code, c]) => [
      code,
      new Intl.DateTimeFormat("ko-KR", {
        timeZone: c.zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    ]),
  );
  function localTime() {
    if (current !== 0 || document.hidden) return;
    const now = new Date();
    time.dateTime = now.toISOString();
    time.textContent = clocks[market].format(now);
  }
  function changeMarket(code) {
    market = code;
    const c = city[code];
    panels[0].dataset.market = code;
    markets.forEach((btn) =>
      btn.setAttribute("aria-pressed", btn.dataset.market === code),
    );
    get("#today-title span").textContent = c.title;
    get("#today .copy p span").textContent = c.exchange;
    get(".launch span").textContent = c.title + " 바로가기";
    get(".launch").href = "https://" + code + ".creamcheesehouse.com/?src=home";
    get(".clock span").textContent = c.name;

    get("nav a:first-child img").src = "/media/td-" + c.file + ".webp";
    localTime();
  }
  markets.forEach(
    (btn) => (btn.onclick = () => changeMarket(btn.dataset.market)),
  );
  // The existing investment detail page reads this once when it opens.
  get("#today .primary").addEventListener("click", () => {
    try {
      sessionStorage.setItem("fromWindow", market);
    } catch {}
  });

  function show(index, updateURL = false) {
    current = (index + panels.length) % panels.length;
    const active = panels[current];
    if (dialog.open) closeFilm();
    panels.forEach((panel, i) => {
      panel.hidden = i !== current;
      if (current === i) links[i].setAttribute("aria-current", "true");
      else links[i].removeAttribute("aria-current");
    });
    document.body.dataset.page = active.id;
    get(".return").href = "/#" + active.id;
    document.title =
      links[current].innerText.replace(/\s+/g, " ").trim() +
      " — 크림치즈하우스";
    if (updateURL) {
      history.replaceState(null, "", links[current].hash);
      window.scrollTo(0, 0);
    }
    localTime();
  }
  function fromAddress() {
    const index = links.findIndex((a) => a.hash === location.hash);
    show(Math.max(0, index));
  }
  links.forEach((a, i) =>
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      show(i, true);
    }),
  );
  window.addEventListener("hashchange", fromAddress);

  // Leave vertical scrolling, pinch zoom and browser-edge navigation alone.
  let start;
  screen.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      start =
        e.touches.length === 1 &&
        t.clientX > 24 &&
        t.clientX < innerWidth - 24 &&
        !e.target.closest("a,button")
          ? t
          : null;
    },
    { passive: true },
  );
  screen.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.7)
        show(current - Math.sign(dx), true);
    },
    { passive: true },
  );
  screen.addEventListener("touchcancel", () => {
    start = null;
  });

  const scenes = [
    ["검은 갑옷", "od-1"],
    ["불기둥", "od-blaze"],
    ["검은 날개", "od-3"],
    ["보랏빛 궤적", "od-4"],
  ];
  let scene = 0;
  const reel = get(".reel");
  const error = get(".error");
  function play(index) {
    scene = (index + scenes.length) % scenes.length;
    const trailer = reel.hidden;
    const title = trailer ? "나는 군단이다! 홍보 영상" : scenes[scene][0];
    get("#film-title").textContent = title;
    get(".reel span").textContent = scene + 1 + " / " + scenes.length;
    film.setAttribute("aria-label", title);
    film.hidden = false;
    error.hidden = true;
    film.loop = !trailer;
    film.muted = !trailer;
    film.poster = "/media/" + (trailer ? "lg-key" : scenes[scene][1]) + ".webp";
    film.src =
      "/media/" + (trailer ? "lg-trailer" : "od-" + (scene + 1)) + ".mp4";
    film.play().catch(() => {}); // Native controls stay available if autoplay is blocked.
  }
  for (const button of document.querySelectorAll(".screen")) {
    button.onclick = () => {
      reel.hidden = button.dataset.film === "legion";
      get(".error a").href = "/" + button.dataset.film + "/";
      dialog.showModal();
      play(0);
    };
  }
  film.addEventListener("error", () => {
    if (!dialog.open || !film.hasAttribute("src")) return;
    film.hidden = true;
    error.hidden = false;
  });
  get(".prev").onclick = () => play(scene - 1);
  get(".next").onclick = () => play(scene + 1);
  function closeFilm() {
    film.pause();
    dialog.close();
  }
  get(".close").onclick = closeFilm;
  dialog.addEventListener("cancel", () => film.pause());
  dialog.onclick = (e) => {
    if (e.target === dialog) closeFilm();
  };
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    film.pause();
    film.removeAttribute("src");
    film.removeAttribute("poster");
    film.load();
  });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step || e.target === film) return;
    if (dialog.open) {
      if (!reel.hidden) play(scene + step);
      return;
    }
    e.preventDefault();
    if (e.target.closest(".markets")) {
      changeMarket(market === "kr" ? "us" : "kr");
      get('.markets [aria-pressed="true"]').focus();
    } else {
      show(current + step, true);
      links[current].focus({ preventScroll: true });
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) film.pause();
    else localTime();
  });
  fromAddress();
  changeMarket("kr");
  get(".clock").hidden = false;
  setInterval(localTime, 15000);
  document.body.classList.add("ready");
})();
