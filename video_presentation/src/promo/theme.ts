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
  accroche: M(3),
  probleme: M(9) - M(3),
  revelation: M(12) - M(9),
  serveuse: M(16) - M(12),
  caisse: M(20) - M(16),
  stock: M(22.5) - M(20),
  patron: M(26.5) - M(22.5),
  fonctionnalites: M(31) - M(26.5),
  personnalisation: M(35) - M(31),
  offre: M(39) - M(35),
  distance: M(41.5) - M(39),
  resultats: M(44) - M(41.5),
  appel: M(48) - M(44),
};
export const DUREE_PROMO = Object.values(DUREES_PROMO).reduce((a, b) => a + b, 0);
