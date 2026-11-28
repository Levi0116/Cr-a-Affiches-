import React from "react";
import { interpolate, useVideoConfig } from "remotion";
import { PRODUIT } from "../config";
import { P, TITRE, ressort, entre } from "../theme";

/** Logomark MonRestoDjaz : cloche de service stylisée + éclat. */
export const Emblème: React.FC<{ taille?: number; f?: number; debut?: number }> = ({ taille = 160, f = 999, debut = 0 }) => {
  const s = ressort(f, debut, 11, 130);
  const eclat = entre(f, debut + 10, 16);
  return (
    <svg width={taille} height={taille} viewBox="0 0 200 200" style={{ transform: `scale(${s}) rotate(${(1 - s) * -20}deg)`, overflow: "visible" }}>
      <defs>
        <linearGradient id="fondLogo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={P.nuit2} />
          <stop offset="1" stopColor={P.nuit} />
        </linearGradient>
        <linearGradient id="cloche" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={P.orangeClair} />
          <stop offset="1" stopColor={P.orange} />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="188" height="188" rx="48" fill="url(#fondLogo)" stroke={P.orange} strokeWidth="5" />
      {/* Cloche de service */}
      <path d="M44 128 Q46 70 100 66 Q154 70 156 128 Z" fill="url(#cloche)" />
      <rect x="34" y="128" width="132" height="14" rx="7" fill={P.creme} />
      <circle cx="100" cy="58" r="9" fill={P.creme} />
      {/* Reflet */}
      <path d="M66 112 Q70 86 96 80" stroke={P.creme} strokeOpacity="0.55" strokeWidth="7" strokeLinecap="round" fill="none" />
      {/* Éclat « Djaz » */}
      <g transform={`translate(150 52) scale(${eclat}) rotate(${eclat * 20})`}>
        <path d="M0 -20 L5 -5 L20 0 L5 5 L0 20 L-5 5 L-20 0 L-5 -5 Z" fill={P.or} />
      </g>
    </svg>
  );
};

/** Logo complet : emblème + nom (lettres qui apparaissent une à une). */
export const LogoProduit: React.FC<{ f: number; debut?: number; taille?: number; horizontal?: boolean; clair?: boolean }> = ({
  f, debut = 0, taille = 120, horizontal = true, clair = false,
}) => {
  const lettresA = PRODUIT.nomA.split("");
  const lettresB = PRODUIT.nomB.split("");
  const lettre = (c: string, i: number, couleur: string, italique = false) => {
    const e = entre(f, debut + 8 + i * 2, 14);
    return (
      <span key={i} style={{ display: "inline-block", opacity: e, transform: `translateY(${(1 - e) * 30}px)`, color: couleur, fontStyle: italique ? "italic" : "normal" }}>
        {c}
      </span>
    );
  };
  return (
    <div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", alignItems: "center", gap: taille * 0.22 }}>
      <Emblème taille={taille} f={f} debut={debut} />
      <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: taille * 0.62, letterSpacing: -1, lineHeight: 1, whiteSpace: "nowrap" }}>
        {lettresA.map((c, i) => lettre(c, i, clair ? P.texte : P.blanc))}
        {lettresB.map((c, i) => lettre(c, i + lettresA.length, P.orange, true))}
      </div>
    </div>
  );
};

/** Fond « nuit » de marque avec halos et lignes diagonales animées. */
export const FondMarque: React.FC<{ f: number; halo?: string; lignes?: boolean }> = ({ f, halo = P.orange, lignes = true }) => {
  const { width: W, height: H } = useVideoConfig();
  return (
  <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 85% 75% at 50% 40%, ${P.nuit2} 0%, ${P.nuit} 72%)`, overflow: "hidden" }}>
    <div style={{
      position: "absolute", width: 1300, height: 1300, left: W / 2 - 650 + Math.sin(f / 70) * 120, top: H * 0.35 - 650, borderRadius: "50%",
      background: `radial-gradient(circle, ${halo}40 0%, ${halo}00 62%)`,
    }} />
    <div style={{
      position: "absolute", width: 900, height: 900, left: W * 0.78 - 450, top: H * 0.83 - 450 + Math.cos(f / 60) * 60, borderRadius: "50%",
      background: `radial-gradient(circle, ${P.bleu}66 0%, ${P.bleu}00 65%)`,
    }} />
    {lignes && (
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.08 }}>
        {Array.from({ length: 18 }).map((_, i) => {
          const x = ((i * 160 + f * 1.5) % 2880) - 480 - (H - 1080) * 0.57;
          return <line key={i} x1={x} y1={H} x2={x + H * 0.574} y2={0} stroke={P.creme} strokeWidth={i % 3 === 0 ? 3 : 1} />;
        })}
      </svg>
    )}
  </div>
  );
};

/** Bandeau de texte style « pub » (mots qui claquent un à un). */
export const TexteChoc: React.FC<{ f: number; debut: number; texte: string; taille?: number; accent?: string[]; couleur?: string; centre?: boolean }> = ({
  f, debut, texte, taille = 104, accent = [], couleur = P.blanc, centre = true,
}) => (
  <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: taille, lineHeight: 1.06, color: couleur, textAlign: centre ? "center" : "left", letterSpacing: -1.5 }}>
    {texte.split(" ").map((m, i) => {
      const s = ressort(f, debut + i * 3, 13, 210);
      const o = interpolate(f, [debut + i * 3, debut + i * 3 + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const estAccent = accent.some((a) => m.toLowerCase().replace(/[.,!?]/g, "").includes(a.toLowerCase()));
      return (
        <span key={i} style={{ display: "inline-block", marginRight: "0.24em", opacity: o, transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 40}px)`, color: estAccent ? P.orange : undefined }}>
          {m}
        </span>
      );
    })}
  </div>
);
