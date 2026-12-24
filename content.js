(() => {
  if (window.__shortsRotatorLoaded) return;
  window.__shortsRotatorLoaded = true;

  const OVERLAY_ID = "tm-shorts-rot-overlay";
  let state = {
    active: false,
    angle: -90,
    video: null,
    origParent: null,
    origNextSibling: null,
    origStyle: "",
    currentKey: ""
  };

  function getActiveVideo() {
    const renderers = [...document.querySelectorAll("ytd-reel-video-renderer")];
    const activeRenderer =
      renderers.find((el) => el.hasAttribute("is-active") || el.getAttribute("data-is-active") === "true") ||
      renderers.find((el) => {
        const r = el.getBoundingClientRect();
        return r.height > window.innerHeight * 0.5 && r.top >= -100 && r.top < window.innerHeight * 0.5;
      });

    const videos = [...document.querySelectorAll("video")].filter((v) => v.readyState >= 1 || v.currentSrc);
    const video =
      activeRenderer?.querySelector("video") ||
      videos.find((v) => {
        const r = v.getBoundingClientRect();
        return r.width > 100 && r.height > 100;
      }) ||
      document.querySelector("video");

    const key = location.pathname + "|" + (video?.currentSrc || "");
    return { video, key };
  }

  function applyOverlayTransform(video, angle) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isSideways = Math.abs(angle % 180) === 90;

    video.style.transition = "none";
    video.style.willChange = "transform";
    video.style.position = "static";
    video.style.width = isSideways ? `${vh}px` : `${vw}px`;
    video.style.height = isSideways ? `${vw}px` : `${vh}px`;
    video.style.maxWidth = "none";
    video.style.maxHeight = "none";
    video.style.objectFit = "contain";
    video.style.transformOrigin = "center center";
    video.style.transform = `rotate(${angle}deg)`;
    video.style.pointerEvents = "none";
  }

  function closeOverlay() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (state.video && state.origParent) {
      state.video.style.cssText = state.origStyle;
      if (state.origNextSibling && state.origNextSibling.parentNode === state.origParent) {
        state.origParent.insertBefore(state.video, state.origNextSibling);
      } else {
        state.origParent.appendChild(state.video);
      }
      if (state.video.paused) {
        state.video.play().catch(() => {});
      }
    }
    if (overlay) overlay.remove();

    state = {
      active: false,
      angle: -90,
      video: null,
      origParent: null,
      origNextSibling: null,
      origStyle: "",
      currentKey: ""
    };
  }

  function openOverlay() {
    const { video, key } = getActiveVideo();
    if (!video) {
      console.warn("[ShortsRotator] video 요소를 못 찾음");
      return;
    }

    const savedAngle = state.angle;
    closeOverlay();
    state.angle = savedAngle;

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483647",
      background: "#000",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden"
    });

    const controls = document.createElement("div");
Object.assign(controls.style, {
  position: "fixed",
  top: "14px",
  right: "14px",
  zIndex: "2147483647",
  display: "flex",
  flexDirection: "column",
  gap: "8px"
});

const btnStyle =
  "padding:8px 12px;background:rgba(0,0,0,.7);color:#fff;border:1px solid #555;border-radius:6px;cursor:pointer;";

const resetBtn = document.createElement("button");
resetBtn.textContent = "ESC";
resetBtn.style.cssText = btnStyle;
resetBtn.onclick = (e) => {
  e.stopPropagation();
  closeOverlay();
};

const ccwBtn = document.createElement("button");
ccwBtn.textContent = "-90°";
ccwBtn.style.cssText = btnStyle;
ccwBtn.onclick = (e) => {
  e.stopPropagation();
  toggleAngle(-90);
};

const cwBtn = document.createElement("button");
cwBtn.textContent = "+90°";
cwBtn.style.cssText = btnStyle;
cwBtn.onclick = (e) => {
  e.stopPropagation();
  toggleAngle(90);
};

controls.append(resetBtn, ccwBtn, cwBtn);
overlay.appendChild(controls);

    
    state.origParent = video.parentNode;
    state.origNextSibling = video.nextSibling;
    state.origStyle = video.style.cssText;
    state.video = video;
    state.currentKey = key;
    state.active = true;

    overlay.appendChild(video);
    document.documentElement.appendChild(overlay);
    applyOverlayTransform(video, state.angle);
  }

  function toggleAngle(targetAngle) {
    if (state.active && state.angle === targetAngle) {
      closeOverlay();
      return;
    }
    state.angle = targetAngle;
    if (!state.active) {
      openOverlay();
    } else if (state.video) {
      applyOverlayTransform(state.video, state.angle);
    }
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type !== "TOGGLE_SHORTS_ROTATE") return;
    toggleAngle(-90);
  });

  let lastUrl = location.href;
  const watcher = new MutationObserver(() => {
    if (!state.active) return;
    const { key } = getActiveVideo();
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      closeOverlay();
      return;
    }
    if (state.currentKey && key && key !== state.currentKey) {
      closeOverlay();
    }
  });
  watcher.observe(document.documentElement, { childList: true, subtree: true, attributes: true });

  window.addEventListener("resize", () => {
    if (state.active && state.video) {
      applyOverlayTransform(state.video, state.angle);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;

    if (state.active && e.key === "Escape") {
      closeOverlay();
      return;
    }

    if (!e.ctrlKey && !e.altKey && !e.metaKey) {
      if (e.code === "NumpadDecimal") {
        e.preventDefault();
        e.stopPropagation();
        toggleAngle(-90);
      } else if (e.code === "NumpadEnter") {
        e.preventDefault();
        e.stopPropagation();
        toggleAngle(90);
      }
    }
  }, true);
})();
