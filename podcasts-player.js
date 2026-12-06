(() => {
  "use strict";

  const IS_MOBILE = window.matchMedia(
    "(max-width: 780px), (max-width: 960px) and (pointer: coarse)"
  ).matches;

  function mediaSrc(path) {
    if (!IS_MOBILE || !path) {
      return path;
    }
    return path.replace(/^assets\//, "assets_mobile/").replace(/\.(jpe?g|png|webp)$/i, ".webp");
  }

  const EPISODES = [
    {
      title: "Badminton Is Broken?",
      sub: "ft. Anagha Karandikar · 3 INDIES",
      img: "assets/podcasts/pod-01.jpg",
      url: "https://youtu.be/Y4HC0C2sKbU?si=XdtCUP9F3d8wYvoC",
    },
    {
      title: "Chasing Table Tennis Glory",
      sub: "Chaitanya Udare · Walk the Talk",
      img: "assets/podcasts/pod-02.jpg",
      url: "https://youtu.be/OWPnsIEsxvc?si=9eY7cFc_d--pW-AO",
    },
    {
      title: "Star of Indian Women's Cricket",
      sub: "Saima Thakor · 3 INDIES",
      img: "assets/podcasts/pod-03.jpg",
      url: "https://youtu.be/y-wOeDfk9oo?si=YNImSQ06cboPTC8L",
    },
    {
      title: "Journey in WPL 2025",
      sub: "Prakashika Naik · 3 INDIES",
      img: "assets/podcasts/pod-04.jpg",
      url: "https://youtu.be/Ohzq6GpSj8A?si=cEuPdc4DsEAg4Boa",
    },
  ];

  // Duplicate episodes twice (8 cards) so 5 cards fan symmetrically between the two earpads
  // while wrapping invisibly behind the earpads in a true infinite loop.
  const RING_ITEMS = [...EPISODES, ...EPISODES];

  class HeadphonePodcastCarousel {
    constructor(stage, track, items) {
      this.stage = stage;
      this.track = track;
      this.items = items;
      this.total = items.length;

      this.current = 1;
      this.target = 1;
      this.velocity = 0;

      this.isDragging = false;
      this.dragMoved = false;
      this.startX = 0;
      this.lastX = 0;
      this.lastTime = 0;

      this.autoShuffle = true;
      this.autoTimer = null;
      this.isHovering = false;

      this.cards = [];
      this.cardStep = 152;
      this.visibleLimit = 2.65;
      this.lastCenteredEp = -1;
      this.rafId = null;
      this.lastLoopTs = 0;
      this.isInViewport = true;
    }

    init() {
      this.buildCards();
      this.measure();
      this.bindEvents();
      if ("IntersectionObserver" in window) {
        this.viewportObserver = new IntersectionObserver(
          (entries) => {
            this.isInViewport = Boolean(entries[0]?.isIntersecting);
          },
          { rootMargin: "160px 0px" }
        );
        this.viewportObserver.observe(this.stage);
      }
      this.render();
      this.scheduleAutoShuffle();
    }

    buildCards() {
      const frag = document.createDocumentFragment();

      this.items.forEach((ep, idx) => {
        const card = document.createElement("a");
        card.className = "pod-card";
        card.href = ep.url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.draggable = false;
        card.dataset.index = String(idx);
        card.setAttribute("aria-label", `Watch ${ep.title} (${ep.sub}) on YouTube in a new tab`);

        card.innerHTML = `
          <div class="pod-card-thumb">
            <img src="${mediaSrc(ep.img)}" alt="${ep.title}" loading="lazy" decoding="async" draggable="false" />
            <span class="pod-card-play" aria-hidden="true">Watch ↗</span>
          </div>
          <div class="pod-card-meta">
            <strong>${ep.title}</strong>
            <span>${ep.sub}</span>
          </div>
        `;

        frag.appendChild(card);
        this.cards.push(card);
      });

      this.track.appendChild(frag);
    }

    measure() {
      const w = this.stage.clientWidth || 920;
      if (w < 540) {
        this.cardStep = Math.round(Math.min(114, w * 0.32));
        this.visibleLimit = 1.45;
      } else {
        this.cardStep = Math.min(220, Math.max(152, w * 0.22));
        this.visibleLimit = 2.65;
      }
      this.render();
    }

    bindEvents() {
      window.addEventListener("resize", () => this.measure(), { passive: true });

      this.stage.addEventListener("pointerdown", (e) => this.onPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", () => this.onPointerUp());
      window.addEventListener("pointercancel", () => this.onPointerUp());

      this.stage.addEventListener("mouseenter", () => {
        this.isHovering = true;
      });
      this.stage.addEventListener("mouseleave", () => {
        this.isHovering = false;
      });

      this.cards.forEach((card, index) => {
        card.addEventListener("click", (e) => {
          if (this.dragMoved) {
            e.preventDefault();
            return;
          }
          const offset = this.shortestOffset(index, this.current);
          // Only center card opens YouTube directly; side cards glide to center first
          if (Math.abs(offset) > 0.28) {
            e.preventDefault();
            this.target = Math.round(this.current + offset);
            this.ensureLoop();
            this.resetAutoShuffleTimer();
          }
        });
      });

      const prevBtn = document.getElementById("pod-prev");
      const nextBtn = document.getElementById("pod-next");
      const playToggle = document.getElementById("pod-shuffle-toggle");

      if (prevBtn) {
        prevBtn.addEventListener("click", () => {
          this.target = Math.round(this.target) - 1;
          this.ensureLoop();
          this.resetAutoShuffleTimer();
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          this.target = Math.round(this.target) + 1;
          this.ensureLoop();
          this.resetAutoShuffleTimer();
        });
      }
      if (playToggle) {
        this.updateShuffleButton(playToggle);
        playToggle.addEventListener("click", () => {
          this.autoShuffle = !this.autoShuffle;
          this.updateShuffleButton(playToggle);
          if (this.autoShuffle) {
            this.scheduleAutoShuffle();
          } else {
            clearInterval(this.autoTimer);
          }
        });
      }

      this.stage.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.target = Math.round(this.target) - 1;
          this.ensureLoop();
          this.resetAutoShuffleTimer();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.target = Math.round(this.target) + 1;
          this.ensureLoop();
          this.resetAutoShuffleTimer();
        }
      });

      this.stage.addEventListener(
        "wheel",
        (e) => {
          const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
          if (Math.abs(dominant) > 4) {
            e.preventDefault();
            this.target += dominant / this.cardStep;
            this.current += (dominant / this.cardStep) * 0.45;
            this.ensureLoop();
            clearTimeout(this.wheelSnap);
            this.wheelSnap = setTimeout(() => {
              this.target = Math.round(this.target);
              this.ensureLoop();
            }, 90);
            this.resetAutoShuffleTimer();
          }
        },
        { passive: false }
      );
    }

    updateShuffleButton(btn) {
      btn.setAttribute("aria-pressed", String(this.autoShuffle));
      const svg = btn.querySelector("svg");
      if (!svg) {
        return;
      }
      svg.innerHTML = this.autoShuffle
        ? '<path d="M6 5h4v14H6zm8 0h4v14h-4z" />'
        : '<path d="M8 5v14l11-7z" />';
    }

    scheduleAutoShuffle() {
      clearInterval(this.autoTimer);
      this.autoTimer = setInterval(() => {
        if (
          this.autoShuffle &&
          !this.isDragging &&
          !this.isHovering &&
          !document.hidden &&
          this.isInViewport
        ) {
          this.target = Math.round(this.target) + 1;
          this.ensureLoop();
        }
      }, 3600);
    }

    resetAutoShuffleTimer() {
      if (this.autoShuffle) {
        this.scheduleAutoShuffle();
      }
    }

    onPointerDown(e) {
      if (e.button !== 0 && e.pointerType === "mouse") {
        return;
      }
      this.isDragging = true;
      this.dragMoved = false;
      this.startX = e.clientX;
      this.lastX = e.clientX;
      this.lastTime = performance.now();
      this.velocity = 0;
      this.stage.classList.add("is-dragging");
      this.ensureLoop();
    }

    onPointerMove(e) {
      if (!this.isDragging) {
        return;
      }
      const now = performance.now();
      const dx = e.clientX - this.lastX;
      const dt = Math.max(8, now - this.lastTime);

      if (Math.abs(e.clientX - this.startX) > 6) {
        this.dragMoved = true;
      }

      const deltaIndex = -dx / this.cardStep;
      this.current += deltaIndex;
      this.target = this.current;
      this.velocity = (deltaIndex / dt) * 16;

      this.lastX = e.clientX;
      this.lastTime = now;
      this.ensureLoop();
    }

    onPointerUp() {
      if (!this.isDragging) {
        return;
      }
      this.isDragging = false;
      this.stage.classList.remove("is-dragging");

      const projected = this.current + Math.max(-1.8, Math.min(1.8, this.velocity * 5));
      this.target = Math.round(projected);
      this.velocity = 0;
      this.ensureLoop();
      this.resetAutoShuffleTimer();
    }

    shortestOffset(index, center) {
      let diff = (((index - center) % this.total) + this.total) % this.total;
      if (diff > this.total / 2) {
        diff -= this.total;
      }
      return diff;
    }

    ensureLoop() {
      if (this.rafId) {
        return;
      }
      this.lastLoopTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(48, Math.max(4, now - (this.lastLoopTs || now)));
        this.lastLoopTs = now;

        if (!this.isDragging) {
          const factor = 1 - Math.pow(0.88, dt / 16.67);
          const diff = this.target - this.current;
          if (Math.abs(diff) <= 0.0005) {
            this.current = this.target;
          } else {
            this.current += diff * factor;
          }
        }

        this.render();

        const settled = !this.isDragging && Math.abs(this.target - this.current) <= 0.0005;
        if (settled) {
          this.rafId = null;
          return;
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    startLoop() {
      this.render();
      this.ensureLoop();
    }

    updateNowPlaying(centeredRingIndex) {
      const epIndex = ((centeredRingIndex % EPISODES.length) + EPISODES.length) % EPISODES.length;
      if (epIndex === this.lastCenteredEp) {
        return;
      }
      this.lastCenteredEp = epIndex;
      const ep = EPISODES[epIndex];
      const dockLink = document.getElementById("pod-now-playing");
      const thumb = document.getElementById("pod-now-thumb");
      const title = document.getElementById("pod-now-title");
      const sub = document.getElementById("pod-now-sub");

      if (dockLink) {
        dockLink.href = ep.url;
      }
      if (thumb) {
        thumb.src = mediaSrc(ep.img);
      }
      if (title) {
        title.textContent = ep.title;
      }
      if (sub) {
        sub.textContent = ep.sub;
      }
    }

    render() {
      const snappedIndex = ((Math.round(this.current) % this.total) + this.total) % this.total;
      this.updateNowPlaying(snappedIndex);

      for (let i = 0; i < this.total; i += 1) {
        const card = this.cards[i];
        const offset = this.shortestOffset(i, this.current);
        const abs = Math.abs(offset);

        if (abs > this.visibleLimit) {
          if (card.style.visibility !== "hidden") {
            card.style.opacity = "0";
            card.style.visibility = "hidden";
            card.style.pointerEvents = "none";
          }
          continue;
        }

        // Prominent 16:9 focused center card -> fanned wings tucked behind earpads
        const x = offset * this.cardStep;
        const scale = Math.max(0.56, 1.04 - abs * 0.21);
        const rotateY = Math.max(-24, Math.min(24, -offset * 9.5));
        const translateZ = 24 - abs * 78;
        const brightness = Math.max(0.42, 1 - abs * 0.25);

        const fadeStart = this.visibleLimit - 0.55;
        const opacity = abs > fadeStart ? Math.max(0, 1 - (abs - fadeStart) / 0.55) : 1;
        const zIndex = Math.round(200 - abs * 25);

        card.style.visibility = "visible";
        card.style.pointerEvents = opacity > 0.2 ? "auto" : "none";
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(zIndex);
        card.style.filter = `brightness(${brightness.toFixed(2)})`;
        card.style.transform = `translate3d(calc(${x.toFixed(
          1
        )}px - 50%), -50%, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(
          2
        )}deg) scale(${scale.toFixed(4)})`;

        card.classList.toggle("is-center", abs < 0.32);
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const stage = document.getElementById("podcasts-carousel");
    const track = document.getElementById("podcasts-track");
    if (stage && track) {
      const carousel = new HeadphonePodcastCarousel(stage, track, RING_ITEMS);
      window.podcastCarousel = carousel;
      carousel.init();
    }
  });
})();
