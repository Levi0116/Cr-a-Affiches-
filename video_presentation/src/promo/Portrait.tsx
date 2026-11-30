import React from "react";
import { AbsoluteFill, Series, interpolate, spring, useCurrentFrame } from "remotion";
import { FormatFournisseur } from "../composants/Format";
import { MusiquePromo, ORDRE_PROMO, Volet } from "./Promo";
import { DUREES_PROMO, DUREES_WHATSAPP, DUREE_WHATSAPP, P, TEMPS_PROMO } from "./theme";
import { FPS } from "../theme";

const PORTRAIT = { portrait: true, sons: true, habillage: "normal", cible: null } as const;
type Plan = { cle: keyof typeof DUREES_PROMO; duree: number }[];
const debuts = (plan: Plan) => plan.reduce<number[]>((acc, p, i) => [...acc, i === 0 ? 0 : acc[i - 1] + plan[i - 1].duree], []);
const scene = (cle: keyof typeof DUREES_PROMO) => ORDRE_PROMO.find((o) => o.cle === cle)!.C;

/** Entrée « coup de poing » de chaque scène : léger zoom arrière rebondi. */
const Punch: React.FC<{ children: React.ReactNode; force?: number }> = ({ children, force = 1 }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 12, stiffness: 180, mass: 0.7 } });
  const zoom = 1 + (1 - s) * 0.14 * force;
  const rot = (1 - s) * -2.5 * force;
  return <AbsoluteFill style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }}>{children}</AbsoluteFill>;
};

/** Iris : un cercle orange s'ouvre puis découvre la scène suivante. */
const Iris: React.FC<{ f: number; coupe: number }> = ({ f, coupe }) => {
  if (f < coupe - 10 || f > coupe + 12) return null;
  const r1 = interpolate(f, [coupe - 10, coupe], [0, 1300], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const r2 = interpolate(f, [coupe, coupe + 12], [0, 1300], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {f < coupe ? (
        <div style={{ position: "absolute", left: 540 - r1, top: 960 - r1, width: r1 * 2, height: r1 * 2, borderRadius: "50%", background: P.orange }} />
      ) : (
        <AbsoluteFill style={{ background: P.orange, WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent ${r2}px, #000 ${r2 + 2}px)`, maskImage: `radial-gradient(circle at 50% 50%, transparent ${r2}px, #000 ${r2 + 2}px)` }} />
      )}
    </AbsoluteFill>
  );
};

/** Flash blanc bref sur la coupe. */
const Flash: React.FC<{ f: number; coupe: number; force?: number }> = ({ f, coupe, force = 0.85 }) => {
  if (f < coupe - 2 || f > coupe + 10) return null;
  const o = interpolate(f, [coupe - 2, coupe, coupe + 10], [0, force, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#fff", opacity: o, pointerEvents: "none" }} />;
};

/** Barres de lumière qui traversent l'écran sur les temps forts. */
const Rayons: React.FC<{ f: number }> = ({ f }) => {
  const mesure = 4 * TEMPS_PROMO;
  const k = Math.floor(f / mesure);
  const l = f - k * mesure;
  if (k % 2 === 1 || l > 18) return null;
  const x = interpolate(l, [0, 18], [-600, 1700]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      <div style={{ position: "absolute", left: x, top: -400, width: 160, height: 2800, transform: "rotate(18deg)", background: "linear-gradient(90deg, rgba(255,193,77,0), rgba(255,193,77,0.22), rgba(255,193,77,0))" }} />
    </AbsoluteFill>
  );
};

/** Montage vertical : scènes, couche d'effets rythmés (124 BPM) et musique. */
const MontageVertical: React.FC<{ plan: Plan; musique: string; duree: number }> = ({ plan, musique, duree }) => {
  const f = useCurrentFrame();
  const DEBUTS = debuts(plan);
  const COUPES = DEBUTS.slice(1);
  const DROP = DEBUTS[plan.findIndex((o) => o.cle === "revelation")];
  // Pulsation sur chaque temps de la musique, plus forte après le drop.
  const t = (f % TEMPS_PROMO) / TEMPS_PROMO;
  const actif = f >= DROP ? 1 : f < DEBUTS[1] ? 0.6 : 0.25;
  const pulse = 1 + 0.012 * actif * Math.exp(-t * 6);
  // Secousse sur le drop.
  const sec = f >= DROP && f < DROP + 14 ? (1 - (f - DROP) / 14) : 0;
  const dx = Math.sin(f * 2.7) * 16 * sec;
  const dy = Math.cos(f * 3.3) * 12 * sec;
  return (
    <FormatFournisseur value={PORTRAIT}>
      <AbsoluteFill style={{ background: P.nuit, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${pulse})` }}>
          <Series>
            {plan.map(({ cle, duree: d }) => {
              const C = scene(cle);
              return (
                <Series.Sequence key={cle} durationInFrames={d} name={cle}>
                  <Punch force={cle === "revelation" ? 1.6 : 1}>
                    <C />
                  </Punch>
                </Series.Sequence>
              );
            })}
          </Series>
        </AbsoluteFill>
        <Rayons f={f} />
        {COUPES.map((c, i) =>
          c === DROP ? <Flash key={c} f={f} coupe={c} force={1} /> : i % 3 === 0 ? <Volet key={c} f={f} coupe={c} /> : i % 3 === 1 ? <Iris key={c} f={f} coupe={c} /> : <Flash key={c} f={f} coupe={c} force={0.6} />,
        )}
        <MusiquePromo fichier={musique} duree={duree} />
      </AbsoluteFill>
    </FormatFournisseur>
  );
};

const PLAN_COMPLET: Plan = ORDRE_PROMO.map(({ cle }) => ({ cle, duree: DUREES_PROMO[cle] }));

/** Vidéo publicitaire MonRestoDjaz au format portrait (stories, Reels, TikTok). */
export const PromoPortrait: React.FC = () => (
  <MontageVertical plan={PLAN_COMPLET} musique="musique-promo.wav" duree={PLAN_COMPLET.reduce((a, b) => a + b.duree, 0)} />
);

/** Version courte (1 min 29) pour les diffusions WhatsApp. */
export const PromoWhatsApp: React.FC = () => <MontageVertical plan={DUREES_WHATSAPP} musique="musique-whatsapp.wav" duree={DUREE_WHATSAPP} />;
