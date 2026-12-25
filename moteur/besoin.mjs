// Indique à GitHub si l'IA est utile à ce passage : seulement tant que le point du matin est à préparer.
import { readFile } from 'node:fs/promises';
import { aPreparer } from './point.mjs';

const reglages = JSON.parse(await readFile('reglages.json', 'utf8'));
const site = (process.env.SITE || '').replace(/\/$/, '');
let point = null;
try {
  const r = await fetch(`${site}/donnees/point.json?t=${Date.now()}`, { signal: AbortSignal.timeout(20_000) });
  if (r.ok) point = await r.json();
} catch { /* dans le doute, l'IA est démarrée */ }
console.log(`active=${aPreparer(point, Date.now(), reglages)}`);
