(() => {
  "use strict";

  const IS_MOBILE = window.matchMedia(
    "(max-width: 780px), (max-width: 960px) and (pointer: coarse)"
  ).matches;

  const CONFIG = {
    frameCount: 94,
    fps: 24,
    loopMode: "once",
    maxDpr: 1.5,
    preloadConcurrency: IS_MOBILE ? 6 : 10,
    initialBufferFrames: 3,
    focalX: 0.5,
    focalY: 0.5,
    framePath: (index) =>
      `${IS_MOBILE ? "frames_cutout_mobile" : "frames_cutout"}/frame_${String(index + 1).padStart(4, "0")}.${IS_MOBILE ? "webp" : "png"}`,
  };

  class FrameSequencePlayer {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.options = options;

      this.frames = new Array(options.frameCount).fill(null);
      this.loadedCount = 0;
      this.rafId = null;
      this.lastTimestamp = null;
      this.playhead = 0;
      this.direction = 1;
      this.lastDrawnIndex = -1;
      this.isPlaying = false;
      this.isInViewport = true;
      this.manualProgress = null;

      this.displayWidth = 0;
      this.displayHeight = 0;
      this.prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );

      this.handleResize = this.resize.bind(this);
      this.handleVisibility = this.onVisibilityChange.bind(this);
      this.tick = this.renderLoop.bind(this);
    }

    async init() {
      this.resize();
      window.addEventListener("resize", this.handleResize, { passive: true });
      document.addEventListener("visibilitychange", this.handleVisibility);

      if ("IntersectionObserver" in window) {
        this.viewportObserver = new IntersectionObserver(
          (entries) => {
            const visible = Boolean(entries[0]?.isIntersecting);
            this.isInViewport = visible;
            if (!visible) {
              this.stopRaf();
            } else if (this.isPlaying && !document.hidden && this.rafId === null) {
              this.lastTimestamp = null;
              this.rafId = requestAnimationFrame(this.tick);
            }
          },
          { rootMargin: "120px 0px" }
        );
        this.viewportObserver.observe(this.canvas);
      }

      this.waiters = [];

      // Start frame 0 and remaining frames concurrently so motion begins immediately.
      const firstPromise = this.loadFrame(0).then((firstFrame) => {
        if (firstFrame) {
          this.renderFrameAt(0);
          this.canvas.classList.add("is-ready");
        }
        return firstFrame;
      });

      if (this.prefersReducedMotion.matches) {
        await firstPromise;
        return;
      }

      const remainingPromise = this.preloadRemainingFrames();
      await Promise.all([firstPromise, this.waitForInitialBuffer()]);
      this.play();
      await remainingPromise;
    }

    hasInitialBuffer() {
      const target = Math.min(this.options.initialBufferFrames, this.options.frameCount);
      for (let i = 0; i < target; i += 1) {
        if (!this.frames[i]) {
          return false;
        }
      }
      return true;
    }

    waitForInitialBuffer() {
      if (this.hasInitialBuffer()) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        this.waiters.push(resolve);
      });
    }

    async toGpuFrame(img) {
      if (typeof createImageBitmap === "function") {
        try {
          return await createImageBitmap(img, { premultiplyAlpha: "premultiply" });
        } catch {
          return img;
        }
      }
      return img;
    }

    loadFrame(index) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        if (index < 6 && "fetchPriority" in img) {
          img.fetchPriority = "high";
        }

        const finish = async () => {
          const frameSource = await this.toGpuFrame(img);
          this.frames[index] = frameSource;
          this.loadedCount += 1;
          if (this.waiters && this.waiters.length > 0 && this.hasInitialBuffer()) {
            const pending = this.waiters.splice(0, this.waiters.length);
            pending.forEach((fn) => fn());
          }
          resolve(frameSource);
        };

        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(finish, finish);
          } else {
            finish();
          }
        };

        img.onerror = () => resolve(null);
        img.src = this.options.framePath(index);
      });
    }

    async preloadRemainingFrames() {
      let nextToClaim = 1;
      const workerCount = Math.min(
        this.options.preloadConcurrency,
        this.options.frameCount - 1
      );

      const workers = Array.from({ length: workerCount }, async () => {
        while (nextToClaim < this.options.frameCount) {
          const idx = nextToClaim;
          nextToClaim += 1;
          await this.loadFrame(idx);
        }
      });

      await Promise.all(workers);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, this.options.maxDpr);
      const rect = this.canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));

      if (this.canvas.width !== width || this.canvas.height !== height) {
        this.canvas.width = width;
        this.canvas.height = height;
      }

      if (this.ctx) {
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = "high";
      }

      this.displayWidth = width;
      this.displayHeight = height;

      if (this.frames[0]) {
        this.lastDrawnIndex = -1;
        this.renderFrameAt(this.playhead);
      }
    }

    onVisibilityChange() {
      if (document.hidden || !this.isInViewport) {
        this.stopRaf();
      } else if (this.isPlaying && this.rafId === null) {
        this.lastTimestamp = null;
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    play() {
      if (this.isPlaying || this.prefersReducedMotion.matches) {
        return;
      }
      if (this.options.loopMode === "once" && this.playhead >= this.options.frameCount - 1) {
        this.playhead = 0;
        this.lastDrawnIndex = -1;
      }
      this.manualProgress = null;
      this.isPlaying = true;
      this.lastTimestamp = null;
      if (!document.hidden && this.isInViewport && this.rafId === null) {
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    replay() {
      this.pause();
      this.playhead = 0;
      this.lastDrawnIndex = -1;
      this.renderFrameAt(0);
      this.play();
    }

    pause() {
      this.isPlaying = false;
      this.stopRaf();
    }

    setProgress(progress) {
      const clamped = Math.max(0, Math.min(1, progress));
      this.pause();
      this.manualProgress = clamped;
      this.playhead = clamped * (this.options.frameCount - 1);
      this.renderFrameAt(this.playhead);
    }

    stopRaf() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    renderLoop(timestamp) {
      this.rafId = null;
      if (!this.isPlaying || document.hidden || !this.isInViewport) {
        return;
      }

      if (this.lastTimestamp === null) {
        this.lastTimestamp = timestamp;
      }

      const deltaSeconds = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = timestamp;

      const maxIndex = this.options.frameCount - 1;
      // Cap advancement to <= 1 frame per tick so momentary GC pauses never skip poses.
      const step = Math.min(1, deltaSeconds * this.options.fps);

      if (this.options.loopMode === "pingpong") {
        this.playhead += this.direction * step;
        if (this.playhead >= maxIndex) {
          this.playhead = maxIndex - (this.playhead - maxIndex);
          this.direction = -1;
        } else if (this.playhead <= 0) {
          this.playhead = -this.playhead;
          this.direction = 1;
        }
      } else if (this.options.loopMode === "once") {
        const nextPlayhead = Math.min(maxIndex, this.playhead + step);
        const nextIndex = Math.min(maxIndex, Math.floor(nextPlayhead + 1e-4));
        if (this.frames[nextIndex]) {
          this.playhead = nextPlayhead;
        }
        this.renderFrameAt(this.playhead);
        if (this.playhead >= maxIndex) {
          this.pause();
          return;
        }
        this.rafId = requestAnimationFrame(this.tick);
        return;
      } else {
        this.playhead = (this.playhead + step) % this.options.frameCount;
      }

      this.renderFrameAt(this.playhead);
      this.rafId = requestAnimationFrame(this.tick);
    }

    renderFrameAt(position) {
      const total = this.options.frameCount;
      const index = Math.max(0, Math.min(total - 1, Math.floor(position + 1e-4)));

      if (index === this.lastDrawnIndex && this.isPlaying) {
        return;
      }

      const frame = this.frames[index];
      if (!frame) {
        return;
      }

      this.lastDrawnIndex = index;
      this.ctx.clearRect(0, 0, this.displayWidth, this.displayHeight);
      this.ctx.globalAlpha = 1;
      this.drawImageContain(frame, 1);
    }

    drawImageContain(img, alpha) {
      const cw = this.displayWidth;
      const ch = this.displayHeight;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;

      if (!cw || !ch || !iw || !ih) {
        return;
      }

      const scale = Math.min(cw / iw, ch / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (cw - drawW) * this.options.focalX;
      const dy = (ch - drawH) * this.options.focalY;

      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = "high";
      this.ctx.globalAlpha = alpha;
      this.ctx.drawImage(img, dx, dy, drawW, drawH);
    }
  }

  function startHeroPlayer() {
    const canvas = document.getElementById("hero-canvas");
    if (!canvas || window.portfolioAnimation) {
      return;
    }

    const player = new FrameSequencePlayer(canvas, CONFIG);
    window.portfolioAnimation = player;
    player.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startHeroPlayer);
  } else {
    startHeroPlayer();
  }
})();
