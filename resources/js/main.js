import ePub from "epubjs";

document.addEventListener("DOMContentLoaded", () => {
  const viewer = document.getElementById("viewer");
  const zoomWrapper = document.getElementById("zoom-wrapper");

  const nextBtn = document.getElementById("next");
  const prevBtn = document.getElementById("prev");
  const modeBtn = document.getElementById("modeToggle");
  const themeBtn = document.getElementById("themeToggle");

  /* =========================
     Theme
  ========================= */
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  let darkMode = prefersDark;

  function injectTheme(contents) {
    contents.addStylesheetRules({
      "html, body": {
        background: darkMode ? "#121212" : "#ffffff",
        color: darkMode ? "#e0e0e0" : "#000000",
      },
      /* 画像は絶対に反転しない */
      img: {
        filter: "none !important",
        background: "transparent !important",
      },
      /* epub 側で背景色が強制されている場合の保険 */
      "*": {
        backgroundColor: "transparent",
      },
    });
  }

  function applyTheme() {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    themeBtn.textContent = darkMode ? "Light" : "Dark";

    /* 既に表示中の iframe にも即反映 */
    rendition.views().forEach((view) => {
      if (view?.contents) {
        injectTheme(view.contents);
      }
    });
  }

  themeBtn.addEventListener("click", () => {
    darkMode = !darkMode;
    applyTheme();
  });

  /* =========================
     EPUB
  ========================= */
  const book = ePub("/horizontal.epub");

  const rendition = book.renderTo(zoomWrapper, {
    width: "100%",
    height: "100%",
    flow: "paginated",
    spread: "auto",
    allowScriptedContent: true,
  });

  /* ページ生成時に必ず適用 */
  rendition.hooks.content.register((contents) => {
    injectTheme(contents);
  });

  rendition.display();

  /* =========================
     Pan / Zoom
  ========================= */
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let panZoomMode = false;

  const MIN_SCALE = 1;
  const MAX_SCALE = 2;

  function updateIframePointer() {
    const iframe = zoomWrapper.querySelector("iframe");
    if (iframe) {
      iframe.style.pointerEvents = panZoomMode ? "none" : "auto";
    }
  }

  rendition.on("rendered", () => {
    updateIframePointer();
    applyTheme();
  });

  function applyTransform() {
    zoomWrapper.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
  }

  function resetTransform() {
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    applyTransform();
  }

  /* モード切替 */
  modeBtn.onclick = () => {
    panZoomMode = !panZoomMode;
    modeBtn.textContent = panZoomMode ? "Normal" : "Pan / Zoom";

    updateIframePointer();
    viewer.style.cursor = panZoomMode ? "grab" : "default";

    if (!panZoomMode) resetTransform();
  };

  /* ホイールズーム */
  viewer.addEventListener(
    "wheel",
    (e) => {
      if (!panZoomMode) return;
      e.preventDefault();

      const rect = viewer.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const prev = scale;
      const delta = e.deltaY < 0 ? 1.1 : 0.9;

      scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * delta));
      const ratio = scale / prev;

      offsetX = mx - ratio * (mx - offsetX);
      offsetY = my - ratio * (my - offsetY);

      applyTransform();
    },
    { passive: false },
  );

  /* ドラッグパン */
  let dragging = false;
  let startX = 0;
  let startY = 0;

  viewer.onmousedown = (e) => {
    if (!panZoomMode) return;
    dragging = true;
    startX = e.clientX - offsetX;
    startY = e.clientY - offsetY;
    viewer.style.cursor = "grabbing";
  };

  window.onmousemove = (e) => {
    if (!dragging) return;
    offsetX = e.clientX - startX;
    offsetY = e.clientY - startY;
    applyTransform();
  };

  window.onmouseup = () => {
    dragging = false;
    viewer.style.cursor = panZoomMode ? "grab" : "default";
  };

  /* ページ送り */
  nextBtn.onclick = () => {
    resetTransform();
    rendition.next();
  };

  prevBtn.onclick = () => {
    resetTransform();
    rendition.prev();
  };
});
