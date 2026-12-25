/* ============================================================
   LES TEXTES, LES LIENS, LES IMAGES ET LES COULEURS DU SITE.

   - Un texte peut etre simple :      "Myuki"
     ou en deux langues :             { fr: "Salut", en: "Hi" }
   - Tes pseudos, UID et persos ne sont PAS ici : ils sont dans
     home/collection.js (lance Atelier.bat, c'est plus simple).
   - Un jeu sans personnage (characters: []) n'a pas encore sa page :
     il apparait juste "bientot" dans le sommaire. Des que tu ajoutes
     un personnage, sa page se cree toute seule.
   ============================================================ */

window.SITE = {

  /* Ta présentation, sur l'accueil : la grande phrase, puis les infos sur le bandeau noir */
  about: {
    text: {
      fr: "Je tourne entre les gachas de ce site, et j'aime les anime et les musiques d'anime.",
      en: "I rotate between the gachas on this site, and I love anime and anime music."
    },
    facts: [
      { fr: "Français", en: "French" },
      { fr: "FR et EN", en: "FR and EN" },
      { fr: "Né le 06 nov. 2003", en: "Born 06 Nov. 2003" }
    ]
  },

  /* copy: "..."  -> le clic copie le texte au lieu d'ouvrir un lien */
  links: [
    { label: "GitHub",  handle: "Mxyuki",      url: "https://github.com/Mxyuki" },
    { label: "Twitter", handle: "@Mxyuki_",    url: "https://twitter.com/Mxyuki_" },
    { label: "AniList", handle: "Myuki",       url: "https://anilist.co/user/Myuki/" },
    { label: "Steam",   handle: "Mxyuki",      url: "https://steamcommunity.com/id/Mxyuki/" },
    { label: "Discord", handle: "._Myuki_.",   copy: "._Myuki_." }
  ],

  /* Le personnage de la page d'accueil */
  cover: {
    img: "home/img/mumu.webp", ratio: 1123 / 1485,
    palette: "olive"
  },

  /* ------------------------------------------------------------
     LES JEUX, dans l'ordre du scroll
     title   : une ou deux lignes, en majuscules
     side    : cote du personnage, "left" ou "right"
     region  : "global" ou "jp", pour compter les persos sortis chez toi
     info    : textes en plus dans "Plus d'infos"
       rows  : [ [ "Niveau", "120" ], [ "Depuis", "2023" ] ]
       text  : un petit texte libre
       links : [ { label, url } ]
     characters : un ou plusieurs, on peut passer de l'un a l'autre
       ratio  : largeur / hauteur de l'image
       h      : hauteur sur PC, en % de l'ecran
       x      : decalage depuis le bord, en % (negatif = sort de l'ecran)
       anchor : "top" si l'image est coupee en haut, sinon "bottom"
       mobile : { w: largeur en %, x: decalage en %, y: descente en % }
       artist / artistUrl : credit de l'illustration
     ------------------------------------------------------------ */
  games: [
    {
      id: "blue-archive",
      name: "Blue Archive",
      title: ["BLUE", "ARCHIVE"],
      side: "right",
      info: {
        rows: [],
        text: "",
        links: []
      },
      characters: [
        { name: "Mari", native: "伊落マリー", img: "home/img/mari.webp", thumb: "home/img/t-mari.webp",
          ratio: 1329 / 1900, h: 128, x: -1, anchor: "top", palette: "sky",
          mobile: { w: 104, x: -2, y: -1 }, artist: "", artistUrl: "" },
        { name: "Seia", native: "百合園セイア", img: "home/img/seia.webp", thumb: "home/img/t-seia.webp",
          ratio: 1553 / 1640, h: 106, x: -7, anchor: "top", palette: "periwinkle",
          mobile: { w: 142, x: -5, y: -1 }, artist: "", artistUrl: "" }
      ]
    },
    {
      id: "arknights",
      name: "Arknights",
      title: ["ARKNIGHTS"],
      side: "left",
      info: {
        rows: [],
        text: "",
        links: []
      },
      characters: [
        { name: "Shu", native: "黍", img: "home/img/shu.webp", thumb: "home/img/t-shu.webp",
          ratio: 1317 / 2000, h: 132, x: -1, anchor: "top", palette: "ochre",
          mobile: { w: 104, x: -2, y: -1 }, artist: "", artistUrl: "" },
        { name: "Lemuen", native: "蕾缪安", img: "home/img/lemuen.webp", thumb: "home/img/t-lemuen.webp",
          ratio: 1800 / 1384, h: 80, x: -3, anchor: "bottom", palette: "rosewood",
          mobile: { w: 150, x: -8, y: 7 }, artist: "", artistUrl: "" },
        { name: "Muelsyse", native: "缪尔赛思", img: "home/img/mumu.webp", thumb: "home/img/t-mumu.webp",
          ratio: 1123 / 1485, h: 112, x: -1, anchor: "bottom", drop: 18, palette: "lagoon",
          mobile: { w: 104, x: -2, y: 6 }, artist: "CITRON", artistUrl: "" }
      ]
    },
    {
      id: "endfield",
      name: "Arknights: Endfield",
      short: "Endfield",                 // nom court pour le sommaire
      title: ["ENDFIELD"],
      side: "right",
      palette: "industrial",
      info: { rows: [], text: "", links: [] },
      characters: [
        { name: "Si", native: "", img: "home/img/si.webp", thumb: "home/img/t-si.webp",
          ratio: 1511 / 1700, h: 101, x: -2, anchor: "bottom", palette: "industrial",
          mobile: { w: 112, x: -6, y: 1 }, artist: "", artistUrl: "" }
      ]
    },
    {
      id: "memento-mori",
      name: "Memento Mori",
      title: ["MEMENTO", "MORI"],
      side: "left",
      palette: "wine",
      info: { rows: [], text: "", links: [] },
      characters: [
        // soft: true = image avec un fond translucide, donc sans ombre decalee
        { name: "Primavera", native: "プリマヴェーラ", img: "home/img/primavera.webp", thumb: "home/img/t-primavera.webp",
          ratio: 1, h: 104, x: -6, anchor: "bottom", drop: 3, soft: true, palette: "wine",
          mobile: { w: 124, x: -16, y: 1 }, artist: "", artistUrl: "" }
      ]
    },
    {
      id: "uma-musume",
      name: "Uma Musume",
      title: ["UMA", "MUSUME"],
      side: "right",
      info: { rows: [], text: "", links: [] },
      characters: [
        { name: "Daiichi Ruby", native: "ダイイチルビー", img: "home/img/ruby.webp", thumb: "home/img/t-ruby.webp",
          ratio: 1316 / 1420, h: 104, x: -9, anchor: "top", palette: "turf",
          mobile: { w: 118, x: -4, y: -1 }, artist: "", artistUrl: "" }
      ]
    }
  ],

  /* ------------------------------------------------------------
     LES COULEURS
     ramp   : le relief, du plus bas au plus haut (5 couleurs)
     line   : les courbes de niveau      river : les rivieres
     echo   : l'ombre decalee du perso   accent : les boutons
     shape  : hills, halo, strata, blocks, petals, track, flow
     ------------------------------------------------------------ */
  palettes: {
    olive:       { shape: "hills",  ramp: ["#34491a", "#5d7a22", "#8ba32c", "#b7bf45", "#e0b877"], line: "#d8cf6a", river: "#2c36c8", echo: "#2326b8", accent: "#2326b8" },
    sky:         { shape: "halo",   ramp: ["#174fae", "#246fd0", "#3f93e6", "#6cb7f3", "#a9dafa"], line: "#cfeaff", river: "#f0742e", echo: "#10347f", accent: "#0f2f86" },
    periwinkle:  { shape: "halo",   ramp: ["#353a8c", "#4d54b0", "#6d76cf", "#939de4", "#c2c9f5"], line: "#dfe3ff", river: "#c9699f", echo: "#252a72", accent: "#252a72" },
    ochre:       { shape: "strata", ramp: ["#7c3f17", "#a65a22", "#c97a37", "#dc9d5c", "#efc790"], line: "#f3d7a4", river: "#2b34cc", echo: "#2326b8", accent: "#2326b8" },
    rosewood:    { shape: "strata", ramp: ["#251d24", "#3b2c36", "#57404d", "#7d5a69", "#b98a95"], line: "#d9aeb0", river: "#c4954a", echo: "#e58d92", accent: "#a93f52" },
    lagoon:      { shape: "flow",   ramp: ["#0c3a3a", "#155856", "#2a7f75", "#5aa88c", "#a5cf9b"], line: "#cfe8b0", river: "#a9b52b", echo: "#0a2c4a", accent: "#0a3c49" },
    industrial:  { shape: "blocks", ramp: ["#232527", "#37393c", "#515457", "#787c7d", "#b4b8b4"], line: "#d9dcd6", river: "#f2df1f", echo: "#f2df1f", accent: "#232527" },
    wine:        { shape: "petals", ramp: ["#1c0c1e", "#381430", "#5c1e42", "#8a3854", "#c27a7c"], line: "#e0ab98", river: "#b9476f", echo: "#d9b56c", accent: "#a92f5c" },
    turf:        { shape: "track",  ramp: ["#08492f", "#0f6b43", "#218c51", "#4fad62", "#93d081"], line: "#d3efb4", river: "#b3182f", echo: "#b3182f", accent: "#b3182f" }
  }
};
