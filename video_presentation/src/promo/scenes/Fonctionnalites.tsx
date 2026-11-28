import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { FondMarque } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.fonctionnalites;
const CARTES = [
  { t: "Plan de salle en direct", i: IC.table },
  { t: "Commande en 3 touches", i: IC.doigt },
  { t: "Factures et tickets", i: IC.ticket },
  { t: "Encaissement et monnaie", i: IC.billets },
  { t: "Partage d'addition", i: IC.partage },
  { t: "Ardoises clients", i: IC.ardoise },
  { t: "Stock automatique", i: IC.stock },
  { t: "Alertes et validations", i: IC.cloche },
  { t: "Rapports et PDF complet", i: IC.rapports },
  { t: "Fonctionne sans internet", i: IC.horsLigne },
  { t: "Accès par poste et code", i: IC.bouclier },
  { t: "Sans Play Store", i: IC.telephone },
];
const MUR = ["salle", "caisse", "tableau-de-bord", "stock", "rapports", "commande", "encaissement", "validations"];
const COULEURS = [P.orange, P.vert, "#3B7BF2", P.or];

export const Fonctionnalites: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const sortie = interpolate(f, [D - 16, D], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const projecteur = interpolate(f, [170, 440], [-1, 13], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <FondMarque f={f} lignes={false} />
      <div style={{ position: "absolute", left: -400, top: -300, width: 2800, height: 1800, transform: "perspective(1800px) rotateX(28deg) rotateZ(-12deg)", opacity: 0.14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 640px)", gap: 40, transform: `translateY(${-f * 1.3}px)` }}>
          {[...MUR, ...MUR, ...MUR].map((m, i) => (
            <Img key={i} src={staticFile(`promo/ecrans/${m}.png`)} style={{ width: 640, height: 400, objectFit: "cover", borderRadius: 18 }} />
          ))}
        </div>
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 55%, ${P.nuit}55, ${P.nuit}F0)` }} />
      <AbsoluteFill style={{ transform: `scale(${1 + sortie * 0.08})`, opacity: 1 - sortie }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: V ? 150 : 90, textAlign: "center", padding: V ? "0 60px" : 0, opacity: entre(f, 2, 16) }}>
          <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: P.or }}>TOUT EST INCLUS</div>
          <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: V ? 88 : 92, lineHeight: 1.08, color: "#fff" }}>Tout ce qu'il faut pour le service</div>
        </div>
        <div style={{ position: "absolute", left: V ? 50 : 110, right: V ? 50 : 110, top: V ? 520 : 320, display: "grid", gridTemplateColumns: V ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: V ? 20 : 22 }}>
          {CARTES.map((c, i) => {
            const s = ressort(f, 20 + i * 11, 12, 140);
            const lum = Math.max(0, 1 - Math.abs(projecteur - i) / 1.2);
            const coul = COULEURS[i % COULEURS.length];
            return (
              <div key={c.t} style={{
                height: V ? 186 : 196, borderRadius: 28, padding: V ? "22px 22px" : "24px 26px", display: "flex", alignItems: "center", gap: 20,
                background: `linear-gradient(150deg, rgba(255,255,255,${0.09 + lum * 0.08}), rgba(255,255,255,0.03))`,
                border: `2px solid ${lum > 0.1 ? coul : "rgba(255,246,232,0.14)"}`, boxShadow: lum > 0.1 ? `0 0 ${46 * lum}px ${coul}99` : "0 18px 36px rgba(0,0,0,0.3)",
                transform: `translateY(${(1 - s) * 120 - lum * 12}px) scale(${0.85 + 0.15 * Math.min(1, s)})`, opacity: Math.min(1, s * 1.5),
              }}>
                <div style={{ width: 92, height: 92, flexShrink: 0, borderRadius: 26, background: coul, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 12px 26px ${coul}66` }}>
                  <Icone code={c.i} taille={56} couleur="#fff" />
                </div>
                <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 38, lineHeight: 1.12, color: "#fff" }}>{c.t}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {CARTES.map((_, i) => (i % 3 === 0 ? <Son key={i} nom="pop" a={20 + i * 11} volume={0.35} /> : null))}
      <Son nom="whoosh" a={170} volume={0.3} />
    </AbsoluteFill>
  );
};
