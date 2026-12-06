(() => {
  "use strict";

  const CLIENTS = [
    { name: "Delhi Capitals", src: "assets/clients/delhi-capitals.svg", tone: "light" },
    { name: "Gujarat Titans", src: "assets/clients/gujarat-titans.svg", tone: "light" },
    { name: "Sunrisers Hyderabad", src: "assets/clients/srh.svg", tone: "light" },
    { name: "Sunrisers Leeds", src: "assets/clients/sunrisers-leeds.svg", tone: "light" },
    { name: "JioCinema", src: "assets/clients/jiocinema.svg", tone: "light" },
    { name: "Sony Sports Network", src: "assets/clients/sony-sports.svg", tone: "light" },
    { name: "FanCode", src: "assets/clients/fancode.svg", tone: "dark" },
    { name: "Procam", src: "assets/clients/procam.svg", tone: "dark" },
    { name: "Seattle Orcas", src: "assets/clients/seattle-orcas.svg", tone: "light" },
    { name: "Zee", src: "assets/clients/zee.svg", tone: "dark" },
    { name: "Hockey India", src: "assets/clients/hockey-india.svg", tone: "light" },
  ];

  const HOLD_OPEN_MS = 6000;
  const WAIT_CLOSED_MS = 2000;

  function initClientsFolder() {
    const section = document.getElementById("clients");
    const stage = document.getElementById("clients-stage");
    const rail = document.getElementById("clients-logo-rail");
    const folderBtn = document.getElementById("clients-folder-btn");
    const autoCursor = document.getElementById("folder-auto-cursor");
    const ripple = folderBtn ? folderBtn.querySelector(".folder-click-ripple") : null;

    if (!section || !stage || !rail || !folderBtn) {
      return;
    }

    const frag = document.createDocumentFragment();
    const cards = [];

    CLIENTS.forEach((client) => {
      const card = document.createElement("div");
      card.className = `client-logo-card client-logo-card--${client.tone}`;
      card.setAttribute("role", "listitem");
      card.setAttribute("title", client.name);

      const img = document.createElement("img");
      img.src = client.src;
      img.alt = `${client.name} logo`;
      img.loading = "eager";
      img.decoding = "async";
      img.draggable = false;

      const label = document.createElement("span");
      label.className = "client-logo-name";
      label.textContent = client.name;

      card.appendChild(img);
      card.appendChild(label);
      frag.appendChild(card);
      cards.push(card);
    });

    rail.appendChild(frag);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animRaf = null;
    let cycleTimer = null;
    let cursorTimer = null;
    let activeCursorAnim = null;
    let isOpen = false;
    let isInView = false;
    let cycleStarted = false;

    const clearTimers = () => {
      if (cycleTimer !== null) {
        clearTimeout(cycleTimer);
        cycleTimer = null;
      }
      if (cursorTimer !== null) {
        clearTimeout(cursorTimer);
        cursorTimer = null;
      }
      if (activeCursorAnim) {
        activeCursorAnim.cancel();
        activeCursorAnim = null;
      }
      folderBtn.classList.remove("is-pressing");
      if (autoCursor) {
        autoCursor.style.opacity = "0";
      }
    };

    const measureOrigins = () => {
      const folderRect = folderBtn.getBoundingClientRect();
      const originCenterX = folderRect.left + folderRect.width / 2;
      const originCenterY = folderRect.top + folderRect.height * 0.56;

      // Batch all style writes before reading layout rects to avoid 11 interleaved reflows.
      const prevTransforms = cards.map((card) => {
        const prev = card.style.transform;
        card.style.transform = "translate3d(0, 0, 0) scale(1)";
        return prev;
      });

      const origins = cards.map((card) => {
        const rect = card.getBoundingClientRect();
        return {
          dx: originCenterX - (rect.left + rect.width / 2),
          dy: originCenterY - (rect.top + rect.height / 2),
        };
      });

      cards.forEach((card, index) => {
        card.style.transform = prevTransforms[index];
      });

      return origins;
    };

    const resetClosedInstant = () => {
      if (animRaf !== null) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }
      const origins = measureOrigins();
      cards.forEach((card, i) => {
        const { dx, dy } = origins[i];
        card.style.opacity = "0";
        card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
          1
        )}px, -160px) scale(0.26) rotateX(42deg)`;
      });
    };

    resetClosedInstant();

    window.addEventListener(
      "resize",
      () => {
        if (!isOpen && animRaf === null) {
          resetClosedInstant();
        }
      },
      { passive: true }
    );

    const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

    const run3DOpenAnimation = (onComplete) => {
      if (animRaf !== null) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }

      const origins = measureOrigins();

      if (prefersReducedMotion.matches) {
        cards.forEach((card) => {
          card.style.opacity = "1";
          card.style.transform = "";
        });
        if (onComplete) {
          onComplete();
        }
        return;
      }

      stage.classList.add("is-animating");
      const mid = (cards.length - 1) / 2;
      const duration = 1750;
      const stagger = 92;
      const startTime = performance.now();

      const step = (now) => {
        let allDone = true;

        for (let i = 0; i < cards.length; i += 1) {
          const elapsed = now - startTime - i * stagger;
          if (elapsed <= 0) {
            allDone = false;
            const { dx, dy } = origins[i];
            cards[i].style.opacity = "0";
            cards[i].style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
              1
            )}px, -160px) scale(0.26) rotateX(42deg)`;
            continue;
          }

          const t = Math.min(1, elapsed / duration);
          if (t < 1) {
            allDone = false;
          }

          // Smooth, soothing S-curve emergence followed by serene 3D arc line-up
          const u = easeOutQuint(t);
          const glide = easeInOutSine(t);
          const riseEase = easeInOutSine(Math.min(1, t * 1.38));
          const spreadEase = Math.pow(glide, 1.32);
          const { dx, dy } = origins[i];

          const curX = dx * (1 - spreadEase);
          const curY = dy * (1 - riseEase) - Math.sin(t * Math.PI) * 42;
          const curZ = -160 * Math.pow(1 - u, 2.1) + Math.sin(t * Math.PI) * 110;
          const rotX = 46 * Math.pow(1 - u, 2.1) - Math.sin(t * Math.PI) * 12;
          const bankSign = i < mid ? 1 : -1;
          const rotY = bankSign * Math.sin(t * Math.PI) * 26 * (1 - glide);
          const scale = 0.26 + 0.74 * u + Math.sin(t * Math.PI) * 0.08;
          const opacity = Math.min(1, easeInOutSine(Math.min(1, t * 2.6)));

          cards[i].style.opacity = opacity.toFixed(3);
          cards[i].style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(
            1
          )}px, ${curZ.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
            2
          )}deg) scale(${scale.toFixed(4)})`;
        }

        if (!allDone) {
          animRaf = requestAnimationFrame(step);
        } else {
          animRaf = null;
          stage.classList.remove("is-animating");
          cards.forEach((card) => {
            card.style.opacity = "1";
            card.style.transform = "";
          });
          if (onComplete) {
            onComplete();
          }
        }
      };

      animRaf = requestAnimationFrame(step);
    };

    const run3DCloseAnimation = (onComplete) => {
      if (animRaf !== null) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }

      const origins = measureOrigins();

      if (prefersReducedMotion.matches) {
        resetClosedInstant();
        if (onComplete) {
          onComplete();
        }
        return;
      }

      stage.classList.add("is-animating");
      const mid = (cards.length - 1) / 2;
      const duration = 1080;
      const stagger = 52;
      const lastIdx = cards.length - 1;
      const startTime = performance.now();

      const step = (now) => {
        let allDone = true;

        for (let i = 0; i < cards.length; i += 1) {
          const rev = lastIdx - i;
          const elapsed = now - startTime - rev * stagger;
          if (elapsed <= 0) {
            allDone = false;
            continue;
          }

          const t = Math.min(1, elapsed / duration);
          if (t < 1) {
            allDone = false;
          }

          const u = easeInOutSine(t);
          const gatherEase = Math.pow(u, 0.86);
          const dropEase = Math.pow(u, 1.35);
          const { dx, dy } = origins[i];

          const curX = dx * gatherEase;
          const curY = dy * dropEase - Math.sin(t * Math.PI) * 26;
          const curZ = -160 * dropEase + Math.sin(t * Math.PI) * 44;
          const rotX = 42 * dropEase;
          const bankSign = i < mid ? -1 : 1;
          const rotY = bankSign * Math.sin(t * Math.PI) * 18;
          const scale = 1 - 0.74 * u;
          const opacity = Math.max(0, 1 - Math.pow(t, 1.75));

          cards[i].style.opacity = opacity.toFixed(3);
          cards[i].style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(
            1
          )}px, ${curZ.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
            2
          )}deg) scale(${scale.toFixed(4)})`;
        }

        if (!allDone) {
          animRaf = requestAnimationFrame(step);
        } else {
          animRaf = null;
          stage.classList.remove("is-animating");
          resetClosedInstant();
          if (onComplete) {
            onComplete();
          }
        }
      };

      animRaf = requestAnimationFrame(step);
    };

    const triggerClickRipple = () => {
      if (!ripple) {
        return;
      }
      ripple.classList.remove("is-rippling");
      void ripple.offsetWidth;
      ripple.classList.add("is-rippling");
    };

    const scheduleNextOpen = () => {
      clearTimers();
      if (!isInView || document.hidden) {
        return;
      }
      // Wait 2 seconds after closing, then trigger the automated arrow click again
      cycleTimer = setTimeout(() => {
        if (isInView && !document.hidden) {
          runAutomatedClickAndOpen();
        }
      }, WAIT_CLOSED_MS);
    };

    const openWithHoldLoop = () => {
      isOpen = true;
      stage.classList.add("is-open");
      folderBtn.setAttribute("aria-expanded", "true");
      rail.setAttribute("aria-hidden", "false");

      run3DOpenAnimation(() => {
        clearTimers();
        // Keep all 11 logos lined up for 6 seconds, then return them into the folder
        cycleTimer = setTimeout(() => {
          closeAndRepeatLoop();
        }, HOLD_OPEN_MS);
      });
    };

    const closeAndRepeatLoop = () => {
      isOpen = false;
      run3DCloseAnimation(() => {
        stage.classList.remove("is-open");
        folderBtn.setAttribute("aria-expanded", "false");
        rail.setAttribute("aria-hidden", "true");
        scheduleNextOpen();
      });
    };

    const runAutomatedClickAndOpen = () => {
      clearTimers();
      if (isOpen) {
        return;
      }

      if (prefersReducedMotion.matches || !autoCursor) {
        openWithHoldLoop();
        return;
      }

      activeCursorAnim = autoCursor.animate(
        [
          {
            opacity: 0,
            transform: "translate3d(135px, 95px, 60px) scale(1.1)",
            offset: 0,
          },
          {
            opacity: 1,
            transform: "translate3d(48px, 32px, 60px) scale(1.02)",
            offset: 0.36,
          },
          {
            opacity: 1,
            transform: "translate3d(-4px, -4px, 60px) scale(1)",
            offset: 0.72,
          },
          {
            opacity: 1,
            transform: "translate3d(-4px, -1px, 46px) scale(0.84)",
            offset: 0.86,
          },
          {
            opacity: 1,
            transform: "translate3d(-4px, -4px, 60px) scale(1)",
            offset: 1,
          },
        ],
        {
          duration: 920,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );

      cursorTimer = setTimeout(() => {
        folderBtn.classList.add("is-pressing");
        triggerClickRipple();
      }, 760);

      activeCursorAnim.onfinish = () => {
        folderBtn.classList.remove("is-pressing");
        openWithHoldLoop();

        const fadeOut = autoCursor.animate(
          [
            { opacity: 1, transform: "translate3d(-4px, -4px, 60px) scale(1)" },
            { opacity: 0, transform: "translate3d(26px, 24px, 60px) scale(0.9)" },
          ],
          { duration: 420, delay: 160, easing: "ease-out", fill: "forwards" }
        );
        fadeOut.onfinish = () => {
          autoCursor.style.opacity = "0";
          if (activeCursorAnim) {
            activeCursorAnim.cancel();
            activeCursorAnim = null;
          }
          fadeOut.cancel();
        };
      };
    };

    const startCycleIfNeeded = () => {
      if (cycleStarted) {
        return;
      }
      cycleStarted = true;
      cycleTimer = setTimeout(() => {
        if (isInView && !isOpen) {
          runAutomatedClickAndOpen();
        }
      }, 650);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isInView = entry.isIntersecting;
          if (isInView) {
            if (!cycleStarted) {
              startCycleIfNeeded();
            } else if (!isOpen && animRaf === null && cycleTimer === null && !activeCursorAnim) {
              scheduleNextOpen();
            }
          }
        });
      },
      { threshold: 0.38 }
    );
    observer.observe(section);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        clearTimers();
      } else if (isInView) {
        if (isOpen && animRaf === null) {
          cycleTimer = setTimeout(() => closeAndRepeatLoop(), HOLD_OPEN_MS);
        } else if (!isOpen && animRaf === null) {
          scheduleNextOpen();
        }
      }
    });

    // Manual click restarts or toggles cleanly without breaking the infinite loop
    folderBtn.addEventListener("click", () => {
      cycleStarted = true;
      clearTimers();
      triggerClickRipple();
      if (!isOpen) {
        openWithHoldLoop();
      } else {
        closeAndRepeatLoop();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initClientsFolder);
})();
