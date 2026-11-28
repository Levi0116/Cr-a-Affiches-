import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { FondMarque } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.distance;
// Points sur le globe (longitude, latitude approximatives) : départ Abidjan.
const DEPART = { nom: "Abidjan", lon: -4, lat: 5 };
const VILLES = [
  { nom: "Dakar", lon: -17, lat: 14.7 },
  { nom: "Ouagadougou", lon: -1.5, lat: 12.4 },
  { nom: "Douala", lon: 9.7, lat: 4 },
  { nom: "Paris", lon: 2.3, lat: 48.8 },
  { nom: "Montréal", lon: -73.6, lat: 45.5 },
  { nom: "Kinshasa", lon: 15.3, lat: -4.3 },
];

/** « 100 % à distance » : un globe, des liaisons depuis Abidjan vers le monde. */
export const Distance: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const R = V ? 360 : 300;
  const cx = V ? 540 : 1340;
  const cy = V ? 1310 : 560;
  const rot = -10 + f * 0.25; // rotation lente
  const projeter = (lon: number, lat: number) => {
    const l = ((lon + rot) * Math.PI) / 180;
    const p = (lat * Math.PI) / 180;
    return { x: cx + R * Math.cos(p) * Math.sin(l), y: cy - R * Math.sin(p), visible: Math.cos(p) * Math.cos(l) > -0.1 };
  };
  const dep = projeter(DEPART.lon, DEPART.lat);
  const sortie = interpolate(f, [D - 10, D], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const services = ["Conception", "Déploiement", "Tests", "Assistance"];
  return (
    <AbsoluteFill style={{ opacity: sortie }}>
      <FondMarque f={f} halo="#3B7BF2" lignes={false} />
      <svg width={V ? 1080 : 1920} height={V ? 1920 : 1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="globe" cx="40%" cy="35%">
            <stop offset="0" stopColor="#2A4A8F" />
            <stop offset="1" stopColor="#0E1C3D" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R + 30} fill="#3B7BF2" opacity={0.12} />
        <circle cx={cx} cy={cy} r={R} fill="url(#globe)" stroke="#5B8DF5" strokeWidth={2} opacity={entre(f, 0, 14)} />
        {/* Méridiens et parallèles */}
        {[-60, -30, 0, 30, 60].map((lat) => (
          <ellipse key={`p${lat}`} cx={cx} cy={cy - R * Math.sin((lat * Math.PI) / 180)} rx={R * Math.cos((lat * Math.PI) / 180)} ry={R * Math.cos((lat * Math.PI) / 180) * 0.18} fill="none" stroke="#5B8DF5" strokeOpacity={0.25} />
        ))}
        {[0, 30, 60, 90, 120, 150].map((m) => {
          const a = (((m + rot) % 180) * Math.PI) / 180;
          return <ellipse key={`m${m}`} cx={cx} cy={cy} rx={Math.abs(R * Math.cos(a))} ry={R} fill="none" stroke="#5B8DF5" strokeOpacity={0.22} />;
        })}
        {/* Liaisons */}
        {VILLES.map((v, i) => {
          const c = projeter(v.lon, v.lat);
          const t = interpolate(f, [20 + i * 10, 50 + i * 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          if (!c.visible) return null;
          const mx = (dep.x + c.x) / 2;
          const my = Math.min(dep.y, c.y) - 90;
          const longueur = 600;
          return (
            <g key={v.nom}>
              <path d={`M${dep.x} ${dep.y} Q${mx} ${my} ${c.x} ${c.y}`} fill="none" stroke={P.orange} strokeWidth={4} strokeDasharray={longueur} strokeDashoffset={longueur * (1 - t)} strokeLinecap="round" />
              <circle cx={c.x} cy={c.y} r={10 * t} fill={P.or} />
              <text x={c.x + 14} y={c.y - 12} fill="#fff" fontFamily={TEXTE} fontWeight={700} fontSize={24} opacity={t}>{v.nom}</text>
            </g>
          );
        })}
        <circle cx={dep.x} cy={dep.y} r={14 + Math.sin(f / 5) * 3} fill={P.orange} stroke="#fff" strokeWidth={4} />
        <text x={dep.x - 20} y={dep.y + 46} fill={P.or} fontFamily={TITRE} fontWeight={800} fontSize={28}>Abidjan</text>
      </svg>
      <div style={{ position: "absolute", left: V ? 70 : 100, top: V ? 170 : 150, width: V ? 940 : 880 }}>
        <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: P.or, opacity: entre(f, 2, 14) }}>OÙ QUE VOUS SOYEZ</div>
        <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: V ? 116 : 104, color: "#fff", lineHeight: 1.02, opacity: entre(f, 6, 14), transform: `translateY(${(1 - entre(f, 6, 14)) * 30}px)` }}>
          100 % <span style={{ color: P.orange }}>à distance.</span>
        </div>
        <div style={{ fontFamily: TEXTE, fontWeight: 600, fontSize: 42, color: P.creme, marginTop: 20, lineHeight: 1.3, opacity: entre(f, 20, 14) }}>
          En Côte d'Ivoire comme à l'étranger : tout se fait en ligne.
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 34 }}>
          {services.map((s, i) => {
            const e = ressort(f, 50 + i * 9, 12, 180);
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 22px", borderRadius: 999, background: "rgba(255,255,255,0.08)", border: `2px solid ${P.orange}88`, transform: `scale(${e})`, opacity: Math.min(1, e), fontFamily: TEXTE, fontWeight: 700, fontSize: 36, color: "#fff" }}>
                <Icone code={IC.ok} taille={36} couleur={P.vert} /> {s}
              </div>
            );
          })}
        </div>
      </div>
      <Son nom="whoosh" a={18} volume={0.35} />
      {[0, 1, 2, 3].map((i) => <Son key={i} nom="pop" a={50 + i * 9} volume={0.3} />)}
    </AbsoluteFill>
  );
};
