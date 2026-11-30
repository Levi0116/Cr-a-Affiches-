/* Console de la plateforme MonRestoDjaz — restaurants, abonnements, paiements.
 * Page autonome (aucune bibliothèque externe), servie par le serveur Node.js. */
'use strict';

const API = new URL('../api/plateforme/', location.href).toString();
const app = document.getElementById('app');
const etat = { jeton: sessionStorage.getItem('plateforme-jeton'), nom: sessionStorage.getItem('plateforme-nom') || '' };

// ---------------------------------------------------------------- utilitaires
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const franc = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/ /g, ' ')} F`;
const date = (d) => (d ? new Date(d.length === 10 ? `${d}T12:00:00Z` : d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const dateHeure = (d) => (d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const LIB_ETAT = { actif: 'À jour', illimite: 'Illimité', grace: 'En retard', bloque: 'Coupé', suspendu: 'Suspendu' };
const badge = (e) => `<span class="badge b-${esc(e)}">${esc(LIB_ETAT[e] || e)}</span>`;
const initiales = (nom) => esc(String(nom || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]).join('').toUpperCase());

function toast(msg, erreur = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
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

/** Lit les champs d'un formulaire (les cases vides sont ignorées si `sansVides`). */
function lireFormulaire(form, sansVides = false) {
  const d = {};
  for (const el of form.elements) {
    if (!el.name) continue;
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

function dialogue(html, { surOuverture } = {}) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="contenu">${html}</div>`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.querySelectorAll('[data-fermer]').forEach((b) => b.addEventListener('click', () => d.close()));
  d.showModal();
  surOuverture?.(d);
  return d;
}

/** Bouton occupé pendant une action ; affiche l'erreur éventuelle. */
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

// ---------------------------------------------------------------- connexion
function ecranConnexion() {
  app.innerHTML = `
    <div class="connexion">
      <form id="f">
        <div class="logo"><span class="embleme">🛎</span>MonResto<em>Djaz</em></div>
        <div><h1 style="font-size:22px">Console de la plateforme</h1><p class="sous">Réservée au propriétaire de l’application.</p></div>
        <label>Identifiant<input name="identifiant" autocomplete="username" required></label>
        <label>Mot de passe<input name="motDePasse" type="password" autocomplete="current-password" required></label>
        <div class="erreur" id="err"></div>
        <button class="btn principal" style="justify-content:center">Se connecter</button>
      </form>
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
      location.hash = '#/tableau';
      rendre();
    }, document.getElementById('err'));
  });
}

function coquille(page, contenu) {
  const lien = (h, t, i) => `<a href="#/${h}" class="${page === h ? 'actif' : ''}">${i} ${t}</a>`;
  app.innerHTML = `
    <div class="coquille">
      <nav class="cote">
        <div class="logo"><span class="embleme">🛎</span>MonResto<em>Djaz</em></div>
        ${lien('tableau', 'Restaurants', '🏪')}
        ${lien('historique', 'Historique', '🕘')}
        ${lien('reglages', 'Hébergement & réglages', '⚙️')}
        <a href="#" id="deco">↩ Se déconnecter</a>
        <div class="bas">Connecté : ${esc(etat.nom)}</div>
      </nav>
      <main id="page">${contenu}</main>
    </div>`;
  document.getElementById('deco').addEventListener('click', (e) => {
    e.preventDefault();
    deconnecter();
  });
  return document.getElementById('page');
}

// ---------------------------------------------------------------- tableau
async function ecranTableau() {
  const page = coquille('tableau', '<p class="vide">Chargement…</p>');
  const d = await api('GET', 'tableau');
  const c = d.chiffres;
  const h = d.hebergement;
  const alerteHeb = h.niveau === 'expire' || h.niveau === 'urgent';
  page.innerHTML = `
    <div class="entete">
      <div><h1>Restaurants</h1><p class="sous">${c.restaurants} restaurant(s) · revenu mensuel prévu ${franc(c.revenuMensuelPrevu)}</p></div>
      <button class="btn principal" id="nouveau">＋ Nouveau restaurant</button>
    </div>
    ${h.niveau === 'inconnu' ? '<div class="bandeau ambre">⚠️ Renseignez la date de fin de votre hébergement dans « Hébergement & réglages » pour être alerté à temps.</div>' : ''}
    ${alerteHeb ? `<div class="bandeau rouge">⚠️ Hébergement : ${h.joursRestants <= 0 ? 'expiré' : `expire dans ${h.joursRestants} jour(s)`} (${date(h.fin)}). Renouvelez-le pour éviter une coupure de tous les restaurants.</div>` : ''}
    <div class="grille kpis">
      <div class="carte kpi"><div class="lib">À jour</div><div class="val" style="color:var(--vert)">${c.actifs}</div></div>
      <div class="carte kpi ${c.grace ? 'attention' : ''}"><div class="lib">En retard (délai de grâce)</div><div class="val" style="color:var(--ambre)">${c.grace}</div></div>
      <div class="carte kpi ${c.bloques ? 'alerte' : ''}"><div class="lib">Coupés / suspendus</div><div class="val" style="color:var(--rouge)">${c.bloques}</div></div>
      <div class="carte kpi"><div class="lib">Encaissé ce mois</div><div class="val">${franc(c.encaisseMois)}</div><div class="aide">${c.paiementsMois} paiement(s) · total ${franc(c.encaisseTotal)}</div></div>
      <div class="carte kpi ${alerteHeb ? 'alerte' : h.niveau === 'bientot' ? 'attention' : ''}"><div class="lib">Hébergement</div><div class="val">${h.joursRestants === null ? '—' : `${Math.max(0, h.joursRestants)} j`}</div><div class="aide">${h.fin ? `jusqu’au ${date(h.fin)}` : 'date non renseignée'} · base ${(c.espaceOctets / 1048576).toFixed(1)} Mo</div></div>
    </div>
    <div class="carte table-defile">
      ${d.restaurants.length ? `
      <table>
        <thead><tr><th>Restaurant</th><th>État</th><th>Fin d’abonnement</th><th>Tarif</th><th>Appareils</th><th>Dernière activité</th><th></th></tr></thead>
        <tbody>
          ${d.restaurants.map((r) => `
            <tr class="lien" data-id="${esc(r.id)}">
              <td><span class="pastille" style="background:${esc(r.couleur || '#13234A')}">${initiales(r.nom)}</span><strong>${esc(r.nom)}</strong><div class="aide" style="margin-left:44px">${esc([r.ville, r.contact].filter(Boolean).join(' · '))}</div></td>
              <td>${badge(r.abonnement.etat)}</td>
              <td>${r.abonnement.fin ? `${date(r.abonnement.fin)}<div class="aide">${texteJours(r.abonnement)}</div>` : '<span class="aide">sans échéance</span>'}</td>
              <td>${r.tarif ? `${franc(r.tarif)}/mois` : '—'}</td>
              <td>${r.appareils}</td>
              <td>${r.vuLe ? dateHeure(r.vuLe) : '<span class="aide">jamais</span>'}</td>
              <td><button class="btn vert petit" data-payer="${esc(r.id)}">Encaisser</button></td>
            </tr>`).join('')}
        </tbody>
      </table>` : '<div class="vide">Aucun restaurant pour l’instant.<br>Créez le premier avec « Nouveau restaurant ».</div>'}
    </div>`;
  document.getElementById('nouveau').addEventListener('click', () => dialogueNouveau(d.reglages));
  page.querySelectorAll('tr.lien').forEach((tr) => tr.addEventListener('click', (e) => {
    if (e.target.closest('[data-payer]')) return;
    location.hash = `#/restaurant/${tr.dataset.id}`;
  }));
  page.querySelectorAll('[data-payer]').forEach((b) => b.addEventListener('click', () => {
    const r = d.restaurants.find((x) => x.id === b.dataset.payer);
    dialoguePaiement(r.id, r.nom, r.tarif, r.abonnement, () => ecranTableau());
  }));
}

function texteJours(a) {
  if (a.etat === 'actif') return `${a.joursRestants} jour(s) restant(s)`;
  if (a.etat === 'grace') return `coupure dans ${a.joursRestants} jour(s)`;
  if (a.etat === 'bloque') return `coupé depuis le ${date(a.finGrace)}`;
  return '';
}

// -------------------------------------------------------- nouveau restaurant
function dialogueNouveau(reglages) {
  const d = dialogue(`
    <h2>Nouveau restaurant</h2>
    <form class="form" id="f">
      <div class="deux">
        <label>Nom du restaurant<input name="nom" required maxlength="120" placeholder="Le Grill du Plateau"></label>
        <label>Identifiant <span class="aide">(adresse interne, minuscules)</span><input name="id" pattern="[a-z0-9-]{3,40}" placeholder="le-grill-du-plateau"></label>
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
        <label>Contact (gérant)<input name="contactNom" maxlength="80"></label>
        <label>Téléphone<input name="telephone" maxlength="40" placeholder="+225 …"></label>
        <label>Ville<input name="ville" maxlength="80" placeholder="Abidjan"></label>
      </div>
      <h2 style="margin:8px 0 0">Compte administrateur du restaurant</h2>
      <div class="deux">
        <label>Nom<input name="admin" value="Gérant" maxlength="60"></label>
        <label>Code PIN <span class="aide">(6 à 10 chiffres, à transmettre au gérant)</span><input name="pin" inputmode="numeric" pattern="[0-9]{6,10}" required></label>
      </div>
      <h2 style="margin:8px 0 0">Abonnement</h2>
      <div class="trois">
        <label>Tarif mensuel (F)<input name="tarifMensuel" type="number" min="0" step="500" value="${esc(reglages.tarifDefaut)}"></label>
        <label>Début<input name="debut" type="date" value="${aujourdhui()}"></label>
        <label>Délai de grâce (jours)<input name="delaiGrace" type="number" min="0" max="60" value="${esc(reglages.graceDefaut)}"></label>
      </div>
      <div class="trois">
        <label>Mois payés d’avance<input name="moisPayes" type="number" min="0" max="36" value="1"></label>
        <label>Montant encaissé (F)<input name="montantPaye" type="number" min="0" step="500"></label>
        <label>Ou jours d’essai gratuit<input name="joursEssai" type="number" min="0" max="60" value="0"><span class="aide">si aucun mois payé</span></label>
      </div>
      <div class="deux">
        <label>Moyen de paiement<select name="moyen"><option>Wave</option><option>Orange Money</option><option>MTN MoMo</option><option>Moov Money</option><option>Espèces</option><option>Virement</option></select></label>
        <label>Référence<input name="reference" maxlength="80" placeholder="N° de transaction"></label>
      </div>
      <label>Notes internes<textarea name="notes" rows="2" maxlength="2000"></textarea></label>
      <div class="erreur" id="err"></div>
      <div class="actions"><button type="button" class="btn clair" data-fermer>Annuler</button><button class="btn principal">Créer le restaurant</button></div>
    </form>`);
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
      delete v.fichierLogo;
      if (v.moisPayes > 0 && v.montantPaye === undefined) v.montantPaye = Number(montant.placeholder);
      const r = await api('POST', 'restaurants', v);
      d.close();
      afficherCode(`Restaurant « ${v.nom} » créé`, r.code, `Première connexion réservée au patron. Sur son téléphone : « Je suis le patron », identifiant <strong>${esc(r.id)}</strong> et son code PIN — ou ce code de liaison. Il ajoute ensuite lui-même ses appareils et son personnel.`);
      ecranTableau();
    }, d.querySelector('#err'));
  });
}

function afficherCode(titre, code, texte) {
  dialogue(`
    <h2>${esc(titre)}</h2>
    <p>Code de liaison du premier appareil, valable 15 minutes :</p>
    <div class="code-liaison">${esc(code.code)}</div>
    <p class="aide">${texte}</p>
    <div class="actions"><button class="btn principal" data-fermer>Terminé</button></div>`);
}

// ---------------------------------------------------------------- paiement
function dialoguePaiement(id, nom, tarif, abonnement, apres) {
  const d = dialogue(`
    <h2>Encaisser — ${esc(nom)}</h2>
    <p class="sous">${abonnement.fin ? `Abonnement actuel jusqu’au ${date(abonnement.fin)} (${esc(LIB_ETAT[abonnement.etat] || abonnement.etat)}).` : 'Aucune échéance pour l’instant.'}
      ${abonnement.etat === 'actif' || abonnement.etat === 'grace' ? 'La nouvelle période s’ajoute à la suite.' : 'La nouvelle période démarre aujourd’hui.'}</p>
    <form class="form" id="f">
      <div class="deux">
        <label>Nombre de mois<input name="mois" type="number" min="1" max="36" value="1" required></label>
        <label>Montant (F)<input name="montant" type="number" min="0" step="500" value="${tarif || ''}" required></label>
      </div>
      <div class="deux">
        <label>Moyen<select name="moyen"><option>Wave</option><option>Orange Money</option><option>MTN MoMo</option><option>Moov Money</option><option>Espèces</option><option>Virement</option></select></label>
        <label>Référence<input name="reference" maxlength="80" placeholder="N° de transaction"></label>
      </div>
      <label>Note<input name="note" maxlength="255"></label>
      <div class="erreur" id="err"></div>
      <div class="actions"><button type="button" class="btn clair" data-fermer>Annuler</button><button class="btn vert">Enregistrer le paiement</button></div>
    </form>`);
  const f = d.querySelector('#f');
  f.elements.mois.addEventListener('input', () => (f.elements.montant.value = (tarif || 0) * (Number(f.elements.mois.value) || 0)));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    action(f.querySelector('.btn.vert'), async () => {
      const r = await api('POST', `restaurants/${encodeURIComponent(id)}/paiements`, lireFormulaire(f, true));
      d.close();
      toast(`Paiement enregistré : accès jusqu’au ${date(r.fin)}.`);
      apres();
    }, d.querySelector('#err'));
  });
}

// ---------------------------------------------------------------- fiche restaurant
async function ecranRestaurant(id, onglet = 'abonnement') {
  const page = coquille('tableau', '<p class="vide">Chargement…</p>');
  const d = await api('GET', `restaurants/${encodeURIComponent(id)}`);
  const r = d.restaurant;
  const a = d.abonnement;
  const bandeau = {
    grace: `<div class="bandeau ambre">⏳ Abonnement expiré le ${date(a.fin)} : l’accès sera coupé automatiquement dans ${a.joursRestants} jour(s) sans paiement.</div>`,
    bloque: `<div class="bandeau rouge">⛔ Accès coupé depuis le ${date(a.finGrace)} (impayé). Le restaurant et son personnel ne peuvent plus utiliser l’application. Les données sont conservées.</div>`,
    suspendu: `<div class="bandeau rouge">⛔ Restaurant suspendu${r.motifSuspension ? ` : ${esc(r.motifSuspension)}` : ''}.</div>`,
    actif: `<div class="bandeau vert">✅ À jour jusqu’au ${date(a.fin)} (${a.joursRestants} jour(s)).</div>`,
    illimite: '<div class="bandeau vert">♾️ Accès sans échéance (aucun abonnement défini).</div>',
  }[a.etat];
  page.innerHTML = `
    <div class="entete">
      <div><a href="#/tableau" class="aide">← Restaurants</a><h1><span class="pastille" style="background-color:${esc(r.couleurPrincipale || '#13234A')}${r.logo ? `;background-image:url('${esc(r.logo)}');background-size:contain;background-repeat:no-repeat;background-color:#fff` : ''}">${r.logo ? '' : initiales(r.nom)}</span>${esc(r.nom)}</h1>
        <p class="sous">${esc(r.id)} · créé le ${date(r.creeLe)}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn vert" id="payer">Encaisser un paiement</button>
        <button class="btn clair" id="code">Lier l’appareil du patron</button>
        ${r.suspendu ? '<button class="btn" id="reactiver">Réactiver</button>' : '<button class="btn rouge" id="suspendre">Suspendre</button>'}
      </div>
    </div>
    ${bandeau}
    <div class="onglets">
      ${[['abonnement', 'Abonnement & paiements'], ['identite', 'Identité'], ['infos', 'Informations'], ['appareils', `Appareils (${d.appareils.filter((x) => !x.revoque).length})`], ['historique', 'Historique']]
        .map(([k, t]) => `<button data-onglet="${k}" class="${k === onglet ? 'actif' : ''}">${t}</button>`).join('')}
    </div>
    <div id="corps"></div>`;
  page.querySelectorAll('[data-onglet]').forEach((b) => b.addEventListener('click', () => ecranRestaurant(id, b.dataset.onglet)));
  const recharger = () => ecranRestaurant(id, onglet);
  document.getElementById('payer').addEventListener('click', () => dialoguePaiement(r.id, r.nom, r.tarifMensuel, a, recharger));
  document.getElementById('code').addEventListener('click', () => dialogueCode(r, recharger));
  document.getElementById('suspendre')?.addEventListener('click', () => {
    const motif = prompt(`Suspendre « ${r.nom} » ? Tout le personnel perd l’accès immédiatement.\n\nMotif (facultatif) :`, '');
    if (motif === null) return;
    action(null, async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(id)}`, { suspendu: true, motif });
      toast('Restaurant suspendu.');
      recharger();
    });
  });
  document.getElementById('reactiver')?.addEventListener('click', () => action(null, async () => {
    await api('PATCH', `restaurants/${encodeURIComponent(id)}`, { suspendu: false });
    toast('Restaurant réactivé.');
    recharger();
  }));
  const corps = document.getElementById('corps');
  ({ abonnement: ongletAbonnement, identite: ongletIdentite, infos: ongletInfos, appareils: ongletAppareils, historique: ongletHistorique })[onglet](corps, d, recharger);
}

function ongletAbonnement(corps, d, recharger) {
  const r = d.restaurant;
  corps.innerHTML = `
    <div class="grille" style="grid-template-columns:minmax(280px,1fr) 2fr">
      <form class="carte form" id="f">
        <h2>Réglages de l’abonnement</h2>
        <label>Tarif mensuel (F)<input name="tarifMensuel" type="number" min="0" step="500" value="${r.tarifMensuel}"></label>
        <label>Délai de grâce (jours)<input name="delaiGrace" type="number" min="0" max="60" value="${r.delaiGrace}"><span class="aide">Après la date de fin, l’accès reste ouvert ce nombre de jours, puis il est coupé automatiquement.</span></label>
        <label>Fin d’abonnement<input name="abonnementFin" type="date" value="${esc(r.abonnementFin || '')}"><span class="aide">Normalement fixée par les paiements. Vide = sans échéance.</span></label>
        <div class="erreur" id="err"></div>
        <button class="btn principal">Enregistrer</button>
      </form>
      <div class="carte table-defile">
        <h2>Paiements</h2>
        ${d.paiements.length ? `<table><thead><tr><th>Date</th><th>Montant</th><th>Période</th><th>Moyen</th><th></th></tr></thead><tbody>
          ${d.paiements.map((p) => `<tr><td>${dateHeure(p.cree_le)}</td><td><strong>${franc(p.montant)}</strong><div class="aide">${p.mois} mois</div></td>
            <td>${date(p.periode_debut)} → ${date(p.periode_fin)}</td><td>${esc(p.moyen)}<div class="aide">${esc(p.reference)}</div></td>
            <td><button class="btn clair petit" data-annuler="${esc(p.id)}" title="Annuler ce paiement">Annuler</button></td></tr>`).join('')}
          </tbody></table>
          <p class="aide">Total encaissé : ${franc(d.paiements.reduce((s, p) => s + p.montant, 0))}</p>` : '<div class="vide">Aucun paiement enregistré.</div>'}
      </div>
    </div>`;
  const f = corps.querySelector('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = lireFormulaire(f);
    v.abonnementFin = v.abonnementFin || null;
    action(f.querySelector('button'), async () => {
      await api('PATCH', `restaurants/${encodeURIComponent(r.id)}`, v);
      toast('Abonnement mis à jour.');
      recharger();
    }, corps.querySelector('#err'));
  });
  corps.querySelectorAll('[data-annuler]').forEach((b) => b.addEventListener('click', () => {
    if (!confirm('Annuler ce paiement ? La date de fin d’abonnement reviendra au paiement précédent.')) return;
    action(b, async () => {
      await api('DELETE', `paiements/${encodeURIComponent(b.dataset.annuler)}`);
      toast('Paiement annulé.');
      recharger();
    });
  }));
}

function ongletIdentite(corps, d, recharger) {
  const r = d.restaurant;
  let logo = r.logo || '';
  corps.innerHTML = `
    <div class="grille" style="grid-template-columns:1fr 1fr">
      <form class="carte form" id="f">
        <h2>Identité visuelle</h2>
        <label>Nom affiché<input name="nom" value="${esc(r.nom)}" maxlength="120" required></label>
        <label>Slogan<input name="slogan" value="${esc(r.slogan)}" maxlength="160"></label>
        <label>Prestations<input name="prestations" value="${esc(r.prestations)}" maxlength="160"></label>
        <div class="deux">
          <label>Couleur principale<input name="couleurPrincipale" type="color" value="${esc(r.couleurPrincipale || '#FF7A1A')}"></label>
          <label>Couleur secondaire<input name="couleurSecondaire" type="color" value="${esc(r.couleurSecondaire || '#13234A')}"></label>
        </div>
        <label>Logo<input name="fichierLogo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label>
        <button type="button" class="btn clair petit" id="sansLogo" style="justify-self:start">Retirer le logo</button>
        <p class="aide">Les appareils du restaurant appliquent la nouvelle identité au prochain démarrage de l’application.</p>
        <div class="erreur" id="err"></div>
        <button class="btn principal">Enregistrer l’identité</button>
      </form>
      <div class="carte"><h2>Aperçu</h2><div id="apercu"></div></div>
    </div>`;
  const f = corps.querySelector('#f');
  const apercu = () => {
    const v = lireFormulaire(f);
    corps.querySelector('#apercu').innerHTML = `
      <div class="apercu" style="background:linear-gradient(135deg, ${esc(v.couleurSecondaire)}, #050a14)">
        <div class="logo-img" style="${logo ? `background-image:url('${esc(logo)}')` : `background-color:${esc(v.couleurPrincipale)}`}">${logo ? '' : initiales(v.nom)}</div>
        <div><div class="nom">${esc(v.nom)}</div><div class="slogan">${esc(v.slogan)}</div><div class="aide" style="color:#cfd5e3">${esc(v.prestations)}</div>
        <span class="bouton" style="background:${esc(v.couleurPrincipale)}">Valider la commande</span></div>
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
    delete v.fichierLogo;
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
    <div class="grille" style="grid-template-columns:2fr 1fr">
      <form class="carte form" id="f">
        <h2>Informations</h2>
        <div class="deux">
          <label>Contact (gérant)<input name="contactNom" value="${esc(r.contactNom)}" maxlength="80"></label>
          <label>Téléphone<input name="telephone" value="${esc(r.telephone)}" maxlength="40"></label>
        </div>
        <div class="deux">
          <label>Ville<input name="ville" value="${esc(r.ville)}" maxlength="80"></label>
          <label>Domaine<input name="domaine" value="${esc(r.domaine)}" maxlength="120" placeholder="grill-plateau.monrestodjaz.com"></label>
        </div>
        <label>Notes internes<textarea name="notes" rows="5" maxlength="2000">${esc(r.notes)}</textarea></label>
        <div class="erreur" id="err"></div>
        <button class="btn principal">Enregistrer</button>
      </form>
      <div class="carte">
        <h2>Activité</h2>
        <p><strong>${d.activite.factures30j}</strong> facture(s) sur 30 jours</p>
        <p><strong>${d.activite.documents}</strong> enregistrements · ${(d.activite.octets / 1048576).toFixed(2)} Mo</p>
      </div>
    </div>`;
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
    <div class="carte table-defile">
      ${d.appareils.length ? `<table><thead><tr><th>Appareil</th><th>Type</th><th>Poste</th><th>Lié le</th><th>Dernière activité</th><th></th></tr></thead><tbody>
        ${d.appareils.map((x) => `<tr style="${x.revoque ? 'opacity:.45' : ''}"><td><strong>${esc(x.nom)}</strong>${x.admin ? ' <span class="badge b-illimite">gérant</span>' : ''}</td>
          <td>${esc(TYPE[x.type] || x.type)}</td><td>${esc(x.roles || 'tous')}</td><td>${dateHeure(x.cree_le)}</td><td>${x.vu_le ? dateHeure(x.vu_le) : '—'}</td>
          <td>${x.revoque ? '<span class="aide">retiré</span>' : `<button class="btn clair petit" data-retirer="${esc(x.id)}">Retirer</button>`}</td></tr>`).join('')}
        </tbody></table>` : '<div class="vide">Aucun appareil lié. Créez un code de liaison pour le téléphone du gérant.</div>'}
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

function listeJournal(lignes, avecResto = false) {
  if (!lignes.length) return '<div class="vide">Aucun événement.</div>';
  const icone = (t) => (t.startsWith('paiement') ? '💰' : t.startsWith('etat_bloque') || t === 'suspension' ? '⛔' : t.startsWith('etat_grace') ? '⏳' : t === 'creation' ? '🆕' : t.startsWith('etat_') || t === 'reactivation' ? '✅' : t === 'connexion' ? '🔑' : '📝');
  return `<ul class="journal">${lignes.map((j) => `<li><time>${dateHeure(j.cree_le)}</time><div>${icone(j.type)} ${esc(j.message)}
    <div class="auteur">${avecResto && j.restaurant ? `${esc(j.restaurant)} · ` : ''}${esc(j.auteur)}</div></div></li>`).join('')}</ul>`;
}

function dialogueCode(r, apres) {
  const d = dialogue(`
    <h2>Lier l’appareil du patron — ${esc(r.nom)}</h2>
    <p class="aide">Seul le patron fait la première connexion. Il peut aussi, sans code, choisir « Je suis le patron » dans l’application et saisir l’identifiant <strong>${esc(r.id)}</strong> avec son code PIN. Il lie ensuite lui-même les appareils de son personnel.</p>
    <form class="form" id="f">
      <label>Nom de l’appareil<input name="nom" value="Téléphone du patron" maxlength="60"></label>
      <div class="erreur" id="err"></div>
      <div class="actions"><button type="button" class="btn clair" data-fermer>Annuler</button><button class="btn principal">Créer le code</button></div>
    </form>`);
  const f = d.querySelector('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    action(f.querySelector('.principal'), async () => {
      const code = await api('POST', `restaurants/${encodeURIComponent(r.id)}/code-liaison`, lireFormulaire(f));
      d.close();
      afficherCode('Code de liaison du patron', code, 'À saisir dans l’application, sur l’appareil du patron.');
      apres();
    }, d.querySelector('#err'));
  });
}

// ---------------------------------------------------------------- historique global
async function ecranHistorique() {
  const page = coquille('historique', '<p class="vide">Chargement…</p>');
  const d = await api('GET', 'journal?limite=500');
  page.innerHTML = `<div class="entete"><div><h1>Historique</h1><p class="sous">Créations, paiements, retards, coupures automatiques, modifications.</p></div></div>
    <div class="carte">${listeJournal(d.journal, true)}</div>`;
}

// ---------------------------------------------------------------- réglages
async function ecranReglages() {
  const page = coquille('reglages', '<p class="vide">Chargement…</p>');
  const t = await api('GET', 'tableau');
  const g = t.reglages;
  page.innerHTML = `
    <div class="entete"><div><h1>Hébergement & réglages</h1><p class="sous">Échéances de la plateforme et informations affichées aux restaurants bloqués.</p></div></div>
    <div class="grille" style="grid-template-columns:1fr 1fr">
      <form class="carte form" id="fHeb">
        <h2>Hébergement</h2>
        <label>Offre<input name="hebergementOffre" value="${esc(g.hebergementOffre)}" placeholder="Hébergement Node.js 24 mois — 155 $"></label>
        <div class="deux">
          <label>Fin de l’hébergement<input name="hebergementFin" type="date" value="${esc(g.hebergementFin)}"></label>
          <label>Fin du nom de domaine<input name="domaineFin" type="date" value="${esc(g.domaineFin)}"></label>
        </div>
        <p class="aide">Une alerte s’affiche sur le tableau de bord 60 jours avant l’échéance, en rouge à 30 jours.</p>
        <p class="aide">Base de données : ${(t.chiffres.espaceOctets / 1048576).toFixed(1)} Mo utilisés.</p>
        <button class="btn principal">Enregistrer</button>
      </form>
      <form class="carte form" id="fContact">
        <h2>Contact affiché aux clients</h2>
        <p class="aide">Visible sur l’écran de blocage et le bandeau de retard des restaurants.</p>
        <label>Nom de la plateforme<input name="nomPlateforme" value="${esc(g.nomPlateforme)}"></label>
        <label>Téléphone / WhatsApp<input name="contactTelephone" value="${esc(g.contactTelephone)}" placeholder="+225 01 40 68 49 67"></label>
        <label>E-mail<input name="contactEmail" type="email" value="${esc(g.contactEmail)}"></label>
        <h2 style="margin-top:8px">Valeurs par défaut</h2>
        <div class="deux">
          <label>Tarif mensuel (F)<input name="tarifDefaut" type="number" min="0" step="500" value="${esc(g.tarifDefaut)}"></label>
          <label>Délai de grâce (jours)<input name="graceDefaut" type="number" min="0" max="60" value="${esc(g.graceDefaut)}"></label>
        </div>
        <button class="btn principal">Enregistrer</button>
      </form>
      <form class="carte form" id="fMdp">
        <h2>Mot de passe de la console</h2>
        <label>Mot de passe actuel<input name="ancien" type="password" autocomplete="current-password" required></label>
        <label>Nouveau mot de passe <span class="aide">(10 caractères au moins)</span><input name="nouveau" type="password" minlength="10" autocomplete="new-password" required></label>
        <div class="erreur" id="errMdp"></div>
        <button class="btn">Changer le mot de passe</button>
      </form>
    </div>`;
  for (const id of ['fHeb', 'fContact']) {
    const f = document.getElementById(id);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      action(f.querySelector('button'), async () => {
        await api('PATCH', 'reglages', lireFormulaire(f));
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
  const [, page, id] = (location.hash || '#/tableau').split('/');
  try {
    if (page === 'restaurant' && id) await ecranRestaurant(decodeURIComponent(id));
    else if (page === 'historique') await ecranHistorique();
    else if (page === 'reglages') await ecranReglages();
    else await ecranTableau();
  } catch (e) {
    toast(e.message, true);
  }
}
window.addEventListener('hashchange', rendre);
rendre();
