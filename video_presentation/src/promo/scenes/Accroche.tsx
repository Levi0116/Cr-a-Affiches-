import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { FondMarque, TexteChoc } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, entre, ressort } from "../theme";

const D = DUREES_PROMO.accroche;
const PHRASES: { t: string; accent: string[]; icone: number; debut: number }[] = [
  { t: "Commandes oubliées ?", accent: ["oubliées"], icone: IC.ticket, debut: 4 },
  { t: "Erreurs de caisse ?", accent: ["erreurs"], icone: IC.billets, debut: 100 },
  { t: "Stock qui s'évapore ?", accent: ["évapore"], icone: IC.stock, debut: 196 },
];

/** Accroche publicitaire : trois questions qui claquent, puis la promesse. */
export const Accroche: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const finale = f >= 292;
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: sortie }}>
      <FondMarque f={f} halo={P.rouge} />
      {!finale &&
        PHRASES.map((ph, i) => {
          const fin = PHRASES[i + 1]?.debut ?? 292;
          if (f < ph.debut || f >= fin) return null;
          const l = f - ph.debut;
          const secousse = l < 8 ? Math.sin(l * 2.4) * (8 - l) : 0;
          return (
            <AbsoluteFill key={ph.t} style={{ justifyContent: "center", alignItems: "center", padding: V ? "0 60px" : 0, transform: `translateX(${secousse}px)` }}>
              <div style={{ transform: `scale(${ressort(f, ph.debut, 10, 220)})`, marginBottom: 36 }}>
                <div style={{ width: 150, height: 150, borderRadius: 44, background: P.rouge, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 80px ${P.rouge}88` }}>
                  <Icone code={ph.icone} taille={92} couleur="#fff" />
                </div>
              </div>
              <TexteChoc f={f} debut={ph.debut + 2} texte={ph.t} taille={V ? 132 : 128} accent={ph.accent} />
              <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 40, color: P.or, marginTop: 24, letterSpacing: 6, opacity: entre(f, ph.debut + 12, 10) }}>
                {`${i + 1} / 3`}
              </div>
            </AbsoluteFill>
          );
        })}
      {finale && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: V ? "0 70px" : "0 120px" }}>
          <TexteChoc f={f} debut={294} texte="Et si tout votre restaurant tenait dans une seule application ?" taille={V ? 104 : 100} accent={["seule", "application"]} />
        </AbsoluteFill>
      )}
      {PHRASES.map((ph) => <Son key={ph.t} nom="erreur" a={ph.debut} volume={0.4} />)}
      <Son nom="whoosh" a={290} volume={0.5} />
    </AbsoluteFill>
  );
};
