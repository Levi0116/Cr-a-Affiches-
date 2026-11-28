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
  appelAction: "Demandez votre démonstration",
};

/** Éléments inclus dans l'offre (scène « Offre clé en main »). */
export const OFFRE: { titre: string; texte: string; icone: keyof typeof import("../theme").IC }[] = [
  { titre: "L'application complète", texte: "Tablettes, caisse et téléphone du patron", icone: "appareils" },
  { titre: "Hébergement inclus", texte: "Serveur sécurisé, sauvegardes, rien à acheter", icone: "nuage" },
  { titre: "Nom de domaine inclus", texte: "votre-restaurant.com, à votre nom", icone: "domaine" },
  { titre: "Installation et mise en service", texte: "Appareils liés, menu, comptes de l'équipe", icone: "fusee" },
  { titre: "Mises à jour", texte: "Nouvelles fonctions, sans rien réinstaller", icone: "sync" },
  { titre: "Assistance", texte: "Par téléphone, WhatsApp et e-mail", icone: "assistance" },
];

/** Exemples de personnalisation (noms fictifs). */
export const EXEMPLES = [
  { nom: "Votre Restaurant", teinte: 0 },
  { nom: "Le Grill du Plateau", teinte: 150 },
  { nom: "Maquis Le Baobab", teinte: 250 },
];
