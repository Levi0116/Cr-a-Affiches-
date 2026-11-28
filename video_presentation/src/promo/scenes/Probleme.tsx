import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Bulle, CanapeAssise, CanapeDos, EtagereBar, SalleMaquis, TableResto, Vignette } from "../../composants/Decor";
import { Icone } from "../../composants/Icone";
import { Personnage } from "../../composants/Personnage";
import { useFormat } from "../../composants/Format";
import { Son } from "../../composants/Son";
import { Papiers, PointsInterrogation, Salon } from "../../scenes/Probleme";
import { Bandeau } from "../composants/Bandeau";
import { MaquisPortrait, SalonPortrait } from "../composants/FondPortrait";
import { DUREES_PROMO, IC, P, TEXTE, TITRE, easeInOut, ressort } from "../theme";

const D = DUREES_PROMO.probleme;
const V = 110; // durée d'une vignette
const RECAP = 4 * V;
const tablier = { inscription: "", couleurTablier: P.nuit2 };

/** Zoom lent « caméra » sur chaque vignette. */
const Camera: React.FC<{ l: number; children: React.ReactNode; origine?: string }> = ({ l, children, origine = "50% 50%" }) => (
  <AbsoluteFill style={{ transform: `scale(${1.04 + (l / V) * 0.08})`, transformOrigin: origine }}>{children}</AbsoluteFill>
);

export const Probleme: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait: VP } = useFormat();
  const v = Math.min(3, Math.floor(f / V));
  const l = f - v * V;
  const recap = f >= RECAP;
  const fondu = interpolate(l, [0, 6], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: P.nuit, overflow: "hidden" }}>
      {!recap && VP && <VignettesPortrait f={f} v={v} l={l} fondu={fondu} />}
      {!recap && !VP && (
        <AbsoluteFill style={{ opacity: fondu }}>
          {v === 0 && (
            <Camera l={l} origine="30% 50%">
              <SalleMaquis f={f} />
              <div style={{ position: "absolute", left: 1040, top: 380 }}>
                <Personnage type="client1" f={f} expression="sourire" parle={l < 50} brasD={[70 + Math.sin(f / 4) * 10, 50]} hauteur={640} regard={-1} graine={3} />
              </div>
              <div style={{ position: "absolute", left: 1380, top: 380 }}>
                <Personnage type="client2" f={f} expression="sourire" brasG={[40, 60]} hauteur={640} regard={-1} graine={4} />
              </div>
              <TableResto x={1000} y={760} largeur={760} />
              <div style={{ position: "absolute", left: 300, top: 240 }}>
                <Personnage type="fatou" f={f} expression="perplexe" tete={-6 + Math.sin(f / 10) * 3} brasD={[30, -115]} objetD="carnet" brasG={[25, -125]} objetG="stylo" hauteur={820} regard={1} {...tablier} />
              </div>
              <Papiers f={l} x={560} y={560} />
              <Bulle f={l} debut={8} x={1280} y={340} texte="Deux brochettes, un garba et…" taille={42} />
              <Bulle f={l} debut={30} x={470} y={300} texte={<>Table 4… ou table 6 ?</>} queue="gauche" couleur={P.creme} taille={46} />
            </Camera>
          )}
          {v === 1 && (
            <Camera l={l} origine="40% 50%">
              <SalleMaquis f={f} teinte={0.1} />
              <EtagereBar x={980} y={150} largeur={820} />
              <div style={{ position: "absolute", left: 1150, top: 300 }}>
                <Personnage type="koffi" f={f} expression={l > 35 ? "surpris" : "perplexe"} brasD={[25, -120]} brasG={[30, -100]} objetG="billets" hauteur={760} regard={-1} />
              </div>
              <div style={{ position: "absolute", left: 900, top: 700, width: 1020, height: 380, background: "linear-gradient(180deg,#7A4A26,#4A2C16)", borderTop: "22px solid #9C6434" }} />
              <div style={{ position: "absolute", left: 1080, top: 610, width: 170, height: 110, background: "#2B2B2B", borderRadius: 12, transform: "rotate(-6deg)" }}>
                <div style={{ margin: 12, height: 34, background: "#A9C49A", borderRadius: 4, fontFamily: TITRE, fontWeight: 800, fontSize: 26, textAlign: "right", padding: "2px 8px", color: "#1D2A18" }}>
                  {l < 30 ? "8 500" : l < 55 ? "9 200" : "Err"}
                </div>
              </div>
              <div style={{ position: "absolute", left: 220, top: 260 }}>
                <Personnage type="client2" f={f} expression="fache" parle={l > 10 && l < 60} brasD={[60, 70 + Math.sin(f / 3) * 12]} hauteur={820} regard={1} graine={7} />
              </div>
              <Bulle f={l} debut={10} x={460} y={240} texte={<>Ce n'est pas ce que<br />j'ai consommé !</>} queue="gauche" taille={48} />
            </Camera>
          )}
          {v === 2 && (
            <Camera l={l}>
              <SalleMaquis f={f} teinte={0.25} />
              <div style={{ position: "absolute", left: 360, top: 200, transform: "scale(1.5)", transformOrigin: "0 0" }}>
                <EtagereBar x={0} y={0} largeur={800} masquees={(i) => {
                  const ordre = [3, 9, 14, 6, 17, 1, 11, 20, 8];
                  const k = ordre.indexOf(i);
                  return k < 0 ? 1 : interpolate(l, [6 + k * 6, 13 + k * 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
                }} />
              </div>
              <PointsInterrogation f={l} debut={20} x={960} y={420} n={6} couleur={P.rouge} />
            </Camera>
          )}
          {v === 3 && (
            <Camera l={l} origine="35% 50%">
              <Salon f={f} />
              <CanapeDos x={160} y={560} largeur={860} />
              <div style={{ position: "absolute", left: 360, top: 250 }}>
                <Personnage type="patron" f={f} expression="triste" assis brasD={[20, -130]} objetD="telephone" brasG={[12, 10]} hauteur={780} regard={1} tete={4} />
              </div>
              <CanapeAssise x={160} y={770} largeur={860} />
              <Bulle f={l} debut={8} x={760} y={290} texte={<>Combien on a vendu<br />ce soir ?</>} queue="gauche" taille={50} />
              <PointsInterrogation f={l} debut={26} x={1350} y={640} n={4} couleur={P.creme} />
            </Camera>
          )}
          <Vignette />
          <Bandeau f={f} debut={10} fin={V - 2} etiquette="EN SALLE" texte="Les commandes se perdent." />
          <Bandeau f={f} debut={V + 10} fin={2 * V - 2} etiquette="EN CAISSE" texte="Les additions se trompent." />
          <Bandeau f={f} debut={2 * V + 10} fin={3 * V - 2} etiquette="AU BAR" texte="Le stock fond sans explication." />
          <Bandeau f={f} debut={3 * V + 10} fin={4 * V - 2} etiquette="LE PATRON" texte="Et vous restez dans le flou." />
        </AbsoluteFill>
      )}

      {recap && (
        <AbsoluteFill>
          <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${P.nuit2}, ${P.nuit})` }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: VP ? 300 : 150, textAlign: "center", fontFamily: TITRE, fontWeight: 800, fontSize: VP ? 92 : 96, lineHeight: 1.08, color: "#fff", padding: VP ? "0 70px" : "0 120px" }}>
            Chaque soir, <span style={{ color: P.rouge }}>du temps et de l'argent perdus.</span>
          </div>
          <div style={{ position: "absolute", left: VP ? 70 : 160, right: VP ? 70 : 160, top: VP ? 780 : 420, display: "grid", gridTemplateColumns: VP ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: VP ? 36 : 30 }}>
            {[
              { t: "Commandes perdues", i: IC.ticket },
              { t: "Erreurs de caisse", i: IC.billets },
              { t: "Stock incontrôlé", i: IC.stock },
              { t: "Aucune visibilité", i: IC.horsLigne },
            ].map((c, k) => {
              const s = ressort(f, RECAP + 6 + k * 6, 12, 170);
              const tampon = ressort(f, RECAP + 30 + k * 4, 9, 260);
              return (
                <div key={c.t} style={{ position: "relative", height: VP ? 400 : 300, borderRadius: 32, background: "rgba(255,255,255,0.06)", border: `2px solid ${P.rouge}55`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, transform: `scale(${s})`, opacity: Math.min(1, s) }}>
                  <Icone code={c.i} taille={96} couleur={P.creme} />
                  <div style={{ fontFamily: TEXTE, fontWeight: 700, fontSize: 40, color: "#fff", textAlign: "center", padding: "0 16px" }}>{c.t}</div>
                  <div style={{ position: "absolute", top: 16, right: 16, width: 70, height: 70, borderRadius: "50%", background: P.rouge, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${2 - tampon}) rotate(${(1 - tampon) * 30}deg)`, opacity: Math.min(1, tampon * 1.5), fontFamily: TITRE, fontWeight: 800, fontSize: 44, color: "#fff" }}>✕</div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      <Son nom="papier" a={8} volume={0.5} />
      {[1, 2, 3].map((k) => <Son key={k} nom="whoosh-court" a={k * V - 4} volume={0.4} />)}
      {[0, 1, 2, 3].map((k) => <Son key={`e${k}`} nom="erreur" a={k * V + 12} volume={0.3} />)}
      <Son nom="whoosh" a={RECAP - 6} volume={0.4} />
      {[0, 1, 2, 3].map((k) => <Son key={`t${k}`} nom="tampon" a={RECAP + 30 + k * 4} volume={0.35} />)}
    </AbsoluteFill>
  );
};
/** Les quatre situations, composées pour l'écran vertical. */
const VignettesPortrait: React.FC<{ f: number; v: number; l: number; fondu: number }> = ({ f, v, l, fondu }) => (
  <AbsoluteFill style={{ opacity: fondu }}>
   <AbsoluteFill style={{ transform: "scale(1.1)", transformOrigin: "50% 0%" }}>
    {v === 0 && (
      <Camera l={l} origine="40% 40%">
        <MaquisPortrait f={f} />
        <div style={{ position: "absolute", left: 600, top: 760 }}>
          <Personnage type="client1" f={f} expression="sourire" parle={l < 50} brasD={[70 + Math.sin(f / 4) * 10, 50]} hauteur={560} regard={-1} graine={3} />
        </div>
        <div style={{ position: "absolute", left: 820, top: 760 }}>
          <Personnage type="client2" f={f} expression="sourire" brasG={[40, 60]} hauteur={560} regard={-1} graine={4} />
        </div>
        <TableResto x={560} y={1120} largeur={540} />
        <div style={{ position: "absolute", left: 0, top: 500 }}>
          <Personnage type="fatou" f={f} expression="perplexe" tete={-6 + Math.sin(f / 10) * 3} brasD={[30, -115]} objetD="carnet" brasG={[25, -125]} objetG="stylo" hauteur={860} regard={1} {...tablier} />
        </div>
        <Papiers f={l} x={300} y={860} />
        <Bulle f={l} debut={8} x={740} y={740} texte="Deux brochettes, un garba et…" taille={44} largeurMax={460} />
        <Bulle f={l} debut={30} x={150} y={520} texte="Table 4… ou table 6 ?" queue="gauche" couleur={P.creme} taille={50} largeurMax={700} />
      </Camera>
    )}
    {v === 1 && (
      <Camera l={l} origine="50% 45%">
        <MaquisPortrait f={f} teinte={0.1} />
        <EtagereBar x={380} y={470} largeur={700} />
        <div style={{ position: "absolute", left: 600, top: 620 }}>
          <Personnage type="koffi" f={f} expression={l > 35 ? "surpris" : "perplexe"} brasD={[25, -120]} brasG={[30, -100]} objetG="billets" hauteur={700} regard={-1} />
        </div>
        <div style={{ position: "absolute", left: 380, top: 1090, width: 700, height: 830, background: "linear-gradient(180deg,#7A4A26,#4A2C16)", borderTop: "22px solid #9C6434" }} />
        <div style={{ position: "absolute", left: 520, top: 1000, width: 170, height: 110, background: "#2B2B2B", borderRadius: 12, transform: "rotate(-6deg)" }}>
          <div style={{ margin: 12, height: 34, background: "#A9C49A", borderRadius: 4, fontFamily: TITRE, fontWeight: 800, fontSize: 26, textAlign: "right", padding: "2px 8px", color: "#1D2A18" }}>
            {l < 30 ? "8 500" : l < 55 ? "9 200" : "Err"}
          </div>
        </div>
        <div style={{ position: "absolute", left: -60, top: 640 }}>
          <Personnage type="client2" f={f} expression="fache" parle={l > 10 && l < 60} brasD={[60, 70 + Math.sin(f / 3) * 12]} hauteur={900} regard={1} graine={7} />
        </div>
        <Bulle f={l} debut={10} x={120} y={600} texte="Ce n'est pas ce que j'ai consommé !" queue="gauche" taille={52} largeurMax={620} />
      </Camera>
    )}
    {v === 2 && (
      <Camera l={l}>
        <MaquisPortrait f={f} teinte={0.25} />
        <div style={{ position: "absolute", left: 60, top: 480, transform: "scale(1.5)", transformOrigin: "0 0" }}>
          <EtagereBar x={0} y={0} largeur={640} masquees={(i) => {
            const ordre = [3, 7, 12, 5, 15, 1, 10, 17, 8];
            const k = ordre.indexOf(i);
            return k < 0 ? 1 : interpolate(l, [6 + k * 6, 13 + k * 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          }} />
        </div>
        <PointsInterrogation f={l} debut={20} x={500} y={820} n={6} couleur={P.rouge} />
      </Camera>
    )}
    {v === 3 && (
      <Camera l={l} origine="40% 50%">
        <SalonPortrait f={f} />
        <CanapeDos x={60} y={1010} largeur={860} />
        <div style={{ position: "absolute", left: 250, top: 700 }}>
          <Personnage type="patron" f={f} expression="triste" assis brasD={[20, -130]} objetD="telephone" brasG={[12, 10]} hauteur={780} regard={1} tete={4} />
        </div>
        <CanapeAssise x={60} y={1220} largeur={860} />
        <Bulle f={l} debut={8} x={540} y={700} texte="Combien on a vendu ce soir ?" queue="bas" taille={54} largeurMax={640} />
        <PointsInterrogation f={l} debut={26} x={820} y={1000} n={4} couleur={P.creme} />
      </Camera>
    )}
   </AbsoluteFill>
    <Vignette />
    {/* En-tête : la soirée « avant » */}
    <div style={{ position: "absolute", left: 0, right: 0, top: 130, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ padding: "10px 26px", borderRadius: 999, background: P.rouge, color: "#fff", fontFamily: TEXTE, fontWeight: 800, fontSize: 30, letterSpacing: 6 }}>AVANT</div>
      <div style={{ fontFamily: TITRE, fontWeight: 800, fontSize: 64, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>Une soirée sans application</div>
    </div>
    <Bandeau f={f} debut={10} fin={V - 2} etiquette="EN SALLE" texte="Les commandes se perdent." />
    <Bandeau f={f} debut={V + 10} fin={2 * V - 2} etiquette="EN CAISSE" texte="Les additions se trompent." />
    <Bandeau f={f} debut={2 * V + 10} fin={3 * V - 2} etiquette="AU BAR" texte="Le stock fond sans explication." />
    <Bandeau f={f} debut={3 * V + 10} fin={4 * V - 2} etiquette="LE PATRON" texte="Et vous restez dans le flou." />
  </AbsoluteFill>
);
void easeInOut;
void D;
