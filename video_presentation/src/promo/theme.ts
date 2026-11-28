import { FPS } from "../theme";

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

/** Tempo de la musique publicitaire (afro-house). */
export const BPM_PROMO = 124;
/** Durée d'un temps et d'une mesure, en images. */
export const TEMPS_PROMO = (60 / BPM_PROMO) * FPS;
const MP = (mesures: number) => Math.round(mesures * 4 * TEMPS_PROMO);

/** Durées des scènes, calées sur les mesures de la musique (voir scripts/musique_promo.py). */
export const DUREES_PROMO = {
  accroche: MP(5),
  probleme: MP(13) - MP(5),
  revelation: MP(17) - MP(13),
  serveuse: MP(22) - MP(17),
  caisse: MP(27) - MP(22),
  stock: MP(30) - MP(27),
  patron: MP(35) - MP(30),
  fonctionnalites: MP(39) - MP(35),
  personnalisation: MP(43) - MP(39),
  offre: MP(47) - MP(43),
  distance: MP(50) - MP(47),
  resultats: MP(53) - MP(50),
  appel: MP(58) - MP(53),
};
export const DUREE_PROMO = Object.values(DUREES_PROMO).reduce((a, b) => a + b, 0);
