import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { OFFRE } from "../config";
import { FondMarque } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.offre;

/** Offre clé en main : application + hébergement + nom de domaine + service. */
export const Offre: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const badge = ressort(f, 190, 10, 180);
  return (
    <AbsoluteFill style={{ opacity: sortie }}>
      <FondMarque f={f} halo={P.vert} />
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 200 : 80, textAlign: "center", opacity: entre(f, 2, 16) }}>
        <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: P.or }}>L'OFFRE CLÉ EN MAIN</div>
        <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: V ? 112 : 92, color: "#fff" }}>
          Tout est <span style={{ color: P.orange }}>compris.</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: V ? 50 : 120, right: V ? 50 : 120, top: V ? 470 : 286, display: "grid", gridTemplateColumns: V ? "repeat(2, 1fr)" : "repeat(3, 1fr)", gap: V ? 24 : 26 }}>
        {OFFRE.map((o, i) => {
          const s = ressort(f, 24 + i * 24, 12, 150);
          const coche = ressort(f, 36 + i * 24, 9, 240);
          const fort = i === 1 || i === 2; // hébergement et nom de domaine mis en avant
          return (
            <div key={o.titre} style={{
              position: "relative", height: V ? 340 : 284, borderRadius: 30, padding: "26px 30px", display: "flex", flexDirection: "column", justifyContent: "space-between",
              background: fort ? `linear-gradient(150deg, ${P.orange}, #E2560A)` : "rgba(255,255,255,0.07)",
              border: fort ? "none" : "2px solid rgba(255,246,232,0.16)", boxShadow: fort ? `0 24px 60px ${P.orange}55` : "0 18px 36px rgba(0,0,0,0.3)",
              transform: `translateY(${(1 - s) * 100}px) scale(${0.88 + 0.12 * Math.min(1, s)})`, opacity: Math.min(1, s * 1.4),
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Icone code={IC[o.icone]} taille={64} couleur={fort ? "#fff" : P.orange} />
                <div style={{ width: 62, height: 62, borderRadius: "50%", background: fort ? "#fff" : P.vert, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${coche})` }}>
                  <Icone code={IC.ok} taille={46} couleur={fort ? P.orange : "#fff"} />
                </div>
              </div>
              <div>
                <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 40, color: "#fff", lineHeight: 1.06 }}>{o.titre}</div>
                <div style={{ fontFamily: TEXTE, fontWeight: 600, fontSize: 26, lineHeight: 1.25, color: fort ? "#FFF1E3" : P.creme, marginTop: 8, opacity: 0.92 }}>{o.texte}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: V ? 60 : 0, right: V ? 60 : 0, bottom: V ? 130 : 70, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "20px 44px", borderRadius: 999, background: P.creme, color: P.nuit, fontFamily: TITRE, fontWeight: 800, fontSize: V ? 42 : 44, textAlign: "center", lineHeight: 1.2, transform: `scale(${badge})`, boxShadow: "0 20px 50px rgba(0,0,0,0.4)" }}>
          Aucun serveur à acheter · Aucun logiciel à installer
        </div>
      </div>
      {OFFRE.map((_, i) => <Son key={i} nom="pop" a={36 + i * 24} volume={0.35} />)}
      <Son nom="ding" a={190} volume={0.5} />
    </AbsoluteFill>
  );
};
