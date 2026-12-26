/* 부송종합공구 정적 홈페이지 — 바닐라 JS (외부 라이브러리 없음) */
(function () {
  "use strict";

  /* ---------- 1. 헤더 그림자 & 모바일 메뉴 ---------- */
  var header = document.getElementById("site-header");
  var navToggle = document.getElementById("nav-toggle");
  var siteNav = document.getElementById("site-nav");

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setNavOpen(open) {
    if (!header || !navToggle) return;
    header.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (navToggle && siteNav && header) {
    navToggle.addEventListener("click", function () {
      setNavOpen(!header.classList.contains("nav-open"));
    });
    siteNav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNavOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("nav-open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (
        header.classList.contains("nav-open") &&
        !header.contains(e.target)
      ) {
        setNavOpen(false);
      }
    });
  }

  /* ---------- 2. 제품 갤러리 필터 ---------- */
  var filterButtons = Array.prototype.slice.call(
    document.querySelectorAll(".filter")
  );
  var galleryItems = Array.prototype.slice.call(
    document.querySelectorAll(".gallery-item")
  );
  var filterStatus = document.getElementById("filter-status");
  var filterLabels = {
    all: "전체",
    welding: "용접·절단",
    power: "전동공구",
    air: "공기압축기·발전기",
    saw: "절단기·원예",
    tools: "공구·안전용품",
  };
  var visibleItems = galleryItems.slice();

  function applyFilter(filter) {
    visibleItems = galleryItems.filter(function (item) {
      var show = filter === "all" || item.getAttribute("data-cat") === filter;
      item.hidden = !show;
      return show;
    });
    filterButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (filterStatus) {
      var label = filterLabels[filter] || filter;
      filterStatus.textContent =
        label + " " + visibleItems.length + "장을 보고 있습니다.";
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  /* ---------- 3. 사진 크게 보기 ---------- */
  var dialog = document.getElementById("lightbox");
  var dlgImg = document.getElementById("lightbox-img");
  var dlgCaption = document.getElementById("lightbox-caption");
  var dlgCounter = document.getElementById("lightbox-counter");
  var dlgClose = document.getElementById("lightbox-close");
  var dlgPrev = document.getElementById("lightbox-prev");
  var dlgNext = document.getElementById("lightbox-next");
  var currentIndex = 0;
  var supportsDialog = !!(dialog && typeof dialog.showModal === "function");

  function renderLightbox() {
    if (!visibleItems.length || !supportsDialog) return;
    if (currentIndex < 0) currentIndex = visibleItems.length - 1;
    if (currentIndex >= visibleItems.length) currentIndex = 0;
    var item = visibleItems[currentIndex];
    var full = item.getAttribute("data-full");
    var caption = item.getAttribute("data-caption") || "";
    var alt = item.getAttribute("data-alt") || caption;

    dlgImg.src = full;
    dlgImg.alt = alt;
    dlgCaption.textContent = caption;
    dlgCounter.textContent =
      currentIndex + 1 + " / " + visibleItems.length;
    var multiple = visibleItems.length > 1;
    dlgPrev.disabled = !multiple;
    dlgNext.disabled = !multiple;
  }

  function openLightbox(item) {
    var idx = visibleItems.indexOf(item);
    if (idx === -1) return;
    currentIndex = idx;
    if (supportsDialog) {
      renderLightbox();
      if (!dialog.open) dialog.showModal();
    } else {
      // 아주 오래된 브라우저: 새 창으로 원본 열기
      var url = item.getAttribute("data-full");
      if (url) window.open(url, "_blank", "noopener");
    }
  }

  galleryItems.forEach(function (item) {
    item.addEventListener("click", function () {
      openLightbox(item);
    });
  });

  if (supportsDialog) {
    dlgClose.addEventListener("click", function () {
      dialog.close();
    });
    dlgPrev.addEventListener("click", function () {
      currentIndex -= 1;
      renderLightbox();
    });
    dlgNext.addEventListener("click", function () {
      currentIndex += 1;
      renderLightbox();
    });
    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        currentIndex -= 1;
        renderLightbox();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        currentIndex += 1;
        renderLightbox();
      }
    });
    // 바깥(어두운 배경)을 누르면 닫기
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  /* ---------- 4. 바닥글 연도 ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
