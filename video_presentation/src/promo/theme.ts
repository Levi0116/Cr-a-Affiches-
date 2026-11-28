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
  accroche: M(6),
  probleme: M(15) - M(6),
  revelation: M(18.5) - M(15),
  serveuse: M(23) - M(18.5),
  caisse: M(27.5) - M(23),
  stock: M(30.5) - M(27.5),
  patron: M(35) - M(30.5),
  fonctionnalites: M(42) - M(35),
  personnalisation: M(47) - M(42),
  offre: M(53) - M(47),
  distance: M(57) - M(53),
  resultats: M(61.5) - M(57),
  appel: M(66.5) - M(61.5),
};
export const DUREE_PROMO = Object.values(DUREES_PROMO).reduce((a, b) => a + b, 0);
