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
  function gems(n, max, label) {
    var s = ""; for (var i = 0; i < max; i++) s += "<i" + (i < n ? ' class="on"' : "") + "></i>";
    return '<span class="gems" role="img" aria-label="' + esc(label) + '">' + s + "</span>";
  }
  function icon(game, name, text, title, max) {
    return '<span class="ic' + (max ? " max" : "") + '" title="' + esc(title) + '">' + (name ? '<img alt="" loading="lazy" src="' + pic(game, name) + '">' : "") + "<b>" + esc(text) + "</b></span>";
  }
  function row(cls, html) { return html ? '<div class="ligne ' + cls + '">' + html + "</div>" : ""; }
  function tag(text, cls) { return '<span class="puce ' + (cls || "") + '">' + esc(text) + "</span>"; }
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
  /* mis : les sparks cherches, montres en premier */
  function corpsSparks(e, db, g, lang, mis) {
    var l = lignee(e, db), en = lang === "en"; mis = arr(mis);
    if (!l.length) return '<p class="sans">' + (en ? "Sparks not imported yet" : "Sparks pas encore importés") + "</p>";
    var P = [e.id].concat(arr(e.parents)), role = en ? ["Herself", "Parent 1", "Parent 2"] : ["Elle", "Parent 1", "Parent 2"], persos = indexe(db, "persos").id;
    var haut = l.filter(function (s) { return mis.indexOf(s.k) >= 0; }), reste = l.filter(function (s) { return haut.indexOf(s) < 0; });
    var lignes = haut.concat(reste.filter(function (s) { return s.f === "b" || s.f === "p"; })), autres = reste.filter(function (s) { return s.f !== "b" && s.f !== "p"; });
    var siens = autres.filter(function (s) { return s.qui[0]; }), leurs = autres.filter(function (s) { return !s.qui[0]; });
    var puces = function (t, a, n) { return a.length ? "<h4>" + t + "</h4><p>" + a.map(function (s) { return '<span class="spark ' + FAMILLE[s.f][0] + '">' + esc(s.n) + " " + stars(n(s), "mini", n(s) + "★") + "</span>"; }).join("") + "</p>" : ""; };
    return '<table class="lignee"><thead><tr><td></td>' + role.map(function (r, i) {
      var q = persos[P[i]], t = r + (q ? (en ? ": " : " : ") + q.n + (q.t ? " (" + q.t + ")" : "") : "");
      return '<th scope="col" title="' + esc(t) + '">' + (q ? '<img alt="' + esc(t) + '" loading="lazy" src="' + pic(g, "p/" + q.id) + '">' : "<span>" + esc(r) + "</span>") + "</th>";
    }).join("") + '<th scope="col">Total</th></tr></thead><tbody>' + lignes.map(function (s) {
      return "<tr" + (haut.indexOf(s) >= 0 ? ' class="mis"' : "") + '><th scope="row"><span class="spark ' + FAMILLE[s.f][0] + '">' + esc(s.n) + "</span></th>" + s.qui.map(function (n) { return "<td>" + (n > 3 ? n + "★" : stars(n, "mini", n + "★")) + "</td>"; }).join("") + "<td><b>" + s.t + "★</b></td></tr>";
    }).join("") + "</tbody></table>" + (autres.length ? "<details><summary>" + (en ? plural(autres.length, "other spark", "other sparks") : plural(autres.length, "autre spark", "autres sparks")) + "</summary>" +
      puces(en ? "Her own" : "Sur elle", siens, function (s) { return s.qui[0]; }) + puces(en ? "From her parents" : "Par ses parents", leurs, function (s) { return s.t; }) + "</details>" : "");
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
        cle: "cartes", titre: { fr: "Cartes", en: "Cards" }, un: { fr: "carte", en: "card" }, filtre: "ty", dossier: "c/", carte: true,
        sous: function (p) { return p.t; },
        champs: [
          { k: "lb", t: "nombre", n: { fr: "Limit break (4 = MLB)" }, max: 4, min: 0 },
          { k: "lv", t: "nombre", n: { fr: "Niveau" }, max: function (p) { return [40, 45, 50][p.r - 1]; }, min: 1 }
        ],
        tris: ["fort", "rarete", "lv", "nom"], rar: function (p) { return [p.r, ["R", "SR", "SSR"][p.r - 1] || ""]; },
        force: function (e, p) { return (p.r || 0) * 1e6 + (e.lb || 0) * 1e4 + (e.lv || 0); },
        corps: function (e, p, db, g, lang) { return row("rang", tag(["R", "SR", "SSR"][p.r - 1] || "", p.r > 2 ? "fort" : "") + (e.lb >= 4 ? tag("MLB", "bleu") : "")) + row("mods", has(e.lb) ? gems(e.lb, 4, e.lb + " / 4") : ""); },
        bilan: function (l, tot, lang, item) { var s = l.filter(function (e) { return (item(e) || {}).r === 3; }), m = count(s, function (e) { return e.lb >= 4; }); return lang === "en" ? [l.length + " of " + tot + " cards", s.length && s.length + " SSR", m && m + " SSR at MLB"] : [l.length + " cartes sur " + tot, s.length && s.length + " SSR", m && m + " SSR en MLB"]; }
      },
      {
        cle: "entrainees", titre: { fr: "Entraînées", en: "Trained" }, un: { fr: "uma entraînée", en: "trained uma" }, base: "persos", dossier: "p/", libre: true,
        sous: function (p) { return p.t; },
        champs: [], sparks: true, tris: ["fort", "st0", "st1", "st2", "st3", "st4", "nom"],
        force: function (e) { return e.score || 0; },
        corps: function (e, p, db, g, lang, opt) {
          return row("rang", tag(rang(e.score || 0, db), "fort") + tag((e.score || 0).toLocaleString(lang === "en" ? "en" : "fr"))) + (opt && opt.sparks ? corpsSparks(e, db, g, lang, opt.mis) :
            '<dl class="stats">' + arr(e.stats).map(function (v, i) { return '<div style="--c:' + teinte(STATS[i][0]) + '"><dt>' + STATS[i][1] + "</dt><dd>" + esc(v) + "</dd></div>"; }).join("") + "</dl>");
        },
        bilan: function (l, tot, lang, item, db) { var b = l.reduce(function (m, e) { return Math.max(m, e.score || 0); }, 0); return lang === "en" ? [plural(l.length, "trained uma", "trained umas"), b && "best rank " + rang(b, db)] : [plural(l.length, "uma entraînée", "umas entraînées"), b && "meilleur rang " + rang(b, db)]; }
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

  function image(g, l, p, e) { return pic(g, (e && l.image && l.image(p, e)) || l.dossier + p.id); }
  function fiche(g, l, e, p, db, lang, opt) {
    var c = l.filtre ? teinte(p[l.filtre]) : "var(--accent)", leg = e && l.legende ? l.legende(p, e, lang) : "";
    return '<li class="fiche' + (l.carte ? " carte" : "") + (l.buste ? " buste" : "") + (e ? "" : " absent") + '" style="--c:' + c + '"><div class="tete"' + (leg ? ' title="' + esc(leg) + '"' : "") + '><img alt="" loading="lazy" decoding="async" src="' + image(g, l, p, e) + '">' + (e && has(e.lv) ? '<span class="niv">' + (lang === "en" ? "Lv. " : "Niv. ") + esc(e.lv) + "</span>" : "") + "</div>" +
      '<div class="corps"><b class="nom">' + (e && e.fav ? '<i class="fav" title="' + (lang === "en" ? "Favourite" : "Favori") + '"></i>' : "") + esc(p.n) + '</b><small>' + esc(l.sous(p, lang) || "") + "</small>" + (e ? l.corps(e, p, db, g, lang, opt) : "") + "</div></li>";
  }

  /* ---------- chargement a la demande de la base d'un jeu ---------- */
  var attente = {};
  function charge(g) {
    if (window.DB && window.DB[g]) return Promise.resolve(window.DB[g]);
    return attente[g] = attente[g] || new Promise(function (ok, non) {
      var s = document.createElement("script"); s.src = "home/db/" + g + ".js";
      s.onload = function () { ok(window.DB[g]); }; s.onerror = function () { delete attente[g]; s.remove(); non(); }; document.head.appendChild(s);
    });
  }
  function donnees(g) { return (window.COLLECTION || {})[g] || {}; }
  function listes(g) { return J[g] ? J[g].listes.filter(function (l) { return arr(donnees(g)[l.cle]).length; }) : []; }
  function sortis(db, l, global) { return arr(db[l.base || l.cle]).filter(function (p) { return !global || p.gl !== 0; }); }

  /* ---------- l'album, dans le panneau "Plus d'infos" ---------- */
  var U = {
    cherche: { fr: "Chercher un nom", en: "Search a name" }, court: { fr: "Chercher", en: "Search" }, tous: { fr: "Tous", en: "All" }, trier: { fr: "Trier par", en: "Sort by" },
    fort: { fr: "Les plus forts", en: "Strongest" }, nom: { fr: "Nom", en: "Name" }, lv: { fr: "Niveau", en: "Level" },
    rarete: { fr: "Rareté", en: "Rarity" }, ue: { fr: "UE et étoiles", en: "UE and stars" }, bond: { fr: "Affinité", en: "Affinity" }, favoris: { fr: "Favoris", en: "Favourites" },
    affiche: { fr: "Afficher", en: "Show" }, stats: { fr: "Stats", en: "Stats" }, sparks: { fr: "Sparks", en: "Sparks" }, bleus: { fr: "Étoiles bleues", en: "Blue stars" },
    chercheSpark: { fr: "Nom, ou « speed 9 »", en: "Name, or \"speed 9\"" }, autreSpark: { fr: "Autre spark", en: "Other spark" },
    manque: { fr: "Seulement ceux qui me manquent", en: "Only the ones I'm missing" }, rien: { fr: "Aucun résultat pour cette recherche.", en: "Nothing matches this search." },
    panne: { fr: "La liste n'a pas pu se charger. Réessaie dans un instant.", en: "The list could not load. Try again in a moment." }, charge: { fr: "Chargement…", en: "Loading…" },
    source: { fr: "Données et images : ", en: "Data and images: " }
  };
  function monte(box, g, lang, global) {
    var L = listes(g), cur = L[0], q = "", f = "", tri = "", manque = false, avant = "", vue = "stats", sp = "", connus = [], db;
    var T = function (k) { return esc(tr(U[k], lang)); };
    box.innerHTML = '<p class="album-info">' + T("charge") + "</p>";
    return charge(g).then(function (d) { db = d; cadre(); }, function () { box.innerHTML = '<p class="album-info">' + T("panne") + "</p>"; });

    function miens() { return arr(donnees(g)[cur.cle]).map(function (e) { return { e: e, p: trouve(db, cur, e) }; }).filter(function (x) { return x.p; }); }
    function sparks() { return !!cur.sparks && vue === "sparks"; }
    function cadre() {
      box.innerHTML = '<p class="bilan" aria-live="polite"></p><div class="outils">' +
        (L.length > 1 ? '<div class="onglets" role="group">' + L.map(function (l, i) { return '<button type="button" data-liste="' + i + '">' + esc(tr(l.titre, lang)) + "</button>"; }).join("") + "</div>" : "") +
        '<div class="bascule" role="group" aria-label="' + T("affiche") + '"><button type="button" data-vue="stats">' + T("stats") + '</button><button type="button" data-vue="sparks">' + T("sparks") + "</button></div>" +
        '<label class="cherche"><span>' + T("cherche") + '</span><input type="search" autocomplete="off" spellcheck="false"></label>' +
        '<label class="tri"><span>' + T("trier") + "</span><select></select></label>" +
        '<div class="filtres" role="group"></div>' +
        '<label class="tri autre-spark"><span>' + T("autreSpark") + "</span><select></select></label>" +
        '<label class="manque"><input type="checkbox"><i></i><span></span></label></div>' +
        '<ul class="fiches"></ul><p class="album-pied">' + T("source") + '<a href="' + esc(db.src[1]) + '" target="_blank" rel="noopener">' + esc(db.src[0]) + "</a>.</p>";
      box.querySelector(".cherche input").oninput = function () { q = plain(this.value); peint(); };
      box.querySelector(".tri select").onchange = function () { tri = this.value; peint(); };
      box.querySelector(".autre-spark select").onchange = function () { choisit(this.value); };
      box.querySelector(".manque input").onchange = function () { manque = this.checked; if (manque) avant = tri; else tri = avant; outils(); peint(); };
      box.querySelector(".outils").onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.dataset.liste) { cur = L[+b.dataset.liste]; f = ""; tri = avant = ""; sp = ""; outils(); }
        else if (b.dataset.vue) { vue = b.dataset.vue; tri = ""; sp = ""; outils(); }
        else if (b.dataset.sp !== undefined) return choisit(b.dataset.sp);
        else if (b.dataset.f !== undefined) f = b.dataset.f;
        peint();
      };
      outils(); peint();
    }
    // un spark choisi met en tete celles qui en ont le plus
    function choisit(k) { sp = k; tri = "spark"; outils(); peint(); }

    /* ---------- les tris : v = du plus grand au plus petit, puis par nom ; g = le titre de groupe ---------- */
    function regleTri(k) {
      var fav = function (x) { return x.e.fav ? 1 : 0; }, r = function (x) { return cur.rar(x.p); };
      if (/^st\d$/.test(k)) return { v: function (x) { return [arr(x.e.stats)[+k[2]] || 0]; } };
      if (k === "nom") return { v: function () { return []; } };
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
      if (k === "spark") return sp ? (lang === "en" ? spark(db, sp).n + " stars" : "Étoiles en " + spark(db, sp).n) : tr(U.bleus, lang);
      return tr(U[k], lang);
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
    function nomme(p, mot) { return plain([p.n, p.t, p.sc, p.jp].join(" ")).indexOf(mot) >= 0; }

    function outils() {
      var mine = miens(), dispo = [], S = sparks(), $ = function (s) { return box.querySelector(s); };
      if (cur.filtre) mine.forEach(function (x) { var v = x.p[cur.filtre]; if (v && dispo.indexOf(v) < 0) dispo.push(v); });
      dispo.sort(function (a, b) { var o = Object.keys(N); return o.indexOf(a) - o.indexOf(b); });
      connus = [];
      if (cur.sparks) { var m = {}; mine.forEach(function (x) { lignee(x.e, db).forEach(function (s) { if (!m[s.k]) connus.push(m[s.k] = { k: s.k, n: s.n, f: s.f, max: 0 }); m[s.k].max = Math.max(m[s.k].max, s.t); }); }); }
      $(".bascule").hidden = !connus.length;
      $(".filtres").innerHTML = S ? [""].concat(connus.filter(function (s) { return s.f === "b"; }).map(function (s) { return s.k; }).sort()).map(function (k) {
        return '<button type="button" data-sp="' + k + '"' + (k ? ' style="--c:' + teinte(STATS[k - 1] && STATS[k - 1][0]) + '"' : "") + ">" + (k ? "<i></i>" + esc(spark(db, k).n) : T("tous")) + "</button>";
      }).join("") : dispo.length > 1 ? [""].concat(dispo).map(function (v) { return '<button type="button" data-f="' + esc(v) + '"' + (v ? ' style="--c:' + teinte(v) + '"' : "") + ">" + (v ? "<i></i>" + esc(nom(v, lang)) : T("tous")) + "</button>"; }).join("") : "";
      $(".autre-spark").hidden = !S;
      if (S) $(".autre-spark select").innerHTML = '<option value="">' + T("autreSpark") + "</option>" + Object.keys(FAMILLE).filter(function (k) { return k !== "b"; }).map(function (k) {
        var l = connus.filter(function (s) { return s.f === k; }).sort(function (a, b) { return k === "p" ? a.k - b.k : a.n.localeCompare(b.n); });
        return l.length ? '<optgroup label="' + esc(tr(FAMILLE[k][1], lang)) + '">' + l.map(function (s) { return '<option value="' + s.k + '"' + (s.k === sp ? " selected" : "") + ">" + esc(s.n) + " (max " + s.max + "★)</option>"; }).join("") + "</optgroup>" : "";
      }).join("");
      var libres = cur.libre ? [] : absents(), o = S ? ["spark", "fort", "nom"] : manque && !cur.libre ? ["rarete", "nom"] : cur.tris; if (o.indexOf(tri) < 0) tri = o[0];
      $(".tri select").innerHTML = o.map(function (k) { return '<option value="' + k + '"' + (k === tri ? " selected" : "") + ">" + esc(nomTri(k)) + "</option>"; }).join("");
      $(".manque").hidden = !libres.length; $(".manque span").textContent = tr(U.manque, lang) + " (" + libres.length + ")";
      $(".cherche input").placeholder = tr(U[S ? "chercheSpark" : "court"], lang);
      $(".fiches").classList.toggle("larges", S);
    }
    function absents() { var eus = {}; miens().forEach(function (x) { eus[x.p.id] = 1; }); return sortis(db, cur, global).filter(function (p) { return !eus[p.id]; }); }
    function peint() {
      var mine = miens(), S = sparks(), seuls = manque && !cur.libre, c = cherches(), R = regleTri(tri);
      var tot = sortis(db, cur, global).length + (global ? count(mine, function (x) { return x.p.gl === 0; }) : 0);
      box.querySelector(".bilan").textContent = cur.bilan(mine.map(function (x) { return x.e; }), tot, lang, function (e) { return trouve(db, cur, e); }, db).filter(Boolean).join(", ") + ".";
      var l = (seuls ? absents().map(function (p) { return { e: {}, p: p }; }) : mine).filter(function (x) {
        if (f && x.p[cur.filtre] !== f) return false;
        if (!S) return !q || nomme(x.p, q);
        if (c.ks.length && meilleur(lignee(x.e, db), c.ks) >= (c.min || 1)) return !sp || !q || nomme(x.p, q);
        return !sp && (!q || !!c.mot && nomme(x.p, c.mot));
      });
      l.forEach(function (x) { x.v = R.v(x); });
      l.sort(function (a, b) {
        for (var i = 0; i < a.v.length; i++) if (a.v[i] !== b.v[i]) return b.v[i] - a.v[i];
        return a.p.n.localeCompare(b.p.n) || String(a.p.t || "").localeCompare(b.p.t || "") || (b.e.score || 0) - (a.e.score || 0);
      });
      var titres = R.g ? l.map(R.g) : [], n = {}; titres.forEach(function (t) { n[t] = (n[t] || 0) + 1; });
      var html = l.map(function (x, i) {
        return (R.g && titres[i] !== titres[i - 1] ? '<li class="groupe"><h3>' + esc(titres[i]) + "</h3><span>" + n[titres[i]] + "</span></li>" : "") + fiche(g, cur, seuls ? null : x.e, x.p, db, lang, { sparks: S, mis: c.ks.length < 6 ? c.ks : [] });
      });
      box.querySelector(".fiches").innerHTML = html.join("") || '<li class="album-info">' + T("rien") + "</li>";
      var presse = function (a, v) { Array.prototype.forEach.call(box.querySelectorAll("[data-" + a + "]"), function (b) { b.setAttribute("aria-pressed", b.dataset[a] === v); }); };
      presse("liste", String(L.indexOf(cur))); presse("f", f); presse("vue", vue); presse("sp", sp);
    }
  }
  function jour(s, lang) { var d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }); }

  return { jeux: J, monte: monte, listes: listes, donnees: donnees, charge: charge, trouve: trouve, arme: arme, fiche: fiche, image: image, tenue: tenue, nomTenue: nomTenue, jour: jour, plain: plain, nom: nom, teinte: teinte, esc: esc, pic: pic };
})();
