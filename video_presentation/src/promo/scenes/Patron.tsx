import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Doigt, Tablette, Telephone } from "../../composants/Appareils";
import { CanapeAssise, CanapeDos, Legende, Particules, Vignette } from "../../composants/Decor";
import { Icone } from "../../composants/Icone";
import { Personnage } from "../../composants/Personnage";
import { Son } from "../../composants/Son";
import { useFormat } from "../../composants/Format";
import { EtapeDemo } from "../composants/Bandeau";
import { SalonPortrait } from "../composants/FondPortrait";
import { DUREES_PROMO, IC, P, TEXTE, easeInOut, ressort } from "../theme";

const D = DUREES_PROMO.patron;
const NOTIF = 36;
const VALIDER = 124;
const TABLEAU = 168;
/** Position du bouton « Valider » sur la capture du téléphone (en %). */
export const VALIDER_TEL = { x: 63.5, y: 39.6 };

export const Patron: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const notif = ressort(f, NOTIF, 12, 150);
  const notifSortie = interpolate(f, [96, 108], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const valide = ressort(f, VALIDER + 4, 11, 170);
  const versGauche = interpolate(f, [TABLEAU - 10, TABLEAU + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOut });
  const tab = ressort(f, TABLEAU, 14, 100);
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ overflow: "hidden", opacity: sortie }}>
      {V ? <SalonPortrait f={f} /> : <AbsoluteFill style={{ background: `linear-gradient(180deg, ${P.nuit2} 0%, #182C5A 60%, ${P.nuit} 100%)` }} />}
      {!V && <div style={{ position: "absolute", left: -200, top: 120, width: 1100, height: 900, background: "radial-gradient(ellipse at 40% 30%, rgba(255,170,90,0.26), rgba(0,0,0,0) 65%)" }} />}
      {!V && <Particules f={f} n={16} couleur={P.or} />}
      <CanapeDos x={V ? -40 : -60} y={V ? 827 : 620} largeur={V ? 720 : 820} />
      <div style={{ position: "absolute", left: V ? 20 : 40, top: V ? 560 : 330 }}>
        <Personnage type="patron" f={f} expression={f > VALIDER + 4 ? "joie" : f > NOTIF ? "neutre" : "sourire"} assis hauteur={V ? 700 : 760}
          brasD={[22, -128]} objetD="telephone" brasG={[12, 8]} regard={1} tete={f > VALIDER ? -3 : 3} inscription="" />
      </div>
      <CanapeAssise x={V ? -40 : -60} y={V ? 1025 : 835} largeur={V ? 720 : 820} />
      <div style={{ position: "absolute", left: V ? 60 : 1500, top: V ? 1010 : 220, padding: "12px 24px", borderRadius: 999, background: "rgba(255,246,232,0.12)", fontFamily: TEXTE, fontWeight: 700, fontSize: 30, color: P.creme, display: "flex", gap: 10, alignItems: "center" }}>
        <Icone code={IC.horloge} taille={34} couleur={P.orange} /> 21 h 40 · à la maison
      </div>

      {/* Téléphone du patron */}
      <div style={{ position: "absolute", left: V ? 650 : interpolate(versGauche, [0, 1], [880, 640]), top: V ? interpolate(versGauche, [0, 1], [500, 440]) : 300, transform: `scale(${interpolate(versGauche, [0, 1], [1, V ? 0.84 : 0.86])})`, transformOrigin: "50% 0" }}>
        <Telephone f={f} largeur={300} style={{ position: "relative" }}
          plans={[{ src: "promo/ecrans/telephone-validations", debut: 0 }]}
          dessus={
            <>
              <Doigt f={f} apparition={90} disparition={VALIDER + 10} taille={110} points={[{ f: VALIDER, x: VALIDER_TEL.x, y: VALIDER_TEL.y }]} />
              {f >= VALIDER + 4 && (
                <div style={{ position: "absolute", left: "5%", right: "5%", top: "22%", height: "25%", borderRadius: 22, background: "rgba(22,163,74,0.95)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, transform: `scale(${valide})`, color: "#fff", fontFamily: TEXTE, fontWeight: 800, fontSize: 30 }}>
                  <Icone code={IC.ok} taille={64} couleur="#fff" />
                  Validé
                </div>
              )}
            </>
          }
        />
      </div>

      {/* Notification */}
      {f >= NOTIF && f < 110 && (
        <div style={{
          position: "absolute", left: V ? 60 : 1220, top: V ? 380 : 300, width: V ? 904 : 580, padding: "24px 28px", borderRadius: 28, background: "rgba(255,253,247,0.97)",
          boxShadow: "0 30px 70px rgba(0,0,0,0.5)", transform: `translateY(${(1 - notif) * -260}px)`, opacity: Math.min(1, notif * 1.4) * notifSortie,
          display: "flex", gap: 20, alignItems: "center",
        }}>
          <div style={{ width: 80, height: 80, borderRadius: 22, background: P.orange, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Icone code={IC.cloche} taille={48} couleur="#fff" />
          </div>
          <div>
            <div style={{ fontFamily: TEXTE, fontWeight: 800, fontSize: 34, color: P.texte }}>Demande d'annulation</div>
            <div style={{ fontFamily: TEXTE, fontWeight: 600, fontSize: 28, color: "#5B6577" }}>Fatou · 3 Flag · table 2</div>
          </div>
        </div>
      )}

      {/* Tableau de bord */}
      {f >= TABLEAU - 2 && (
        <div style={{ position: "absolute", left: V ? 60 : 1000, top: V ? 1100 : 330, transform: `${V ? `translateY(${(1 - tab) * 900}px)` : `translateX(${(1 - tab) * 1000}px)`} rotate(${(1 - tab) * 6}deg)`, opacity: Math.min(1, tab * 1.5) }}>
          <Tablette f={f} largeur={V ? 960 : 820} style={{ position: "relative" }}
            plans={[{ src: "promo/ecrans/tableau-de-bord", debut: 0, zoom: { f: [TABLEAU + 36, TABLEAU + 70, D - 20, D], s: [1, 1.9, 1.9, 1.9], x: 34, y: 24 } }]}
          />
        </div>
      )}
      {f >= TABLEAU + 74 && (
        <div style={{ position: "absolute", left: V ? 450 : 1000, top: V ? 1004 : 230, padding: "14px 28px", borderRadius: 999, background: P.vert, color: "#fff", fontFamily: TEXTE, fontWeight: 800, fontSize: 34, transform: `scale(${ressort(f, TABLEAU + 74, 11, 170)})`, display: "flex", gap: 12, alignItems: "center", boxShadow: `0 0 40px ${P.vert}88` }}>
          <Icone code={IC.hausse} taille={40} couleur="#fff" /> Chiffre du jour, en direct
        </div>
      )}

      <EtapeDemo f={f} numero={4} titre="Le patron suit tout, à distance" fin={TABLEAU + 64} />
      <Legende f={f} debut={TABLEAU + 10} fin={D - 6} texte="Il valide, contrôle et suit ses ventes, où qu'il soit." accent={["valide,", "contrôle", "suit"]} y={950} />
      <Vignette />

      <Son nom="notification" a={NOTIF} volume={0.65} />
      <Son nom="clic" a={VALIDER} />
      <Son nom="ding" a={VALIDER + 4} volume={0.6} />
      <Son nom="whoosh" a={TABLEAU - 6} volume={0.45} />
    </AbsoluteFill>
  );
};
