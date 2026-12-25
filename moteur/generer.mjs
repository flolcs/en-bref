// Lancé par GitHub toutes les demi-heures : lit les flux, prépare les données, assemble le site.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { adresses, catalogue, produire, toutesLesZones } from './moteur.mjs';
import { messagesParZone } from './messages.mjs';
import { aFaire, synthetiser } from './synthese.mjs';

const { fuseau, heureMatin, synthese } = JSON.parse(await readFile('reglages.json', 'utf8'));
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
let avant = {};
if (SITE) {
  const t = await lire(`${SITE}/donnees/etat.json?t=${Date.now()}`, 4);
  if (t) avant = JSON.parse(t);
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

// Synthèses par l'IA libre lancée sur ce serveur. Un problème ici ne bloque jamais la publication :
// les sujets sans synthèse gardent leurs extraits de presse.
const IA = (process.env.IA || '').replace(/\/$/, '');
async function demander(messages) {
  const r = await fetch(`${IA}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, temperature: 0.05, max_tokens: 220 }), signal: AbortSignal.timeout(120_000) });
  if (!r.ok) throw new Error(`statut ${r.status}`);
  return (await r.json()).choices[0].message.content || '';
}
async function iaPrete() {
  for (let i = 0; i < 45; i++) {
    try { if ((await fetch(`${IA}/health`, { signal: AbortSignal.timeout(5000) })).ok) return true; } catch { /* pas encore démarrée */ }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}
// Synthèses désactivées : on retire aussi celles des passages précédents.
if (!synthese?.active) for (const d of Object.values(apres)) for (const s of [...d.matin.sujets, ...d.jour]) delete s.synthese;
else try {
  const liste = aFaire(apres, avant, synthese.zones);
  if (!liste.length) console.log('Synthèses : rien de nouveau');
  else if (!IA || !(await iaPrete())) console.log('Synthèses : IA indisponible, extraits conservés');
  else {
    const debut = Date.now();
    const b = await synthetiser(liste, { demander, echeance: debut + synthese.minutes * 60_000, noter: (t) => console.log(t) });
    console.log(`Synthèses : ${b.faites} faites, ${b.refusees} écartées, ${b.pannes} pannes sur ${liste.length} sujets, en ${Math.round((Date.now() - debut) / 1000)} s`);
  }
} catch (e) { console.log(`Synthèses interrompues : ${e.message}`); }

await rm('site', { recursive: true, force: true });
await cp('public', 'site', { recursive: true });
await mkdir('site/donnees', { recursive: true });
for (const [cle, d] of Object.entries(apres)) await writeFile(`site/donnees/${cle}.json`, JSON.stringify(d));
await writeFile('site/donnees/catalogue.json', JSON.stringify(catalogue()));
await writeFile('site/donnees/etat.json', JSON.stringify(apres));
await writeFile('messages.json', JSON.stringify(messagesParZone(avant, apres)));
console.log(`${Object.keys(apres).length} zones préparées`);
