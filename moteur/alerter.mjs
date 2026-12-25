// Envoie les notifications aux appareils dont le code figure dans les secrets GitHub.
// Rien de confidentiel n'est écrit dans le journal, qui est public.
import { readFile } from 'node:fs/promises';
import webpush from 'web-push';
import { pourAppareil } from './messages.mjs';

const messages = JSON.parse(await readFile('messages.json', 'utf8'));
const essai = process.env.ESSAI === 'true';

for (const nom of ['ALERTES_IPHONE', 'ALERTES_IPAD']) {
  const code = process.env[nom]?.trim();
  if (!code) continue;
  let a;
  try { a = JSON.parse(Buffer.from(code, 'base64').toString('utf8')); } catch { console.log(`${nom} : code illisible, recopiez-le depuis l'application.`); continue; }
  const envois = essai ? [{ id: 'essai', titre: 'En bref', texte: 'Les alertes fonctionnent sur cet appareil.' }] : pourAppareil(messages, a.zones);
  for (const m of envois) {
    try {
      await webpush.sendNotification(a.abonnement, JSON.stringify(m), { TTL: 6 * 3600, urgency: 'high', vapidDetails: { subject: process.env.SITE, publicKey: a.publique, privateKey: a.privee } });
    } catch (e) { console.log(`${nom} : envoi refusé (${e.statusCode || e.name})${[404, 410].includes(e.statusCode) ? ', réactivez les alertes dans l’application.' : ''}`); }
  }
  console.log(`${nom} : ${envois.length} notification(s) traitée(s)`);
}
