import React from "react";
import { AbsoluteFill } from "remotion";
import { SalleMaquis } from "../../composants/Decor";
import { Salon } from "../../scenes/Probleme";

/** Repères du décor portrait (1080 × 1920). */
export const SOL = 1060; // ligne du sol
const DECALAGE = SOL - 760; // décalage vertical du décor paysage

/** Salle du maquis pour l'écran vertical : mur haut, sol, guirlande. */
export const MaquisPortrait: React.FC<{ f: number; teinte?: number }> = ({ f, teinte = 0 }) => (
  <AbsoluteFill style={{ background: "#3B2416", overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: DECALAGE, width: 1080, height: 1080 }}>
      <SalleMaquis f={f} largeur={1080} teinte={teinte} />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: DECALAGE + 1076, bottom: 0, background: "linear-gradient(180deg,#3A2414,#24160C)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: DECALAGE, background: "radial-gradient(ellipse 70% 90% at 50% 100%, rgba(255,170,80,0.12), rgba(0,0,0,0))" }} />
    {/* Teinte appliquée aux zones hors du décor paysage */}
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: DECALAGE, background: `rgba(11,21,16,${teinte})` }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: DECALAGE + 1076, bottom: 0, background: `rgba(11,21,16,${teinte})` }} />
  </AbsoluteFill>
);

/** Salon du patron pour l'écran vertical (fenêtre sur la ville au centre). */
export const SalonPortrait: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: "#14213D", overflow: "hidden" }}>
    <div style={{ position: "absolute", left: -820, top: 260, width: 1920, height: 1080 }}>
      <Salon f={f} />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 260 + 1076, bottom: 0, background: "#0F1626" }} />
    {/* Lampe à gauche */}
    <div style={{ position: "absolute", left: 120, top: 0, width: 6, height: 420, background: "#222" }} />
    <div style={{ position: "absolute", left: 50, top: 410, width: 150, height: 90, borderRadius: "75px 75px 10px 10px", background: "#F55A0A" }} />
    <div style={{ position: "absolute", left: -140, top: 450, width: 540, height: 760, background: "radial-gradient(ellipse at 50% 0%, rgba(255,190,110,0.28), rgba(0,0,0,0) 65%)" }} />
  </AbsoluteFill>
);
