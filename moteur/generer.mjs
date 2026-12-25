// Lancé par GitHub toutes les heures : lit les flux, prépare les données, assemble le site.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { adresses, catalogue, produire, toutesLesZones } from './moteur.mjs';
import { messagesParZone } from './messages.mjs';
import { aAnnoncer, completer, editionDuJour, ouvrir } from './point.mjs';

const reglages = JSON.parse(await readFile('reglages.json', 'utf8'));
const { fuseau, heureMatin, synthese } = reglages;
const SITE = (process.env.SITE || '').replace(/\/$/, '');

async function lire(url, essais = 2) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; LecteurRSS/1.0)', accept: 'application/rss+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(20_000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`statut ${r.status}`);
      const octets = new Uint8Array(await r.arrayBuffer());
      const entete = r.headers.get('content-type') + new TextDecoder('latin1').decode(octets.slice(0, 200));
      return new TextDecoder(/iso-8859|windows-1252/i.test(entete) ? 'windows-1252' : 'utf-8').decode(octets);
    } catch (e) { if (i >= essais) throw e; }
  }
}

// L'état précédent est relu sur le site déjà publié. En cas de panne on s'arrête là :
// repartir de zéro effacerait l'édition du matin. Seul un 404 signifie « première fois ».
let avant = {}, pointAvant = null;
if (SITE) {
  const t = await lire(`${SITE}/donnees/etat.json?t=${Date.now()}`, 4);
  if (t) avant = JSON.parse(t);
  const p = await lire(`${SITE}/donnees/point.json?t=${Date.now()}`, 4);
  if (p) pointAvant = JSON.parse(p);
}

const urls = adresses(toutesLesZones(fuseau));
const contenus = new Map();
const file = [...urls];
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let u = file.shift(); u; u = file.shift()) {
    try { const t = await lire(u); if (t) contenus.set(u, t); else console.log(`Introuvable : ${u}`); } catch (e) { console.log(`Échec : ${u} (${e.message})`); }
  }
}));
console.log(`${contenus.size} flux lus sur ${urls.length}`);
if (contenus.size < urls.length / 4) throw new Error('Trop de sources injoignables : le site garde sa version actuelle.');

const apres = produire({ contenus, precedents: avant, maintenant: Date.now(), fuseau, heureMatin });

// Point du matin, écrit par l'IA libre lancée sur ce serveur. Un problème ici ne bloque jamais
// la publication des actualités, qui n'utilisent pas l'IA.
const IA = (process.env.IA || '').replace(/\/$/, '');
async function demander(messages, temperature) {
  const r = await fetch(`${IA}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, temperature, max_tokens: 220 }), signal: AbortSignal.timeout(180_000) });
  if (!r.ok) throw new Error(`statut ${r.status}`);
  return (await r.json()).choices[0].message.content || '';
}
async function iaPrete() {
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(`${IA}/health`, { signal: AbortSignal.timeout(5000) })).ok) return true; } catch { /* pas encore démarrée */ }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}
// Aucune synthèse dans les onglets : on retire celles des anciennes versions.
for (const d of Object.values(apres)) for (const s of [...d.matin.sujets, ...d.jour]) delete s.synthese;

const maintenant = Date.now();
const point = ouvrir(pointAvant, apres, maintenant, reglages);
const edition = editionDuJour(point, maintenant, reglages);
if (synthese?.active && edition?.reste.length) try {
  if (!IA || !(await iaPrete())) console.log('Point du matin : IA indisponible, suite au prochain passage');
  else {
    // Après l'heure de parution, on publie plus vite ce qui est prêt, puis on complète au passage suivant.
    const minutes = maintenant < edition.des ? synthese.minutes : Math.min(20, synthese.minutes);
    const b = await completer(edition, { demander, echeance: maintenant + minutes * 60_000, noter: (t) => console.log(t) });
    console.log(`Point du matin : ${b.faites} synthèses faites, ${b.refusees} sujets écartés, ${b.pannes} pannes, ${edition.reste.length} à faire, en ${Math.round((Date.now() - maintenant) / 1000)} s`);
  }
} catch (e) { console.log(`Point du matin interrompu : ${e.message}`); }
// Toute première édition : rien à annoncer.
const annonce = aAnnoncer(point, Date.now()) && pointAvant ? point.editions.at(-1) : null;

await rm('site', { recursive: true, force: true });
await cp('public', 'site', { recursive: true });
await mkdir('site/donnees', { recursive: true });
for (const [cle, d] of Object.entries(apres)) await writeFile(`site/donnees/${cle}.json`, JSON.stringify(d));
await writeFile('site/donnees/catalogue.json', JSON.stringify(catalogue()));
await writeFile('site/donnees/etat.json', JSON.stringify(apres));
await writeFile('site/donnees/point.json', JSON.stringify(point));
await writeFile('messages.json', JSON.stringify(messagesParZone(avant, apres, annonce)));
console.log(`${Object.keys(apres).length} zones préparées`);
