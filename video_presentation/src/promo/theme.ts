import { M } from "../theme";

export { entre, ressort, easeOut, easeInOut, easeIn, lerp, milliers, IC, TITRE, TEXTE, M } from "../theme";

/** Couleurs de la marque MonRestoDjaz. */
export const P = {
  orange: "#FF7A1A",
  orangeClair: "#FFA14D",
  nuit: "#0A1226",
  nuit2: "#13234A",
  bleu: "#1E3A7A",
  or: "#FFC14D",
  creme: "#FFF6E8",
  vert: "#16A34A",
  rouge: "#E5484D",
  blanc: "#FFFFFF",
  texte: "#15203A",
};

/** Durées des scènes, calées sur les mesures de la musique (104 BPM). */
export const DUREES_PROMO = {
  accroche: M(4),
  probleme: M(11) - M(4),
  revelation: M(14) - M(11),
  serveuse: M(18) - M(14),
  caisse: M(22) - M(18),
  stock: M(24.5) - M(22),
  patron: M(28.5) - M(24.5),
  fonctionnalites: M(32) - M(28.5),
  personnalisation: M(35.5) - M(32),
  offre: M(39) - M(35.5),
  distance: M(41.5) - M(39),
  resultats: M(44) - M(41.5),
  appel: M(48) - M(44),
};
export const DUREE_PROMO = Object.values(DUREES_PROMO).reduce((a, b) => a + b, 0);
