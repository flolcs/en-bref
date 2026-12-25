// Cœur de l'application : lecture des flux, recoupement, classement, éditions.
// Aucun accès disque ni réseau ici : tout passe par les paramètres, ce qui
// permet d'exécuter ce fichier aussi bien dans Node que dans un navigateur.

import { MONDE, PAYS, REGIONS, DEPARTEMENTS } from './zones.mjs';

const H = 3600e3;

/* ---------- Texte ---------- */

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', euml: 'ë', iuml: 'ï', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', euro: '€', oelig: 'œ', Eacute: 'É', Agrave: 'À', deg: '°' };
const decoder = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return ENTITES[e] ?? m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});

export function texteBrut(s = '') {
  const cdata = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // Certains flux échappent deux fois leur HTML : décoder, retirer les balises, recommencer.
  let t = cdata;
  for (let i = 0; i < 2; i++) t = decoder(t.replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, ' ').replace(/<[a-z!/][^>]*>/gi, ''));
  return t.replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').replace(/\s+/g, ' ').trim();
}

export const normaliser = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[’‘`]/g, "'");

const VIDES = new Set(`a ai ainsi alors apres au aucun aussi autre autres aux avait avant avec avoir ce cela celle celui ces cet cette ceux chez comme comment contre dans de depuis des deux deja dit dont du elle elles en encore entre est et etait ete etre eu fait faire faut fois font hors ici il ils je jour jours jusqu l la le les leur leurs lors lui ma mais mardi mercredi jeudi vendredi samedi dimanche lundi matin meme mes moins mois ne ni non nos notre nous nouveau nouvelle nouveaux on ont ou par pas pendant peu peut plus plusieurs pour pourquoi pourrait pres qu quand que quel quelle quelles quels qui quoi sa sans se selon sera ses si soir son sont sous sur ta tout tous toute toutes tres trois trop un une va vers veut voici voila vos votre vous y an ans annee annees apres-midi janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre premier premiere direct info infos video photo photos france francais francaise ville personne personnes homme femme selon apprend sait annonce affirme explique decouvrez direct`.split(/\s+/));

function mots(s) {
  return normaliser(s).split(/[^a-z0-9]+/).filter((m) => m.length > 2 && !VIDES.has(m) && !/^(19|20)\d\d$/.test(m))
    .map((m) => m.replace(/(aux|eaux)$/, 'al').replace(/(es|s|x|e)$/, '').slice(0, 8));
}

/* ---------- Lecture d'un flux RSS ou Atom ---------- */

const balise = (bloc, nom) => (bloc.match(new RegExp(`<${nom}(?:\\s[^>]*)?>([\\s\\S]*?)</${nom}>`, 'i')) || [])[1];

function dateDe(bloc, lien) {
  const brut = balise(bloc, 'pubDate') || balise(bloc, 'published') || balise(bloc, 'updated') || balise(bloc, 'dc:date');
  if (brut) {
    const t = Date.parse(texteBrut(brut).replace(/ (\d\d) (\d\d:\d\d)/, ' 20$1 $2'));
    if (!Number.isNaN(t)) return t;
  }
  // Le Parisien : la date ne figure que dans l'adresse (…-25-12-2026-…).
  const m = lien.match(/-(\d\d)-(\d\d)-(20\d\d)-/);
  return m ? Date.parse(`${m[3]}-${m[2]}-${m[1]}T05:00:00Z`) : null;
}

const PREFIXES = /^\s*((en\s+)?direct|live|vid[ée]os?|photos?|podcast|infographies?|cartes?|exclusif|info [^:.–-]{2,25}|alerte|urgent|reportage|t[ée]moignages?|grand format|enqu[êe]te|entretien|interview|d[ée]cryptage|analyse|r[ée]cit)\s*[.:,–|/-]+\s*/i;

function nettoyerTitre(t) {
  let s = t;
  for (let i = 0; i < 2; i++) s = s.replace(/^[🔴🟢🟠►▶\s]+/u, '').replace(PREFIXES, '');
  s = s.replace(/\s*[-|–]\s*(Le Monde|franceinfo|RFI|France 24|BFMTV)\s*$/i, '').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function nettoyerDescription(d) {
  return d
    .replace(/\s*(Lire (la suite|l['’]article|aussi|plus)|En savoir plus|The post|L['’]article .{5,200} est apparu en premier|Cet article .{5,200} est apparu en premier).*$/i, '')
    .replace(/\s*(\[…\]|\[\.\.\.\]|\[&#8230;\])\s*$/, '…')
    .trim();
}

export function lireFlux(xml, source) {
  const articles = [];
  for (const [bloc] of xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)) {
    let lien = texteBrut(balise(bloc, 'link') || '');
    if (!/^https?:/.test(lien)) lien = decoder((bloc.match(/<link[^>]*href=["']([^"']+)/i) || [])[1] || '');
    const titre = nettoyerTitre(texteBrut(balise(bloc, 'title') || ''));
    if (!/^https?:\/\//.test(lien) || titre.length < 12) continue;
    let texte = nettoyerDescription(texteBrut(balise(bloc, 'description') || balise(bloc, 'summary') || ''));
    // Certains flux recopient le titre en tête du résumé.
    const brut = texteBrut(balise(bloc, 'title') || '');
    if (texte.startsWith(brut)) texte = texte.slice(brut.length).replace(/^[\s.:–-]+/, '');
    texte = texte.replace(/\s*\.{3}$/, '…');
    if (texte.length < 40 || normaliser(texte) === normaliser(titre)) texte = '';
    articles.push({
      titre, texte, lien: lien.replace(/[?#](xtor|at_medium|rts_source|utm_|M_BT)[^#]*.*$/i, ''),
      date: dateDe(bloc, lien), source,
      rubriques: [...bloc.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => normaliser(texteBrut(m[1]))).join(' '),
    });
  }
  return articles;
}

/* ---------- Tri éditorial ---------- */

// Contenus qui ne sont pas de l'actualité.
const REBUT = /horoscope|\bloto\b|euromillions|keno|programme tv|pronostics?\b|hippique|tentez de|gagnez|a gagner|retrospective|code promo|bon plan|black friday|soldes|mots croises|sudoku|\bquiz\b|recette|jeu concours|publi-?redactionnel|newsletter|astuce|shopping|\bavis de deces\b|que faire ce week|idees? de sorties?|idees? cadeaux?|calendrier de l'avent|podcast|partenaire|sponsoris|petites annonces|resultats? du tirage|meilleures? (series|films|livres)|a regarder ce soir|zodiaque/;
const REBUT_URL = /\/(horoscope|shopping|bons-plans|guide-d-achat|jeux|recettes|cuisine|astrologie|programme-tv|services|publireportage|partenaires?|podcasts?|emissions?|blogs?|obseques)\//i;
// Sujets légers : conservés seulement s'ils sont très repris.
const LEGER = /people|celebrit|tele-?realite|insolite|gastronomi|\bchef\b|mode\b|beaute|cinema|musique|concert|festival|exposition|litterature|roman\b|serie\b|portrait|tourisme|vacances|jardin|animaux|bien-etre|lifestyle|culture|patrimoine|loisir|football|rugby|\bsport|ligue 1|ligue 2|top 14|\bnba\b|tennis|cyclisme|\bmatch\b|mercato|\bjoueur|entraineur|marche de noel|pere noel|star\b|chanteu|comedien|\bacteur\b|actrice|miss france/;
const LEGER_URL = /\/(sports?|football|rugby|culture|people|divertissement|insolite|loisirs|sortir|cinema|musique|tele|television|medias|lifestyle|style|tourisme|voyage|gastronomie|m-perso|bien-etre|sante-bien-etre|high-tech|pixels|series|livres|art-de-vivre)[/_-]/i;
const OPINION = /tribune|editorial|chronique|edito\b|opinion|debat|billet|"|«.*» ?:|le regard de|courrier des lecteurs/;
const OPINION_URL = /\/(idees|debats?|opinions?|editos?|tribunes?|vox|chroniques?)[/-]/i;
// Faits marquants.
const FORT = /\bmort|tue\b|tuee?s\b|blesse|attentat|attaque|seisme|tremblement de terre|tsunami|cyclone|ouragan|tempete|inondation|incendie|explosion|crash|accident|vigilance (rouge|orange)|alerte|evacu|greve|manifestation|election|scrutin|demission|gouvernement|premier ministre|president|parlement|assemblee nationale|senat|motion de censure|budget|loi\b|guerre|cessez-le-feu|treve|accord|sanction|frappe|missile|otage|proces|condamn|mis en examen|garde a vue|enquete|meurtre|homicide|disparu|epidemie|virus|cyberattaque|fermeture|licenciement|penurie|perturb|coupure|pollution/;
const ETRANGER_URL = /\/(international|monde|afrique|europe|ameriques|asie-pacifique|moyen-orient|proche-orient|etats-unis|world|planete)\//i;

function qualifier(a) {
  const t = normaliser(a.titre);
  const url = a.lien;
  if (REBUT.test(t) || REBUT_URL.test(url)) return null;
  let p = 0;
  if (LEGER.test(`${t} ${a.rubriques}`) || LEGER_URL.test(url)) p -= 2;
  if (OPINION_URL.test(url) || OPINION.test(t.slice(0, 40)) || OPINION.test(a.rubriques)) p -= 2;
  if (/\?$|^(pourquoi|comment|que |quel|voici|ces |cette |ce que)/.test(t)) p -= 0.7;
  if (/^["«“]/.test(a.titre)) p -= 0.7;
  if (/^\S+, \d\d ans\b/.test(a.titre)) p -= 1.5;
  if (FORT.test(t)) p += 1.2; else if (FORT.test(normaliser(a.texte))) p += 0.5;
  return { ...a, poids: p };
}

/* ---------- Recoupement : regrouper les articles qui parlent du même fait ---------- */

// Rareté des mots, mesurée sur l'ensemble des articles de toutes les zones :
// « accident » ou « Noël » pèsent peu, un nom de commune pèse beaucoup.
export function rarete(articles) {
  const df = new Map();
  for (const a of articles) for (const m of new Set(mots(`${a.titre} ${a.texte}`))) df.set(m, (df.get(m) || 0) + 1);
  const n = Math.max(articles.length, 200);
  return (m) => Math.log(1 + n / (df.get(m) || 1));
}

// Noms communs d'un article : ni noms propres (lieux, personnes), ni mots de saison.
// Deux articles qui ne partagent qu'une commune ne parlent pas du même fait.
const SAISON = /^(noel|fete|reveillo|nuit|soir|matinee|decembre|vacanc|habitant|commun|departem|region|jeune|enfant|famill|grand|petit|dernier|nombreux|plein|debut|centre|local|municipa|deuxiem|troisiem|million|euro|heure|semain|lieu|cour|autour|avenir|place|prochain|partie|temp|monde|national|public)/;
function communs(a) {
  const s = new Set();
  for (const m of `${a.titre} ${a.texte}`.split(/[^\p{L}\d]+/u)) if (/^\p{Ll}/u.test(m)) for (const r of mots(m)) if (r.length > 3 && !SAISON.test(r)) s.add(r);
  return s;
}

export function regrouper(articles, idf, serre) {
  const noms = articles.map(communs);
  const partages = (i, j) => { let c = 0; for (const m of noms[i]) if (noms[j].has(m)) c++; return c; };
  const docs = articles.map((a) => {
    const v = new Map();
    for (const m of mots(a.titre)) v.set(m, (v.get(m) || 0) + 2);
    for (const m of mots(a.texte).slice(0, 45)) v.set(m, Math.min(3, (v.get(m) || 0) + 1));
    return v;
  });
  const vecs = docs.map((v) => {
    let norme = 0;
    const w = new Map();
    for (const [m, tf] of v) { const x = tf * idf(m); w.set(m, x); norme += x * x; }
    norme = Math.sqrt(norme) || 1;
    for (const [m, x] of w) w.set(m, x / norme);
    return w;
  });
  const cos = (a, b) => { let s = 0; const [p, g] = a.size < b.size ? [a, b] : [b, a]; for (const [m, x] of p) s += x * (g.get(m) || 0); return s; };
  // Regroupement par similarité moyenne : on fusionne les paires les plus proches d'abord.
  const paires = [];
  const sim = articles.map(() => new Map());
  for (let i = 0; i < vecs.length; i++) for (let j = i + 1; j < vecs.length; j++) {
    const s = cos(vecs[i], vecs[j]);
    if (s > 0.08) { sim[i].set(j, s); sim[j].set(i, s); }
    if (s > (serre ? 0.22 : 0.2) && partages(i, j) >= 2) paires.push([s, i, j]);
  }
  paires.sort((a, b) => b[0] - a[0]);
  const groupe = articles.map((_, i) => i);
  const membres = articles.map((_, i) => [i]);
  for (const [, i, j] of paires) {
    const a = groupe[i], b = groupe[j];
    if (a === b || membres[a].length + membres[b].length > 30) continue;
    let total = 0;
    for (const x of membres[a]) for (const y of membres[b]) total += sim[x].get(y) || 0;
    if (total / (membres[a].length * membres[b].length) < (serre ? 0.18 : 0.15)) continue;
    for (const y of membres[b]) groupe[y] = a;
    membres[a].push(...membres[b]);
    membres[b] = [];
  }
  return membres.filter((m) => m.length).map((m) => {
    const g = m.map((i) => articles[i]);
    g.proche = (a, b) => {
      if (a === b) return 1;
      const i = articles.indexOf(a), j = articles.indexOf(b);
      return partages(i, j) >= 2 ? sim[i].get(j) || 0 : 0;
    };
    return g;
  });
}

/* ---------- Résumé : extraits complémentaires de plusieurs sources ---------- */

function couper(texte, max) {
  if (texte.length <= max) return texte;
  const phrases = texte.match(/[^.!?…]+(?:[.!?…]+["»”]?(?=\s|$)|\.(?=\S)|$)/g) || [texte];
  let s = '';
  for (const p of phrases) { if ((s + p).trim().length > max) break; s += p; }
  s = s.trim();
  if (s.length >= 60 && /[.!?…"»”]$/.test(s)) return s;
  return `${texte.slice(0, max).replace(/\s+\S*$/, '').replace(/[,;:–-]+$/, '')}…`;
}

const recouvrement = (a, b) => {
  const A = new Set(mots(a)), B = new Set(mots(b));
  let c = 0; for (const m of A) if (B.has(m)) c++;
  return c / Math.max(1, Math.min(A.size, B.size));
};

function resumer(groupe, tete) {
  const cands = groupe.filter((a) => a.texte).sort((a, b) => (b === tete) - (a === tete) || b.qualite - a.qualite);
  const extraits = [];
  for (const a of cands) {
    if (extraits.some((e) => e.source === a.source)) continue;
    const texte = couper(a.texte, extraits.length ? 200 : 300);
    // Garde-fou : un extrait trop éloigné de l'article principal parle peut-être d'autre chose.
    if (extraits.length && groupe.proche(tete, a) < 0.35) continue;
    // Le deuxième extrait doit apporter une information nouvelle.
    if (extraits.some((e) => recouvrement(e.texte, texte) > 0.5)) continue;
    extraits.push({ texte, source: a.source });
    if (extraits.length === 3) break;
  }
  return extraits;
}

const empreinte = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

function sujet(groupe, maintenant, niveau) {
  const parSource = new Map();
  for (const a of [...groupe].sort((x, y) => (y.date || 0) - (x.date || 0))) if (!parSource.has(a.source)) parSource.set(a.source, a);
  const nb = parSource.size;
  // Article représentatif : celui dont le titre partage le plus de mots avec les autres.
  const cpt = new Map();
  for (const a of groupe) for (const m of new Set(mots(a.titre))) cpt.set(m, (cpt.get(m) || 0) + 1);
  for (const a of groupe) {
    const ms = [...new Set(mots(a.titre))];
    const centre = ms.reduce((s, m) => s + cpt.get(m), 0) / Math.max(5, ms.length) / groupe.length;
    a.qualite = centre * 3 + a.poids * 0.3 + Math.min(a.texte.length, 260) / 260 - (a.titre.length > 120 ? 0.6 : 0);
  }
  const avecTexte = groupe.filter((a) => a.texte);
  const tete = (avecTexte.length ? avecTexte : groupe).reduce((m, a) => (a.qualite > m.qualite ? a : m));
  const poids = groupe.reduce((s, a) => s + a.poids, 0) / groupe.length;
  const dates = groupe.map((a) => a.date).filter(Boolean);
  const dernier = dates.length ? Math.max(...dates) : maintenant - 12 * H;
  const premier = dates.length ? Math.min(...dates) : dernier;
  const age = Math.max(0, maintenant - dernier) / H;
  const score = 3 * Math.log2(1 + nb) + 0.25 * Math.min(8, groupe.length - nb) + poids * 1.4 - age / (niveau === 'local' ? 16 : 10);
  return {
    id: empreinte(tete.lien), titre: tete.titre, extraits: resumer(groupe, tete),
    sources: [...parSource.values()].slice(0, 8).map((a) => ({ nom: a.source, titre: a.titre, url: a.lien })),
    refs: groupe.map((a) => empreinte(a.lien)).slice(0, 30),
    nb, premier, dernier, score: Math.round(score * 10) / 10, poids: Math.round(poids * 10) / 10,
  };
}

/* ---------- Composition d'une zone ---------- */

export function heureLocale(t, fuseau) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: fuseau, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(t).map((x) => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour) };
}

const corps = (s) => `${s.titre} ${s.extraits[0]?.texte || ''}`;
const memeSujet = (a, b) => a.id === b.id
  || a.refs.filter((r) => b.refs.includes(r)).length / Math.min(a.refs.length, b.refs.length) >= 0.4
  || recouvrement(a.titre, b.titre) >= 0.5
  || recouvrement(corps(a), corps(b)) >= 0.45;

const SEUILS = {
  // [sources minimum, score minimum] pour figurer dans « Depuis ce matin », puis pour une alerte
  monde: { jour: [3, 5.5], alerte: [5, 8.5] },
  pays: { jour: [3, 5.5], alerte: [5, 8.5] },
  local: { jour: [1, 4.2], alerte: [3, 7] },
};
// Réserve de sujets par édition : l'application en montre plus ou moins selon le niveau choisi.
const PAR_EDITION = { monde: 24, pays: 24, local: 20 };
const PAR_JOUR = { monde: 15, pays: 15, local: 10 };

export function composer(options) {
  // Zone peu couverte : on remonte un peu plus loin dans le temps.
  const paliers = { local: [40, 72, 120, 168], monde: [26], pays: [26, 48, 96, 168] }[options.niveau];
  let r;
  for (const h of paliers) {
    r = composerSur({ ...options, fenetre: h * H });
    if (r.actu.length >= (options.niveau === 'local' ? 10 : 6)) break;
  }
  return r;
}

function composerSur({ articles, precedent, maintenant, fuseau, niveau, heureMatin, idf, fenetre }) {
  const vus = new Set();
  const retenus = [];
  for (const a of articles) {
    if (a.date && (maintenant - a.date > fenetre || a.date - maintenant > 2 * H)) continue;
    const cle = a.lien.replace(/[?#].*$/, '');
    if (vus.has(cle)) continue;
    vus.add(cle);
    const q = qualifier(a);
    if (q) retenus.push(q);
  }
  const sujets = regrouper(retenus, idf, niveau === 'local').map((g) => sujet(g, maintenant, niveau))
    .filter((s) => s.extraits.length && s.poids > -1.9)
    .sort((a, b) => b.score - a.score);

  // Deux groupes voisins peuvent encore traiter du même fait : on garde le mieux classé.
  const uniques = [];
  for (const s of sujets) { if (!uniques.some((u) => memeSujet(u, s))) uniques.push(s); if (uniques.length > 40) break; }

  const ici = heureLocale(maintenant, fuseau);
  // Copies : l'état précédent doit rester intact, il sert ensuite à repérer les nouvelles alertes.
  let matin = precedent?.matin, jour = [...(precedent?.jour || [])], alertes = [...(precedent?.alertes || [])];
  const nouvelleEdition = !matin || (matin.date !== ici.jour && ici.heure >= heureMatin);
  if (nouvelleEdition && (uniques.length || !matin)) {
    matin = { date: ici.jour, heure: maintenant, sujets: uniques.slice(0, PAR_EDITION[niveau]) };
    jour = [];
    alertes = [];
  } else {
    const seuil = SEUILS[niveau];
    const passe = (s, [n, sc]) => s.nb >= n && s.score >= sc && (niveau !== 'local' || s.poids >= 0.5);
    // Barre plus basse, réservée au niveau « maximale ».
    const large = [Math.max(1, seuil.jour[0] - 1), seuil.jour[1] - 1.5];
    for (const s of uniques) {
      if (s.premier < matin.heure - 1 * H || matin.sujets.some((m) => memeSujet(m, s))) continue;
      const i = jour.findIndex((j) => memeSujet(j, s));
      if (i >= 0) jour[i] = { ...s, id: jour[i].id, score: Math.max(s.score, jour[i].score), vu: jour[i].vu, fort: jour[i].fort || passe(s, seuil.jour) };
      else if (passe(s, large)) jour.push({ ...s, vu: maintenant, fort: passe(s, seuil.jour) });
      const alerte = i >= 0 ? jour[i] : s;
      if (passe(s, seuil.alerte) && alertes.length < 4 && !alertes.some((a) => a.id === alerte.id)) alertes.push({ id: alerte.id, titre: s.titre, heure: maintenant });
    }
    jour = [...jour].sort((a, b) => b.score - a.score).slice(0, PAR_JOUR[niveau]).sort((a, b) => b.vu - a.vu);
  }
  // « actu » est recalculé à chaque passage ; « matin » sert de repère pour savoir ce qui est nouveau.
  return { maj: maintenant, actu: uniques.slice(0, PAR_EDITION[niveau]), matin, jour, alertes, nbArticles: retenus.length, nbSources: new Set(retenus.map((a) => a.source)).size };
}

/* ---------- Assemblage de toutes les zones ---------- */

const paires = (l) => l.map(([nom, url]) => ({ nom, url }));

export function toutesLesZones(fuseauDefaut) {
  const z = [{ cle: 'monde', nom: 'Monde', niveau: 'monde', fuseau: fuseauDefaut, flux: paires(MONDE) }];
  for (const [c, p] of Object.entries(PAYS)) z.push({ cle: `pays-${c}`, nom: p.nom, niveau: 'pays', pays: c, fuseau: p.fuseau || fuseauDefaut, flux: paires(p.flux), mots: p.mots, filtrerTout: p.filtrerTout });
  for (const [c, d] of Object.entries(DEPARTEMENTS)) z.push({ cle: `dep-${c}`, nom: d.nom, niveau: 'local', dep: c, fuseau: d.fuseau || fuseauDefaut, flux: d.flux });
  for (const [c, r] of Object.entries(REGIONS)) if (!c.startsWith('om')) z.push({ cle: `reg-${c}`, nom: r.nom, niveau: 'local', fuseau: r.fuseau || fuseauDefaut, flux: [...r.flux, ...r.departements.flatMap((d) => DEPARTEMENTS[d].flux.filter((f) => !f.cite))] });
  return z;
}

export function adresses(zones) {
  return [...new Set(zones.flatMap((z) => z.flux.map((f) => f.url)))];
}

const motif = (mots) => new RegExp(`(^|[^a-z])(${mots.map((m) => m.replace(/[-' ]/g, "[-' ]")).join('|')})(e?s)?(?![a-z])`);
const NOMS_DEP = Object.entries(DEPARTEMENTS).map(([c, d]) => [c, motif([normaliser(d.nom)])])
  // Noms trop ambigus dans un texte courant (« dans le nord », « l'est du Var »…).
  .filter(([c]) => !['59', '46', '36', '18', '01', '50', '42', '86', '27', '61', '75', '83', '23', '40'].includes(c));

// contenus : Map(adresse → texte XML)
export function articlesDeZone(zone, contenus, fluxLus, compteUrl) {
  const lire = (f) => {
    if (!fluxLus.has(f.url)) fluxLus.set(f.url, contenus.has(f.url) ? lireFlux(contenus.get(f.url), f.nom) : []);
    return fluxLus.get(f.url);
  };
  let liste = [];
  const dejaPris = new Set();
  for (const f of zone.flux) {
    if (dejaPris.has(f.url)) continue;
    dejaPris.add(f.url);
    const nomDep = zone.dep && motif([normaliser(zone.nom)]);
    liste.push(...lire(f).filter((a) => {
      if (zone.niveau === 'local') {
        // Un article repris par de nombreuses antennes locales est en réalité national.
        if ((compteUrl.get(a.lien) || 0) >= 5) return false;
        if (ETRANGER_URL.test(a.lien) || /^(actualites?|infos?) du monde/i.test(a.titre) || /\b(monde|international)\b/.test(a.rubriques)) return false;
        if (f.lien && !a.lien.includes(f.lien)) return false;
        if (f.insee && !new RegExp(`_${f.insee}\\d{3}[/_]`, 'i').test(a.lien)) return false;
        if (zone.dep && !f.lien && !f.insee) {
          const t = normaliser(`${a.titre} ${a.texte}`);
          const cite = nomDep.test(t);
          if (f.cite && !cite) return false;
          if (!cite && NOMS_DEP.some(([c, m]) => c !== zone.dep && m.test(t))) return false;
        }
      }
      if (zone.niveau === 'pays' && !zone.mots && ETRANGER_URL.test(a.lien)) return false;
      return true;
    }));
  }
  if (zone.mots) {
    const m = motif(zone.mots);
    const parle = (a) => m.test(normaliser(`${a.titre} ${a.texte}`));
    if (zone.filtrerTout) liste = liste.filter(parle);
    const monde = MONDE.flatMap(([nom, url]) => lire({ nom, url }));
    liste.push(...monde.filter((a) => m.test(normaliser(a.titre))));
    // Pays peu couvert : on accepte aussi les articles qui le citent seulement dans leur résumé.
    if (liste.length < 25) liste.push(...monde.filter(parle));
  }
  return liste;
}

export function produire({ contenus, precedents, maintenant, fuseau, heureMatin }) {
  const zones = toutesLesZones(fuseau);
  const fluxLus = new Map();
  // Nombre d'antennes « ici » distinctes qui publient le même article.
  const compteUrl = new Map();
  for (const url of adresses(zones)) if (url.includes('ici.fr/rss/') && contenus.has(url)) {
    const l = lireFlux(contenus.get(url), 'ici');
    fluxLus.set(url, l);
    for (const u of new Set(l.map((a) => a.lien))) compteUrl.set(u, (compteUrl.get(u) || 0) + 1);
  }
  const parZone = zones.map((z) => articlesDeZone(z, contenus, fluxLus, compteUrl));
  const tous = new Map();
  for (const l of fluxLus.values()) for (const a of l) tous.set(a.lien, a);
  const idf = rarete([...tous.values()]);
  const resultat = {};
  for (const [i, z] of zones.entries()) {
    const precedent = precedents[z.cle];
    const articles = parZone[i];
    // Panne générale des sources : mieux vaut garder la dernière version connue.
    if (!articles.length && precedent) { resultat[z.cle] = precedent; continue; }
    resultat[z.cle] = { nom: z.nom, ...composer({ articles, precedent, maintenant, fuseau: z.fuseau, niveau: z.niveau, heureMatin, idf }) };
  }
  return resultat;
}

// Liste utilisée par l'écran de réglages.
export function catalogue() {
  return {
    pays: Object.entries(PAYS).map(([id, p]) => ({ id, nom: p.nom })),
    regions: Object.entries(REGIONS).map(([id, r]) => ({ id, nom: r.nom, departements: r.departements.map((c) => ({ id: c, nom: DEPARTEMENTS[c].nom })) }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
  };
}
