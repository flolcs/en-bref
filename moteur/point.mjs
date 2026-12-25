// Le point du matin : une édition par jour, préparée dans la nuit et montrée à partir de l'heure choisie.
// Chaque sujet y a une synthèse vérifiée. Un sujet important que l'IA n'a pas su résumer y figure
// quand même, avec des extraits d'articles. Aucun accès réseau ici.
import { heureLocale } from './moteur.mjs';
import { recoupable, refus, synthese } from './synthese.mjs';

const H = 3600e3;
const PAR_ZONE = 24;
// Même barre que « Depuis ce matin » : au moins trois médias et un bon score.
const important = (s) => s.nb >= 3 && s.score >= 5.5;

const memeUrl = (a, b) => a.sources.some((x) => b.sources.some((y) => x.url === y.url));
export const editionDuJour = (point, maintenant, { fuseau }) => (point?.editions || []).find((e) => e.date === heureLocale(maintenant, fuseau).jour);

// L'IA n'est démarrée que s'il reste du travail pour l'édition du jour.
export function aPreparer(point, maintenant, reglages) {
  if (!reglages.synthese?.active || heureLocale(maintenant, reglages.fuseau).heure < reglages.heurePreparation) return false;
  const e = editionDuJour(point, maintenant, reglages);
  return !e || e.reste.length > 0;
}

// Ouvre l'édition du jour si besoin. L'édition de la veille est gardée : elle reste affichée jusqu'à l'heure prévue.
export function ouvrir(point, apres, maintenant, reglages) {
  const editions = [...(point?.editions || [])];
  if (aPreparer(point, maintenant, reglages) && !editionDuJour(point, maintenant, reglages)) {
    const ici = heureLocale(maintenant, reglages.fuseau);
    const zones = reglages.synthese.zones.filter((z) => apres[z]);
    const files = zones.map((z) => (apres[z].matin.date === ici.jour ? apres[z].matin.sujets : apres[z].actu).filter(recoupable).slice(0, PAR_ZONE));
    const reste = [];
    // À tour de rôle entre les zones, du plus important au moins important, sans doublon.
    for (let rang = 0; rang < PAR_ZONE; rang++) files.forEach((f, i) => {
      if (f[rang] && !reste.some((r) => memeUrl(r.sujet, f[rang]))) reste.push({ zone: zones[i], sujet: f[rang] });
    });
    if (reste.length) editions.push({
      date: ici.jour,
      des: Math.floor(maintenant / H) * H + (reglages.heureMatin - ici.heure) * H,
      zones: Object.fromEntries(zones.map((z) => [z, []])),
      reste,
    });
  }
  // Si les vérifications ont été renforcées depuis, les synthèses qui ne passent plus sont refaites.
  const e = editionDuJour({ editions }, maintenant, reglages);
  if (e) for (const [zone, sujets] of Object.entries(e.zones)) {
    const douteux = sujets.filter((s) => s.synthese && refus(s.synthese, s));
    e.zones[zone] = sujets.filter((s) => !douteux.includes(s));
    e.reste.unshift(...douteux.map(({ synthese: _, ...sujet }) => ({ zone, sujet })));
  }
  return { editions: editions.slice(-2) };
}

// Écrit les synthèses qui manquent. À l'échéance, le reste est laissé au passage suivant.
export async function completer(edition, { demander, echeance, noter = () => {} }) {
  const bilan = { faites: 0, refusees: 0, pannes: 0 };
  while (edition.reste.length && Date.now() < echeance && bilan.pannes < 2) {
    const { zone, sujet } = edition.reste[0];
    let r;
    try { r = await synthese(sujet, demander); } catch (e) { bilan.pannes++; noter(`IA : ${e.message}`); continue; }
    edition.reste.shift();
    if (r.texte) { bilan.faites++; edition.zones[zone].push({ ...sujet, synthese: r.texte }); } else {
      bilan.refusees++;
      if (important(sujet)) edition.zones[zone].push(sujet);
    }
    noter(`${r.texte ? 'Synthèse faite' : important(sujet) ? 'Extraits gardés' : 'Sujet écarté'} (${r.essais} essai${r.essais > 1 ? 's' : ''}${r.motif ? `, ${r.motif}` : ''}) : ${sujet.titre}`);
  }
  for (const l of Object.values(edition.zones)) l.sort((a, b) => b.score - a.score);
  return bilan;
}

// Renvoie l'édition à annoncer, une seule fois, quand elle devient visible.
export function aAnnoncer(point, maintenant) {
  const e = point.editions.at(-1);
  if (!e || e.annonce || maintenant < e.des || !Object.values(e.zones).flat().length) return null;
  e.annonce = true;
  return e;
}
