/* Les collections : comment chaque jeu range, trie et affiche ses persos.
   Sert au site (bouton "Plus d'infos") et a l'atelier. */
window.Album = (function () {
  "use strict";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function plain(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, " ").trim(); }
  function has(v) { return v !== undefined && v !== null && v !== ""; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function tr(v, lang) { return v == null ? "" : typeof v === "string" ? v : v[lang] || v.fr || ""; }
  function pic(game, name) { return "home/db/" + game + "/" + name + ".webp"; }

  /* ---------- petits morceaux de fiche ---------- */
  function stars(n, cls, label) { return n > 0 ? '<span class="stars ' + (cls || "") + '" style="--n:' + n + '" role="img" aria-label="' + esc(label || n + " / 5") + '"></span>' : ""; }
  function gems(n, max, label, peut) {      // peut : ce qui est atteignable en plus, en contour
    var s = ""; for (var i = 0; i < max; i++) s += "<i" + (i < n ? ' class="on"' : i < peut ? ' class="peut"' : "") + "></i>";
    return '<span class="gems" role="img" aria-label="' + esc(label) + '">' + s + "</span>";
  }
  function icon(game, name, text, title, max) {
    return '<span class="ic' + (max ? " max" : "") + '" title="' + esc(title) + '">' + (name ? '<img alt="" loading="lazy" src="' + pic(game, name) + '">' : "") + "<b>" + esc(text) + "</b></span>";
  }
  function row(cls, html) { return html ? '<div class="ligne ' + cls + '">' + html + "</div>" : ""; }
  function tag(text, cls) { return '<span class="puce ' + (cls || "") + '">' + esc(text) + "</span>"; }
  /* Cartes Uma : le limit break et le niveau qu'on aurait en utilisant les copies gardees en reserve */
  function lbPeut(e) { return Math.min(4, (e.lb || 0) + (e.copies || 0)); }
  function nivMax(p, lb) { return 15 + 5 * p.r + 5 * lb; }
  function sum(a) { return arr(a).reduce(function (x, y) { return x + (+y || 0); }, 0); }
  function count(list, f) { return list.filter(f).length; }
  function plural(n, one, many) { return n + " " + (n > 1 ? many : one); }

  /* ---------- noms et couleurs ---------- */
  // les jeux sans version francaise gardent les mots anglais du jeu
  var N = {
    Explosion: ["#c23a2c", "Explosive"], Pierce: ["#bd8410", "Piercing"], Mystic: ["#2c74b5", "Mystic"], Sonic: ["#8a49b3", "Sonic"],
    Vanguard: ["#6a6b70", "Vanguard"], Guard: ["#b0452f", "Guard"], Defender: ["#3d6a8c", "Defender"], Sniper: ["#a8841c", "Sniper"],
    Caster: ["#6a4ca8", "Caster"], Medic: ["#2f8b62", "Medic"], Supporter: ["#2f8794", "Supporter"], Specialist: ["#9b3b6c", "Specialist"],
    Physical: ["#77797d", "Physical", "Physique"], Fire: ["#d4512a", "Heat", "Thermique"], Cryst: ["#2a94b8", "Cryo", "Cryo"], Pulse: ["#c99a12", "Electric", "Électrique"], Natural: ["#55922f", "Nature", "Naturel"],
    Azure: ["#2f6fc0", "Azure"], Crimson: ["#bb2f36", "Crimson"], Emerald: ["#2c8a55", "Emerald"], Amber: ["#bb8216", "Amber"], Radiance: ["#a08a45", "Radiance"], Chaos: ["#5e3d86", "Chaos"],
    speed: ["#1f86c9", "Speed"], stamina: ["#d4483a", "Stamina"], power: ["#c98410", "Power"], guts: ["#c94a86", "Guts"], wit: ["#2b9162", "Wit"], pal: ["#8a6d2f", "Pal"], group: ["#5a6472", "Group"]
  };
  // les skins d'Arknights, du plus cher au gratuit
  [[24, "#8a49b3"], [21, "#b26a10"], [18, "#2c74b5"], [15, "#2f8794"]].forEach(function (x) { N["op" + x[0]] = [x[1], x[0] + " Originium"]; });
  N.pack = ["#6a4ca8", "Paid pack", "Pack payant"]; N.code = ["#6a6b70", "Artbook code", "Code d'artbook"]; N.event = ["#2f8b62", "Free event skin", "Skin d'event gratuit"]; N.e2 = ["#a8841c", "E2 skin", "Skin E2"]; N.e1 = ["#77797d", "E1 skin", "Skin E1"];
  var PRIX = ["e1", "e2", "code", "event", "pack", "op15", "op18", "op21", "op24"];
  function nom(k, lang) { return N[k] ? (lang === "en" ? N[k][1] : N[k][2] || N[k][1]) : k; }
  function teinte(k) { return N[k] ? N[k][0] : "#6a6b70"; }

  /* Arknights : le skin equipe, note "@epoque#4" ou par son nom. Sans info, un perso en E2 porte sa tenue E2. */
  function tenue(p, e) {
    var k = e && (e.skin || (e.elite >= 2 ? "#2" : "")); if (!k) return null;
    return arr(p.skins).filter(function (s) { return s[0] === k || (s[1] && plain(s[1]) === plain(k)); })[0] || null;
  }
  function nomTenue(s, lang) { return !s ? (lang === "en" ? "Default outfit" : "Tenue de base") : s[1] || (s[0] === "#2" ? (lang === "en" ? "Elite 2 outfit" : "Tenue Élite 2") : (lang === "en" ? "Elite 1 outfit" : "Tenue Élite 1")); }

  var MM = ["N", "R", "R+", "SR", "SR+", "SSR", "SSR+", "UR", "UR+", "LR", "LR+1", "LR+2", "LR+3", "LR+4", "LR+5", "LR+6", "LR+7", "LR+8", "LR+9", "LR+10"];
  var RANG = ["G", "G+", "F", "F+", "E", "E+", "D", "D+", "C", "C+", "B", "B+", "A", "A+", "S", "S+", "SS", "SS+"];
  function rang(score, db) {
    var i = 0, m = arr(db.rangs); while (i + 1 < m.length && score >= m[i + 1]) i++;
    if (i < 18) return RANG[i];
    var u = i - 18, l = "GFEDCBAS"[Math.floor(u / 10)] || "S"; return "U" + l + (u % 10 || "");
  }
  // la couleur du rang, comme dans le jeu : G, F, E... S dore, SS dore brillant, U (UG, UF...) arc-en-ciel
  /* un veteran : sa run etait en Independent Training ou jouee a la main, et les fans qu'elle a rapportes */
  var RUN = { ind: { fr: "Independent", en: "Independent", t: { fr: "Run faite toute seule, en Independent Training", en: "Career done by Independent Training" } }, main: { fr: "À la main", en: "Manual", t: { fr: "Run jouée à la main", en: "Career played by hand" } } };
  /* transferee : supprimee du jeu, mais gardee ici parce qu'elle a ete jouee a la main */
  var TRANSF = { fr: "Transférée", en: "Transferred", t: { fr: "Plus dans le jeu : elle a été transférée", en: "No longer in the game: she was transferred" } };
  function encoreLa(x) { return !x.e.transf; }
  function corpsRun(e, lang, vide) {
    var r = RUN[e.run], h = (r ? '<span class="puce ' + e.run + '" title="' + esc(tr(r.t, lang)) + '">' + esc(tr(r, lang)) + "</span>" : "") +
      (e.fans ? '<span class="fans" title="' + (lang === "en" ? "Fans gained during the career" : "Fans gagnés pendant la run") + '"><b>' + esc(e.fans.toLocaleString(lang === "en" ? "en" : "fr")) + "</b> fans</span>" : "");
    return row("run", h || (vide ? '<span class="puce" style="visibility:hidden">-</span>' : ""));      // vide : garde la meme hauteur que les autres
  }
  function tagRang(r) { return tag(r, "rg rg-" + (/^SS/.test(r) ? "ss" : r[0].toLowerCase())); }
  var STATS = [["speed", "Spd"], ["stamina", "Sta"], ["power", "Pow"], ["guts", "Guts"], ["wit", "Wit"]];

  /* ---------- les sparks des umas entrainees ----------
     Un spark = un nombre dont les 2 derniers chiffres sont les etoiles : 103 = Speed (1), 3 etoiles.
     Le total additionne l'uma et ses deux parents, comme on en parle en jeu : 3 + 3 + 3 = "9 etoiles". */
  var FAMILLE = {
    b: ["bleu", { fr: "Stats", en: "Stats" }], p: ["rose", { fr: "Aptitudes", en: "Aptitudes" }], u: ["vert", { fr: "Sparks uniques", en: "Unique sparks" }],
    s: ["", { fr: "Skills", en: "Skills" }], c: ["", { fr: "Courses", en: "Races" }], n: ["", { fr: "Scénarios", en: "Scenarios" }]
  };
  function spark(db, k) {
    if (!db._s) { db._s = {}; Object.keys(db.sparks || {}).forEach(function (f) { Object.keys(db.sparks[f]).forEach(function (i) { db._s[i] = { k: i, n: db.sparks[f][i], f: f }; }); }); }
    return db._s[k] || { k: String(k), n: "Spark " + k, f: "n" };
  }
  var vus = new WeakMap();
  /* [{ k, n, f, qui: [elle, parent 1, parent 2], t: total }], les plus etoiles d'abord dans chaque famille */
  function lignee(e, db) {
    if (vus.has(e)) return vus.get(e);
    var m = {}, r = [];
    arr(e.sparks).slice(0, 3).forEach(function (l, i) {
      arr(l).forEach(function (x) { var k = Math.floor(x / 100), s = m[k]; if (!s) { s = m[k] = Object.assign({ qui: [0, 0, 0], t: 0 }, spark(db, k)); r.push(s); } s.qui[i] += x % 100; s.t += x % 100; });
    });
    var o = Object.keys(FAMILLE);
    r.sort(function (a, b) { return o.indexOf(a.f) - o.indexOf(b.f) || b.t - a.t || b.qui[0] - a.qui[0] || a.n.localeCompare(b.n); });
    vus.set(e, r); return r;
  }
  function etoiles(l, k) { return l.reduce(function (n, s) { return s.k === k ? n + s.t : n; }, 0); }
  function famille(l, f) { return l.reduce(function (n, s) { return s.f === f ? n + s.t : n; }, 0); }
  /* ---------- "Meilleur parent" ----------
     Une estimation de ce que l'uma et ses deux parents apportent, en moyenne, a l'uma qu'on entraine.
     Ce qui est voulu vient de db.voulus (atelier/parents.json, ecrit d'apres les guides) : la liste generale, ou celle du CM choisi.
     Les chances sont celles du jeu, par etoile : bleu 70/80/90 %, rose 1/3/5 %, skill et scenario 3/6/9 %, course 1/2/3 %,
     tirees 2 fois par carriere et multipliees par l'affinite : 1 + affinite / 100. Sans uma choisie (but.uma), une moyenne : LIEN.
     POIDS suit l'ordre des guides : aptitudes (distance > terrain > style), puis skills voulus, unique, et les stats en dernier.
       niveau : points d'un skill pas cite, utile, tres utile, indispensable ; rang : un rang d'aptitude ; stat : un point de stat
       rangS : passer de A a S, en rangs : 40 points pour la distance, 26 pour le terrain, 7 pour le style
       (priorite de eog.gg : distance, terrain, skills, style, stats) ; deja : un skill que l'uma apprend deja seule */
  var POIDS = { niveau: [1, 6, 14, 26], rang: 8, t: .8, d: 1, s: .6, stat: .1, statVoulue: 2, sansChoix: .4, reserve: .6, rangS: { d: 5, t: 4, s: 1.5 }, deja: .5 };
  var LIEN = [2, 1, 1], DEPART = [0, 5, 12, 21], TIRAGE = [0, 5.5, 8.5, 14.5];
  var CHANCE = { b: [0, .7, .8, .9], p: [0, .01, .03, .05], s: [0, .03, .06, .09], n: [0, .03, .06, .09], c: [0, .01, .02, .03], u: [0, .05, .10, .15] };
  /* but : { t: terrain, s: style, d: distance, stat }, avec les numeros des sparks ; uma : celle qu'on entraine ; cm : la course */
  var BUTS = [["t", "1"], ["d", "3"], ["s", "2"]];

  /* ---------- l'uma qu'on entraine ---------- */
  var ORDRE = ["11", "12", "31", "32", "33", "34", "21", "22", "23", "24"], LETTRES = "GFEDCBAS";
  function eleve(db, but) { return but && but.uma && indexe(db, "persos").id[but.uma] || null; }
  function aptitude(p, k) { return LETTRES.indexOf(p.ap[ORDRE.indexOf(String(k))]); }      // 0 = G ... 6 = A, 7 = S
  function chara(id) { return Math.floor(id / 100); }                                       // 108501 = 1085, tenue 01
  /* les points d'affinite d'un groupe d'umas : db.aff = [points, uma, uma...], on additionne les lignes ou elles sont toutes */
  function commun(db, l) {
    if (l.some(function (x, i) { return !x || l.indexOf(x) !== i; })) return 0;             // une uma n'a pas d'affinite avec elle-meme
    if (!db._a) { db._a = {}; arr(db.aff).forEach(function (g, n) { g.slice(1).forEach(function (c) { (db._a[c] = db._a[c] || {})[n] = g[0]; }); }); }
    var a = db._a[l[0]] || {}, reste = l.slice(1).map(function (c) { return db._a[c] || {}; });
    return Object.keys(a).reduce(function (t, n) { return reste.every(function (r) { return r[n]; }) ? t + a[n] : t; }, 0);
  }
  /* Ce que e apporte comme parent de p, comme dans le jeu : elles deux, puis chaque trio avec un de ses parents, et 3 points par course G1
     gagnee a la fois par e et par ce parent (e.g1). Il manque l'affinite entre les deux parents choisis, qui depend du deuxieme. */
  function affinite(e, db, p) {
    var c = chara(p.id), r = { elle: commun(db, [c, chara(e.id)]), trio: [0, 0], g1: [0, 0] };
    arr(e.parents).slice(0, 2).forEach(function (q, i) { r.trio[i] = commun(db, [c, chara(e.id), chara(q)]); r.g1[i] = 3 * (arr(e.g1)[i] || 0); });
    r.siens = [r.trio[0] + r.g1[0], r.trio[1] + r.g1[1]]; r.t = r.elle + r.siens[0] + r.siens[1]; return r;
  }
  function sert(reserve, but) {                       // un skill reserve a autre chose que ce qu'on cherche ne sert pas
    var r = 1;
    BUTS.forEach(function (b) {
      var l = arr(reserve).filter(function (x) { return String(x)[0] === b[1]; }); if (!l.length) return;
      r *= !but[b[0]] ? POIDS.reserve : l.indexOf(+but[b[0]]) >= 0 ? 1 : 0;
    });
    return r;
  }
  function course(db, but) { return arr((db.voulus || {}).cm).filter(function (c) { return c.id === but.cm; })[0]; }
  /* a quel point un skill est voulu : { n: 0 a 3, v: sa valeur en points, sur: vaut pour tout ce qui est choisi } */
  function voulu(k, db, but) {
    var V = db.voulus || {}, cm = course(db, but), l = cm && cm.s[k] || (V.s || {})[k], r = { n: 0, v: 0, sur: false }, p = eleve(db, but);
    if (p && String(p.id) === String(k)) return r;                                          // son propre skill unique
    if (!l) r.v = POIDS.niveau[0] * sert(((db.apports || {})[k] || [])[1], but);
    else l.forEach(function (x) { var c = sert(x[1], but), v = x[0] ? POIDS.niveau[x[0]] * c : 0; if (v > r.v) r = { n: x[0], v: v, sur: c === 1 }; });
    if (p && arr(p.kit).indexOf(+k) >= 0) { r.v *= POIDS.deja; r.deja = true; }
    return r;
  }
  function parent(e, db, but) {
    var r = { stats: 0, aptitudes: 0, unique: 0, skills: 0, cles: [] }, V = db.voulus || {}, cm = course(db, but), S = cm && cm.stats || (V.stats || {})[but.d || ""] || [1, 1, 1, 1, 1];
    var p = eleve(db, but), lien = LIEN;
    if (p) { r.aff = affinite(e, db, p); lien = [r.aff.t].concat(r.aff.siens).map(function (x) { return 1 + x / 100; }); }
    lignee(e, db).forEach(function (s) {
      var a = (db.apports || {})[s.k] || [0, [], 0], coef = 1, w = s.f === "b" || s.f === "p" ? null : voulu(s.k, db, but), skill = w ? w.v : 0, avant = r.unique + r.skills;
      if (s.f === "b") coef = POIDS.stat * S[s.k - 1] * (but.stat === s.k ? POIDS.statVoulue : 1);
      if (s.f === "p") {
        var b = BUTS.filter(function (x) { return x[1] === s.k[0]; })[0]; coef = POIDS.rang * POIDS[b[0]] * (!but[b[0]] ? POIDS.sansChoix : but[b[0]] === s.k ? 1 : 0);
        // 1 etoile = +1 rang au depart, puis +1 rang toutes les 3 etoiles. Au depart on ne depasse pas A : le S se gagne pendant la carriere
        if (!p) r.aptitudes += coef * (s.t + 2) / 3;
        else { var manque = Math.max(0, 6 - aptitude(p, s.k)), gain = Math.min(manque, Math.floor((s.t + 2) / 3)); r.aptitudes += coef * gain; if (gain === manque) coef *= POIDS.rangS[b[0]]; }
      }
      s.qui.forEach(function (n, i) {
        if (!n) return; n = Math.min(3, n);
        var c = Math.min(1, CHANCE[s.f][n] * lien[i]) * 2;
        if (s.f === "b") r.stats += coef * (DEPART[n] + c * TIRAGE[n]);
        else if (s.f === "p") r.aptitudes += coef * c;
        else if (s.f === "u") r.unique += i ? c * skill : skill;      // le sien est donne des le depart
        else r.skills += c * (a[2] * n * POIDS.stat / 2 + skill);
      });
      if (w && w.n > 1) r.cles.push({ s: s, n: w.n, p: r.unique + r.skills - avant });
    });
    r.cles.sort(function (a, b) { return b.n - a.n || b.p - a.p; });
    r.total = r.stats + r.aptitudes + r.unique + r.skills; return r;
  }
  /* la chance que e fasse passer l'aptitude k de p en S pendant la carriere, sans compter l'autre parent : 3 umas, 2 inspirations chacune,
     et il faut autant de reussites que de rangs qui manquent encore apres le depart (la ou les roses ne montent que jusqu'a A) */
  function chanceS(e, db, p, k) {
    var s = lignee(e, db).filter(function (x) { return x.k === String(k); })[0]; if (!s) return 0;
    var a = affinite(e, db, p), manque = Math.max(0, 6 - aptitude(p, k)), faut = 1 + manque - Math.min(manque, Math.floor((s.t + 2) / 3)), P = [1];
    s.qui.forEach(function (n, i) {
      var c = Math.min(1, CHANCE.p[Math.min(3, n)] * (1 + [a.t].concat(a.siens)[i] / 100));
      if (n) for (var t = 0; t < 2; t++) P = P.concat(0).map(function (v, j) { return v * (1 - c) + (j ? P[j - 1] * c : 0); });
    });
    return Math.max(0, 1 - P.slice(0, faut).reduce(function (x, y) { return x + y; }, 0));
  }
  /* "une Speed" : son propre spark bleu est Speed, ou Speed est le bleu le plus fort de sa lignee */
  function estUne(l, k) { var b = l.filter(function (s) { return s.f === "b"; }), s = b.filter(function (x) { return x.k === k; })[0]; return !!s && (s.qui[0] > 0 || s.t >= b[0].t); }
  function voulus(but) { return ["t", "d", "s", "stat"].map(function (k) { return but && but[k]; }).filter(Boolean); }

  /* les lignes du tableau : les sparks cherches d'abord (meme absents si on cherche un parent), puis les bleus et les roses */
  function lignes(e, db, opt) {
    var l = lignee(e, db), mis = voulus(opt.but).concat(arr(opt.mis)), haut = [];
    mis.forEach(function (k, i) { var s = l.filter(function (x) { return x.k === k; })[0] || (i < voulus(opt.but).length ? Object.assign({ qui: [0, 0, 0], t: 0 }, spark(db, k)) : null); if (s && haut.indexOf(s) < 0) haut.push(s); });
    return { haut: haut, bas: l.filter(function (s) { return haut.indexOf(s) < 0 && (s.f === "b" || s.f === "p"); }), autres: l.filter(function (s) { return haut.indexOf(s) < 0 && s.f !== "b" && s.f !== "p"; }) };
  }
  /* opt : mis = sparks cherches, but = parent cherche, lignes = nombre de lignes, le meme pour toutes les fiches */
  function corpsSparks(e, db, g, lang, opt) {
    var l = lignee(e, db), en = lang === "en";
    if (!l.length) return '<p class="sans">' + (en ? "Sparks not imported yet" : "Sparks pas encore importés") + "</p>";
    var P = [e.id].concat(arr(e.parents)), role = en ? ["Herself", "Parent 1", "Parent 2"] : ["Elle", "Parent 1", "Parent 2"], persos = indexe(db, "persos").id;
    var T = lignes(e, db, opt), haut = T.haut, tout = haut.concat(T.bas), autres = T.autres, vides = "", but = opt.but;
    for (var i = tout.length; i < (opt.lignes || 0); i++) vides += '<tr aria-hidden="true"><th></th><td></td><td></td><td></td><td></td></tr>';
    var W = {}; if (but) autres.forEach(function (s) { W[s.k] = voulu(s.k, db, but); });
    var genre = function (s) { var w = W[s.k]; return !w ? "" : !w.v ? ' hors" title="' + (en ? "No use for this search" : "Ne sert pas pour cette recherche") : w.n > 1 ? (w.n > 2 ? " cle" : " utile") + '" title="' + (w.n > 2 ? (en ? "Must-have for players" : "Indispensable pour les joueurs") : (en ? "Very useful" : "Très utile")) + (w.deja ? (en ? ", but she learns it herself" : ", mais elle l'apprend déjà seule") : "") : ""; };
    if (but) autres = autres.slice().sort(function (a, b) { return W[b.k].n - W[a.k].n || (W[b.k].v > 0) - (W[a.k].v > 0) || autres.indexOf(a) - autres.indexOf(b); });
    var siens = autres.filter(function (s) { return s.qui[0]; }), leurs = autres.filter(function (s) { return !s.qui[0]; });
    var puces = function (t, a, n) { return a.length ? "<h4>" + t + "</h4><p>" + a.map(function (s) { return '<span class="spark ' + FAMILLE[s.f][0] + genre(s) + '">' + esc(s.n) + " " + stars(n(s), "mini", n(s) + "★") + "</span>"; }).join("") + "</p>" : ""; };
    var note = "";
    if (but) { var N2 = parent(e, db, but), nb = function (v) { return Math.round(v); }, el = eleve(db, but), A = N2.aff;
      var detail = A ? (en ? "With her: " : "Avec elle : ") + A.elle + (en ? ". Through her parents: " : ". Avec ses parents : ") + A.trio.join(" + ") + (en ? ". G1 wins in common: " : ". Courses G1 en commun : ") + (A.g1[0] + A.g1[1]) + (en ? ". Her sparks pass " : ". Ses sparks passent ") + (1 + A.t / 100).toLocaleString(lang === "en" ? "en" : "fr", { maximumFractionDigits: 2 }) + (en ? " times more often." : " fois plus souvent.") : "";
      var pc = function (k) { var v = 100 * chanceS(e, db, el, k); return (v && v < 1 ? "< 1" : Math.round(v)) + (en ? "%" : " %"); }, nS = function (k) { return spark(db, k).n + " S"; };
      var chance = el && but.d ? '<span class="affinite rang-s' + (chanceS(e, db, el, but.d) ? "" : " zero") + '" title="' + esc((en ? "Chance to reach S with her alone. The other parent adds to it. " : "Chance de passer en S avec elle seule. L'autre parent s'y ajoute. ") + BUTS.map(function (b) { return but[b[0]]; }).filter(Boolean).map(function (k) { return nS(k) + (en ? ": " : " : ") + pc(k); }).join(", ")) + '">' + esc(nS(but.d)) + " <b>" + pc(but.d) + "</b></span>" : "";
      note = '<p class="note"><b>' + nb(N2.total) + " pts</b>" + (chance || "<span>" + (el ? (en ? "for " : "pour ") + esc(el.n) : en ? "as a parent" : "comme parent") + "</span>") + (A ? '<span class="affinite" title="' + esc(detail) + '">' + (en ? "Affinity " : "Affinité ") + "<b>" + A.t + "</b></span>" : "") + '</p><dl class="stats points">' + [["Aptitudes", N2.aptitudes, "#b8336f"], ["Skills", N2.skills, "#8f7f52"], ["Unique", N2.unique, "#2d7a38"], ["Stats", N2.stats, "#1f6fb5"]].map(function (x) { return '<div style="--c:' + x[2] + '"><dt>' + x[0] + "</dt><dd>" + nb(x[1]) + "</dd></div>"; }).join("") + "</dl>";
      var noms = N2.cles.map(function (c) { return c.s.n.replace(/ [○◎]$/, "") + " " + c.s.t + "★"; }).join(", ");
      note += '<p class="cles" title="' + esc(noms) + '">' + (noms ? "<b>" + N2.cles.length + (en ? " wanted: " : N2.cles.length > 1 ? " voulus : " : " voulu : ") + "</b>" + esc(noms) : en ? "No very wanted skill" : "Aucun skill très voulu") + "</p>"; }
    return note + '<table class="lignee"><thead><tr><td></td>' + role.map(function (r, i) {
      var q = persos[P[i]], t = r + (q ? (en ? ": " : " : ") + q.n + (q.t ? " (" + q.t + ")" : "") : "");
      return '<th scope="col" title="' + esc(t) + '">' + (q ? '<img alt="' + esc(t) + '" loading="lazy" src="' + pic(g, "p/" + q.id) + '">' : "<span>" + esc(r) + "</span>") + "</th>";
    }).join("") + '<th scope="col">Total</th></tr></thead><tbody>' + tout.map(function (s) {
      return "<tr" + (haut.indexOf(s) >= 0 ? ' class="mis"' : "") + '><th scope="row"><span class="spark ' + FAMILLE[s.f][0] + '">' + esc(s.n) + "</span></th>" + s.qui.map(function (n) { return "<td>" + (n > 3 ? n + "★" : stars(n, "mini", n + "★")) + "</td>"; }).join("") + "<td><b>" + s.t + "★</b></td></tr>";
    }).join("") + vides + "</tbody></table>" + (!autres.length ? '<p class="sans">' + (en ? "No other spark" : "Aucun autre spark") + "</p>" : "<details><summary>" + (en ? plural(autres.length, "other spark", "other sparks") : plural(autres.length, "autre spark", "autres sparks")) + "</summary>" +
      puces(en ? "Her own" : "Sur elle", siens, function (s) { return s.qui[0]; }) + puces(en ? "From her parents" : "Par ses parents", leurs, function (s) { return s.t; }) + "</details>");
  }

  /* ============================================================
     Un jeu = une ou plusieurs listes.
       champs : ce que l'atelier permet de regler
       force  : pour ranger du plus fort au moins fort
       rar    : la rarete de base, [ordre, nom affiche]
       tris   : les tris proposes, le premier est celui de depart
       corps  : le contenu de la fiche, sous le nom
     ============================================================ */
  function etoile(p) { return [+p.r || 0, p.r + "★"]; }
  var J = {
    "blue-archive": { code: { fr: "Code ami", en: "Friend code" }, listes: [{
      cle: "persos", titre: { fr: "Élèves", en: "Students" }, un: { fr: "élève", en: "student" }, filtre: "el", dossier: "p/",
      sous: function (p) { return p.sc + (p.lm ? { fest: ", Fest", limited: ", Limited" }[p.lm] : ""); },
      champs: [
        { k: "star", t: "etoiles", n: { fr: "Étoiles" }, max: 5, min: function (p) { return p.r; } },
        { k: "ue", t: "etoiles", n: { fr: "Étoiles de l'UE" }, max: 4, min: 0 },
        { k: "lv", t: "nombre", n: { fr: "Niveau" }, max: 90, min: 1 },
        { k: "uelv", t: "nombre", n: { fr: "Niveau de l'UE" }, max: 60, min: 0, si: function (e) { return e.ue > 0; } },
        { k: "bond", t: "nombre", n: { fr: "Affection" }, max: 100, min: 1 },
        { k: "skills", t: "nombres", n: { fr: "Skills" }, noms: function () { return ["EX", "Normale", "Passive", "Sub"]; }, max: function (i) { return i ? 10 : 5; }, min: function (i) { return i ? 0 : 1; } },
        { k: "gear", t: "nombres", n: { fr: "Équipement (tier)" }, noms: function (p) { return p.eq; }, max: function (i, p, db) { return db.tiers || 10; }, min: 0 },
        { k: "bondgear", t: "nombre", n: { fr: "Équipement unique (tier)" }, max: 2, min: 0, si: function (e, p) { return p.bg; } },
        { k: "talent", t: "nombres", n: { fr: "Talents (Talent Unlock)" }, noms: function () { return ["HP", "ATK", "Soin"]; }, max: function () { return 25; }, min: 0 }
      ],
      tris: ["ue", "rarete", "bond", "lv", "nom"],
      // chez les 3 etoiles : Fest, puis Limited, puis les autres
      rar: function (p) { return [p.r * 10 + (p.r === 3 ? { fest: 2, limited: 1 }[p.lm] || 0 : 0), p.r + "★" + (p.r === 3 && p.lm ? { fest: " Fest", limited: " Limited" }[p.lm] : "")]; },
      force: function (e) { return (e.star || 0) * 1e6 + (e.ue || 0) * 1e6 + (e.lv || 0) * 1e3 + sum(e.skills); },
      corps: function (e, p, db, g, lang) {
        var K = lang === "en" ? ["EX", "Basic", "Enhanced", "Sub"] : ["EX", "Normale", "Passive", "Sub"];
        return row("rang", (e.ue > 0 ? stars(e.ue, "bleu", "UE " + e.ue) : stars(e.star, "", e.star + " / 5")) + (e.ue > 0 ? tag("UE" + (e.uelv ? " " + e.uelv : ""), "bleu") : "") + (e.bond ? tag("♥ " + e.bond) : "")) +
          row("ics sorts", arr(e.skills).map(function (n, i) { var s = p.sk[i] || [], m = n >= (i ? 10 : 5); return icon(g, s[1] && "k/" + s[1], m ? "M" : n || "–", K[i] + " : " + (s[0] || "") + " (" + (n || (lang === "en" ? "locked" : "pas débloqué")) + ")", m); }).join("")) +
          row("ics equip", arr(e.gear).map(function (n, i) { return n > 0 ? icon(g, "e/" + p.eq[i] + n, "T" + n, p.eq[i] + " T" + n, n >= (db.tiers || 10)) : ""; }).join("") + (e.bondgear > 0 ? tag("Unique T" + e.bondgear) : "")) +
          row("talents", arr(e.talent).map(function (n, i) { return n > 0 ? tag(["HP", "ATK", lang === "en" ? "Healing" : "Soin"][i] + " +" + n, "bleu") : ""; }).join(""));
      },
      bilan: function (l, tot, lang) {
        var ue = count(l, function (e) { return e.ue > 0; }), m = count(l, function (e) { var s = arr(e.skills); return s.length === 4 && s[0] >= 5 && s[1] >= 10 && s[2] >= 10 && s[3] >= 10; });
        return lang === "en" ? [l.length + " of " + tot + " students", ue && ue + " with UE", m && m + " with maxed skills"] : [l.length + " élèves sur " + tot, ue && ue + " avec leur UE", m && m + " avec tous les skills au max"];
      }
    }] },

    "arknights": { listes: [{
      cle: "persos", titre: { fr: "Opérateurs", en: "Operators" }, un: { fr: "opérateur", en: "operator" }, filtre: "cl", dossier: "p/", buste: true,
      image: function (p, e) { var s = tenue(p, e); return s && s[2]; },
      legende: function (p, e, lang) { var s = tenue(p, e); return s ? nomTenue(s, lang) : ""; },
      sous: function (p, lang) { return p.r + "★ " + nom(p.cl, lang); },
      champs: [
        { k: "elite", t: "nombre", n: { fr: "Élite" }, max: function (p) { return p.r < 3 ? 0 : p.r === 3 ? 1 : 2; }, min: 0 },
        { k: "lv", t: "nombre", n: { fr: "Niveau" }, max: function (p) { return [30, 30, 55, 70, 80, 90][p.r - 1]; }, min: 1 },
        { k: "pot", t: "nombre", n: { fr: "Potentiel" }, max: 6, min: 1 },
        { k: "skill", t: "nombre", n: { fr: "Niveau des skills" }, max: 7, min: 1, si: function (e, p) { return p.sk.length; } },
        { k: "m", t: "nombres", n: { fr: "Maîtrises" }, noms: function (p) { return p.sk.map(function (s, i) { return "S" + (i + 1); }); }, max: function () { return 3; }, min: 0, si: function (e, p) { return p.r > 3; } },
        { k: "mod", t: "modules", n: { fr: "Modules" }, max: 3, si: function (e, p) { return p.mod.length; } },
        { k: "skin", t: "skins", n: { fr: "Skin équipé" }, si: function (e, p) { return arr(p.skins).length; } }
      ],
      tris: ["rarete", "fort", "lv", "nom"], rar: etoile,
      force: function (e, p) { return (p.r || 0) * 1e6 + (e.elite || 0) * 1e5 + (e.lv || 0) * 1e2 + sum(e.m) * 9; },
      corps: function (e, p, db, g, lang) {
        var mod = e.mod || {};
        return row("rang", (has(e.elite) ? tag("E" + e.elite, e.elite >= 2 ? "fort" : "") : "") + (has(e.pot) ? tag("Pot " + e.pot, e.pot >= 6 ? "fort" : "") : "")) +
          row("ics sorts", p.sk.map(function (s, i) { var m = arr(e.m)[i] || 0; return has(e.skill) || m ? icon(g, "k/" + s[1], m ? "M" + m : e.skill, "S" + (i + 1) + " : " + s[0], m >= 3) : ""; }).join("")) +
          row("mods", p.mod.map(function (x) { return mod[x[0]] ? '<span class="puce' + (mod[x[0]] >= 3 ? " fort" : "") + '" title="' + esc(x[1]) + '">Mod ' + esc(x[0]) + esc(mod[x[0]]) + "</span>" : ""; }).join(""));
      },
      bilan: function (l, tot, lang) {
        var e2 = count(l, function (e) { return e.elite >= 2; }), m3 = l.reduce(function (n, e) { return n + count(arr(e.m), function (x) { return x >= 3; }); }, 0), md = l.reduce(function (n, e) { return n + count(Object.keys(e.mod || {}), function (k) { return e.mod[k] >= 3; }); }, 0);
        return lang === "en" ? [l.length + " of " + tot + " operators", e2 && e2 + " at E2", m3 && plural(m3, "skill at M3", "skills at M3"), md && plural(md, "maxed module", "maxed modules")] : [l.length + " opérateurs sur " + tot, e2 && e2 + " en E2", m3 && plural(m3, "skill en M3", "skills en M3"), md && plural(md, "module au max", "modules au max")];
      }
    }, {
      cle: "skins", adr: "skins", titre: { fr: "Skins", en: "Skins" }, un: { fr: "skin", en: "skin" }, filtre: "cat", galerie: true,
      sous: function (p) { return p.t + ", " + p.r + "★"; },
      champs: [], tris: ["prix", "rarete", "perso", "sortie", "nom"], rar: etoile, ordre: function (p) { return p.t + " " + p.date; },
      // les tenues E2 et le skin equipe se deduisent des persos
      auto: function (d) {
        var r = []; arr(d.persos).forEach(function (e) {
          if (e.elite >= 2) r.push({ id: e.id + "#2" });
          if (/^@/.test(e.skin || "")) r.push({ id: e.id + e.skin });
        }); return r;
      },
      corps: function (e, p, db, g, lang) {
        return row("rang", '<span class="puce prix"' + (p.est ? ' title="' + (lang === "en" ? "Estimated: the game does not publish prices" : "Estimé : le jeu ne publie pas les prix") + '"' : "") + ">" + (p.est ? "≈ " : "") + esc(nom(p.cat, lang)) + "</span>") + (p.brand ? '<small class="marque">' + esc(p.brand) + "</small>" : "");
      },
      bilan: function (l, tot, lang, item) {
        var c = {}; l.forEach(function (e) { var k = (item(e) || {}).cat || ""; k = /^op/.test(k) ? "op" : k; c[k] = (c[k] || 0) + 1; });
        return lang === "en" ? [plural(l.length, "skin", "skins"), c.op && c.op + " from the store", c.event && c.event + " from events", c.e2 && c.e2 + " E2"] : [plural(l.length, "skin", "skins"), c.op && c.op + " du magasin", c.event && c.event + " d'event", c.e2 && c.e2 + " E2"];
      }
    }] },

    "endfield": { listes: [{
      cle: "persos", titre: { fr: "Opérateurs", en: "Operators" }, un: { fr: "opérateur", en: "operator" }, filtre: "el", dossier: "p/",
      sous: function (p, lang) { return p.r + "★ " + nom(p.cl, lang); },
      champs: [
        { k: "lv", t: "nombre", n: { fr: "Niveau" }, max: 90, min: 1 },
        { k: "pot", t: "nombre", n: { fr: "Potentiel" }, max: 5, min: 0 },
        { k: "skills", t: "nombres", n: { fr: "Skills (10, 11, 12 = M1, M2, M3)" }, noms: function () { return ["Attaque", "Skill", "Combo", "Ultime"]; }, max: function () { return 12; }, min: 1 },
        { k: "arme", t: "arme", n: { fr: "Arme" } }
      ],
      tris: ["rarete", "fort", "lv", "nom"], rar: etoile,
      force: function (e, p) { return (e.lv || 0) * 1e6 + (p.r || 0) * 1e5 + (e.pot || 0) * 1e3 + sum(e.skills); },
      corps: function (e, p, db, g, lang) {
        var K = lang === "en" ? ["Attack", "Skill", "Combo", "Ultimate"] : ["Attaque", "Skill", "Combo", "Ultime"], a = e.arme, w = a && arme(db, a);
        return row("rang", (has(e.pot) ? tag("Pot " + e.pot, e.pot >= 5 ? "fort" : "") : "")) +
          row("ics sorts", arr(e.skills).map(function (n, i) { return icon(g, p.sk[i] && "k/" + p.sk[i], n > 9 ? "M" + (n - 9) : n, K[i] + " " + n, n >= 12); }).join("")) +
          (a ? '<div class="ligne arme">' + (w ? '<img alt="" loading="lazy" src="' + pic(g, "w/" + w.ic) + '">' : "") + "<span><b>" + esc(w ? w.n : a.name) + "</b>" + [has(a.lv) && (lang === "en" ? "Lv. " : "Niv. ") + a.lv, has(a.pot) && "Pot " + a.pot].filter(Boolean).join(", ") + "</span></div>" : "");
      },
      bilan: function (l, tot, lang) {
        var m = l.reduce(function (n, e) { return n + count(arr(e.skills), function (x) { return x >= 12; }); }, 0), n90 = count(l, function (e) { return e.lv >= 90; });
        return lang === "en" ? [l.length + " of " + tot + " operators", n90 && n90 + " at level 90", m && plural(m, "skill at M3", "skills at M3")] : [l.length + " opérateurs sur " + tot, n90 && n90 + " au niveau 90", m && plural(m, "skill en M3", "skills en M3")];
      }
    }] },

    "memento-mori": { listes: [{
      cle: "persos", titre: { fr: "Sorcières", en: "Witches" }, un: { fr: "perso", en: "character" }, filtre: "el", dossier: "p/",
      sous: function (p, lang) { return p.t || nom(p.el, lang); },
      champs: [
        { k: "rang", t: "choix", n: { fr: "Rareté" }, choix: MM },
        { k: "lv", t: "nombre", n: { fr: "Niveau" }, max: 999, min: 1 },
        { k: "arme", t: "choix", n: { fr: "Arme exclusive" }, choix: ["", "SSR", "UR", "LR"] },
        { k: "armelv", t: "nombre", n: { fr: "Niveau de l'arme" }, max: 999, min: 0, si: function (e) { return e.arme; } }
      ],
      tris: ["fort", "rarete", "lv", "nom"], rar: function (p) { return [["N", "R", "SR"].indexOf(p.r), p.r]; },
      force: function (e) { return (MM.indexOf(e.rang) + 1) * 1e5 + (e.lv || 0); },
      corps: function (e, p, db, g, lang) {
        return row("rang", (e.rang ? tag(e.rang, /^LR/.test(e.rang) ? "fort" : "") : "")) +
          row("mods", e.arme ? tag((lang === "en" ? "Weapon " : "Arme ") + e.arme + (e.armelv ? " " + e.armelv : "")) : "");
      },
      bilan: function (l, tot, lang) {
        var lr = count(l, function (e) { return /^LR/.test(e.rang || ""); });
        return lang === "en" ? [l.length + " of " + tot + " characters", lr && lr + " at LR"] : [l.length + " persos sur " + tot, lr && lr + " en LR"];
      }
    }] },

    "uma-musume": { listes: [
      {
        cle: "persos", titre: { fr: "Umas", en: "Umas" }, un: { fr: "uma", en: "uma" }, dossier: "p/",
        sous: function (p) { return p.t; },
        champs: [
          { k: "star", t: "etoiles", n: { fr: "Étoiles" }, max: 5, min: function (p) { return p.r; } },
          { k: "pot", t: "nombre", n: { fr: "Niveau de potentiel" }, max: 5, min: 1 }
        ],
        tris: ["fort", "rarete", "nom"], rar: etoile,
        force: function (e) { return (e.star || 0) * 1e3 + (e.pot || 0) * 10; },
        corps: function (e, p, db, g, lang) { return row("rang", stars(e.star, "", e.star + " / 5")) + row("mods", has(e.pot) ? tag((lang === "en" ? "Potential " : "Potentiel ") + e.pot, e.pot >= 5 ? "fort" : "") : ""); },
        bilan: function (l, tot, lang) { var f = count(l, function (e) { return e.star >= 5; }); return lang === "en" ? [l.length + " of " + tot + " umas", f && f + " at 5★"] : [l.length + " umas sur " + tot, f && f + " en 5★"]; }
      },
      {
        cle: "cartes", adr: "cards", titre: { fr: "Cartes", en: "Cards" }, un: { fr: "carte", en: "card" }, filtre: "ty", dossier: "c/", carte: true,
        sous: function (p) { return p.t; },
        champs: [
          { k: "lb", t: "nombre", n: { fr: "Limit break (4 = MLB)" }, max: 4, min: 0 },
          { k: "copies", t: "nombre", n: { fr: "Copies en réserve" }, max: 999, min: 0 },
          { k: "lv", t: "nombre", n: { fr: "Niveau" }, max: function (p) { return [40, 45, 50][p.r - 1]; }, min: 1 }
        ],
        tris: ["fort", "max", "rarete", "lv", "nom"], rar: function (p) { return [p.r, ["R", "SR", "SSR"][p.r - 1] || ""]; },
        force: function (e, p) { return (p.r || 0) * 1e6 + lbPeut(e) * 1e5 + (e.lb || 0) * 1e3 + (e.lv || 0); },
        corps: function (e, p, db, g, lang) {
          var en = lang === "en", m = lbPeut(e), plus = m - (e.lb || 0), quoi = en ? "with " + plural(plus, "spare copy", "spare copies") : "avec " + plural(plus, "copie", "copies");
          return row("rang", tag(["R", "SR", "SSR"][p.r - 1] || "", p.r > 2 ? "fort" : "") + (e.lb >= 4 ? tag("MLB", "bleu") : m >= 4 ? tag(en ? "MLB ready" : "MLB possible", "peut") : "")) +
            row("mods", has(e.lb) ? gems(e.lb, 4, e.lb + " / 4" + (plus ? ", " + m + " / 4 " + quoi : ""), m) : "") +
            (has(e.lb) ? '<small class="nivmax">' + (en ? "Max Lv. " : "Niv. max ") + "<b>" + nivMax(p, m) + "</b>" + (plus ? "<br>" + quoi : "") + "</small>" : "");
        },
        bilan: function (l, tot, lang, item) { var s = l.filter(function (e) { return (item(e) || {}).r === 3; }), m = count(s, function (e) { return e.lb >= 4; }), k = count(l, function (e) { return !(e.lb >= 4) && lbPeut(e) >= 4; }); return lang === "en" ? [l.length + " of " + tot + " cards", s.length && s.length + " SSR", m && m + " SSR at MLB", k && k + " more could be MLB with spare copies"] : [l.length + " cartes sur " + tot, s.length && s.length + " SSR", m && m + " SSR en MLB", k && plural(k, "autre peut", "autres peuvent") + " passer MLB avec les copies en réserve"]; }
      },
      {
        cle: "entrainees", adr: "veterans", titre: { fr: "Vétérans", en: "Veterans" }, un: { fr: "vétéran", en: "veteran" }, base: "persos", dossier: "p/", libre: true,
        sous: function (p) { return p.t; },
        champs: [], sparks: true, tris: ["fort", "date", "fans", "st0", "st1", "st2", "st3", "st4", "nom"],
        force: function (e) { return e.score || 0; },
        quand: function (e) { return e.date; },        // la date en petit, en haut a droite
        corps: function (e, p, db, g, lang, opt) {
          return row("rang", tagRang(rang(e.score || 0, db)) + tag((e.score || 0).toLocaleString(lang === "en" ? "en" : "fr"))) + corpsRun(e, lang, opt && opt.sparks) + (opt && opt.sparks ? corpsSparks(e, db, g, lang, opt) :
            '<dl class="stats">' + arr(e.stats).map(function (v, i) { return '<div style="--c:' + teinte(STATS[i][0]) + '"><dt>' + STATS[i][1] + "</dt><dd>" + esc(v) + "</dd></div>"; }).join("") + "</dl>");
        },
        bilan: function (l, tot, lang, item, db) { var b = l.reduce(function (m, e) { return Math.max(m, e.score || 0); }, 0), t = count(l, function (e) { return e.transf; }); return lang === "en" ? [plural(l.length, "veteran", "veterans"), t && t + " of them transferred", b && "best rank " + rang(b, db)] : [plural(l.length, "vétéran", "vétérans"), t && "dont " + plural(t, "uma transférée", "umas transférées"), b && "meilleur rang " + rang(b, db)]; }
      }
    ] }
  };

  /* ---------- retrouver un perso dans la base ---------- */
  function indexe(db, cle) {
    db._i = db._i || {};
    if (!db._i[cle]) {
      var m = db._i[cle] = { id: {}, nom: {} };
      arr(db[cle]).forEach(function (p) { m.id[p.id] = p; [p.n + " " + (p.t || ""), p.n].forEach(function (k) { k = plain(k); if (!m.nom[k]) m.nom[k] = p; }); });
    }
    return db._i[cle];
  }
  function trouve(db, l, e) {
    var m = indexe(db, l.base || l.cle), id = db.alias && db.alias[e.id] || e.id;
    return m.id[id] || (has(e.id) ? null : m.nom[plain(e.name)]) || null;
  }
  function arme(db, a) { var m = indexe(db, "armes"); return m.id[a.id] || (has(a.id) ? null : m.nom[plain(a.name)]) || null; }

  /* ---------- l'adresse d'un perso : #jeu/nom, #jeu/cards/nom, #uma-musume/veterans/nom-ID ----------
     Un nom porte par plusieurs (les tenues d'une uma) prend aussi son titre, ou son numero si ca ne suffit pas.
     Le nom seul marche toujours : il mene a la premiere version. Un veteran a l'ID du jeu (num), ou sa date et son score. */
  function lisible(s) { return plain(s).replace(/[^a-z0-9 ]+/g, " ").trim().replace(/ +/g, "-"); }
  function adresses(db, l) {
    db._u = db._u || {}; if (db._u[l.cle]) return db._u[l.cle];
    var u = db._u[l.cle] = { de: {}, vers: {} }, n = {}, noms = arr(db[l.base || l.cle]).map(function (p) {
      var a = lisible(p.n), t = lisible(p.t);
      if (l.galerie) a = a.indexOf(t) === 0 ? a : t + "-" + a;                  // un skin : le perso, puis le skin
      var x = { id: p.id, l: [a, l.galerie || !t ? a : a + "-" + t] }; x.l.forEach(function (k, i) { if (!i || k !== a) n[k] = (n[k] || 0) + 1; }); return x;
    });
    noms.sort(function (a, b) { return a.id < b.id ? -1 : 1; }).forEach(function (x) {
      var k = x.l.filter(function (k) { return k && n[k] === 1; })[0] || (x.l[0] ? x.l[0] + "-" : "") + lisible(x.id);
      u.de[x.id] = k; [x.l[0], x.l[1], k].forEach(function (k) { if (k && !has(u.vers[k])) u.vers[k] = x.id; });
    });
    return u;
  }
  function adresse(db, l, e, p) { return l.libre ? lisible(p.n) + "-" + (e.num || [e.date, e.score].filter(Boolean).join("-")) : adresses(db, l).de[p.id]; }

  function image(g, l, p, e) { return pic(g, p.img || (e && l.image && l.image(p, e)) || l.dossier + p.id); }
  function fiche(g, l, e, p, db, lang, opt) {
    var c = l.filtre ? teinte(p[l.filtre]) : "var(--accent)", leg = e && l.legende ? l.legende(p, e, lang) : "", q = e && l.quand && l.quand(e), k = adresse(db, l, e, p), parti = e && e.transf, lien = esc((lang === "en" ? "Share the link to " : "Partager le lien de ") + p.n);
    return '<li class="fiche' + (l.carte ? " carte" : "") + (l.buste ? " buste" : "") + (e ? "" : " absent") + (parti ? " transf" : "") + (opt && k === opt.cible ? " cible" : "") + '" data-perso="' + esc(k) + '" style="--c:' + c + '"><div class="tete"' + (leg ? ' title="' + esc(leg) + '"' : "") + '><img alt="" loading="lazy" decoding="async" src="' + image(g, l, p, e) + '">' + (e && has(e.lv) ? '<span class="niv">' + (lang === "en" ? "Lv. " : "Niv. ") + esc(e.lv) + "</span>" : "") + (parti ? '<span class="niv" title="' + esc(tr(TRANSF.t, lang)) + '">' + esc(tr(TRANSF, lang)) + "</span>" : "") + "</div>" +
      '<div class="corps">' + (q ? '<time class="quand" datetime="' + esc(q) + '" title="' + (lang === "en" ? "Trained on " : "Entraînée le ") + esc(jour(q, lang)) + '">' + esc(jour(q, lang, true)) + "</time>" : "") + '<b class="nom">' + (e && e.fav ? '<i class="fav" title="' + (lang === "en" ? "Favourite" : "Favori") + '"></i>' : "") + esc(p.n) + '</b><small>' + esc(l.sous(p, lang) || "") + "</small>" + (e ? l.corps(e, p, db, g, lang, opt) : "") + "</div>" + (!opt ? "" : '<button type="button" class="partage" title="' + lien + '" aria-label="' + lien + '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.6 9l6.8-3.6M6.6 11l6.8 3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="4.8" cy="10" r="2.6"/><circle cx="15.2" cy="4.5" r="2.6"/><circle cx="15.2" cy="15.5" r="2.6"/></svg></button>') + "</li>";
  }

  /* ---------- chargement a la demande de la base d'un jeu ---------- */
  var attente = {};
  // Arknights : une ligne par skin, tiree de la liste des persos
  function prepare(g) {
    var db = window.DB[g]; if (g !== "arknights" || db.skins) return db;
    db.skins = []; arr(db.persos).forEach(function (p) { arr(p.skins).forEach(function (s) {
      if (s[3] === "e1") return;
      var n = typeof s[3] === "number", elite = !/^@/.test(s[0]);
      db.skins.push({ id: p.id + s[0], n: s[1] || p.n + (s[0] === "#2" ? " E2" : " E1"), t: p.n, r: p.r, img: s[2], cat: n ? "op" + Math.abs(s[3]) : s[3] || "event", est: n && s[3] < 0, brand: s[4] || "", date: s[5] || "", elite: elite });
    }); });
    return db;
  }
  function charge(g) {
    if (window.DB && window.DB[g]) return Promise.resolve(prepare(g));
    return attente[g] = attente[g] || new Promise(function (ok, non) {
      var s = document.createElement("script"); s.src = "home/db/" + g + ".js" + (document.documentElement.dataset.v ? "?v=" + document.documentElement.dataset.v : "");
      s.onload = function () { ok(prepare(g)); }; s.onerror = function () { delete attente[g]; s.remove(); non(); }; document.head.appendChild(s);
    });
  }
  function donnees(g) { return (window.COLLECTION || {})[g] || {}; }
  // ce qui est dans la collection, plus ce qui s'en deduit
  function possede(g, l) { var r = arr(donnees(g)[l.cle]), vu = {}; if (!l.auto) return r; return r.concat(l.auto(donnees(g))).filter(function (e) { return vu[e.id] ? false : vu[e.id] = true; }); }
  function listes(g) { return J[g] ? J[g].listes.filter(function (l) { return possede(g, l).length; }) : []; }
  function sortis(db, l, global) { return arr(db[l.base || l.cle]).filter(function (p) { return !global || p.gl !== 0; }); }

  /* ---------- l'album, dans le panneau "Plus d'infos" ---------- */
  var U = {
    cherche: { fr: "Chercher un nom", en: "Search a name" }, court: { fr: "Chercher", en: "Search" }, tous: { fr: "Tous", en: "All" }, trier: { fr: "Trier par", en: "Sort by" },
    fort: { fr: "Les plus forts", en: "Strongest" }, nom: { fr: "Nom", en: "Name" }, lv: { fr: "Niveau", en: "Level" },
    rarete: { fr: "Rareté", en: "Rarity" }, ue: { fr: "UE et étoiles", en: "UE and stars" }, bond: { fr: "Affinité", en: "Affinity" }, favoris: { fr: "Favoris", en: "Favourites" },
    affiche: { fr: "Afficher", en: "Show" }, stats: { fr: "Stats", en: "Stats" }, sparks: { fr: "Sparks", en: "Sparks" }, bleus: { fr: "Étoiles bleues", en: "Blue stars" },
    max: { fr: "Niveau max possible", en: "Highest possible level" }, prix: { fr: "Prix", en: "Price" }, perso: { fr: "Perso", en: "Operator" }, sortie: { fr: "Date de sortie", en: "Release date" }, chercheSkin: { fr: "Perso ou skin", en: "Operator or skin" },
    rating: { fr: "Rating", en: "Rating" }, date: { fr: "Date d'obtention", en: "Date trained" }, fans: { fr: "Fans", en: "Fans" }, parent: { fr: "Meilleur parent", en: "Best parent" }, parentAide: { fr: "Meilleur parent pour", en: "Best parent for" }, nImporte: { fr: "N'importe quelle uma", en: "Any uma" }, chercheUma: { fr: "Chercher une uma", en: "Search an uma" },
    tiennes: { fr: "Tes umas", en: "Owned umas" }, autresUmas: { fr: "Les autres", en: "The others" }, enlever: { fr: "Enlever l'uma choisie", en: "Clear the chosen uma" }, aff: { fr: "Affinité", en: "Affinity" }, chance: { fr: "Chance de S", en: "Chance of S" },
    t: { fr: "Terrain", en: "Surface" }, d: { fr: "Distance", en: "Distance" }, s: { fr: "Style", en: "Style" }, stat: { fr: "Stat", en: "Stat" },
    calcul: { fr: "Comment c'est noté ?", en: "How is this scored?" },
    calculTexte: {
      fr: "Les points estiment ce que l'uma et ses deux parents apportent en moyenne, avec les chances du jeu pour chaque étoile. L'ordre suit les guides des joueurs : les aptitudes d'abord (distance, puis terrain, puis style), ensuite les skills voulus pour cette course, le skill unique, et les stats en dernier. Un skill indispensable vaut 26 points s'il passe à coup sûr, un très utile 14, un utile 6, les autres presque rien. Un skill réservé à un autre terrain, une autre distance ou un autre style compte zéro. Si tu choisis une uma, les points utilisent sa vraie affinité avec chaque parent : les valeurs du serveur Global, plus 3 points par course G1 gagnée en commun. Une aptitude déjà en A ne compte plus que pour sa chance de passer en S : 40 points pour la distance, 26 pour le terrain, 7 pour le style. Un skill qu'elle apprend déjà seule compte moitié moins. L'affinité entre tes deux parents n'est pas comptée, elle dépend du deuxième que tu prends. « Sprint S 11 % » est la chance d'avoir S dans la distance avec elle seule : ton deuxième parent l'augmente encore. Le tri « Chance de S » range par ce chiffre.",
      en: "Points estimate what the uma and her two parents bring on average, using the game's odds for each star. The order follows player guides: aptitudes first (distance, then surface, then style), then the skills wanted for this race, the unique skill, and stats last. A must-have skill is worth 26 points if it is sure to pass, a very useful one 14, a useful one 6, the rest almost nothing. A skill tied to another surface, distance or style counts for nothing. If you pick an uma, points use her real affinity with each parent: the Global server values, plus 3 points for each G1 race won by both. An aptitude already at A only counts for its chance to reach S: 40 points for distance, 26 for surface, 7 for style. A skill she already learns herself counts half. Affinity between the two parents is not included, since it depends on the second one you pick. \"Sprint S 11%\" is the chance to reach S in the distance with her alone: your second parent raises it further. The \"Chance of S\" sort ranks by that number."
    },
    cm: { fr: "Sans course précise", en: "No specific race" }, cmNom: { fr: "Course", en: "Race" }, guides: { fr: "Guides suivis : ", en: "Guides followed: " },
    veulent: { fr: "Ce que les joueurs veulent", en: "What players want" }, cle3: { fr: "Indispensable", en: "Must-have" }, cle2: { fr: "Très utile", en: "Very useful" }, unique: { fr: "Unique", en: "Unique" },
    parStyle: { fr: "Choisis un style pour voir aussi les skills de ce style.", en: "Pick a style to also see the skills for that style." }, combien: { fr: "Le chiffre dit combien de tes umas l'ont, elle ou ses parents.", en: "The number is how many of these umas have it, herself or through her parents." },
    chercheSpark: { fr: "Nom, ou « speed 9 »", en: "Name, or \"speed 9\"" }, autreSpark: { fr: "Autre spark", en: "Other spark" },
    manque: { fr: "Seulement ceux qui me manquent", en: "Only the ones I'm missing" }, rien: { fr: "Aucun résultat pour cette recherche.", en: "Nothing matches this search." },
    panne: { fr: "La liste n'a pas pu se charger. Réessaie dans un instant.", en: "The list could not load. Try again in a moment." }, charge: { fr: "Chargement…", en: "Loading…" },
    source: { fr: "Données et images : ", en: "Data and images: " }
  };
  /* hote : { cible: ce qui suit le jeu dans l'adresse, adresse(suite, nom), partage(suite, nom), perdu() } */
  function monte(box, g, lang, global, hote) {
    hote = Object.assign({ cible: [], adresse: function () {}, partage: function () {}, perdu: function () {} }, hote);
    var L = listes(g), cur = L[0], q = "", f = "", tri = "", manque = false, avant = "", vue = "stats", sp = "", but = {}, connus = [], db, vise = -1, cible = "";
    var T = function (k) { return esc(tr(U[k], lang)); };
    box.innerHTML = '<p class="album-info">' + T("charge") + "</p>";
    return charge(g).then(function (d) { db = d; depart(); var k = arrive(hote.cible); cadre(); if (k) montre(k, true); else if (k === null) hote.perdu(); }, function () { box.innerHTML = '<p class="album-info">' + T("panne") + "</p>"; });

    function depart() { var c = arr((db.voulus || {}).cm)[0]; but = c ? { cm: c.id, t: c.t, d: c.d } : {}; }
    /* un lien vers un perso : ouvre sa liste. Renvoie sa cle, "" si le lien n'en donne pas, null s'il n'est plus la */
    function arrive(a) {
      a = arr(a).slice(); var l = L.filter(function (l) { return l.adr && l.adr === a[0]; })[0]; if (l) { cur = l; a.shift(); }
      var k = a[0], mien = function (f) { return miens().filter(f)[0]; }, x; if (!k) return "";
      if (cur.libre) {
        if (a[1] === "sparks" && mien(function (x) { return x.e.sparks; })) vue = "sparks";
        var n = +(k.match(/(\d+)$/) || [])[1];
        x = mien(function (x) { return adresse(db, cur, x.e, x.p) === k; }) || mien(function (x) { return n && x.e.num === n; });
        return x ? adresse(db, cur, x.e, x.p) : null;
      }
      var u = adresses(db, cur), id = u.vers[k]; if (!has(id)) return null;
      if (!mien(function (x) { return x.p.id === id; })) { if (!absents().some(function (p) { return p.id === id; })) return null; manque = true; }
      return u.de[id];
    }
    /* entoure une fiche et met son nom dans l'adresse de la page ; "" pour ne plus rien montrer */
    function montre(k, va) {
      cible = k; var F = null;
      Array.prototype.forEach.call(box.querySelectorAll(".fiches .fiche"), function (f) { var o = !!k && f.dataset.perso === k; f.classList.toggle("cible", o); if (o) F = f; });
      ecrit(); if (F && va) centre(F);
      return F;
    }
    function suite() { return cible ? [cur.adr, cible, sparks() && "sparks"].filter(Boolean) : []; }
    function ecrit() { var f = cible && box.querySelector(".fiche.cible .nom"); hote.adresse(suite(), f ? f.textContent : ""); }
    // les fiches hors ecran n'ont pas encore leur vraie hauteur : on revise jusqu'a ce que plus rien ne bouge
    function centre(f) {
      var n = 0, y = null; (function pas() {
        if (!f.isConnected || n++ > 60) return;
        f.scrollIntoView({ block: f.offsetHeight > window.innerHeight * .7 ? "start" : "center" });
        var t = f.getBoundingClientRect().top; if (n > 10 && Math.abs(t - y) < 1) return; y = t; requestAnimationFrame(pas);
      })();
    }
    function miens() { return possede(g, cur).map(function (e) { return { e: e, p: trouve(db, cur, e) }; }).filter(function (x) { return x.p; }); }
    function sparks() { return !!cur.sparks && vue !== "stats"; }
    function parents() { return !!cur.sparks && vue === "parent"; }
    function cadre() {
      box.innerHTML = '<p class="bilan" aria-live="polite"></p><div class="outils">' +
        (L.length > 1 ? '<div class="onglets" role="group">' + L.map(function (l, i) { return '<button type="button" data-liste="' + i + '">' + esc(tr(l.titre, lang)) + "</button>"; }).join("") + "</div>" : "") +
        '<div class="bascule" role="group" aria-label="' + T("affiche") + '"><button type="button" data-vue="stats">' + T("stats") + '</button><button type="button" data-vue="sparks">' + T("sparks") + '</button><button type="button" data-vue="parent">' + T("parent") + "</button></div>" +
        '<label class="cherche"><span>' + T("cherche") + '</span><input type="search" autocomplete="off" spellcheck="false"></label>' +
        '<label class="tri"><span>' + T("trier") + "</span><select></select></label>" +
        '<div class="filtres" role="group"></div>' +
        '<label class="tri autre-spark"><span>' + T("autreSpark") + "</span><select></select></label>" +
        '<div class="qui"><span>' + T("parentAide") + '</span><button type="button" class="qui-b" aria-haspopup="listbox" aria-expanded="false"></button><button type="button" class="qui-x" title="' + T("enlever") + '" aria-label="' + T("enlever") + '"></button>' +
        '<div class="qui-liste" hidden><input type="search" role="combobox" aria-expanded="true" aria-controls="qui-umas" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="' + T("chercheUma") + '" aria-label="' + T("chercheUma") + '"><ul id="qui-umas" role="listbox" tabindex="-1" aria-label="' + T("chercheUma") + '"></ul></div></div>' +
        '<div class="buts" role="group" aria-label="' + T("parentAide") + '"></div>' +
        '<label class="manque"><input type="checkbox"><i></i><span></span></label></div>' +
        '<p class="eleve" aria-live="polite" hidden></p><details class="calcul veut"' + (window.innerWidth > 700 ? " open" : "") + "><summary></summary><div></div></details>" +
        '<details class="calcul"><summary>' + T("calcul") + "</summary><p>" + T("calculTexte") + "</p>" + (db.voulus ? "<p>" + T("guides") + db.voulus.src.map(function (s) { return '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + "</a>"; }).join(", ") + " (" + esc(jour(db.voulus.maj, lang)) + ").</p>" : "") + "</details>" +
        '<ul class="fiches"></ul><p class="album-pied">' + T("source") + '<a href="' + esc(db.src[1]) + '" target="_blank" rel="noopener">' + esc(db.src[0]) + "</a>.</p>";
      box.querySelector(".cherche input").oninput = function () { q = plain(this.value); peint(); };
      box.querySelector(".tri select").onchange = function () { tri = this.value; peint(); };
      box.querySelector(".autre-spark select").onchange = function () { choisit(this.value); };
      box.querySelector(".buts").onchange = function (e) { 
        var n = e.target.name; but[n] = e.target.value; tri = "parent";
        var c = course(db, but); if (n === "cm") { but.t = c ? c.t : ""; but.d = c ? c.d : ""; } else if (c && (but.t !== c.t || but.d !== c.d)) but.cm = "";
        outils(); peint();
      };
      box.querySelector(".manque input").onchange = function () { manque = this.checked; if (manque) avant = tri; else tri = avant; outils(); peint(); };
      box.querySelector(".outils").onclick = function (e) {
        var b = e.target.closest("button"); if (!b || b.closest(".qui")) return;
        if (b.dataset.liste) { cur = L[+b.dataset.liste]; f = ""; tri = avant = ""; sp = ""; cible = ""; ecrit(); outils(); }
        else if (b.dataset.vue) { vue = b.dataset.vue; tri = ""; sp = ""; ecrit(); outils(); }
        else if (b.dataset.sp !== undefined) return choisit(b.dataset.sp);
        else if (b.dataset.f !== undefined) f = b.dataset.f;
        peint();
      };
      // un clic sur une fiche la montre, un deuxieme la relache ; le bouton donne son lien
      box.querySelector(".fiches").onclick = function (e) {
        var F = e.target.closest("[data-perso]"), b = e.target.closest(".partage"); if (!F || !b && (e.target.closest("a, button, details") || String(window.getSelection()))) return;
        montre(b || F.dataset.perso !== cible ? F.dataset.perso : "");
        if (b) hote.partage(suite(), F.querySelector(".nom").textContent);
      };
      box.querySelector(".manque input").checked = manque;
      choix(); outils(); peint();
    }
    /* ---------- le choix de l'uma a entrainer : un bouton, une recherche et la liste ---------- */
    function choix() {
      var Q = box.querySelector(".qui"), B = Q.querySelector(".qui-b"), P = Q.querySelector(".qui-liste"), I = P.querySelector("input"), U1 = P.querySelector("ul");
      var ouvre = function (o) { if (P.hidden === !o) return; P.hidden = !o; B.setAttribute("aria-expanded", String(o)); if (o) { I.value = ""; liste(); I.focus({ preventScroll: true }); P.scrollIntoView({ block: "nearest" }); } };
      var prend = function (id) { ouvre(false); pour(id); B.focus({ preventScroll: true }); };
      var marque = function (n) {
        var l = U1.querySelectorAll("[data-uma]"); vise = l.length ? (n + l.length) % l.length : -1;
        Array.prototype.forEach.call(l, function (x, i) { x.classList.toggle("vise", i === vise); });
        if (l[vise]) { l[vise].scrollIntoView({ block: "nearest" }); I.setAttribute("aria-activedescendant", l[vise].id); } else I.removeAttribute("aria-activedescendant");
      };
      function liste() {
        var m = plain(I.value), eus = {}, def = L.filter(function (l) { return l.cle === "persos"; })[0];
        possede(g, def).forEach(function (e) { var p = trouve(db, def, e); if (p) eus[p.id] = 1; });
        var tout = sortis(db, def, global).filter(function (p) { return p.ap && (!m || nomme(p, m)); });
        U1.innerHTML = [["tiennes", tout.filter(function (p) { return eus[p.id]; })], ["autresUmas", tout.filter(function (p) { return !eus[p.id]; })]].map(function (x) {
          return x[1].length ? '<li class="g" role="presentation">' + T(x[0]) + "</li>" + x[1].map(function (p) {
            return '<li role="option" id="qui-' + p.id + '" data-uma="' + p.id + '" aria-selected="' + (p.id === but.uma) + '"><img alt="" loading="lazy" decoding="async" src="' + pic(g, "p/" + p.id) + '"><span><b>' + esc(p.n) + "</b><small>" + esc(p.t || "") + "</small></span></li>";
          }).join("") : "";
        }).join("") || '<li class="g" role="presentation">' + T("rien") + "</li>";
        U1.scrollTop = 0; marque(0);
      }
      B.onclick = function () { ouvre(P.hidden); };
      Q.querySelector(".qui-x").onclick = function () { prend(""); };
      I.oninput = liste;
      I.onkeydown = function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") marque(vise + (e.key === "ArrowDown" ? 1 : -1));
        else if (e.key === "Enter") { var l = U1.querySelectorAll("[data-uma]")[vise]; if (l) prend(+l.dataset.uma); }
        else return;
        e.preventDefault();
      };
      Q.onkeydown = function (e) { if (e.key === "Escape" && !P.hidden) { e.preventDefault(); e.stopPropagation(); ouvre(false); B.focus({ preventScroll: true }); } };
      U1.onclick = function (e) { var l = e.target.closest("[data-uma]"); if (l) prend(+l.dataset.uma); };
      Q.addEventListener("focusout", function (e) { if (!Q.contains(e.relatedTarget)) ouvre(false); });
    }
    // une uma choisie regle le terrain, la distance et le style ; la course reste si elle lui va
    function pour(id) {
      var p = id && indexe(db, "persos").id[id];
      if (!p) depart();
      else { var c = course(db, but); but = { uma: p.id, t: String(p.po[0]), d: String(p.po[1]), s: String(p.po[2]), cm: but.cm }; if (!c || c.t !== but.t || c.d !== but.d) but.cm = ""; }
      tri = "parent"; outils(); peint();
    }
    // un spark choisi met en tete celles qui en ont le plus
    function choisit(k) { sp = k; tri = "spark"; outils(); peint(); }

    /* ---------- les tris : v = du plus grand au plus petit, puis par nom ; g = le titre de groupe ---------- */
    function regleTri(k) {
      var fav = function (x) { return x.e.fav ? 1 : 0; }, r = function (x) { return cur.rar(x.p); };
      if (/^st\d$/.test(k)) return { v: function (x) { return [arr(x.e.stats)[+k[2]] || 0]; } };
      if (k === "nom") return { v: function () { return []; }, s: function (x) { return x.p.n; } };
      if (k === "date") return { v: function (x) { return [+String(x.e.date || "").replace(/-/g, "") || 0, x.e.score || 0]; }, g: function (x) { return x.e.date ? mois(x.e.date, lang) : lang === "en" ? "No date" : "Sans date"; } };
      if (k === "fans") return { v: function (x) { return [x.e.fans || 0, x.e.score || 0]; } };
      if (k === "max") return { v: function (x) { return [nivMax(x.p, lbPeut(x.e)), cur.force(x.e, x.p)]; }, g: function (x) { return (lang === "en" ? "Max Lv. " : "Niv. max ") + nivMax(x.p, lbPeut(x.e)); } };
      if (k === "perso") return { v: function () { return []; } };
      if (k === "prix") return { v: function (x) { return [PRIX.indexOf(x.p.cat)]; }, g: function (x) { return nom(x.p.cat, lang); } };
      if (k === "sortie") return { v: function (x) { return [+x.p.date.replace(/-/g, "") || 0]; }, g: function (x) { return x.p.date.slice(0, 4) || (lang === "en" ? "Elite skins" : "Skins d'élite"); } };
      if (k === "parent") {
        // d'abord celles qui ont toutes les aptitudes demandees
        var E = eleve(db, but), A = BUTS.map(function (b) { return but[b[0]]; }).filter(Boolean).filter(function (k) { return !E || aptitude(E, k) < 6; }), a = function (x) { var l = lignee(x.e, db); return count(A, function (i) { return etoiles(l, i) > 0; }); }, en = lang === "en";
        return { v: function (x) { return [a(x), Math.round(parent(x.e, db, but).total), x.e.score || 0]; }, g: A.length && function (x) {
          var n = a(x), noms = A.map(function (i) { return spark(db, i).n; }).join(" + ");
          return n === A.length ? noms : !n ? (en ? "Without " : "Sans ") + noms : en ? plural(A.length - n, "aptitude missing", "aptitudes missing") : "Il manque " + plural(A.length - n, "aptitude", "aptitudes");
        } };
      }
      if (k === "aff") return { v: function (x) { return [affinite(x.e, db, eleve(db, but)).t, Math.round(parent(x.e, db, but).total)]; } };
      if (k === "chance") return { v: function (x) { return [chanceS(x.e, db, eleve(db, but), but.d), Math.round(parent(x.e, db, but).total)]; } };
      if (k === "spark") {
        var mis = cherches().ks;
        return mis.length
          ? { v: function (x) { var l = lignee(x.e, db); return [meilleur(l, mis), Math.max.apply(null, mis.map(function (m) { return l.reduce(function (n, s) { return s.k === m ? s.qui[0] : n; }, 0); })), famille(l, "b"), x.e.score || 0]; }, g: function (x) { return meilleur(lignee(x.e, db), mis) + "★" + (mis.length === 1 ? " " + spark(db, mis[0]).n : ""); } }
          : { v: function (x) { var l = lignee(x.e, db); return [famille(l, "b"), famille(l, "p"), x.e.score || 0]; } };
      }
      var o = {
        rarete: { v: function (x) { return [r(x)[0]]; }, g: function (x) { return r(x)[1]; } },
        ue: { v: function (x) { return [x.e.ue || 0, x.e.star || 0, r(x)[0]]; }, g: function (x) { return x.e.ue > 0 ? "UE " + x.e.ue + "★" : (x.e.star || 0) + "★"; } },
        bond: { v: function (x) { return [x.e.bond || 0]; } },
        lv: { v: function (x) { return [x.e.lv || 0, cur.force(x.e, x.p)]; } },
        fort: { v: function (x) { return [cur.force(x.e, x.p)]; } }
      }[k];
      // les favoris restent en tete, dans leur propre groupe
      return { v: function (x) { return [fav(x)].concat(o.v(x)); }, g: o.g && function (x) { return fav(x) ? tr(U.favoris, lang) : o.g(x); } };
    }
    function meilleur(l, mis) { return Math.max.apply(null, mis.map(function (k) { return etoiles(l, k); })); }
    function nomTri(k) {
      if (/^st\d$/.test(k)) return nom(STATS[+k[2]][0], lang);
      if (k === "chance") return tr(U.chance, lang).replace(/S$/, spark(db, but.d).n + " S");
      if (k === "spark") return sp ? (lang === "en" ? spark(db, sp).n + " stars" : "Étoiles en " + spark(db, sp).n) : tr(U.bleus, lang);
      return tr(U[k === "fort" && cur.sparks ? "rating" : k], lang);
    }

    /* ---------- "speed 9" : un spark et son minimum d'etoiles ; sinon un nom d'uma ---------- */
    function cherches() {
      if (!sparks()) return { ks: [] };
      if (sp) return { ks: [sp] };
      var m = q.match(/(?:^| )(\d)(?: |$)/), mot = q.replace(/(?:^| )\d(?= |$)/, " ").replace(/\b(sparks?|stars?|etoiles?)\b/g, " ").replace(/ +/g, " ").trim(), min = m ? +m[1] : 0;
      if (!mot) return min ? { ks: connus.filter(function (s) { return s.f === "b"; }).map(function (s) { return s.k; }), min: min } : { ks: [] };
      var ks = connus.filter(function (s) { return plain(s.n) === mot; });
      if (!ks.length && (min || !miens().some(function (x) { return nomme(x.p, mot); }))) ks = connus.filter(function (s) { return (" " + plain(s.n)).indexOf(" " + mot) >= 0; });
      return { ks: ks.map(function (s) { return s.k; }), min: min || 1, mot: min ? "" : mot };
    }
    function nomme(p, mot) { return plain([p.n, p.t, p.sc, p.jp, p.brand].join(" ")).indexOf(mot) >= 0; }

    function outils() {
      var mine = miens(), dispo = [], S = sparks(), $ = function (s) { return box.querySelector(s); };
      if (parents()) mine = mine.filter(encoreLa);        // une uma transferee ne peut plus etre parent
      if (cur.filtre) mine.forEach(function (x) { var v = x.p[cur.filtre]; if (v && dispo.indexOf(v) < 0) dispo.push(v); });
      dispo.sort(function (a, b) { var o = Object.keys(N); return o.indexOf(a) - o.indexOf(b); });
      connus = [];
      if (cur.sparks) { var m = {}; mine.forEach(function (x) { lignee(x.e, db).forEach(function (s) { if (!m[s.k]) connus.push(m[s.k] = { k: s.k, n: s.n, f: s.f, max: 0 }); m[s.k].max = Math.max(m[s.k].max, s.t); }); }); }
      $(".bascule").hidden = !connus.length;
      Array.prototype.forEach.call(box.querySelectorAll(".qui, .buts, .calcul"), function (x) { x.hidden = !parents(); });
      var E = parents() && eleve(db, but); $(".qui-x").hidden = !E; $(".eleve").hidden = !E;
      $(".qui-b").innerHTML = E ? '<img alt="" src="' + pic(g, "p/" + E.id) + '"><span><b>' + esc(E.n) + "</b><small>" + esc(E.t || "") + "</small></span>" : "<span><b>" + T("nImporte") + "</b></span>";
      if (E) $(".eleve").innerHTML = resume(E, mine);
      if (parents()) veut();
      if (parents()) $(".buts").innerHTML = (db.voulus ? '<select name="cm" aria-label="' + T("cmNom") + '"' + (but.cm ? ' class="mis"' : "") + '><option value="">' + T("cm") + "</option>" + db.voulus.cm.map(function (c) { return '<option value="' + c.id + '"' + (c.id === but.cm ? " selected" : "") + ">" + esc(c.nom + ", " + c.ou) + "</option>"; }).join("") + "</select>" : "") + [["t", ["11", "12"]], ["d", ["31", "32", "33", "34"]], ["s", ["21", "22", "23", "24"]], ["stat", ["1", "2", "3", "4", "5"]]].map(function (b) {
        return '<select name="' + b[0] + '" aria-label="' + T(b[0]) + '"' + (but[b[0]] ? ' class="mis"' : "") + '><option value="">' + T(b[0]) + "</option>" + b[1].map(function (k) { return '<option value="' + k + '"' + (but[b[0]] === k ? " selected" : "") + ">" + esc(spark(db, k).n) + "</option>"; }).join("") + "</select>";
      }).join("");
      $(".filtres").innerHTML = parents() ? "" : S ? [""].concat(connus.filter(function (s) { return s.f === "b"; }).map(function (s) { return s.k; }).sort()).map(function (k) {
        return '<button type="button" data-sp="' + k + '"' + (k ? ' style="--c:' + teinte(STATS[k - 1] && STATS[k - 1][0]) + '"' : "") + ">" + (k ? "<i></i>" + esc(spark(db, k).n) : T("tous")) + "</button>";
      }).join("") : dispo.length > 1 ? [""].concat(dispo).map(function (v) { return '<button type="button" data-f="' + esc(v) + '"' + (v ? ' style="--c:' + teinte(v) + '"' : "") + ">" + (v ? "<i></i>" + esc(nom(v, lang)) : T("tous")) + "</button>"; }).join("") : "";
      $(".autre-spark").hidden = !S || parents();
      if (S) $(".autre-spark select").innerHTML = '<option value="">' + T("autreSpark") + "</option>" + Object.keys(FAMILLE).filter(function (k) { return k !== "b"; }).map(function (k) {
        var l = connus.filter(function (s) { return s.f === k; }).sort(function (a, b) { return k === "p" ? a.k - b.k : a.n.localeCompare(b.n); });
        return l.length ? '<optgroup label="' + esc(tr(FAMILLE[k][1], lang)) + '">' + l.map(function (s) { return '<option value="' + s.k + '"' + (s.k === sp ? " selected" : "") + ">" + esc(s.n) + " (max " + s.max + "★)</option>"; }).join("") + "</optgroup>" : "";
      }).join("");
      var libres = cur.libre ? [] : absents(), o = parents() ? ["parent"].concat(E && but.d ? ["chance"] : [], E ? ["aff"] : [], ["fort", "nom"]) : S ? ["spark", "fort", "date", "fans", "nom"] : manque && !cur.libre && !cur.galerie ? ["rarete", "nom"] : cur.tris; if (o.indexOf(tri) < 0) tri = o[0];
      $(".tri select").innerHTML = o.map(function (k) { return '<option value="' + k + '"' + (k === tri ? " selected" : "") + ">" + esc(nomTri(k)) + "</option>"; }).join("");
      $(".manque").hidden = !libres.length; $(".manque span").textContent = tr(U.manque, lang) + " (" + libres.length + ")";
      $(".cherche input").placeholder = tr(U[S ? "chercheSpark" : cur.galerie ? "chercheSkin" : "court"], lang);
      $(".fiches").classList.toggle("larges", S); $(".fiches").classList.toggle("galerie", !!cur.galerie);
    }
    /* l'uma choisie en une phrase : ses aptitudes pour ce qu'on cherche, sa croissance, et celles qui ne peuvent pas etre ses parents */
    function resume(p, mine) {
      var en = lang === "en", et = function (l) { return l.length > 1 ? l.slice(0, -1).join(", ") + (en ? " and " : " et ") + l[l.length - 1] : l[0]; }, dp = en ? ": " : " : ";
      var ap = BUTS.map(function (b) { return but[b[0]]; }).filter(Boolean).map(function (k) { return esc(spark(db, k).n) + " <b>" + LETTRES[aptitude(p, k)] + "</b>"; });
      var cr = p.cr.map(function (v, i) { return v ? spark(db, i + 1).n + " +" + v + (en ? "%" : " %") : ""; }).filter(Boolean), n = count(mine, function (x) { return chara(x.p.id) === chara(p.id); });
      return "<b>" + esc(p.n) + "</b>" + dp + ap.join(", ") + "." + (cr.length ? " " + (en ? "Grows faster in " : "Elle progresse plus vite en ") + esc(et(cr)) + "." : "") +
        (n ? " " + (en ? plural(n, "veteran " + p.n + " is", "veteran " + p.n + " are") + " hidden: an uma cannot be her own parent." : plural(n, "vétéran " + esc(p.n) + " est caché", "vétérans " + esc(p.n) + " sont cachés") + " : une uma ne peut pas être son propre parent.") : "");
    }
    /* la liste des skills voulus pour ce qui est choisi, avec le nombre d'umas qui l'ont */
    function veut() {
      var c = course(db, but), noms = {}, mine = miens().filter(encoreLa), b = box.querySelector(".veut"), t = [c ? c.nom + ", " + c.ou + (c.quand ? " (" + tr(c.quand, lang) + ")" : "") : ""].concat(["t", "d", "s"].filter(function (k) { return but[k] && (!c || k === "s"); }).map(function (k) { return spark(db, but[k]).n; })).filter(Boolean).join(" + ");
      Object.keys(Object.assign({}, (db.voulus || {}).s, c && c.s)).forEach(function (k) {
        var w = voulu(k, db, but), s = spark(db, k), n = s.n.replace(/ [○◎]$| \+$/, "").replace("Spirit: ", "Spirit "); if (w.n < 2 || !w.sur) return;
        var o = noms[n] = noms[n] || { n: s.n.replace(/ [○◎]$| \+$/, ""), f: s.f, w: w.n, ks: [] }; o.ks.push(k);
      });
      var liste = Object.keys(noms).map(function (n) { var o = noms[n]; o.c = count(mine, function (x) { return lignee(x.e, db).some(function (s) { return o.ks.indexOf(s.k) >= 0; }); }); return o; }).sort(function (a, b) { return (b.f === "u") - (a.f === "u") || b.c - a.c || a.n.localeCompare(b.n); });
      b.querySelector("summary").textContent = tr(U.veulent, lang) + (t ? (lang === "en" ? ": " : " : ") + t : "");
      b.querySelector("div").innerHTML = [3, 2].map(function (n) {
        var l = liste.filter(function (o) { return o.w === n; });
        return l.length ? "<h4>" + T("cle" + n) + '</h4><p class="puces">' + l.map(function (o) { return '<span class="spark ' + (o.f === "u" ? "vert" : n > 2 ? "cle" : "utile") + (o.c ? "" : " zero") + '">' + esc(o.n) + " <b>" + o.c + "</b></span>"; }).join("") + "</p>" : "";
      }).join("") + "<p>" + T("combien") + (but.s ? "" : " " + T("parStyle")) + "</p>";
    }
    function absents() { var eus = {}; miens().forEach(function (x) { eus[x.p.id] = 1; }); return sortis(db, cur, global).filter(function (p) { return !eus[p.id]; }); }
    function peint() {
      var mine = miens(), S = sparks(), seuls = manque && !cur.libre, c = cherches(), R = regleTri(tri);
      var tot = sortis(db, cur, global).length + (global ? count(mine, function (x) { return x.p.gl === 0; }) : 0);
      box.querySelector(".bilan").textContent = cur.bilan(mine.map(function (x) { return x.e; }), tot, lang, function (e) { return trouve(db, cur, e); }, db).filter(Boolean).join(", ") + ".";
      var E = parents() && eleve(db, but);
      var l = (seuls ? absents().map(function (p) { return { e: {}, p: p }; }) : mine).filter(function (x) {
        if (f && x.p[cur.filtre] !== f) return false;
        if (!S) return !q || nomme(x.p, q);
        if (parents() && !encoreLa(x) || E && chara(x.p.id) === chara(E.id)) return false;
        if (parents() && but.stat && !estUne(lignee(x.e, db), but.stat)) return false;
        if (c.ks.length && meilleur(lignee(x.e, db), c.ks) >= (c.min || 1)) return !sp || !q || nomme(x.p, q);
        return !sp && (!q || !!c.mot && nomme(x.p, c.mot));
      });
      l.forEach(function (x) { x.v = R.v(x); });
      l.sort(function (a, b) {
        for (var i = 0; i < a.v.length; i++) if (a.v[i] !== b.v[i]) return b.v[i] - a.v[i];
        var s = R.s || (cur.ordre ? function (x) { return cur.ordre(x.p); } : function (x) { return x.p.n; });
        return s(a).localeCompare(s(b)) || a.p.n.localeCompare(b.p.n) || String(a.p.t || "").localeCompare(b.p.t || "") || (b.e.score || 0) - (a.e.score || 0);
      });
      var titres = R.g ? l.map(R.g) : [], n = {}; titres.forEach(function (t) { n[t] = (n[t] || 0) + 1; });
      var opt = { sparks: S, cible: cible, but: parents() ? but : null, mis: c.ks.length < 6 ? c.ks : [], lignes: 0 };
      if (S) l.forEach(function (x) { var t = lignes(x.e, db, opt); opt.lignes = Math.max(opt.lignes, t.haut.length + t.bas.length); });
      var html = l.map(function (x, i) {
        return (R.g && titres[i] !== titres[i - 1] ? '<li class="groupe"><h3>' + esc(titres[i]) + "</h3><span>" + n[titres[i]] + "</span></li>" : "") + fiche(g, cur, seuls ? null : x.e, x.p, db, lang, opt);
      });
      box.querySelector(".fiches").innerHTML = html.join("") || '<li class="album-info">' + T("rien") + "</li>";
      var presse = function (a, v) { Array.prototype.forEach.call(box.querySelectorAll("[data-" + a + "]"), function (b) { b.setAttribute("aria-pressed", b.dataset[a] === v); }); };
      presse("liste", String(L.indexOf(cur))); presse("f", f); presse("vue", vue); presse("sp", sp);
    }
  }
  function jour(s, lang, court) { var d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", !court ? { day: "numeric", month: "long", year: "numeric" } : lang === "en" ? { day: "numeric", month: "short", year: "numeric" } : { day: "2-digit", month: "2-digit", year: "numeric" }); }
  function mois(s, lang) { var d = new Date(s + "T12:00:00"), t = isNaN(d) ? s : d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { month: "long", year: "numeric" }); return t.charAt(0).toUpperCase() + t.slice(1); }

  return { jeux: J, monte: monte, listes: listes, donnees: donnees, charge: charge, trouve: trouve, arme: arme, fiche: fiche, image: image, tenue: tenue, prix: PRIX, nomTenue: nomTenue, jour: jour, plain: plain, nom: nom, teinte: teinte, esc: esc, pic: pic,
    possede: possede, sortis: sortis, adresse: adresse, lignee: lignee, rang: rang, lbPeut: lbPeut, nivMax: nivMax, run: RUN };   // pour atelier/apercus.js
})();
