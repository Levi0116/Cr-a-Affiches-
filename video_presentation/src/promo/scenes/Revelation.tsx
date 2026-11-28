import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { PRODUIT } from "../config";
import { FondMarque, LogoProduit } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.revelation;

/** Révélation du produit : éclair de lumière, logo, promesse. */
export const Revelation: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const flash = interpolate(f, [0, 4, 18], [1, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const monte = interpolate(f, [70, 95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => 1 - Math.pow(1 - t, 3) });
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const piliers = [
    { t: "Commandes", i: IC.doigt },
    { t: "Caisse", i: IC.billets },
    { t: "Stock", i: IC.stock },
    { t: "Pilotage", i: IC.rapports },
  ];
  return (
    <AbsoluteFill style={{ opacity: sortie }}>
      <FondMarque f={f} />
      {/* Anneaux d'onde de choc */}
      {[0, 1, 2].map((i) => {
        const a = interpolate(f, [2 + i * 5, 50 + i * 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div key={i} style={{
            position: "absolute", left: V ? 540 : 960, top: V ? 760 : 470, width: 1800 * a, height: 1800 * a, transform: "translate(-50%,-50%)", borderRadius: "50%",
            border: `${4 - i}px solid ${i === 1 ? P.or : P.orange}`, opacity: (1 - a) * 0.7,
          }} />
        );
      })}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${-monte * (V ? 300 : 150)}px) scale(${1 - monte * 0.12})` }}>
        <LogoProduit f={f} debut={4} taille={V ? 230 : 190} horizontal={!V} />
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 960 : 560, textAlign: "center", fontFamily: TITRE, fontWeight: 800, fontSize: V ? 80 : 76, lineHeight: 1.1, color: P.blanc, opacity: entre(f, 88, 16), transform: `translateY(${(1 - entre(f, 88, 16)) * 30}px)`, padding: V ? "0 70px" : "0 120px" }}>
        {PRODUIT.accroche}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 1300 : 740, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 26, padding: V ? "0 90px" : 0 }}>
        {piliers.map((p, i) => {
          const s = ressort(f, 118 + i * 7, 12, 170);
          return (
            <div key={p.t} style={{
              display: "flex", alignItems: "center", gap: 14, padding: "16px 30px 16px 20px", borderRadius: 999, background: "rgba(255,246,232,0.07)",
              border: `2px solid ${P.orange}66`, transform: `scale(${s})`, opacity: Math.min(1, s), fontFamily: TEXTE, fontWeight: 700, fontSize: 44, color: P.creme,
            }}>
              <Icone code={p.i} taille={48} couleur={P.orange} />
              {p.t}
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Son nom="ding" a={6} volume={0.6} />
      <Son nom="pop" a={10} volume={0.5} />
      {[0, 1, 2, 3].map((i) => <Son key={i} nom="clic" a={118 + i * 7} volume={0.35} />)}
    </AbsoluteFill>
  );
};
