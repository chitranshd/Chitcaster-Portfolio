(() => {
  "use strict";

  const IS_MOBILE = window.matchMedia(
    "(max-width: 780px), (max-width: 960px) and (pointer: coarse)"
  ).matches;

  function mediaSrc(path) {
    if (!IS_MOBILE || !path || path.endsWith(".mp4")) {
      return path;
    }
    return path.replace(/^assets\//, "assets_mobile/").replace(/\.(jpe?g|png|webp)$/i, ".webp");
  }

  const WORK_ITEMS = [
    { src: "assets/work/work-01.webp", url: "https://www.instagram.com/p/C9JbyThqbt1/", handle: "@delhicapitals", title: "Sourav Ganguly Birthday Tribute", sub: "Yuvraj Singh & Harbhajan Singh accepted collab on the post" },
    { src: "assets/work/work-02.jpg", url: "https://www.instagram.com/p/DbWVBomufMl/", handle: "@sunrisersleeds", title: "This Bison Roars The Loudest" },
    { src: "assets/work/work-03.jpg", url: "https://www.instagram.com/p/Db5l1EfuXJ-/", handle: "@sunrisersleeds", title: "Phoebe Litchfield · Make It Count" },
    { src: "assets/work/work-04.jpg", url: "https://www.instagram.com/p/DcGUZjbu1Qq/", handle: "@sunrisersleeds", title: "Captain Dani ready for the final", sub: "Hype post with W being the aim" },
    {
      src: "assets/work/work-05.jpg",
      slides: [
        "assets/work/slides/w05-1.jpg",
        "assets/work/slides/w05-2.jpg",
        "assets/work/slides/w05-3.jpg",
        "assets/work/slides/w05-4.jpg",
        "assets/work/slides/w05-5.jpg",
      ],
      url: "https://www.instagram.com/p/DB-aqXBTMLg/",
      handle: "@delhicapitals",
      title: "Virat Kohli Birthday Tribute",
      sub: "Hindi phrase-based carousel",
    },
    { src: "assets/work/work-06.jpg", url: "https://x.com/DelhiCapitals/status/1787444739194728693", handle: "@delhicapitals", title: "Kuldeep Yadav · Tricks Up His Sleeve" },
    { src: "assets/work/work-08.jpg", url: "https://x.com/DelhiCapitals/status/1798000245194056069", handle: "@delhicapitals", title: "Kaptaan Rohit · T20 World Cup" },
    { type: "video", src: "assets/work/work-09.mp4", poster: "assets/work/work-09-poster.jpg", url: "https://x.com/DelhiCapitals/status/1803646845656191313", handle: "@delhicapitals", title: "13 Years of Virat Kohli in Tests" },
    { type: "video", src: "assets/work/work-10.mp4", poster: "assets/work/work-10-poster.jpg", url: "https://x.com/DelhiCapitals/status/1799328980388200915", handle: "@delhicapitals", title: "IND vs PAK T20 WC 2024 Match day", sub: "Bullish Rally takes centre stage" },
    { src: "assets/work/work-11.jpg", url: "https://www.instagram.com/p/DgKGkBzz2I8/", handle: "@cricketwithforza", title: "Ben 10", sub: "Which of the 10 teams will target BEN?" },
    { src: "assets/work/work-12.jpg", url: "https://www.instagram.com/p/DfrgV4ry2dl/", handle: "@cricketwithforza", title: "Microsoft Outage × Team India" },
    { src: "assets/work/work-13.jpg", url: "https://www.instagram.com/p/Dfd8cCbhdXQ/", handle: "@cricketwithforza", title: "Pandya & Arshdeep · IPL Trade Watch" },
    { src: "assets/work/work-14.jpg", url: "https://www.instagram.com/p/DfUoBrkowmT/", handle: "@cricketwithforza", title: "Mask On. T20 Game Gone." },
    { src: "assets/work/work-15.webp", url: "https://www.instagram.com/p/DezNtGOS0tY/", handle: "@cricketwithforza", title: "Marco Jansen 5-fer" },
    { src: "assets/work/work-16.jpg", url: "https://www.instagram.com/p/DgNDK2nToZI/", handle: "@cricketwithforza", title: "Bangladesh's Aussie Curse" },
    { src: "assets/work/work-17.jpg", url: "https://www.instagram.com/p/DgCsCR3Rj-S/", handle: "@cricketwithforza", title: "Peaky Blinders - Team India" },
    { src: "assets/work/work-18.webp", url: "https://www.instagram.com/p/DfKPzUlyUSF/", handle: "@cricketwithforza", title: "Bavuma teaches Kangaroos a lesson" },
  ];

  class InfiniteCurvedCarousel {
    constructor(stage, track, items) {
      this.stage = stage;
      this.track = track;
      this.items = items;
      this.total = items.length;

      this.current = 0; // Start centered on Sourav Ganguly Birthday Tribute
      this.target = 0;
      this.velocity = 0;

      this.isDragging = false;
      this.dragMoved = false;
      this.startX = 0;
      this.lastX = 0;
      this.lastTime = 0;
      this.rafId = null;

      this.cards = [];
      this.videos = [];
      this.cardStep = 232;
      this.visibleLimit = 3.7;
    }

    init() {
      this.buildCards();
      this.measure();
      this.bindEvents();
      this.render();
      this.startLoop();
    }

    buildCards() {
      const frag = document.createDocumentFragment();

      this.items.forEach((item, index) => {
        const card = document.createElement("figure");
        card.className = "work-card";
        if (Array.isArray(item.slides) && item.slides.length > 0) {
          card.classList.add("work-card--carousel");
        }
        card.dataset.index = String(index);

        const mediaWrap = document.createElement("div");
        mediaWrap.className = "work-card-media";

        let videoEl = null;
        if (item.type === "video") {
          videoEl = document.createElement("video");
          videoEl.src = item.src;
          if (item.poster) {
            videoEl.poster = mediaSrc(item.poster);
          }
          videoEl.muted = true;
          videoEl.loop = true;
          videoEl.playsInline = true;
          videoEl.preload = IS_MOBILE ? "none" : "metadata";
          videoEl.setAttribute("aria-label", item.title);
          mediaWrap.appendChild(videoEl);

          const badge = document.createElement("span");
          badge.className = "work-card-badge";
          badge.textContent = "▶ VIDEO";
          mediaWrap.appendChild(badge);

          const soundBtn = document.createElement("button");
          soundBtn.type = "button";
          soundBtn.className = "work-sound-btn";
          soundBtn.setAttribute("aria-label", "Toggle video sound");
          soundBtn.setAttribute("aria-pressed", "false");
          soundBtn.innerHTML = this.getSoundIconMarkup(true);
          soundBtn.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
          });
          soundBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleVideoSound(index, videoEl, soundBtn);
          });
          mediaWrap.appendChild(soundBtn);
        } else if (Array.isArray(item.slides) && item.slides.length > 0) {
          const frame = document.createElement("div");
          frame.className = "work-card-frame";

          const img = document.createElement("img");
          img.src = mediaSrc(item.src);
          img.alt = item.title;
          img.loading = IS_MOBILE ? "lazy" : "eager";
          img.decoding = "async";
          img.draggable = false;
          frame.appendChild(img);

          const badge = document.createElement("span");
          badge.className = "work-card-badge";
          badge.textContent = `${item.slides.length} SLIDES`;
          frame.appendChild(badge);
          mediaWrap.appendChild(frame);

          const fanDeck = document.createElement("div");
          fanDeck.className = "work-fan-deck";
          fanDeck.setAttribute("aria-label", `${item.title} — ${item.slides.length} slides`);
          item.slides.forEach((slideSrc, sIdx) => {
            const slide = document.createElement("div");
            slide.className = `work-fan-slide work-fan-slide--${sIdx + 1}`;
            slide.style.setProperty("--slide-idx", String(sIdx));

            const slideImg = document.createElement("img");
            slideImg.src = mediaSrc(slideSrc);
            slideImg.alt = `${item.title} slide ${sIdx + 1}`;
            slideImg.loading = IS_MOBILE ? "lazy" : "eager";
            slideImg.decoding = "async";
            slideImg.draggable = false;

            const num = document.createElement("span");
            num.className = "work-fan-num";
            num.textContent = `0${sIdx + 1}`;

            slide.appendChild(slideImg);
            slide.appendChild(num);
            fanDeck.appendChild(slide);
          });
          mediaWrap.appendChild(fanDeck);
        } else {
          const img = document.createElement("img");
          img.src = mediaSrc(item.src);
          img.alt = item.title;
          img.loading = index > 2 && index < this.total - 2 ? "lazy" : "eager";
          img.decoding = "async";
          img.draggable = false;
          mediaWrap.appendChild(img);
        }

        const caption = document.createElement("figcaption");
        caption.className = "work-card-caption";
        const handleEl = document.createElement("span");
        handleEl.className = "work-card-tag";
        handleEl.textContent = item.handle;
        const titleEl = document.createElement("strong");
        titleEl.textContent = item.title;
        caption.appendChild(handleEl);
        caption.appendChild(titleEl);
        if (item.sub) {
          const subEl = document.createElement("span");
          subEl.className = "work-card-sub";
          subEl.textContent = item.sub;
          caption.appendChild(subEl);
        }

        card.appendChild(mediaWrap);
        card.appendChild(caption);
        frag.appendChild(card);
        this.cards.push(card);
        this.videos.push(videoEl);
      });

      this.track.appendChild(frag);
    }

    getSoundIconMarkup(isMuted) {
      if (isMuted) {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg><span>Muted</span>`;
      }
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span>Sound On</span>`;
    }

    toggleVideoSound(activeIndex, videoEl, soundBtn) {
      const nextMuted = !videoEl.muted;
      // Ensure only one video plays unmuted at a time
      if (!nextMuted) {
        this.videos.forEach((otherVideo, idx) => {
          if (otherVideo && idx !== activeIndex) {
            otherVideo.muted = true;
            const otherBtn = this.cards[idx]?.querySelector(".work-sound-btn");
            if (otherBtn) {
              otherBtn.classList.remove("is-unmuted");
              otherBtn.setAttribute("aria-pressed", "false");
              otherBtn.innerHTML = this.getSoundIconMarkup(true);
            }
          }
        });
      }
      videoEl.muted = nextMuted;
      soundBtn.classList.toggle("is-unmuted", !nextMuted);
      soundBtn.setAttribute("aria-pressed", String(!nextMuted));
      soundBtn.innerHTML = this.getSoundIconMarkup(nextMuted);
      if (videoEl.paused) {
        videoEl.play().catch(() => {});
      }
    }

    measure() {
      const w = this.stage.clientWidth || window.innerWidth;
      if (w < 640) {
        this.cardStep = 195;
        this.visibleLimit = 2.6;
      } else if (w < 1024) {
        this.cardStep = 228;
        this.visibleLimit = 3.2;
      } else {
        this.cardStep = Math.min(268, Math.max(222, w * 0.175));
        this.visibleLimit = 3.55;
      }
      this.render();
    }

    bindEvents() {
      window.addEventListener("resize", () => this.measure(), { passive: true });

      this.stage.addEventListener("pointerdown", (e) => this.onPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
      window.addEventListener("pointercancel", (e) => this.onPointerUp(e));

      // Click side cards to bring to center; click centered card to open original post
      this.cards.forEach((card, index) => {
        card.addEventListener("click", () => {
          if (this.dragMoved) {
            return;
          }
          const offset = this.shortestOffset(index, this.current);
          if (Math.abs(offset) > 0.15) {
            this.target = Math.round(this.current + offset);
            this.ensureLoop();
          } else if (this.items[index]?.url) {
            window.open(this.items[index].url, "_blank", "noopener,noreferrer");
          }
        });
      });

      // Prev / Next buttons
      const prevBtn = document.getElementById("work-prev");
      const nextBtn = document.getElementById("work-next");
      if (prevBtn) {
        prevBtn.addEventListener("click", () => this.step(-1));
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", () => this.step(1));
      }

      // Keyboard navigation when carousel is focused
      this.stage.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.step(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.step(1);
        }
      });

      // Horizontal trackpad / shift-wheel swipe support
      this.stage.addEventListener(
        "wheel",
        (e) => {
          const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
          if (Math.abs(dominant) > 4) {
            e.preventDefault();
            this.target += dominant / this.cardStep;
            this.current += (dominant / this.cardStep) * 0.45;
            this.ensureLoop();
            clearTimeout(this.wheelSnapTimer);
            this.wheelSnapTimer = setTimeout(() => {
              this.target = Math.round(this.target);
              this.ensureLoop();
            }, 90);
          }
        },
        { passive: false }
      );
    }

    step(delta) {
      this.target = Math.round(this.target) + delta;
      this.ensureLoop();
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
      this.velocity = (deltaIndex / dt) * 16; // Index delta per 16ms frame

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

      // Apply gentle flick inertia and snap to nearest card
      const projected = this.current + Math.max(-2.2, Math.min(2.2, this.velocity * 6));
      this.target = Math.round(projected);
      this.velocity = 0;
      this.ensureLoop();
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
      const loop = (now) => {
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
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    startLoop() {
      this.render();
      this.ensureLoop();
    }

    render() {
      for (let i = 0; i < this.total; i += 1) {
        const card = this.cards[i];
        const video = this.videos[i];
        const offset = this.shortestOffset(i, this.current);
        const abs = Math.abs(offset);

        if (abs > this.visibleLimit) {
          if (card.style.visibility !== "hidden") {
            card.style.opacity = "0";
            card.style.pointerEvents = "none";
            card.style.visibility = "hidden";
          }
          if (video && !video.paused) {
            video.pause();
          }
          continue;
        }

        // Keep original panoramic concave arc alignment, with smooth scale/front spotlight on the centered card
        const sign = offset < 0 ? -1 : 1;
        const spread = offset * this.cardStep + sign * Math.pow(abs, 1.38) * 20;
        const concaveScale = 0.84 + Math.min(abs, 3.2) * 0.115;
        const centerScaleBoost = 0.34 * Math.exp(-(abs * abs) / 0.36);
        const scale = concaveScale + centerScaleBoost;
        const rotateY = Math.max(-44, Math.min(44, -offset * 13.5));
        const translateZ = Math.pow(abs, 1.45) * 22 + 54 * Math.exp(-(abs * abs) / 0.25);

        // Smooth edge fade only right before wrapping off-screen
        const fadeStart = this.visibleLimit - 0.55;
        const opacity = abs > fadeStart ? Math.max(0, 1 - (abs - fadeStart) / 0.55) : 1;
        const zIndex = abs < 0.55 ? Math.round(220 - abs * 40) : Math.round(100 + abs * 10);
        const isCenter = abs < 0.35;

        card.style.visibility = "visible";
        card.style.pointerEvents = opacity > 0.2 ? "auto" : "none";
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(zIndex);
        card.style.transform = `translate3d(${spread.toFixed(1)}px, 0, ${translateZ.toFixed(
          1
        )}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

        card.classList.toggle("is-center", isCenter);

        if (video) {
          if (abs < 0.65) {
            if (video.paused) {
              video.play().catch(() => {});
            }
          } else {
            if (!video.paused) {
              video.pause();
            }
            if (!video.muted) {
              video.muted = true;
              const soundBtn = card.querySelector(".work-sound-btn");
              if (soundBtn) {
                soundBtn.classList.remove("is-unmuted");
                soundBtn.setAttribute("aria-pressed", "false");
                soundBtn.innerHTML = this.getSoundIconMarkup(true);
              }
            }
          }
        }
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const stage = document.getElementById("work-carousel");
    const track = document.getElementById("work-track");
    if (stage && track) {
      const carousel = new InfiniteCurvedCarousel(stage, track, WORK_ITEMS);
      window.workCarousel = carousel;
      carousel.init();
    }

    // Reliable smooth redirect for VIEW WORK and nav anchor links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const id = anchor.getAttribute("href");
        if (!id || id === "#") {
          return;
        }
        const targetEl = document.querySelector(id);
        if (targetEl) {
          e.preventDefault();
          targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  });
})();
