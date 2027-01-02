/* 부송종합공구 — 상품 검색 · 견적 주문서 (shop.html) 바닐라 JS
   - 외부 라이브러리 없음
   - 상품 데이터: assets/data/shop-data.js (window.SHOP_DATA)
   - 가격: 공개 판매가(p.price, 부가세 포함)가 있는 상품(크레텍 MIG용접봉 일부)만 판매가를 표시하고,
     나머지 상품은 모두 "전화·문자 문의"로 표시한다.
*/
(function () {
  "use strict";

  var PHONE_STORE = "0638311522";
  var PHONE_MOBILE = "01031100945";
  var CART_KEY = "busongShopCartV1";
  var PAGE_SIZE = 36;
  var DATA = window.SHOP_DATA;

  /* ---------- 헤더 그림자 & 모바일 메뉴 ---------- */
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

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- 유틸 ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(n) {
    return Number(n).toLocaleString("ko-KR");
  }
  /* 공개 판매가(p.price, 부가세 포함 정수)가 있는 상품만 판매가를 표시한다. 없으면 "전화·문자 문의". */
  function hasPrice(p) {
    return !!(p && typeof p.price === "number" && isFinite(p.price) && p.price > 0);
  }
  function priceNoteOf(p) {
    return (p && p.priceNote) || "부가세 포함";
  }
  function priceValueHtml(p) {
    if (!hasPrice(p)) return "<strong>전화 · 문자 문의</strong>";
    return "<strong>" + fmt(p.price) + "원</strong><small class=\"price-vat\">" + esc(priceNoteOf(p)) + "</small>";
  }
  function norm(s) {
    return String(s == null ? "" : s)
      .toLowerCase()
      .replace(/[\s\-_\/\(\)\[\]\.·,&+'"“”‘’~]/g, "")
      .replace(/플라즈마/g, "프라즈마")
      .replace(/햄머/g, "해머")
      .replace(/콤푸레샤/g, "콤프레샤")
      .replace(/밧데리/g, "배터리")
      .replace(/구리스/g, "그리스");
  }

  if (!DATA || !Array.isArray(DATA.products)) {
    var failEl = document.getElementById("shop-grid");
    if (failEl) {
      failEl.innerHTML = '<p class="shop-empty-desc" style="grid-column:1/-1;padding:24px;text-align:center">상품 데이터를 불러오지 못했습니다. 전화(<a href="tel:' + PHONE_STORE + '">063-831-1522</a>)로 문의해 주세요.</p>';
    }
    return;
  }

  var productByCode = {};
  var catByCode = {};
  DATA.categories.forEach(function (c) { catByCode[c.code] = c; });
  DATA.products.forEach(function (p) {
    p._hay = norm([p.name, p.brand, p.code, (catByCode[p.cat] || {}).name || "", p.sub].join(" "));
    productByCode[p.code] = p;
  });

  /* ---------- 사장님 선정 메인 노출 12종 (전체 기본 화면 맨 앞 고정) ---------- */
  var PINNED_CODES = [
    "A000000138", "A000000131", "A000003322", "A000003549", "A000001944", "A000001964",
    "A000000385", "A000000382", "A000003618", "A000003786", "CT-W706-4007", "CT-W744-1774"
  ];
  var pinnedOrder = {};
  PINNED_CODES.forEach(function (code, i) { pinnedOrder[code] = i; });

  /* ---------- 콤프레셔 브랜드·마력수 분류 (에어·유압 관련 > 콤프레셔) ----------
     shop-data.js 의 콤프레셔 상품에는 cbrand(브랜드 묶음)와 hp(마력수)가 붙어 있다.
     (예: 서원 / 3.5HP · 엔진형 · 오일/기타) 값이 없는 상품은 브랜드·이름으로 추정한다. */
  var COMP_CAT = "10000000";
  var COMP_SUB = "콤프레셔";
  var COMP_COMPANY_ORDER = ["서원", "유나이티드", "계양", "AIRTECH", "UDT", "에어유니트"];
  var COMP_HP_TAIL_ORDER = ["엔진형", "오일/기타", "기타/모델별", "이스텍", "진영"];
  function guessCompHp(p) {
    var name = String(p.name || "");
    if (/엔진/.test(name)) return "엔진형";
    if (/콤프레셔\s*오일/.test(name)) return "오일/기타";
    var m = name.match(/(\d+\/\d+|\d+(?:\.\d+)?)\s*(?:HP|마력)/i);
    return m ? m[1].toUpperCase() + "HP" : "기타/모델별";
  }
  function compInfoOf(p) {
    if (!p || p.cat !== COMP_CAT || p.sub !== COMP_SUB) return null;
    var company = p.cbrand || "";
    if (!company) {
      var b = String(p.brand || "");
      if (/^서원/.test(b)) company = "서원";
      else if (/^유나이티드/.test(b)) company = "유나이티드";
      else if (/^계양/.test(b)) company = "계양";
      else if (b === "AIRTECH") company = "AIRTECH";
      else if (b === "UDT") company = "UDT";
      else if (b === "이스텍" || b === "진영") company = "에어유니트";
      else company = "기타";
    }
    var hp = p.hp || "";
    if (!hp) hp = company === "에어유니트" ? String(p.brand || "기타") : guessCompHp(p);
    return { company: company, hp: hp };
  }
  function hpNumber(label) {
    var s = String(label || "");
    var m = s.match(/^(\d+)\s*\/\s*(\d+)\s*HP$/i);
    if (m) return parseInt(m[1], 10) / parseInt(m[2], 10);
    m = s.match(/^(\d+(?:\.\d+)?)\s*HP$/i);
    if (m) return parseFloat(m[1]);
    return null;
  }
  function compareHpGroup(a, b) {
    var av = hpNumber(a.name), bv = hpNumber(b.name);
    if (av != null && bv != null) return av - bv;
    if (av != null) return -1;
    if (bv != null) return 1;
    var ai = COMP_HP_TAIL_ORDER.indexOf(a.name), bi = COMP_HP_TAIL_ORDER.indexOf(b.name);
    if (ai === -1) ai = 99;
    if (bi === -1) bi = 99;
    if (ai !== bi) return ai - bi;
    return a.name.localeCompare(b.name, "ko");
  }
  var compTree = { total: 0, companies: [], byCompany: {} };
  (function buildCompTree() {
    var map = {};
    DATA.products.forEach(function (p) {
      var ci = compInfoOf(p);
      if (!ci) return;
      p._comp = ci;
      var co = map[ci.company];
      if (!co) co = map[ci.company] = { name: ci.company, count: 0, hpMap: {}, hps: [] };
      co.count += 1;
      if (!co.hpMap[ci.hp]) { co.hpMap[ci.hp] = { name: ci.hp, count: 0 }; co.hps.push(co.hpMap[ci.hp]); }
      co.hpMap[ci.hp].count += 1;
      compTree.total += 1;
    });
    var order = COMP_COMPANY_ORDER.slice();
    Object.keys(map).forEach(function (k) { if (order.indexOf(k) === -1) order.push(k); });
    order.forEach(function (name) {
      var co = map[name];
      if (!co) return;
      co.hps.sort(compareHpGroup);
      compTree.companies.push(co);
      compTree.byCompany[name] = co;
    });
  })();

  /* ---------- 공식 제원 데이터 ----------
     - (주)프로테크산업: assets/data/protech-specs.js (window.PROTECH_SPECS)
     - 코리아나용접기: assets/data/koreana-specs.js (window.KOREANA_SPECS)
     - 아세아웰딩(주): assets/data/asea-specs.js (window.ASEA_SPECS)
     - 월드웰((주)월드웰): assets/data/worldwell-specs.js (window.WORLDWELL_SPECS)
     - (주)위더스(WITHUS·제이식 JASIC): assets/data/withus-specs.js (window.WITHUS_SPECS)
     - 마끼다코리아(전동공구 718종): assets/data/makita-specs.js (window.MAKITA_SPECS)
     - 서원콤프레샤(주)(이동용 콤프레샤 53종): assets/data/seowon-specs.js (window.SEOWON_SPECS)
     어느 쪽이든 공식 제원이 연결된 상품은 '공식 제원' 배지가 붙고, 상세 팝업에 특징·표준사양표·공식 출처가 표시된다.
     쇼핑몰 모델명과 공식 모델명이 달라 같은 계열 제원표를 참고로 보여주는 상품은 '공식 계열 제원' 배지가 붙는다.
     마끼다코리아 공식 홈페이지에 단종으로 표시된 제품에는 '단종' 배지와 안내가 붙는다. */

  /* 마끼다코리아 공식 카탈로그(makita-specs.js)는 718종을 작게 담으려고
     분류 경로(cats)와 제원 항목명(titles)을 번호로 참조하는 압축형이다.
     상세 팝업이 쓰는 공통 모양(제목·분류·표 행·출처·매뉴얼 링크)으로 여기서 한 번 펼친다. */
  function expandMakitaSpecs(d) {
    if (!d || !Array.isArray(d.products) || d.__expanded) return d;
    var cats = d.cats || [];
    var titles = d.titles || [];
    d.products.forEach(function (sp) {
      var rows = [];
      (sp.specs || []).forEach(function (r) {
        rows.push({ l: titles[r[0]] || "", u: r[2] || "", v: [r[1] == null ? "" : String(r[1])] });
      });
      sp.catName = cats[sp.cat] || "";
      sp.lead = sp.volt || "";
      sp.desc = sp.note || "";
      sp.title = sp.title || sp.name || sp.model || "";
      sp.name = sp.title;
      sp.models = [{ n: sp.model || "", s: 1 }];
      sp.rows = rows;
      sp.url = sp.officialUrl || "";
      if (sp.manualUrl) {
        var isPdf = /\.pdf(\?|$)/i.test(sp.manualUrl);
        sp.manual = {
          url: sp.manualUrl,
          name: (isPdf ? "공식 사용설명서 PDF" : "공식 매뉴얼 이미지") + (sp.manualName ? " (" + sp.manualName + ")" : "")
        };
      }
      sp.notes = sp.discontinued ? ["마끼다코리아 공식 홈페이지에서 단종으로 표시된 제품입니다. 재고·취급 여부는 전화(063-831-1522)로 확인해 주세요."] : null;
      delete sp.specs;
      delete sp.note;
    });
    d.__expanded = true;
    return d;
  }
  if (window.MAKITA_SPECS) expandMakitaSpecs(window.MAKITA_SPECS);

  var SPEC_DATASETS = [];
  [
    [window.PROTECH_SPECS || null, "protech"],
    [window.KOREANA_SPECS || null, "koreana"],
    [window.ASEA_SPECS || null, "asea"],
    [window.WORLDWELL_SPECS || null, "worldwell"],
    [window.WITHUS_SPECS || null, "withus"],
    [window.MAKITA_SPECS || null, "makita"],
    [window.SEOWON_SPECS || null, "seowon"]
  ].forEach(function (pair) {
    var d = pair[0];
    if (!d || !Array.isArray(d.products)) return;
    var byId = {};
    d.products.forEach(function (sp) { byId[sp.id] = sp; });
    SPEC_DATASETS.push({ data: d, byId: byId, key: pair[1] });
  });
  function specInfoFor(code) {
    for (var i = 0; i < SPEC_DATASETS.length; i++) {
      var ds = SPEC_DATASETS[i];
      if (!ds.data.shopMatch) continue;
      var m = ds.data.shopMatch[code];
      if (m && ds.byId[m.id]) return { match: m, product: ds.byId[m.id], dataset: ds.data, key: ds.key };
    }
    return null;
  }
  function specFlagHtml(code) {
    var info = specInfoFor(code);
    if (!info) return "";
    var maker = (info.dataset.meta && info.dataset.meta.maker) || "공식";
    var disc = info.product.discontinued
      ? ' <span class="product-spec-badge is-discontinued" title="' + esc(maker) + ' 공식 홈페이지에 단종으로 표시된 제품">단종</span>'
      : "";
    if (info.match.type === "series") {
      return ' <span class="product-spec-badge is-series" title="같은 계열의 공식 제원표를 참고로 보여드립니다">공식 계열 제원</span>' + disc;
    }
    return ' <span class="product-spec-badge" title="' + esc(maker) + ' 공식 홈페이지 제원 연결">공식 제원</span>' + disc;
  }

  /* ---------- 하위 분류(중분류) 목록 — 상품 데이터의 sub 값으로 자동 구성 ---------- */
  var subsByCat = {};
  DATA.categories.forEach(function (c) {
    subsByCat[c.code] = { code: c.code, name: c.name, count: c.count, items: [], map: {} };
  });
  DATA.products.forEach(function (p) {
    var g = subsByCat[p.cat];
    if (!g || !p.sub) return;
    if (!g.map[p.sub]) {
      g.map[p.sub] = { name: p.sub, count: 0 };
      g.items.push(g.map[p.sub]);
    }
    g.map[p.sub].count += 1;
  });
  Object.keys(subsByCat).forEach(function (code) {
    subsByCat[code].items.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name, "ko");
    });
  });

  /* ---------- DOM ---------- */
  var qInput = document.getElementById("shop-q");
  var qClear = document.getElementById("shop-q-clear");
  var featuredInput = document.getElementById("shop-featured-only");
  var catsEl = document.getElementById("shop-cats");
  var catsWrap = document.getElementById("shop-cats-wrap");
  var subbarEl = document.getElementById("shop-subbar");
  var flyoutEl = document.getElementById("shop-flyout");
  var statusEl = document.getElementById("shop-status");
  var resetBtn = document.getElementById("shop-reset");
  var gridEl = document.getElementById("shop-grid");
  var emptyEl = document.getElementById("shop-empty");
  var emptyResetBtn = document.getElementById("shop-empty-reset");
  var moreBtn = document.getElementById("shop-more");
  var moreInfoEl = document.getElementById("shop-more-info");

  var productModal = document.getElementById("product-modal");
  var productModalClose = document.getElementById("product-modal-close");
  var pdMedia = document.getElementById("pd-media");
  var pdCat = document.getElementById("pd-cat");
  var pdBrand = document.getElementById("pd-brand");
  var pdName = document.getElementById("product-modal-title");
  var pdCode = document.getElementById("pd-code");
  var pdAdd = document.getElementById("pd-add");
  var pdCall = document.getElementById("pd-call");
  var pdSms = document.getElementById("pd-sms");
  var pdPrice = document.getElementById("pd-price");
  var pdPriceVal = document.getElementById("pd-price-val");

  var cartDrawer = document.getElementById("cart-drawer");
  var cartFab = document.getElementById("cart-fab");
  var cartFabCount = document.getElementById("cart-fab-count");
  var cartClose = document.getElementById("cart-close");
  var cartEmptyClose = document.getElementById("cart-empty-close");
  var cartEmpty = document.getElementById("cart-empty");
  var cartList = document.getElementById("cart-list");
  var cartOrder = document.getElementById("cart-order");
  var cartOrderCount = document.getElementById("cart-order-count");
  var cartOrderTotal = document.getElementById("cart-order-total");
  var orderText = document.getElementById("order-text");
  var orderSms = document.getElementById("order-sms");
  var orderCall = document.getElementById("order-call");
  var orderCopy = document.getElementById("order-copy");
  var orderCopyLabel = orderCopy ? orderCopy.querySelector("span") : null;
  var cartSummary = document.getElementById("cart-summary");
  var cartClear = document.getElementById("cart-clear");
  var toastEl = document.getElementById("toast");

  var state = { q: "", cat: "all", sub: "", cbrand: "", hp: "", featuredOnly: false, shown: 0, cart: {} };
  var currentList = [];
  var currentProduct = null;

  /* ---------- URL 파라미터 ---------- */
  var params = null;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
  if (params) {
    state.q = params.get("q") || "";
    var catParam = params.get("cat");
    if (catParam && catByCode[catParam]) state.cat = catParam;
    var subParam = params.get("sub");
    if (state.cat !== "all" && subParam && subsByCat[state.cat] && subsByCat[state.cat].map[subParam]) {
      state.sub = subParam;
    }
    if (state.cat === COMP_CAT && state.sub === COMP_SUB) {
      var cbParam = params.get("cbrand") || "";
      if (cbParam && compTree.byCompany[cbParam]) {
        state.cbrand = cbParam;
        var hpParam = params.get("hp") || "";
        if (hpParam && compTree.byCompany[cbParam].hpMap[hpParam]) state.hp = hpParam;
      }
    }
    state.featuredOnly = params.get("photos") === "1";
  }

  function syncUrl() {
    try {
      var u = new URL(window.location.href);
      if (state.q.trim()) u.searchParams.set("q", state.q.trim()); else u.searchParams.delete("q");
      if (state.cat !== "all") u.searchParams.set("cat", state.cat); else u.searchParams.delete("cat");
      if (state.cat !== "all" && state.sub) u.searchParams.set("sub", state.sub); else u.searchParams.delete("sub");
      if (state.cat === COMP_CAT && state.sub === COMP_SUB && state.cbrand) {
        u.searchParams.set("cbrand", state.cbrand);
        if (state.hp) u.searchParams.set("hp", state.hp); else u.searchParams.delete("hp");
      } else {
        u.searchParams.delete("cbrand");
        u.searchParams.delete("hp");
      }
      if (state.featuredOnly) u.searchParams.set("photos", "1"); else u.searchParams.delete("photos");
      u.searchParams.delete("code");
      window.history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + u.hash);
    } catch (e) { /* file:// 등에서는 주소 변경 생략 */ }
  }

  /* ---------- 장바구니 저장 ---------- */
  function loadCart() {
    try {
      var raw = window.localStorage.getItem(CART_KEY);
      if (!raw) return;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== "object") return;
      Object.keys(obj).forEach(function (code) {
        var qty = parseInt(obj[code], 10);
        if (productByCode[code] && qty > 0) state.cart[code] = Math.min(qty, 99);
      });
    } catch (e) { /* localStorage 사용 불가 시 빈 장바구니로 시작 */ }
  }
  function saveCart() {
    try { window.localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch (e) {}
  }

  function cartTotalQty() {
    return Object.keys(state.cart).reduce(function (sum, code) { return sum + state.cart[code]; }, 0);
  }

  function addToCart(code, qty) {
    var p = productByCode[code];
    if (!p) return false;
    var next = (state.cart[code] || 0) + (qty || 1);
    if (next > 99) next = 99;
    state.cart[code] = next;
    saveCart();
    updateCartUI();
    showToast("장바구니에 담았습니다 · " + p.name + " (" + next + "개)");
    return true;
  }

  function updateCartUI() {
    var codes = Object.keys(state.cart);
    var totalQty = cartTotalQty();
    if (cartFabCount) cartFabCount.textContent = String(totalQty);
    if (cartFab) {
      cartFab.classList.toggle("has-items", totalQty > 0);
      cartFab.setAttribute("aria-label", "장바구니(견적함) 열기, " + codes.length + "품목 " + totalQty + "개");
    }
    syncAddButtons();
    syncModalAddButton();
    if (cartDrawer && cartDrawer.open) renderCart();
  }

  function syncAddButtons() {
    var btns = gridEl ? gridEl.querySelectorAll("[data-add-code]") : [];
    for (var i = 0; i < btns.length; i++) {
      var code = btns[i].getAttribute("data-add-code");
      var inCart = !!state.cart[code];
      btns[i].textContent = inCart ? "장바구니 담김 ✓" : "장바구니 담기";
      btns[i].classList.toggle("is-in-cart", inCart);
    }
  }

  function syncModalAddButton() {
    if (!currentProduct || !pdAdd) return;
    var n = state.cart[currentProduct.code] || 0;
    pdAdd.textContent = n ? "장바구니 담기 (현재 " + n + "개)" : "장바구니 담기";
  }

  function buildOrderText(codes, totalQty) {
    var lines = ["[부송종합공구 주문·견적 문의]"];
    var pricedTotal = 0;
    var anyPriced = false;
    codes.forEach(function (code, idx) {
      var p = productByCode[code];
      var qty = state.cart[code];
      var line = (idx + 1) + ". " + p.name + " [" + p.code + "] × " + qty + "개";
      if (hasPrice(p)) {
        anyPriced = true;
        var lineTotal = p.price * qty;
        pricedTotal += lineTotal;
        line += " — " + fmt(lineTotal) + "원 (" + priceNoteOf(p) + (qty > 1 ? ", 1개 " + fmt(p.price) + "원" : "") + ")";
      } else {
        line += " — 가격 전화·문자 문의";
      }
      lines.push(line);
    });
    lines.push("");
    lines.push("총 " + codes.length + "품목 · " + fmt(totalQty) + "개");
    if (anyPriced) lines.push("가격 표시 품목 합계: " + fmt(pricedTotal) + "원 (부가세 포함)");
    lines.push(anyPriced ? "그 외 품목의 가격과 재고는 확인해 주세요." : "가격과 재고를 확인해 주세요.");
    return lines.join("\n");
  }

  function renderCart() {
    if (!cartList) return;
    var codes = Object.keys(state.cart);
    var totalQty = 0;
    var pricedTotal = 0;
    var anyPriced = false;
    var html = "";
    codes.forEach(function (code) {
      var p = productByCode[code];
      if (!p) return;
      var qty = state.cart[code];
      totalQty += qty;
      if (hasPrice(p)) { anyPriced = true; pricedTotal += p.price * qty; }
      var thumb = p.thumb
        ? '<img src="' + esc(p.thumb) + '" alt="" width="68" height="68" loading="lazy" decoding="async" />'
        : '<span class="product-noimg"><svg class="icon" aria-hidden="true"><use href="#i-wrench"/></svg><span>사진 준비 중</span></span>';
      html +=
        '<li class="cart-item" data-cart-code="' + esc(code) + '">' +
          '<div class="cart-item-thumb">' + thumb + '</div>' +
          '<div class="cart-item-main">' +
            '<p class="cart-item-name">' + esc(p.name) + '</p>' +
            '<p class="cart-item-meta">' + esc(p.code) + (p.brand ? ' · ' + esc(p.brand) : '') + '</p>' +
            '<p class="cart-item-price' + (hasPrice(p) ? ' has-price' : '') + '">' +
              (hasPrice(p)
                ? '가격 <strong>' + fmt(p.price) + '원</strong> <small class="price-vat">' + esc(priceNoteOf(p)) + '</small>'
                : '가격 전화·문자 문의') +
            '</p>' +
            '<div class="cart-item-controls">' +
              '<div class="qty-stepper" role="group" aria-label="' + esc(p.name) + ' 수량">' +
                '<button type="button" class="qty-btn" data-qty-dec="' + esc(code) + '" aria-label="수량 줄이기"' + (qty <= 1 ? ' disabled' : '') + '>−</button>' +
                '<span class="qty-num" aria-live="polite">' + qty + '</span>' +
                '<button type="button" class="qty-btn" data-qty-inc="' + esc(code) + '" aria-label="수량 늘리기"' + (qty >= 99 ? ' disabled' : '') + '>+</button>' +
              '</div>' +
              '<button type="button" class="cart-remove" data-cart-remove="' + esc(code) + '" aria-label="' + esc(p.name) + ' 삭제">삭제</button>' +
            '</div>' +
          '</div>' +
        '</li>';
    });
    cartList.innerHTML = html;

    var has = codes.length > 0;
    if (cartEmpty) cartEmpty.hidden = has;
    if (cartOrder) cartOrder.hidden = !has;
    if (cartClear) cartClear.disabled = !has;
    if (cartSummary) cartSummary.textContent = "총 " + codes.length + "품목 · " + fmt(totalQty) + "개";
    if (cartOrderTotal) {
      cartOrderTotal.hidden = !(has && anyPriced);
      cartOrderTotal.textContent = has && anyPriced ? "가격 표시 품목 합계: " + fmt(pricedTotal) + "원 (부가세 포함)" : "";
    }

    if (has) {
      var text = buildOrderText(codes, totalQty);
      if (cartOrderCount) cartOrderCount.textContent = codes.length + "품목 · " + fmt(totalQty) + "개";
      if (orderText) orderText.value = text;
      if (orderSms) orderSms.href = "sms:" + PHONE_MOBILE + "?body=" + encodeURIComponent(text);
      if (orderCall) orderCall.href = "tel:" + PHONE_STORE;
    } else {
      if (cartOrderCount) cartOrderCount.textContent = "";
      if (orderText) orderText.value = "";
      if (cartOrderTotal) { cartOrderTotal.hidden = true; cartOrderTotal.textContent = ""; }
      if (orderSms) orderSms.href = "sms:" + PHONE_MOBILE;
    }
    if (gridEl) syncAddButtons();
  }

  function openCart() {
    if (!cartDrawer) return;
    renderCart();
    if (!cartDrawer.open) {
      cartDrawer.showModal();
      document.documentElement.classList.add("modal-open");
    }
    if (cartFab) cartFab.setAttribute("aria-expanded", "true");
  }
  function closeCart() {
    if (cartDrawer && cartDrawer.open) cartDrawer.close();
  }

  /* ---------- 상품 상세 팝업: 프로테크 공식 제원 블록 ---------- */
  var pdSpecEl = document.getElementById("pd-spec");
  var pdNoteEl = document.getElementById("pd-note");
  var PD_NOTE_LEGACY = "옛 부송종합공구 홈페이지에 등록된 상품 자료입니다. 현재 재고·가격·취급 여부는 전화나 문자로 확인해 주세요.";
  var PD_NOTE_SPEC = "현재 재고·가격·취급 여부는 전화나 문자로 확인해 주세요.";
  var PD_NOTE_PRICED = "표시 가격은 부가세 포함 판매가입니다. 재고·취급 여부는 전화나 문자로 확인해 주세요.";
  /* 규칙: 공식 제원(상세 업데이트 자료)이 붙은 상품과 새로 올린 업데이트 품목(source=cretec)은 앞으로 어느 제품이든
     '옛 부송종합공구' 문구를 자동으로 빼고, 자료가 없는 상품만 기존 문구를 그대로 보여준다.
     판매가가 표시되는 상품은 판매가 안내 문구를 보여준다. */
  function hasOfficialSpec(code) {
    return !!specInfoFor(code);
  }
  function isUpdatedProduct(p) {
    return !!(p && (p.source === "cretec" || hasPrice(p) || hasOfficialSpec(p.code)));
  }

  function specTableHtml(sp, hlModel) {
    if (!sp.rows || !sp.rows.length) return "";
    var leaf = 0;
    sp.models.forEach(function (m) { leaf += m.s > 0 ? m.s : 1; });
    var sub = sp.subcols && sp.subcols.length ? sp.subcols : null;
    var hlStart = -1, hlEnd = -1, c0 = 0;
    sp.models.forEach(function (m) {
      var w = sub ? sub.length : (m.s > 0 ? m.s : 1);
      if (hlModel && m.n === hlModel) { hlStart = c0; hlEnd = c0 + w; }
      c0 += w;
    });
    function hlClass(a, b) {
      return hlStart >= 0 && a < hlEnd && b > hlStart ? " is-hl" : "";
    }
    var thead = "";
    if (sub) {
      thead += '<tr><th scope="col" rowspan="2" class="pm-col-label">항목</th><th scope="col" rowspan="2" class="pm-col-unit">단위</th>';
      var cm = 0;
      sp.models.forEach(function (m) {
        thead += '<th scope="col" colspan="' + sub.length + '" class="pm-mcol' + hlClass(cm, cm + sub.length) + '">' + esc(m.n) + "</th>";
        cm += sub.length;
      });
      thead += "</tr><tr>";
      var ci = 0;
      sp.models.forEach(function (m) {
        sub.forEach(function (sc) {
          thead += '<th scope="col" class="pm-subcol' + hlClass(ci, ci + 1) + '">' + esc(sc) + "</th>";
          ci += 1;
        });
      });
      thead += "</tr>";
    } else {
      thead += '<tr><th scope="col" class="pm-col-label">항목</th><th scope="col" class="pm-col-unit">단위</th>';
      var cc = 0;
      sp.models.forEach(function (m) {
        var w = m.s > 0 ? m.s : 1;
        thead += '<th scope="col" colspan="' + w + '" class="pm-mcol' + hlClass(cc, cc + w) + '">' + esc(m.n) + "</th>";
        cc += w;
      });
      thead += "</tr>";
    }
    var tbody = "";
    sp.rows.forEach(function (row) {
      if (row.sec) {
        tbody += '<tr class="pm-sec"><th colspan="' + (leaf + 2) + '" scope="colgroup">' + esc(row.sec) + "</th></tr>";
        return;
      }
      var label = esc(row.l || "");
      if (row.k) label += ' <em>' + esc(row.k) + "</em>";
      var tr = '<tr><th scope="row"><span class="pm-row-label">' + label + "</span>";
      if (row.e) tr += '<span class="pm-row-en">' + esc(row.e) + "</span>";
      tr += '</th><td class="pm-unit">' + esc(row.u || "-") + "</td>";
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
        tr += '<td class="pm-val' + hlClass(idx, j) + '"' + (span > 1 ? ' colspan="' + span + '"' : "") + ">" + (val === "" ? "–" : esc(val)) + "</td>";
        idx = j;
      }
      tr += "</tr>";
      tbody += tr;
    });
    var multi = leaf > 1 ? " is-multi" : "";
    return (
      '<div class="pm-table-wrap" role="region" aria-label="' + esc(sp.name) + ' 표준사양표"' + (leaf > 1 ? ' tabindex="0"' : "") + ">" +
      '<table class="spec-table pm-table' + multi + '"><caption class="sr-only">' + esc(sp.name) + " 표준사양</caption><thead>" + thead + "</thead><tbody>" + tbody + "</tbody></table></div>"
    );
  }

  function renderProductSpec(p) {
    var info = specInfoFor(p.code);
    /* 공식 제원이 붙은 상품·새 업데이트 품목은 옛 홈페이지 언급 없이 안내 문구만 표시한다 (자료 없는 상품은 기존 문구 유지) */
    if (pdNoteEl) {
      pdNoteEl.textContent = hasPrice(p) ? PD_NOTE_PRICED : (isUpdatedProduct(p) ? PD_NOTE_SPEC : PD_NOTE_LEGACY);
    }
    if (!pdSpecEl) return;
    if (!info) {
      pdSpecEl.hidden = true;
      pdSpecEl.innerHTML = "";
      return;
    }
    var sp = info.product;
    var m = info.match;
    var dsMeta = info.dataset.meta || {};
    var maker = dsMeta.maker || "(주)프로테크산업";
    var isSeries = m.type === "series";
    var badge = isSeries ? "공식 계열 제원" : "공식 제원";
    var html = "";
    html += '<div class="pd-spec-head">';
    html += '<span class="pd-spec-badge' + (isSeries ? " is-series" : "") + '">' + badge + "</span>";
    if (sp.discontinued) html += '<span class="pd-spec-badge is-discontinued">단종</span>';
    html += '<h3 class="pd-spec-title">' + esc(maker) + ' 공식 자료 — ' + esc(sp.title || sp.name) + "</h3>";
    html += '<p class="pd-spec-cat">' + esc(sp.catName || "") + (sp.lead ? " · " + esc(sp.lead) : "") + "</p>";
    if (sp.desc) html += '<p class="pd-spec-desc">' + esc(sp.desc) + "</p>";
    html += "</div>";
    if (sp.discontinued) {
      html += '<p class="pd-spec-banner is-disc">' + esc(maker) + ' 공식 홈페이지에 <strong>단종</strong>으로 표시된 제품입니다. 재고·취급 여부는 전화(063-831-1522)로 확인해 주세요.</p>';
    }
    if (isSeries) {
      html += '<p class="pd-spec-banner">쇼핑몰에 등록된 모델명과 공식 홈페이지의 모델명이 달라, <strong>같은 계열의 공식 제원표</strong>를 참고로 보여드립니다. 정확한 모델·가격·재고는 전화(063-831-1522)로 확인해 주세요.</p>';
      if (m.note) html += '<p class="pd-spec-banner is-note">' + esc(m.note) + "</p>";
    } else if (m.type === "variant" && m.note) {
      html += '<p class="pd-spec-banner">' + esc(m.note) + "</p>";
    }
    if (m.type !== "series" && m.model && sp.models.length > 1) {
      html += '<p class="pd-spec-hl-note"><span class="pd-hl-chip">' + esc(m.model) + "</span> 칸을 강조해 표시했습니다.</p>";
    }
    if (sp.features && sp.features.length) {
      html += '<h4 class="pd-spec-subtitle">공식 제품 특징</h4><ul class="pd-spec-features">';
      sp.features.forEach(function (f) { html += "<li>" + esc(f) + "</li>"; });
      html += "</ul>";
    }
    var table = specTableHtml(sp, m.type === "series" ? null : m.model);
    if (table) {
      html += '<h4 class="pd-spec-subtitle">공식 표준사양 (제원)</h4>' + table;
    } else {
      html += '<p class="pd-spec-banner">공식 페이지에 별도의 표준사양표가 없습니다. 자세한 제원은 전화(063-831-1522)로 문의해 주세요.</p>';
    }
    if (sp.acc && sp.acc.length) {
      html += '<h4 class="pd-spec-subtitle">' + esc(sp.accTitle || "표준부속품") + '</h4><ul class="pd-spec-acc">';
      sp.acc.forEach(function (a) { html += "<li>" + esc(a) + "</li>"; });
      html += "</ul>";
    }
    if (sp.notes && sp.notes.length) {
      html += '<ul class="pd-spec-notes">';
      sp.notes.forEach(function (n) { html += "<li>" + esc(n) + "</li>"; });
      html += "</ul>";
    }
    var manualHtml = "";
    if (sp.manual && sp.manual.url) {
      manualHtml = ' · <a href="' + esc(sp.manual.url) + '" target="_blank" rel="noopener">' + esc(sp.manual.name || "공식 사용설명서") + '</a> <span class="sr-only">(새 창 열림)</span>';
    }
    html += '<p class="pd-spec-source">출처: <a href="' + esc(sp.url) + '" target="_blank" rel="noopener">' + esc(maker) + ' 공식 제품 페이지</a> <span class="sr-only">(새 창 열림)</span>' + manualHtml + ' · 공식 홈페이지 표기 그대로</p>';
    pdSpecEl.innerHTML = html;
    pdSpecEl.hidden = false;
  }

  function openProduct(code) {
    var p = productByCode[code];
    if (!p || !productModal) return;
    currentProduct = p;
    var cat = catByCode[p.cat];
    if (pdCat) pdCat.textContent = (cat ? cat.name : "") + (p.sub ? " › " + p.sub : "");
    if (pdBrand) pdBrand.textContent = p.brand || "브랜드 미표기";
    if (pdName) pdName.textContent = p.name;
    if (pdCode) pdCode.textContent = p.code;
    if (pdMedia) {
      var pdAlt = p.credit ? p.name + " — " + p.credit : p.name + " 상품 사진";
      pdMedia.innerHTML = p.thumb
        ? '<img src="' + esc(p.thumb) + '" alt="' + esc(pdAlt) + '" width="400" height="400" />' + (p.credit ? '<p class="pd-photo-credit">사진: ' + esc(p.credit) + '</p>' : '')
        : '<span class="product-noimg"><svg class="icon" aria-hidden="true"><use href="#i-wrench"/></svg><span>사진 준비 중</span></span>';
    }
    if (pdPrice) pdPrice.classList.toggle("has-price", hasPrice(p));
    if (pdPriceVal) pdPriceVal.innerHTML = priceValueHtml(p);
    if (pdCall) pdCall.href = "tel:" + PHONE_STORE;
    if (pdSms) {
      var smsText = hasPrice(p)
        ? "[부송종합공구 문의] " + p.name + " [" + p.code + "] 1개\n판매가 " + fmt(p.price) + "원 (" + priceNoteOf(p) + ")\n재고 확인 부탁드립니다."
        : "[부송종합공구 문의] " + p.name + " [" + p.code + "] 1개\n가격과 재고를 확인해 주세요.";
      pdSms.href = "sms:" + PHONE_MOBILE + "?body=" + encodeURIComponent(smsText);
    }
    renderProductSpec(p);
    syncModalAddButton();
    if (!productModal.open) {
      productModal.showModal();
      document.documentElement.classList.add("modal-open");
    }
  }

  function closeProduct() {
    if (productModal && productModal.open) productModal.close();
  }

  function onDialogClose() {
    if (!document.querySelector("dialog.shop-modal[open]")) {
      document.documentElement.classList.remove("modal-open");
    }
    if (cartFab && !(cartDrawer && cartDrawer.open)) cartFab.setAttribute("aria-expanded", "false");
  }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-show"); }, 2600);
  }

  /* ---------- 카테고리 버튼 ---------- */
  var mqMobile = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
  var mqHover = window.matchMedia ? window.matchMedia("(hover: hover)") : null;

  function isMobileLayout() {
    return mqMobile ? mqMobile.matches : window.innerWidth <= 760;
  }
  function isHoverCapable() {
    return mqHover ? mqHover.matches : true;
  }
  function isHoverMode() {
    return !isMobileLayout() && isHoverCapable();
  }

  function renderCats() {
    if (!catsEl) return;
    var html = '<button type="button" class="shop-cat' + (state.cat === "all" ? " is-active" : "") + '" data-cat="all" aria-pressed="' + (state.cat === "all" ? "true" : "false") + '">전체 <span>' + fmt(DATA.products.length) + '</span></button>';
    DATA.categories.forEach(function (c) {
      var active = state.cat === c.code;
      var hasSubs = !!(subsByCat[c.code] && subsByCat[c.code].items.length);
      html += '<button type="button" class="shop-cat' + (active ? " is-active" : "") + '" data-cat="' + esc(c.code) + '" aria-pressed="' + (active ? "true" : "false") + '"' +
        (hasSubs ? ' aria-haspopup="true" aria-expanded="false" data-has-sub="1"' : '') + '>' +
        esc(c.name) + ' <span>' + fmt(c.count) + '</span>' +
        (hasSubs ? '<i class="shop-cat-caret" aria-hidden="true"></i>' : '') + '</button>';
    });
    catsEl.innerHTML = html;
  }

  function updateCatButtons() {
    if (!catsEl) return;
    var btns = catsEl.querySelectorAll("[data-cat]");
    for (var i = 0; i < btns.length; i++) {
      var code = btns[i].getAttribute("data-cat");
      var active = code === state.cat;
      btns[i].classList.toggle("is-active", active);
      btns[i].setAttribute("aria-pressed", active ? "true" : "false");
      if (btns[i].hasAttribute("aria-expanded")) {
        var open = !!(flyoutEl && !flyoutEl.hidden && flyoutCode === code) || !!(subbarEl && !subbarEl.hidden && subbarCode === code);
        btns[i].setAttribute("aria-expanded", open ? "true" : "false");
        btns[i].classList.toggle("is-open", open);
      }
    }
  }

  /* ---------- 콤프레셔 2단계 확장 메뉴 (브랜드 → 마력수) ---------- */
  var compOpen = false;
  var compPreview = null;
  var compCollapseTimer = null;
  var flyoutBtn = null;
  var lastMouseX = null;
  var lastMouseY = null;

  function compHeadHtml() {
    return '<div class="shop-comp-head">' +
      '<p class="shop-comp-title">콤프레셔 브랜드 · 마력수 <span>총 ' + fmt(compTree.total) + '종</span></p>' +
      '<div class="shop-comp-tools">' +
        '<button type="button" class="shop-comp-all" data-comp-all aria-label="콤프레셔 전체 보기">콤프레셔 전체</button>' +
        '<button type="button" class="shop-comp-close" data-comp-close aria-label="콤프레셔 브랜드·마력수 메뉴 접기">접기</button>' +
      '</div>' +
    '</div>';
  }
  function compCompaniesHtml() {
    var html = '<div class="shop-comp-companies" role="group" aria-label="콤프레셔 브랜드">';
    compTree.companies.forEach(function (co) {
      var active = state.cbrand === co.name;
      html += '<button type="button" class="shop-comp-co' + (active ? ' is-active' : '') + '" data-comp-co="' + esc(co.name) + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-expanded="false">' +
        '<span class="shop-comp-co-name">' + esc(co.name) + '</span><span class="shop-comp-num">' + fmt(co.count) + '</span>' +
      '</button>';
    });
    html += '</div>';
    return html;
  }
  function compHpsInnerHtml(companyName) {
    var co = companyName ? compTree.byCompany[companyName] : null;
    if (!co) return '<p class="shop-comp-hint">브랜드에 마우스를 올리거나 눌러 마력수별로 좁혀 보세요.</p>';
    var allActive = state.cbrand === co.name && !state.hp;
    var html = '<button type="button" class="shop-comp-hp' + (allActive ? ' is-active' : '') + '" data-comp-hp="" aria-pressed="' + (allActive ? 'true' : 'false') + '">' +
      '<span>' + esc(co.name) + ' 전체</span><span class="shop-comp-num">' + fmt(co.count) + '</span></button>';
    co.hps.forEach(function (h) {
      var active = state.cbrand === co.name && state.hp === h.name;
      html += '<button type="button" class="shop-comp-hp' + (active ? ' is-active' : '') + '" data-comp-hp="' + esc(h.name) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        '<span>' + esc(h.name) + '</span><span class="shop-comp-num">' + fmt(h.count) + '</span></button>';
    });
    return html;
  }
  function ensureCompPanelShell(panel) {
    if (panel.getAttribute("data-comp-ready") === "1") return;
    panel.innerHTML = compHeadHtml() + compCompaniesHtml() + '<div data-comp-hps-slot></div>';
    panel.setAttribute("data-comp-ready", "1");
  }
  function updateCompPanels() {
    var panels = document.querySelectorAll("[data-comp-panel]");
    if (!panels.length) return;
    if (compPreview && !compTree.byCompany[compPreview]) compPreview = null;
    if (!compPreview && state.cbrand && compTree.byCompany[state.cbrand]) compPreview = state.cbrand;
    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      if (!compOpen) { panel.hidden = true; continue; }
      ensureCompPanelShell(panel);
      panel.hidden = false;
      var cos = panel.querySelectorAll("[data-comp-co]");
      for (var j = 0; j < cos.length; j++) {
        var name = cos[j].getAttribute("data-comp-co");
        var active = state.cbrand === name;
        cos[j].classList.toggle("is-active", active);
        cos[j].setAttribute("aria-pressed", active ? "true" : "false");
        var pv = compPreview === name;
        cos[j].classList.toggle("is-preview", pv);
        cos[j].setAttribute("aria-expanded", pv ? "true" : "false");
      }
      var slot = panel.querySelector("[data-comp-hps-slot]");
      if (slot) {
        var key = compPreview || "";
        if (slot.getAttribute("data-comp-for") !== key) {
          slot.innerHTML = '<div class="shop-comp-hps" role="group" aria-label="' + esc((compPreview || "콤프레셔") + " 마력수") + '">' + compHpsInnerHtml(compPreview) + '</div>';
          slot.setAttribute("data-comp-for", key);
        } else {
          var hps = slot.querySelectorAll("[data-comp-hp]");
          for (var k = 0; k < hps.length; k++) {
            var hv = hps[k].getAttribute("data-comp-hp") || "";
            var ha = state.cbrand === compPreview && (state.hp || "") === hv;
            hps[k].classList.toggle("is-active", ha);
            hps[k].setAttribute("aria-pressed", ha ? "true" : "false");
          }
        }
      }
      var parent = panel.parentNode ? panel.parentNode.querySelector("[data-comp-parent]") : null;
      if (parent) parent.setAttribute("aria-expanded", compOpen ? "true" : "false");
      var card = panel.getAttribute("data-comp-scope") === "flyout" && panel.parentNode ? panel.parentNode : null;
      if (card && card.classList && card.classList.contains("shop-flyout-card")) {
        card.classList.toggle("has-comp-open", compOpen);
      }
    }
  }
  function repositionFlyout() {
    if (flyoutBtn && flyoutEl && !flyoutEl.hidden) positionFlyout(flyoutBtn);
  }
  function setCompPreview(name) {
    if (name && !compTree.byCompany[name]) return;
    if (compPreview === name) return;
    compPreview = name;
    updateCompPanels();
    repositionFlyout();
  }
  function cancelCompCollapse() {
    if (compCollapseTimer) { window.clearTimeout(compCollapseTimer); compCollapseTimer = null; }
  }

  /* ---------- 하위 분류 패널(PC 호버) · 칩 바(모바일 탭) ---------- */
  var flyoutCode = null;
  var subbarCode = null;
  var openTimer = null;
  var closeTimer = null;
  var suppressFocusOpen = false;
  var pointerInput = false;

  function flyoutHtml(code) {
    var g = subsByCat[code];
    if (!g) return "";
    var allActive = state.cat === code && !state.sub;
    var html = '<div class="shop-flyout-card">' +
      '<div class="shop-flyout-head">' +
        '<p class="shop-flyout-title">' + esc(g.name) + '</p>' +
        '<p class="shop-flyout-total">전체 ' + fmt(g.count) + '종</p>' +
      '</div>' +
      '<div class="shop-flyout-list">' +
        '<button type="button" class="shop-flyout-item shop-flyout-all' + (allActive ? ' is-active' : '') + '" data-fly-cat="' + esc(code) + '" data-fly-sub="" aria-pressed="' + (allActive ? 'true' : 'false') + '">' +
          '<span class="shop-flyout-name">전체 보기</span><span class="shop-flyout-num">' + fmt(g.count) + '</span>' +
        '</button>';
    g.items.forEach(function (s) {
      var active = state.cat === code && state.sub === s.name;
      var isCompParent = code === COMP_CAT && s.name === COMP_SUB;
      html += '<button type="button" class="shop-flyout-item' + (active ? ' is-active' : '') + (isCompParent ? ' shop-flyout-parent' : '') + '" data-fly-cat="' + esc(code) + '" data-fly-sub="' + esc(s.name) + '"' +
        (isCompParent ? ' data-comp-parent="1" aria-haspopup="true" aria-expanded="false"' : '') + ' aria-pressed="' + (active ? 'true' : 'false') + '">' +
        '<span class="shop-flyout-name">' + esc(s.name) + '</span><span class="shop-flyout-num">' + fmt(s.count) + (isCompParent ? ' <i class="shop-comp-caret" aria-hidden="true"></i>' : '') + '</span>' +
      '</button>';
    });
    html += '</div>';
    if (code === COMP_CAT) {
      html += '<div class="shop-comp-panel" data-comp-panel data-comp-scope="flyout" hidden></div>';
    }
    html += '<p class="shop-flyout-hint">하위 분류를 누르면 그 분류의 상품만 바로 보입니다. 콤프레셔는 브랜드 → 마력수까지 확장됩니다.</p>' +
    '</div>';
    return html;
  }

  function positionFlyout(btn) {
    if (!catsWrap || !flyoutEl || !btn) return;
    var card = flyoutEl.querySelector(".shop-flyout-card");
    if (!card) return;
    var wr = catsWrap.getBoundingClientRect();
    var br = btn.getBoundingClientRect();
    if (!wr.width) return;
    var margin = 14;
    var gap = 6;
    flyoutEl.classList.remove("is-up");
    card.style.maxHeight = "";
    flyoutEl.style.left = "0px";
    flyoutEl.style.top = Math.round(br.bottom - wr.top) + "px";
    var fw = flyoutEl.offsetWidth;
    var left = Math.round(br.left - wr.left);
    if (left + fw > wr.width) left = wr.width - fw; // 오른쪽 끝에서 잘리지 않게
    if (left < 0) left = 0;
    flyoutEl.style.left = left + "px";
    var fr = flyoutEl.getBoundingClientRect();
    var availBelow = window.innerHeight - fr.top - margin;
    if (availBelow < 240) {
      // 아래 공간이 너무 좁으면 버튼 위쪽으로 펼친다 (붙어 있는 헤더 뒤로는 들어가지 않게)
      var headBottom = 0;
      if (header) {
        var hr = header.getBoundingClientRect();
        if (hr.bottom > 0 && hr.top < window.innerHeight) headBottom = hr.bottom;
      }
      var availAbove = br.top - Math.max(margin, headBottom + 8);
      if (availAbove > availBelow) {
        var natH = fr.height;
        var useH = Math.min(natH, availAbove);
        flyoutEl.classList.add("is-up");
        flyoutEl.style.top = Math.round(br.top - wr.top - useH) + "px";
        if (useH < natH) card.style.maxHeight = Math.max(150, Math.floor(useH - gap)) + "px";
        return;
      }
    }
    if (availBelow < fr.height) {
      // 화면 아래로 잘리지 않게 높이를 줄이고 목록 안에서 스크롤
      card.style.maxHeight = Math.max(150, Math.floor(availBelow)) + "px";
    }
  }

  function openFlyout(code, btn) {
    if (!flyoutEl || !catsWrap || isMobileLayout()) return;
    var g = subsByCat[code];
    if (!g) return;
    var b = btn || (catsEl ? catsEl.querySelector('[data-cat="' + code + '"]') : null);
    if (!b) return;
    flyoutCode = code;
    flyoutBtn = b;
    lastMouseX = null;
    lastMouseY = null;
    flyoutEl.innerHTML = flyoutHtml(code);
    flyoutEl.setAttribute("aria-label", g.name + " 하위 분류");
    flyoutEl.hidden = false;
    if (code === COMP_CAT) {
      if (state.cat === COMP_CAT && state.sub === COMP_SUB) {
        compOpen = true;
        if (!compPreview) compPreview = state.cbrand || null;
      } else {
        compOpen = false;
      }
      updateCompPanels();
    } else {
      compOpen = false;
      compPreview = null;
    }
    positionFlyout(b);
    updateCatButtons();
  }

  function closeFlyout(immediate) {
    if (openTimer) { window.clearTimeout(openTimer); openTimer = null; }
    if (immediate && closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
    cancelCompCollapse();
    compOpen = false;
    compPreview = null;
    flyoutBtn = null;
    if (!flyoutEl || flyoutEl.hidden) { flyoutCode = null; return; }
    flyoutEl.hidden = true;
    flyoutEl.innerHTML = "";
    flyoutEl.classList.remove("is-up");
    flyoutEl.style.top = "";
    flyoutEl.style.left = "";
    flyoutCode = null;
    updateCatButtons();
  }

  function scheduleCloseFlyout(delay) {
    if (closeTimer) window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(function () {
      closeTimer = null;
      closeFlyout();
    }, delay == null ? 160 : delay);
  }

  function syncFlyout() {
    if (!flyoutEl || flyoutEl.hidden || !flyoutCode) return;
    var items = flyoutEl.querySelectorAll("[data-fly-cat]");
    for (var i = 0; i < items.length; i++) {
      var sub = items[i].getAttribute("data-fly-sub") || "";
      var active = state.cat === flyoutCode && (state.sub || "") === sub;
      items[i].classList.toggle("is-active", active);
      items[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function subbarHtml(code) {
    var g = subsByCat[code];
    if (!g) return "";
    var allActive = state.cat === code && !state.sub;
    var html = '<div class="shop-subbar-head">' +
      '<p class="shop-subbar-title">' + esc(g.name) + ' <span>하위 분류</span></p>' +
      '<button type="button" class="shop-subbar-close" data-subbar-close aria-label="하위 분류 접기">접기 <svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>' +
      '</div>' +
      '<div class="shop-subbar-chips">' +
        '<button type="button" class="shop-subchip' + (allActive ? ' is-active' : '') + '" data-sub="" aria-pressed="' + (allActive ? 'true' : 'false') + '">전체 <span>' + fmt(g.count) + '</span></button>';
    g.items.forEach(function (s) {
      var active = state.cat === code && state.sub === s.name;
      var isCompParent = code === COMP_CAT && s.name === COMP_SUB;
      html += '<button type="button" class="shop-subchip' + (active ? ' is-active' : '') + (isCompParent ? ' shop-subchip-parent' : '') + '" data-sub="' + esc(s.name) + '" aria-pressed="' + (active ? 'true' : 'false') + '"' + (isCompParent ? ' data-comp-parent="1" aria-expanded="false"' : '') + '>' + esc(s.name) + ' <span>' + fmt(s.count) + '</span>' + (isCompParent ? ' <i class="shop-comp-caret" aria-hidden="true"></i>' : '') + '</button>';
    });
    html += '</div>';
    if (code === COMP_CAT) {
      html += '<div class="shop-comp-panel" data-comp-panel data-comp-scope="subbar" hidden></div>';
    }
    return html;
  }

  function openSubbar(code) {
    if (!subbarEl) return;
    var g = subsByCat[code];
    if (!g) return;
    subbarCode = code;
    subbarEl.innerHTML = subbarHtml(code);
    subbarEl.setAttribute("aria-label", g.name + " 하위 분류");
    subbarEl.hidden = false;
    if (code === COMP_CAT && state.sub === COMP_SUB) {
      compOpen = true;
      if (!compPreview) compPreview = state.cbrand || null;
    }
    updateCompPanels();
    updateCatButtons();
  }

  function closeSubbar() {
    cancelCompCollapse();
    compOpen = false;
    compPreview = null;
    if (!subbarEl || subbarEl.hidden) { subbarCode = null; return; }
    subbarEl.hidden = true;
    subbarEl.innerHTML = "";
    subbarCode = null;
    updateCatButtons();
  }

  function syncSubbar() {
    if (!subbarEl || subbarEl.hidden || !subbarCode) return;
    var chips = subbarEl.querySelectorAll("[data-sub]");
    for (var i = 0; i < chips.length; i++) {
      var active = (chips[i].getAttribute("data-sub") || "") === (state.sub || "");
      chips[i].classList.toggle("is-active", active);
      chips[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function focusChip(code) {
    if (!catsEl) return;
    var b = catsEl.querySelector('[data-cat="' + code + '"]');
    if (!b) return;
    suppressFocusOpen = true;
    try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
    suppressFocusOpen = false;
  }

  function selectCategory(code, sub) {
    var nextCat = (code && catByCode[code]) ? code : "all";
    var nextSub = sub || "";
    if (nextCat === "all" || !subsByCat[nextCat] || !subsByCat[nextCat].map[nextSub]) nextSub = "";
    state.cat = nextCat;
    state.sub = nextCat === "all" ? "" : nextSub;
    state.cbrand = "";
    state.hp = "";
    compOpen = false;
    compPreview = null;
    cancelCompCollapse();
    applyFilters();
    syncUrl();
  }

  /* 콤프레셔 브랜드(회사) / 마력수 필터 — cat=10000000&sub=콤프레셔&cbrand=서원&hp=3.5HP */
  function selectComp(company, hp) {
    if (company && !compTree.byCompany[company]) company = "";
    state.cat = COMP_CAT;
    state.sub = COMP_SUB;
    state.cbrand = company || "";
    state.hp = (company && hp && compTree.byCompany[company].hpMap[hp]) ? hp : "";
    applyFilters();
    syncUrl();
  }

  /* ---------- 필터·목록 ---------- */
  function isDefaultView() {
    return state.cat === "all" && !state.sub && !String(state.q || "").trim() && !state.featuredOnly && !state.cbrand && !state.hp;
  }
  function getFiltered() {
    var tokens = String(state.q || "").trim().split(/\s+/).map(norm).filter(Boolean);
    var compFilter = state.cat === COMP_CAT && state.sub === COMP_SUB && (state.cbrand || state.hp);
    var out = [];
    for (var i = 0; i < DATA.products.length; i++) {
      var p = DATA.products[i];
      if (state.cat !== "all" && p.cat !== state.cat) continue;
      if (state.sub && p.sub !== state.sub) continue;
      if (compFilter) {
        if (state.cbrand && (!p._comp || p._comp.company !== state.cbrand)) continue;
        if (state.hp && (!p._comp || p._comp.hp !== state.hp)) continue;
      }
      if (state.featuredOnly && !p.featured) continue;
      var ok = true;
      for (var j = 0; j < tokens.length; j++) {
        if (p._hay.indexOf(tokens[j]) === -1) { ok = false; break; }
      }
      if (ok) out.push(p);
    }
    /* 전체 기본 화면에서는 사장님 선정 12종만 정해진 순서로 보여준다.
       (나머지 상품은 검색어·분류·대표 사진 토글에서 그대로 검색·조회된다) */
    if (isDefaultView()) {
      var pinned = [];
      for (var k = 0; k < out.length; k++) {
        if (Object.prototype.hasOwnProperty.call(pinnedOrder, out[k].code)) pinned.push(out[k]);
      }
      pinned.sort(function (a, b) { return pinnedOrder[a.code] - pinnedOrder[b.code]; });
      out = pinned;
    }
    return out;
  }

  function cardHtml(p) {
    var cat = catByCode[p.cat];
    var catName = cat ? cat.name : "";
    var cardAlt = p.credit ? p.name + " — " + p.credit : p.name + " 상품 사진";
    var thumb = p.thumb
      ? '<img src="' + esc(p.thumb) + '" alt="' + esc(cardAlt) + '" width="400" height="400" loading="lazy" decoding="async" />' + (p.credit ? '<span class="product-credit">' + esc(p.credit) + '</span>' : '')
      : '<span class="product-noimg"><svg class="icon" aria-hidden="true"><use href="#i-wrench"/></svg><span>사진 준비 중</span></span>';
    var inCart = !!state.cart[p.code];
    return '<article class="product-card" data-code="' + esc(p.code) + '">' +
      '<button type="button" class="product-thumb" data-open-code="' + esc(p.code) + '" aria-label="' + esc(p.name) + ' 상세 보기">' + thumb + '</button>' +
      '<div class="product-body">' +
        '<p class="product-cat">' + esc(catName) + (p.sub ? ' · ' + esc(p.sub) : '') + '</p>' +
        '<p class="product-brand">' + esc(p.brand || '브랜드 미표기') + specFlagHtml(p.code) + '</p>' +
        '<h3 class="product-name"><button type="button" class="product-name-btn" data-open-code="' + esc(p.code) + '">' + esc(p.name) + '</button></h3>' +
        '<p class="product-code">상품코드 <strong>' + esc(p.code) + '</strong></p>' +
        (hasPrice(p)
          ? '<p class="product-price has-price"><span>가격</span><span class="price-val">' + priceValueHtml(p) + '</span></p>'
          : '<p class="product-price"><span>가격</span><strong>전화·문자 문의</strong></p>') +
        '<div class="product-actions">' +
          '<button type="button" class="btn-card-add' + (inCart ? ' is-in-cart' : '') + '" data-add-code="' + esc(p.code) + '">' + (inCart ? '장바구니 담김 ✓' : '장바구니 담기') + '</button>' +
          '<button type="button" class="btn-card-detail" data-open-code="' + esc(p.code) + '">상세</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function updateStatus() {
    var total = currentList.length;
    var catName = state.cat !== "all" && catByCode[state.cat] ? catByCode[state.cat].name : "";
    var loc = catName ? catName + (state.sub ? " > " + state.sub : "") : "";
    if (state.cbrand) loc += " > " + state.cbrand;
    if (state.hp) loc += " > " + state.hp;
    var parts = [];
    if (loc) parts.push(loc);
    if (state.q.trim()) parts.push('검색어 “' + state.q.trim() + '”');
    if (state.featuredOnly) parts.push("대표 사진 상품");
    if (statusEl) {
      statusEl.textContent = isDefaultView()
        ? "추천 상품 " + fmt(total) + "종 (전체 " + fmt(DATA.products.length) + "종은 검색·카테고리에서 볼 수 있어요)"
        : (parts.length
          ? parts.join(" · ") + " · " + fmt(total) + "종"
          : "전체 " + fmt(total) + "종을 보고 있습니다.");
    }
    var hasCat = state.cat !== "all" || !!state.sub || !!state.cbrand || !!state.hp;
    var hasOther = !!state.q.trim() || state.featuredOnly;
    if (resetBtn) {
      resetBtn.hidden = !(hasCat || hasOther);
      resetBtn.textContent = hasOther ? "검색 조건 초기화" : "분류 초기화";
    }
  }

  function appendMore() {
    var total = currentList.length;
    var slice = currentList.slice(state.shown, state.shown + PAGE_SIZE);
    if (slice.length) {
      gridEl.insertAdjacentHTML("beforeend", slice.map(cardHtml).join(""));
      state.shown += slice.length;
    }
    if (moreBtn) {
      moreBtn.hidden = total === 0 || state.shown >= total;
      moreBtn.textContent = "더 보기 (" + fmt(state.shown) + " / " + fmt(total) + ")";
    }
    if (moreInfoEl) moreInfoEl.textContent = total && !isDefaultView() ? fmt(state.shown) + " / " + fmt(total) + "종 표시" : "";
  }

  function applyFilters() {
    currentList = getFiltered();
    state.shown = 0;
    if (gridEl) gridEl.innerHTML = "";
    if (emptyEl) emptyEl.hidden = currentList.length !== 0;
    updateStatus();
    if (currentList.length) appendMore();
    else {
      if (moreBtn) moreBtn.hidden = true;
      if (moreInfoEl) moreInfoEl.textContent = "";
    }
    updateCatButtons();
    if (subbarEl && !subbarEl.hidden) {
      if (subbarCode !== state.cat || state.cat === "all") closeSubbar();
      else syncSubbar();
    }
    syncFlyout();
    updateCompPanels();
    if (qClear) qClear.hidden = !qInput.value;
  }

  function resetFilters() {
    state.q = "";
    state.cat = "all";
    state.sub = "";
    state.cbrand = "";
    state.hp = "";
    state.featuredOnly = false;
    if (qInput) qInput.value = "";
    if (featuredInput) featuredInput.checked = false;
    if (qClear) qClear.hidden = true;
    closeFlyout(true);
    closeSubbar();
    applyFilters();
    syncUrl();
  }

  /* ---------- 이벤트 ---------- */
  if (qInput) {
    qInput.addEventListener("input", function () {
      state.q = qInput.value;
      applyFilters();
      syncUrl();
    });
    qInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        qInput.blur();
      }
    });
  }
  if (qClear) {
    qClear.addEventListener("click", function () {
      qInput.value = "";
      state.q = "";
      qClear.hidden = true;
      applyFilters();
      syncUrl();
      qInput.focus();
    });
  }
  if (featuredInput) {
    featuredInput.addEventListener("change", function () {
      state.featuredOnly = featuredInput.checked;
      applyFilters();
      syncUrl();
    });
  }
  if (catsEl) {
    catsEl.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-cat]");
      if (!btn) return;
      var code = btn.getAttribute("data-cat") || "all";
      var hasSubs = !!(subsByCat[code] && subsByCat[code].items.length);
      if (isMobileLayout()) {
        /* 모바일·태치: 대분류를 탭하면 하위 중분류 칩 바가 펼쳐진다 */
        if (code === "all") {
          closeSubbar();
          if (state.cat !== "all" || state.sub) selectCategory("all");
          return;
        }
        if (state.cat === code && subbarEl && !subbarEl.hidden && subbarCode === code) {
          closeSubbar();
          return;
        }
        if (state.cat === code) {
          openSubbar(code);
          return;
        }
        selectCategory(code);
        if (hasSubs) openSubbar(code);
        else closeSubbar();
        return;
      }
      /* PC: 클릭하면 그 대분류로 바로 필터링 */
      if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
      if (code === "all") {
        closeTimeout();
        closeFlyout(true);
        if (state.cat !== "all" || state.sub) selectCategory("all");
        return;
      }
      if (state.cat !== code || state.sub) selectCategory(code);
      if (!hasSubs) {
        closeTimeout();
        closeFlyout(true);
      } else if (!isHoverCapable()) {
        /* 호버가 없는 넓은 화면(태치 노트북 등): 눌러서 패널을 빼고 접는다 */
        closeTimeout();
        if (flyoutEl && !flyoutEl.hidden && flyoutCode === code) closeFlyout(true);
        else openFlyout(code, btn);
      } else if (flyoutEl && (flyoutEl.hidden || flyoutCode !== code)) {
        /* 호버 중에 바로 클릭해도 페널이 열려 있도록 */
        openFlyout(code, btn);
      }
    });

    /* PC 호버: 대분류 버튼에 마우스를 올리면 하위 분류 패널 */
    catsEl.addEventListener("mouseover", function (e) {
      if (!isHoverMode()) return;
      var btn = e.target.closest("[data-cat]");
      if (!btn) return;
      if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
      if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
      if (openTimer) { window.clearTimeout(openTimer); openTimer = null; }
      var code = btn.getAttribute("data-cat");
      if (!code || code === "all" || !subsByCat[code] || !subsByCat[code].items.length) {
        if (flyoutEl && !flyoutEl.hidden) scheduleCloseFlyout(120);
        return;
      }
      if (flyoutEl && !flyoutEl.hidden && flyoutCode === code) return;
      openTimer = window.setTimeout(function () {
        openTimer = null;
        openFlyout(code, btn);
      }, 45);
    });
    catsEl.addEventListener("mouseout", function (e) {
      if (!isHoverMode()) return;
      var btn = e.target.closest("[data-cat]");
      if (!btn) return;
      var to = e.relatedTarget;
      if (to && catsWrap && catsWrap.contains(to)) return;
      if (flyoutEl && !flyoutEl.hidden) scheduleCloseFlyout(200);
    });

    /* 키보드: 대분류 버튼에서 ↓ 를 누르면 페널의 첫 항목으로 */
    catsEl.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "Down") return;
      var focused = document.activeElement && document.activeElement.closest ? document.activeElement.closest("[data-cat]") : null;
      if (!flyoutEl || flyoutEl.hidden) {
        /* Esc 로 덨힌 뒤 다시 ↓를 누르면 그 대분류의 페널을 다시 연다 */
        if (!focused) return;
        var fcode = focused.getAttribute("data-cat");
        if (!fcode || fcode === "all" || !subsByCat[fcode] || !subsByCat[fcode].items.length) return;
        openFlyout(fcode, focused);
      }
      if (!flyoutEl || flyoutEl.hidden) return;
      var items = flyoutEl.querySelectorAll(".shop-flyout-item");
      if (!items.length) return;
      e.preventDefault();
      var target = flyoutEl.querySelector(".shop-flyout-item.is-active") || items[0];
      target.focus();
    });
  }

  function closeTimeout() {
    if (openTimer) { window.clearTimeout(openTimer); openTimer = null; }
    if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
  }

  /* 패널·칩 바를 뗘나면 잡시 뒤에 닫는다 */
  if (catsWrap) {
    catsWrap.addEventListener("mouseleave", function () {
      if (!isHoverMode()) return;
      if (flyoutEl && !flyoutEl.hidden) scheduleCloseFlyout(180);
    });
  }

  if (flyoutEl) {
    flyoutEl.addEventListener("mouseenter", function () {
      if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
      if (openTimer) { window.clearTimeout(openTimer); openTimer = null; }
      cancelCompCollapse();
    });
    flyoutEl.addEventListener("mouseleave", function () {
      if (!isHoverMode()) return;
      cancelCompCollapse();
      scheduleCloseFlyout(160);
    });
    /* PC 호버: 콤프레셔에 마우스를 올리면 브랜드 → 마력수 확장 메뉴가 펼쳐진다 */
    flyoutEl.addEventListener("mouseover", function (e) {
      if (!isHoverMode()) return;
      cancelCompCollapse();
      var samePos = e.clientX === lastMouseX && e.clientY === lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      var parentHit = e.target.closest("[data-comp-parent]");
      var panelHit = e.target.closest("[data-comp-panel]");
      if (parentHit || panelHit) {
        var changed = false;
        if (!compOpen) {
          compOpen = true;
          if (!compPreview) compPreview = state.cbrand || null;
          changed = true;
        }
        var coHit = e.target.closest("[data-comp-co]");
        if (coHit && !samePos) {
          var coName = coHit.getAttribute("data-comp-co");
          if (compPreview !== coName) { compPreview = coName; changed = true; }
        }
        if (changed) { updateCompPanels(); repositionFlyout(); }
        return;
      }
      if (e.target.closest(".shop-flyout-item") && compOpen && state.sub !== COMP_SUB) {
        compCollapseTimer = window.setTimeout(function () {
          compCollapseTimer = null;
          compOpen = false;
          updateCompPanels();
          repositionFlyout();
        }, 240);
      }
    });
    /* 같은 브랜드 버튼 안에서도 마우스가 움직이면 그 브랜드의 마력수 목록을 보여준다 */
    flyoutEl.addEventListener("mousemove", function (e) {
      if (!isHoverMode() || !compOpen) return;
      var coHit = e.target.closest("[data-comp-co]");
      if (!coHit) return;
      var coName = coHit.getAttribute("data-comp-co");
      if (compPreview === coName) return;
      cancelCompCollapse();
      compPreview = coName;
      updateCompPanels();
      repositionFlyout();
    });
    /* 키보드 접근: 콤프레셔·브랜드 버튼에 포커스가 가면 해당 단계를 펼친다 */
    flyoutEl.addEventListener("focusin", function (e) {
      if (e.target.closest("[data-comp-parent]")) {
        if (!compOpen) {
          compOpen = true;
          if (!compPreview) compPreview = state.cbrand || null;
          updateCompPanels();
          repositionFlyout();
        }
        return;
      }
      var coHit = e.target.closest("[data-comp-co]");
      if (coHit) {
        if (!compOpen) compOpen = true;
        setCompPreview(coHit.getAttribute("data-comp-co"));
      }
    });
    flyoutEl.addEventListener("click", function (e) {
      if (e.target.closest("[data-comp-all]")) {
        compOpen = true;
        compPreview = null;
        selectComp("", "");
        updateCompPanels();
        repositionFlyout();
        return;
      }
      var compCo = e.target.closest("[data-comp-co]");
      if (compCo) {
        var coName = compCo.getAttribute("data-comp-co");
        compOpen = true;
        compPreview = coName;
        selectComp(coName, "");
        updateCompPanels();
        repositionFlyout();
        return;
      }
      var compHp = e.target.closest("[data-comp-hp]");
      if (compHp) {
        var hpName = compHp.getAttribute("data-comp-hp") || "";
        var coForHp = compPreview || state.cbrand;
        if (coForHp) {
          compOpen = true;
          compPreview = coForHp;
          selectComp(coForHp, hpName);
          updateCompPanels();
          repositionFlyout();
        }
        return;
      }
      if (e.target.closest("[data-comp-close]")) {
        compOpen = false;
        updateCompPanels();
        repositionFlyout();
        return;
      }
      var item = e.target.closest("[data-fly-cat]");
      if (!item) return;
      var code = item.getAttribute("data-fly-cat");
      var sub = item.getAttribute("data-fly-sub") || "";
      if (item.hasAttribute("data-comp-parent")) {
        /* 콤프레셔: 전체를 보여주면서 브랜드·마력수 확장 메뉴를 열어 둔다 */
        closeTimeout();
        compPreview = state.cbrand || null;
        selectCategory(code, sub);
        compOpen = true;
        updateCompPanels();
        repositionFlyout();
        return;
      }
      closeTimeout();
      closeFlyout(true);
      selectCategory(code, sub);
      focusChip(state.cat);
    });
    flyoutEl.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(flyoutEl.querySelectorAll(".shop-flyout-item"));
      if (!items.length) return;
      var idx = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "Down") {
        e.preventDefault();
        items[idx < 0 ? 0 : (idx + 1) % items.length].focus();
      } else if (e.key === "ArrowUp" || e.key === "Up") {
        e.preventDefault();
        if (idx <= 0) {
          if (flyoutCode) focusChip(flyoutCode);
        } else {
          items[idx - 1].focus();
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        items[items.length - 1].focus();
      }
    });
  }

  if (subbarEl) {
    subbarEl.addEventListener("click", function (e) {
      if (e.target.closest("[data-subbar-close]")) {
        closeSubbar();
        return;
      }
      if (e.target.closest("[data-comp-all]")) {
        compOpen = true;
        compPreview = null;
        selectComp("", "");
        updateCompPanels();
        return;
      }
      var compCo = e.target.closest("[data-comp-co]");
      if (compCo) {
        var coName = compCo.getAttribute("data-comp-co");
        compOpen = true;
        compPreview = coName;
        selectComp(coName, "");
        updateCompPanels();
        return;
      }
      var compHp = e.target.closest("[data-comp-hp]");
      if (compHp) {
        var hpName = compHp.getAttribute("data-comp-hp") || "";
        var coForHp = compPreview || state.cbrand;
        if (coForHp) {
          compOpen = true;
          compPreview = coForHp;
          selectComp(coForHp, hpName);
          updateCompPanels();
        }
        return;
      }
      if (e.target.closest("[data-comp-close]")) {
        compOpen = false;
        updateCompPanels();
        return;
      }
      var chip = e.target.closest("[data-sub]");
      if (!chip) return;
      var sub = chip.getAttribute("data-sub") || "";
      if (sub && !(subsByCat[state.cat] && subsByCat[state.cat].map[sub])) sub = "";
      var isComp = state.cat === COMP_CAT && sub === COMP_SUB;
      if ((state.sub || "") === sub) {
        if (isComp) {
          /* 이미 선택된 콤프레셔 칩을 다시 누르면 브랜드·마력수 메뉴를 펼치거나 접는다 */
          compOpen = !compOpen;
          if (compOpen) compPreview = state.cbrand || compPreview || null;
          updateCompPanels();
        }
        return;
      }
      state.sub = sub;
      state.cbrand = "";
      state.hp = "";
      cancelCompCollapse();
      if (isComp) {
        compOpen = true;
        compPreview = null;
      } else {
        compOpen = false;
        compPreview = null;
      }
      applyFilters();
      syncUrl();
    });
  }

  document.addEventListener("pointerdown", function () { pointerInput = true; }, true);
  document.addEventListener("mousedown", function () { pointerInput = true; }, true);
  document.addEventListener("keydown", function () { pointerInput = false; }, true);

  /* 키보드 접근: 대분류 버튼에 포커스가 가면 패널을 연다 (키보드 포커스일 때만) */
  if (catsWrap) {
    catsWrap.addEventListener("focusin", function (e) {
      if (suppressFocusOpen || isMobileLayout() || pointerInput) return;
      var btn = e.target.closest("[data-cat]");
      if (!btn) return;
      var code = btn.getAttribute("data-cat");
      if (code && code !== "all" && subsByCat[code] && subsByCat[code].items.length) {
        if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }
        if (openTimer) { window.clearTimeout(openTimer); openTimer = null; }
        openFlyout(code, btn);
      } else if (flyoutEl && !flyoutEl.hidden) {
        closeFlyout(true);
      }
    });
    catsWrap.addEventListener("focusout", function (e) {
      if (isMobileLayout()) return;
      var to = e.relatedTarget;
      if (to && catsWrap.contains(to)) return;
      if (flyoutEl && !flyoutEl.hidden) scheduleCloseFlyout(140);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    if (flyoutEl && !flyoutEl.hidden) {
      var code = flyoutCode;
      closeTimeout();
      closeFlyout(true);
      if (code) focusChip(code);
    }
  });

  document.addEventListener("click", function (e) {
    if (flyoutEl && !flyoutEl.hidden && catsWrap && !catsWrap.contains(e.target)) closeFlyout(true);
  });

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      resizeTimer = null;
      closeFlyout(true);
      if (subbarEl && !subbarEl.hidden && (!isMobileLayout() || subbarCode !== state.cat)) closeSubbar();
    }, 120);
  });
  if (resetBtn) resetBtn.addEventListener("click", resetFilters);
  if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetFilters);
  if (moreBtn) moreBtn.addEventListener("click", appendMore);

  if (gridEl) {
    gridEl.addEventListener("click", function (e) {
      var add = e.target.closest("[data-add-code]");
      if (add) {
        addToCart(add.getAttribute("data-add-code"), 1);
        return;
      }
      var open = e.target.closest("[data-open-code]");
      if (open) openProduct(open.getAttribute("data-open-code"));
    });
  }

  /* 상품 상세 팝업 */
  if (productModal) {
    productModal.addEventListener("close", onDialogClose);
    productModal.addEventListener("click", function (e) {
      if (e.target === productModal) productModal.close();
    });
  }
  if (productModalClose) productModalClose.addEventListener("click", closeProduct);
  if (pdAdd) {
    pdAdd.addEventListener("click", function () {
      if (!currentProduct) return;
      addToCart(currentProduct.code, 1);
      syncModalAddButton();
    });
  }

  /* 장바구니 드로어 */
  if (cartDrawer) {
    cartDrawer.addEventListener("close", onDialogClose);
    cartDrawer.addEventListener("click", function (e) {
      if (e.target === cartDrawer) cartDrawer.close();
    });
  }
  if (cartFab) cartFab.addEventListener("click", openCart);
  if (cartClose) cartClose.addEventListener("click", closeCart);
  if (cartEmptyClose) cartEmptyClose.addEventListener("click", closeCart);

  if (cartList) {
    cartList.addEventListener("click", function (e) {
      var dec = e.target.closest("[data-qty-dec]");
      if (dec) {
        var c1 = dec.getAttribute("data-qty-dec");
        if (state.cart[c1] > 1) {
          state.cart[c1] -= 1;
          saveCart();
          updateCartUI();
        }
        return;
      }
      var inc = e.target.closest("[data-qty-inc]");
      if (inc) {
        var c2 = inc.getAttribute("data-qty-inc");
        if (state.cart[c2] && state.cart[c2] < 99) {
          state.cart[c2] += 1;
          saveCart();
          updateCartUI();
        }
        return;
      }
      var rm = e.target.closest("[data-cart-remove]");
      if (rm) {
        var c3 = rm.getAttribute("data-cart-remove");
        var nm = productByCode[c3] ? productByCode[c3].name : "상품";
        delete state.cart[c3];
        saveCart();
        updateCartUI();
        renderCart();
        showToast("삭제했습니다 · " + nm);
      }
    });
  }
  if (cartClear) {
    cartClear.addEventListener("click", function () {
      if (!Object.keys(state.cart).length) return;
      state.cart = {};
      saveCart();
      updateCartUI();
      renderCart();
      showToast("장바구니를 비웠습니다.");
    });
  }

  /* 주문 내용 복사 */
  var copyResetTimer = null;
  function copyOrderText() {
    if (!orderText) return;
    var text = orderText.value;
    if (!text) return;
    function done() {
      showToast("주문 내용을 복사했습니다. 문자·메신저에 붙여넣어 보내세요.");
      if (orderCopyLabel) {
        orderCopyLabel.textContent = "복사됨 ✓";
        window.clearTimeout(copyResetTimer);
        copyResetTimer = window.setTimeout(function () { orderCopyLabel.textContent = "주문 내용 복사"; }, 2200);
      }
    }
    function fallback() {
      var ok = false;
      try {
        orderText.focus();
        orderText.select();
        orderText.setSelectionRange(0, text.length);
        ok = document.execCommand("copy");
      } catch (e) { ok = false; }
      if (ok) done();
      else {
        try { orderText.focus(); orderText.select(); } catch (e) {}
        showToast("자동 복사가 안 되면 선택된 내용을 길게 눌러 복사해 주세요.");
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  }
  if (orderCopy) orderCopy.addEventListener("click", copyOrderText);

  /* 초기화 */
  if (qInput) qInput.value = state.q;
  if (featuredInput) featuredInput.checked = state.featuredOnly;
  if (qClear) qClear.hidden = !state.q;
  loadCart();
  renderCats();
  updateCartUI();
  applyFilters();
  /* 모바일에서 ?cat=...&sub=... 로 들어오면 하위 분류 칩 바를 펼쳐 둔다 */
  if (isMobileLayout() && state.cat !== "all" && subsByCat[state.cat] && subsByCat[state.cat].items.length) {
    openSubbar(state.cat);
  }

  if (params) {
    var initialCode = params.get("code");
    if (initialCode && productByCode[initialCode]) {
      window.setTimeout(function () { openProduct(initialCode); }, 0);
    }
  }
})();
