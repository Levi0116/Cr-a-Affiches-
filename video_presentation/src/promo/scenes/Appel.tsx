import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icone } from "../../composants/Icone";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { PRODUIT } from "../config";
import { FondMarque, LogoProduit } from "../composants/Logo";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, entre, ressort } from "../theme";

const D = DUREES_PROMO.appel;

/** Appel à l'action final : logo, promesse, contacts. */
export const Appel: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: V } = useFormat();
  const noir = interpolate(f, [D - 34, D - 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const contacts = [
    { i: IC.telephone, t: `Appel et WhatsApp : ${PRODUIT.telephone}` },
    { i: IC.email, t: PRODUIT.email },
  ];
  return (
    <AbsoluteFill>
      <FondMarque f={f} />
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 260 : 150, display: "flex", justifyContent: "center" }}>
        <LogoProduit f={f} debut={4} taille={V ? 210 : 150} horizontal={!V} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 760 : 380, textAlign: "center", fontFamily: TITRE, fontWeight: 800, fontSize: V ? 86 : 84, lineHeight: 1.08, color: "#fff", opacity: entre(f, 34, 16), transform: `translateY(${(1 - entre(f, 34, 16)) * 30}px)`, padding: V ? "0 70px" : "0 120px" }}>
        Prêt à passer au <span style={{ color: P.orange }}>restaurant connecté ?</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 1100 : 540, display: "flex", justifyContent: "center" }}>
        <div style={{
          padding: "26px 58px", borderRadius: 999, background: `linear-gradient(135deg, ${P.orangeClair}, ${P.orange})`, color: "#fff", fontFamily: TITRE, fontWeight: 800, fontSize: V ? 54 : 60, whiteSpace: "nowrap",
          transform: `scale(${ressort(f, 60, 10, 170) * (1 + Math.sin(f / 9) * 0.015)})`, boxShadow: `0 24px 70px ${P.orange}88`,
        }}>
          {PRODUIT.appelAction}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: V ? 1310 : 720, display: "flex", flexDirection: "column", alignItems: "center", gap: V ? 24 : 20 }}>
        {contacts.map((c, i) => {
          const s = ressort(f, 90 + i * 10, 12, 160);
          return (
            <div key={c.t} style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 34px 14px 18px", borderRadius: 999, background: "rgba(255,246,232,0.08)", border: `2px solid ${P.or}66`, transform: `scale(${s})`, opacity: Math.min(1, s), fontFamily: TEXTE, fontWeight: 700, fontSize: V ? 38 : 46, color: P.creme, whiteSpace: "nowrap" }}>
              <span style={{ width: 64, height: 64, borderRadius: "50%", background: i === 0 ? P.vert : P.orange, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icone code={c.i} taille={40} couleur="#fff" />
              </span>
              {c.t}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: V ? 130 : 60, padding: V ? "0 80px" : 0, lineHeight: 1.35, textAlign: "center", fontFamily: TEXTE, fontWeight: 600, fontSize: V ? 38 : 34, color: P.or, opacity: entre(f, 130, 14) }}>
        Hébergement et nom de domaine inclus · Installation à distance, partout dans le monde
      </div>
      <AbsoluteFill style={{ background: "#000", opacity: noir }} />
      <Son nom="pop" a={6} volume={0.5} />
      <Son nom="ding" a={62} volume={0.5} />
      {[0, 1].map((i) => <Son key={i} nom="clic" a={90 + i * 10} volume={0.35} />)}
    </AbsoluteFill>
  );
};
