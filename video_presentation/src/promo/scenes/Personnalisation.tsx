import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Tablette, Telephone } from "../../composants/Appareils";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { EXEMPLES } from "../config";
import { FondMarque } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.personnalisation;
const PAS = 96; // durée d'un exemple

/** « À votre image » : logo, nom et couleurs du restaurant changent sous nos yeux. */
export const Personnalisation: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const idx = Math.min(EXEMPLES.length - 1, Math.max(0, Math.floor((f - 40) / PAS)));
  const ex = EXEMPLES[idx];
  const debutEx = 40 + idx * PAS;
  // Teinte : transition douce entre exemples.
  const precedent = EXEMPLES[Math.max(0, idx - 1)].teinte;
  const teinte = interpolate(f, [debutEx, debutEx + 14], [idx === 0 ? ex.teinte : precedent, ex.teinte], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sTab = ressort(f, 8, 14, 100);
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lettres = Math.floor(interpolate(f, [debutEx, debutEx + 20], [0, ex.nom.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const points = [
    { t: "Votre logo", i: IC.restaurant },
    { t: "Votre nom", i: IC.ardoise },
    { t: "Vos couleurs", i: IC.palette },
    { t: "Vos menus et vos prix", i: IC.ticket },
    { t: "Vos tables et vos zones", i: IC.table },
    { t: "Vos comptes et vos postes", i: IC.equipe },
  ];
  return (
    <AbsoluteFill style={{ opacity: sortie }}>
      <FondMarque f={f} halo={`hsl(${25 + teinte}, 95%, 55%)`} />
      <div style={{ position: "absolute", left: V ? 70 : 100, right: V ? 70 : undefined, top: V ? 150 : 90, opacity: entre(f, 2, 16) }}>
        <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: P.or }}>100 % PERSONNALISABLE</div>
        <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: V ? 96 : 92, color: "#fff", lineHeight: 1.05 }}>
          Votre restaurant, <span style={{ color: P.orange }}>à votre image.</span>
        </div>
      </div>
      {/* Appareils recolorés */}
      <div style={{ position: "absolute", left: V ? 60 : 100, top: V ? 560 : 330, transform: `translateY(${(1 - sTab) * 200}px)`, opacity: Math.min(1, sTab * 1.5), filter: `hue-rotate(${teinte}deg)` }}>
        <Tablette f={f} plans={[{ src: "promo/ecrans/accueil", debut: 0 }]} largeur={V ? 960 : 980} style={{ position: "relative" }} />
      </div>
      <div style={{ position: "absolute", left: V ? 790 : 980, top: V ? 880 : 400, transform: `translateY(${(1 - ressort(f, 18, 14, 100)) * 240}px)`, filter: `hue-rotate(${teinte}deg)` }}>
        <Telephone f={f} plans={[{ src: "promo/ecrans/telephone-tableau", debut: 0 }]} largeur={250} style={{ position: "relative" }} />
      </div>
      {/* Nom du restaurant qui s'écrit */}
      {f >= 40 && (
        <div style={{ position: "absolute", left: V ? 90 : 140, top: V ? 530 : 310, padding: "14px 26px", borderRadius: 18, background: "rgba(10,18,38,0.9)", border: `3px solid hsl(${25 + teinte}, 95%, 55%)`, fontFamily: TITRE, fontWeight: 800, fontSize: 46, color: "#fff", boxShadow: "0 20px 40px rgba(0,0,0,0.4)" }}>
          {ex.nom.slice(0, lettres)}
          <span style={{ opacity: f % 20 < 10 ? 1 : 0, color: P.orange }}>|</span>
        </div>
      )}
      {/* Liste des éléments personnalisables */}
      <div style={{ position: "absolute", left: V ? 90 : 1300, top: V ? 1310 : 330, display: "flex", flexDirection: "column", gap: V ? 16 : 18 }}>
        {points.map((p, i) => {
          const s = ressort(f, 30 + i * 16, 12, 170);
          return (
            <div key={p.t} style={{ display: "flex", alignItems: "center", gap: 18, transform: `translateX(${(1 - s) * 120}px)`, opacity: Math.min(1, s) }}>
              <div style={{ width: 64, height: 64, borderRadius: 20, background: P.vert, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icone code={IC.ok} taille={42} couleur="#fff" />
              </div>
              <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 42, color: "#fff" }}>{p.t}</div>
            </div>
          );
        })}
      </div>
      {/* Pastilles de couleur */}
      <div style={{ position: "absolute", left: V ? 90 : 140, ...(V ? { top: 1206 } : { bottom: 70 }), display: "flex", gap: 16, alignItems: "center", opacity: entre(f, 40, 12) }}>
        {EXEMPLES.map((e, i) => (
          <div key={e.nom} style={{ width: i === idx ? 64 : 46, height: i === idx ? 64 : 46, borderRadius: "50%", background: `hsl(${25 + e.teinte}, 95%, 55%)`, border: i === idx ? "5px solid #fff" : "3px solid rgba(255,255,255,0.4)" }} />
        ))}
        <div style={{ fontFamily: TEXTE, fontWeight: 600, fontSize: 32, color: P.creme, marginLeft: 12 }}>Exemples fictifs</div>
      </div>
      {EXEMPLES.map((_, i) => <Son key={i} nom="whoosh-court" a={40 + i * PAS} volume={0.35} />)}
      {[0, 1, 2, 3, 4, 5].map((i) => <Son key={`p${i}`} nom="clic" a={30 + i * 16} volume={0.3} />)}
    </AbsoluteFill>
  );
};
