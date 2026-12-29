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
      if (header.classList.contains("nav-open") && !header.contains(e.target)) {
        setNavOpen(false);
      }
    });
  }

  /* ---------- 2. 히어로 슬라이더 ---------- */
  var hero = document.getElementById("hero");
  var slides = hero ? Array.prototype.slice.call(hero.querySelectorAll(".hero-slide")) : [];
  var dots = hero ? Array.prototype.slice.call(hero.querySelectorAll(".hero-dot")) : [];
  var prevArrow = hero ? hero.querySelector(".hero-arrow.prev") : null;
  var nextArrow = hero ? hero.querySelector(".hero-arrow.next") : null;
  var currentSlide = 0;
  var slideTimer = null;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var SLIDE_MS = 6500;

  function showSlide(index) {
    if (!slides.length) return;
    currentSlide = ((index % slides.length) + slides.length) % slides.length;
    slides.forEach(function (slide, i) {
      var active = i === currentSlide;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
    });
    dots.forEach(function (dot, i) {
      var active = i === currentSlide;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function stopAuto() {
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
  }

  function startAuto() {
    if (reduceMotion || slides.length < 2) return;
    stopAuto();
    slideTimer = setInterval(function () {
      showSlide(currentSlide + 1);
    }, SLIDE_MS);
  }

  dots.forEach(function (dot, i) {
    dot.addEventListener("click", function () {
      showSlide(i);
      startAuto();
    });
  });
  if (nextArrow) {
    nextArrow.addEventListener("click", function () {
      showSlide(currentSlide + 1);
      startAuto();
    });
  }
  if (prevArrow) {
    prevArrow.addEventListener("click", function () {
      showSlide(currentSlide - 1);
      startAuto();
    });
  }
  if (hero) {
    hero.addEventListener("mouseenter", stopAuto);
    hero.addEventListener("mouseleave", startAuto);
    hero.addEventListener("focusin", stopAuto);
    hero.addEventListener("focusout", startAuto);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopAuto();
      else startAuto();
    });
    var touchStartX = null;
    hero.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
      },
      { passive: true }
    );
    hero.addEventListener(
      "touchend",
      function (e) {
        if (touchStartX === null) return;
        var dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) showSlide(currentSlide + (dx < 0 ? 1 : -1));
        touchStartX = null;
        startAuto();
      },
      { passive: true }
    );
  }
  showSlide(0);
  startAuto();

  /* ---------- 3. 제품 갤러리 필터 ---------- */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var galleryItems = Array.prototype.slice.call(document.querySelectorAll(".gallery-item"));
  var filterStatus = document.getElementById("filter-status");
  var filterLabels = {
    all: "전체",
    welding: "용접·절단",
    power: "전동공구",
    air: "공기압축기·발전기",
    saw: "절단기·원예",
    tools: "공구·안전용품"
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
      filterStatus.textContent = label + " " + visibleItems.length + "장을 보고 있습니다.";
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  // 대시보드 타일에서 분류 필터를 걸고 갤러리로 이동
  Array.prototype.slice.call(document.querySelectorAll("[data-set-filter]")).forEach(function (link) {
    link.addEventListener("click", function () {
      applyFilter(link.getAttribute("data-set-filter"));
    });
  });

  /* ---------- 4. 사진 크게 보기 ---------- */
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
    dlgCounter.textContent = currentIndex + 1 + " / " + visibleItems.length;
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
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  /* ---------- 5. 임대 품목 검색 ---------- */
  var rentalInput = document.getElementById("rental-search");
  var rentalClear = document.getElementById("rental-clear");
  var rentalStatus = document.getElementById("rental-status");
  var rentalEmpty = document.getElementById("rental-empty");
  var rentalCards = Array.prototype.slice.call(document.querySelectorAll(".rental-card"));
  var rentalTags = Array.prototype.slice.call(document.querySelectorAll(".rental-tags li"));

  function normalizeText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[\s()·._\-/]/g, "");
  }

  function applyRentalSearch() {
    if (!rentalInput || !rentalCards.length) return;
    var query = rentalInput.value.trim();
    var nq = normalizeText(query);
    var shown = 0;

    rentalCards.forEach(function (card) {
      var tags = Array.prototype.slice.call(card.querySelectorAll(".rental-tags li"));
      var cardVisible = 0;
      tags.forEach(function (li) {
        var haystack = normalizeText(li.textContent + " " + (li.getAttribute("data-alias") || ""));
        var hit = !nq || haystack.indexOf(nq) !== -1;
        li.hidden = !hit;
        li.classList.toggle("is-match", !!nq && hit);
        if (hit) {
          cardVisible += 1;
          shown += 1;
        }
      });
      card.hidden = cardVisible === 0;
    });

    if (rentalClear) rentalClear.hidden = !query;
    if (rentalEmpty) rentalEmpty.hidden = shown !== 0;
    if (rentalStatus) {
      rentalStatus.textContent = query
        ? "‘" + query + "’ 검색 결과 " + shown + "종을 보고 있습니다."
        : "전체 " + shown + "종을 보고 있습니다.";
    }
  }

  if (rentalInput) {
    rentalInput.addEventListener("input", applyRentalSearch);
    rentalInput.addEventListener("search", applyRentalSearch);
    // 초기 상태(전체 품목 수) 표시
    if (rentalStatus) {
      rentalStatus.textContent = "전체 " + rentalTags.length + "종을 보고 있습니다.";
    }
  }
  if (rentalClear && rentalInput) {
    rentalClear.addEventListener("click", function () {
      rentalInput.value = "";
      applyRentalSearch();
      rentalInput.focus();
    });
  }

  /* ---------- 6. 바닥글 연도 ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
