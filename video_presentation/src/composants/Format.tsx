import React, { createContext, useContext } from "react";
import { createPortal } from "react-dom";

/**
 * Format de rendu d'une scène.
 * - portrait : la scène se compose pour un écran vertical (1080 × 1920) ;
 * - sons : faux pour une copie muette (scène affichée deux fois en portrait) ;
 * - habillage : titres et légendes affichés normalement, envoyés vers la
 *   couche portrait (« portail »), ou masqués (« aucun »).
 */
export type Format = {
  portrait: boolean;
  sons: boolean;
  habillage: "normal" | "portail" | "aucun";
  cible: HTMLElement | null;
};

const FormatContexte = createContext<Format>({ portrait: false, sons: true, habillage: "normal", cible: null });

export const FormatFournisseur = FormatContexte.Provider;
export const useFormat = () => useContext(FormatContexte);

/**
 * Habillage (titre, légende…) : rendu normal en paysage ; en portrait, rendu
 * avec la variante verticale dans la couche dédiée.
 */
export const Habillage: React.FC<{ paysage: React.ReactNode; portrait: React.ReactNode }> = ({ paysage, portrait }) => {
  const fmt = useFormat();
  if (fmt.habillage === "aucun") return null;
  if (fmt.habillage === "portail") return fmt.cible ? createPortal(portrait, fmt.cible) : null;
  return <>{fmt.portrait ? portrait : paysage}</>;
};
