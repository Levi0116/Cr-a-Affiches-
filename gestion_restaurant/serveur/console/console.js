/* Console de la plateforme MonRestoDjaz — restaurants, abonnements, paiements.
 * Page autonome (aucune bibliothèque externe), servie par le serveur Node.js. */
'use strict';

const API = new URL('../api/plateforme/', location.href).toString();
const app = document.getElementById('app');
const etat = { jeton: sessionStorage.getItem('plateforme-jeton'), nom: sessionStorage.getItem('plateforme-nom') || '', reglages: null, filtre: 'tous', recherche: '' };

// ---------------------------------------------------------------- icônes (traits, 24×24)
const CHEMINS = {
  accueil: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  resto: '<path d="M3 9h18l-1.5-5h-15z"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  argent: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  historique: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  reglages: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  sortie: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  recherche: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  whatsapp: '<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 7.7 19.4z"/><path d="M9 9.5c.4 2 2 3.8 4.5 4.6l1.2-1.2 2 1v1.3c-3.8.9-8.4-3.6-7.6-7.6H10l1 2z"/>',
  telechargement: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  imprimer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  lien: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  lecture: '<path d="M6 4l14 8-14 8z"/>',
  serveur: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>',
  alerte: '<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  verrou: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  graphe: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  cloche: '<path d="M4 18h16"/><path d="M6 18V11a6 6 0 0 1 12 0v7"/><path d="M12 3v2"/><circle cx="12" cy="21" r="1"/>',
  crayon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  appareil: '<rect x="3" y="4" width="13" height="16" rx="2"/><rect x="18" y="8" width="3" height="10" rx="1"/>',
  base: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  croix: '<path d="M18 6 6 18M6 6l12 12"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
};
const ic = (n, taille) => `<svg class="i" viewBox="0 0 24 24"${taille ? ` style="width:${taille}px;height:${taille}px"` : ''}>${CHEMINS[n] || ''}</svg>`;

// ---------------------------------------------------------------- utilitaires
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const franc = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/[  ]/g, ' ')} F`;
const date = (d) => (d ? new Date(d.length === 10 ? `${d}T12:00:00Z` : d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const dateHeure = (d) => (d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const depuis = (d) => {
  if (!d) return 'jamais';
  const min = Math.round((Date.now() - new Date(d)) / 60000);
  if (min < 2) return 'à l’instant';
  if (min < 60) return `il y a ${min} min`;
  if (min < 1440) return `il y a ${Math.round(min / 60)} h`;
  return `il y a ${Math.round(min / 1440)} j`;
};
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const LIB_ETAT = { actif: 'À jour', illimite: 'Sans échéance', grace: 'En retard', bloque: 'Coupé', suspendu: 'Suspendu' };
const badge = (e) => `<span class="badge b-${esc(e)}">${esc(LIB_ETAT[e] || e)}</span>`;
const initiales = (nom) => esc(String(nom || '?').split(/\s+/).filter((m) => m && !/^(le|la|les|de|du|chez|l'|maquis)$/i.test(m)).slice(0, 2).map((m) => m[0]).join('').toUpperCase() || '?');
const pastille = (r, taille = 38) => `<span class="pastille" style="width:${taille}px;height:${taille}px;background-color:${esc(r.logo ? '#fff' : r.couleur || r.couleurPrincipale || '#13234A')}${r.logo ? `;background-image:url('${esc(r.logo)}');border:1px solid var(--bord)` : ''}">${r.logo ? '' : initiales(r.nom)}</span>`;
const MOYENS = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money', 'Espèces', 'Virement'];

function toast(msg, erreur = false) {
  const t = document.getElementById('toast');
  t.innerHTML = `${ic(erreur ? 'alerte' : 'ok')} ${esc(msg)}`;
  t.className = `visible${erreur ? ' erreur' : ''}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ''), 3800);
}

async function api(methode, chemin, corps) {
  const r = await fetch(API + chemin, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(etat.jeton ? { authorization: `Plateforme ${etat.jeton}` } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const json = await r.json().catch(() => ({}));
  if (r.status === 401 && chemin !== 'connexion') {
    deconnecter();
    throw new Error('Session expirée : reconnectez-vous.');
  }
  if (!r.ok) throw new Error(json.erreur || `Erreur ${r.status}`);
  return json;
}

function deconnecter() {
  etat.jeton = null;
  sessionStorage.removeItem('plateforme-jeton');
  location.hash = '';
  rendre();
}

function lireFormulaire(form, sansVides = false) {
  const d = {};
  for (const el of form.elements) {
    if (!el.name || el.type === 'file') continue;
    let v = el.type === 'checkbox' ? el.checked : el.value.trim();
    if (el.type === 'number' && v !== '') v = Number(v);
    if (sansVides && v === '') continue;
    d[el.name] = v;
  }
  return d;
}

/** Image choisie → PNG 512 px max (data URL), pour rester léger. */
function lireLogo(fichier) {
  return new Promise((ok, ko) => {
    if (!fichier) return ok(null);
    if (fichier.type === 'image/svg+xml') {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = ko;
      return r.readAsDataURL(fichier);
    }
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 512 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/png'));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => ko(new Error('Image illisible.'));
    img.src = URL.createObjectURL(fichier);
  });
}

function dialogue(html, { large } = {}) {
  const d = document.createElement('dialog');
  if (large) d.style.width = 'min(960px, calc(100% - 32px))';
  d.innerHTML = `<div class="contenu">${html}</div>`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.querySelectorAll('[data-fermer]').forEach((b) => b.addEventListener('click', () => d.close()));
  d.showModal();
  return d;
}
const enteteDlg = (icone, couleur, titre, sous = '') =>
  `<div class="entete-dlg"><div class="icone ic-${couleur}">${ic(icone, 22)}</div><div><h2>${titre}</h2>${sous ? `<div class="aide">${sous}</div>` : ''}</div></div>`;

async function action(bouton, fn, zoneErreur) {
  if (bouton) bouton.disabled = true;
  if (zoneErreur) zoneErreur.textContent = '';
  try {
    return await fn();
  } catch (e) {
    if (zoneErreur) zoneErreur.textContent = e.message;
    else toast(e.message, true);
  } finally {
    if (bouton) bouton.disabled = false;
  }
}

/** Téléchargement d'un tableau en CSV (séparateur « ; », lisible par Excel). */
function exporterCsv(nom, entetes, lignes) {
  const cellule = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [entetes, ...lignes].map((l) => l.map(cellule).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nom}-${aujourdhui()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Lien WhatsApp de relance (message prêt à envoyer). */
function lienRelance(r) {
  const tel = String(r.telephone || '').replace(/[^\d]/g, '');
  if (tel.length < 8) return null;
  const numero = tel.length <= 10 ? `225${tel}` : tel;
  const a = r.abonnement;
  const g = etat.reglages || {};
  const situation =
    a.etat === 'bloque' ? `est suspendu depuis le ${date(a.finGrace)} faute de paiement`
    : a.etat === 'grace' ? `a expiré le ${date(a.fin)} : l’accès sera coupé dans ${a.joursRestants} jour(s)`
    : `arrive à échéance le ${date(a.fin)}`;
  const texte = `Bonjour${r.contact ? ` ${r.contact}` : ''}, l’abonnement ${g.nomPlateforme || 'MonRestoDjaz'} de « ${r.nom} » ${situation}.`
    + `${r.tarif ? ` Montant : ${franc(r.tarif)} par mois.` : ''} Merci de régulariser par Wave ou Orange Money${g.contactTelephone ? ` au ${g.contactTelephone}` : ''}. Bonne journée !`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`;
}

/** Reçu de paiement imprimable (ou enregistrable en PDF depuis l'impression). */
function imprimerRecu(p, resto) {
  const g = etat.reglages || {};
  const marque = g.nomPlateforme || 'MonRestoDjaz';
  const numero = `R-${String(p.cree_le).slice(0, 7).replace('-', '')}-${p.id.slice(0, 6).toUpperCase()}`;
  const w = window.open('', '_blank', 'width=720,height=900');
  if (!w) return toast('Autorisez les fenêtres pour imprimer le reçu.', true);
  w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu ${numero}</title>
    <style>body{font-family:Inter,system-ui,sans-serif;color:#131b31;margin:0;padding:40px;background:#fff}
    .t{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #ff7a1a;padding-bottom:18px}
    .m{font-size:26px;font-weight:800}.n{color:#6b7287;text-align:right}
    h1{font-size:22px;margin:28px 0 6px}table{width:100%;border-collapse:collapse;margin-top:18px}
    td{padding:12px 0;border-bottom:1px solid #eee}td:last-child{text-align:right;font-weight:700}
    .tot{font-size:22px;font-weight:800;color:#12a150}.p{margin-top:40px;color:#6b7287;font-size:13px;line-height:1.6}
    .cachet{margin-top:30px;display:inline-block;border:3px solid #12a150;color:#12a150;font-weight:800;padding:8px 18px;border-radius:10px;transform:rotate(-6deg);letter-spacing:3px}</style></head><body>
    <div class="t"><div><div class="m">${esc(marque)}</div>
    <div style="font-size:13px;color:#6b7287">${esc(g.contactTelephone || '')} ${esc(g.contactEmail || '')}</div></div>
    <div class="n">Reçu n° <strong>${numero}</strong><br>${dateHeure(p.cree_le)}</div></div>
    <h1>Reçu de paiement</h1><div>Reçu de : <strong>${esc(resto || p.restaurant || '')}</strong></div>
    <table><tr><td>Objet</td><td>Location de l’application — ${p.mois} mois</td></tr>
    <tr><td>Période couverte</td><td>du ${date(p.periode_debut)} au ${date(p.periode_fin)}</td></tr>
    <tr><td>Moyen de paiement</td><td>${esc(p.moyen || '—')}${p.reference ? ` (réf. ${esc(p.reference)})` : ''}</td></tr>
    ${p.note ? `<tr><td>Note</td><td>${esc(p.note)}</td></tr>` : ''}
    <tr><td>Montant reçu</td><td class="tot">${franc(p.montant)}</td></tr></table>
    <div class="cachet">PAYÉ</div>
    <p class="p">Merci pour votre confiance. Ce reçu atteste du paiement de l’abonnement pour la période indiquée.<br>Enregistré par ${esc(p.auteur || '')}.</p>
    </body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

// ---------------------------------------------------------------- connexion
function ecranConnexion() {
  app.innerHTML = `
    <div class="connexion">
      <div class="visuel">
        <div class="logo" style="color:#fff"><span class="embleme">${ic('cloche')}</span>MonResto<em>Djaz</em></div>
        <div>
          <h2>Pilotez tous vos restaurants clients depuis un seul endroit.</h2>
          <p>Abonnements, paiements, relances, coupures automatiques et suivi de l’hébergement.</p>
          <div class="points">
            <div><span class="pastille-i">${ic('argent')}</span> Encaissements et reçus en un clic</div>
            <div><span class="pastille-i">${ic('horloge')}</span> Délai de grâce puis coupure automatique</div>
            <div><span class="pastille-i">${ic('whatsapp')}</span> Relances WhatsApp prêtes à envoyer</div>
          </div>
        </div>
        <div class="aide" style="color:#7f89a6">Console réservée au propriétaire de la plateforme.</div>
      </div>
      <div class="formulaire">
        <form id="f">
          <div><h1>Connexion</h1><p class="sous">Identifiez-vous pour accéder à la console.</p></div>
          <label>Identifiant<input name="identifiant" autocomplete="username" required autofocus></label>
          <label>Mot de passe<input name="motDePasse" type="password" autocomplete="current-password" required></label>
          <div class="erreur" id="err"></div>
          <button class="btn principal" style="padding:13px">${ic('verrou')} Se connecter</button>
        </form>
      </div>
    </div>`;
  const f = document.getElementById('f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    action(f.querySelector('button'), async () => {
      const r = await api('POST', 'connexion', lireFormulaire(f));
      etat.jeton = r.jeton;
      etat.nom = r.nom;
      sessionStorage.setItem('plateforme-jeton', r.jeton);
      sessionStorage.setItem('plateforme-nom', r.nom);
      location.hash = '#/accueil';
      rendre();
    }, document.getElementById('err'));
  });
}

function coquille(page, alertes = 0) {
  const lien = (h, t, i, n) => `<a href="#/${h}" class="${page === h ? 'actif' : ''}">${ic(i)} ${t}${n ? `<span class="compteur">${n}</span>` : ''}</a>`;
  app.innerHTML = `
    <div class="coquille">
      <nav class="cote">
        <div class="logo"><span class="embleme">${ic('cloche')}</span>MonResto<em>Djaz</em></div>
        <div class="section">Pilotage</div>
        ${lien('accueil', 'Tableau de bord', 'accueil')}
        ${lien('restaurants', 'Restaurants', 'resto', alertes)}
        ${lien('paiements', 'Paiements', 'argent')}
        ${lien('historique', 'Historique', 'historique')}
        <div class="section">Plateforme</div>
        ${lien('reglages', 'Hébergement & réglages', 'reglages')}
        <div class="profil"><span class="avatar">${initiales(etat.nom)}</span><div><strong>${esc(etat.nom)}</strong><small>Propriétaire</small></div>
          <button id="deco" title="Se déconnecter">${ic('sortie')}</button></div>
      </nav>
      <main id="page"><div class="squelette"></div></main>
    </div>`;
  document.getElementById('deco').addEventListener('click', deconnecter);
  return document.getElementById('page');
}

async function chargerTableau() {
  const d = await api('GET', 'tableau');
  etat.reglages = d.reglages;
  return d;
}

// ---------------------------------------------------------------- tableau de bord
async function ecranAccueil() {
  coquille('accueil');
  const d = await chargerTableau();
  const c = d.chiffres;
  const page = coquille('accueil', c.grace + c.bloques);
  const h = d.hebergement;
  const g = d.reglages;
  const quota = Number(g.quotaBaseMo) || 1024;
  const baseMo = c.espaceOctets / 1048576;
  const pctBase = Math.min(100, (baseMo / quota) * 100);
  const max = Math.max(...d.revenus.map((x) => x.total), 1);
  const heure = new Date().getHours();
  const salut = heure < 12 ? 'Bonjour' : heure < 18 ? 'Bon après-midi' : 'Bonsoir';
  const kpi = (icone, couleur, lib, val, aide = '') => `<div class="carte kpi"><div class="icone ic-${couleur}">${ic(icone, 20)}</div><div class="lib">${lib}</div><div class="val chiffres">${val}</div>${aide ? `<div class="aide">${aide}</div>` : ''}</div>`;
  const alerteHeb = h.niveau === 'expire' || h.niveau === 'urgent';
  page.innerHTML = `
    <div class="entete">
      <div><h1>${salut}, ${esc(etat.nom.split(' ')[0])}</h1><p class="sous">${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${c.restaurants} restaurant(s) sur la plateforme</p></div>
      <button class="btn principal" id="nouveau">${ic('plus')} Nouveau restaurant</button>
    </div>
    ${h.niveau === 'inconnu' ? `<div class="bandeau bleu">${ic('info')} Renseignez la date de fin de votre hébergement pour être alerté à temps. <a class="btn petit clair" href="#/reglages">Réglages</a></div>` : ''}
    ${alerteHeb ? `<div class="bandeau rouge">${ic('alerte')} Hébergement : ${h.joursRestants <= 0 ? 'expiré' : `expire dans ${h.joursRestants} jour(s)`} (${date(h.fin)}). Renouvelez-le pour éviter la coupure de tous les restaurants.</div>` : ''}
    <div class="grille kpis">
      ${kpi('argent', 'orange', 'Encaissé ce mois', franc(c.encaisseMois), `${c.paiementsMois} paiement(s)`)}
      ${kpi('graphe', 'bleu', 'Revenu mensuel prévu', franc(c.revenuMensuelPrevu), `total encaissé ${franc(c.encaisseTotal)}`)}
      ${kpi('ok', 'vert', 'Restaurants à jour', c.actifs, `sur ${c.restaurants}`)}
      ${kpi('horloge', 'ambre', 'En retard', c.grace, 'délai de grâce en cours')}
      ${kpi('verrou', 'rouge', 'Coupés / suspendus', c.bloques, 'accès bloqué')}
    </div>
    <div class="grille deux-col" style="margin-bottom:18px">
      <div class="carte">
        <div class="titre-carte"><h2>Encaissements des 12 derniers mois</h2><a class="btn fantome petit" href="#/paiements">Tout voir →</a></div>
        <div class="graphe">
          ${d.revenus.map((x, i) => `<div class="barre${i >= 9 ? ' fin' : i <= 1 ? ' debut' : ''}"><div class="colonne ${x.total ? '' : 'vide'}" style="height:${Math.max(2, (x.total / max) * 100)}%"><span class="bulle">${franc(x.total)} · ${x.n} paiement(s)</span></div>
            <span class="mois">${new Date(`${x.mois}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span></div>`).join('')}
        </div>
      </div>
      <div class="carte">
        <div class="titre-carte"><h2>À relancer</h2><span class="aide">retards et échéances à 30 jours</span></div>
        ${d.echeances.length ? `<div class="liste">${d.echeances.slice(0, 7).map((r) => {
          const wa = lienRelance(r);
          return `<div class="ligne-ech" data-id="${esc(r.id)}">${pastille({ ...r, logo: null })}<div><div class="nom">${esc(r.nom)}</div>
            <div class="aide">${r.abonnement.etat === 'actif' ? `échéance le ${date(r.abonnement.fin)}` : texteJours(r.abonnement)}</div></div>
            <div class="droite">${badge(r.abonnement.etat)}${wa ? `<a class="btn whatsapp petit" href="${esc(wa)}" target="_blank" rel="noopener" title="Relancer sur WhatsApp">${ic('whatsapp')}</a>` : ''}</div></div>`;
        }).join('')}</div>` : `<div class="vide">${ic('ok')}<br>Tout le monde est à jour.</div>`}
      </div>
    </div>
    <div class="grille" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
      <div class="carte">
        <div class="titre-carte"><h2>Hébergement</h2>${badgeEcheance(h)}</div>
        <div class="chiffres" style="font-size:24px;font-weight:800">${h.joursRestants === null ? '—' : `${Math.max(0, h.joursRestants)} jours restants`}</div>
        <p class="aide">${esc(g.hebergementOffre || 'Offre non renseignée')} · ${h.fin ? `jusqu’au ${date(h.fin)}` : 'date de fin non renseignée'}</p>
        ${h.joursRestants !== null ? `<div class="jauge ${alerteHeb ? 'rouge' : h.niveau === 'bientot' ? 'ambre' : ''}"><div style="width:${Math.min(100, Math.max(3, (h.joursRestants / 730) * 100))}%"></div></div>` : ''}
        ${d.domaine.fin ? `<p class="aide" style="margin-top:12px">Nom de domaine : jusqu’au ${date(d.domaine.fin)} (${d.domaine.joursRestants} j)</p>` : ''}
      </div>
      <div class="carte">
        <div class="titre-carte"><h2>Base de données</h2><span class="aide">${baseMo.toFixed(1)} / ${quota} Mo</span></div>
        <div class="chiffres" style="font-size:24px;font-weight:800">${pctBase.toFixed(1)} % utilisés</div>
        <p class="aide">Toutes les données des ${c.restaurants} restaurant(s).</p>
        <div class="jauge ${pctBase > 85 ? 'rouge' : pctBase > 65 ? 'ambre' : ''}"><div style="width:${Math.max(2, pctBase)}%"></div></div>
      </div>
      <div class="carte">
        <div class="titre-carte"><h2>Raccourcis</h2></div>
        <div class="raccourcis">
          <button class="btn clair petit" id="r-nouveau">${ic('resto')} Nouveau restaurant</button>
          <a class="btn clair petit" href="#/paiements">${ic('argent')} Paiements</a>
          <button class="btn clair petit" id="r-export">${ic('telechargement')} Exporter les restaurants</button>
          <a class="btn clair petit" href="#/reglages">${ic('reglages')} Réglages</a>
        </div>
      </div>
    </div>`;
  document.getElementById('nouveau').addEventListener('click', () => dialogueNouveau());
  document.getElementById('r-nouveau').addEventListener('click', () => dialogueNouveau());
  document.getElementById('r-export').addEventListener('click', () => exporterRestaurants(d.restaurants));
  page.querySelectorAll('.ligne-ech').forEach((l) => l.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    location.hash = `#/restaurant/${l.dataset.id}`;
  }));
}

const badgeEcheance = (h) => (h.niveau === 'inconnu' ? '<span class="badge b-illimite">à renseigner</span>'
  : h.niveau === 'ok' ? '<span class="badge b-actif">OK</span>' : h.niveau === 'bientot' ? '<span class="badge b-grace">bientôt</span>' : '<span class="badge b-bloque">urgent</span>');

function texteJours(a) {
  if (a.etat === 'actif') return `${a.joursRestants} jour(s) restant(s)`;
  if (a.etat === 'grace') return `coupure dans ${a.joursRestants} jour(s)`;
  if (a.etat === 'bloque') return `coupé depuis le ${date(a.finGrace)}`;
  if (a.etat === 'suspendu') return 'suspendu manuellement';
  return 'sans échéance';
}

function exporterRestaurants(liste) {
  exporterCsv('restaurants', ['Identifiant', 'Nom', 'Ville', 'Contact', 'Téléphone', 'État', 'Fin d’abonnement', 'Tarif mensuel', 'Appareils', 'Dernière activité'],
    liste.map((r) => [r.id, r.nom, r.ville, r.contact, r.telephone, LIB_ETAT[r.abonnement.etat], r.abonnement.fin || '', r.tarif, r.appareils, r.vuLe || '']));
}

// ---------------------------------------------------------------- restaurants
async function ecranRestaurants() {
  coquille('restaurants');
  const d = await chargerTableau();
  const page = coquille('restaurants', d.chiffres.grace + d.chiffres.bloques);
  const groupes = { tous: () => true, actifs: (r) => ['actif', 'illimite'].includes(r.abonnement.etat), retard: (r) => r.abonnement.etat === 'grace', coupes: (r) => ['bloque', 'suspendu'].includes(r.abonnement.etat) };
  const lib = { tous: 'Tous', actifs: 'À jour', retard: 'En retard', coupes: 'Coupés' };
  page.innerHTML = `
    <div class="entete">
      <div><h1>Restaurants</h1><p class="sous">${d.restaurants.length} restaurant(s) · revenu mensuel prévu ${franc(d.chiffres.revenuMensuelPrevu)}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn clair" id="export">${ic('telechargement')} Exporter</button>
        <button class="btn principal" id="nouveau">${ic('plus')} Nouveau restaurant</button>
      </div>
    </div>
    <div class="filtres">
      ${Object.keys(groupes).map((k) => `<button class="puce ${etat.filtre === k ? 'actif' : ''}" data-filtre="${k}">${lib[k]} <span class="n">${d.restaurants.filter(groupes[k]).length}</span></button>`).join('')}
      <div class="recherche" style="margin-left:auto">${ic('recherche')}<input id="cherche" placeholder="Rechercher un restaurant, un contact…" value="${esc(etat.recherche)}"></div>
    </div>
    <div class="carte table-defile" style="padding:8px 14px"><div id="tableau"></div></div>`;
  const dessiner = () => {
    const q = etat.recherche.toLowerCase();
    const liste = d.restaurants.filter(groupes[etat.filtre]).filter((r) => !q || [r.nom, r.id, r.ville, r.contact, r.telephone].join(' ').toLowerCase().includes(q));
    document.getElementById('tableau').innerHTML = liste.length ? `
      <table>
        <thead><tr><th>Restaurant</th><th>État</th><th>Fin d’abonnement</th><th>Tarif</th><th>Appareils</th><th>Activité</th><th></th></tr></thead>
        <tbody>${liste.map((r) => {
          const wa = lienRelance(r);
          return `<tr class="lien" data-id="${esc(r.id)}">
            <td><div class="cellule-resto">${pastille({ ...r, logo: null })}<div><strong>${esc(r.nom)}</strong><span class="aide">${esc([r.ville, r.contact, r.telephone].filter(Boolean).join(' · ') || r.id)}</span></div></div></td>
            <td>${badge(r.abonnement.etat)}</td>
            <td>${r.abonnement.fin ? `<span class="chiffres">${date(r.abonnement.fin)}</span><span class="aide" style="display:block">${texteJours(r.abonnement)}</span>` : '<span class="aide">sans échéance</span>'}</td>
            <td class="chiffres">${r.tarif ? `${franc(r.tarif)}<span class="aide">/mois</span>` : '—'}</td>
            <td class="chiffres">${r.appareils}</td>
            <td><span class="aide">${depuis(r.vuLe)}</span></td>
            <td style="white-space:nowrap;text-align:right">${wa && r.abonnement.etat !== 'illimite' ? `<a class="btn whatsapp petit" href="${esc(wa)}" target="_blank" rel="noopener" title="Relancer sur WhatsApp">${ic('whatsapp')}</a> ` : ''}<button class="btn vert petit" data-payer="${esc(r.id)}">${ic('argent')} Encaisser</button></td>
          </tr>`;
        }).join('')}</tbody>
      </table>` : `<div class="vide">${ic('resto')}<br>${d.restaurants.length ? 'Aucun restaurant ne correspond.' : 'Aucun restaurant pour l’instant. Créez le premier avec « Nouveau restaurant ».'}</div>`;
    document.querySelectorAll('tr.lien').forEach((tr) => tr.addEventListener('click', (e) => {
      if (e.target.closest('[data-payer], a')) return;
      location.hash = `#/restaurant/${tr.dataset.id}`;
    }));
    document.querySelectorAll('[data-payer]').forEach((b) => b.addEventListener('click', () => {
      const r = d.restaurants.find((x) => x.id === b.dataset.payer);
      dialoguePaiement(r.id, r.nom, r.tarif, r.abonnement, () => ecranRestaurants());
    }));
  };
  dessiner();
  page.querySelectorAll('[data-filtre]').forEach((b) => b.addEventListener('click', () => {
    etat.filtre = b.dataset.filtre;
    page.querySelectorAll('[data-filtre]').forEach((x) => x.classList.toggle('actif', x === b));
    dessiner();
  }));
  document.getElementById('cherche').addEventListener('input', (e) => {
    etat.recherche = e.target.value;
    dessiner();
  });
  document.getElementById('nouveau').addEventListener('click', () => dialogueNouveau());
  document.getElementById('export').addEventListener('click', () => exporterRestaurants(d.restaurants));
}

// -------------------------------------------------------- nouveau restaurant
const optionsMoyens = (choisi) => MOYENS.map((m) => `<option ${m === choisi ? 'selected' : ''}>${m}</option>`).join('');

function dialogueNouveau() {
  const g = etat.reglages || {};
  const d = dialogue(`
    ${enteteDlg('resto', 'orange', 'Nouveau restaurant', 'Le patron fera la première connexion ; il ajoutera ensuite ses appareils et son personnel.')}
    <form class="form" id="f">
      <div class="etape">1 · Identité</div>
      <div class="deux">
        <label>Nom du restaurant<input name="nom" required maxlength="120" placeholder="Le Grill du Plateau"></label>
        <label>Nom du patron <span class="aide">(son compte dans l’application)</span><input name="admin" value="Patron" maxlength="60"></label>
      </div>
      <div class="deux">
        <label>Slogan<input name="slogan" maxlength="160" placeholder="Les meilleures grillades d’Abidjan"></label>
        <label>Prestations<input name="prestations" maxlength="160" placeholder="Grillades · Boissons · Livraison"></label>
      </div>
      <div class="trois">
        <label>Couleur principale<input name="couleurPrincipale" type="color" value="#FF7A1A"></label>
        <label>Couleur secondaire<input name="couleurSecondaire" type="color" value="#13234A"></label>
        <label>Logo <span class="aide">(PNG, JPEG, SVG)</span><input name="fichierLogo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label>
      </div>
      <div class="trois">
        <label>Contact (patron)<input name="contactNom" maxlength="80"></label>
        <label>Téléphone / WhatsApp<input name="telephone" maxlength="40" placeholder="+225 …"></label>
        <label>Ville<input name="ville" maxlength="80" placeholder="Abidjan"></label>
      </div>
      <div class="bandeau bleu" style="margin:0">${ic('info')} L’identifiant du restaurant et le code du patron sont générés automatiquement à la création.</div>
      <hr class="separateur">
      <div class="etape">2 · Abonnement</div>
      <div class="trois">
        <label>Tarif mensuel (F)<input name="tarifMensuel" type="number" min="0" step="500" value="${esc(g.tarifDefaut || 40000)}"></label>
        <label>Début<input name="debut" type="date" value="${aujourdhui()}"></label>
        <label>Délai de grâce (jours)<input name="delaiGrace" type="number" min="0" max="60" value="${esc(g.graceDefaut || 5)}"></label>
      </div>
      <div class="trois">
        <label>Mois payés d’avance<input name="moisPayes" type="number" min="0" max="36" value="1"></label>
        <label>Montant encaissé (F)<input name="montantPaye" type="number" min="0" step="500"></label>
        <label>Ou jours d’essai gratuit<input name="joursEssai" type="number" min="0" max="60" value="0"></label>
      </div>
      <div class="deux">
        <label>Moyen de paiement<select name="moyen">${optionsMoyens()}</select></label>
        <label>Référence<input name="reference" maxlength="80" placeholder="N° de transaction"></label>
      </div>
      <label>Notes internes<textarea name="notes" rows="2" maxlength="2000"></textarea></label>
      <div class="erreur" id="err"></div>
      <div class="actions"><button type="button" class="btn clair" data-fermer>Annuler</button><button class="btn principal">${ic('plus')} Créer le restaurant</button></div>
    </form>`, { large: true });
  const f = d.querySelector('#f');
  const montant = f.elements.montantPaye;
  const majMontant = () => (montant.placeholder = String((Number(f.elements.tarifMensuel.value) || 0) * (Number(f.elements.moisPayes.value) || 0)));
  f.elements.tarifMensuel.addEventListener('input', majMontant);
  f.elements.moisPayes.addEventListener('input', majMontant);
  majMontant();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    action(f.querySelector('button.principal'), async () => {
      const v = lireFormulaire(f, true);
      v.logo = await lireLogo(f.elements.fichierLogo.files[0]);
      if (v.moisPayes > 0 && v.montantPaye === undefined) v.montantPaye = Number(montant.placeholder);
      const r = await api('POST', 'restaurants', v);
      d.close();
      afficherAcces(v.nom, r, v.telephone, true);
      rendre();
    }, d.querySelector('#err'));
  });
}

/** Message WhatsApp au patron : adresse de l'application, identifiant et code. */
function lienAcces(telephone, nomResto, acces) {
  const tel = String(telephone || '').replace(/[^\d]/g, '');
  const g = etat.reglages || {};
  const texte = `Bienvenue sur ${g.nomPlateforme || 'MonRestoDjaz'} ! Voici les accès de « ${nomResto} ».\n`
    + `1. Ouvrez ${g.adresseApp || 'l’application'} sur votre téléphone.\n`
    + '2. Choisissez « Je suis le patron ».\n'
    + `3. Identifiant du restaurant : ${acces.id}\n4. Votre code patron : ${acces.pin}\n`
    + 'Gardez ce code secret. Vous ajouterez ensuite vous-même vos appareils et votre personnel.';
  const numero = tel.length >= 8 ? (tel.length <= 10 ? `225${tel}` : tel) : '';
  return `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`;
}

/** Identifiant du restaurant + code du patron (affichés une seule fois). */
function afficherAcces(nom, acces, telephone, creation = false) {
  const d = dialogue(`
    ${enteteDlg('ok', 'vert', creation ? `« ${esc(nom)} » est prêt` : 'Nouveau code du patron', 'Transmettez ces accès au patron. Le code ne sera plus affiché ensuite.')}
    <div class="grille" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:14px">
      <div class="carte" style="box-shadow:none;text-align:center"><div class="aide">Identifiant du restaurant</div><div class="code-liaison" style="font-size:22px;letter-spacing:1px;margin-top:8px;word-break:break-all">${esc(acces.id)}</div></div>
      <div class="carte" style="box-shadow:none;text-align:center"><div class="aide">Code du patron${acces.admin ? ` (${esc(acces.admin)})` : ''}</div><div class="code-liaison" style="font-size:30px;margin-top:8px">${esc(acces.pin)}</div></div>
    </div>
    <p>Dans l’application, le patron choisit <strong>Je suis le patron</strong>, saisit l’identifiant et son code. Son appareil reste ensuite lié au restaurant ; il ajoute lui-même ses appareils et son personnel.</p>
    <div class="actions">
      <button class="btn clair" id="copier">${ic('telechargement')} Copier</button>
      <a class="btn whatsapp" href="${esc(lienAcces(telephone, nom, acces))}" target="_blank" rel="noopener">${ic('whatsapp')} Envoyer au patron</a>
      <button class="btn principal" data-fermer>Terminé</button>
    </div>`);
  d.querySelector('#copier').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`Restaurant : ${nom}\nIdentifiant : ${acces.id}\nCode du patron : ${acces.pin}`);
      toast('Accès copiés.');
    } catch {
      toast('Copie impossible : notez les accès à la main.', true);
    }
  });
}

// ---------------------------------------------------------------- paiement
function dialoguePaiement(id, nom, tarif, abonnement, apres) {
  const suite = abonnement.etat === 'actif' || abonnement.etat === 'grace';
  const d = dialogue(`
    ${enteteDlg('argent', 'vert', `Encaisser — ${esc(nom)}`, abonnement.fin ? `Abonnement actuel jusqu’au ${date(abonnement.fin)} (${esc(LIB_ETAT[abonnement.etat] || abonnement.etat)}).` : 'Aucune échéance pour l’instant.')}
    <div class="bandeau ${suite ? 'bleu' : 'ambre'}">${ic('info')} ${suite ? 'La nouvelle période s’ajoute à la suite de l’abonnement actuel.' : 'La nouvelle période démarre aujourd’hui.'}</div>
    <form class="form" id="f">
      <div class="raccourcis">${[1, 3, 6, 12].map((m) => `<button type="button" class="puce ${m === 1 ? 'actif' : ''}" data-mois="${m}">${m} mois</button>`).join('')}</div>
      <div class="deux">
        <label>Nombre de mois<input name="mois" type="number" min="1" max="36" value="1" required></label>
        <label>Montant (F)<input name="montant" type="number" min="0" step="500" value="${tarif || ''}" required></label>
      </div>
      <div class="deux">
        <label>Moyen<select name="moyen">${optionsMoyens()}</select></label>
        <label>Référence<input name="reference" maxlength="80" placeholder="N° de transaction"></label>
      </div>
      <label>Note<input name="note" maxlength="255"></label>
      <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="recu" checked style="width:auto"> Imprimer le reçu après l’enregistrement</label>
      <div class="erreur" id="err"></div>
      <div class="actions"><button type="button" class="btn clair" data-fermer>Annuler</button><button class="btn vert">${ic('ok')} Enregistrer le paiement</button></div>
    </form>`);
  const f = d.querySelector('#f');
  const majMontant = () => (f.elements.montant.value = (tarif || 0) * (Number(f.elements.mois.value) || 0));
  f.elements.mois.addEventListener('input', majMontant);
  d.querySelectorAll('[data-mois]').forEach((b) => b.addEventListener('click', () => {
    f.elements.mois.value = b.dataset.mois;
    d.querySelectorAll('[data-mois]').forEach((x) => x.classList.toggle('actif', x === b));
    majMontant();
  }));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const recu = d.querySelector('#recu').checked;
    action(f.querySelector('.btn.vert'), async () => {
      const v = lireFormulaire(f, true);
      const r = await api('POST', `restaurants/${encodeURIComponent(id)}/paiements`, v);
      d.close();
      toast(`Paiement enregistré : accès jusqu’au ${date(r.fin)}.`);
      if (recu) imprimerRecu({ id: r.id, cree_le: new Date().toISOString(), montant: v.montant, mois: v.mois, periode_debut: r.debut, periode_fin: r.fin, moyen: v.moyen, reference: v.reference, note: v.note, auteur: etat.nom }, nom);
      apres();
    }, d.querySelector('#err'));
  });
}

// ---------------------------------------------------------------- fiche restaurant
async function ecranRestaurant(id, onglet = 'abonnement') {
  const page = coquille('restaurants');
  if (!etat.reglages) await chargerTableau();
  const d = await api('GET', `restaurants/${encodeURIComponent(id)}`);
  const r = d.restaurant;
  const a = d.abonnement;
  const c1 = r.couleurPrincipale || '#FF7A1A';
  const c2 = r.couleurSecondaire || '#13234A';
  const wa = lienRelance({ ...r, contact: r.contactNom, tarif: r.tarifMensuel, abonnement: a });
  const total = d.paiements.reduce((s, p) => s + p.montant, 0);
  const relance = wa ? ` <a class="btn whatsapp petit" href="${esc(wa)}" target="_blank" rel="noopener">${ic('whatsapp')} Relancer</a>` : '';
  const bandeau = {
    grace: `<div class="bandeau ambre">${ic('horloge')} Abonnement expiré le ${date(a.fin)} : coupure automatique dans ${a.joursRestants} jour(s) sans paiement.${relance}</div>`,
    bloque: `<div class="bandeau rouge">${ic('verrou')} Accès coupé depuis le ${date(a.finGrace)} (impayé). Le patron et le personnel ne peuvent plus utiliser l’application ; les données sont conservées.${relance}</div>`,
    suspendu: `<div class="bandeau rouge">${ic('pause')} Restaurant suspendu${r.motifSuspension ? ` : ${esc(r.motifSuspension)}` : ''}.</div>`,
  }[a.etat] || '';
  page.innerHTML = `
    <a href="#/restaurants" class="btn fantome petit" style="margin-bottom:10px">← Restaurants</a>
    <div class="hero" style="background:linear-gradient(135deg, ${esc(c2)} 0%, ${esc(c2)} 45%, ${esc(c1)} 140%)">
      <div class="haut">
        <div class="logo-resto" style="${r.logo ? `background-image:url('${esc(r.logo)}')` : `background-color:${esc(c1)};color:#fff`}">${r.logo ? '' : initiales(r.nom)}</div>
        <div><h1>${esc(r.nom)}</h1><div class="meta">${esc(r.slogan || '')}</div><div class="meta">Identifiant : <strong style="color:#fff">${esc(r.id)}</strong> · ${badge(a.etat)}</div></div>
        <div class="actions">
          <button class="btn vert" id="payer">${ic('argent')} Encaisser</button>
          ${wa && a.etat !== 'illimite' ? `<a class="btn whatsapp" href="${esc(wa)}" target="_blank" rel="noopener">${ic('whatsapp')} Relancer</a>` : ''}
          <button class="btn clair" id="code">${ic('verrou')} Code du patron</button>
          ${r.suspendu ? `<button class="btn clair" id="reactiver">${ic('lecture')} Réactiver</button>` : `<button class="btn clair" id="suspendre">${ic('pause')} Suspendre</button>`}
        </div>
      </div>
    </div>
    ${bandeau}
    <div class="grille stats">
      <div class="carte stat"><div class="lib">Fin d’abonnement</div><div class="val chiffres">${a.fin ? date(a.fin) : '—'}</div><div class="aide">${texteJours(a)}</div></div>
      <div class="carte stat"><div class="lib">Tarif</div><div class="val chiffres">${r.tarifMensuel ? franc(r.tarifMensuel) : '—'}</div><div class="aide">par mois · grâce ${r.delaiGrace} j</div></div>
      <div class="carte stat"><div class="lib">Total encaissé</div><div class="val chiffres">${franc(total)}</div><div class="aide">${d.paiements.length} paiement(s)</div></div>
      <div class="carte stat"><div class="lib">Appareils actifs</div><div class="val chiffres">${d.appareils.filter((x) => !x.revoque).length}</div><div class="aide">activité ${depuis(d.appareils.map((x) => x.vu_le).filter(Boolean).sort().at(-1))}</div></div>
      <div class="carte stat"><div class="lib">Factures (30 j)</div><div class="val chiffres">${d.activite.factures30j}</div><div class="aide">${(d.activite.octets / 1048576).toFixed(2)} Mo de données</div></div>
    </div>
    <div class="onglets">
      ${[['abonnement', 'Abonnement & paiements'], ['identite', 'Identité'], ['infos', 'Informations'], ['appareils', 'Appareils'], ['historique', 'Historique']]
        .map(([k, t]) => `<button data-onglet="${k}" class="${k === onglet ? 'actif' : ''}">${t}</button>`).join('')}
    </div>
    <div id="corps"></div>`;
  page.querySelectorAll('[data-onglet]').forEach((b) => b.addEventListener('click', () => ecranRestaurant(id, b.dataset.onglet)));
  const recharger = () => ecranRestaurant(id, onglet);
  document.getElementById('payer').addEventListener('click', () => dialoguePaiement(r.id, r.nom, r.tarifMensuel, a, recharger));
  document.getElementById('code').addEventListener('click', () => dialogueCode(r, recharger));
  document.getElementById('suspendre')?.addEventListener('click', () => dialogueSuspendre(r, recharger));
  document.getElementById('reactiver')?.addEventListener('click', () => action(null, async () => {
    await api('PATCH', `restaurants/${encodeURIComponent(id)}`, { suspendu: false });
    toast('Restaurant réactivé.');
    recharger();
  }));
  const corps = document.getElementById('corps');
  ({ abonnement: ongletAbonnement, identite: ongletIdentite, infos: ongletInfos, appareils: ongletAppareils, historique: ongletHistorique })[onglet](corps, d, recharger);
}

function dialogueSuspendre(r, apres) {
  const d = dialogue(`
    ${enteteDlg('pause', 'rouge', `Suspendre « ${esc(r.nom)} » ?`, 'Le patron et tout le personnel perdent l’accès immédiatement. Les données sont conservées.')}
    <form class="form" id="f">
      <label>Motif (visible sur l’écran de blocage)<input name="motif" maxlength="160" placeholder="Contrat résilié, litige…"></label>
      <div class="actions"><button type="button" class="btn clair" data-fermer>Annuler</button><button class="btn rouge">${ic('pause')} Suspendre</button></div>
    </form>`);
  const f = d.querySelector('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    action(f.querySelector('.rouge'), async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(r.id)}`, { suspendu: true, motif: f.elements.motif.value });
      d.close();
      toast('Restaurant suspendu.');
      apres();
    });
  });
}

function tableauPaiements(paiements, avecResto = false) {
  return `<table><thead><tr><th>Date</th>${avecResto ? '<th>Restaurant</th>' : ''}<th>Montant</th><th>Période</th><th>Moyen</th><th></th></tr></thead><tbody>
    ${paiements.map((p) => `<tr><td>${dateHeure(p.cree_le)}<span class="aide" style="display:block">par ${esc(p.auteur || '—')}</span></td>
      ${avecResto ? `<td><a href="#/restaurant/${esc(p.restaurant_id)}"><strong>${esc(p.restaurant)}</strong></a></td>` : ''}
      <td><strong class="chiffres">${franc(p.montant)}</strong><span class="aide" style="display:block">${p.mois} mois</span></td>
      <td class="chiffres">${date(p.periode_debut)} → ${date(p.periode_fin)}</td><td>${esc(p.moyen)}<span class="aide" style="display:block">${esc(p.reference)}</span></td>
      <td style="white-space:nowrap;text-align:right"><button class="btn clair petit" data-recu="${esc(p.id)}">${ic('imprimer')} Reçu</button>
      ${avecResto ? '' : `<button class="btn fantome petit" data-annuler="${esc(p.id)}" title="Annuler ce paiement">${ic('croix')}</button>`}</td></tr>`).join('')}
  </tbody></table>`;
}
function brancherPaiements(zone, paiements, resto, apres) {
  zone.querySelectorAll('[data-recu]').forEach((b) => b.addEventListener('click', () => {
    const p = paiements.find((x) => x.id === b.dataset.recu);
    imprimerRecu(p, resto || p.restaurant);
  }));
  zone.querySelectorAll('[data-annuler]').forEach((b) => b.addEventListener('click', () => {
    if (!confirm('Annuler ce paiement ? La date de fin d’abonnement reviendra au paiement précédent.')) return;
    action(b, async () => {
      await api('DELETE', `paiements/${encodeURIComponent(b.dataset.annuler)}`);
      toast('Paiement annulé.');
      apres();
    });
  }));
}

function ongletAbonnement(corps, d, recharger) {
  const r = d.restaurant;
  corps.innerHTML = `
    <div class="grille deux-col" style="grid-template-columns:minmax(280px,1fr) 2fr">
      <form class="carte form" id="f">
        <div class="titre-carte"><h2>Réglages de l’abonnement</h2></div>
        <label>Tarif mensuel (F)<input name="tarifMensuel" type="number" min="0" step="500" value="${r.tarifMensuel}"></label>
        <label>Délai de grâce (jours)<input name="delaiGrace" type="number" min="0" max="60" value="${r.delaiGrace}"><span class="aide">Après la date de fin, l’accès reste ouvert ce nombre de jours, puis il est coupé automatiquement.</span></label>
        <label>Fin d’abonnement<input name="abonnementFin" type="date" value="${esc(r.abonnementFin || '')}"><span class="aide">Normalement fixée par les paiements. Vide = sans échéance.</span></label>
        <div class="raccourcis"><button type="button" class="puce" data-offrir="7">Offrir 7 jours</button><button type="button" class="puce" data-offrir="30">Offrir 1 mois</button></div>
        <div class="erreur" id="err"></div>
        <button class="btn principal">Enregistrer</button>
      </form>
      <div class="carte table-defile">
        <div class="titre-carte"><h2>Paiements</h2><span class="aide">Total ${franc(d.paiements.reduce((s, p) => s + p.montant, 0))}</span></div>
        ${d.paiements.length ? tableauPaiements(d.paiements) : `<div class="vide">${ic('argent')}<br>Aucun paiement enregistré.</div>`}
      </div>
    </div>`;
  const f = corps.querySelector('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = lireFormulaire(f);
    v.abonnementFin = v.abonnementFin || null;
    action(f.querySelector('button.principal'), async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(r.id)}`, v);
      toast('Abonnement mis à jour.');
      recharger();
    }, corps.querySelector('#err'));
  });
  // Geste commercial : prolonge la fin sans paiement (noté dans l'historique).
  corps.querySelectorAll('[data-offrir]').forEach((b) => b.addEventListener('click', () => {
    const base = r.abonnementFin && r.abonnementFin >= aujourdhui() ? r.abonnementFin : aujourdhui();
    const fin = new Date(Date.parse(`${base}T12:00:00Z`) + Number(b.dataset.offrir) * 864e5).toISOString().slice(0, 10);
    if (!confirm(`Prolonger gratuitement l’accès jusqu’au ${date(fin)} ?`)) return;
    action(b, async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(r.id)}`, { abonnementFin: fin });
      toast(`Accès prolongé jusqu’au ${date(fin)}.`);
      recharger();
    });
  }));
  brancherPaiements(corps, d.paiements, r.nom, recharger);
}

function ongletIdentite(corps, d, recharger) {
  const r = d.restaurant;
  let logo = r.logo || '';
  corps.innerHTML = `
    <div class="grille" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">
      <form class="carte form" id="f">
        <div class="titre-carte"><h2>Identité visuelle</h2></div>
        <label>Nom affiché<input name="nom" value="${esc(r.nom)}" maxlength="120" required></label>
        <label>Slogan<input name="slogan" value="${esc(r.slogan)}" maxlength="160"></label>
        <label>Prestations<input name="prestations" value="${esc(r.prestations)}" maxlength="160"></label>
        <div class="deux">
          <label>Couleur principale<input name="couleurPrincipale" type="color" value="${esc(r.couleurPrincipale || '#FF7A1A')}"></label>
          <label>Couleur secondaire<input name="couleurSecondaire" type="color" value="${esc(r.couleurSecondaire || '#13234A')}"></label>
        </div>
        <div class="deux" style="align-items:end">
          <label>Logo<input name="fichierLogo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label>
          <button type="button" class="btn clair" id="sansLogo">${ic('croix')} Retirer le logo</button>
        </div>
        <p class="aide">Les appareils du restaurant appliquent la nouvelle identité au prochain démarrage de l’application.</p>
        <div class="erreur" id="err"></div>
        <button class="btn principal">Enregistrer l’identité</button>
      </form>
      <div class="carte"><div class="titre-carte"><h2>Aperçu dans l’application</h2></div><div id="apercu" style="max-width:340px;margin:auto"></div></div>
    </div>`;
  const f = corps.querySelector('#f');
  const apercu = () => {
    const v = lireFormulaire(f);
    corps.querySelector('#apercu').innerHTML = `
      <div class="apercu-app" style="background:radial-gradient(ellipse at 50% 0%, ${esc(v.couleurSecondaire)}cc, ${esc(v.couleurSecondaire)} 40%, #05070d)">
        <div class="logo-img" style="${logo ? `background-image:url('${esc(logo)}')` : `background-color:${esc(v.couleurPrincipale)};color:#fff`}">${logo ? '' : initiales(v.nom)}</div>
        <div class="nom">${esc(v.nom)}</div><div class="slogan">${esc(v.slogan)}</div>
        <div class="tuile">Qui prend son poste ?<span class="bouton" style="background:${esc(v.couleurPrincipale)}">Valider la commande</span></div>
      </div>`;
  };
  f.addEventListener('input', apercu);
  f.elements.fichierLogo.addEventListener('change', async () => {
    logo = (await lireLogo(f.elements.fichierLogo.files[0]).catch((e) => toast(e.message, true))) || logo;
    apercu();
  });
  corps.querySelector('#sansLogo').addEventListener('click', () => {
    logo = '';
    f.elements.fichierLogo.value = '';
    apercu();
  });
  apercu();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = lireFormulaire(f);
    v.logo = logo;
    action(f.querySelector('button.principal'), async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(r.id)}`, v);
      toast('Identité enregistrée.');
      recharger();
    }, corps.querySelector('#err'));
  });
}

function ongletInfos(corps, d, recharger) {
  const r = d.restaurant;
  corps.innerHTML = `
    <form class="carte form" id="f" style="max-width:820px">
      <div class="titre-carte"><h2>Informations</h2><span class="aide">créé le ${date(r.creeLe)}</span></div>
      <div class="deux">
        <label>Contact (patron)<input name="contactNom" value="${esc(r.contactNom)}" maxlength="80"></label>
        <label>Téléphone / WhatsApp<input name="telephone" value="${esc(r.telephone)}" maxlength="40"></label>
      </div>
      <div class="deux">
        <label>Ville<input name="ville" value="${esc(r.ville)}" maxlength="80"></label>
        <label>Domaine<input name="domaine" value="${esc(r.domaine)}" maxlength="120" placeholder="grill-plateau.monrestodjaz.com"></label>
      </div>
      <label>Notes internes<textarea name="notes" rows="5" maxlength="2000">${esc(r.notes)}</textarea></label>
      <div class="erreur" id="err"></div>
      <button class="btn principal" style="justify-self:start">Enregistrer</button>
    </form>`;
  const f = corps.querySelector('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    action(f.querySelector('button'), async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(r.id)}`, lireFormulaire(f));
      toast('Informations enregistrées.');
      recharger();
    }, corps.querySelector('#err'));
  });
}

function ongletAppareils(corps, d, recharger) {
  const r = d.restaurant;
  const TYPE = { tablette: 'Tablette', caisse: 'Ordinateur de caisse', telephone: 'Téléphone' };
  corps.innerHTML = `
    <div class="carte table-defile" style="padding:8px 14px">
      ${d.appareils.length ? `<table><thead><tr><th>Appareil</th><th>Type</th><th>Poste</th><th>Lié le</th><th>Activité</th><th></th></tr></thead><tbody>
        ${d.appareils.map((x) => `<tr style="${x.revoque ? 'opacity:.45' : ''}"><td><div class="cellule-resto"><span class="pastille ic-bleu" style="width:34px;height:34px">${ic('appareil')}</span><div><strong>${esc(x.nom)}</strong>${x.admin ? ' <span class="badge b-illimite">patron</span>' : ''}</div></div></td>
          <td>${esc(TYPE[x.type] || x.type)}</td><td>${esc(x.roles || 'tous')}</td><td>${dateHeure(x.cree_le)}</td><td><span class="aide">${depuis(x.vu_le)}</span></td>
          <td style="text-align:right">${x.revoque ? '<span class="aide">retiré</span>' : `<button class="btn clair petit" data-retirer="${esc(x.id)}">${ic('croix')} Retirer</button>`}</td></tr>`).join('')}
        </tbody></table>` : `<div class="vide">${ic('appareil')}<br>Aucun appareil lié. Le patron fera la première connexion avec l’identifiant <strong>${esc(r.id)}</strong>.</div>`}
    </div>`;
  corps.querySelectorAll('[data-retirer]').forEach((b) => b.addEventListener('click', () => {
    if (!confirm('Retirer cet appareil ? Il perdra immédiatement l’accès et ses données locales seront effacées.')) return;
    action(b, async () => {
      await api('DELETE', `restaurants/${encodeURIComponent(r.id)}/appareils/${encodeURIComponent(b.dataset.retirer)}`);
      toast('Appareil retiré.');
      recharger();
    });
  }));
}

function ongletHistorique(corps, d) {
  corps.innerHTML = `<div class="carte">${listeJournal(d.journal)}</div>`;
}

const STYLE_JOURNAL = (t) => (t === 'paiement_annule' ? ['croix', 'rouge'] : t.startsWith('paiement') ? ['argent', 'vert']
  : ['etat_bloque', 'suspension', 'etat_suspendu'].includes(t) ? ['verrou', 'rouge'] : t === 'etat_grace' ? ['horloge', 'ambre']
  : t === 'creation' ? ['resto', 'orange'] : t.startsWith('etat_') || t === 'reactivation' ? ['ok', 'vert'] : t === 'connexion' ? ['verrou', 'bleu'] : ['crayon', 'bleu']);
function listeJournal(lignes, avecResto = false) {
  if (!lignes.length) return `<div class="vide">${ic('historique')}<br>Aucun événement.</div>`;
  return `<ul class="journal">${lignes.map((j) => {
    const [i, c] = STYLE_JOURNAL(j.type);
    return `<li><span class="ic ic-${c}">${ic(i)}</span><div>${esc(j.message)}<div class="auteur">${avecResto && j.restaurant ? `${esc(j.restaurant)} · ` : ''}${esc(j.auteur)}</div></div><time>${dateHeure(j.cree_le)}</time></li>`;
  }).join('')}</ul>`;
}

function dialogueCode(r, apres) {
  const d = dialogue(`
    ${enteteDlg('verrou', 'bleu', 'Accès du patron', esc(r.nom))}
    <p>Identifiant du restaurant : <strong>${esc(r.id)}</strong></p>
    <p class="aide">Le code du patron n’est jamais conservé en clair. S’il l’a oublié, générez-en un nouveau : l’ancien ne fonctionnera plus.</p>
    <div class="erreur" id="err"></div>
    <div class="actions"><button type="button" class="btn clair" data-fermer>Fermer</button><button class="btn principal" id="nouveauCode">${ic('verrou')} Générer un nouveau code</button></div>`);
  d.querySelector('#nouveauCode').addEventListener('click', (e) => action(e.currentTarget, async () => {
    const x = await api('POST', `restaurants/${encodeURIComponent(r.id)}/code-patron`);
    d.close();
    afficherAcces(r.nom, { id: r.id, pin: x.pin, admin: x.admin }, r.telephone);
    apres();
  }, d.querySelector('#err')));
}

// ---------------------------------------------------------------- paiements
async function ecranPaiements() {
  const page = coquille('paiements');
  if (!etat.reglages) await chargerTableau();
  const tout = etat.moisPaiements === 'tout';
  const mois = tout || !etat.moisPaiements ? aujourdhui().slice(0, 7) : etat.moisPaiements;
  const premier = `${mois}-01`;
  const dernier = new Date(Date.UTC(Number(mois.slice(0, 4)), Number(mois.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const d = await api('GET', tout ? 'paiements' : `paiements?depuis=${premier}&jusqua=${dernier}`);
  const parMoyen = {};
  for (const p of d.paiements) parMoyen[p.moyen || 'Autre'] = (parMoyen[p.moyen || 'Autre'] || 0) + p.montant;
  page.innerHTML = `
    <div class="entete">
      <div><h1>Paiements</h1><p class="sous">${tout ? 'Tous les paiements' : new Date(`${mois}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })} · ${d.paiements.length} paiement(s)</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <input type="month" id="mois" value="${tout ? '' : mois}" style="width:auto">
        <button class="btn clair" id="tout">${tout ? 'Par mois' : 'Tout afficher'}</button>
        <button class="btn clair" id="export">${ic('telechargement')} Exporter</button>
      </div>
    </div>
    <div class="grille kpis">
      <div class="carte kpi"><div class="icone ic-vert">${ic('argent', 20)}</div><div class="lib">Total encaissé</div><div class="val chiffres">${franc(d.total)}</div><div class="aide">${d.paiements.length} paiement(s)</div></div>
      ${Object.entries(parMoyen).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([m, t]) => `<div class="carte kpi"><div class="icone ic-orange">${ic('argent', 20)}</div><div class="lib">${esc(m)}</div><div class="val chiffres">${franc(t)}</div><div class="aide">${Math.round((t / (d.total || 1)) * 100)} % du total</div></div>`).join('')}
    </div>
    <div class="carte table-defile" style="padding:8px 14px">${d.paiements.length ? tableauPaiements(d.paiements, true) : `<div class="vide">${ic('argent')}<br>Aucun paiement sur cette période.</div>`}</div>`;
  brancherPaiements(page, d.paiements, null, ecranPaiements);
  document.getElementById('mois').addEventListener('change', (e) => {
    etat.moisPaiements = e.target.value || null;
    ecranPaiements();
  });
  document.getElementById('tout').addEventListener('click', () => {
    etat.moisPaiements = tout ? null : 'tout';
    ecranPaiements();
  });
  document.getElementById('export').addEventListener('click', () => exporterCsv('paiements', ['Date', 'Restaurant', 'Montant', 'Mois', 'Début', 'Fin', 'Moyen', 'Référence', 'Note', 'Enregistré par'],
    d.paiements.map((p) => [p.cree_le, p.restaurant, p.montant, p.mois, p.periode_debut, p.periode_fin, p.moyen, p.reference, p.note, p.auteur])));
}

// ---------------------------------------------------------------- historique global
async function ecranHistorique() {
  const page = coquille('historique');
  const d = await api('GET', 'journal?limite=1000');
  const types = {
    tous: () => true,
    paiements: (j) => j.type.startsWith('paiement'),
    coupures: (j) => j.type.startsWith('etat_') || ['suspension', 'reactivation'].includes(j.type),
    restaurants: (j) => ['creation', 'modification', 'code_liaison', 'appareil_retire'].includes(j.type),
    securite: (j) => ['connexion', 'securite', 'reglages'].includes(j.type),
  };
  const lib = { tous: 'Tout', paiements: 'Paiements', coupures: 'Retards et coupures', restaurants: 'Restaurants', securite: 'Connexions et réglages' };
  let filtre = 'tous';
  let q = '';
  page.innerHTML = `
    <div class="entete"><div><h1>Historique</h1><p class="sous">Tout ce qui s’est passé sur la plateforme, du plus récent au plus ancien.</p></div>
      <button class="btn clair" id="export">${ic('telechargement')} Exporter</button></div>
    <div class="filtres">${Object.keys(types).map((k) => `<button class="puce ${k === filtre ? 'actif' : ''}" data-f="${k}">${lib[k]}</button>`).join('')}
      <div class="recherche" style="margin-left:auto">${ic('recherche')}<input id="cherche" placeholder="Rechercher…"></div></div>
    <div class="carte" id="liste"></div>`;
  const dessiner = () => {
    const l = d.journal.filter(types[filtre]).filter((j) => !q || `${j.message} ${j.restaurant || ''} ${j.auteur}`.toLowerCase().includes(q));
    document.getElementById('liste').innerHTML = listeJournal(l, true);
  };
  dessiner();
  page.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
    filtre = b.dataset.f;
    page.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('actif', x === b));
    dessiner();
  }));
  document.getElementById('cherche').addEventListener('input', (e) => {
    q = e.target.value.toLowerCase();
    dessiner();
  });
  document.getElementById('export').addEventListener('click', () => exporterCsv('historique', ['Date', 'Restaurant', 'Type', 'Événement', 'Auteur'], d.journal.map((j) => [j.cree_le, j.restaurant || '', j.type, j.message, j.auteur])));
}

// ---------------------------------------------------------------- réglages
async function ecranReglages() {
  const page = coquille('reglages');
  const t = await chargerTableau();
  const g = t.reglages;
  page.innerHTML = `
    <div class="entete"><div><h1>Hébergement & réglages</h1><p class="sous">Échéances de la plateforme et informations affichées aux restaurants.</p></div></div>
    <div class="grille" style="grid-template-columns:repeat(auto-fit,minmax(360px,1fr))">
      <form class="carte form" id="fHeb">
        <div class="titre-carte"><h2>Hébergement</h2>${badgeEcheance(t.hebergement)}</div>
        <label>Offre<input name="hebergementOffre" value="${esc(g.hebergementOffre)}" placeholder="Hébergement Node.js 24 mois — 155 $"></label>
        <div class="deux">
          <label>Fin de l’hébergement<input name="hebergementFin" type="date" value="${esc(g.hebergementFin)}"></label>
          <label>Fin du nom de domaine<input name="domaineFin" type="date" value="${esc(g.domaineFin)}"></label>
        </div>
        <label>Espace de la base de données (Mo)<input name="quotaBaseMo" type="number" min="50" value="${esc(g.quotaBaseMo)}"><span class="aide">Utilisé : ${(t.chiffres.espaceOctets / 1048576).toFixed(1)} Mo. Jauge orange à 65 %, rouge à 85 %.</span></label>
        <p class="aide" style="margin:0">Alerte 60 jours avant l’échéance de l’hébergement, en rouge à 30 jours.</p>
        <button class="btn principal" style="justify-self:start">Enregistrer</button>
      </form>
      <form class="carte form" id="fContact">
        <div class="titre-carte"><h2>Contact affiché aux clients</h2></div>
        <p class="aide" style="margin:0">Visible sur l’écran de blocage, le bandeau de retard, les relances WhatsApp et les reçus.</p>
        <label>Nom de la plateforme<input name="nomPlateforme" value="${esc(g.nomPlateforme)}"></label>
        <label>Adresse de l’application <span class="aide">(envoyée aux patrons)</span><input name="adresseApp" value="${esc(g.adresseApp)}" placeholder="https://app.monrestodjaz.com"></label>
        <div class="deux">
          <label>Téléphone / WhatsApp<input name="contactTelephone" value="${esc(g.contactTelephone)}" placeholder="+225 01 40 68 49 67"></label>
          <label>E-mail<input name="contactEmail" type="email" value="${esc(g.contactEmail)}"></label>
        </div>
        <button class="btn principal" style="justify-self:start">Enregistrer</button>
      </form>
      <form class="carte form" id="fDefaut">
        <div class="titre-carte"><h2>Offre par défaut</h2></div>
        <div class="trois">
          <label>Tarif mensuel (F)<input name="tarifDefaut" type="number" min="0" step="500" value="${esc(g.tarifDefaut)}"></label>
          <label>Délai de grâce (j)<input name="graceDefaut" type="number" min="0" max="60" value="${esc(g.graceDefaut)}"></label>
          <label>Mise en service (F)<input name="fraisMiseEnService" type="number" min="0" step="500" value="${esc(g.fraisMiseEnService)}"></label>
        </div>
        <button class="btn principal" style="justify-self:start">Enregistrer</button>
      </form>
      <form class="carte form" id="fMdp">
        <div class="titre-carte"><h2>Mot de passe de la console</h2></div>
        <label>Mot de passe actuel<input name="ancien" type="password" autocomplete="current-password" required></label>
        <label>Nouveau mot de passe <span class="aide">(10 caractères au moins)</span><input name="nouveau" type="password" minlength="10" autocomplete="new-password" required></label>
        <div class="erreur" id="errMdp"></div>
        <button class="btn" style="justify-self:start">Changer le mot de passe</button>
      </form>
    </div>`;
  for (const id of ['fHeb', 'fContact', 'fDefaut']) {
    const f = document.getElementById(id);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      action(f.querySelector('button'), async () => {
        const r = await api('PATCH', 'reglages', lireFormulaire(f));
        etat.reglages = r.reglages;
        toast('Réglages enregistrés.');
      });
    });
  }
  const fm = document.getElementById('fMdp');
  fm.addEventListener('submit', (e) => {
    e.preventDefault();
    action(fm.querySelector('button'), async () => {
      await api('POST', 'mot-de-passe', lireFormulaire(fm));
      fm.reset();
      toast('Mot de passe changé.');
    }, document.getElementById('errMdp'));
  });
}

// ---------------------------------------------------------------- navigation
async function rendre() {
  if (!etat.jeton) return ecranConnexion();
  const [, page, id] = (location.hash || '#/accueil').split('/');
  try {
    if (page === 'restaurant' && id) await ecranRestaurant(decodeURIComponent(id));
    else if (page === 'restaurants' || page === 'tableau') await ecranRestaurants();
    else if (page === 'paiements') await ecranPaiements();
    else if (page === 'historique') await ecranHistorique();
    else if (page === 'reglages') await ecranReglages();
    else await ecranAccueil();
    window.scrollTo(0, 0);
  } catch (e) {
    toast(e.message, true);
  }
}
window.addEventListener('hashchange', rendre);
rendre();
