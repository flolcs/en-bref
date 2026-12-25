const $ = (s) => document.querySelector(s);
const el = (nom, attrs = {}, ...enfants) => {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attrs)) if (k === 'onclick') e.addEventListener('click', v); else e.setAttribute(k, v);
  e.append(...enfants.filter((x) => x != null));
  return e;
};

/* ---------- Préférences ---------- */

const lirePref = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
const ecrirePref = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ } };
const prefs = { pays: 'fr', region: '', dep: '', niveau: 'moyenne', format: 'normal', ...lirePref('prefs', {}) };

// Quantité d'information : nombre de sujets, nouveautés du jour, extraits par sujet.
const NIVEAUX = {
  minimale: { nom: 'Minimale', sujets: 5, jour: 3, extraits: 1 },
  moyenne: { nom: 'Moyenne', sujets: 10, jour: 6, extraits: 2 },
  maximale: { nom: 'Maximale', sujets: 20, jour: 15, extraits: 3 },
};
// Le point du matin : sujets par rubrique et extraits d'articles sous chaque synthèse.
const FORMATS = {
  court: { nom: 'Court', sujets: 4, extraits: 0 },
  normal: { nom: 'Normal', sujets: 8, extraits: 1 },
  complet: { nom: 'Complet', sujets: 24, extraits: 2 },
};
if (!NIVEAUX[prefs.niveau]) prefs.niveau = 'moyenne';
if (!FORMATS[prefs.format]) prefs.format = 'normal';
let catalogue = { pays: [], regions: [] };
const demande = new URLSearchParams(location.search).get('onglet');
// iOS n'accepte qu'une icône par application web, copiée à l'installation : l'adresse « ?icone=sombre »
// permet d'installer la version sombre.
if (new URLSearchParams(location.search).get('icone') === 'sombre') $('link[rel=apple-touch-icon]').href = 'icones/icone-sombre-180.png';
let onglet = ['monde', 'pays', 'local'].includes(demande) ? demande : lirePref('onglet', 'monde');

const zone = (o) => ({
  monde: 'monde',
  pays: `pays-${prefs.pays}`,
  local: prefs.dep ? `dep-${prefs.dep}` : prefs.region ? `reg-${prefs.region}` : null,
}[o]);
const zoneRegion = () => (prefs.dep && prefs.region && !prefs.region.startsWith('om') ? `reg-${prefs.region}` : null);

/* ---------- Données ---------- */

const donnees = new Map();
let horsLigne = false;

async function charger(cle) {
  if (!cle) return null;
  try {
    const r = await fetch(`donnees/${cle}.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    donnees.set(cle, await r.json());
    if (r.headers.get('x-copie')) horsLigne = true;
  } catch { horsLigne = true; }
  return donnees.get(cle);
}

const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
const memeJour = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const quand = (t) => (memeJour(t, Date.now()) ? `à ${heure(t)}` : `${new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${heure(t)}`);

/* ---------- Affichage ---------- */

// Espaces insécables : évite un guillemet ou un « ? » isolé en début de ligne.
const typo = (t) => t.replace(/([«‹]) /g, '$1\u00a0').replace(/ ([»›:;?!%€])/g, '\u00a0$1');

// Dans les onglets : des extraits de presse. Dans le point du matin : la synthèse de l'IA dans un encadré,
// puis les extraits à part. Un sujet important sans synthèse y garde un ou deux extraits.
function carte(s, nbExtraits, point = false) {
  const nb = point && !s.synthese ? (nbExtraits ? 2 : 1) : nbExtraits;
  const visibles = s.extraits.slice(0, nb);
  // Les autres extraits restent consultables avec les sources.
  const caches = point ? s.extraits.slice(nb) : [];
  const paragraphe = (e) => el('p', {}, `${typo(e.texte)} `, el('cite', {}, e.source));
  const liens = s.sources.filter((x) => /^https?:\/\//.test(x.url));
  return el('article', { class: 'sujet' },
    el('h3', {}, typo(s.titre)),
    point && s.synthese ? el('div', { class: 'synthese' }, el('span', { class: 'marque' }, 'Synthèse IA'), el('p', {}, typo(s.synthese))) : null,
    ...(point && visibles.length ? [el('div', { class: 'extraits' }, el('span', { class: 'marque' }, visibles.length > 1 ? "Extraits d'articles" : "Extrait d'article"), ...visibles.map(paragraphe))] : visibles.map(paragraphe)),
    el('details', {},
      el('summary', {}, `${s.nb > 1 ? `${s.nb} sources` : '1 source'}, ${quand(s.dernier)}`),
      ...caches.map(paragraphe),
      el('ul', {}, ...liens.map((x) => el('li', {}, el('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, el('b', {}, x.nom), typo(x.titre)))))));
}

const liste = (titre, sujets, nbExtraits) => (sujets.length ? el('div', { class: 'liste grille' }, el('h2', { class: 'rubrique' }, titre), ...sujets.map((s) => carte(s, nbExtraits))) : null);
const message = (texte, bouton, action) => el('div', { class: 'vide' }, el('p', {}, texte), bouton ? el('button', { class: 'plein', type: 'button', onclick: action }, bouton) : null);

// Sujets importants du moment, recalculés à chaque mise à jour.
const actu = (d) => d.actu || d.matin.sujets;
const memeUrl = (a, b) => a.sources.some((x) => b.sources.some((y) => x.url === y.url));
function complementRegion(d, voulu) {
  const r = donnees.get(zoneRegion());
  if (!r || !d || actu(d).length >= voulu) return [];
  const connus = [...actu(d), ...d.jour];
  return actu(r).filter((s) => !connus.some((c) => memeUrl(c, s))).slice(0, voulu - actu(d).length);
}

const nomPays = () => catalogue.pays.find((p) => p.id === prefs.pays)?.nom || 'National';
const region = () => catalogue.regions.find((r) => r.id === prefs.region);
const nomLocal = () => region()?.departements.find((d) => d.id === prefs.dep)?.nom || region()?.nom || 'Local';

function afficher() {
  $('#date').textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#nom-pays').textContent = nomPays();
  $('#nom-local').textContent = nomLocal();
  $('#titre').textContent = { monde: 'Monde', pays: nomPays(), local: nomLocal() }[onglet];
  for (const b of document.querySelectorAll('[data-onglet]')) {
    const actif = b.dataset.onglet === onglet;
    b.setAttribute('aria-selected', actif);
    b.tabIndex = actif ? 0 : -1;
  }
  const cle = zone(onglet);
  const d = donnees.get(cle);
  const blocs = [];
  if (horsLigne && d) blocs.push(message(`Pas de connexion. Dernières actualités reçues ${quand(d.maj)}.`));
  const p = composerPoint();
  if (p) {
    // Avant l'heure de parution, l'édition précédente reste lisible, avec son jour.
    const jour = memeJour(p.des, Date.now()) ? '' : `${new Date(p.des).toLocaleDateString('fr-FR', { weekday: 'long' })}, `;
    blocs.push(el('button', { class: 'matinale', type: 'button', onclick: ouvrirPoint }, el('strong', {}, 'Le point du matin'), el('span', {}, `${jour}${nbSujets(p.total)}`)));
  }
  if (!cle) blocs.push(message("Choisissez votre région ou votre département pour voir l'actualité près de chez vous.", 'Choisir', ouvrirReglages));
  else if (!d) blocs.push(horsLigne ? message('Les actualités ne sont pas accessibles pour le moment.', 'Réessayer', actualiser) : message('Chargement des actualités…'));
  else {
    const n = NIVEAUX[prefs.niveau];
    // Les plus importants d'abord pour la sélection, puis l'ordre d'arrivée pour l'affichage.
    const nouveaux = d.jour.filter((s) => s.fort || prefs.niveau === 'maximale').sort((a, b) => b.score - a.score).slice(0, n.jour).sort((a, b) => b.vu - a.vu);
    blocs.push(liste('Depuis ce matin', nouveaux, n.extraits));
    blocs.push(liste("L'essentiel", actu(d).filter((s) => !nouveaux.some((x) => memeUrl(x, s))).slice(0, n.sujets), n.extraits));
    if (onglet === 'local') blocs.push(liste(`Ailleurs en région ${region()?.nom || ''}`.trim(), complementRegion(d, n.sujets), n.extraits));
    if (!actu(d).length && !d.jour.length) blocs.push(message('Aucune actualité importante récente pour cette zone.'));
  }
  $('#contenu').replaceChildren(...blocs.filter(Boolean));
  if (d) $('#maj').textContent = `Actualisé ${quand(d.maj)}. Les textes sont des extraits des articles cités.`;
}

/* ---------- Le point du matin : court, normal ou complet ---------- */

const nbSujets = (n) => `${n} sujet${n > 1 ? 's' : ''}`;

function composerPoint() {
  const edition = (donnees.get('point')?.editions || []).filter((e) => e.des <= Date.now() && Object.values(e.zones).flat().length).at(-1);
  if (!edition) return null;
  const files = [
    ['Monde', edition.zones.monde || []],
    [nomPays(), edition.zones[zone('pays')] || []],
  ];
  const choisis = files.map(() => []);
  // À tour de rôle entre le monde et le pays, du plus important au moins important.
  for (let rang = 0; rang < 30; rang++) files.forEach(([, sujets], i) => {
    const s = sujets[rang];
    if (s && choisis[i].length < FORMATS[prefs.format].sujets && !choisis.some((c) => c.some((x) => memeUrl(x, s)))) choisis[i].push(s);
  });
  return { sections: files.map(([nom], i) => [nom, choisis[i]]), total: choisis.flat().length, des: edition.des };
}

// Même croix que dans les réglages.
function boutonFermer() {
  const b = $('[data-fermer]').cloneNode(true);
  b.removeAttribute('data-fermer');
  b.setAttribute('aria-label', 'Fermer le point du matin');
  b.addEventListener('click', () => $('#point').close());
  return b;
}

function remplirPoint() {
  const p = composerPoint();
  const date = new Date(p.des).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const feuille = el('div', { class: 'feuille' },
    el('div', { class: 'barre' }, el('h2', { id: 'point-titre', tabindex: '-1', autofocus: '' }, 'Le point du matin'), boutonFermer()),
    el('p', { class: 'date' }, `${date}, ${nbSujets(p.total)}`));
  feuille.append(choix('format-point', 'Format', Object.entries(FORMATS).map(([v, f]) => [v, f.nom]), prefs.format, (v) => { changer({ format: v }); remplirPoint(); $('#point input:checked').focus(); }));
  for (const [nom, sujets] of p.sections) if (sujets.length) feuille.append(el('h2', { class: 'rubrique' }, nom), ...sujets.map((s) => carte(s, FORMATS[prefs.format].extraits, true)));
  feuille.append(el('p', { class: 'note' }, 'Vous êtes à jour. Les synthèses IA sont écrites automatiquement à partir des articles cités et peuvent contenir des erreurs.'));
  $('#point').replaceChildren(feuille);
}

function ouvrirPoint() {
  remplirPoint();
  $('#point').showModal();
  $('meta[name=theme-color]').content = '#f8e3d5';
  $('#point').scrollTop = 0;
}

/* ---------- Réglages ---------- */

// Choix exclusif présenté en boutons côte à côte.
function choix(nom, legende, valeurs, actuelle, action) {
  const f = el('fieldset', { class: 'choix' }, el('legend', {}, legende), el('div', {}, ...valeurs.map(([v, texte]) => {
    const i = el('input', { type: 'radio', name: nom, value: v });
    i.checked = v === actuelle;
    return el('label', {}, i, el('span', {}, texte));
  })));
  f.addEventListener('change', (e) => action(e.target.value));
  return f;
}

const option = (valeur, nom) => el('option', { value: valeur }, nom);

function remplirReglages() {
  $('#choix-pays').replaceChildren(...catalogue.pays.map((p) => option(p.id, p.nom)));
  $('#choix-region').replaceChildren(option('', 'Choisir…'), ...catalogue.regions.map((r) => option(r.id, r.nom)));
  const r = region();
  $('#choix-dep').replaceChildren(option('', 'Toute la région'), ...(r?.departements || []).map((d) => option(d.id, `${d.nom} (${d.id})`)));
  $('#bloc-dep').hidden = !r || r.departements.length < 2;
  $('#choix-quantite').replaceChildren(
    choix('niveau', "Quantité d'information", Object.entries(NIVEAUX).map(([v, n]) => [v, n.nom]), prefs.niveau, (v) => { changer({ niveau: v }); $('#choix-quantite input[name=niveau]:checked').focus(); }),
    el('p', { class: 'aide' }, `Jusqu'à ${NIVEAUX[prefs.niveau].sujets} sujets par onglet, ${NIVEAUX[prefs.niveau].extraits > 1 ? `${NIVEAUX[prefs.niveau].extraits} extraits` : '1 extrait'} au plus par sujet.`),
    choix('format', 'Point du matin', Object.entries(FORMATS).map(([v, f]) => [v, f.nom]), prefs.format, (v) => { changer({ format: v }); $('#choix-quantite input[name=format]:checked').focus(); }));
  $('#choix-pays').value = prefs.pays;
  $('#choix-region').value = prefs.region;
  $('#choix-dep').value = prefs.dep;
  afficherAlertes();
}

function ouvrirReglages() { remplirReglages(); $('#reglages').showModal(); }

function changer(modif) {
  Object.assign(prefs, modif);
  ecrirePref('prefs', prefs);
  remplirReglages();
  // Seul un changement de lieu demande de nouvelles données.
  if ('pays' in modif || 'region' in modif || 'dep' in modif) actualiser(); else afficher();
}

/* ---------- Alertes ---------- */

const b64url = (octets) => btoa(String.fromCharCode(...new Uint8Array(octets))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const zonesSuivies = () => [zone('monde'), zone('pays'), zone('local')].filter(Boolean);
const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const possible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function afficherAlertes(erreur) {
  const a = lirePref('alertes', null);
  let texte;
  if (erreur) texte = erreur;
  else if (!possible()) texte = installee() ? 'Cet appareil ne reçoit pas les alertes. Il faut iOS 16.4 ou plus récent.' : "Ajoutez d'abord l'application à l'écran d'accueil : bouton Partager de Safari, puis « Sur l'écran d'accueil ». Ouvrez-la ensuite depuis son icône.";
  else if (!a) texte = 'Recevez le point du matin et les informations très importantes de la journée.';
  else if (a.zones.join() !== zonesSuivies().join()) texte = 'Vos zones ont changé. Copiez le nouveau code et remplacez celui enregistré dans GitHub.';
  else texte = 'Copiez ce code dans les secrets GitHub, comme indiqué dans le guide. Ne le partagez pas.';
  $('#etat-alertes').textContent = texte;
  $('#activer').hidden = !possible() || !!a;
  $('#bloc-code').hidden = !a;
  if (a) $('#code').value = btoa(JSON.stringify({ ...a, zones: zonesSuivies() }));
}

async function activerAlertes() {
  try {
    if (await Notification.requestPermission() !== 'granted') return afficherAlertes("Les notifications sont refusées. Autorisez-les dans les réglages de l'appareil, puis réessayez.");
    const sw = await navigator.serviceWorker.ready;
    // Chaque appareil crée sa propre paire de clés : aucune clé à fabriquer à la main.
    const paire = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const publique = b64url(await crypto.subtle.exportKey('raw', paire.publicKey));
    const { d: privee } = await crypto.subtle.exportKey('jwk', paire.privateKey);
    await (await sw.pushManager.getSubscription())?.unsubscribe();
    const abonnement = await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publique });
    ecrirePref('alertes', { abonnement: abonnement.toJSON(), publique, privee, zones: zonesSuivies() });
    afficherAlertes();
  } catch (e) { afficherAlertes(`L'activation a échoué (${e.name}). Vérifiez la connexion, puis réessayez.`); }
}

async function copierCode() {
  try { await navigator.clipboard.writeText($('#code').value); } catch { $('#code').select(); document.execCommand('copy'); }
  const a = lirePref('alertes', null);
  if (a) ecrirePref('alertes', { ...a, zones: zonesSuivies() });
  $('#copier').textContent = 'Code copié';
  setTimeout(() => { $('#copier').textContent = 'Copier le code'; }, 2000);
}

/* ---------- Démarrage ---------- */

let dernierChargement = 0;
async function actualiser() {
  dernierChargement = Date.now();
  horsLigne = false;
  afficher();
  await Promise.all(['point', zone('monde'), zone('pays'), zone('local'), zoneRegion()].map(charger));
  afficher();
}

function choisirOnglet(o, focus) {
  onglet = o;
  ecrirePref('onglet', o);
  afficher();
  scrollTo(0, 0);
  if (focus) $(`[data-onglet="${o}"]`).focus();
}

const boutons = [...document.querySelectorAll('[data-onglet]')];
boutons.forEach((b, i) => {
  b.addEventListener('click', () => choisirOnglet(b.dataset.onglet));
  b.addEventListener('keydown', (e) => {
    const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (pas) choisirOnglet(boutons[(i + pas + 3) % 3].dataset.onglet, true);
  });
});
$('#ouvrir-reglages').addEventListener('click', ouvrirReglages);
$('[data-fermer]').addEventListener('click', () => $('#reglages').close());
$('#point').addEventListener('close', () => { $('meta[name=theme-color]').content = '#fbf5ed'; });
$('#choix-pays').addEventListener('change', (e) => changer({ pays: e.target.value }));
$('#choix-region').addEventListener('change', (e) => {
  const r = catalogue.regions.find((x) => x.id === e.target.value);
  changer({ region: e.target.value, dep: r?.departements.length === 1 ? r.departements[0].id : '' });
});
$('#choix-dep').addEventListener('change', (e) => changer({ dep: e.target.value }));
$('#activer').addEventListener('click', activerAlertes);
$('#copier').addEventListener('click', copierCode);
// Au retour dans l'application, recharger si les données ont plus de dix minutes.
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - dernierChargement > 6e5) actualiser(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
fetch('donnees/catalogue.json').then((r) => r.json()).then((c) => { catalogue = c; if ($('#reglages').open) remplirReglages(); afficher(); }).catch(() => {});
actualiser();
