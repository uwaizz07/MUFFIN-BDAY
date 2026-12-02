(function () {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const config = window.BIRTHDAY_CONFIG || {};
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const body = document.body;

  let toastTimer = null;
  let confettiFrame = null;
  let confettiParticles = [];
  let confettiLastTime = 0;

  const fallbackNotes = [
    261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23,
    440.0, 523.25, 440.0, 349.23, 261.63, 329.63, 392.0, 523.25
  ];
  const fallbackNoteLength = 0.78;
  const fallbackDuration = fallbackNotes.length * fallbackNoteLength;

  let musicPlaying = false;
  let musicMuted = false;
  let usingFallback = false;
  let audioContext = null;
  let fallbackMaster = null;
  let fallbackNodes = [];
  let fallbackLoopTimer = null;
  let fallbackFrame = null;
  let fallbackLoopStart = 0;

  const escapeHTML = (value) =>
    String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const iconMarkup = (name, fallback = "♡") => {
    const safeName = String(name || "heart").replace(/[^a-z0-9-]/gi, "");
    return `<i data-lucide="${safeName}" data-fallback="${escapeHTML(fallback)}" aria-hidden="true"></i>`;
  };

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const rest = Math.floor(seconds % 60);
    return `${minutes}:${String(rest).padStart(2, "0")}`;
  };

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => element.classList.remove("is-visible"), 2800);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons({ attrs: { "stroke-width": 1.7 } });
    }
    $$("i[data-lucide]").forEach((icon) => {
      icon.textContent = icon.dataset.fallback || "♡";
    });
  }

  function init() {
    initContent();
    initAmbient();
    initWelcome();
    initNavigation();
    initReveal();
    initSectionSpy();
    initLightbox();
    initReasons();
    initSurprises();
    initCake();
    initLetter();
    initMusic();
    initFinale();
    initConfetti();
    initScroll();
    initTime();
    refreshIcons();
  }

  function initContent() {
    bindFields();
    renderHeroPhoto();
    renderMemories();
    renderTimeline();
    renderReasons();
    renderSurprises();
    renderLetter();
    renderSong();
    const wish = $("#cakeWish");
    if (wish) wish.textContent = config.cake?.wish || "";
    const name = config.girlfriendName || "achuu kuttyy";
    document.title = `Happy Birthday, ${name} ♡`;
  }

  function bindFields() {
    const values = {
      girlfriendName: config.girlfriendName || "achuu kuttyy",
      girlfriendNickname: config.girlfriendNickname || "My Love",
      boyfriendName: config.boyfriendName || "vennaaaa...",
      "hero.message": config.hero?.message || "",
      "hero.note": config.hero?.note || "",
      letterIntro: config.letter?.intro || "Something I've always wanted to tell you...",
      letterSignoff: config.letter?.signoff || "your dearest",
      "finale.intro": config.finale?.intro || "",
      "finale.button": config.finale?.button || "One Last Surprise ♡",
      finalSignature: config.finale?.signature || "Made with endless love, just for you ♡"
    };

    $$("[data-field]").forEach((element) => {
      const value = values[element.dataset.field];
      if (value != null && value !== "") element.textContent = value;
    });
  }

  function setPhoto(image, data, badge) {
    if (!image || !data) return;
    image.src = data.src || "assets/images/memory-1.svg";
    image.alt = data.alt || "A soft romantic illustration";
    if (badge) badge.hidden = !data.placeholder;
  }

  function renderHeroPhoto() {
    setPhoto($("#heroPhoto"), config.heroPhoto, $("#heroPhotoBadge"));
  }

  function renderMemories() {
    const grid = $("#memoryGrid");
    if (!grid) return;
    const memories = Array.isArray(config.memories) ? config.memories : [];
    grid.innerHTML = memories
      .map(
        (memory, index) => `
          <button class="memory-card" type="button" data-memory-index="${index}" aria-label="Open memory: ${escapeHTML(memory.caption || "Our memory")}">
            <span class="memory-photo">
              <img src="${escapeHTML(memory.src || "assets/images/memory-1.svg")}" alt="${escapeHTML(memory.alt || "Our memory")}" loading="lazy" style="object-position: ${escapeHTML(memory.position || "center")}; object-fit: ${escapeHTML(memory.fit || "cover")}" />
              <span class="photo-placeholder" ${memory.placeholder ? "" : "hidden"}>Add your photo</span>
            </span>
            <span class="memory-caption">${escapeHTML(memory.caption || "a little memory")}</span>
            <span class="memory-date">${escapeHTML(memory.date || "with you")}</span>
          </button>`
      )
      .join("");

    $$(".memory-card", grid).forEach((card) => {
      card.addEventListener("click", () => {
        openLightbox(memories[Number(card.dataset.memoryIndex)]);
      });
    });
  }

  function renderTimeline() {
    const timeline = $("#timeline");
    if (!timeline) return;
    const story = Array.isArray(config.story) ? config.story : [];
    timeline.innerHTML = story
      .map(
        (item) => `
          <article class="timeline-item">
            <span class="timeline-dot" aria-hidden="true">${iconMarkup(item.icon, "♥")}</span>
            <div class="timeline-card">
              <p class="timeline-date">${escapeHTML(item.label || "")}</p>
              <h3>${escapeHTML(item.title || "")}</h3>
              <p>${escapeHTML(item.text || "")}</p>
            </div>
          </article>`
      )
      .join("");
  }

  function renderReasons() {
    const grid = $("#reasonsGrid");
    if (!grid) return;
    const reasons = Array.isArray(config.reasons) ? config.reasons : [];
    grid.innerHTML = reasons
      .map(
        (reason, index) => `
          <button class="reason-card" type="button" aria-pressed="false" aria-label="Reason ${index + 1}: ${escapeHTML(reason.title || "")}. Tap to reveal.">
            <span class="reason-inner">
              <span class="reason-face reason-front">
                <span class="reason-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
                <span class="reason-icon" aria-hidden="true">${iconMarkup(reason.icon, "♡")}</span>
                <span class="reason-title">${escapeHTML(reason.title || "")}</span>
                <span class="reason-hint">Tap to reveal</span>
              </span>
              <span class="reason-face reason-back">
                <span class="reason-back-label">${iconMarkup("heart", "♥")} because of you</span>
                <span class="reason-copy">${escapeHTML(reason.text || "")}</span>
              </span>
            </span>
          </button>`
      )
      .join("");
  }

  function renderSurprises() {
    const grid = $("#surprisesGrid");
    if (!grid) return;
    const surprises = Array.isArray(config.surprises) ? config.surprises : [];
    grid.innerHTML = surprises
      .map(
        (surprise) => `
          <button class="surprise-card" type="button" aria-expanded="false" aria-label="${escapeHTML(surprise.tag || "A surprise")}: ${escapeHTML(surprise.title || "")}. Tap to open.">
            <span class="surprise-icon" aria-hidden="true">${iconMarkup(surprise.icon, "♡")}</span>
            <span class="gift-box" aria-hidden="true">
              <span class="gift-box-body"></span>
              <span class="gift-box-lid"></span>
              <span class="gift-box-bow">♡</span>
            </span>
            <span class="surprise-tag">${escapeHTML(surprise.tag || "")}</span>
            <span class="surprise-title">${escapeHTML(surprise.title || "")}</span>
            <span class="surprise-hint">Tap to open</span>
            <span class="surprise-message"><span class="surprise-message-text">${escapeHTML(surprise.message || "")}</span></span>
          </button>`
      )
      .join("");
  }

  function renderLetter() {
    const letterBody = $("#letterBody");
    if (!letterBody) return;
    const bodyText = String(config.letter?.body || "");
    letterBody.innerHTML = bodyText
      .split(/\n{2,}/)
      .filter(Boolean)
      .map((paragraph) => `<p>${escapeHTML(paragraph).replace(/\n/g, "<br>")}</p>`)
      .join("");
  }

  function renderSong() {
    const song = config.song || {};
    const title = $("#songTitleText");
    const artist = $("#songArtist");
    const note = $("#songNote");
    if (title) title.textContent = song.title || "Our Song";
    if (artist) artist.textContent = song.artist || "A little melody for you";
    if (note) note.textContent = song.note || "";
    setPhoto($("#songArtwork"), song.artwork, $("#songPhotoBadge"));

    const visualizer = $("#visualizer");
    if (visualizer) {
      visualizer.innerHTML = Array.from(
        { length: 22 },
        (_, index) => `<span style="--i:${index}" aria-hidden="true"></span>`
      ).join("");
    }
  }

  function initAmbient() {
    const layer = $("#ambientLayer");
    if (!layer || reducedMotion) return;
    const symbols = ["♡", "✦", "✧", "♥", "·"];
    const colors = [
      "rgba(232, 139, 167, 0.48)",
      "rgba(184, 92, 122, 0.34)",
      "rgba(248, 200, 220, 0.72)",
      "rgba(255, 255, 255, 0.82)"
    ];
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 26; index += 1) {
      const item = document.createElement("span");
      item.className = "ambient-item";
      item.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      item.style.setProperty("--x", `${randomBetween(2, 98).toFixed(1)}%`);
      item.style.setProperty("--size", `${randomBetween(12, 28).toFixed(1)}px`);
      item.style.setProperty("--duration", `${randomBetween(15, 28).toFixed(1)}s`);
      item.style.setProperty("--delay", `${randomBetween(-28, 0).toFixed(1)}s`);
      item.style.setProperty("--drift", `${randomBetween(-90, 90).toFixed(1)}px`);
      item.style.setProperty("--opacity", randomBetween(0.28, 0.68).toFixed(2));
      item.style.setProperty("--ambient-color", colors[Math.floor(Math.random() * colors.length)]);
      fragment.appendChild(item);
    }

    layer.appendChild(fragment);
  }

  function initWelcome() {
    const welcome = $("#welcome");
    const button = $("#openSurprise");
    if (!welcome) {
      body.classList.remove("is-locked");
      body.classList.add("is-ready");
      return;
    }

    button?.addEventListener("click", () => {
      welcome.classList.add("is-leaving");
      body.classList.remove("is-locked");
      body.classList.add("is-ready");
      const rect = button.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 44, "hearts");
      if (config.musicPlayOnOpen !== false) startMusic();
      window.setTimeout(() => {
        welcome.hidden = true;
      }, reducedMotion ? 60 : 850);
    });
  }

  function initNavigation() {
    const toggle = $("#navToggle");
    const nav = $("#siteNav");
    if (!toggle || !nav) return;

    const closeNav = () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation");
    };

    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });

    $$("a", nav).forEach((link) => link.addEventListener("click", closeNav));

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      closeNav();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeNav();
    });
  }

  function initReveal() {
    body.classList.add("is-reveal-ready");
    const items = $$("[data-reveal]");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    items.forEach((item) => observer.observe(item));
  }

  function initSectionSpy() {
    const links = $$(".nav-link");
    const pairs = links
      .map((link) => {
        const target = document.querySelector(link.getAttribute("href"));
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    if (!pairs.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          pairs.forEach(({ link, target }) => {
            link.classList.toggle("is-active", target === entry.target);
          });
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );

    pairs.forEach(({ target }) => observer.observe(target));
  }

  function initLightbox() {
    const dialog = $("#lightbox");
    const close = $("#lightboxClose");
    if (!dialog) return;

    close?.addEventListener("click", closeLightbox);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeLightbox();
    });
    dialog.addEventListener("close", () => body.classList.remove("is-locked"));
  }

  function openLightbox(memory) {
    const dialog = $("#lightbox");
    const image = $("#lightboxImage");
    const caption = $("#lightboxCaption");
    if (!dialog || !memory) return;
    if (image) {
      image.src = memory.src || "assets/images/memory-1.svg";
      image.alt = memory.alt || "Our memory";
    }
    if (caption) {
      caption.textContent = memory.caption || "";
    }
    body.classList.add("is-locked");
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeLightbox() {
    const dialog = $("#lightbox");
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      body.classList.remove("is-locked");
    }
  }

  function initReasons() {
    const cards = $$(".reason-card");
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const shouldFlip = !card.classList.contains("is-flipped");
        cards.forEach((other) => {
          other.classList.remove("is-flipped");
          other.setAttribute("aria-pressed", "false");
        });
        if (shouldFlip) {
          card.classList.add("is-flipped");
          card.setAttribute("aria-pressed", "true");
          const rect = card.getBoundingClientRect();
          spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18, "petals");
        }
      });
    });
  }

  function initSurprises() {
    const cards = $$(".surprise-card");
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const open = card.classList.toggle("is-open");
        card.setAttribute("aria-expanded", String(open));
        if (open) {
          const rect = card.getBoundingClientRect();
          spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24, "hearts");
        }
      });
    });
  }

  function initCake() {
    const button = $("#blowCandles");
    const cake = $("#birthdayCake");
    const wish = $("#cakeWish");
    if (!button || !cake || !wish) return;

    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const blown = cake.classList.toggle("is-blown");
      button.setAttribute("aria-pressed", String(blown));
      wish.hidden = !blown;

      if (blown) {
        button.innerHTML = `Relight the Candles <span aria-hidden="true">✦</span>`;
        const rect = cake.getBoundingClientRect();
        spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 3, 54, "confetti");
      } else {
        button.innerHTML = `Blow Out the Candles <span aria-hidden="true">✦</span>`;
      }
    });
  }

  function initLetter() {
    const stage = $("#letterStage");
    const button = $("#openLetter");
    const heroButton = $("#heroLetterButton");
    if (!stage || !button) return;

    const open = () => {
      if (stage.classList.contains("is-open")) return;
      stage.classList.add("is-open");
      window.setTimeout(() => {
        $("#letterPaper")?.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "center"
        });
      }, 220);
    };

    button.addEventListener("click", open);
    heroButton?.addEventListener("click", () => {
      $("#letter")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start"
      });
      window.setTimeout(open, reducedMotion ? 30 : 500);
    });
  }

  function initScroll() {
    const progress = $("#scrollProgress");
    const backToTop = $("#backToTop");

    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      if (progress) progress.style.transform = `scaleX(${ratio})`;
      backToTop?.classList.toggle("is-visible", window.scrollY > window.innerHeight * 0.55);
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    backToTop?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    });
    update();
  }

  function updateTime() {
    const start = new Date(config.relationshipStart).getTime();
    const days = $("#timeDays");
    const hours = $("#timeHours");
    const minutes = $("#timeMinutes");
    const seconds = $("#timeSeconds");
    if (!days || !hours || !minutes || !seconds) return;

    if (!Number.isFinite(start)) {
      days.textContent = "—";
      hours.textContent = "—";
      minutes.textContent = "—";
      seconds.textContent = "—";
      return;
    }

    const elapsed = Math.max(0, Date.now() - start);
    const totalSeconds = Math.floor(elapsed / 1000);
    days.textContent = String(Math.floor(totalSeconds / 86400)).padStart(3, "0");
    hours.textContent = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
    minutes.textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    seconds.textContent = String(totalSeconds % 60).padStart(2, "0");
  }

  function initTime() {
    updateTime();
    window.setInterval(updateTime, 1000);
  }

  function initMusic() {
    const audio = $("#audioPlayer");
    const songSrc = String(config.song?.src || "").trim();
    usingFallback = !songSrc;

    if (audio && songSrc) {
      audio.src = songSrc;
      audio.loop = true;
      audio.muted = musicMuted;
      audio.addEventListener("loadedmetadata", () => setProgress(0, audio.duration));
      audio.addEventListener("timeupdate", () => setProgress(audio.currentTime, audio.duration));
      audio.addEventListener("play", () => {
        musicPlaying = true;
        syncMusicState();
      });
      audio.addEventListener("pause", () => {
        if (usingFallback) return;
        musicPlaying = false;
        syncMusicState();
      });
      audio.addEventListener("error", () => {
        usingFallback = true;
        setSongFallbackNote();
        if (musicPlaying) startFallback();
      });
    }

    const globalToggle = $("#globalMusicToggle");
    const songPlay = $("#songPlay");
    const songMute = $("#songMute");

    globalToggle?.addEventListener("click", toggleMusic);
    songPlay?.addEventListener("click", toggleMusic);
    songMute?.addEventListener("click", toggleMute);

    setProgress(0, 0);
    syncMusicState();
  }

  function setSongFallbackNote() {
    const note = $("#songNote");
    if (note) note.textContent = "A gentle melody, just for you.";
  }

  async function startMusic() {
    if (musicPlaying) return;
    if (usingFallback) {
      musicPlaying = true;
      startFallback();
      syncMusicState();
      return;
    }

    const audio = $("#audioPlayer");
    try {
      if (!audio || !audio.src) throw new Error("No audio source");
      await audio.play();
      musicPlaying = true;
      syncMusicState();
    } catch (error) {
      usingFallback = true;
      setSongFallbackNote();
      musicPlaying = true;
      startFallback();
      syncMusicState();
    }
  }

  function stopMusic() {
    const audio = $("#audioPlayer");
    if (usingFallback) {
      stopFallback();
    } else if (audio) {
      audio.pause();
    }
    musicPlaying = false;
    syncMusicState();
  }

  function toggleMusic() {
    if (musicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  }

  function toggleMute() {
    musicMuted = !musicMuted;
    const audio = $("#audioPlayer");
    if (audio) audio.muted = musicMuted;
    if (fallbackMaster && audioContext) {
      fallbackMaster.gain.setTargetAtTime(
        musicMuted ? 0 : 0.14,
        audioContext.currentTime,
        0.08
      );
    }
    syncMusicState();
    toast(musicMuted ? "Music muted" : "Music back on");
  }

  function syncMusicState() {
    body.classList.toggle("music-playing", musicPlaying);
    body.classList.toggle("music-muted", musicMuted);
    const globalToggle = $("#globalMusicToggle");
    const songPlay = $("#songPlay");
    const songMute = $("#songMute");

    if (globalToggle) {
      globalToggle.setAttribute("aria-pressed", String(musicPlaying));
      globalToggle.setAttribute("aria-label", musicPlaying ? "Pause music" : "Play music");
    }
    if (songPlay) {
      songPlay.setAttribute("aria-label", musicPlaying ? "Pause our song" : "Play our song");
      songPlay.setAttribute("aria-pressed", String(musicPlaying));
    }
    if (songMute) {
      songMute.setAttribute("aria-pressed", String(musicMuted));
      songMute.setAttribute("aria-label", musicMuted ? "Unmute music" : "Mute music");
    }
  }

  function startFallback() {
    const audio = $("#audioPlayer");
    if (audio) audio.pause();
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        toast("This browser cannot play the little melody.");
        return;
      }
      audioContext = new AudioContextClass();
      fallbackMaster = audioContext.createGain();
      fallbackMaster.gain.value = musicMuted ? 0 : 0.14;
      fallbackMaster.connect(audioContext.destination);
    }

    if (audioContext.state === "suspended") audioContext.resume();
    fallbackLoopStart = performance.now();
    scheduleFallbackPhrase();
    updateFallbackProgress();
  }

  function scheduleFallbackPhrase() {
    if (!audioContext || !fallbackMaster) return;
    window.clearTimeout(fallbackLoopTimer);
    stopFallbackNodes();

    const startAt = audioContext.currentTime + 0.06;
    fallbackNotes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const start = startAt + index * fallbackNoteLength;
      const end = start + fallbackNoteLength * 0.92;

      oscillator.type = index % 4 === 0 ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain);
      gain.connect(fallbackMaster);
      oscillator.start(start);
      oscillator.stop(end + 0.05);
      fallbackNodes.push(oscillator);
    });

    fallbackLoopTimer = window.setTimeout(() => {
      if (!musicPlaying || !usingFallback) return;
      fallbackLoopStart = performance.now();
      scheduleFallbackPhrase();
    }, fallbackDuration * 1000 - 90);
  }

  function stopFallbackNodes() {
    fallbackNodes.forEach((node) => {
      try {
        node.stop();
      } catch (error) {
        return;
      }
    });
    fallbackNodes = [];
  }

  function stopFallback() {
    window.clearTimeout(fallbackLoopTimer);
    window.cancelAnimationFrame(fallbackFrame);
    stopFallbackNodes();
    if (audioContext && audioContext.state === "running") {
      audioContext.suspend();
    }
  }

  function updateFallbackProgress() {
    if (!musicPlaying || !usingFallback) return;
    const elapsed = ((performance.now() - fallbackLoopStart) / 1000) % fallbackDuration;
    setProgress(elapsed, fallbackDuration);
    fallbackFrame = window.requestAnimationFrame(updateFallbackProgress);
  }

  function setProgress(current, duration) {
    const progress = $("#songProgress");
    const currentLabel = $("#songCurrent");
    const durationLabel = $("#songDuration");
    if (progress) {
      const ratio = duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;
      progress.style.width = `${(ratio * 100).toFixed(2)}%`;
    }
    if (currentLabel) currentLabel.textContent = formatTime(current);
    if (durationLabel) durationLabel.textContent = formatTime(duration);
  }

  function initFinale() {
    const button = $("#revealFinale");
    const message = $("#finalMessage");
    const text = $("#finalMessageText");
    if (!button || !message || !text) return;

    button.addEventListener("click", () => {
      const rect = button.getBoundingClientRect();
      text.textContent = config.finale?.message || "";
      message.classList.add("is-visible");
      button.hidden = true;
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 58, "hearts");
      window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.2, window.innerHeight * 0.55, 34, "confetti");
      }, 250);
      window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.8, window.innerHeight * 0.55, 34, "petals");
      }, 480);
      window.setTimeout(() => {
        message.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "center"
        });
      }, reducedMotion ? 40 : 780);
    });
  }

  function initConfetti() {
    if (!$("#confettiCanvas")) return;
    resizeConfettiCanvas();
    window.addEventListener("resize", resizeConfettiCanvas);
  }

  function resizeConfettiCanvas() {
    const canvas = $("#confettiCanvas");
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);
    const context = canvas.getContext("2d");
    if (context) context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function spawnBurst(x, y, count, theme) {
    if (reducedMotion) return;
    const canvas = $("#confettiCanvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const palettes = {
      hearts: ["#e88ba7", "#f8c8dc", "#b85c7a", "#d77d99", "#fce4ec"],
      petals: ["#f8c8dc", "#fce4ec", "#e88ba7", "#fffaf5", "#f5ede3"],
      confetti: ["#e88ba7", "#b85c7a", "#f8c8dc", "#fffaf5", "#d77d99", "#f5ede3"]
    };
    const colors = palettes[theme] || palettes.confetti;

    for (let index = 0; index < count; index += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(2.2, 7.8);
      const shape = theme === "hearts" || (theme === "petals" && index % 3 === 0) || (theme === "confetti" && index % 5 === 0)
        ? "heart"
        : "rectangle";

      confettiParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomBetween(1.2, 3.5),
        gravity: randomBetween(0.07, 0.14),
        size: randomBetween(5, 13),
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: randomBetween(0, Math.PI * 2),
        spin: randomBetween(-0.16, 0.16),
        life: 1,
        decay: randomBetween(0.007, 0.016),
        shape
      });
    }

    if (!confettiFrame) {
      confettiLastTime = performance.now();
      confettiFrame = window.requestAnimationFrame(animateConfetti);
    }
  }

  function animateConfetti(now) {
    const canvas = $("#confettiCanvas");
    const context = canvas ? canvas.getContext("2d") : null;
    if (!canvas || !context) {
      confettiFrame = null;
      return;
    }

    const delta = Math.min(2.2, (now - confettiLastTime) / 16.67);
    confettiLastTime = now;
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);

    confettiParticles = confettiParticles.filter((particle) => {
      particle.vy += particle.gravity * delta;
      particle.vx *= 0.994;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.rotation += particle.spin * delta;
      particle.life -= particle.decay * delta;
      return particle.life > 0 && particle.y < window.innerHeight + 60;
    });

    confettiParticles.forEach((particle) => {
      context.save();
      context.globalAlpha = Math.min(1, Math.max(0, particle.life));
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = particle.color;
      if (particle.shape === "heart") {
        drawHeart(context, particle.size);
      } else {
        context.fillRect(-particle.size * 0.5, -particle.size * 0.34, particle.size, particle.size * 0.68);
      }
      context.restore();
    });

    if (confettiParticles.length) {
      confettiFrame = window.requestAnimationFrame(animateConfetti);
    } else {
      confettiFrame = null;
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function drawHeart(context, size) {
    context.beginPath();
    context.moveTo(0, size * 0.35);
    context.bezierCurveTo(-size * 0.95, -size * 0.25, -size * 0.45, -size * 0.92, 0, -size * 0.3);
    context.bezierCurveTo(size * 0.45, -size * 0.92, size * 0.95, -size * 0.25, 0, size * 0.35);
    context.closePath();
    context.fill();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
