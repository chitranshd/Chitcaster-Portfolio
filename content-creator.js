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

  const REELS = [
    {
      videoId: "WLb9H9mmkCQ",
      title: "Kettleborough's Death Threats",
      meta: "Richard Kettleborough · Cricket",
      img: "assets/creator/short-01.jpg",
      url: "https://youtube.com/shorts/WLb9H9mmkCQ?si=Qc0-oiXxbHDLltYE",
      accent: "rgba(255, 86, 86, 0.65)",
      staggerY: -22,
    },
    {
      videoId: "RBQJYaZhg4U",
      title: "Was Smudge Unfortunate?",
      meta: "Steve Smith · Sandpapergate",
      img: "assets/creator/short-02.jpg",
      url: "https://youtube.com/shorts/RBQJYaZhg4U?si=jhXsCQS-Gigo8ZJZ",
      accent: "rgba(255, 138, 48, 0.7)",
      staggerY: 22,
    },
    {
      videoId: "6Tlq0-zJuJw",
      title: "Remarkable Comeback",
      meta: "Zimbabwe · T20 Cricket",
      img: "assets/creator/short-03.jpg",
      url: "https://youtube.com/shorts/6Tlq0-zJuJw?si=MZroX7WcY-s-pfLv",
      accent: "rgba(182, 232, 72, 0.62)",
      staggerY: -26,
    },
    {
      videoId: "WGSl9NAThuo",
      title: "Last of CR7 in FIFA WC",
      meta: "Cristiano Ronaldo · FIFA WC",
      img: "assets/creator/short-04.jpg",
      url: "https://youtube.com/shorts/WGSl9NAThuo?si=r9NuOtwjC_cWNVXf",
      accent: "rgba(84, 210, 224, 0.65)",
      staggerY: 18,
    },
    {
      videoId: "LUgtXutU2F0",
      title: "Leo 'GOAT' Messi",
      meta: "Lionel Messi · Football",
      img: "assets/creator/short-05.jpg",
      url: "https://youtube.com/shorts/LUgtXutU2F0?si=fmGMQzhbUnVDo82_",
      accent: "rgba(232, 186, 64, 0.68)",
      staggerY: -16,
    },
  ];

  let ytApiPromise = null;
  function loadYouTubeApi() {
    if (window.YT && window.YT.Player) {
      return Promise.resolve(window.YT);
    }
    if (ytApiPromise) {
      return ytApiPromise;
    }
    ytApiPromise = new Promise((resolve) => {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === "function") {
          prevReady();
        }
        resolve(window.YT);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
    return ytApiPromise;
  }

  function soundIconHtml(isMuted) {
    if (isMuted) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg><span>Muted</span>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span>Sound On</span>`;
  }

  function initContentCreator() {
    const heroBtn = document.getElementById("content-creator-btn");
    const section = document.getElementById("creator");
    const ytBtn = document.getElementById("creator-yt-btn");
    const stripsContainer = document.getElementById("creator-strips");
    const fallingMic = document.getElementById("falling-mic");
    const fallingMicBody = fallingMic ? fallingMic.querySelector(".falling-mic-body") : null;
    const btnMicIcon = heroBtn ? heroBtn.querySelector(".cta-mic-icon") : null;

    if (!section || !ytBtn || !stripsContainer) {
      return;
    }

    const frag = document.createDocumentFragment();
    const stripEls = [];
    const reelStates = [];

    const setSoundButtonState = (state, muted) => {
      state.muted = muted;
      state.soundBtn.classList.toggle("is-unmuted", !muted);
      state.soundBtn.setAttribute("aria-pressed", String(!muted));
      state.soundBtn.innerHTML = soundIconHtml(muted);
    };

    const muteOtherReels = (activeIdx) => {
      reelStates.forEach((other, idx) => {
        if (idx === activeIdx) {
          return;
        }
        setSoundButtonState(other, true);
        if (other.player && typeof other.player.mute === "function") {
          try {
            other.player.mute();
          } catch {}
        }
      });
    };

    const ensureAndPlayReel = (idx, unmuted) => {
      const state = reelStates[idx];
      if (!state) {
        return;
      }
      if (unmuted) {
        muteOtherReels(idx);
      }
      setSoundButtonState(state, !unmuted);

      if (state.player) {
        try {
          if (unmuted && typeof state.player.unMute === "function") {
            state.player.unMute();
          } else if (!unmuted && typeof state.player.mute === "function") {
            state.player.mute();
          }
          if (typeof state.player.playVideo === "function") {
            state.player.playVideo();
          }
        } catch {}
        return;
      }

      if (state.loading) {
        return;
      }
      state.loading = true;
      state.card.classList.add("is-playing");

      const hostEl = document.createElement("div");
      hostEl.id = `creator-yt-player-${idx}`;
      state.embedWrap.innerHTML = "";
      state.embedWrap.appendChild(hostEl);

      loadYouTubeApi().then((YT) => {
        const player = new YT.Player(hostEl.id, {
          host: "https://www.youtube.com",
          videoId: state.reel.videoId,
          playerVars: {
            autoplay: 1,
            mute: state.muted ? 1 : 0,
            controls: 1,
            playsinline: 1,
            loop: 1,
            playlist: state.reel.videoId,
            rel: 0,
            modestbranding: 1,
            enablejsapi: 1,
          },
          events: {
            onReady: (ev) => {
              state.player = ev.target;
              state.loading = false;
              const iframe = state.embedWrap.querySelector("iframe");
              if (iframe) {
                iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
              }
              if (state.muted) {
                ev.target.mute();
              } else {
                ev.target.unMute();
              }
              ev.target.playVideo();
            },
            onStateChange: (ev) => {
              if (ev.data === YT.PlayerState.PAUSED) {
                state.card.classList.remove("is-paused-hidden");
                state.playBtn.setAttribute("aria-label", `Play ${state.reel.title}`);
                state.playBtn.textContent = "▶";
              } else if (ev.data === YT.PlayerState.PLAYING) {
                state.playBtn.setAttribute("aria-label", `Pause ${state.reel.title}`);
                state.playBtn.textContent = "❚❚";
              }
            },
          },
        });
      });
    };

    REELS.forEach((reel, index) => {
      const card = document.createElement("article");
      card.className = "creator-strip";
      card.style.setProperty("--stagger-y", `${reel.staggerY}px`);
      card.style.setProperty("--strip-accent", reel.accent);

      const media = document.createElement("div");
      media.className = "creator-strip-media";

      const poster = document.createElement("img");
      poster.src = mediaSrc(reel.img);
      poster.alt = reel.title;
      poster.loading = IS_MOBILE ? "lazy" : "eager";
      poster.decoding = "async";
      media.appendChild(poster);

      const embedWrap = document.createElement("div");
      embedWrap.className = "creator-strip-embed";
      media.appendChild(embedWrap);

      const soundBtn = document.createElement("button");
      soundBtn.type = "button";
      soundBtn.className = "creator-sound-btn";
      soundBtn.setAttribute("aria-label", `Toggle sound for ${reel.title}`);
      soundBtn.setAttribute("aria-pressed", "false");
      soundBtn.innerHTML = soundIconHtml(true);
      media.appendChild(soundBtn);

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "creator-strip-play";
      playBtn.setAttribute("aria-label", `Play ${reel.title}`);
      playBtn.textContent = "▶";
      media.appendChild(playBtn);

      const chapter = document.createElement("div");
      chapter.className = "creator-strip-chapter";
      chapter.textContent = reel.title;

      const info = document.createElement("div");
      info.className = "creator-strip-info";
      const metaSpan = document.createElement("span");
      metaSpan.textContent = reel.meta;
      const extLink = document.createElement("a");
      extLink.className = "creator-strip-ext";
      extLink.href = reel.url;
      extLink.target = "_blank";
      extLink.rel = "noopener noreferrer";
      extLink.textContent = "Watch on YouTube ↗";
      info.appendChild(metaSpan);
      info.appendChild(extLink);

      card.appendChild(media);
      card.appendChild(chapter);
      card.appendChild(info);

      const state = {
        reel,
        card,
        embedWrap,
        soundBtn,
        playBtn,
        player: null,
        loading: false,
        muted: true,
      };
      reelStates.push(state);

      const togglePlay = () => {
        if (!state.player) {
          ensureAndPlayReel(index, !state.muted ? true : false);
          return;
        }
        try {
          const YT = window.YT;
          const pState = state.player.getPlayerState ? state.player.getPlayerState() : -1;
          if (YT && pState === YT.PlayerState.PLAYING) {
            state.player.pauseVideo();
          } else {
            state.player.playVideo();
          }
        } catch {}
      };

      playBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePlay();
      });

      media.addEventListener("click", (e) => {
        if (e.target === soundBtn || soundBtn.contains(e.target) || e.target === playBtn) {
          return;
        }
        togglePlay();
      });

      soundBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const nextUnmuted = state.muted;
        ensureAndPlayReel(index, nextUnmuted);
      });

      frag.appendChild(card);
      stripEls.push(card);
    });

    stripsContainer.appendChild(frag);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hasRevealed = false;
    let isDropping = false;
    let dropRaf = null;
    const stripAnims = new WeakMap();

    const resetStrips = () => {
      hasRevealed = false;
      stripEls.forEach((el) => {
        const prev = stripAnims.get(el);
        if (prev) {
          prev.cancel();
          stripAnims.delete(el);
        }
        el.classList.remove("is-revealed");
        el.style.opacity = "0";
      });
    };

    const revealStripsSequentially = () => {
      if (hasRevealed) {
        return;
      }
      hasRevealed = true;

      if (prefersReducedMotion.matches) {
        stripEls.forEach((el) => {
          el.classList.add("is-revealed");
          el.style.opacity = "1";
        });
        return;
      }

      stripEls.forEach((el, index) => {
        const prev = stripAnims.get(el);
        if (prev) {
          prev.cancel();
        }
        const staggerY = REELS[index].staggerY;
        const anim = el.animate(
          [
            {
              opacity: 0,
              transform: `translate3d(0, ${staggerY + 86}px, -70px) scale(0.84) rotateX(14deg)`,
              filter: "blur(4px)",
              offset: 0,
            },
            {
              opacity: 1,
              transform: `translate3d(0, ${staggerY - 10}px, 16px) scale(1.03) rotateX(-2deg)`,
              filter: "blur(0px)",
              offset: 0.68,
            },
            {
              opacity: 1,
              transform: `translate3d(0, ${staggerY}px, 0px) scale(1) rotateX(0deg)`,
              filter: "blur(0px)",
              offset: 1,
            },
          ],
          {
            duration: 920,
            delay: index * 165,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both",
          }
        );

        stripAnims.set(el, anim);
        anim.onfinish = () => {
          el.classList.add("is-revealed");
          el.style.opacity = "";
          stripAnims.delete(el);
          anim.cancel();
        };
      });
    };

    const triggerYoutubeImpact = () => {
      ytBtn.classList.remove("is-impacted");
      void ytBtn.offsetWidth;
      ytBtn.classList.add("is-impacted");
      revealStripsSequentially();
    };

    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const runMicDropScroll = () => {
      if (isDropping) {
        return;
      }

      if (prefersReducedMotion.matches || !fallingMic) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(triggerYoutubeImpact, 350);
        return;
      }

      isDropping = true;
      resetStrips();
      heroBtn.classList.add("is-mic-dropped");

      const sourceRect = btnMicIcon
        ? btnMicIcon.getBoundingClientRect()
        : heroBtn.getBoundingClientRect();
      const startX = sourceRect.left + sourceRect.width / 2;
      const startY = sourceRect.top + sourceRect.height / 2;

      const startScrollY = window.scrollY;
      const sectionTop = section.getBoundingClientRect().top + startScrollY;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const endScrollY = Math.min(maxScroll, Math.max(0, sectionTop - 16));

      const ytRectInitial = ytBtn.getBoundingClientRect();
      const ytDocX = ytRectInitial.left + ytRectInitial.width / 2;
      const ytDocY = ytRectInitial.top + startScrollY + ytRectInitial.height / 2;
      const endViewportX = ytDocX;
      const endViewportY = ytDocY - endScrollY;

      fallingMic.hidden = false;
      fallingMic.style.opacity = "1";
      fallingMic.style.transform = `translate3d(${startX.toFixed(1)}px, ${startY.toFixed(1)}px, 0) scale(0.45)`;
      if (fallingMicBody) {
        fallingMicBody.style.transform = "rotate(-16deg)";
      }

      const duration = 1850;
      const startTime = performance.now();

      const step = (now) => {
        const t = Math.min(1, (now - startTime) / duration);
        const p = easeInOutCubic(t);

        const curScrollY = startScrollY + (endScrollY - startScrollY) * p;
        window.scrollTo({ top: curScrollY, behavior: "instant" });

        // Smooth natural wireless mic-drop arc synchronized with the scroll camera
        const gravityBias = Math.pow(t, 1.15);
        const curX = startX + (endViewportX - startX) * p + Math.sin(t * Math.PI) * 36;
        const baseArcY = startY + (endViewportY - startY) * gravityBias;
        const dropDip = Math.sin(t * Math.PI) * 84;
        const curY = baseArcY + dropDip;
        const rot = -16 + 38 * Math.sin(t * Math.PI * 0.65) + 4 * p;
        const scale = 0.45 + 0.58 * Math.min(1, t * 2.2) + 0.08 * Math.sin(t * Math.PI);

        fallingMic.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(
          1
        )}px, 0) scale(${scale.toFixed(3)})`;
        if (fallingMicBody) {
          fallingMicBody.style.transform = `rotate(${rot.toFixed(1)}deg)`;
        }

        if (t < 1) {
          dropRaf = requestAnimationFrame(step);
        } else {
          dropRaf = null;
          const finalRect = ytBtn.getBoundingClientRect();
          const landX = finalRect.left + finalRect.width / 2;
          const landY = finalRect.top + finalRect.height / 2 - 14;

          // Land cleanly onto YouTube button, bounce subtly, and reveal the 5 reels
          triggerYoutubeImpact();

          const vanish = fallingMic.animate(
            [
              {
                opacity: 1,
                transform: `translate3d(${landX.toFixed(1)}px, ${landY.toFixed(1)}px, 0) scale(1.04)`,
                offset: 0,
              },
              {
                opacity: 1,
                transform: `translate3d(${landX.toFixed(1)}px, ${(landY - 14).toFixed(1)}px, 0) scale(0.94)`,
                offset: 0.42,
              },
              {
                opacity: 0,
                transform: `translate3d(${landX.toFixed(1)}px, ${(landY + 6).toFixed(1)}px, 0) scale(0.45)`,
                offset: 1,
              },
            ],
            { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
          );

          vanish.onfinish = () => {
            fallingMic.hidden = true;
            if (fallingMicBody) {
              fallingMicBody.style.transform = "";
            }
            heroBtn.classList.remove("is-mic-dropped");
            vanish.cancel();
            isDropping = false;
          };
        }
      };

      dropRaf = requestAnimationFrame(step);
    };

    if (heroBtn) {
      heroBtn.addEventListener("click", runMicDropScroll);
    }

    // Fallback reveal if user scrolls directly down without clicking Content Creator
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !isDropping && !hasRevealed) {
            setTimeout(() => {
              if (!isDropping && !hasRevealed) {
                triggerYoutubeImpact();
              }
            }, 260);
          }
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(section);
  }

  document.addEventListener("DOMContentLoaded", initContentCreator);
})();
