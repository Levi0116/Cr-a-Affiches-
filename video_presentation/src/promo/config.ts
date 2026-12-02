/**
 * Réglages de la vidéo publicitaire — à modifier ici uniquement
 * (nom du produit, contacts, textes de l'offre).
 */
export const PRODUIT = {
  nom: "MonRestoDjaz",
  // Découpage du nom pour le logo : « MonResto » + « Djaz »
  nomA: "MonResto",
  nomB: "Djaz",
  accroche: "L'application qui fait tourner votre restaurant.",
  sousTitre: "Commandes · Caisse · Stock · Pilotage",
  telephone: "+225 01 40 68 49 67",
  whatsapp: "+225 01 40 68 49 67",
  email: "kouamejoel0116@gmail.com",
  appelAction: "Demandez une démo",
};

/** Éléments inclus dans l'offre (scène « Offre clé en main »). */
export const OFFRE: { titre: string; icone: keyof typeof import("./theme").IC; vedette?: boolean }[] = [
  { titre: "Hébergement", icone: "nuage", vedette: true },
  { titre: "Nom de domaine", icone: "domaine", vedette: true },
  { titre: "L'application", icone: "appareils" },
  { titre: "Installation", icone: "fusee" },
  { titre: "Mises à jour", icone: "sync" },
  { titre: "Assistance", icone: "assistance" },
];

/** Exemples de personnalisation (noms fictifs). */
export const EXEMPLES = [
  { nom: "Votre Restaurant", teinte: 0 },
  { nom: "Le Grill du Plateau", teinte: 150 },
  { nom: "Maquis Le Baobab", teinte: 250 },
];
