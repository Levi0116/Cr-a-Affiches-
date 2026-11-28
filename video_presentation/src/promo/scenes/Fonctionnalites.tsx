import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { useFormat } from "../../composants/Format";
import { Icone } from "../../composants/Icone";
import { Son } from "../../composants/Son";
import { FondMarque } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.fonctionnalites;
/** Huit fonctions clés : une grande icône, un ou deux mots. */
const TUILES = [
  { t: "Salle", i: IC.table },
  { t: "Commandes", i: IC.doigt },
  { t: "Factures", i: IC.ticket },
  { t: "Caisse", i: IC.billets },
  { t: "Stock", i: IC.stock },
  { t: "Alertes", i: IC.cloche },
  { t: "Rapports", i: IC.rapports },
  { t: "Hors ligne", i: IC.horsLigne },
];
const MUR = ["salle", "caisse", "tableau-de-bord", "stock", "rapports", "commande", "encaissement", "validations"];
const COULEURS = [P.orange, P.vert, "#3B7BF2", P.or];
const PAS = 9;

export const Fonctionnalites: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const sortie = interpolate(f, [D - 14, D], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vague = interpolate(f, [20 + TUILES.length * PAS + 10, D - 20], [-1, TUILES.length + 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <FondMarque f={f} lignes={false} />
      <div style={{ position: "absolute", left: -400, top: -300, width: 2800, height: 2800, transform: "perspective(1800px) rotateX(28deg) rotateZ(-12deg)", opacity: 0.14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 640px)", gap: 40, transform: `translateY(${-f * 1.6}px)` }}>
          {[...MUR, ...MUR, ...MUR, ...MUR].map((m, i) => (
            <Img key={i} src={staticFile(`promo/ecrans/${m}.png`)} style={{ width: 640, height: 400, objectFit: "cover", borderRadius: 18 }} />
          ))}
        </div>
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 55%, ${P.nuit}55, ${P.nuit}F0)` }} />
      <AbsoluteFill style={{ transform: `scale(${1 + sortie * 0.08})`, opacity: 1 - sortie }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: V ? 170 : 70, textAlign: "center", fontFamily: TITRE, fontWeight: 800, fontSize: V ? 130 : 110, color: "#fff", opacity: entre(f, 2, 12), transform: `scale(${0.8 + 0.2 * ressort(f, 2, 12, 160)})` }}>
          Tout <span style={{ color: P.orange }}>inclus</span>
        </div>
        <div style={{
          position: "absolute", left: V ? 60 : 130, right: V ? 60 : 130, top: V ? 440 : 270, display: "grid",
          gridTemplateColumns: V ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: V ? 30 : 34,
        }}>
          {TUILES.map((c, i) => {
            const s = ressort(f, 20 + i * PAS, 11, 170);
            const lum = Math.max(0, 1 - Math.abs(vague - i) / 1.1);
            const coul = COULEURS[i % COULEURS.length];
            return (
              <div key={c.t} style={{
                height: V ? 300 : 330, borderRadius: 40, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22,
                background: `linear-gradient(150deg, rgba(255,255,255,${0.09 + lum * 0.1}), rgba(255,255,255,0.03))`,
                border: `3px solid ${lum > 0.1 ? coul : "rgba(255,246,232,0.14)"}`, boxShadow: lum > 0.1 ? `0 0 ${50 * lum}px ${coul}99` : "0 18px 36px rgba(0,0,0,0.3)",
                transform: `translateY(${(1 - s) * 140 - lum * 14}px) scale(${(0.6 + 0.4 * Math.min(1.1, s)) * (1 + lum * 0.05)})`, opacity: Math.min(1, s * 1.5),
              }}>
                <div style={{ width: 150, height: 150, borderRadius: 44, background: coul, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 16px 36px ${coul}66` }}>
                  <Icone code={c.i} taille={96} couleur="#fff" />
                </div>
                <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 54, color: "#fff" }}>{c.t}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {TUILES.map((_, i) => <Son key={i} nom="pop" a={20 + i * PAS} volume={0.3} />)}
    </AbsoluteFill>
  );
};

