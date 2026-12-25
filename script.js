const menuToggle = document.querySelector(".menu-toggle");
const menuClose = document.querySelector(".menu-close");
const menuOverlay = document.getElementById("full-page-menu");

function openMenu() {
  menuOverlay.removeEventListener("animationend", finishClosingMenu);
  menuOverlay.removeEventListener("animationcancel", finishClosingMenu);
  menuOverlay.classList.remove("is-closing");
  menuOverlay.inert = false;
  menuOverlay.hidden = false;
  menuToggle.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden"; // stops background scrolling
}

function finishClosingMenu(event) {
  if (event && (event.target !== menuOverlay || event.animationName !== "menu-slide-out")) return;
  menuOverlay.removeEventListener("animationend", finishClosingMenu);
  menuOverlay.removeEventListener("animationcancel", finishClosingMenu);
  menuOverlay.hidden = true;
  menuOverlay.classList.remove("is-closing");
  menuOverlay.inert = false;
  document.body.style.overflow = "";
}

function closeMenu() {
  if (menuOverlay.hidden || menuOverlay.classList.contains("is-closing")) return;
  menuToggle.setAttribute("aria-expanded", "false");
  if (menuOverlay.contains(document.activeElement)) menuToggle.focus({ preventScroll: true });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishClosingMenu();
    return;
  }

  menuOverlay.inert = true;
  menuOverlay.addEventListener("animationend", finishClosingMenu);
  menuOverlay.addEventListener("animationcancel", finishClosingMenu);
  menuOverlay.classList.add("is-closing");
}

menuToggle.addEventListener("click", openMenu);
menuClose.addEventListener("click", closeMenu);

document.querySelectorAll(".wave-link").forEach((link) => {
  const text = link.textContent;
  const accessibleText = document.createElement("span");
  accessibleText.className = "wave-sr-only";
  accessibleText.textContent = text;

  const content = document.createDocumentFragment();
  content.appendChild(accessibleText);
  let index = 0;

  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) {
      content.appendChild(document.createTextNode(part));
      return;
    }

    const word = document.createElement("span");
    word.className = "wave-word";
    word.setAttribute("aria-hidden", "true");
    Array.from(part).forEach((char) => {
      const letter = document.createElement("span");
      letter.className = "wave-letter";
      letter.dataset.char = char;
      letter.style.setProperty("--i", index++);
      letter.textContent = char;
      word.appendChild(letter);
    });
    content.appendChild(word);
  });

  link.replaceChildren(content);
});

document.querySelectorAll(".project-journal__toggle").forEach((toggle) => {
  const journal = toggle.parentElement.previousElementSibling;
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    const paused = journal.classList.toggle("is-paused");
    toggle.textContent = paused ? "Play carousel" : "Pause carousel";
  });
});

document.querySelectorAll(".about-interest").forEach((interest) => {
  const toggleInterest = () => {
    const expanded = interest.getAttribute("aria-expanded") === "true";
    interest.setAttribute("aria-expanded", String(!expanded));
  };

  interest.addEventListener("click", toggleInterest);
  interest.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleInterest();
    }
  });
});

const aboutPortrait = document.querySelector(".about-portrait");
if (aboutPortrait) {
  aboutPortrait.addEventListener("pointerenter", () => {
    aboutPortrait.classList.add("is-unblurred");
  }, { once: true });
}

// Map entrance and spotlight
const mapStage = document.getElementById("map-stage");

if (mapStage) {
  const artboardWidth = 1440;
  const artboardHeight = 1162;
  const mapSection = mapStage.closest(".map-section");
  const heroMapAnchor = document.querySelector(".hero-map-anchor");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const resizeArtboard = () => {
    mapStage.style.setProperty("--map-scale-x", mapStage.clientWidth / artboardWidth);
    mapStage.style.setProperty("--map-scale-y", mapStage.clientHeight / artboardHeight);
  };

  const positionMapAtHero = () => {
    if (!heroMapAnchor || window.matchMedia("(max-width: 1024px)").matches) {
      mapStage.style.setProperty("--hero-offset-x", "0px");
      mapStage.style.setProperty("--hero-offset-y", "0px");
      return;
    }

    const anchor = heroMapAnchor.getBoundingClientRect();
    const section = mapSection.getBoundingClientRect();
    const startWidth = heroMapAnchor.getBoundingClientRect().width;
    const startLeft = section.left + (section.width - startWidth) / 2;

    mapStage.style.setProperty("--hero-offset-x", `${anchor.left - startLeft}px`);
    mapStage.style.setProperty("--hero-offset-y", `${anchor.top - section.top}px`);
  };

  const clearSpotlight = () => {
    delete mapStage.dataset.activeZone;
  };

  const arriveAtCenter = () => {
    mapStage.classList.add("is-centered");
  };

  const returnToHero = () => {
    mapStage.classList.remove("is-arrived", "is-centered");
    clearSpotlight();
  };

  positionMapAtHero();
  resizeArtboard();
  new ResizeObserver(resizeArtboard).observe(mapStage);

  if (reducedMotion || !("IntersectionObserver" in window)) {
    arriveAtCenter();
    mapStage.classList.add("is-arrived");
  } else {
    const updateMapPosition = () => {
      const sectionTop = mapSection.getBoundingClientRect().top;
      const shouldCenter = window.scrollY > 0 && sectionTop < window.innerHeight * 0.95;

      if (shouldCenter) {
        arriveAtCenter();
      } else {
        returnToHero();
      }
    };

    window.addEventListener("scroll", updateMapPosition, { passive: true });
    window.addEventListener("resize", () => {
      positionMapAtHero();
      updateMapPosition();
    });
    updateMapPosition();
  }

  mapStage.addEventListener("transitionend", (event) => {
    if (
      event.target === mapStage &&
      ["height", "transform"].includes(event.propertyName) &&
      mapStage.classList.contains("is-centered")
    ) {
      mapStage.classList.add("is-arrived");
    }
  });

  const setSpotlight = (zone, clientX, clientY) => {
    const bounds = mapStage.getBoundingClientRect();
    mapStage.dataset.activeZone = zone.dataset.zone;
    mapStage.style.setProperty("--light-x", `${((clientX - bounds.left) / bounds.width) * 100}%`);
    mapStage.style.setProperty("--light-y", `${((clientY - bounds.top) / bounds.height) * 100}%`);
  };

  mapStage.addEventListener("pointermove", (event) => {
    const zone = event.target.closest("[data-zone]");

    if (zone) {
      setSpotlight(zone, event.clientX, event.clientY);
    } else {
      clearSpotlight();
    }
  });

  mapStage.addEventListener("pointerleave", clearSpotlight);
  mapStage.addEventListener("focusin", (event) => {
    const zone = event.target.closest("[data-zone]");

    if (zone) {
      const bounds = zone.getBoundingClientRect();
      setSpotlight(zone, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    }
  });

  mapStage.addEventListener("focusout", (event) => {
    if (!mapStage.contains(event.relatedTarget)) {
      clearSpotlight();
    }
  });
}

// Draggable map stickers
document.querySelectorAll(".draggable-sticker").forEach((sticker) => {
  let dragStartX = 0;
  let dragStartY = 0;
  let offsetStartX = 0;
  let offsetStartY = 0;

  sticker.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;

    event.preventDefault();
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    offsetStartX = Number(sticker.dataset.dragX || 0);
    offsetStartY = Number(sticker.dataset.dragY || 0);
    sticker.classList.add("is-dragging");
    sticker.setPointerCapture(event.pointerId);
  });

  sticker.addEventListener("pointermove", (event) => {
    if (!sticker.hasPointerCapture(event.pointerId)) return;

    const artboard = sticker.closest(".map-artboard");
    const scale = artboard.getBoundingClientRect().width / artboard.offsetWidth;
    const maxX = artboard.offsetWidth - sticker.offsetLeft - sticker.offsetWidth;
    const maxY = artboard.offsetHeight - sticker.offsetTop - sticker.offsetHeight;
    const offsetX = Math.max(-sticker.offsetLeft, Math.min(maxX, offsetStartX + (event.clientX - dragStartX) / scale));
    const offsetY = Math.max(-sticker.offsetTop, Math.min(maxY, offsetStartY + (event.clientY - dragStartY) / scale));

    sticker.dataset.dragX = offsetX;
    sticker.dataset.dragY = offsetY;
    sticker.style.translate = `${offsetX}px ${offsetY}px`;
  });

  const stopDrag = (event) => {
    if (!sticker.hasPointerCapture(event.pointerId)) return;

    sticker.classList.remove("is-dragging");
    sticker.releasePointerCapture(event.pointerId);
  };

  sticker.addEventListener("pointerup", stopDrag);
  sticker.addEventListener("pointercancel", stopDrag);
});

// Draggable blocks in "IN a brief way..."
document.querySelectorAll(".draggable-block").forEach((block) => {
  let dragStartX = 0;
  let dragStartY = 0;
  let offsetStartX = 0;
  let offsetStartY = 0;

  block.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    offsetStartX = Number(block.dataset.dragX || 0);
    offsetStartY = Number(block.dataset.dragY || 0);
    block.classList.add("is-dragging");
    block.setPointerCapture(event.pointerId);
  });

  block.addEventListener("pointermove", (event) => {
    if (!block.hasPointerCapture(event.pointerId)) return;
    const offsetX = offsetStartX + (event.clientX - dragStartX);
    const offsetY = offsetStartY + (event.clientY - dragStartY);
    block.dataset.dragX = offsetX;
    block.dataset.dragY = offsetY;
    block.style.translate = `${offsetX}px ${offsetY}px`;
  });

  const stopDrag = (event) => {
    if (!block.hasPointerCapture(event.pointerId)) return;
    block.classList.remove("is-dragging");
    block.releasePointerCapture(event.pointerId);
  };

  block.addEventListener("pointerup", stopDrag);
  block.addEventListener("pointercancel", stopDrag);
});

// =========================
// WORK PAGE: GENERATED SVG ROADWAY + LIVE WHITE STROKES
// =========================
const workCanvas = document.querySelector(".work-canvas");
const mapSvg = workCanvas?.querySelector(".work-map-svg");

if (workCanvas && mapSvg) {
  const svgNS = "http://www.w3.org/2000/svg";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  workCanvas.addEventListener("click", (event) => {
    const button = event.target.closest(".work-project__icon-button");
    if (button && workCanvas.contains(button)) {
      const icon = button.querySelector(".work-project__icon");
      if (!icon) return;

      const isPressed = button.getAttribute("aria-pressed") === "true";
      button.setAttribute("aria-pressed", String(!isPressed));
      icon.src = isPressed
        ? "assets/work/project-icon.svg"
        : "assets/work/project-icon-hover.svg";
      return;
    }

    const projectLink = event.target.closest(
      ".work-project--youth .work-project__title, .work-project--youth .work-project__viewport"
    );
    if (projectLink) {
      window.location.href = "work/project-1-ypwg.html";
    }

    const projectDestinations = [
      [".work-project--orbit", "work/project-2-orbit.html"],
      [".work-project--echo", "work/project-3-echo-prism.html"],
      [".work-project--len", "work/project-4-len-tay-bac.html"],
      [".work-project--verdant", "work/project-5-vd.html"]
    ];
    const projectTarget = event.target.closest(".work-project__title, .work-project__viewport");
    const destination = projectTarget && projectDestinations.find(([selector]) => projectTarget.closest(selector));
    if (destination) {
      window.location.href = destination[1];
    }
  });

  // x / y percentages inside .work-canvas (edit any coordinate to nudge a bend)
  const ROUTE_POINTS = [
    { x: 23.33, y: 11.39, dot: true }, // Start beside "Selected Works"
    { x: 37.5,  y: 20.70, dot: true, card: ".work-project--youth",   side: "left"  },
    { x: 57.08, y: 28.16, dot: true, card: ".work-project--orbit",   side: "right" },
    { x: 80.5,  y: 32.7 }, // Corner under DO NOT STOP
    { x: 84.31, y: 47.21, dot: true, card: ".work-project--echo",    side: "right" },
    { x: 80.5, y: 53.5 }, // Bend near THIS WAY sign
    { x: 64.72, y: 58.11, dot: true, card: ".work-project--len",     side: "right" },
    { x: 64.72, y: 71 }, // Bottom of vertical drop
    { x: 42.22, y: 75.5, dot: true, card: ".work-project--verdant", side: "left"  },
    { x: 21.18, y: 90.27, dot: true }, // End at spring rider
  ];

  // Keep the same dots and card associations while reshaping the road for each layout.
  const TABLET_ROUTE = [
    [24.9, 14.9], [39, 26.4], [62.2, 30], [92, 40],
    [95.7, 48.7], [92, 55], [72, 59.3], [72, 65.5],
    [45, 75.5], [50, 91.5],
  ];
  const MOBILE_ROUTE = [
    [9.2, 8.8], [32.8, 17.7], [76.1, 23.9], [87, 30],
    [95, 36.1], [87, 42], [72.6, 52.5], [72.6, 62],
    [38.1, 68.9], [47, 88.1],
  ];

  const decorations = workCanvas.querySelectorAll(".work-decoration");
  const endItems = workCanvas.querySelectorAll(
    ".work-playground-prompt, .work-playground-link"
  );
  const orbitLink = workCanvas.querySelector('.work-scroll-note[href="#orbit"]');
  const orbitProject = workCanvas.querySelector("#orbit");

  if (orbitLink && orbitProject) {
    orbitLink.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      event.preventDefault();
      if (window.location.hash !== "#orbit") {
        window.history.pushState(null, "", "#orbit");
      }
      orbitProject.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    });
  }

  // Main blue roadway stroke
  const roadPath = document.createElementNS(svgNS, "path");
  roadPath.setAttribute("class", "work-road");
  mapSvg.appendChild(roadPath);

  // Bend dots + live white connector strokes
  const nodes = [];
  ROUTE_POINTS.forEach((pt) => {
    if (!pt.dot) return;

    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("class", "work-dot");
    circle.setAttribute("r", "10");
    mapSvg.appendChild(circle);

    let cardEl = null;
    let anchorEl = null;
    let lineEl = null;

    if (pt.card) {
      cardEl = workCanvas.querySelector(pt.card);
      if (cardEl) {
        anchorEl = cardEl.querySelector(".work-project__heading") || cardEl;
        lineEl = document.createElementNS(svgNS, "line");
        lineEl.setAttribute("class", "work-white-connector");
        lineEl.setAttribute("pathLength", "100");
        // Insert behind dots so white strokes originate cleanly beneath each circle
        mapSvg.insertBefore(lineEl, circle);
      }
    }

    nodes.push({ pt, circle, cardEl, anchorEl, side: pt.side, lineEl, x: 0, y: 0, trigger: 0 });
  });

  let totalLength = 0;

  const buildRoute = () => {
    const w = workCanvas.offsetWidth;
    const h = workCanvas.offsetHeight;
    if (!w || !h) return;

    mapSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);

    const isMobile = window.matchMedia("(max-width: 600px)").matches;
    const responsiveRoute = isMobile
      ? MOBILE_ROUTE
      : window.matchMedia("(max-width: 1024px)").matches
        ? TABLET_ROUTE
        : null;
    const mobileShift = isMobile
      ? parseFloat(getComputedStyle(workCanvas).getPropertyValue("--work-mobile-shift"))
      : 0;
    const routeHeight = h - mobileShift;
    const coords = ROUTE_POINTS.map((pt, i) => ({
      x: ((responsiveRoute ? responsiveRoute[i][0] : pt.x) / 100) * w,
      y: ((responsiveRoute ? responsiveRoute[i][1] : pt.y) / 100) * routeHeight + mobileShift,
    }));

    const title = workCanvas.querySelector(".work-title-light");
    if (responsiveRoute && title) {
      const canvasRect = workCanvas.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      const scaleX = canvasRect.width / w || 1;
      const scaleY = canvasRect.height / h || 1;
      coords[0] = {
        x: (titleRect.right - canvasRect.left) / scaleX + (isMobile ? 25 : 20),
        y: (titleRect.top + titleRect.height / 2 - canvasRect.top) / scaleY,
      };
      if (isMobile) {
        const selected = workCanvas.querySelector(".work-title span:first-child");
        if (selected) {
          const selectedRight = (selected.getBoundingClientRect().right - canvasRect.left) / scaleX;
          workCanvas.style.setProperty("--work-mobile-title-end", `${selectedRight + 4}px`);
        }
      }
    }

    if (isMobile) {
      const youth = workCanvas.querySelector(".work-project--youth");
      if (youth) coords[1].x = Math.min(coords[1].x, youth.offsetLeft - 14);
    }

    const d = coords
      .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    roadPath.setAttribute("d", d);

    // Cumulative path distance so dots/cards trigger at the exact stroke tip
    const cumDist = [0];
    for (let i = 1; i < coords.length; i++) {
      const dx = coords[i].x - coords[i - 1].x;
      const dy = coords[i].y - coords[i - 1].y;
      cumDist.push(cumDist[i - 1] + Math.hypot(dx, dy));
    }

    const sumDist = cumDist[cumDist.length - 1] || 1;
    totalLength = roadPath.getTotalLength() || sumDist;
    roadPath.style.strokeDasharray = totalLength;

    let nodeIdx = 0;
    ROUTE_POINTS.forEach((pt, i) => {
      if (!pt.dot) return;
      const node = nodes[nodeIdx++];
      node.x = coords[i].x;
      node.y = coords[i].y;
      node.trigger = cumDist[i] / sumDist;
      node.circle.setAttribute("cx", node.x.toFixed(1));
      node.circle.setAttribute("cy", node.y.toFixed(1));
    });
  };

  // Keeps all 5 white strokes glued to the floating & scaling title boxes
  const updateWhiteStrokes = () => {
    const canvasRect = workCanvas.getBoundingClientRect();
    const scaleX = canvasRect.width / workCanvas.offsetWidth || 1;
    const scaleY = canvasRect.height / workCanvas.offsetHeight || 1;

    nodes.forEach(({ x, y, anchorEl, side, lineEl }) => {
      if (!lineEl || !anchorEl) return;
      const r = anchorEl.getBoundingClientRect();
      const targetX = ((side === "left" ? r.left : r.right) - canvasRect.left) / scaleX;
      const targetY = (r.top + r.height * 0.45 - canvasRect.top) / scaleY;

      lineEl.setAttribute("x1", x.toFixed(1));
      lineEl.setAttribute("y1", y.toFixed(1));
      lineEl.setAttribute("x2", targetX.toFixed(1));
      lineEl.setAttribute("y2", targetY.toFixed(1));
    });
  };

  // Sync roadway drawing + reveals to scroll position
  const updateScroll = () => {
    if (!totalLength) return;

    const canvasRect = workCanvas.getBoundingClientRect();
    const atBottom =
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40;

    const canvasHeight = canvasRect.height || 1;
    const rawProgress = (window.innerHeight * 0.65 - canvasRect.top) / canvasHeight;
    const startProgress =
      (window.innerHeight * 0.65 - (canvasRect.top + window.scrollY)) / canvasHeight;
    const acceleratedProgress = startProgress + (rawProgress - startProgress) * 1.3;
    const progress = reducedMotion || atBottom
      ? 1
      : Math.max(0, Math.min(1, acceleratedProgress));

    const drawnLen = totalLength * progress;
    roadPath.style.strokeDashoffset = totalLength - drawnLen;

    const tipY = roadPath.getPointAtLength(Math.max(0, Math.min(totalLength, drawnLen))).y;

    nodes.forEach(({ circle, cardEl, lineEl, trigger }) => {
      // Switch .toggle(...) to `if (reached) ...add("is-revealed")` if you want items to stay permanently visible
      const reached = reducedMotion || progress >= trigger - 0.005;
      circle.classList.toggle("is-revealed", reached);
      if (lineEl) lineEl.classList.toggle("is-revealed", reached);
      if (cardEl) cardEl.classList.toggle("is-revealed", reached);
    });

    decorations.forEach((el) => {
      const elCenterY = el.offsetTop + el.offsetHeight * 0.5;
      el.classList.toggle("is-revealed", reducedMotion || atBottom || tipY >= elCenterY);
    });

    const endLink = workCanvas.querySelector(".work-playground-link");
    const endLinkRect = endLink?.getBoundingClientRect();
    const endLinkVisible =
      endLinkRect && endLinkRect.bottom > 0 && endLinkRect.top < window.innerHeight;
    const showEnd = reducedMotion || atBottom || (progress >= 0.96 && endLinkVisible);

    endItems.forEach((el) => {
      el.classList.toggle("is-revealed", showEnd);
    });
  };

  buildRoute();
  updateWhiteStrokes();
  updateScroll();

  if (document.fonts) {
    document.fonts.ready.then(() => {
      if (window.matchMedia("(max-width: 1024px)").matches) {
        buildRoute();
        updateWhiteStrokes();
        updateScroll();
      }
    });
  }

  if (!reducedMotion) {
    let rafId = null;
    const tick = () => {
      updateWhiteStrokes();
      rafId = requestAnimationFrame(tick);
    };

    const visObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !rafId) {
          rafId = requestAnimationFrame(tick);
        } else if (!entry.isIntersecting && rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      });
    });
    visObserver.observe(workCanvas);
  }

  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", () => {
    buildRoute();
    updateWhiteStrokes();
    updateScroll();
  });
}

// =========================
// PLAYGROUND PAGE: DRAGGABLE PAN CANVAS + DETAIL MODAL
// =========================
const playgroundViewport = document.getElementById("playground-viewport");
const playgroundWorld = document.getElementById("playground-world");

if (playgroundViewport && playgroundWorld) {
  const playgroundCenter = document.getElementById("playground-center");
  const detailOverlay = document.getElementById("playground-detail");
  const detailClose = document.getElementById("detail-close");
  const detailImage = document.getElementById("detail-image");
  const detailTitle = document.getElementById("detail-title");
  const detailCategory = document.getElementById("detail-category");
  const detailYear = document.getElementById("detail-year");
  const detailOverview = document.getElementById("detail-overview");
  const detailCreditsWrap = document.getElementById("detail-credits-wrap");
  const detailCredits = document.getElementById("detail-credits");

  const DRAG_THRESHOLD = 6;
  const originalItems = Array.from(playgroundWorld.querySelectorAll(".playground-item"));
  const originalByCopy = new WeakMap();
  const repeatedTiles = [];

  let panX = 0;
  let panY = 0;
  let isPointerDown = false;
  let didDrag = false;
  let startX = 0;
  let startY = 0;
  let panStartX = 0;
  let panStartY = 0;
  let lastFocusedItem = null;
  let panFrame = null;
  let tileColumns = 0;
  let tileRows = 0;

  const updateTiles = () => {
    const columns = Math.ceil(playgroundViewport.clientWidth / playgroundWorld.offsetWidth);
    const rows = Math.ceil(playgroundViewport.clientHeight / playgroundWorld.offsetHeight);
    if (columns === tileColumns && rows === tileRows) return;

    repeatedTiles.forEach((tile) => tile.remove());
    repeatedTiles.length = 0;
    tileColumns = columns;
    tileRows = rows;

    const fragment = document.createDocumentFragment();
    for (let y = -1; y <= rows; y++) {
      for (let x = -1; x <= columns; x++) {
        if (x === 0 && y === 0) continue;

        const tile = document.createElement("div");
        tile.className = "playground-tile";
        tile.setAttribute("aria-hidden", "true");
        tile.style.left = `${x * 100}%`;
        tile.style.top = `${y * 100}%`;
        originalItems.forEach((item) => {
          const copy = item.cloneNode(true);
          copy.tabIndex = -1;
          copy.removeAttribute("id");
          copy.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
          originalByCopy.set(copy, item);
          tile.appendChild(copy);
        });
        repeatedTiles.push(tile);
        fragment.appendChild(tile);
      }
    }
    playgroundWorld.appendChild(fragment);
  };

  const applyPan = () => {
    const worldW = playgroundWorld.offsetWidth;
    const worldH = playgroundWorld.offsetHeight;
    const wrappedX = ((panX % worldW) - worldW) % worldW;
    const wrappedY = ((panY % worldH) - worldH) % worldH;
    playgroundWorld.style.transform = `translate3d(${wrappedX.toFixed(1)}px, ${wrappedY.toFixed(1)}px, 0)`;

    if (playgroundCenter) {
      const centerX = (playgroundViewport.clientWidth - worldW) / 2;
      const centerY = (playgroundViewport.clientHeight - worldH) / 2;
      // Keep the title's parallax continuous and bounded as the board repeats.
      const shiftX = Math.sin((panX - centerX) / worldW * 2 * Math.PI) * worldW * 0.08 / (2 * Math.PI);
      const shiftY = Math.sin((panY - centerY) / worldH * 2 * Math.PI) * worldH * 0.08 / (2 * Math.PI);
      playgroundCenter.style.translate = `${shiftX.toFixed(1)}px ${shiftY.toFixed(1)}px`;
    }
  };

  const schedulePan = () => {
    if (panFrame !== null) return;
    panFrame = requestAnimationFrame(() => {
      panFrame = null;
      applyPan();
    });
  };

  const centerWorld = () => {
    const vw = playgroundViewport.clientWidth;
    const vh = playgroundViewport.clientHeight;
    panX = (vw - playgroundWorld.offsetWidth) / 2;
    panY = (vh - playgroundWorld.offsetHeight) / 2;
    applyPan();
  };

  const openDetail = (item) => {
    lastFocusedItem = originalByCopy.get(item) || item;
    detailImage.src = item.dataset.image || "";
    detailImage.alt = item.dataset.alt || item.dataset.title || "";
    detailTitle.textContent = item.dataset.title || "";
    detailCategory.textContent = item.dataset.category || "";
    detailYear.textContent = item.dataset.year || "";
    detailOverview.textContent = item.dataset.overview || "";

    const creditsText = (item.dataset.credits || "").trim();
    if (creditsText) {
      detailCredits.textContent = creditsText;
      detailCreditsWrap.hidden = false;
    } else {
      detailCreditsWrap.hidden = true;
    }

    detailOverlay.hidden = false;
    detailClose.focus();
  };

  const closeDetail = () => {
    if (detailOverlay.hidden) return;
    detailOverlay.hidden = true;
    detailImage.src = "";
    if (lastFocusedItem?.isConnected) lastFocusedItem.focus();
  };

  // Drag to pan across the board
  playgroundViewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !detailOverlay.hidden) return;
    isPointerDown = true;
    didDrag = false;
    startX = event.clientX;
    startY = event.clientY;
    panStartX = panX;
    panStartY = panY;
  });

  playgroundViewport.addEventListener("pointermove", (event) => {
    if (!isPointerDown) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!didDrag && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      didDrag = true;
      playgroundViewport.classList.add("is-panning");
      playgroundViewport.setPointerCapture(event.pointerId);
    }

    if (didDrag) {
      panX = panStartX + dx;
      panY = panStartY + dy;
      schedulePan();
    }
  });

  const endPan = (event) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    playgroundViewport.classList.remove("is-panning");
    if (playgroundViewport.hasPointerCapture(event.pointerId)) {
      playgroundViewport.releasePointerCapture(event.pointerId);
    }
    if (didDrag) {
      setTimeout(() => {
        didDrag = false;
      }, 0);
    }
  };

  playgroundViewport.addEventListener("pointerup", endPan);
  playgroundViewport.addEventListener("pointercancel", endPan);

  // Horizontal scrolling pans the board; vertical scrolling reaches the page footer.
  playgroundViewport.addEventListener(
    "wheel",
    (event) => {
      if (!detailOverlay.hidden || (menuOverlay && !menuOverlay.hidden)) return;
      if (event.deltaX === 0) return;
      if (event.deltaY === 0) event.preventDefault();
      panX -= event.deltaX;
      schedulePan();
    },
    { passive: false }
  );

  // Click any piece (ignored if user was dragging)
  playgroundWorld.addEventListener("mousedown", (event) => {
    if (event.target.closest(".playground-tile")) event.preventDefault();
  });

  playgroundWorld.addEventListener("click", (event) => {
    const item = event.target.closest(".playground-item");
    if (!item) return;
    if (didDrag) {
      event.preventDefault();
      return;
    }
    openDetail(item);
  });

  detailClose.addEventListener("click", closeDetail);

  detailOverlay.addEventListener("click", (event) => {
    if (event.target === detailOverlay) closeDetail();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDetail();
  });

  window.addEventListener("resize", () => {
    const vw = playgroundViewport.clientWidth;
    const vh = playgroundViewport.clientHeight;
    const worldW = playgroundWorld.offsetWidth;
    const worldH = playgroundWorld.offsetHeight;
    panX = vw / 2 - ((previousViewportWidth / 2 - panX) / previousWorldWidth) * worldW;
    panY = vh / 2 - ((previousViewportHeight / 2 - panY) / previousWorldHeight) * worldH;
    previousViewportWidth = vw;
    previousViewportHeight = vh;
    previousWorldWidth = worldW;
    previousWorldHeight = worldH;
    updateTiles();
    applyPan();
  });

  updateTiles();
  centerWorld();
  let previousViewportWidth = playgroundViewport.clientWidth;
  let previousViewportHeight = playgroundViewport.clientHeight;
  let previousWorldWidth = playgroundWorld.offsetWidth;
  let previousWorldHeight = playgroundWorld.offsetHeight;
}

// =========================
// HOME MAP: TABLET & MOBILE HERO -> CENTER + RECOMMEND LINE
// =========================
const responsiveMaps = Array.from(document.querySelectorAll(".map-responsive"));

if (responsiveMaps.length > 0) {
  const heroMapAnchor = document.querySelector(".hero-map-anchor");
  const siteHeader = document.querySelector(".site-header");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  const mapStates = responsiveMaps
    .map((wrapper) => {
      const frame = wrapper.querySelector(".map-responsive__frame");
      const lineEl = wrapper.querySelector(".map-rec-line");
      if (!frame) return null;

      return {
        wrapper,
        frame,
        lineEl,
        isInlineSvg: Boolean(lineEl && lineEl.tagName.toLowerCase() === "svg"),
        segments: null,
        totalLength: 0,
      };
    })
    .filter(Boolean);

  const measureInlineSvg = (state) => {
    if (!state.lineEl) return;

    const primitives = Array.from(
      state.lineEl.querySelectorAll("path, polyline, line")
    ).filter((el) => !el.closest("defs, clipPath, mask, symbol"));

    let running = 0;
    const segments = [];

    primitives.forEach((el) => {
      if (typeof el.getTotalLength !== "function") return;
      const stroke = window.getComputedStyle(el).stroke;
      if (!stroke || stroke === "none") return;

      const len = el.getTotalLength();
      if (!len) return;

      el.style.strokeDasharray = `${len}`;
      segments.push({ el, len, start: running });
      running += len;
    });

    if (running > 0) {
      state.segments = segments;
      state.totalLength = running;
    }
  };

  const updateResponsiveMaps = () => {
    const vh = window.innerHeight || 1;
    const scrollY = window.scrollY;
    const headerHeight = siteHeader ? siteHeader.offsetHeight : 96;
    const anchorRect = heroMapAnchor ? heroMapAnchor.getBoundingClientRect() : null;

    mapStates.forEach((state) => {
      if (window.getComputedStyle(state.wrapper).display === "none") return;

      // Measure the un-transformed wrapper so coordinates never jitter
      const rect = state.wrapper.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const frameWidth = state.frame.offsetWidth || rect.width;
      const frameHeight = state.frame.offsetHeight || rect.height;

      // Compute exact starting position & scale from .hero-map-anchor
      if (anchorRect && anchorRect.width > 0) {
        const frameCx = rect.left + frameWidth / 2;
        const frameCy = rect.top + frameHeight / 2;
        const anchorCx = anchorRect.left + anchorRect.width / 2;
        const anchorCy = anchorRect.top + anchorRect.height / 2;

        state.frame.style.setProperty("--peek-x", `${(anchorCx - frameCx).toFixed(1)}px`);
        state.frame.style.setProperty("--peek-y", `${(anchorCy - frameCy).toFixed(1)}px`);
        state.frame.style.setProperty("--peek-scale", `${(anchorRect.width / frameWidth).toFixed(4)}`);
      } else {
        state.frame.style.setProperty("--peek-x", "0px");
        state.frame.style.setProperty("--peek-y", "0px");
        state.frame.style.setProperty("--peek-scale", "1");
      }

      const wrapperDocTop = rect.top + scrollY;
      const targetTop = Math.max(headerHeight + 16, (vh - frameHeight) / 2);
      const endScroll = Math.max(120, wrapperDocTop - targetTop);

      // Phase 1: Glide from .hero-map-anchor (0) to centered below header (1)
      const settle = reducedMotion ? 1 : clamp(scrollY / endScroll, 0, 1);
      state.frame.style.setProperty("--settle", settle.toFixed(4));
      state.wrapper.classList.toggle("is-settled", reducedMotion || settle >= 0.88);

      // Phase 2: Draw recommend line so it finishes right as the map lands centered
      if (!state.lineEl) return;

      const lineStart = endScroll * 0.55;
      const lineEnd = endScroll;
      const lineProgress = reducedMotion
        ? 1
        : clamp((scrollY - lineStart) / Math.max(1, lineEnd - lineStart), 0, 1);

      if (state.isInlineSvg) {
        if (!state.segments || state.totalLength === 0) {
          measureInlineSvg(state);
        }

        if (state.segments && state.totalLength > 0) {
          state.segments.forEach(({ el, len, start }) => {
            const segStart = start / state.totalLength;
            const segEnd = (start + len) / state.totalLength;
            const local = clamp((lineProgress - segStart) / (segEnd - segStart), 0, 1);

            el.style.opacity = local > 0 ? "1" : "0";
            el.style.strokeDashoffset = `${len * (1 - local)}`;
          });
          return;
        }
      }

      state.lineEl.style.clipPath = `inset(0 0 ${(1 - lineProgress) * 100}% 0)`;
    });
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateResponsiveMaps();
      ticking = false;
    });
  };

  updateResponsiveMaps();
  window.addEventListener("load", scheduleUpdate);
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", () => {
    mapStates.forEach((state) => {
      state.segments = null;
      state.totalLength = 0;
    });
    scheduleUpdate();
  });
}

// =========================
// PAGE LOADER (REAL PROGRESS + 3 TRAFFIC LIGHT STATES)
// =========================
const pageLoader = document.getElementById("page-loader");

if (pageLoader) {
  const percentEl = document.getElementById("loader-percent");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Uncomment this wrapper after testing if you only want it once per visit:
  // if (sessionStorage.getItem("homeLoaderSeen") === "true") {
  //   pageLoader.hidden = true;
  // } else {
  //   sessionStorage.setItem("homeLoaderSeen", "true");

  document.documentElement.classList.add("is-loading");
  document.body.classList.add("is-loading");

  const startTime = performance.now();
  const minDuration = reducedMotion ? 150 : 5000; // ensures all 3 lights visibly play
  const holdAtFullMs = reducedMotion ? 0 : 400;   // brief beat on green LOADING 100%
  const maxWaitMs = 8000;                         // failsafe against stuck assets

  const trackedImages = Array.from(document.images).filter(
    (img) => !pageLoader.contains(img) && img.loading !== "lazy"
  );

  let loadedCount = 0;
  let windowLoaded = document.readyState === "complete";
  let forceDone = false;
  let displayed = 0;
  let finished = false;
  const seen = new WeakSet();

  const markLoaded = (img) => {
    if (seen.has(img)) return;
    seen.add(img);
    loadedCount += 1;
  };

  trackedImages.forEach((img) => {
    if (img.complete) {
      markLoaded(img);
    } else {
      img.addEventListener("load", () => markLoaded(img), { once: true });
      img.addEventListener("error", () => markLoaded(img), { once: true });
    }
  });

  window.addEventListener("load", () => {
    windowLoaded = true;
    trackedImages.forEach(markLoaded);
  }, { once: true });

  setTimeout(() => {
    forceDone = true;
  }, maxWaitMs);

  const renderProgress = (value) => {
    const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
    pageLoader.style.setProperty("--loader-progress", (pct / 100).toFixed(3));
    if (percentEl) percentEl.textContent = `${pct}%`;

    // Matches your mockups: <30% yellow, 30–99% pink, 100% green
    // Swap "yellow" and "pink" if you prefer pink (stop) -> yellow -> green
    pageLoader.dataset.light = pct >= 100 ? "green" : pct >= 30 ? "pink" : "yellow";
  };

  const dismissLoader = () => {
    document.documentElement.classList.remove("is-loading");
    document.body.classList.remove("is-loading");
    pageLoader.classList.add("is-done");
    setTimeout(() => {
      pageLoader.hidden = true;
    }, 500);
  };

  const tick = (now) => {
    if (finished) return;

    const elapsed = now - startTime;
    const total = trackedImages.length;
    const assetProgress =
      total === 0 ? (windowLoaded ? 1 : 0.9) : loadedCount / total;
    const timeProgress = Math.min(1, elapsed / minDuration);
    const target = forceDone ? 1 : Math.min(assetProgress, timeProgress);

    displayed += (target - displayed) * (reducedMotion ? 1 : 0.14);

    if (target >= 1 && displayed > 0.992) {
      displayed = 1;
      renderProgress(1);
      finished = true;
      setTimeout(dismissLoader, holdAtFullMs);
      return;
    }

    renderProgress(displayed);
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);

  // } // <-- uncomment together with the sessionStorage block above
}

// =========================
// SCROLL-DRIVEN REVEAL
// =========================
document.querySelectorAll(".project-detail .project-copy__section, .project-detail .project-media__group")
  .forEach((el) => el.classList.add("reveal"));

const revealElements = document.querySelectorAll(".reveal");

if (revealElements.length > 0) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const progressByElement = new Map();
  let revealFrame = null;

  const updateReveals = () => {
    revealFrame = null;
    if (reducedMotion.matches) return;

    revealElements.forEach((el) => {
      const previous = progressByElement.get(el);
      const offset = previous === undefined ? 0 : (1 - previous) * 72;
      const top = el.getBoundingClientRect().top - offset;
      const progress = Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight * 0.5)));
      progressByElement.set(el, progress);
      el.style.setProperty("--reveal-progress", progress);
      el.classList.add("is-scroll-reveal");
    });
  };

  const scheduleReveals = () => {
    if (revealFrame === null) revealFrame = requestAnimationFrame(updateReveals);
  };

  window.addEventListener("scroll", scheduleReveals, { passive: true });
  window.addEventListener("resize", scheduleReveals);
  window.addEventListener("load", scheduleReveals, true);
  reducedMotion.addEventListener("change", scheduleReveals);
  scheduleReveals();
}

