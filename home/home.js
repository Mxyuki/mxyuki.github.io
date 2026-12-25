/* Fabrique les pages a partir de config.js et gere le defilement page par page. */
(function () {
  "use strict";

  var S = window.SITE, root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var portrait = matchMedia("(max-aspect-ratio: 21/20)");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- langue ---------- */
  var T = {
    pseudo: { fr: "Pseudo", en: "Name" },
    uid: { fr: "UID", en: "UID" },
    server: { fr: "Serveur", en: "Server" },
    soon: { fr: "bientôt", en: "soon" },
    more: { fr: "Plus d'infos", en: "More info" },
    close: { fr: "Fermer", en: "Close" },
    copied: { fr: "copié", en: "copied" },
    copy: { fr: "Copier", en: "Copy" },
    link: { fr: "Lien copié", en: "Link copied" },
    gone: { fr: "Ce perso n'est plus dans la liste.", en: "This character is no longer in the list." },
    cover: { fr: "Accueil", en: "Home" },
    updated: { fr: "Mis à jour", en: "Updated" },
    pages: { fr: "Mes pages sur ce jeu", en: "My pages about this game" },
    art: { fr: "Illustrations", en: "Artwork" },
    empty: { fr: "Je remplis ce panneau bientôt.", en: "I'll fill this in soon." },
    nav: { fr: "Pages", en: "Pages" },
    character: { fr: "Personnage", en: "Character" },
    lang: { fr: "Changer de langue", en: "Change language" }
  };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var lang = store.get("lang") || ((navigator.language || "fr").toLowerCase().indexOf("fr") === 0 ? "fr" : "en");
  function t(v) { return v == null ? "" : typeof v === "string" ? v : (v[lang] || v.fr || v.en || ""); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function L(v) {   // un texte qui suit la langue
    if (typeof v === "string") return esc(v);
    return '<span data-fr="' + esc(v.fr || v.en) + '" data-en="' + esc(v.en || v.fr) + '">' + esc(t(v)) + "</span>";
  }
  function ext(url) { return ' href="' + esc(url) + '" target="_blank" rel="noopener"'; }

  /* ---------- fabrication des pages ---------- */
  var deck = $("#deck"), pager = $("#pager"), sheet = $("#sheet");
  var ready = S.games.filter(function (g) { return g.characters.length; });
  var pages = [];
  var COPY = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 7h10v10H7z"/><path d="M13 7V3H3v10h4"/></svg>';

  function mast(lines, tag, label) {
    var i = 0;
    return "<" + tag + ' class="mast" aria-label="' + esc(label) + '">' + lines.map(function (l) {
      return '<span class="mast-line" aria-hidden="true"><span class="mast-in">' + l.split("").map(function (c) {
        return '<i style="--i:' + (i++) + '">' + (c === " " ? "&nbsp;" : esc(c)) + "</i>";
      }).join("") + "</span></span>";
    }).join("") + "</" + tag + ">";
  }
  function figure(c, show) {
    return '<div class="figure' + (show ? " show" : "") + (c.soft ? " soft" : "") + '"><div><img alt="" draggable="false" data-src="' + esc(c.img) + '"></div></div>';
  }
  function field(k, v, copy) {
    var val = v ? (copy ? '<button class="copy" type="button" data-copy="' + esc(v) + '">' + esc(v) + COPY + "</button>" : esc(v)) : '<span class="soon">' + L(T.soon) + "</span>";
    return "<div><dt>" + L(typeof k === "string" ? T[k] : k) + "</dt><dd>" + val + "</dd></div>";
  }
  function player(g) { var p = window.Album.donnees(g.id).profil || {}; return field("pseudo", p.pseudo) + field((window.Album.jeux[g.id] || {}).code || "uid", p.uid, true) + field("server", p.serveur); }
  function add(id, cls, name, html, data) {
    var el = document.createElement("section");
    el.className = "spread " + cls; el.id = "p-" + id; el.tabIndex = -1; el.inert = true; el.innerHTML = html;
    deck.appendChild(el);
    pages.push(Object.assign({ id: id, el: el, name: name }, data));
  }

  // accueil
  add("top", "cover", T.cover,
    mast(["MYUKI"], "h1", "Myuki") + figure(S.cover, true) +
    '<div class="cover-left"><p class="tagline rise" style="--w:0">' + L(S.about.text) + '</p><ul class="facts rise" style="--w:1">' +
    S.about.facts.map(function (f) { return "<li>" + L(f) + "</li>"; }).join("") + '</ul><ul class="links rise" style="--w:2">' +
    S.links.map(function (l) {
      var inner = "<span>" + esc(l.label) + "</span><span>" + esc(l.handle) + "</span>";
      return "<li>" + (l.copy ? '<button type="button" data-copy="' + esc(l.copy) + '" data-copy-name="' + esc(l.label) + '">' + inner + "</button>" : "<a" + ext(l.url) + ">" + inner + "</a>") + "</li>";
    }).join("") + "</ul></div>" +
    '<ul class="index cover-right">' + S.games.map(function (g, i) {
      var c = g.characters[0], pal = S.palettes[c ? c.palette : g.palette];
      var gem = '<span class="gem" style="--g:' + pal.ramp[2] + '">' + (c ? '<img alt="" src="' + esc(c.thumb || c.img) + '">' : "<u></u>") + "</span>";
      return '<li class="rise" style="--w:' + (i + 1) + '">' + (c
        ? '<button type="button" data-go="' + g.id + '">' + gem + '<span class="txt">' + esc(g.short || g.name) + "</span></button>"
        : "<div>" + gem + '<span class="txt">' + esc(g.short || g.name) + "<small>" + L(T.soon) + "</small></span></div>") + "</li>";
    }).join("") + "</ul>",
    { chars: [S.cover], cap: { wide: 41, tall: 19 }, side: 0 });

  // jeux
  ready.forEach(function (g) {
    var many = g.characters.length > 1;
    add(g.id, "game " + g.side, g.name,
      mast(g.title, "h2", g.name) + g.characters.map(function (c, i) { return figure(c, !i); }).join("") +
      '<div class="checker" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="desk"><div class="who rise" style="--w:0"><p class="tag"><b></b><small></small></p>' +
      (many ? '<div class="swap-row">' + g.characters.map(function (c, i) {
        return '<button class="pick" type="button" data-pick="' + i + '" aria-pressed="' + (!i) + '" aria-label="' + esc(c.name) + '"><img alt="" src="' + esc(c.thumb || c.img) + '"></button>';
      }).join("") + "</div>" : "") +
      '</div><div class="card rise" style="--w:2"><dl>' + player(g) + '</dl></div>' +
      '<div class="acts rise" style="--w:3"><button class="btn" type="button" data-more="' + g.id + '">' + L(T.more) + "</button></div></div>",
      { game: g, chars: g.characters, cap: g.title.length > 1 ? { wide: 40, tall: 17 } : { wide: 34, tall: 13 }, side: g.side === "right" ? 1 : -1 });
  });

  pager.innerHTML = pages.map(function (p) {
    return '<button type="button" data-go="' + p.id + '"><i></i><span>' + L(p.name) + "</span></button>";
  }).join("");

  /* ---------- couleurs ---------- */
  function palOf(p) { return S.palettes[p.chars.length ? p.chars[p.cur || 0].palette : p.palette]; }
  function dress(p) {
    var pal = palOf(p);
    p.el.style.setProperty("--accent", pal.accent); p.el.style.setProperty("--echo", pal.echo); p.el.style.setProperty("--deep", pal.ramp[0]);
  }

  /* ---------- placement des personnages ---------- */
  function place(p) {
    var W = innerWidth, H = deck.clientHeight, tall = portrait.matches, cover = 0;
    // en portrait, la trame de losanges s'arrete vers le haut du texte
    var end = p.id === "top" ? $(".cover-left", p.el).offsetTop + 6 : H * (.94 - p.cap.tall / 100 * .62) - 270;
    $$(".figure", p.el).forEach(function (f, i) {
      var c = p.chars[i], s = f.style; s.cssText = ""; f.firstChild.style.height = "";
      s.setProperty("--from", p.side || 1);
      if (tall) {
        if (p.id === "top") {
          var t0 = 58 + H * .12, w0 = Math.min(W * 1.04, H * .62, Math.max(170, end - t0));
          s.width = w0 + "px"; s.left = "50%"; s.top = t0 + "px"; s.translate = "-50% 0"; cut(f, w0 / c.ratio, end - t0); return;
        }
        var m = c.mobile || { w: 104, x: -2, y: 4 }, k = Math.min(1, H * .74 / (W * m.w / 100 / c.ratio));
        s.width = m.w * k + "vw"; s.top = "calc(var(--u) * " + m.y + ")";
        s.left = (k < 1 ? 50 - m.w * k / 2 : m.x) + "vw";
        cut(f, W * m.w * k / 100 / c.ratio, end - H * m.y / 100); return;
      }
      if (p.id === "top") {
        s.height = "calc(var(--u) * 108)"; s.width = "calc(var(--u) * " + 108 * c.ratio + ")"; s.left = "50%"; s.top = "calc(var(--u) * 19)"; s.translate = "-50% 0"; return;
      }
      var vw = Math.min(H * c.h * c.ratio / W, c.ratio > 1.2 ? 66 : 62);
      if (c.anchor === "top") vw = Math.max(vw, H * 105 * c.ratio / W);      // le bas de l'image reste hors de l'ecran
      s.width = vw + "vw"; if (c.ratio <= 1.2) cover = Math.max(cover, vw + (c.x || 0));
      s[p.side > 0 ? "right" : "left"] = (c.x || 0) + "vw";
      if (c.anchor === "top") s.top = "calc(var(--u) * -2)"; else s.bottom = "calc(var(--u) * " + -(c.drop || 1.5) + ")";
    });
    // le titre prend la place que le personnage lui laisse
    if (p.game) p.el.style.setProperty("--mast", tall ? "" : Math.max(34, Math.min(49, 100 - cover - (p.side > 0 ? 1 : 3.5))) + "vw");
  }
  function cut(f, full, h) {
    h = Math.min(full, h); f.firstChild.style.height = h + "px";
    f.firstChild.style.setProperty("--th", Math.round(Math.min(deck.clientHeight * .19, h * .32)) + "px");
  }

  /* ---------- le titre : chaque ligne est condensee pour remplir sa largeur ---------- */
  var meter = document.createElement("canvas").getContext("2d");
  function fit(p) {
    var box = $(".mast", p.el), lines = $$(".mast-line", box), W = box.clientWidth, vh = deck.clientHeight / 100;
    var total = (portrait.matches ? p.cap.tall : p.cap.wide * (vh < 4.6 && p.game ? .72 : 1)) * vh, cap = (total - (lines.length - 1) * 2 * vh) / lines.length;
    var fam = getComputedStyle(box).fontFamily;
    meter.font = "700 200px " + fam;
    var m = meter.measureText("H"), ratio = m.actualBoundingBoxAscent / 200, up = m.fontBoundingBoxAscent / 200, down = m.fontBoundingBoxDescent / 200;
    var fs = cap / ratio;
    lines.forEach(function (line) {
      var el = $(".mast-in", line), s = el.style;
      line.style.height = cap + "px"; s.transform = "none"; s.fontSize = fs + "px"; s.lineHeight = cap + "px"; s.fontWeight = 600;
      var k = W / el.offsetWidth;
      s.fontWeight = Math.round(Math.max(420, Math.min(860, 1130 - 680 * k)));
      k = W / el.offsetWidth;
      s.transform = "translateY(" + (cap - (cap / 2 + (up - down) / 2 * fs)) + "px) scaleX(" + k + ")";
    });
  }
  function layout() { pages.forEach(function (p) { place(p); fit(p); }); }

  /* ---------- images ---------- */
  function load(p) { if (p) $$("img[data-src]", p.el).forEach(function (i) { i.src = i.dataset.src; i.removeAttribute("data-src"); }); }

  /* ---------- changer de personnage ---------- */
  function name(p) {
    var c = p.chars[p.cur || 0], tag = $(".tag", p.el);
    if (!tag) return;
    $("b", tag).textContent = c.name; $("small", tag).textContent = c.native || ""; $("small", tag).hidden = !c.native;
    tag.classList.toggle("long", c.name.length > 7);
  }
  function pick(p, i, at) {
    if (i === (p.cur || 0)) return;
    p.cur = i;
    $$(".figure", p.el).forEach(function (f, n) { f.classList.toggle("show", n === i); });
    $$(".pick", p.el).forEach(function (b, n) { b.setAttribute("aria-pressed", n === i); });
    dress(p); name(p); theme(p);
    var tag = $(".tag", p.el); tag.classList.remove("swap"); void tag.offsetWidth; tag.classList.add("swap");
    terrain.go(palOf(p), { side: p.side * .8, at: at, duration: 1100 });
  }

  /* ---------- aller a une page ---------- */
  var terrain = window.Terrain($("#terrain"), still), cur = -1, unlock = 0, timers = {};
  function theme(p) { $('meta[name="theme-color"]').content = palOf(p).ramp[1]; }
  function indexOf(id) { for (var i = 0; i < pages.length; i++) if (pages[i].id === id) return i; return -1; }

  function go(i, at) {
    if (i < 0 || i >= pages.length || i === cur) return false;
    var a = pages[cur], b = pages[i], dir = i > cur ? 1 : -1, first = cur < 0;
    if (a) {
      a.el.style.setProperty("--d", -dir);
      var had = a.el.contains(document.activeElement);
      a.el.classList.remove("on"); a.el.classList.add("off"); a.el.inert = true;
      clearTimeout(timers[a.id]);
      timers[a.id] = setTimeout(function () { a.el.classList.remove("off"); }, 620);
    }
    clearTimeout(timers[b.id]);
    load(b);
    b.el.classList.remove("off"); b.el.classList.add("prep"); b.el.style.setProperty("--d", dir); void b.el.offsetWidth;
    b.el.classList.remove("prep"); b.el.classList.add("on"); b.el.inert = false;
    if (had) b.el.focus({ preventScroll: true });

    var W = innerWidth, H = innerHeight;
    terrain.go(palOf(b), { side: b.side * .8, at: at || [W / 2, dir > 0 ? H * 1.05 : -H * .05], instant: first });
    terrain.pan(-i * 1.15);
    cur = i; unlock = performance.now() + (still ? 250 : 950);
    root.classList.toggle("at-top", i === 0);
    $$("button", pager).forEach(function (n, k) { if (k === i) n.setAttribute("aria-current", "page"); else n.removeAttribute("aria-current"); });
    theme(b); title();
    if (!first) history.replaceState(null, "", i ? "#" + b.id : location.pathname + location.search);
    load(pages[i + 1]); load(pages[i - 1]);
    return true;
  }
  function title() { var p = pages[cur]; document.title = cur > 0 ? "Myuki · " + t(p.name) : "Myuki"; }

  /* ---------- molette, doigt, clavier ---------- */
  var lastWheel = 0, lastAbs = 0, armed = true, acc = 0;
  addEventListener("wheel", function (e) {
    if (e.ctrlKey || sheet.open) return;
    e.preventDefault();
    var now = performance.now(), dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1), abs = Math.abs(dy);
    if (now - lastWheel > 180) { armed = true; acc = 0; }
    else if (!armed && now > unlock && abs >= 40 && abs >= lastAbs) armed = true;   // pas l'inertie d'un pave tactile
    lastWheel = now; lastAbs = abs;
    if (now < unlock || !armed) return;
    acc += dy;
    if (Math.abs(acc) > 30) { go(cur + (acc > 0 ? 1 : -1)); armed = false; acc = 0; }
  }, { passive: false });

  var touch = null;
  deck.addEventListener("touchstart", function (e) { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  deck.addEventListener("touchend", function (e) {
    if (!touch) return;
    var dx = touch.x - e.changedTouches[0].clientX, dy = touch.y - e.changedTouches[0].clientY; touch = null;
    if (performance.now() < unlock) return;
    if (Math.abs(dy) > 44 && Math.abs(dy) > Math.abs(dx) * 1.2) return void go(cur + (dy > 0 ? 1 : -1));
    var p = pages[cur];
    if (p.chars.length > 1 && Math.abs(dx) > 44) pick(p, ((p.cur || 0) + (dx > 0 ? 1 : p.chars.length - 1)) % p.chars.length);
  }, { passive: true });

  addEventListener("keydown", function (e) {
    if (sheet.open || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, to = null, onBtn = e.target.closest && e.target.closest("button, a");
    if (k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey && !onBtn)) to = cur + 1;
    else if (k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey && !onBtn)) to = cur - 1;
    else if (k === "Home") to = 0;
    else if (k === "End") to = pages.length - 1;
    if (to === null) return;
    e.preventDefault();
    if (performance.now() >= unlock) go(to);
  });
  /* l'adresse : #jeu, ou #jeu/perso qui ouvre aussi le panneau sur ce perso (voir "l'adresse d'un perso" dans album.js) */
  function route() {
    var h = location.hash.slice(1).split("/").map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }), i = indexOf(h[0] || "top"), suite = h.slice(1).filter(Boolean);
    if (i < 0) return false;
    if (sheet.open && (i !== cur || !suite.length)) sheet.close();
    go(i); if (suite.length && pages[i].game) more(h[0], suite);
    return true;
  }
  addEventListener("hashchange", route);

  /* ---------- clics ---------- */
  function spot(e) { if (e.detail === 0) { var r = e.target.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; } return [e.clientX, e.clientY]; }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go],[data-pick],[data-more],[data-copy]");
    if (!b) return;
    var d = b.dataset;
    if (d.go) { e.preventDefault(); go(indexOf(d.go), spot(e)); }
    else if (d.pick) pick(pages[cur], +d.pick, spot(e));
    else if (d.more) more(d.more);
    else if (d.copy) copy(d.copy, d.copyName || b.closest("dl > div").querySelector("dt").textContent);
  });

  /* apercu des couleurs au survol du sommaire */
  $$(".index button").forEach(function (b) {
    var p = pages[indexOf(b.dataset.go)];
    b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch" && performance.now() > unlock) terrain.peek(palOf(p), p.side * .8, [e.clientX, e.clientY]); });
    b.addEventListener("pointerleave", function () { terrain.unpeek(); });
  });

  /* ---------- copier ---------- */
  var toast = $("#toast"), toastT;
  function dit(texte, ms) {
    toast.textContent = texte;
    if (toast.showPopover) { if (toast.matches(":popover-open")) toast.hidePopover(); toast.showPopover(); void toast.offsetWidth; }   // au-dessus du panneau ouvert
    toast.classList.add("up"); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("up"); }, ms);
  }
  function copy(text, label, fait) {
    var done = function () { dit(fait || label + " " + t(T.copied) + " : " + text, 2400); };
    var old = function () {
      var a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; (sheet.open ? sheet : document.body).appendChild(a); a.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} a.remove();
      if (ok) done(); else dit(label + " : " + text, 6000);
    };
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(text).then(done, old); else old();
  }

  /* ---------- partager un perso ---------- */
  function ancre(id, suite) { return "#" + [id].concat(suite).map(encodeURIComponent).join("/"); }
  function partage(id, suite, nom) {
    // le lien passe par une petite page d'apercu (atelier/apercus.js) : Discord y lit les infos du perso, et elle ouvre le site dessus
    // depuis le PC (double-clic ou atelier), il donne quand meme l'adresse du site en ligne
    var ici = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[)/.test(location.hostname);
    var url = (ici ? location.origin + location.pathname : $('meta[property="og:url"]').content) + "p/" + ancre(id, suite).slice(1).replace(/\/sparks$/, "#sparks"), c = function () { copy(url, nom, t(T.link) + " : " + nom); };
    if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ title: "Myuki · " + nom, url: url }).catch(function (e) { if (e.name !== "AbortError") c(); }); else c();
  }

  /* ---------- plus d'infos ---------- */
  function more(id, cible) {
    var p = pages[indexOf(id)], g = p.game, I = g.info || {}, full = window.Album.listes(id).length > 0;
    var maj = window.Album.donnees(id).maj, rows = I.rows || [], links = I.links || [], credits = g.characters.filter(function (c) { return c.artist; });
    sheet.innerHTML = '<button class="close" type="button" aria-label="' + esc(t(T.close)) + '"></button><div class="album-tete"><h2 id="sheet-title">' + esc(g.name) + "</h2><dl>" +
      player(g) + (full && maj ? field("updated", window.Album.jour(maj, lang)) : "") + rows.map(function (r) { return "<div><dt>" + L(r[0]) + "</dt><dd>" + L(r[1]) + "</dd></div>"; }).join("") + "</dl></div>" +
      (t(I.text) ? "<p>" + L(I.text) + "</p>" : rows.length || full ? "" : "<p>" + L(T.empty) + "</p>") + (full ? '<div class="collection"></div><div class="notes">' : "") +
      (links.length ? "<div><h3>" + L(T.pages) + "</h3><ul>" + links.map(function (l) { return "<li><a" + ext(l.url) + ">" + L(l.label) + "</a>" + (l.note ? "<span>" + L(l.note) + "</span>" : "") + "</li>"; }).join("") + "</ul></div>" : "") +
      (credits.length ? "<div><h3>" + L(T.art) + "</h3><ul>" + credits.map(function (c) { return "<li>" + esc(c.name) + " : " + (c.artistUrl ? "<a" + ext(c.artistUrl) + ">" + esc(c.artist) + "</a>" : "<b>" + esc(c.artist) + "</b>") + "</li>"; }).join("") + "</ul></div>" : "") + (full ? "</div>" : "");
    sheet.classList.toggle("album", full); sheet.scrollTop = 0;
    if (full) window.Album.monte($(".collection", sheet), id, lang, g.region !== "jp", {
      cible: cible, partage: function (suite, nom) { partage(id, suite, nom); }, perdu: function () { history.replaceState(null, "", "#" + id); dit(t(T.gone), 4000); },
      adresse: function (suite, nom) { if (!sheet.open) return; history.replaceState(null, "", ancre(id, suite)); title(); if (nom) document.title = "Myuki · " + nom; }
    });
    sheet.classList.toggle("at-right", g.side === "left");
    sheet.style.setProperty("--accent", palOf(p).accent);
    if (!sheet.open) sheet.showModal();
  }
  sheet.addEventListener("click", function (e) { if (e.target === sheet || e.target.closest(".close")) sheet.close(); });
  sheet.addEventListener("close", function () { if (!sheet.open && location.hash.indexOf("/") > 0) { history.replaceState(null, "", "#" + pages[cur].id); title(); } });

  /* ---------- langue ---------- */
  var langBtn = $("#lang");
  function speak() {
    root.lang = lang;
    $$("[data-fr]").forEach(function (n) { n.textContent = n.getAttribute("data-" + lang); });
    langBtn.innerHTML = '<span' + (lang === "fr" ? " data-on" : "") + '>FR</span><span' + (lang === "en" ? " data-on" : "") + ">EN</span>";
    langBtn.setAttribute("aria-label", t(T.lang)); pager.setAttribute("aria-label", t(T.nav));
    $$(".swap-row").forEach(function (r) { r.setAttribute("role", "group"); r.setAttribute("aria-label", t(T.character)); });
    if (cur >= 0) title();
  }
  langBtn.addEventListener("click", function () { lang = lang === "fr" ? "en" : "fr"; store.set("lang", lang); speak(); });

  /* ---------- profondeur a la souris ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0, moving = false;
  function depth() {
    mx += (tx - mx) * .07; my += (ty - my) * .07;
    var p = pages[cur];
    if (p) {
      p.layers = p.layers || [[$(".mast", p.el), 7]].concat($$(".figure", p.el).map(function (f) { return [f.firstChild, -13]; }), $$(".checker", p.el).map(function (f) { return [f, -30]; }));
      p.layers.forEach(function (l) { l[0].style.translate = (mx * l[1]).toFixed(2) + "px " + (my * l[1] * .7).toFixed(2) + "px"; });
    }
    if (Math.abs(tx - mx) + Math.abs(ty - my) > .002) requestAnimationFrame(depth); else moving = false;
  }
  if (!still) addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
    if (!moving) { moving = true; requestAnimationFrame(depth); }
  }, { passive: true });

  /* ---------- depart ---------- */
  pages.forEach(function (p) { dress(p); name(p); });
  speak(); layout();
  var rs; addEventListener("resize", function () { cancelAnimationFrame(rs); rs = requestAnimationFrame(layout); });
  var begun = false;
  function begin() {
    if (begun) return; begun = true; layout();
    if (!route()) go(0);
    setTimeout(function () { pages.forEach(load); }, 1200);
  }
  // on attend un peu les polices, sans jamais bloquer la page si elles trainent
  setTimeout(begin, 1500);
  if (document.fonts && document.fonts.load) {
    var css = $("#fonts"), got = function () {
      Promise.all([document.fonts.load('700 100px "Bodoni Moda"', "MYUKI"), document.fonts.load('900 40px "Red Hat Display"', "A")])
        .then(function () { if (begun) layout(); else begin(); }, begin);
    };
    if (css.sheet && css.media === "all") got(); else css.addEventListener("load", got);
    document.fonts.addEventListener("loadingdone", function () { if (begun) layout(); });
  } else begin();
})();
