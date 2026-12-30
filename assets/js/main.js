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

  /* ---------- 7. 프로테크 제품 제원 팝업 ---------- */
  var PROTECH = {
    migwel: {
      name: "MIGWEL SERIES",
      cat: "MAG/CO2 용접기",
      lead: "CO2 · MAG · MIG 겸용 I.G.B.T 인버터 용접기 — 3개 모델",
      img: {
        src: "assets/img/protech-migwel.png",
        w: 204,
        h: 194,
        alt: "프로테크 MIGWEL SERIES MAG/CO2 용접기 공식 제품 사진"
      },
      features: [
        "C.P.U를 탑재한 마이컴 제어로 완벽한 프로그램에 의한 디지털 제어 실현",
        "디지털 디스플레이 기능으로 실시간 용접 전류(A) · 전압(V) 계측 용이",
        "자기진단 · 크레이터 처리 · 핫스타트 기능",
        "정전압(CV) 및 수하특성을 고루 갖춰 아크 길이 변화에도 아크 끊김 없이 일정한 아크 유지",
        "아크 스타트 보상회로 채택으로 순발 아크 발생 양호",
        "아크 캐릭터 조정 기능으로 박판 용접 시 비드 폭 · 높이 등을 자유롭게 조작",
        "충격과 내열에 강한 ABS 소재 사용으로 산화 · 부식 방지 및 심플하고 세련된 디자인"
      ],
      models: ["MIGWEL-353D", "MIGWEL-503D", "MIGWEL-603D"],
      rows: [
        { l: "용접방법", e: "(welding method)", u: "-", v: ["CO2 / MAG / MIG"] },
        { l: "정격입력전압", e: "(Rated input voltage)", u: "V", v: ["1-3Ø 220/380/440"] },
        { l: "정격주파수", e: "(Rated frequency)", u: "Hz", v: ["50-60"] },
        { l: "정격입력", e: "(Rated input)", u: "k.V.A", v: ["17.5", "29.4", "30"] },
        { l: "정격출력전류", e: "(Rated output current)", u: "A", v: ["40-350", "40-500", "40-600"] },
        { l: "정격부하전압", e: "(Rated load voltage)", u: "V", v: ["32", "39", "50"] },
        { l: "제어방식", e: "(Control method)", u: "-", v: ["I.G.B.T Inverter Control"] },
        { l: "정격사용률", e: "(Rated duty cycle)", u: "%", v: ["80", "80", "80"] },
        { l: "외형치수 (W×L×H)", e: "(Dimensions)", u: "mm", v: ["380*575*600", "380*665*645", "380*665*645"] },
        { l: "중량", e: "(Weight)", u: "Kg", v: ["≒58", "≒60", "≒63"] }
      ],
      notes: [],
      url: "http://www.protechweld.co.kr/sub_main/product/product_view.php?div=3&idx=95"
    },
    "micro-352d": {
      name: "MICRO-352D",
      cat: "DCTIG 용접기",
      lead: "TIG & MMA 겸용 I.G.B.T 인버터 용접기 (1-3Ø 220V)",
      img: {
        src: "assets/img/protech-micro-352d.png",
        w: 204,
        h: 194,
        alt: "프로테크 MICRO-352D DCTIG 용접기 공식 제품 사진"
      },
      features: [
        "C.P.U를 탑재한 마이컴 제어로 완벽한 프로그램에 의한 디지털 제어 실현",
        "디지털 디스플레이 기능 — 용접 전 출력전류를 미리 설정하면 숫자로 표시되어 정밀한 전류 세팅 가능",
        "소형 · 경량화로 이동과 설치가 용이하고 용량이 적은 전력에도 사용 가능",
        "크레이터 처리 · 다운슬롭 · 펄스 용접 · 자기진단 · 가스 체크 · 후류가스 지연 기능",
        "적용금속: 니켈합금 · 저합금 · 티타늄 · 스텐레스강 · 동합금강 · 주철강 · 연강 등"
      ],
      models: ["MICRO-352D"],
      rows: [
        { l: "모델", e: "(MODEL)", u: "-", v: ["MICRO-352XD"] },
        { l: "용접방법", e: "(welding method)", u: "-", v: ["TIG & MMA"] },
        { l: "정격입력전압", e: "(Rated input voltage)", u: "V", v: ["1-3Ø 220"] },
        { l: "정격주파수", e: "(Rated frequency)", u: "Hz", v: ["50-60"] },
        { l: "정격입력전원", k: "TIG", e: "(Rated Input power)", u: "k.V.A", v: ["12.0(9.2KW)"] },
        { l: "정격입력전원", k: "MMA", e: "", u: "k.V.A", v: ["13.0(10.0KW)"] },
        { l: "용접전류범위", k: "TIG", e: "(Rated welding current range)", u: "A", v: ["5-350"] },
        { l: "용접전류범위", k: "MMA", e: "", u: "A", v: ["10-20"] },
        { l: "정격부하전압", e: "(Rated load voltage)", u: "V", v: ["24"] },
        { l: "제어방식", e: "(control method)", u: "-", v: ["I.G.B.T Inverter control"] },
        { l: "정격사용률", e: "(Rated duty cycle)", u: "%", v: ["50"] },
        { l: "외형치수 (W×L×H)", e: "(Dimensions)", u: "mm", v: ["260*480*370"] },
        { l: "중량", e: "(Weight)", u: "Kg", v: ["≒26"] }
      ],
      extras: {
        title: "표준부속품",
        items: [
          "용접용 TIG 토치 (6m)",
          "알곤게이지",
          "가스호스 (3M)",
          "어스케이블 & 클램프 (3m)",
          "텅스텐 전극 (4ea)",
          "코렛트 척 (2ea)",
          "세라믹 노즐 (2ea)"
        ]
      },
      notes: ["공식 사이트의 제품명은 MICRO-352D이며, 표준사양표의 모델 칸은 MICRO-352XD로 적혀 있습니다(공식 표기 그대로)."],
      url: "http://www.protechweld.co.kr/sub_main/product/product_view.php?div=1&idx=136"
    },
    "air-free-815": {
      name: "AIR FREE 815 (콤프레샤 내장형)",
      cat: "프라즈마 절단기 · 콤프레샤 내장형",
      lead: "Air plasma 절단 · 고성능 콤프레셔 내장형 (1Ø 220V)",
      img: {
        src: "assets/img/protech-air-free-815.png",
        w: 204,
        h: 194,
        alt: "프로테크 AIR FREE 815 콤프레샤 내장형 프라즈마 절단기 공식 제품 사진"
      },
      features: [
        "설치 및 가동이 편리함",
        "출장 시 획기적인 이동성",
        "에어필터와 대용량급 토치 채용으로 토치 내구성 대폭 개선",
        "접촉 또는 비접촉 절단 시 아크 발생이 좋으며 노이즈 발생이 적음",
        "고성능 콤프레셔 채용 · 중요부품 양질화 · 여유 있는 용량 설계로 절단성능과 사용률 대폭 향상"
      ],
      models: ["AIR FREE-815"],
      rows: [
        { l: "모델", e: "(MODEL)", u: "-", v: ["AIR FREE-815"] },
        { l: "절단방법", e: "(Cutting Method)", u: "-", v: ["Air plasma"] },
        { l: "정격입력전압", e: "(Rated Input Voltage)", u: "V", v: ["1Ø 220V"] },
        { l: "정격주파수", e: "(Rated Frequency)", u: "Hz", v: ["50-60"] },
        { l: "정격입력", e: "(Rated Input Power)", u: "kVA", v: ["6.6/7.3"] },
        { l: "절단전류범위", e: "(Cutting Current Range)", u: "A", v: ["10-50"] },
        { l: "정격부하전압", e: "(Rated Load Voltage)", u: "V", v: ["125"] },
        { l: "상용절단두께", e: "(Cutting Capacity)", u: "mm", v: ["10"] },
        { l: "제어방식", e: "(Control Method)", u: "-", v: ["IGBT Inverter Control"] },
        { l: "정격사용률", e: "(Rated Duty Cycle)", u: "%", v: ["35"] },
        { l: "외형치수 (W×L×H)", e: "(Dimensions)", u: "mm", v: ["260*490*500"] },
        { l: "중량", e: "(Weight)", u: "kg", v: ["≒ 34"] }
      ],
      notes: [],
      url: "http://www.protechweld.co.kr/sub_main/product/product_view.php?div=6&idx=120"
    },
    "triple-series": {
      name: "TRIPLE 일체형 SERIES",
      cat: "AC/DC TIG 용접기 · 수냉 일체형",
      lead: "A.C / D.C / MIXED TIG & MMA — 수냉 일체형 CART 3개 모델",
      img: {
        src: "assets/img/protech-triple-series.png",
        w: 204,
        h: 195,
        alt: "프로테크 TRIPLE 일체형 SERIES AC/DC TIG 용접기 공식 제품 사진"
      },
      features: [
        "실시간 용접 전류치를 한눈에 볼 수 있는 디지털 디스플레이 기능",
        "8가지 이상의 다양한 멀티기능을 갖춘 첨단회로 내장",
        "용접전류 · 펄스전류 · 스타트전류 · 크레이터전류를 각기 독립적으로 조정",
        "냉각팬 자동제어 — 전원 투입 후 5초 경과 시 자동정지, TIG 토치 스위칭 시 작동, 용접 종료 후 5분 경과 시 자동정지 (MMA 모드에서는 전원 투입 시 항상 작동)",
        "알루미늄 합금을 비롯한 모든 금속 용접 가능",
        "용접기동 · 크레이터신호 · 전류 검출신호 등을 받을 수 있는 단자대가 있어 로봇트 · 전용기 같은 자동화에 용이",
        "냉각효과를 극대화한 수냉식 방열판으로 사용률 배가 (TRIPLE-602AD)",
        "수냉일체형 CART로 이동이 편리하고, 노치 거치대에 장비가 탑재되어 분진 · 습기 · 오염으로부터 보호"
      ],
      models: ["TRIPLE-352ADS", "TRIPLE-502ADS", "TRIPLE-602ADS"],
      rows: [
        { l: "용접방법", e: "(welding method)", u: "-", v: ["A.C/D.C/MIXED TIG & MMA"] },
        { l: "정격입력전압", e: "(Rated input voltage)", u: "V", v: ["1-3Ø 220/380/440 ±10%"] },
        { l: "정격주파수", e: "(Rated frequency)", u: "Hz", v: ["50-60"] },
        { l: "정격입력전원", k: "TIG", e: "(Rated Input power)", u: "k.V.A", v: ["14(10.5KW)", "19(16KW)", "22.8(19.1KW)"] },
        { l: "정격입력전원", k: "MMA", e: "", u: "k.V.A", v: ["14.6", "21(18KW)", "25.2(21.6KW)"] },
        { l: "용접전류범위", k: "TIG", e: "(Rated welding current range)", u: "A", v: ["11.4(KW)", "5-500", "5-600"] },
        { l: "용접전류범위", k: "MMA", e: "", u: "A", v: ["5-350", "20-400", "20-480"] },
        { l: "정격초기전류범위", e: "(Rated initial current range)", u: "A", v: ["5-350", "5-500", "5-600"] },
        { l: "정격크레이터전류범위", e: "(Rated crater current range)", u: "A", v: ["5-350", "5-500", "5-600"] },
        { l: "정격펄스전류범위", e: "(Rated pulse current range)", u: "A", v: ["5-350", "5-500", "5-600"] },
        { l: "낮은펄스주파수", e: "(Low pulse frequency)", u: "Hz", v: ["0.5-15"] },
        { l: "중간펄스주파수", e: "(Medium pulse frequency)", u: "Hz", v: ["15-500"] },
        { l: "펄스폭", e: "(Pulse range)", u: "%", v: ["20-80"] },
        { l: "후류가스시간", e: "(After flow time)", u: "sec", v: ["0.1-25"] },
        { l: "정격부하전압", e: "(Rated load voltage)", u: "V", v: ["24", "30", "34"] },
        { l: "제어방식", e: "(Control method)", u: "-", v: ["I.G.B.T Inverter control"] },
        { l: "정격사용률", e: "(Rated duty cycle)", u: "%", v: ["60", "60", "500A/100%"] },
        { l: "외형치수 (W×L×H)", e: "(Dimensions)", u: "mm", v: ["360*690*900", "360*690*900", "360*800*900"] },
        { l: "중량", e: "(Weight)", u: "Kg", v: ["≒105", "≒107", "≒73"] }
      ],
      notes: ["공식 표준사양표의 TRIPLE-352ADS TIG 용접전류 칸은 11.4(KW)로 적혀 있습니다(공식 표기 그대로)."],
      url: "http://www.protechweld.co.kr/sub_main/product/product_view.php?div=2&idx=123"
    }
  };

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

  function protechRowHtml(row, multi, modelCount) {
    var label = protechEsc(row.l);
    if (row.k) label += ' <em>' + protechEsc(row.k) + '</em>';
    var html = '<th scope="row"><span class="pm-row-label">' + label + '</span>';
    if (row.e) html += '<span class="pm-row-en">' + protechEsc(row.e) + '</span>';
    html += '</th><td class="pm-unit">' + protechEsc(row.u || "-") + '</td>';
    if (multi && row.v.length === 1) {
      html += '<td class="pm-val" colspan="' + modelCount + '">' + protechEsc(row.v[0]) + '</td>';
    } else {
      row.v.forEach(function (val) {
        html += '<td class="pm-val">' + protechEsc(val) + '</td>';
      });
    }
    return "<tr>" + html + "</tr>";
  }

  function renderProtech(p) {
    if (!specBody) return;
    var multi = p.models.length > 1;
    var cols = multi ? p.models : ["사양"];
    var thead = '<tr><th scope="col">항목</th><th scope="col">단위</th>';
    cols.forEach(function (col) {
      thead += '<th scope="col">' + protechEsc(col) + '</th>';
    });
    thead += "</tr>";
    var tbody = p.rows
      .map(function (row) {
        return protechRowHtml(row, multi, p.models.length);
      })
      .join("");

    var top =
      '<div class="pm-top">' +
      '<figure class="pm-media">' +
      '<img src="' +
      protechEsc(p.img.src) +
      '" width="' +
      p.img.w +
      '" height="' +
      p.img.h +
      '" alt="' +
      protechEsc(p.img.alt) +
      '" decoding="async" />' +
      '<figcaption>(주)프로테크산업 공식 제품 사진</figcaption>' +
      "</figure>" +
      '<div class="pm-info">' +
      '<p class="pm-cat">' +
      protechEsc(p.cat) +
      "</p>" +
      '<p class="pm-lead">' +
      protechEsc(p.lead) +
      "</p>" +
      '<p class="welder-price pm-price"><span class="welder-price-label">가격</span><strong>전화 문의 <a href="tel:0638311522">063-831-1522</a></strong></p>' +
      '<a class="btn btn-primary pm-call" href="tel:0638311522"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg><span>전화 문의하기 · 063-831-1522</span></a>' +
      "</div>" +
      "</div>";

    var features = "";
    if (p.features && p.features.length) {
      features =
        '<section class="pm-block pm-features" aria-label="주요 특징">' +
        '<h3 class="pm-section-title">주요 특징</h3>' +
        '<ul class="welder-points">' +
        p.features
          .map(function (f) {
            return "<li>" + protechEsc(f) + "</li>";
          })
          .join("") +
        "</ul></section>";
    }

    var table =
      '<section class="pm-block" aria-label="표준사양">' +
      '<h3 class="pm-section-title">표준사양 (제원)</h3>' +
      '<div class="pm-table-wrap" role="region" aria-label="' +
      protechEsc(p.name) +
      ' 표준사양표"' +
      (multi ? ' tabindex="0"' : "") +
      ">" +
      '<table class="spec-table pm-table' +
      (multi ? " is-multi" : "") +
      '"><caption class="sr-only">' +
      protechEsc(p.name) +
      " 표준사양</caption><thead>" +
      thead +
      "</thead><tbody>" +
      tbody +
      "</tbody></table></div></section>";

    var extras = "";
    if (p.extras && p.extras.items && p.extras.items.length) {
      extras =
        '<section class="pm-block" aria-label="' +
        protechEsc(p.extras.title) +
        '"><h3 class="pm-section-title">' +
        protechEsc(p.extras.title) +
        '</h3><ul class="pm-extras">' +
        p.extras.items
          .map(function (item) {
            return "<li>" + protechEsc(item) + "</li>";
          })
          .join("") +
        "</ul></section>";
    }

    var notes = "";
    if (p.notes && p.notes.length) {
      notes =
        '<ul class="pm-notes">' +
        p.notes
          .map(function (n) {
            return "<li>" + protechEsc(n) + "</li>";
          })
          .join("") +
        "</ul>";
    }

    var source;
    if (document.documentElement.hasAttribute("data-wide")) {
      // 미니앱: 외부 주소 대신 출처 텍스트로 표기
      source = "출처: (주)프로테크산업 공식 사양 (www.protechweld.co.kr)";
    } else {
      source =
        '출처: <a href="' +
        protechEsc(p.url) +
        '" target="_blank" rel="noopener">(주)프로테크산업 공식 사양</a> <span class="sr-only">(새 창 열림)</span>';
    }

    specTitle.textContent = p.name;
    specBody.innerHTML =
      top +
      features +
      table +
      extras +
      notes +
      '<p class="spec-source pm-source">' +
      source +
      "</p>";
    specBody.scrollTop = 0;
  }

  function openProtech(tile) {
    var p = PROTECH[tile.getAttribute("data-protech")];
    if (!p || !specModal) return;
    specReturnFocus = tile;
    renderProtech(p);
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
      openProtech(tile);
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
})();
