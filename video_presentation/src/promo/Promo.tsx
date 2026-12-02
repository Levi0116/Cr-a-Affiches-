import React from "react";
import { AbsoluteFill, Series, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Son } from "../composants/Son";
import { Accroche } from "./scenes/Accroche";
import { Appel } from "./scenes/Appel";
import { Caisse } from "./scenes/Caisse";
import { Distance } from "./scenes/Distance";
import { Fonctionnalites } from "./scenes/Fonctionnalites";
import { Offre } from "./scenes/Offre";
import { Patron } from "./scenes/Patron";
import { Personnalisation } from "./scenes/Personnalisation";
import { Probleme } from "./scenes/Probleme";
import { Resultats } from "./scenes/Resultats";
import { Revelation } from "./scenes/Revelation";
import { Serveuse } from "./scenes/Serveuse";
import { Stock } from "./scenes/Stock";
import { DUREES_PROMO, DUREE_PROMO, P } from "./theme";

export const ORDRE_PROMO: { cle: keyof typeof DUREES_PROMO; C: React.FC }[] = [
  { cle: "accroche", C: Accroche },
  { cle: "probleme", C: Probleme },
  { cle: "revelation", C: Revelation },
  { cle: "serveuse", C: Serveuse },
  { cle: "caisse", C: Caisse },
  { cle: "stock", C: Stock },
  { cle: "patron", C: Patron },
  { cle: "fonctionnalites", C: Fonctionnalites },
  { cle: "personnalisation", C: Personnalisation },
  { cle: "offre", C: Offre },
  { cle: "distance", C: Distance },
  { cle: "resultats", C: Resultats },
  { cle: "appel", C: Appel },
];

export const DEBUTS = ORDRE_PROMO.reduce<number[]>((acc, _, i) => [...acc, i === 0 ? 0 : acc[i - 1] + DUREES_PROMO[ORDRE_PROMO[i - 1].cle]], []);
export const VOLETS = ["revelation", "serveuse", "fonctionnalites", "personnalisation", "offre", "distance", "resultats", "appel"].map(
  (c) => DEBUTS[ORDRE_PROMO.findIndex((o) => o.cle === c)],
);

/** Volet diagonal aux couleurs de la marque, qui masque la coupe. */
export const Volet: React.FC<{ f: number; coupe: number }> = ({ f, coupe }) => {
  const { width: W, height: H } = useVideoConfig();
  if (f < coupe - 12 || f > coupe + 14) return null;
  const largeur = W + H * 0.33 + 600;
  const couche = (decalage: number, couleur: string) => {
    const x = interpolate(f, [coupe - 12 + decalage, coupe + 12 + decalage], [-largeur - H * 0.17 - 200, W + H * 0.17 + 180], {
      extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    });
    return <div style={{ position: "absolute", top: -200, left: x, width: largeur, height: H + 400, background: couleur, transform: "skewX(-18deg)" }} />;
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {couche(0, P.orange)}
      {couche(3, P.nuit2)}
    </AbsoluteFill>
  );
};

/** Vidéo publicitaire MonRestoDjaz. */
export const Promo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: P.nuit }}>
      <Series>
        {ORDRE_PROMO.map(({ cle, C }) => (
          <Series.Sequence key={cle} durationInFrames={DUREES_PROMO[cle]} name={cle}>
            <C />
          </Series.Sequence>
        ))}
      </Series>
      {VOLETS.map((v) => <Volet key={v} f={f} coupe={v} />)}
      {VOLETS.map((v) => <Son key={`s${v}`} nom="whoosh" a={v - 12} volume={0.4} />)}
      <MusiquePromo />
    </AbsoluteFill>
  );
};

export const MusiquePromo: React.FC<{ fichier?: string; duree?: number }> = ({ fichier = "musique-promo.wav", duree = DUREE_PROMO }) => (
      <Audio
        src={staticFile(`audio/${fichier}`)}
        volume={(fr) => interpolate(fr, [0, 10, duree - 50, duree], [0, 0.8, 0.8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      />
);
