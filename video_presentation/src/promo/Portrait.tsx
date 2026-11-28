import React, { useState } from "react";
import { AbsoluteFill, Series, interpolate, useCurrentFrame } from "remotion";
import { FormatFournisseur } from "../composants/Format";
import { Son } from "../composants/Son";
import { FondMarque } from "./composants/Logo";
import { MusiquePromo, ORDRE_PROMO, VOLETS, Volet } from "./Promo";
import { DUREES_PROMO, P, entre } from "./theme";

/** Zone de la scène paysage (1920 × 1080) montrée dans un plan : coin haut-gauche et largeur. */
type Zone = { x: number; y: number; l: number };
type Cadrage = { a: Zone | ((f: number) => Zone); b: Zone | ((f: number) => Zone); natifDes?: number };

/** Passage progressif d'une zone à l'autre (mouvement de caméra). */
const glisse = (z1: Zone, z2: Zone, debut: number, fin: number) => (f: number): Zone => {
  const t = interpolate(f, [debut, fin], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) });
  return { x: z1.x + (z2.x - z1.x) * t, y: z1.y + (z2.y - z1.y) * t, l: z1.l + (z2.l - z1.l) * t };
};
const zoneA = (z: Cadrage["a"], f: number) => (typeof z === "function" ? z(f) : z);

// Plans portrait : deux cartes de 1000 × 640, l'une au-dessus de l'autre.
const CARTE = { l: 1000, h: 640, x: 40, ya: 380, yb: 1050 };

/** Cadrages des scènes jouées : plan du haut (a) et plan du bas (b). */
const CADRAGES: Partial<Record<keyof typeof DUREES_PROMO, Cadrage>> = {
  probleme: { a: { x: 120, y: 180, l: 1000 }, b: { x: 900, y: 180, l: 1000 }, natifDes: 340 },
  serveuse: { a: { x: 0, y: 330, l: 1000 }, b: { x: 880, y: 260, l: 1000 } },
  caisse: { a: { x: 0, y: 300, l: 1060 }, b: { x: 1000, y: 250, l: 920 } },
  stock: { a: { x: 60, y: 300, l: 960 }, b: { x: 900, y: 110, l: 1020 } },
  patron: { a: { x: 0, y: 280, l: 1200 }, b: glisse({ x: 1190, y: 160, l: 700 }, { x: 900, y: 220, l: 1000 }, 152, 184) },
};

const Plan: React.FC<{ zone: Zone; y: number; f: number; debut: number; children: React.ReactNode }> = ({ zone, y, f, debut, children }) => {
  const e = entre(f, debut, 16);
  const s = CARTE.l / zone.l;
  return (
    <div style={{
      position: "absolute", left: CARTE.x, top: y, width: CARTE.l, height: CARTE.h, borderRadius: 40, overflow: "hidden",
      border: "3px solid rgba(255,246,232,0.16)", boxShadow: "0 30px 70px rgba(0,0,0,0.5)",
      opacity: e, transform: `translateY(${(1 - e) * 60}px)`,
    }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(${-zone.x * s}px, ${-zone.y * s}px) scale(${s})` }}>
        {children}
      </div>
    </div>
  );
};

/** Scène jouée en portrait : deux plans de la même scène, titres et légendes recomposés. */
const DeuxPlans: React.FC<{ C: React.FC; cadrage: Cadrage }> = ({ C, cadrage }) => {
  const f = useCurrentFrame();
  const [cible, setCible] = useState<HTMLDivElement | null>(null);
  const natif = cadrage.natifDes !== undefined && f >= cadrage.natifDes;
  return (
    <AbsoluteFill style={{ background: P.nuit }}>
      <FondMarque f={f} lignes={false} />
      <div style={{ display: natif ? "none" : "block" }}>
        <Plan zone={zoneA(cadrage.a, f)} y={CARTE.ya} f={f} debut={0}>
          <FormatFournisseur value={{ portrait: false, sons: true, habillage: "portail", cible }}>
            <C />
          </FormatFournisseur>
        </Plan>
        <Plan zone={zoneA(cadrage.b, f)} y={CARTE.yb} f={f} debut={5}>
          <FormatFournisseur value={{ portrait: false, sons: false, habillage: "aucun", cible: null }}>
            <C />
          </FormatFournisseur>
        </Plan>
      </div>
      {natif && (
        <FormatFournisseur value={{ portrait: true, sons: false, habillage: "normal", cible: null }}>
          <C />
        </FormatFournisseur>
      )}
      <AbsoluteFill ref={setCible} style={{ pointerEvents: "none", display: natif ? "none" : "block" }} />
    </AbsoluteFill>
  );
};

/** Scène recomposée nativement pour l'écran vertical. */
const Natif: React.FC<{ C: React.FC }> = ({ C }) => (
  <FormatFournisseur value={{ portrait: true, sons: true, habillage: "normal", cible: null }}>
    <C />
  </FormatFournisseur>
);

/** Vidéo publicitaire MonRestoDjaz au format portrait (stories, Reels, TikTok, statut WhatsApp). */
export const PromoPortrait: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: P.nuit }}>
      <Series>
        {ORDRE_PROMO.map(({ cle, C }) => {
          const cadrage = CADRAGES[cle];
          return (
            <Series.Sequence key={cle} durationInFrames={DUREES_PROMO[cle]} name={cle}>
              {cadrage ? <DeuxPlans C={C} cadrage={cadrage} /> : <Natif C={C} />}
            </Series.Sequence>
          );
        })}
      </Series>
      {VOLETS.map((v) => <Volet key={v} f={f} coupe={v} />)}
      {VOLETS.map((v) => <Son key={`s${v}`} nom="whoosh" a={v - 12} volume={0.4} />)}
      <MusiquePromo />
    </AbsoluteFill>
  );
};
