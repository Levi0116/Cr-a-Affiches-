import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Personnage } from "../../composants/Personnage";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { DUREES_PROMO, P, TEXTE, TITRE, entre, milliers, ressort } from "../theme";

const D = DUREES_PROMO.resultats;

const Stat: React.FC<{ f: number; debut: number; valeur: (t: number) => string; texte: string; couleur: string; V?: boolean }> = ({ f, debut, valeur, texte, couleur, V = false }) => {
  const s = ressort(f, debut, 12, 130);
  const t = interpolate(f, [debut + 4, debut + 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  return (
    <div style={{ width: V ? "100%" : 520, height: V ? 190 : 270, borderRadius: 34, background: "#fff", padding: V ? "24px 34px" : "30px 36px", boxShadow: "0 30px 70px rgba(10,18,38,0.18)", ...(V ? { borderLeft: `14px solid ${couleur}`, display: "flex", alignItems: "center", gap: 30, boxSizing: "border-box" as const } : { borderTop: `10px solid ${couleur}` }), transform: `translateY(${(1 - s) * 100}px)`, opacity: Math.min(1, s * 1.5) }}>
      <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: V ? 96 : 104, lineHeight: 1, color: couleur, whiteSpace: "nowrap", minWidth: V ? 410 : undefined }}>{valeur(t)}</div>
      <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: V ? 46 : 44, lineHeight: 1.15, color: P.texte, marginTop: V ? 0 : 16 }}>{texte}</div>
    </div>
  );
};

/** Bénéfices et résultats (chiffres tirés des tests réels). */
export const Resultats: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const saut = (d: number) => (f > d ? Math.max(0, Math.sin((f - d) / 7)) * 14 : 0);
  const tablier = { inscription: "", couleurTablier: P.nuit2 };
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 80% at 50% 30%, #FFFFFF, ${P.creme} 60%, #F3E3C8)`, overflow: "hidden", opacity: sortie }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 140 : 70, padding: V ? "0 60px" : 0, lineHeight: 1.08, textAlign: "center", fontFamily: TITRE, fontWeight: 800, fontSize: V ? 120 : 104, color: P.nuit, opacity: entre(f, 0, 14) }}>
        Plus de <span style={{ color: P.orange }}>sérénité</span>
      </div>
      <div style={{ position: "absolute", left: V ? 60 : 120, right: V ? 60 : 120, top: V ? 420 : 230, display: "flex", flexDirection: V ? "column" : "row", gap: V ? 24 : 0, justifyContent: "space-between" }}>
        <Stat f={f} debut={10} couleur={P.vert} valeur={(t) => `${Math.round(t * 100)} %`} texte="factures justes" V={V} />
        <Stat f={f} debut={18} couleur={P.orange} valeur={(t) => `${milliers(Math.round((1 - t) * 15) * 100)} F`} texte="d'écart de caisse*" V={V} />
        <Stat f={f} debut={26} couleur="#3B7BF2" valeur={(t) => (t < 1 ? `${Math.round(t * 24)} h` : "24 h/24")} texte="de suivi" V={V} />
      </div>
      <div style={{ position: "absolute", left: V ? 150 : 560, top: V ? 1130 : 520 }}>
        <div style={{ position: "absolute", left: 0, top: -saut(50) }}>
          <Personnage type="fatou" f={f} expression="joie" brasD={[150, 20]} brasG={[20, 10]} hauteur={V ? 640 : 560} graine={11} {...tablier} />
        </div>
        <div style={{ position: "absolute", left: V ? 260 : 230, top: -saut(58) }}>
          <Personnage type="koffi" f={f} expression="joie" brasG={[150, 20]} brasD={[150, 20]} hauteur={V ? 640 : 560} graine={12} />
        </div>
        <div style={{ position: "absolute", left: V ? 520 : 460, top: -saut(66) }}>
          <Personnage type="patron" f={f} expression="joie" brasD={[30, -120]} objetD="telephone" brasG={[150, 20]} hauteur={V ? 640 : 560} graine={13} />
        </div>
      </div>
      <div style={{ position: "absolute", left: V ? 0 : 60, right: V ? 0 : undefined, textAlign: V ? "center" : "left", bottom: V ? 40 : 40, fontFamily: TEXTE, fontWeight: 500, fontSize: 26, color: "#5B6478", opacity: entre(f, 90, 14) }}>
        * Soirée de test simulée
      </div>
      {[10, 18, 26].map((a) => <Son key={a} nom="ding" a={a} volume={0.4} />)}
    </AbsoluteFill>
  );
};
