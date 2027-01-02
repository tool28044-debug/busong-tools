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

  /* ---------- 7. 프로테크 공식 제품 제원 팝업 + 전체 라인업 ---------- */
  /* 데이터: assets/data/protech-specs.js (window.PROTECH_SPECS)
     (주)프로테크산업 공식 홈페이지(protechweld.co.kr) 제품소개 13개 분류를 2027-01-02 수집한 값. 값은 공식 표기 그대로. */
  var SPEC_DATA = window.PROTECH_SPECS || null;
  var PROTECH_BY_ID = {};
  var PROTECH_CATS = {};
  if (SPEC_DATA && SPEC_DATA.products) {
    SPEC_DATA.products.forEach(function (p) { PROTECH_BY_ID[p.id] = p; });
    (SPEC_DATA.categories || []).forEach(function (c) { PROTECH_CATS[c.id] = c; });
  }
  var specModal = document.getElementById("protech-modal");
  var specTitle = document.getElementById("protech-modal-title");
  var specBody = document.getElementById("protech-modal-body");
  var specClose = document.getElementById("protech-modal-close");
  var specTiles = Array.prototype.slice.call(document.querySelectorAll("[data-protech]"));
  var specReturnFocus = null;

  function protechEsc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function protechTableHtml(p, hlModel) {
    if (!p.rows || !p.rows.length) return "";
    var leaf = 0;
    p.models.forEach(function (m) { leaf += m.s > 0 ? m.s : 1; });
    var sub = p.subcols && p.subcols.length ? p.subcols : null;
    var hlStart = -1, hlEnd = -1, c = 0;
    p.models.forEach(function (m) {
      var w = sub ? sub.length : (m.s > 0 ? m.s : 1);
      if (hlModel && m.n === hlModel) { hlStart = c; hlEnd = c + w; }
      c += w;
    });
    function hlClass(a, b) {
      return hlStart >= 0 && a < hlEnd && b > hlStart ? " is-hl" : "";
    }
    var thead = "";
    if (sub) {
      thead += '<tr><th scope="col" rowspan="2" class="pm-col-label">항목</th><th scope="col" rowspan="2" class="pm-col-unit">단위</th>';
      var cm = 0;
      p.models.forEach(function (m) {
        thead += '<th scope="col" colspan="' + sub.length + '" class="pm-mcol' + hlClass(cm, cm + sub.length) + '">' + protechEsc(m.n) + "</th>";
        cm += sub.length;
      });
      thead += "</tr><tr>";
      var ci = 0;
      p.models.forEach(function (m) {
        sub.forEach(function (sc) {
          thead += '<th scope="col" class="pm-subcol' + hlClass(ci, ci + 1) + '">' + protechEsc(sc) + "</th>";
          ci += 1;
        });
      });
      thead += "</tr>";
    } else {
      thead += '<tr><th scope="col" class="pm-col-label">항목</th><th scope="col" class="pm-col-unit">단위</th>';
      var cc = 0;
      p.models.forEach(function (m) {
        var w = m.s > 0 ? m.s : 1;
        thead += '<th scope="col" colspan="' + w + '" class="pm-mcol' + hlClass(cc, cc + w) + '">' + protechEsc(m.n) + "</th>";
        cc += w;
      });
      thead += "</tr>";
    }
    var tbody = "";
    p.rows.forEach(function (row) {
      if (row.sec) {
        tbody += '<tr class="pm-sec"><th colspan="' + (leaf + 2) + '" scope="colgroup">' + protechEsc(row.sec) + "</th></tr>";
        return;
      }
      var label = protechEsc(row.l || "");
      if (row.k) label += ' <em>' + protechEsc(row.k) + "</em>";
      var tr = '<tr><th scope="row"><span class="pm-row-label">' + label + "</span>";
      if (row.e) tr += '<span class="pm-row-en">' + protechEsc(row.e) + "</span>";
      tr += '</th><td class="pm-unit">' + protechEsc(row.u || "-") + "</td>";
      var v = (row.v || []).slice();
      if (v.length === 1 && leaf > 1) {
        var fill = [];
        for (var fi = 0; fi < leaf; fi++) fill.push(v[0]);
        v = fill;
      }
      var idx = 0;
      while (idx < leaf) {
        var val = v[idx] == null ? "" : v[idx];
        var j = idx + 1;
        while (j < leaf && (v[j] == null ? "" : v[j]) === val) j++;
        var span = j - idx;
        tr += '<td class="pm-val' + hlClass(idx, j) + '"' + (span > 1 ? ' colspan="' + span + '"' : "") + ">" + (val === "" ? "–" : protechEsc(val)) + "</td>";
        idx = j;
      }
      tr += "</tr>";
      tbody += tr;
    });
    var multi = leaf > 1 ? " is-multi" : "";
    return (
      '<div class="pm-table-wrap" role="region" aria-label="' + protechEsc(p.name) + ' 표준사양표"' + (leaf > 1 ? ' tabindex="0"' : "") + ">" +
      '<table class="spec-table pm-table' + multi + '"><caption class="sr-only">' + protechEsc(p.name) + " 표준사양</caption><thead>" + thead + "</thead><tbody>" + tbody + "</tbody></table></div>"
    );
  }

  function protechFeaturesHtml(p) {
    if (!p.features || !p.features.length) return "";
    return (
      '<section class="pm-block pm-features" aria-label="주요 특징"><h3 class="pm-section-title">주요 특징</h3><ul class="welder-points">' +
      p.features.map(function (f) { return "<li>" + protechEsc(f) + "</li>"; }).join("") +
      "</ul></section>"
    );
  }

  function protechAccHtml(p) {
    if (!p.acc || !p.acc.length) return "";
    var title = p.accTitle || "표준부속품";
    return (
      '<section class="pm-block" aria-label="' + protechEsc(title) + '"><h3 class="pm-section-title">' + protechEsc(title) + '</h3><ul class="pm-extras">' +
      p.acc.map(function (item) { return "<li>" + protechEsc(item) + "</li>"; }).join("") +
      "</ul></section>"
    );
  }

  function protechNotesHtml(p) {
    if (!p.notes || !p.notes.length) return "";
    return '<ul class="pm-notes">' + p.notes.map(function (n) { return "<li>" + protechEsc(n) + "</li>"; }).join("") + "</ul>";
  }

  function protechSourceHtml(p) {
    if (document.documentElement.hasAttribute("data-wide")) {
      // 미니앱: 외부 주소 대신 출처 텍스트로 표기
      return "출처: " + protechEsc((SPEC_DATA.meta && SPEC_DATA.meta.maker) || "(주)프로테크산업") + " 공식 사양 (" + protechEsc((SPEC_DATA.meta && SPEC_DATA.meta.siteLabel) || "www.protechweld.co.kr") + ")";
    }
    return (
      '출처: <a href="' + protechEsc(p.url) + '" target="_blank" rel="noopener">(주)프로테크산업 공식 사양</a> <span class="sr-only">(새 창 열림)</span>'
    );
  }

  function renderProtech(p, hlModel) {
    if (!specBody || !p) return;
    var catName = p.catName || (PROTECH_CATS[p.cat] || {}).name || "";
    var top =
      '<div class="pm-top">' +
      '<figure class="pm-media">' +
      '<img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("프로테크 " + p.name + " 공식 제품 사진")) + '" decoding="async" />' +
      "<figcaption>(주)프로테크산업 공식 제품 사진</figcaption>" +
      "</figure>" +
      '<div class="pm-info">' +
      '<p class="pm-cat">' + protechEsc(catName) + "</p>" +
      (p.lead ? '<p class="pm-lead">' + protechEsc(p.lead) + "</p>" : "") +
      (p.desc && p.desc !== p.lead ? '<p class="pm-desc">' + protechEsc(p.desc) + "</p>" : "") +
      '<p class="welder-price pm-price"><span class="welder-price-label">가격</span><strong>전화 문의 <a href="tel:0638311522">063-831-1522</a></strong></p>' +
      '<a class="btn btn-primary pm-call" href="tel:0638311522"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg><span>전화 문의하기 · 063-831-1522</span></a>' +
      "</div>" +
      "</div>";

    var table = protechTableHtml(p, hlModel);
    var tableBlock = "";
    if (table) {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3>' + table + "</section>";
    } else {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3><p class="pm-nospec">공식 페이지에 별도의 표준사양표가 없습니다. 자세한 제원은 전화(063-831-1522)로 문의해 주세요.</p></section>';
    }

    specTitle.textContent = p.title || p.name;
    specBody.innerHTML =
      top +
      protechFeaturesHtml(p) +
      tableBlock +
      protechAccHtml(p) +
      protechNotesHtml(p) +
      '<p class="spec-source pm-source">' + protechSourceHtml(p) + "</p>";
    specBody.scrollTop = 0;
  }

  function openProtechById(id, trigger) {
    var p = PROTECH_BY_ID[id];
    if (!p || !specModal) return;
    specReturnFocus = trigger || null;
    renderProtech(p, null);
    if (typeof specModal.showModal === "function") {
      if (!specModal.open) specModal.showModal();
    } else {
      specModal.setAttribute("open", "");
    }
    document.documentElement.classList.add("modal-open");
    if (specClose) specClose.focus();
  }

  function closeProtech() {
    if (!specModal) return;
    if (typeof specModal.close === "function") {
      if (specModal.open) specModal.close();
    } else {
      specModal.removeAttribute("open");
      document.documentElement.classList.remove("modal-open");
    }
  }

  specTiles.forEach(function (tile) {
    tile.addEventListener("click", function () {
      openProtechById(tile.getAttribute("data-protech"), tile);
    });
  });

  if (specModal) {
    if (specClose) specClose.addEventListener("click", closeProtech);
    specModal.addEventListener("click", function (e) {
      if (e.target === specModal) closeProtech();
    });
    specModal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeProtech();
    });
    specModal.addEventListener("close", function () {
      document.documentElement.classList.remove("modal-open");
      if (specReturnFocus) {
        specReturnFocus.focus();
        specReturnFocus = null;
      }
    });
  }

  /* ---------- 8. 프로테크 공식 라인업 (카테고리 탭 + 전체 제품 카드) ---------- */
  var lineupEl = document.getElementById("protech-lineup");
  if (lineupEl && SPEC_DATA && SPEC_DATA.products && SPEC_DATA.products.length) {
    var plTabs = document.getElementById("protech-tabs");
    var plGrid = document.getElementById("protech-grid");
    var plStatus = document.getElementById("protech-status");
    var plNote = document.getElementById("protech-count");
    var plState = { cat: "all" };

    if (plNote) {
      var mm = SPEC_DATA.meta || {};
      plNote.textContent = "(주)프로테크산업 공식 홈페이지 제품소개 " + (mm.categories || 13) + "개 분류 · " + (mm.totalProducts || SPEC_DATA.products.length) + "개 제품 페이지 (2027-01-02 조회)";
    }

    var renderTabs = function () {
      if (!plTabs) return;
      var counts = { all: SPEC_DATA.products.length };
      SPEC_DATA.products.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var html = '<button type="button" class="filter' + (plState.cat === "all" ? " is-active" : "") + '" data-pc-cat="all" aria-pressed="' + (plState.cat === "all") + '">전체 <span class="filter-count">' + counts.all + "</span></button>";
      (SPEC_DATA.categories || []).forEach(function (c) {
        if (!counts[c.id]) return;
        var active = plState.cat === c.id;
        html += '<button type="button" class="filter' + (active ? " is-active" : "") + '" data-pc-cat="' + protechEsc(c.id) + '" aria-pressed="' + active + '">' + protechEsc(c.tab || c.name) + ' <span class="filter-count">' + counts[c.id] + "</span></button>";
      });
      plTabs.innerHTML = html;
    };

    var renderGrid = function () {
      if (!plGrid) return;
      var list = SPEC_DATA.products.filter(function (p) { return plState.cat === "all" || p.cat === plState.cat; });
      plGrid.innerHTML = list.map(function (p) {
        var catName = p.catName || (PROTECH_CATS[p.cat] || {}).name || "";
        var models = p.models.map(function (m) { return m.n; }).join(" · ");
        var modelLine = "";
        if (p.models.length > 1) modelLine = models;
        else if (models && models !== p.name) modelLine = "사양표 모델명 " + models;
        return (
          '<button type="button" class="pc-card" data-protech-id="' + protechEsc(p.id) + '" aria-haspopup="dialog" aria-controls="protech-modal">' +
          '<span class="pc-thumb"><img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("프로테크 " + p.name + " 공식 제품 사진")) + '" loading="lazy" decoding="async" /></span>' +
          '<span class="pc-body">' +
          '<span class="pc-cat">' + protechEsc(catName) + "</span>" +
          '<strong class="pc-name">' + protechEsc(p.name) + "</strong>" +
          (modelLine ? '<span class="pc-models">' + protechEsc(modelLine) + "</span>" : "") +
          (p.lead ? '<span class="pc-lead">' + protechEsc(p.lead) + "</span>" : "") +
          '<span class="pc-more">공식 제원 보기' + (p.rows && p.rows.length ? " · " + (p.rows.filter(function (r) { return r.l; }).length) + "개 항목" : " · 사양표 없음") + "</span>" +
          "</span></button>"
        );
      }).join("");
      if (plStatus) {
        var catName = plState.cat === "all" ? "" : ((PROTECH_CATS[plState.cat] || {}).name || "");
        plStatus.textContent = (catName ? catName + " · " : "") + list.length + "개 제품 페이지를 보고 있습니다.";
      }
      var btns = plTabs ? plTabs.querySelectorAll("[data-pc-cat]") : [];
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute("data-pc-cat") === plState.cat;
        btns[i].classList.toggle("is-active", on);
        btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    };

    if (plTabs) {
      plTabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-pc-cat]");
        if (!b) return;
        plState.cat = b.getAttribute("data-pc-cat") || "all";
        renderTabs();
        renderGrid();
      });
    }
    if (plGrid) {
      plGrid.addEventListener("click", function (e) {
        var card = e.target.closest("[data-protech-id]");
        if (!card) return;
        openProtechById(card.getAttribute("data-protech-id"), card);
      });
    }
    renderTabs();
    renderGrid();
  }

  /* ---------- 9. 코리아나용접기 공식 아크·알곤 제원 팝업 + 라인업 ---------- */
  /* 데이터: assets/data/koreana-specs.js (window.KOREANA_SPECS)
     코리아나용접기 공식 홈페이지(koreanawelding.com) 아크 용접기 10종 · 알곤 용접기 4종을 2027-01-02 수집한 값. 값은 공식 표기 그대로. */
  var KSPEC = window.KOREANA_SPECS || null;
  var K_BY_ID = {};
  var K_CATS = {};
  if (KSPEC && KSPEC.products) {
    KSPEC.products.forEach(function (p) { K_BY_ID[p.id] = p; });
    (KSPEC.categories || []).forEach(function (c) { K_CATS[c.id] = c; });
  }
  var kModal = document.getElementById("koreana-modal");
  var kTitle = document.getElementById("koreana-modal-title");
  var kBody = document.getElementById("koreana-modal-body");
  var kClose = document.getElementById("koreana-modal-close");
  var kReturnFocus = null;

  function koreanaSourceHtml(p) {
    var meta = (KSPEC && KSPEC.meta) || {};
    var maker = meta.maker || "코리아나용접기";
    var siteLabel = meta.siteLabel || "koreanawelding.com";
    if (document.documentElement.hasAttribute("data-wide")) {
      // 미니앱: 외부 주소 대신 출처 텍스트로 표기
      return "출처: " + protechEsc(maker) + " 공식 사양 (" + protechEsc(siteLabel) + ")";
    }
    var html = '출처: <a href="' + protechEsc(p.url) + '" target="_blank" rel="noopener">' + protechEsc(maker) + ' 공식 제품 페이지</a> <span class="sr-only">(새 창 열림)</span>';
    if (p.manual && p.manual.url) {
      html += ' · <a href="' + protechEsc(p.manual.url) + '" target="_blank" rel="noopener">' + protechEsc(p.manual.name || "공식 사용설명서") + '</a> <span class="sr-only">(새 창 열림)</span>';
    }
    return html;
  }

  function renderKoreana(p) {
    if (!kBody || !p) return;
    var meta = (KSPEC && KSPEC.meta) || {};
    var catName = p.catName || (K_CATS[p.cat] || {}).name || "";
    var top =
      '<div class="pm-top">' +
      '<figure class="pm-media">' +
      '<img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("코리아나용접기 " + p.name + " 공식 제품 사진")) + '" decoding="async" />' +
      "<figcaption>" + protechEsc(meta.photoCredit || "코리아나용접기 공식 제품 사진") + "</figcaption>" +
      "</figure>" +
      '<div class="pm-info">' +
      '<p class="pm-cat">' + protechEsc(catName) + (p.subtitle ? " · " + protechEsc(p.subtitle) : "") + "</p>" +
      (p.lead ? '<p class="pm-lead">' + protechEsc(p.lead) + "</p>" : "") +
      (p.desc && p.desc !== p.lead ? '<p class="pm-desc">' + protechEsc(p.desc) + "</p>" : "") +
      '<p class="welder-price pm-price"><span class="welder-price-label">가격</span><strong>전화 문의 <a href="tel:0638311522">063-831-1522</a></strong></p>' +
      '<a class="btn btn-primary pm-call" href="tel:0638311522"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg><span>전화 문의하기 · 063-831-1522</span></a>' +
      "</div>" +
      "</div>";

    var table = protechTableHtml(p, null);
    var tableBlock = "";
    if (table) {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3>' + table + "</section>";
    } else {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3><p class="pm-nospec">공식 페이지에 별도의 표준사양표가 없습니다. 자세한 제원은 전화(063-831-1522)로 문의해 주세요.</p></section>';
    }

    kTitle.textContent = p.title || p.name;
    kBody.innerHTML =
      top +
      protechFeaturesHtml(p) +
      tableBlock +
      protechAccHtml(p) +
      protechNotesHtml(p) +
      '<p class="spec-source pm-source">' + koreanaSourceHtml(p) + "</p>";
    kBody.scrollTop = 0;
  }

  function openKoreanaById(id, trigger) {
    var p = K_BY_ID[id];
    if (!p || !kModal) return;
    kReturnFocus = trigger || null;
    renderKoreana(p);
    if (typeof kModal.showModal === "function") {
      if (!kModal.open) kModal.showModal();
    } else {
      kModal.setAttribute("open", "");
    }
    document.documentElement.classList.add("modal-open");
    if (kClose) kClose.focus();
  }

  function closeKoreana() {
    if (!kModal) return;
    if (typeof kModal.close === "function") {
      if (kModal.open) kModal.close();
    } else {
      kModal.removeAttribute("open");
      document.documentElement.classList.remove("modal-open");
    }
  }

  if (kModal) {
    if (kClose) kClose.addEventListener("click", closeKoreana);
    kModal.addEventListener("click", function (e) {
      if (e.target === kModal) closeKoreana();
    });
    kModal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeKoreana();
    });
    kModal.addEventListener("close", function () {
      document.documentElement.classList.remove("modal-open");
      if (kReturnFocus) {
        kReturnFocus.focus();
        kReturnFocus = null;
      }
    });
  }

  /* ---------- 10. 코리아나용접기 공식 아크·알곤 라인업 (탭 + 제품 카드) ---------- */
  var kLineupEl = document.getElementById("koreana-lineup");
  if (kLineupEl && KSPEC && KSPEC.products && KSPEC.products.length) {
    var klTabs = document.getElementById("koreana-tabs");
    var klGrid = document.getElementById("koreana-grid");
    var klStatus = document.getElementById("koreana-status");
    var klNote = document.getElementById("koreana-count");
    var klState = { cat: "all" };

    if (klNote) {
      var km = KSPEC.meta || {};
      klNote.textContent = "코리아나용접기 공식 홈페이지 아크 용접기 · 알곤 용접기 " + (km.totalProducts || KSPEC.products.length) + "개 제품 페이지 (2027-01-02 조회)";
    }

    var renderKTabs = function () {
      if (!klTabs) return;
      var counts = { all: KSPEC.products.length };
      KSPEC.products.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var html = '<button type="button" class="filter' + (klState.cat === "all" ? " is-active" : "") + '" data-kc-cat="all" aria-pressed="' + (klState.cat === "all") + '">전체 <span class="filter-count">' + counts.all + "</span></button>";
      (KSPEC.categories || []).forEach(function (c) {
        if (!counts[c.id]) return;
        var active = klState.cat === c.id;
        html += '<button type="button" class="filter' + (active ? " is-active" : "") + '" data-kc-cat="' + protechEsc(c.id) + '" aria-pressed="' + active + '">' + protechEsc(c.tab || c.name) + ' <span class="filter-count">' + counts[c.id] + "</span></button>";
      });
      klTabs.innerHTML = html;
    };

    var renderKGrid = function () {
      if (!klGrid) return;
      var list = KSPEC.products.filter(function (p) { return klState.cat === "all" || p.cat === klState.cat; });
      klGrid.innerHTML = list.map(function (p) {
        var catName = p.catName || (K_CATS[p.cat] || {}).name || "";
        var models = p.models.map(function (m) { return m.n; }).join(" · ");
        var modelLine = "";
        if (p.models.length > 1) modelLine = models;
        else if (models && models !== p.name) modelLine = "사양표 모델명 " + models;
        return (
          '<button type="button" class="pc-card" data-koreana-id="' + protechEsc(p.id) + '" aria-haspopup="dialog" aria-controls="koreana-modal">' +
          '<span class="pc-thumb"><img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("코리아나용접기 " + p.name + " 공식 제품 사진")) + '" loading="lazy" decoding="async" /></span>' +
          '<span class="pc-body">' +
          '<span class="pc-cat">' + protechEsc(catName) + "</span>" +
          '<strong class="pc-name">' + protechEsc(p.name) + "</strong>" +
          (modelLine ? '<span class="pc-models">' + protechEsc(modelLine) + "</span>" : "") +
          (p.lead ? '<span class="pc-lead">' + protechEsc(p.lead) + "</span>" : "") +
          '<span class="pc-more">공식 제원 보기' + (p.rows && p.rows.length ? " · " + (p.rows.filter(function (r) { return r.l; }).length) + "개 항목" : " · 사양표 없음") + "</span>" +
          "</span></button>"
        );
      }).join("");
      if (klStatus) {
        var activeCat = klState.cat === "all" ? "" : ((K_CATS[klState.cat] || {}).name || "");
        klStatus.textContent = (activeCat ? activeCat + " · " : "") + list.length + "개 제품 페이지를 보고 있습니다.";
      }
      var btns = klTabs ? klTabs.querySelectorAll("[data-kc-cat]") : [];
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute("data-kc-cat") === klState.cat;
        btns[i].classList.toggle("is-active", on);
        btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    };

    if (klTabs) {
      klTabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-kc-cat]");
        if (!b) return;
        klState.cat = b.getAttribute("data-kc-cat") || "all";
        renderKTabs();
        renderKGrid();
      });
    }
    if (klGrid) {
      klGrid.addEventListener("click", function (e) {
        var card = e.target.closest("[data-koreana-id]");
        if (!card) return;
        openKoreanaById(card.getAttribute("data-koreana-id"), card);
      });
    }
    renderKTabs();
    renderKGrid();
  }

  /* ---------- 11. 아세아용접기 공식 제원 팝업 + 라인업 ---------- */
  /* 데이터: assets/data/asea-specs.js (window.ASEA_SPECS)
     아세아웰딩(주) 공식 홈페이지(aseawelding.co.kr) 제품소개 중 부송종합공구 취급 13개 모델을 2027-01-02 수집한 값. 값은 공식 표기 그대로. */
  var ASPEC = window.ASEA_SPECS || null;
  var A_BY_ID = {};
  var A_CATS = {};
  if (ASPEC && ASPEC.products) {
    ASPEC.products.forEach(function (p) { A_BY_ID[p.id] = p; });
    (ASPEC.categories || []).forEach(function (c) { A_CATS[c.id] = c; });
  }
  var aModal = document.getElementById("asea-modal");
  var aTitle = document.getElementById("asea-modal-title");
  var aBody = document.getElementById("asea-modal-body");
  var aClose = document.getElementById("asea-modal-close");
  var aReturnFocus = null;

  function aseaSourceHtml(p) {
    var meta = (ASPEC && ASPEC.meta) || {};
    var maker = meta.maker || "아세아웰딩(주)";
    var siteLabel = meta.siteLabel || "www.aseawelding.co.kr";
    if (document.documentElement.hasAttribute("data-wide")) {
      // 미니앱: 외부 주소 대신 출처 텍스트로 표기
      return "출처: " + protechEsc(maker) + " 공식 사양 (" + protechEsc(siteLabel) + ")";
    }
    return '출처: <a href="' + protechEsc(p.url) + '" target="_blank" rel="noopener">' + protechEsc(maker) + ' 공식 제품 페이지</a> <span class="sr-only">(새 창 열림)</span>';
  }

  function renderAsea(p) {
    if (!aBody || !p) return;
    var meta = (ASPEC && ASPEC.meta) || {};
    var catName = p.catName || (A_CATS[p.cat] || {}).name || "";
    var top =
      '<div class="pm-top">' +
      '<figure class="pm-media">' +
      '<img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("아세아웰딩(주) " + p.name + " 공식 제품 사진")) + '" decoding="async" />' +
      "<figcaption>" + protechEsc(meta.photoCredit || "아세아웰딩(주) 공식 제품 사진") + "</figcaption>" +
      "</figure>" +
      '<div class="pm-info">' +
      '<p class="pm-cat">' + protechEsc(catName) + (p.subtitle ? " · " + protechEsc(p.subtitle) : "") + "</p>" +
      (p.lead ? '<p class="pm-lead">' + protechEsc(p.lead) + "</p>" : "") +
      (p.desc && p.desc !== p.lead ? '<p class="pm-desc">' + protechEsc(p.desc) + "</p>" : "") +
      '<p class="welder-price pm-price"><span class="welder-price-label">가격</span><strong>전화 문의 <a href="tel:0638311522">063-831-1522</a></strong></p>' +
      '<a class="btn btn-primary pm-call" href="tel:0638311522"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg><span>전화 문의하기 · 063-831-1522</span></a>' +
      "</div>" +
      "</div>";

    var table = protechTableHtml(p, null);
    var tableBlock = "";
    if (table) {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3>' + table + "</section>";
    } else {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3><p class="pm-nospec">공식 페이지에 별도의 표준사양표가 없습니다. 자세한 제원은 전화(063-831-1522)로 문의해 주세요.</p></section>';
    }

    aTitle.textContent = p.title || p.name;
    aBody.innerHTML =
      top +
      protechFeaturesHtml(p) +
      tableBlock +
      protechAccHtml(p) +
      protechNotesHtml(p) +
      '<p class="spec-source pm-source">' + aseaSourceHtml(p) + "</p>";
    aBody.scrollTop = 0;
  }

  function openAseaById(id, trigger) {
    var p = A_BY_ID[id];
    if (!p || !aModal) return;
    aReturnFocus = trigger || null;
    renderAsea(p);
    if (typeof aModal.showModal === "function") {
      if (!aModal.open) aModal.showModal();
    } else {
      aModal.setAttribute("open", "");
    }
    document.documentElement.classList.add("modal-open");
    if (aClose) aClose.focus();
  }

  function closeAsea() {
    if (!aModal) return;
    if (typeof aModal.close === "function") {
      if (aModal.open) aModal.close();
    } else {
      aModal.removeAttribute("open");
      document.documentElement.classList.remove("modal-open");
    }
  }

  if (aModal) {
    if (aClose) aClose.addEventListener("click", closeAsea);
    aModal.addEventListener("click", function (e) {
      if (e.target === aModal) closeAsea();
    });
    aModal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeAsea();
    });
    aModal.addEventListener("close", function () {
      document.documentElement.classList.remove("modal-open");
      if (aReturnFocus) {
        aReturnFocus.focus();
        aReturnFocus = null;
      }
    });
  }

  /* ---------- 12. 아세아용접기 공식 제원 라인업 (탭 + 제품 카드) ---------- */
  var aLineupEl = document.getElementById("asea-lineup");
  if (aLineupEl && ASPEC && ASPEC.products && ASPEC.products.length) {
    var alTabs = document.getElementById("asea-tabs");
    var alGrid = document.getElementById("asea-grid");
    var alStatus = document.getElementById("asea-status");
    var alNote = document.getElementById("asea-count");
    var alState = { cat: "all" };

    if (alNote) {
      var am = ASPEC.meta || {};
      alNote.textContent = "아세아웰딩(주) 공식 홈페이지 " + (am.totalProducts || ASPEC.products.length) + "개 제품 페이지 (2027-01-02 조회)";
    }

    var renderATabs = function () {
      if (!alTabs) return;
      var counts = { all: ASPEC.products.length };
      ASPEC.products.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var html = '<button type="button" class="filter' + (alState.cat === "all" ? " is-active" : "") + '" data-ac-cat="all" aria-pressed="' + (alState.cat === "all") + '">전체 <span class="filter-count">' + counts.all + "</span></button>";
      (ASPEC.categories || []).forEach(function (c) {
        if (!counts[c.id]) return;
        var active = alState.cat === c.id;
        html += '<button type="button" class="filter' + (active ? " is-active" : "") + '" data-ac-cat="' + protechEsc(c.id) + '" aria-pressed="' + active + '">' + protechEsc(c.tab || c.name) + ' <span class="filter-count">' + counts[c.id] + "</span></button>";
      });
      alTabs.innerHTML = html;
    };

    var renderAGrid = function () {
      if (!alGrid) return;
      var list = ASPEC.products.filter(function (p) { return alState.cat === "all" || p.cat === alState.cat; });
      alGrid.innerHTML = list.map(function (p) {
        var catName = p.catName || (A_CATS[p.cat] || {}).name || "";
        var models = p.models.map(function (m) { return m.n; }).join(" · ");
        var modelLine = "";
        if (p.models.length > 1) modelLine = models;
        else if (models && models !== p.name) modelLine = "사양표 모델명 " + models;
        return (
          '<button type="button" class="pc-card" data-asea-id="' + protechEsc(p.id) + '" aria-haspopup="dialog" aria-controls="asea-modal">' +
          '<span class="pc-thumb"><img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("아세아웰딩(주) " + p.name + " 공식 제품 사진")) + '" loading="lazy" decoding="async" /></span>' +
          '<span class="pc-body">' +
          '<span class="pc-cat">' + protechEsc(catName) + "</span>" +
          '<strong class="pc-name">' + protechEsc(p.name) + "</strong>" +
          (modelLine ? '<span class="pc-models">' + protechEsc(modelLine) + "</span>" : "") +
          (p.lead ? '<span class="pc-lead">' + protechEsc(p.lead) + "</span>" : "") +
          '<span class="pc-more">공식 제원 보기' + (p.rows && p.rows.length ? " · " + (p.rows.filter(function (r) { return r.l; }).length) + "개 항목" : " · 사양표 없음") + "</span>" +
          "</span></button>"
        );
      }).join("");
      if (alStatus) {
        var activeCat = alState.cat === "all" ? "" : ((A_CATS[alState.cat] || {}).name || "");
        alStatus.textContent = (activeCat ? activeCat + " · " : "") + list.length + "개 제품 페이지를 보고 있습니다.";
      }
      var btns = alTabs ? alTabs.querySelectorAll("[data-ac-cat]") : [];
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute("data-ac-cat") === alState.cat;
        btns[i].classList.toggle("is-active", on);
        btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    };

    if (alTabs) {
      alTabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-ac-cat]");
        if (!b) return;
        alState.cat = b.getAttribute("data-ac-cat") || "all";
        renderATabs();
        renderAGrid();
      });
    }
    if (alGrid) {
      alGrid.addEventListener("click", function (e) {
        var card = e.target.closest("[data-asea-id]");
        if (!card) return;
        openAseaById(card.getAttribute("data-asea-id"), card);
      });
    }
    renderATabs();
    renderAGrid();
  }
  /* ---------- 13. 월드웰(WORLDWELL) 공식 제원 팝업 + 라인업 ---------- */
  /* 데이터: assets/data/worldwell-specs.js (window.WORLDWELL_SPECS)
     (주)월드웰 공식 홈페이지(worldwel.com) 제품소개 35개 제품 페이지와 공식 쇼핑몰(worldwelmall.com) 턴테이블 2개 페이지를
     2027-01-02 조회해, 각 페이지의 상세 사양표 이미지(Specifications)를 판독해 옮긴 값. 값은 공식 표기 그대로. */
  var WSPEC = window.WORLDWELL_SPECS || null;
  var W_BY_ID = {};
  var W_CATS = {};
  if (WSPEC && WSPEC.products) {
    WSPEC.products.forEach(function (p) { W_BY_ID[p.id] = p; });
    (WSPEC.categories || []).forEach(function (c) { W_CATS[c.id] = c; });
  }
  var wModal = document.getElementById("worldwell-modal");
  var wTitle = document.getElementById("worldwell-modal-title");
  var wBody = document.getElementById("worldwell-modal-body");
  var wClose = document.getElementById("worldwell-modal-close");
  var wReturnFocus = null;

  function worldwellSourceHtml(p) {
    var meta = (WSPEC && WSPEC.meta) || {};
    var maker = meta.maker || "(주)월드웰";
    if (document.documentElement.hasAttribute("data-wide")) {
      // 미니앱: 외부 주소 대신 출처 텍스트로 표기
      return "출처: " + protechEsc(maker) + " 공식 사양 (" + protechEsc(meta.siteLabel || "worldwel.com") + ")";
    }
    var isMall = p.url && p.url.indexOf("worldwelmall.com") >= 0;
    var siteName = isMall ? "공식 쇼핑몰 제품 페이지" : "공식 제품 페이지";
    return '출처: <a href="' + protechEsc(p.url) + '" target="_blank" rel="noopener">' + protechEsc(maker) + ' ' + siteName + '</a> <span class="sr-only">(새 창 열림)</span>';
  }

  function renderWorldwell(p) {
    if (!wBody || !p) return;
    var meta = (WSPEC && WSPEC.meta) || {};
    var catName = p.catName || (W_CATS[p.cat] || {}).name || "";
    var top =
      '<div class="pm-top">' +
      '<figure class="pm-media">' +
      '<img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("(주)월드웰 " + p.name + " 공식 제품 사진")) + '" decoding="async" />' +
      "<figcaption>" + protechEsc(meta.photoCredit || "(주)월드웰 공식 제품 사진") + "</figcaption>" +
      "</figure>" +
      '<div class="pm-info">' +
      '<p class="pm-cat">' + protechEsc(catName) + (p.subtitle ? " · " + protechEsc(p.subtitle) : "") + "</p>" +
      (p.lead ? '<p class="pm-lead">' + protechEsc(p.lead) + "</p>" : "") +
      (p.desc && p.desc !== p.lead ? '<p class="pm-desc">' + protechEsc(p.desc) + "</p>" : "") +
      '<p class="welder-price pm-price"><span class="welder-price-label">가격</span><strong>전화 문의 <a href="tel:0638311522">063-831-1522</a></strong></p>' +
      '<a class="btn btn-primary pm-call" href="tel:0638311522"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg><span>전화 문의하기 · 063-831-1522</span></a>' +
      "</div>" +
      "</div>";

    var table = protechTableHtml(p, null);
    var tableBlock = "";
    if (table) {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3>' + table + "</section>";
    } else {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3><p class="pm-nospec">공식 페이지에 별도의 표준사양표가 없습니다. 자세한 제원은 전화(063-831-1522)로 문의해 주세요.</p></section>';
    }

    wTitle.textContent = p.title || p.name;
    wBody.innerHTML =
      top +
      protechFeaturesHtml(p) +
      tableBlock +
      protechAccHtml(p) +
      protechNotesHtml(p) +
      '<p class="spec-source pm-source">' + worldwellSourceHtml(p) + "</p>";
    wBody.scrollTop = 0;
  }

  function openWorldwellById(id, trigger) {
    var p = W_BY_ID[id];
    if (!p || !wModal) return;
    wReturnFocus = trigger || null;
    renderWorldwell(p);
    if (typeof wModal.showModal === "function") {
      if (!wModal.open) wModal.showModal();
    } else {
      wModal.setAttribute("open", "");
    }
    document.documentElement.classList.add("modal-open");
    if (wClose) wClose.focus();
  }

  function closeWorldwell() {
    if (!wModal) return;
    if (typeof wModal.close === "function") {
      if (wModal.open) wModal.close();
    } else {
      wModal.removeAttribute("open");
      document.documentElement.classList.remove("modal-open");
    }
  }

  if (wModal) {
    if (wClose) wClose.addEventListener("click", closeWorldwell);
    wModal.addEventListener("click", function (e) {
      if (e.target === wModal) closeWorldwell();
    });
    wModal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeWorldwell();
    });
    wModal.addEventListener("close", function () {
      document.documentElement.classList.remove("modal-open");
      if (wReturnFocus) {
        wReturnFocus.focus();
        wReturnFocus = null;
      }
    });
  }

  /* ---------- 14. 월드웰(WORLDWELL) 공식 제원 라인업 (탭 + 제품 카드) ---------- */
  var wLineupEl = document.getElementById("worldwell-lineup");
  if (wLineupEl && WSPEC && WSPEC.products && WSPEC.products.length) {
    var wTabs = document.getElementById("worldwell-tabs");
    var wGrid = document.getElementById("worldwell-grid");
    var wStatus = document.getElementById("worldwell-status");
    var wNote = document.getElementById("worldwell-count");
    var wState = { cat: "all" };

    if (wNote) {
      var wm = WSPEC.meta || {};
      wNote.textContent = "(주)월드웰 공식 홈페이지 35개 제품 페이지 · 공식 쇼핑몰 턴테이블 2개 제품 페이지 (2027-01-02 조회)";
    }

    var renderWTabs = function () {
      if (!wTabs) return;
      var counts = { all: WSPEC.products.length };
      WSPEC.products.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var html = '<button type="button" class="filter' + (wState.cat === "all" ? " is-active" : "") + '" data-ww-cat="all" aria-pressed="' + (wState.cat === "all") + '">전체 <span class="filter-count">' + counts.all + "</span></button>";
      (WSPEC.categories || []).forEach(function (c) {
        if (!counts[c.id]) return;
        var active = wState.cat === c.id;
        html += '<button type="button" class="filter' + (active ? " is-active" : "") + '" data-ww-cat="' + protechEsc(c.id) + '" aria-pressed="' + active + '">' + protechEsc(c.tab || c.name) + ' <span class="filter-count">' + counts[c.id] + "</span></button>";
      });
      wTabs.innerHTML = html;
    };

    var renderWGrid = function () {
      if (!wGrid) return;
      var list = WSPEC.products.filter(function (p) { return wState.cat === "all" || p.cat === wState.cat; });
      wGrid.innerHTML = list.map(function (p) {
        var catName = p.catName || (W_CATS[p.cat] || {}).name || "";
        var models = p.models.map(function (m) { return m.n; }).join(" · ");
        var modelLine = "";
        if (p.models.length > 1) modelLine = models;
        else if (models && models !== p.name) modelLine = "사양표 " + models;
        return (
          '<button type="button" class="pc-card" data-worldwell-id="' + protechEsc(p.id) + '" aria-haspopup="dialog" aria-controls="worldwell-modal">' +
          '<span class="pc-thumb"><img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("(주)월드웰 " + p.name + " 공식 제품 사진")) + '" loading="lazy" decoding="async" /></span>' +
          '<span class="pc-body">' +
          '<span class="pc-cat">' + protechEsc(catName) + "</span>" +
          '<strong class="pc-name">' + protechEsc(p.name) + "</strong>" +
          (modelLine ? '<span class="pc-models">' + protechEsc(modelLine) + "</span>" : "") +
          (p.lead ? '<span class="pc-lead">' + protechEsc(p.lead) + "</span>" : "") +
          '<span class="pc-more">공식 제원 보기' + (p.rows && p.rows.length ? " · " + (p.rows.filter(function (r) { return r.l; }).length) + "개 항목" : " · 사양표 없음") + "</span>" +
          "</span></button>"
        );
      }).join("");
      if (wStatus) {
        var activeCat = wState.cat === "all" ? "" : ((W_CATS[wState.cat] || {}).name || "");
        wStatus.textContent = (activeCat ? activeCat + " · " : "") + list.length + "개 제품 페이지를 보고 있습니다.";
      }
      var btns = wTabs ? wTabs.querySelectorAll("[data-ww-cat]") : [];
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute("data-ww-cat") === wState.cat;
        btns[i].classList.toggle("is-active", on);
        btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    };

    if (wTabs) {
      wTabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-ww-cat]");
        if (!b) return;
        wState.cat = b.getAttribute("data-ww-cat") || "all";
        renderWTabs();
        renderWGrid();
      });
    }
    if (wGrid) {
      wGrid.addEventListener("click", function (e) {
        var card = e.target.closest("[data-worldwell-id]");
        if (!card) return;
        openWorldwellById(card.getAttribute("data-worldwell-id"), card);
      });
    }
    renderWTabs();
    renderWGrid();
  }

  /* ---------- 15. 위더스(WITHUS) · 제이식(JASIC) 공식 제원 팝업 + 라인업 ---------- */
  /* 데이터: assets/data/withus-specs.js (window.WITHUS_SPECS)
     (주)위더스 공식 쇼핑몰(weldingkorea.co.kr · withus.biz)의 아크·TIG·CO2·미그/논가스·스포트·프라즈마 절단기·레이저 용접기
     64개 제품 페이지를 2027-01-02 조회해, 공식 제품 설명과 제원(사양표 이미지 판독·공식 페이지 표기)을 옮긴 값. 값은 공식 표기 그대로. */
  var USPEC = window.WITHUS_SPECS || null;
  var U_BY_ID = {};
  var U_CATS = {};
  if (USPEC && USPEC.products) {
    USPEC.products.forEach(function (p) { U_BY_ID[p.id] = p; });
    (USPEC.categories || []).forEach(function (c) { U_CATS[c.id] = c; });
  }
  var uModal = document.getElementById("withus-modal");
  var uTitle = document.getElementById("withus-modal-title");
  var uBody = document.getElementById("withus-modal-body");
  var uClose = document.getElementById("withus-modal-close");
  var uReturnFocus = null;

  function withusSourceHtml(p) {
    var meta = (USPEC && USPEC.meta) || {};
    var maker = meta.maker || "(주)위더스";
    if (document.documentElement.hasAttribute("data-wide")) {
      // 미니앱: 외부 주소 대신 출처 텍스트로 표기
      return "출처: " + protechEsc(maker) + " 공식 사양 (" + protechEsc(meta.siteLabel || "www.weldingkorea.co.kr") + ")";
    }
    return '출처: <a href="' + protechEsc(p.url) + '" target="_blank" rel="noopener">' + protechEsc(maker) + ' 공식 제품 페이지</a> <span class="sr-only">(새 창 열림)</span>';
  }

  function renderWithus(p) {
    if (!uBody || !p) return;
    var meta = (USPEC && USPEC.meta) || {};
    var catName = p.catName || (U_CATS[p.cat] || {}).name || "";
    var brandLine = p.brand ? " · " + p.brand : "";
    var top =
      '<div class="pm-top">' +
      '<figure class="pm-media">' +
      '<img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("(주)위더스 " + p.name + " 공식 제품 사진")) + '" decoding="async" />' +
      "<figcaption>" + protechEsc(meta.photoCredit || "(주)위더스 공식 제품 사진") + "</figcaption>" +
      "</figure>" +
      '<div class="pm-info">' +
      '<p class="pm-cat">' + protechEsc(catName) + (p.subtitle ? " · " + protechEsc(p.subtitle) : "") + protechEsc(brandLine) + "</p>" +
      (p.lead ? '<p class="pm-lead">' + protechEsc(p.lead) + "</p>" : "") +
      (p.desc && p.desc !== p.lead ? '<p class="pm-desc">' + protechEsc(p.desc) + "</p>" : "") +
      '<p class="welder-price pm-price"><span class="welder-price-label">가격</span><strong>전화 문의 <a href="tel:0638311522">063-831-1522</a></strong></p>' +
      '<a class="btn btn-primary pm-call" href="tel:0638311522"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg><span>전화 문의하기 · 063-831-1522</span></a>' +
      "</div>" +
      "</div>";

    var table = protechTableHtml(p, null);
    var tableBlock = "";
    if (table) {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3>' + table + "</section>";
    } else {
      tableBlock =
        '<section class="pm-block" aria-label="표준사양"><h3 class="pm-section-title">표준사양 (제원)</h3><p class="pm-nospec">공식 페이지에 별도의 표준사양표가 없습니다. 자세한 제원은 전화(063-831-1522)로 문의해 주세요.</p></section>';
    }

    uTitle.textContent = p.title || p.name;
    uBody.innerHTML =
      top +
      protechFeaturesHtml(p) +
      tableBlock +
      protechAccHtml(p) +
      protechNotesHtml(p) +
      '<p class="spec-source pm-source">' + withusSourceHtml(p) + " · 공식 홈페이지 표기 그대로</p>";
    uBody.scrollTop = 0;
  }

  function openWithusById(id, trigger) {
    var p = U_BY_ID[id];
    if (!p || !uModal) return;
    uReturnFocus = trigger || null;
    renderWithus(p);
    if (typeof uModal.showModal === "function") {
      if (!uModal.open) uModal.showModal();
    } else {
      uModal.setAttribute("open", "");
    }
    document.documentElement.classList.add("modal-open");
    if (uClose) uClose.focus();
  }

  function closeWithus() {
    if (!uModal) return;
    if (typeof uModal.close === "function") {
      if (uModal.open) uModal.close();
    } else {
      uModal.removeAttribute("open");
      document.documentElement.classList.remove("modal-open");
    }
  }

  if (uModal) {
    if (uClose) uClose.addEventListener("click", closeWithus);
    uModal.addEventListener("click", function (e) {
      if (e.target === uModal) closeWithus();
    });
    uModal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeWithus();
    });
    uModal.addEventListener("close", function () {
      document.documentElement.classList.remove("modal-open");
      if (uReturnFocus) {
        uReturnFocus.focus();
        uReturnFocus = null;
      }
    });
  }

  /* ---------- 16. 위더스(WITHUS) · 제이식(JASIC) 공식 제원 라인업 (탭 + 제품 카드) ---------- */
  var uLineupEl = document.getElementById("withus-lineup");
  if (uLineupEl && USPEC && USPEC.products && USPEC.products.length) {
    var uTabs = document.getElementById("withus-tabs");
    var uGrid = document.getElementById("withus-grid");
    var uStatus = document.getElementById("withus-status");
    var uNote = document.getElementById("withus-count");
    var uState = { cat: "all" };

    if (uNote) {
      var um = USPEC.meta || {};
      uNote.textContent = "(주)위더스 공식 쇼핑몰(weldingkorea.co.kr · withus.biz) 제품 페이지 64곳 (2027-01-02 조회)";
    }

    var renderUTabs = function () {
      if (!uTabs) return;
      var counts = { all: USPEC.products.length };
      USPEC.products.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var html = '<button type="button" class="filter' + (uState.cat === "all" ? " is-active" : "") + '" data-wu-cat="all" aria-pressed="' + (uState.cat === "all") + '">전체 <span class="filter-count">' + counts.all + "</span></button>";
      (USPEC.categories || []).forEach(function (c) {
        if (!counts[c.id]) return;
        var active = uState.cat === c.id;
        html += '<button type="button" class="filter' + (active ? " is-active" : "") + '" data-wu-cat="' + protechEsc(c.id) + '" aria-pressed="' + active + '">' + protechEsc(c.tab || c.name) + ' <span class="filter-count">' + counts[c.id] + "</span></button>";
      });
      uTabs.innerHTML = html;
    };

    var renderUGrid = function () {
      if (!uGrid) return;
      var list = USPEC.products.filter(function (p) { return uState.cat === "all" || p.cat === uState.cat; });
      uGrid.innerHTML = list.map(function (p) {
        var catName = p.catName || (U_CATS[p.cat] || {}).name || "";
        var models = p.models.map(function (m) { return m.n; }).join(" · ");
        var modelLine = "";
        if (p.models.length > 1) modelLine = models;
        else if (models && models !== p.name) modelLine = "사양표 " + models;
        return (
          '<button type="button" class="pc-card" data-withus-id="' + protechEsc(p.id) + '" aria-haspopup="dialog" aria-controls="withus-modal">' +
          '<span class="pc-thumb"><img src="' + protechEsc(p.img.src) + '" width="' + p.img.w + '" height="' + p.img.h + '" alt="' + protechEsc(p.alt || ("(주)위더스 " + p.name + " 공식 제품 사진")) + '" loading="lazy" decoding="async" /></span>' +
          '<span class="pc-body">' +
          '<span class="pc-cat">' + protechEsc(catName) + (p.brand ? " · " + protechEsc(p.brand) : "") + "</span>" +
          '<strong class="pc-name">' + protechEsc(p.name) + "</strong>" +
          (modelLine ? '<span class="pc-models">' + protechEsc(modelLine) + "</span>" : "") +
          (p.lead ? '<span class="pc-lead">' + protechEsc(p.lead) + "</span>" : "") +
          '<span class="pc-more">공식 제원 보기' + (p.rows && p.rows.length ? " · " + (p.rows.filter(function (r) { return r.l; }).length) + "개 항목" : " · 사양표 없음") + "</span>" +
          "</span></button>"
        );
      }).join("");
      if (uStatus) {
        var activeCat = uState.cat === "all" ? "" : ((U_CATS[uState.cat] || {}).name || "");
        uStatus.textContent = (activeCat ? activeCat + " · " : "") + list.length + "개 제품 페이지를 보고 있습니다.";
      }
      var btns = uTabs ? uTabs.querySelectorAll("[data-wu-cat]") : [];
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute("data-wu-cat") === uState.cat;
        btns[i].classList.toggle("is-active", on);
        btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    };

    if (uTabs) {
      uTabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-wu-cat]");
        if (!b) return;
        uState.cat = b.getAttribute("data-wu-cat") || "all";
        renderUTabs();
        renderUGrid();
      });
    }
    if (uGrid) {
      uGrid.addEventListener("click", function (e) {
        var card = e.target.closest("[data-withus-id]");
        if (!card) return;
        openWithusById(card.getAttribute("data-withus-id"), card);
      });
    }
    renderUTabs();
    renderUGrid();
  }
})();
