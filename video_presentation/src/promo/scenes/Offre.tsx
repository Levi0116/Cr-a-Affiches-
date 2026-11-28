import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { useFormat } from "../../composants/Format";
import { Icone } from "../../composants/Icone";
import { Son } from "../../composants/Son";
import { OFFRE } from "../config";
import { FondMarque } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.offre;

/** Offre clé en main : hébergement et domaine en vedette, le reste en icônes. */
export const Offre: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vedettes = OFFRE.filter((o) => o.vedette);
  const autres = OFFRE.filter((o) => !o.vedette);
  return (
    <AbsoluteFill style={{ opacity: sortie }}>
      <FondMarque f={f} halo={P.vert} />
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 170 : 60, textAlign: "center", fontFamily: TITRE, fontWeight: 800, fontSize: V ? 130 : 110, color: "#fff", opacity: entre(f, 2, 12), transform: `scale(${0.8 + 0.2 * ressort(f, 2, 12, 160)})` }}>
        Tout <span style={{ color: P.orange }}>compris</span>
      </div>
      {/* Les deux points forts */}
      <div style={{ position: "absolute", left: V ? 60 : 160, right: V ? 60 : 160, top: V ? 420 : 250, display: "flex", flexDirection: V ? "column" : "row", gap: V ? 34 : 50 }}>
        {vedettes.map((o, i) => {
          const s = ressort(f, 18 + i * 16, 11, 150);
          const tampon = ressort(f, 36 + i * 16, 9, 240);
          return (
            <div key={o.titre} style={{
              flex: 1, height: V ? 440 : 420, borderRadius: 48, position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20,
              background: `linear-gradient(150deg, ${P.orange}, #E2560A)`, boxShadow: `0 30px 70px ${P.orange}55`,
              transform: `translateY(${(1 - s) * 140}px) scale(${0.7 + 0.3 * Math.min(1.05, s)})`, opacity: Math.min(1, s * 1.4),
            }}>
              <Icone code={IC[o.icone]} taille={170} couleur="#fff" />
              <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 70, color: "#fff", lineHeight: 1 }}>{o.titre}</div>
              <div style={{
                position: "absolute", top: 28, right: 28, padding: "10px 26px", borderRadius: 999, background: "#fff", color: P.vert, fontFamily: TITRE, fontWeight: 800, fontSize: 40,
                display: "flex", alignItems: "center", gap: 8, transform: `scale(${2 - tampon}) rotate(${(1 - tampon) * 20}deg)`, opacity: Math.min(1, tampon * 1.5),
              }}>
                <Icone code={IC.ok} taille={40} couleur={P.vert} /> inclus
              </div>
            </div>
          );
        })}
      </div>
      {/* Le reste de l'offre, en icônes */}
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 1400 : 740, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: V ? 34 : 60, padding: V ? "0 60px" : 0 }}>
        {autres.map((o, i) => {
          const s = ressort(f, 80 + i * 10, 11, 180);
          return (
            <div key={o.titre} style={{ width: V ? 210 : 230, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, transform: `scale(${s})`, opacity: Math.min(1, s) }}>
              <div style={{ width: 130, height: 130, borderRadius: "50%", background: "rgba(255,255,255,0.08)", border: `3px solid ${P.vert}`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                <Icone code={IC[o.icone]} taille={70} couleur={P.creme} />
                <div style={{ position: "absolute", right: -6, bottom: -6, width: 46, height: 46, borderRadius: "50%", background: P.vert, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icone code={IC.ok} taille={32} couleur="#fff" />
                </div>
              </div>
              <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 36, color: "#fff", textAlign: "center" }}>{o.titre}</div>
            </div>
          );
        })}
      </div>
      {vedettes.map((_, i) => <Son key={`v${i}`} nom="tampon" a={36 + i * 16} volume={0.45} />)}
      {autres.map((_, i) => <Son key={i} nom="pop" a={80 + i * 10} volume={0.3} />)}
    </AbsoluteFill>
  );
};
