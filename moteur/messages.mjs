// Décide des notifications à envoyer, en comparant les données avant et après.
const ongletDe = (cle) => (cle === 'monde' ? 'monde' : cle.startsWith('pays-') ? 'pays' : 'local');

// edition : point du matin qui vient de paraître, ou null.
export function messagesParZone(avant, apres, edition) {
  const r = {};
  for (const [cle, d] of Object.entries(apres)) {
    const p = avant[cle];
    if (!p) continue; // première publication : rien à annoncer
    const l = [];
    if (cle === 'monde' && edition) l.push({ id: 'matin', titre: 'Le point du matin est prêt', texte: Object.values(edition.zones).flatMap((z) => z.slice(0, 1)).map((s) => s.titre).join(' • '), onglet: 'monde' });
    for (const a of d.alertes) if (!p.alertes.some((x) => x.id === a.id)) l.push({ id: a.id, titre: d.nom, texte: a.titre, onglet: ongletDe(cle) });
    if (l.length) r[cle] = l;
  }
  return r;
}

// Au plus trois notifications par passage et par appareil, sans doublon entre zones.
export function pourAppareil(messages, zones) {
  const vus = new Set();
  return zones.flatMap((z) => messages[z] || []).filter((m) => !vus.has(m.texte) && vus.add(m.texte)).slice(0, 3);
}
