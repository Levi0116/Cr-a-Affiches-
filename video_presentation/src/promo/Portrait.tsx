import React from "react";
import { AbsoluteFill, Series, useCurrentFrame } from "remotion";
import { FormatFournisseur } from "../composants/Format";
import { Son } from "../composants/Son";
import { MusiquePromo, ORDRE_PROMO, VOLETS, Volet } from "./Promo";
import { DUREES_PROMO, P } from "./theme";

const PORTRAIT = { portrait: true, sons: true, habillage: "normal", cible: null } as const;

/**
 * Vidéo publicitaire MonRestoDjaz au format portrait (stories, Reels, TikTok,
 * statut WhatsApp). Chaque scène possède sa propre mise en page verticale.
 */
export const PromoPortrait: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <FormatFournisseur value={PORTRAIT}>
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
    </FormatFournisseur>
  );
};
