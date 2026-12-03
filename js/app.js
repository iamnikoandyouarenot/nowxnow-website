/* 現現設計 NOWxNOW — site script (no build step, no dependencies) */
(function () {
  "use strict";
  // reload always starts at the top of the page (browsers otherwise restore the old scroll spot)
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("load", function () { window.scrollTo(0, 0); });
  var SITE = window.SITE || {};
  var GALLERY = window.GALLERY || {};
  var CATS = SITE.categories || {};
  var CAT_KEYS = Object.keys(CATS);
  var ALL = (window.PROJECTS || []).filter(function (p) { return p.visible !== false; })
    .map(function (p, i) { return [p, i]; })
    .sort(function (a, b) { var ya = parseInt(a[0].year, 10) || 0, yb = parseInt(b[0].year, 10) || 0; return yb - ya || a[1] - b[1]; })
    .map(function (x) { return x[0]; });
  var BY_ID = {};
  ALL.forEach(function (p) { BY_ID[p.id] = p; });
  var main = document.getElementById("main");
  var topbar = document.querySelector(".topbar");
  var heroTimer = null;
  var filter = "all";
  var view = "grid";
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function src(p, name) {
    if (!name) return "";
    if (/^(https?:|data:|\/)/.test(name)) return name;
    return "images/" + encodeURIComponent(p.id) + "/" + name;
  }
  function gallery(p) {
    var list = (p.images && p.images.length) ? p.images : (GALLERY[p.id] || []);
    return list.map(function (n) { return src(p, n); });
  }
  function cover(p) {
    if (p.cover) return src(p, p.cover);
    return gallery(p)[0] || "";
  }
  // "projectId/file.jpg" -> url (falls back to the project's cover)
  function ref(r) {
    if (!r) return "";
    if (/^(https?:|data:|images\/)/.test(r)) return r;
    var i = r.indexOf("/"), p = BY_ID[r.slice(0, i)];
    if (!p) return "";
    var name = r.slice(i + 1), g = gallery(p);
    var hit = g.filter(function (u) { return u.slice(-name.length - 1) === "/" + name || u === name; })[0];
    return hit || src(p, name);
  }
  function paras(text) {
    return String(text || "").split(/\n+/).filter(Boolean).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("");
  }
  function lines(text) { return esc(text).replace(/\n/g, "<br>"); }
  function img(url, alt, eager) {
    if (!url) return '<span class="fallback">' + esc(alt) + "</span>";
    return '<img src="' + esc(url) + '" alt="' + esc(alt) + '"' + (eager ? "" : ' loading="lazy"') +
      ' decoding="async" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'fallback\',textContent:this.alt}))">';
  }
  function link(p) { return "#/work/" + encodeURIComponent(p.id); }

  // ---------- home sections ----------
  function heroHTML() {
    var h = SITE.hero || {};
    var slides = (h.slides || []).map(function (r) {
      return { url: ref(r), p: BY_ID[String(r).split("/")[0]] };
    }).filter(function (s) { return s.url; });
    if (!slides.length) slides = ALL.filter(function (p) { return p.featured; }).map(function (p) { return { url: cover(p), p: p }; }).filter(function (s) { return s.url; });
    var first = slides[0] && slides[0].p;
    return '<section class="hero" aria-label="開場">' +
      slides.map(function (s, i) {
        var cap = s.p ? s.p.title + "　" + s.p.year : "";
        return '<div class="slide' + (i === 0 ? " on" : "") + '" data-cap="' + esc(cap) + '" data-href="' + (s.p ? link(s.p) : "") + '">' + img(s.url, s.p ? s.p.title : "", i === 0) + "</div>";
      }).join("") +
      '<div class="hero-copy"><div>' +
        (SITE.slogan ? '<p class="hero-slogan slogan">' + esc(SITE.slogan).replace(/^(.*?\.)\s*(.*)$/, '<span class="sl-a">$1</span> <span class="sl-b" data-t="$2">$2</span>') + "</p>" : "") +
        "<h1>" + lines(h.title || SITE.tagline) + "</h1>" +
        (h.sub ? '<p class="sub">' + esc(h.sub) + "</p>" : "") +
        '<div class="ctas"><a class="btn fill" href="#/works">看作品</a><a class="btn" href="#/entertainment">娛樂空間</a></div>' +
      "</div>" +
      '<div class="reel">' + (first ? '<a id="reelLink" href="' + link(first) + '">' + esc(first.title) + "　" + esc(first.year) + "</a>" : "") +
        '<div class="bars" aria-hidden="true">' + slides.map(function (_, i) { return '<span class="' + (i === 0 ? "on" : "") + '"><i></i></span>'; }).join("") + "</div>" +
      "</div></div></section>";
  }

  var SECTORS = SITE.sectors || {};
  function sectorKeys() { return CAT_KEYS.filter(function (k) { return SECTORS[k]; }); }
  function inCat(k) { return ALL.filter(function (p) { return p.category === k; }); }

  // home: three large tiles, one per sector
  function sectorsStripHTML() {
    var keys = sectorKeys();
    if (!keys.length) return "";
    return '<section class="sec sectors-home" id="sectors"><div class="wrap"><div class="tiles">' + keys.map(function (k) {
      var s = SECTORS[k];
      return '<a class="tile" href="#/' + k + '"><div class="ph">' + img(ref(s.hero), CATS[k]) + "</div>" +
        '<div class="tile-cap"><h2>' + esc(CATS[k]) + '</h2><span class="en">' + esc(s.name_en || "") + "</span>" +
        "</div></a>";
    }).join("") + "</div></div></section>";
  }

  // sector page: full-bleed image, intro, (points / projects / founder), then the works
  function renderSector(k) {
    clearTimeout(heroTimer);
    var c = SECTORS[k], list = inCat(k);
    var pic = ref(c.image);
    main.innerHTML =
      '<section class="p-hero s-hero">' + img(ref(c.hero), CATS[k], true) +
        '<div class="p-title"><h1>' + esc(CATS[k]) + "</h1>" + (c.name_en ? '<p class="en">' + esc(c.name_en) + "</p>" : "") + "</div></section>" +
      '<section class="sec' + (k === "entertainment" ? " cinema" : "") + '"><div class="wrap">' +
        '<div class="cine-top"><div><h2>' + lines(c.title) + '</h2><p class="lede">' + esc(c.text) + "</p></div>" +
          (reelHTML(k, c, list) || (pic ? '<figure class="cine-pic" style="margin:0">' + img(pic, c.caption || CATS[k]) + (c.caption ? "<figcaption>" + esc(c.caption) + "</figcaption>" : "") + "</figure>" : "")) +
        "</div>" +
        ((c.points || []).length ? '<div class="points">' + c.points.map(function (pt) {
          return "<div><h3>" + esc(pt.title) + "</h3><p>" + esc(pt.text) + "</p></div>";
        }).join("") + "</div>" : "") +
        founderHTML(c.founder) +
      "</div></section>" +
      '<section class="sec"><div class="wrap"><div class="head"><h2>' + esc(CATS[k]) + '作品</h2></div>' +
        '<div class="grid">' + list.map(card).join("") + "</div></div></section>" +
      '<section class="sec others"><div class="wrap"><div class="head"><h2>其他領域</h2></div><div class="tiles two">' +
        sectorKeys().filter(function (x) { return x !== k; }).map(function (x) {
          var s = SECTORS[x];
          return '<a class="tile" href="#/' + x + '"><div class="ph">' + img(ref(s.hero), CATS[x]) + '</div><div class="tile-cap"><h2>' + esc(CATS[x]) + '</h2><span class="en">' + esc(s.name_en || "") + '</span></div></a>';
        }).join("") + "</div></div></section>" +
      wayOut([["#/", "回到首頁"]]);
    startReel();
    document.title = CATS[k] + "｜" + (SITE.name_zh || "") + " NOWxNOW";
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    onScroll();
  }

  // sector page: continuous horizontal film strip with a faint double-exposure layer (montage)
  var reelTimer = null;
  function reelHTML(k, c, list) {
    var frames = [], per = Math.max(2, Math.ceil(16 / Math.max(1, list.length)));
    list.forEach(function (p) {
      gallery(p).slice(0, per).forEach(function (u) { frames.push({ u: u, p: p }); });
    });
    if (c.image) frames.unshift({ u: ref(c.image), p: null, cap: c.caption });
    frames = frames.filter(function (f) { return f.u; }).slice(0, 16);
    if (frames.length < 2) return "";
    function strip(cls, list2, links) {
      var one = list2.map(function (f) {
        var cap = f.p ? f.p.title + (f.p.year ? "　" + f.p.year : "") : (f.cap || "");
        var inner = '<img src="' + esc(f.u) + '" alt="' + (links ? esc(cap) : "") + '" decoding="async">' + (links ? "<span>" + esc(cap) + "</span>" : "");
        return links ? '<a class="film-f" href="' + (f.p ? link(f.p) : "#/works") + '">' + inner + "</a>" : '<i class="film-f">' + inner + "</i>";
      }).join("");
      return '<div class="' + cls + '"' + (links ? "" : ' aria-hidden="true"') + '><div class="film-track" style="--dur:' + (list2.length * 5) + 's">' + one + one + "</div></div>";
    }
    var ghost = frames.slice(Math.floor(frames.length / 2)).concat(frames.slice(0, Math.floor(frames.length / 2))).reverse();
    return '<figure class="cine-pic film" style="margin:0" aria-label="' + esc(CATS[k]) + '作品片段">' +
      strip("film-strip", frames, true) + strip("film-strip film-ghost", ghost, false) +
      '<span class="film-grain" aria-hidden="true"></span></figure>';
  }
  function startReel() {}

  function wayOut(links) {
    return '<nav class="wayout" aria-label="返回"><div class="wrap">' + links.map(function (l, i) {
      return '<a class="btn' + (i === 0 ? " fill" : "") + '" href="' + l[0] + '">' + esc(l[1]) + "</a>";
    }).join("") + "</div></nav>";
  }

  function linksHTML(p, cls) {
    return (p.links || []).map(function (l) {
      return '<a class="' + (cls || "btn") + '" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + " ↗</a>";
    }).join("");
  }
  function textCard(p) {
    return '<div class="tcard"><a class="tcard-main" href="' + link(p) + '">' +
      '<span class="tcard-cat">' + esc(CATS[p.category] || "") + (p.recent ? "　近期完成" : "") + "</span>" +
      "<h3>" + esc(p.title) + "</h3>" + (p.title_en ? '<span class="en">' + esc(p.title_en) + "</span>" : "") +
      '<span class="tcard-meta">' + esc([p.location, p.year].filter(Boolean).join("　")) + (p.scope ? "<br>" + esc(p.scope) : "") + "</span></a>" +
      ((p.links || []).length ? '<div class="tcard-links">' + linksHTML(p, "tlink") + "</div>" : "") + "</div>";
  }
  // home: recently completed projects (text only until photos are ready)
  function recentHTML() {
    var list = ALL.filter(function (p) { return p.recent; });
    if (!list.length) return "";
    var yrs = list.map(function (p) { return p.year; }).filter(Boolean).sort();
    return '<section class="sec recent" id="recent"><div class="wrap">' +
      '<div class="head"><h2>近期完成 <span class="en">Recent ' + esc(yrs[yrs.length - 1] || "") + '</span></h2><p>最新完成的案子，完整的作品介紹整理中。</p></div>' +
      '<div class="tcards">' + list.map(textCard).join("") + "</div></div></section>";
  }

  function founderHTML(f) {
    if (!f) return "";
    if (typeof f === "string") return '<p class="founder">' + esc(f) + "</p>";
    return '<div class="legacy"><div class="legacy-head">' +
      (f.label ? '<span class="legacy-label">' + esc(f.label) + "</span>" : "") +
      "<h3>" + esc(f.name) + "</h3>" +
      (f.role ? '<span class="legacy-role">' + esc(f.role) + "</span>" : "") +
      "</div><p>" + esc(f.text) + "</p></div>";
  }

  function card(p) {
    if (!cover(p)) return textCard(p);
    return '<a href="' + link(p) + '"><div class="ph">' + img(cover(p), p.title) + "</div>" +
      '<div class="cap"><h3>' + esc(p.title) + '</h3><span class="yr">' + esc(p.year) + "</span>" +
      (p.title_en ? '<span class="en">' + esc(p.title_en) + "</span>" : "") + "</div></a>";
  }

  function selectedHTML() {
    var sel = ALL.filter(function (p) { return p.featured && cover(p) && p.category !== "entertainment"; }).slice(0, 4);
    if (!sel.length) return "";
    return '<section class="sec" id="selected"><div class="wrap">' +
      '<div class="head"><h2>精選作品 <span class="en">Selected Works</span></h2><p>住宅、飯店、辦公與廠房：從建築外殼到室內細節，由同一個團隊整合完成。</p></div>' +
      '<div class="sel">' + sel.map(card).join("") + "</div></div></section>";
  }

  function worksInner() {
    var list = ALL.filter(function (p) { return filter === "all" || p.category === filter; });
    if (view === "grid") return '<div class="grid">' + list.map(card).join("") + "</div>";
    return '<ul class="list">' + list.map(function (p) {
      return '<li><a href="' + link(p) + '" data-peek="' + esc(cover(p)) + '">' +
        '<span class="y">' + esc(p.year) + "</span>" +
        '<span class="t">' + esc(p.title) + (p.title_en ? "<small>" + esc(p.title_en) + "</small>" : "") + "</span>" +
        '<span class="c">' + esc(CATS[p.category] || "") + "</span>" +
        '<span class="l">' + esc(p.location || "") + "</span></a></li>";
    }).join("") + "</ul>";
  }

  function worksHTML() {
    var btns = '<li><button type="button" data-f="all" aria-pressed="' + (filter === "all") + '">全部<span class="n">' + ALL.length + "</span></button></li>" +
      CAT_KEYS.map(function (k) {
        var n = ALL.filter(function (p) { return p.category === k; }).length;
        return n ? '<li><button type="button" data-f="' + k + '" aria-pressed="' + (filter === k) + '">' + esc(CATS[k]) + "</button></li>" : "";
      }).join("");
    return '<section class="sec" id="works" style="padding-top:0"><div class="wrap">' +
      '<div class="head"><h2>全部作品 <span class="en">Works ' + (SITE.since || "") + "–" + new Date().getFullYear() + "</span></h2>" +
      '<div class="tools"><ul class="filters" aria-label="作品分類">' + btns + "</ul>" +
      '<div class="view" aria-label="顯示方式"><button type="button" data-v="list" aria-pressed="' + (view === "list") + '">列表</button><button type="button" data-v="grid" aria-pressed="' + (view === "grid") + '">圖片</button></div></div></div>' +
      '<div id="worksInner">' + worksInner() + "</div></div></section>";
  }

  function studioHTML() {
    var yrs = SITE.since ? (new Date().getFullYear() - (+SITE.since)) : 0;
    var facts = [[SITE.since, "年起投入設計實務"], [yrs ? yrs + "+" : "", "年設計與施工經驗"],
      [String(ALL.length), "件代表作品"], [String((SITE.services || []).length), "項專業服務"]].filter(function (f) { return f[0]; });
    return '<section class="sec" id="about"><div class="wrap">' +
      '<div class="head"><h2>關於現現 <span class="en">Studio</span></h2></div>' +
      '<div class="studio-top"><p class="big">' + esc(SITE.intro) + '</p><div class="body">' +
        (SITE.about || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div></div>" +
      '<div class="facts">' + facts.map(function (f) { return "<div><strong>" + esc(f[0]) + "</strong><span>" + esc(f[1]) + "</span></div>"; }).join("") + "</div>" +
      founderBioHTML() + teamHTML() +
      '<div class="services">' + (SITE.services || []).map(function (s) { return "<div><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></div>"; }).join("") + "</div>" +
      ((SITE.clients || []).length ? '<div class="credits"><h3>合作業主</h3><ul>' + SITE.clients.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul></div>" : "") +
      "</div></section>";
  }

  function founderBioHTML() {
    var f = SITE.founder;
    if (!f) return "";
    return '<div class="bio"><div class="bio-id">' +
        '<span class="bio-label">' + esc(f.label || "") + "</span>" +
        "<h3>" + esc(f.name) + (f.name_en ? ' <span class="en">' + esc(f.name_en) + "</span>" : "") + "</h3>" +
        (f.title ? '<p class="bio-title">' + esc(f.title) + "</p>" : "") +
        '<ul class="bio-lines">' + (f.lines || []).map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" +
      "</div>" +
      '<div class="bio-cols">' +
        ((f.career || []).length ? '<div><h4>經歷</h4><ul class="bio-career">' + f.career.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></div>" : "") +
        ((f.highlights || []).length ? '<div><h4>代表經歷</h4><table class="bio-table"><tbody>' + f.highlights.map(function (h) {
          return "<tr><th>" + esc(h[0]) + "</th><td>" + esc(h[1]) + "</td><td>" + esc(h[2] || "") + "</td></tr>";
        }).join("") + "</tbody></table>" + (f.note ? '<p class="bio-note">' + esc(f.note) + "</p>" : "") + "</div>" : "") +
      "</div></div>";
  }

  function teamHTML() {
    var t = SITE.team;
    if (!t) return "";
    return '<div class="team"><div><h3>' + esc(t.title || "團隊") + '</h3><p>' + esc(t.text) + "</p></div>" +
      '<ul class="team-skills">' + (t.skills || []).map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") + "</ul></div>";
  }

  function contactHTML() {
    var c = SITE.contact || {};
    var rows = [];
    function tel(n) { return '<a href="tel:' + esc(n.replace(/[^\d+]/g, "")) + '">' + esc(n) + "</a>"; }
    if (c.phone) rows.push(["電話", tel(c.phone)]);
    if (c.mobile) rows.push(["手機", tel(c.mobile)]);
    if (c.fax) rows.push(["傳真", esc(c.fax)]);
    if (c.line) rows.push(["LINE", esc(c.line)]);
    if (c.address) rows.push(["地址", esc(c.address) + (c.address_en ? '<br><span class="addr-en">' + esc(c.address_en) + "</span>" : "")]);
    rows.push(["公司", esc(SITE.company) + (c.taxid ? '<br><span class="addr-en">統一編號 ' + esc(c.taxid) + "</span>" : "")]);
    return '<section class="sec contact" id="contact"><div class="wrap">' +
      '<div class="head"><h2>提案聯繫 <span class="en">Contact</span></h2></div>' +
      '<div class="contact-grid"><div>' + (c.email ? '<a class="mail" href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>" : "") +
      '<p class="note">影城改裝評估、新案洽詢或作品集索取，歡迎來信或來電。</p></div>' +
      "<dl>" + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; }).join("") + "</dl></div></div></section>";
  }

  function renderHome(scrollTo) {
    main.innerHTML = heroHTML() + sectorsStripHTML() + recentHTML() + selectedHTML() + worksHTML() + studioHTML() + contactHTML();
    bindWorks();
    startHero();
    document.title = (SITE.name_zh || "") + " NOWxNOW｜" + (SITE.seo_title || SITE.tagline || "");
    if (scrollTo) {
      var el = document.getElementById(scrollTo);
      if (el) requestAnimationFrame(function () { el.scrollIntoView(); });
    } else window.scrollTo(0, 0);
    onScroll();
  }

  function bindWorks() {
    var sec = document.getElementById("works");
    if (!sec) return;
    sec.querySelectorAll(".filters button").forEach(function (b) {
      b.addEventListener("click", function () {
        filter = b.getAttribute("data-f");
        sec.querySelectorAll(".filters button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        document.getElementById("worksInner").innerHTML = worksInner();
        bindPeek();
      });
    });
    sec.querySelectorAll(".view button").forEach(function (b) {
      b.addEventListener("click", function () {
        view = b.getAttribute("data-v");
        sec.querySelectorAll(".view button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        document.getElementById("worksInner").innerHTML = worksInner();
        bindPeek();
      });
    });
    bindPeek();
  }

  // hover preview that follows the cursor in the works list
  var peek = document.getElementById("peek"), peekImg = peek.querySelector("img");
  var px = 0, py = 0, tx = 0, ty = 0, raf = null;
  function loop() {
    px += (tx - px) * 0.18; py += (ty - py) * 0.18;
    peek.style.left = px + "px"; peek.style.top = py + "px";
    raf = peek.classList.contains("on") ? requestAnimationFrame(loop) : null;
  }
  function hidePeek() { peek.classList.remove("on"); }
  function bindPeek() {
    if (!finePointer) return;
    document.querySelectorAll(".list a[data-peek]").forEach(function (a) {
      a.addEventListener("mouseenter", function (e) {
        var u = a.getAttribute("data-peek");
        if (!u) return;
        peekImg.src = u;
        if (!peek.classList.contains("on")) { px = tx = e.clientX + Math.min(380, window.innerWidth * 0.26); py = ty = e.clientY; }
        peek.classList.add("on");
        if (!raf) raf = requestAnimationFrame(loop);
      });
      a.addEventListener("mousemove", function (e) { tx = e.clientX + Math.min(380, window.innerWidth * 0.26); ty = e.clientY; });
      a.addEventListener("mouseleave", hidePeek);
      a.addEventListener("click", hidePeek);
    });
  }

  function startHero() {
    clearTimeout(heroTimer);
    var hero = main.querySelector(".hero");
    if (!hero) return;
    var slides = hero.querySelectorAll(".slide"), bars = hero.querySelectorAll(".bars span"), i = 0, dur = 7000;
    if (slides.length < 2 || reduced) return;
    hero.style.setProperty("--dur", dur / 1000 + "s");
    function next() {
      if (!document.body.contains(hero)) return;
      slides[i].classList.remove("on");
      bars[i].classList.remove("on"); bars[i].classList.add("done");
      i = (i + 1) % slides.length;
      if (i === 0) bars.forEach(function (b) { b.classList.remove("done"); });
      slides[i].classList.add("on");
      void bars[i].offsetWidth; bars[i].classList.add("on");
      var rl = document.getElementById("reelLink");
      if (rl && slides[i].getAttribute("data-href")) { rl.textContent = slides[i].getAttribute("data-cap"); rl.href = slides[i].getAttribute("data-href"); }
      heroTimer = setTimeout(next, dur);
    }
    heroTimer = setTimeout(next, dur);
  }

  // ---------- project page ----------
  function renderProject(id) {
    clearTimeout(heroTimer);
    var idx = ALL.findIndex(function (p) { return p.id === id; });
    if (idx < 0) { location.hash = "#/works"; return; }
    var p = ALL[idx], g = gallery(p), cv = cover(p), next = ALL[(idx + 1) % ALL.length];
    for (var k = 1; k < ALL.length && !cover(next); k++) next = ALL[(idx + 1 + k) % ALL.length];
    var heroImg = g[0] || cv;
    var metaRows = [["年份", p.year], ["類別", CATS[p.category] || p.category], ["地點", p.location], ["範圍", p.scope], ["圖片", g.length ? g.length + " 張" : ""]]
      .filter(function (r) { return r[1]; });
    var rest = g.slice(heroImg === g[0] ? 1 : 0);
    main.innerHTML =
      (heroImg ? '<section class="p-hero">' + img(heroImg, p.title, true) : '<section class="p-hero p-plain">') +
        '<div class="p-title"><a class="back" href="' + (SECTORS[p.category] ? "#/" + p.category : "#/works") + '">← ' + esc(SECTORS[p.category] ? CATS[p.category] : "全部作品") + "</a><h1>" + esc(p.title) + "</h1>" +
        (p.title_en ? '<p class="en">' + esc(p.title_en) + "</p>" : "") + "</div></section>" +
      '<section class="p-body"><dl class="meta">' + metaRows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>" +
        '<div class="p-text">' + (p.summary ? paras(p.summary) : "") +
        ((p.links || []).length ? '<div class="p-links">' + linksHTML(p, "btn") + "</div>" : "") +
        (!g.length ? '<p class="p-note">照片整理中，歡迎先到業主的' + ((p.links || [])[0] && /instagram/.test(p.links[0].url) ? " Instagram " : "官網") + "看看實際的空間。</p>" : "") +
        "</div></section>" +
      (rest.length ? '<div class="gallery">' + rest.map(function (u, i) {
        return '<button type="button" class="' + (i % 3 === 0 ? "full" : "half") + '" data-i="' + i + '" aria-label="放大第 ' + (i + 1) + ' 張">' + img(u, p.title + " " + (i + 1)) + "</button>";
      }).join("") + "</div>" : "") +
      '<a class="next" href="' + link(next) + '">' + img(cover(next), next.title) + "<div><small>下一個作品</small><b>" + esc(next.title) + "</b></div></a>" +
      wayOut(SECTORS[p.category] ? [["#/" + p.category, "← 回到" + CATS[p.category]], ["#/", "回到首頁"]] : [["#/works", "← 回到全部作品"], ["#/", "回到首頁"]]);
    main.querySelectorAll(".gallery button").forEach(function (b) {
      b.addEventListener("click", function () { openLB(rest, +b.getAttribute("data-i"), b); });
    });
    document.title = p.title + "｜" + (SITE.name_zh || "") + " NOWxNOW";
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    onScroll();
  }

  // ---------- lightbox ----------
  var lb = document.getElementById("lightbox"), lbImg = lb.querySelector("img"), lbCount = lb.querySelector(".lb-count");
  var lbList = [], lbI = 0, lbReturn = null;
  function showLB() { lbImg.src = lbList[lbI]; lbCount.textContent = (lbI + 1) + " / " + lbList.length; }
  function openLB(list, i, from) { lbList = list; lbI = i; lbReturn = from; showLB(); lb.hidden = false; lb.querySelector(".lb-close").focus(); document.body.style.overflow = "hidden"; }
  function closeLB() { lb.hidden = true; document.body.style.overflow = ""; if (lbReturn) lbReturn.focus(); }
  function step(d) { lbI = (lbI + d + lbList.length) % lbList.length; showLB(); }
  lb.querySelector(".lb-close").addEventListener("click", closeLB);
  lb.querySelector(".lb-prev").addEventListener("click", function () { step(-1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { step(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLB(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLB();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  // ---------- chrome: logo, footer, scroll ----------
  (function () {
    if (SITE.logo) {
      document.querySelector("#brand .mark").outerHTML = '<img class="logo-img" src="' + esc(SITE.logo) + '" alt="NOWxNOW Interiors">';
    }
    if (SITE.logoOnLight) {
      document.getElementById("footMark").outerHTML = '<img class="logo-foot" src="' + esc(SITE.logoOnLight) + '" alt="NOWxNOW Interiors">';
    }
    var c = SITE.contact || {};
    document.getElementById("footInfo").innerHTML = "<strong>" + esc(SITE.company) + "</strong>" + (typeof SITE.team === "string" ? "　" + esc(SITE.team) : "") + "<br>" +
      esc(c.address || "") + "<br>" +
      [c.phone ? "電話 " + c.phone : "", c.fax ? "傳真 " + c.fax : "", c.email].filter(Boolean).map(esc).join("　") + "<br>" +
      (c.taxid ? "統一編號 " + esc(c.taxid) + "　" : "") + "© " + (SITE.since ? SITE.since + "–" : "") + new Date().getFullYear() + " " + esc(SITE.name_en);
    if (SITE.imageStyle === "mono") document.body.classList.add("mono");
  })();
  function onScroll() {
    var hero = main.querySelector(".hero, .p-hero");
    var limit = hero ? hero.offsetHeight - 80 : 0;
    topbar.classList.toggle("solid", document.body.classList.contains("inner") || window.scrollY > Math.max(limit, 10));
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  // ---------- router ----------
  function route() {
    hidePeek();
    clearTimeout(reelTimer);
    var parts = location.hash.replace(/^#\/?/, "").split("/");
    var section = parts[0] === "cinema" ? "entertainment" : parts[0];
    var current = section;
    if (section === "work" && parts[1] && BY_ID[decodeURIComponent(parts[1])]) current = BY_ID[decodeURIComponent(parts[1])].category;
    document.querySelectorAll(".nav a").forEach(function (a) {
      a.setAttribute("aria-current", String(a.getAttribute("data-nav") === current));
    });
    setChrome(section, parts);
    if (section === "work" && parts[1]) return renderProject(decodeURIComponent(parts[1]));
    if (SECTORS[section]) return renderSector(section);
    if (["works", "about", "contact"].indexOf(section) >= 0) {
      if (main.querySelector("#" + section)) { document.getElementById(section).scrollIntoView(); return; }
      return renderHome(section);
    }
    renderHome(null);
  }
  // top bar: solid on inner pages, with a breadcrumb trail and an "up" button
  function setChrome(section, parts) {
    var crumbs = [], up = null;
    if (section === "work" && parts[1]) {
      var p = BY_ID[decodeURIComponent(parts[1])];
      if (p) {
        if (SECTORS[p.category]) { crumbs.push(["#/" + p.category, CATS[p.category]]); up = "#/" + p.category; }
        else { crumbs.push(["#/works", "全部作品"]); up = "#/works"; }
        crumbs.push([null, p.title]);
      }
    } else if (SECTORS[section]) { crumbs.push([null, CATS[section]]); up = "#/"; }
    var inner = crumbs.length > 0;
    document.body.classList.toggle("inner", inner);
    var el = document.getElementById("crumbs");
    el.innerHTML = inner ? '<a href="#/">首頁</a>' + crumbs.map(function (c) {
      return '<span aria-hidden="true">›</span>' + (c[0] ? '<a href="' + c[0] + '">' + esc(c[1]) + "</a>" : '<b aria-current="page">' + esc(c[1]) + "</b>");
    }).join("") : "";
    var ub = document.getElementById("upBtn");
    ub.hidden = !inner; if (up) ub.href = up;
  }

  // opening: logo on black, then the curtain lifts (first visit per session only)
  (function () {
    var el = document.getElementById("intro");
    if (!el || !SITE.intro || reduced) return;
    var seen = false;
    try { seen = sessionStorage.getItem("nxIntro") === "1"; sessionStorage.setItem("nxIntro", "1"); } catch (e) {}
    var h = location.hash.replace(/^#\/?/, "");
    if (seen || (h && h !== "works" && h !== "about" && h !== "contact")) return;
    el.hidden = false;
    document.documentElement.classList.add("intro-on");
    var done = false;
    function end() {
      if (done) return; done = true;
      el.classList.add("out");
      document.documentElement.classList.remove("intro-on");
      setTimeout(function () { el.hidden = true; }, 900);
    }
    el.addEventListener("click", end);
    document.addEventListener("keydown", end, { once: true });
    setTimeout(end, 2700);
  })();

  window.addEventListener("hashchange", route);
  route();

  // pull-to-refresh for the home-screen app (standalone mode has no browser reload gesture)
  (function () {
    var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
    if (!standalone || !("ontouchstart" in window)) return;
    var ind = document.createElement("div");
    ind.className = "ptr"; ind.innerHTML = '<span class="ptr-ic">↓</span><span class="ptr-tx">下拉重新整理</span>';
    document.body.appendChild(ind);
    var y0 = null, dy = 0, TH = 80;
    function blocked() { return document.documentElement.classList.contains("intro-on") || document.body.classList.contains("lb-open"); }
    window.addEventListener("touchstart", function (e) {
      y0 = (window.scrollY <= 0 && !blocked() && e.touches.length === 1) ? e.touches[0].clientY : null; dy = 0;
    }, { passive: true });
    window.addEventListener("touchmove", function (e) {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy <= 0 || window.scrollY > 0) { ind.style.transform = ""; ind.classList.remove("ready"); return; }
      var d = Math.min(dy * 0.5, 110);
      ind.style.transform = "translate(-50%," + d + "px)";
      ind.style.opacity = Math.min(1, d / 50);
      var ready = d >= TH * 0.75;
      ind.classList.toggle("ready", ready);
      ind.querySelector(".ptr-tx").textContent = ready ? "放開重新整理" : "下拉重新整理";
    }, { passive: true });
    window.addEventListener("touchend", function () {
      if (y0 === null) return;
      if (ind.classList.contains("ready")) {
        ind.classList.add("loading"); ind.querySelector(".ptr-tx").textContent = "重新整理中…";
        ind.style.transform = "translate(-50%,60px)";
        setTimeout(function () { location.reload(); }, 150);
      } else { ind.style.transform = ""; ind.style.opacity = 0; }
      y0 = null;
    }, { passive: true });
  })();
})();
