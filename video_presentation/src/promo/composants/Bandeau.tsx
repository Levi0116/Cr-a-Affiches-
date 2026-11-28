import React from "react";
import { interpolate } from "remotion";
import { Habillage } from "../../composants/Format";
import { P, TEXTE, TITRE, entre } from "../theme";

/** Bandeau « pub » en bas d'écran : étiquette colorée + phrase. */
type PropsBandeau = { f: number; debut: number; fin: number; etiquette: string; texte: string; couleur?: string };
export const Bandeau: React.FC<PropsBandeau> = (p) => <Habillage paysage={<CorpsBandeau {...p} />} portrait={<CorpsBandeau {...p} vertical />} />;

const CorpsBandeau: React.FC<PropsBandeau & { vertical?: boolean }> = ({
  f, debut, fin, etiquette, texte, couleur = P.rouge, vertical = false,
}) => {
  if (f < debut || f > fin) return null;
  const e = entre(f, debut, 14);
  const s = interpolate(f, [fin - 8, fin], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const largeur = interpolate(f, [debut, debut + 16], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => 1 - Math.pow(1 - t, 3) });
  return (
    <div style={{ position: "absolute", left: vertical ? 40 : 100, right: vertical ? 40 : 100, bottom: vertical ? 80 : 90, opacity: s }}>
      <div style={{ display: "inline-block", background: couleur, color: "#fff", fontFamily: TEXTE, fontWeight: 800, fontSize: 34, letterSpacing: 4, padding: "10px 22px", borderRadius: "14px 14px 0 0", transform: `translateY(${(1 - e) * 20}px)`, opacity: e }}>
        {etiquette}
      </div>
      <div style={{ overflow: "hidden", width: `${largeur}%`, borderRadius: "0 18px 18px 18px", background: "rgba(10,18,38,0.92)", borderLeft: `10px solid ${couleur}`, boxShadow: "0 30px 60px rgba(0,0,0,0.45)" }}>
        <div style={{ padding: "24px 36px", fontFamily: TITRE, fontWeight: 800, fontSize: vertical ? 54 : 56, lineHeight: 1.1, color: "#fff", whiteSpace: vertical ? "normal" : "nowrap", minWidth: vertical ? 900 : undefined }}>{texte}</div>
      </div>
    </div>
  );
};

/** Titre d'étape de la démonstration (« 1 · En salle »). */
type PropsEtape = { f: number; numero: number; titre: string; fin: number };
export const EtapeDemo: React.FC<PropsEtape> = (p) => <Habillage paysage={<CorpsEtape {...p} />} portrait={<EtapeVerticale {...p} />} />;

/** Variante verticale : titre en tête d'écran, gardé toute la scène. */
const EtapeVerticale: React.FC<PropsEtape> = ({ f, numero, titre }) => {
  const e = entre(f, 2, 18);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 120, display: "flex", alignItems: "center", gap: 28, opacity: e, transform: `translateY(${(1 - e) * -40}px)` }}>
      <div style={{ width: 128, height: 128, flexShrink: 0, borderRadius: 36, background: `linear-gradient(135deg, ${P.orangeClair}, ${P.orange})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: TITRE, fontWeight: 800, fontSize: 76, color: "#fff", boxShadow: `0 18px 40px ${P.orange}66` }}>
        {numero}
      </div>
      <div>
        <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 28, letterSpacing: 6, color: P.or }}>COMMENT ÇA MARCHE</div>
        <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 66, color: "#fff", lineHeight: 1.05 }}>{titre}</div>
      </div>
    </div>
  );
};

const CorpsEtape: React.FC<PropsEtape> = ({ f, numero, titre, fin }) => {
  const e = entre(f, 2, 18);
  const s = interpolate(f, [fin - 10, fin], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 100, top: 90, display: "flex", alignItems: "center", gap: 26, opacity: e * s, transform: `translateX(${(1 - e) * -50}px)` }}>
      <div style={{ width: 112, height: 112, borderRadius: 32, background: `linear-gradient(135deg, ${P.orangeClair}, ${P.orange})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: TITRE, fontWeight: 800, fontSize: 66, color: "#fff", boxShadow: `0 18px 40px ${P.orange}66` }}>
        {numero}
      </div>
      <div>
        <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 30, letterSpacing: 6, color: P.or }}>COMMENT ÇA MARCHE</div>
        <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 84, color: "#fff", lineHeight: 1.05, textShadow: "0 6px 30px rgba(0,0,0,0.5)" }}>{titre}</div>
      </div>
    </div>
  );
};
