// Catalogue des zones (monde, pays, régions, départements) et de leurs flux RSS.
// Pour ajouter une source : ajouter une ligne [nom, adresse] à la bonne zone.

const lm = (s) => ['Le Monde', `https://www.lemonde.fr/${s}/rss_full.xml`];

export const MONDE = [
  lm('international'),
  ['franceinfo', 'https://www.franceinfo.fr/monde.rss'],
  ['RFI', 'https://www.rfi.fr/fr/monde/rss'],
  ['RFI', 'https://www.rfi.fr/fr/europe/rss'],
  ['RFI', 'https://www.rfi.fr/fr/afrique/rss'],
  ['RFI', 'https://www.rfi.fr/fr/am%C3%A9riques/rss'],
  ['RFI', 'https://www.rfi.fr/fr/asie-pacifique/rss'],
  ['France 24', 'https://www.france24.com/fr/europe/rss'],
  ['France 24', 'https://www.france24.com/fr/afrique/rss'],
  ['France 24', 'https://www.france24.com/fr/asie-pacifique/rss'],
  ['France 24', 'https://www.france24.com/fr/moyen-orient/rss'],
  ['Le Figaro', 'https://www.lefigaro.fr/rss/figaro_international.xml'],
  ['Libération', 'https://www.liberation.fr/arc/outboundfeeds/rss/category/international/?outputType=xml'],
  ['Courrier international', 'https://www.courrierinternational.com/feed/all/rss.xml'],
  ['Euronews', 'https://fr.euronews.com/rss'],
  ['20 Minutes', 'https://www.20minutes.fr/feeds/rss-monde.xml'],
  ['BFMTV', 'https://www.bfmtv.com/rss/international/'],
  ['Ouest-France', 'https://www.ouest-france.fr/rss/monde'],
];

// « mots » : pour les pays sans presse francophone dédiée, on retient dans les
// flux internationaux les articles qui parlent du pays.
export const PAYS = {
  fr: { nom: 'France', flux: [
    ['Le Monde', 'https://www.lemonde.fr/rss/une.xml'], lm('politique'), lm('societe'),
    ['franceinfo', 'https://www.franceinfo.fr/titres.rss'],
    ['franceinfo', 'https://www.franceinfo.fr/france.rss'],
    ['franceinfo', 'https://www.franceinfo.fr/politique.rss'],
    ['Le Figaro', 'https://www.lefigaro.fr/rss/figaro_actualites.xml'],
    ['Le Figaro', 'https://www.lefigaro.fr/rss/figaro_actualite-france.xml'],
    ['Libération', 'https://www.liberation.fr/arc/outboundfeeds/rss/?outputType=xml'],
    ['France 24', 'https://www.france24.com/fr/france/rss'],
    ['RFI', 'https://www.rfi.fr/fr/france/rss'],
    ['20 Minutes', 'https://www.20minutes.fr/feeds/rss-une.xml'],
    ['BFMTV', 'https://www.bfmtv.com/rss/news-24-7/'],
    ['TF1 Info', 'https://www.tf1info.fr/feeds/rss-une.xml'],
    ['Ouest-France', 'https://www.ouest-france.fr/rss/france'],
    ['Sud Ouest', 'https://www.sudouest.fr/essentiel/rss.xml'],
    ['Le HuffPost', 'https://www.huffingtonpost.fr/rss/all_headline.xml'],
    ['Europe 1', 'https://www.europe1.fr/rss.xml'],
    ['La Croix', 'https://www.la-croix.com/feeds/rss/site.xml'],
  ] },
  be: { nom: 'Belgique', flux: [
    ['RTBF', 'https://rss.rtbf.be/article/rss/highlight_rtbf_info.xml?source=internal'],
    ['La Libre', 'https://www.lalibre.be/arc/outboundfeeds/rss/?outputType=xml'],
    ['La DH', 'https://www.dhnet.be/arc/outboundfeeds/rss/?outputType=xml'],
  ], mots: ['belgique', 'belge', 'bruxelles', 'wallonie', 'wallon', 'flandre', 'flamand', 'liege', 'anvers', 'charleroi', 'namur'], filtrerTout: true },
  ch: { nom: 'Suisse', flux: [
    ['RTS', 'https://www.rts.ch/info/suisse?format=rss/news'],
    ['Le Temps', 'https://www.letemps.ch/articles.rss'],
    ['20 minutes', 'https://partner-feeds.20min.ch/rss/20minutes'],
  ], mots: ['suisse', 'geneve', 'genevois', 'lausanne', 'vaud', 'vaudois', 'berne', 'zurich', 'valais', 'valaisan', 'fribourg', 'neuchatel', 'bale', 'conseil federal', 'confederation'], filtrerTout: true },
  ca: { nom: 'Canada', fuseau: 'America/Toronto', flux: [
    ['Radio-Canada', 'https://ici.radio-canada.ca/rss/4159'],
    ['Le Devoir', 'https://www.ledevoir.com/rss/manchettes.xml'],
    ['La Presse', 'https://www.lapresse.ca/actualites/rss'],
    ['Le Journal de Montréal', 'https://www.journaldemontreal.com/rss.xml'],
  ], mots: ['canada', 'canadien', 'quebec', 'quebecois', 'montreal', 'ottawa', 'toronto', 'ontario', 'alberta', 'vancouver'] },
  lu: { nom: 'Luxembourg', flux: [["L'essentiel", 'https://partner-feeds.lessentiel.lu/rss/lessentiel-fr']], mots: ['luxembourg', 'luxembourgeois', 'grand-duche', 'esch', 'differdange'], filtrerTout: true },
  ma: { nom: 'Maroc', flux: [['Hespress', 'https://fr.hespress.com/feed'], lm('maroc')], mots: ['maroc', 'marocain', 'rabat', 'casablanca', 'marrakech', 'sahara occidental'] },
  sn: { nom: 'Sénégal', flux: [['Dakaractu', 'https://www.dakaractu.com/xml/syndication.rss']], mots: ['senegal', 'senegalais', 'dakar'] },
  de: { nom: 'Allemagne', flux: [lm('allemagne')], mots: ['allemagne', 'allemand', 'berlin', 'bundestag', 'merz', 'afd', 'munich', 'baviere'] },
  es: { nom: 'Espagne', flux: [lm('espagne')], mots: ['espagne', 'espagnol', 'madrid', 'barcelone', 'catalogne', 'catalan', 'sanchez', 'andalousie'] },
  it: { nom: 'Italie', flux: [lm('italie')], mots: ['italie', 'italien', 'rome', 'meloni', 'milan', 'sicile', 'naples'] },
  gb: { nom: 'Royaume-Uni', flux: [lm('royaume-uni')], mots: ['royaume-uni', 'britannique', 'londres', 'londonien', 'angleterre', 'ecosse', 'downing street', 'irlande du nord'] },
  us: { nom: 'États-Unis', fuseau: 'America/New_York', flux: [lm('etats-unis')], mots: ['etats-unis', 'americain', 'washington', 'maison blanche', 'trump', 'new york', 'californie', 'texas', 'floride'] },
};

const EBRA = { ledauphine: 'Le Dauphiné libéré', leprogres: 'Le Progrès', estrepublicain: "L'Est républicain" };
const SIMPLES = {
  // nom court → [nom du média, adresse]
  jsl: ['Le Journal de Saône-et-Loire', 'https://www.lejsl.com/rss'],
  bienpublic: ['Le Bien public', 'https://www.bienpublic.com/rss'],
  dna: ["Dernières Nouvelles d'Alsace", 'https://www.dna.fr/rss'],
  alsace: ["L'Alsace", 'https://www.lalsace.fr/rss'],
  lorrain: ['Le Républicain lorrain', 'https://www.republicain-lorrain.fr/rss'],
  vosges: ['Vosges Matin', 'https://www.vosgesmatin.fr/rss'],
  nicematin: ['Nice-Matin', 'https://www.nicematin.com/rss'],
  charentelibre: ['Charente libre', 'https://www.charentelibre.fr/rss.xml'],
  cni: ['Corse Net Infos', 'https://www.corsenetinfos.corsica/xml/syndication.rss'],
  lyoncapitale: ['Lyon Capitale', 'https://www.lyoncapitale.fr/feed'],
  rue89s: ['Rue89 Strasbourg', 'https://www.rue89strasbourg.com/feed'],
  placegrenet: ["Place Gre'net", 'https://www.placegrenet.fr/feed'],
  ladepeche: ['La Dépêche', 'https://www.ladepeche.fr/rss.xml'],
  zinfos: ['Zinfos 974', 'https://www.zinfos974.com/feed'],
  imaz: ['Imaz Press', 'https://imazpress.com/feed'],
  freedom: ['Free Dom', 'https://freedom.fr/feed/'],
  clicanoo: ['Clicanoo', 'https://www.clicanoo.re/rss'],
  mayotte: ['Le Journal de Mayotte', 'https://www.lejournaldemayotte.yt/feed/'],
  karib: ["Karib'Info", 'https://www.karibinfo.com/feed/'],
  guyaweb: ['Guyaweb', 'https://www.guyaweb.com/feed/'],
};

function source(code) {
  if (SIMPLES[code]) return SIMPLES[code];
  const [type, v] = code.split(':');
  switch (type) {
    case 'ici': return ['ici', `https://www.ici.fr/rss/${v}/a-la-une.xml`];
    case 'so': return ['Sud Ouest', `https://www.sudouest.fr/${v}/rss.xml`];
    case 'ml': return ['Midi libre', `https://www.midilibre.fr/${v}/rss.xml`];
    case 'ind': return ["L'Indépendant", `https://www.lindependant.fr/${v}/rss.xml`];
    case 'par': return ['Le Parisien', `https://feeds.leparisien.fr/leparisien/rss/${v}`];
    case 'bfm': return ['BFM Régions', `https://www.bfmtv.com/rss/${v}/`];
    case '20m': return ['20 Minutes', `https://www.20minutes.fr/feeds/rss-${v}.xml`];
    case 'la1': return ['La 1ère', `https://la1ere.franceinfo.fr/${v}/actu/rss`];
    default: return [EBRA[type], `https://www.${type}.${type === 'leprogres' || type === 'estrepublicain' ? 'fr' : 'com'}/${v}/rss`];
  }
}

// code région : [nom, segment franceinfo, segment actu.fr, départements]
// département : code | nom | segment France 3 | sources
const R = {
  ara: ['Auvergne-Rhône-Alpes', 'auvergne-rhone-alpes', 'auvergne-rhone-alpes', `
01|Ain|ain|leprogres:ain
03|Allier|allier|ici:pays-d-auvergne
07|Ardèche|ardeche|ledauphine:ardeche ici:drome-ardeche
15|Cantal|cantal|ici:pays-d-auvergne
26|Drôme|drome|ledauphine:drome ici:drome-ardeche
38|Isère|isere|ledauphine:isere ici:isere placegrenet
42|Loire|loire|leprogres:loire ici:saint-etienne-loire
43|Haute-Loire|haute-loire|leprogres:haute-loire ici:saint-etienne-loire
63|Puy-de-Dôme|puy-de-dome|ici:pays-d-auvergne
69|Rhône|rhone|leprogres:rhone bfm:lyon 20m:lyon lyoncapitale
73|Savoie|savoie|ledauphine:savoie ici:pays-de-savoie
74|Haute-Savoie|haute-savoie|ledauphine:haute-savoie ici:pays-de-savoie`],
  bfc: ['Bourgogne-Franche-Comté', 'bourgogne-franche-comte', 'bourgogne-franche-comte', `
21|Côte-d'Or|cote-d-or|bienpublic ici:bourgogne
25|Doubs|doubs|estrepublicain:doubs ici:besancon ici:belfort-montbeliard
39|Jura|jura|leprogres:jura ici:besancon
58|Nièvre|nievre|ici:bourgogne ici:auxerre
70|Haute-Saône|haute-saone|estrepublicain:haute-saone ici:belfort-montbeliard
71|Saône-et-Loire|saone-et-loire|jsl ici:bourgogne
89|Yonne|yonne|ici:auxerre
90|Territoire de Belfort|territoire-de-belfort|estrepublicain:territoire-de-belfort ici:belfort-montbeliard`],
  bre: ['Bretagne', 'bretagne', 'bretagne', `
22|Côtes-d'Armor|cotes-d-armor|ici:armorique ici:breizh-izel
29|Finistère|finistere|ici:breizh-izel
35|Ille-et-Vilaine|ille-et-vilaine|ici:armorique 20m:rennes
56|Morbihan|morbihan|ici:armorique ici:breizh-izel`],
  cvl: ['Centre-Val de Loire', 'centre-val-de-loire', 'centre-val-de-loire', `
18|Cher|cher|ici:berry
28|Eure-et-Loir|eure-et-loir|ici:orleans
36|Indre|indre|ici:berry
37|Indre-et-Loire|indre-loire|ici:touraine
41|Loir-et-Cher|loir-cher|ici:orleans ici:touraine
45|Loiret|loiret|ici:orleans`],
  cor: ['Corse', 'corse', 'corse', `
2A|Corse-du-Sud|corse-du-sud|ici:rcfm cni
2B|Haute-Corse|haute-corse|ici:rcfm cni`],
  ges: ['Grand Est', 'grand-est', 'grand-est', `
08|Ardennes|ardennes|ici:champagne-ardenne
10|Aube|aube|ici:champagne-ardenne
51|Marne|marne|ici:champagne-ardenne
52|Haute-Marne|haute-marne|ici:champagne-ardenne
54|Meurthe-et-Moselle|meurthe-et-moselle|estrepublicain:meurthe-et-moselle ici:sud-lorraine
55|Meuse|meuse|estrepublicain:meuse ici:lorraine-nord
57|Moselle|moselle|lorrain ici:lorraine-nord
67|Bas-Rhin|bas-rhin|dna ici:alsace bfm:alsace rue89s
68|Haut-Rhin|haut-rhin|alsace ici:alsace bfm:alsace
88|Vosges|vosges|vosges ici:sud-lorraine`],
  hdf: ['Hauts-de-France', 'hauts-de-france', 'hauts-de-france', `
02|Aisne|aisne|ici:picardie
59|Nord|nord-0|ici:nord bfm:grand-lille 20m:lille
60|Oise|oise|par:oise-60 ici:picardie
62|Pas-de-Calais|pas-calais|ici:nord bfm:grand-lille
80|Somme|somme|ici:picardie`],
  idf: ['Île-de-France', 'paris-ile-de-france', 'ile-de-france', `
75|Paris|paris|par:paris-75 bfm:paris 20m:paris ici:107-1
77|Seine-et-Marne|seine-et-marne|par:seine-et-marne-77 bfm:paris ici:107-1
78|Yvelines|yvelines|par:yvelines-78 bfm:paris ici:107-1
91|Essonne|essonne|par:essonne-91 bfm:paris ici:107-1
92|Hauts-de-Seine|hauts-de-seine|par:hauts-de-seine-92 bfm:paris ici:107-1
93|Seine-Saint-Denis|seine-saint-denis|par:seine-saint-denis-93 bfm:paris ici:107-1
94|Val-de-Marne|val-de-marne|par:val-de-marne-94 bfm:paris ici:107-1
95|Val-d'Oise|val-d-oise|par:val-d-oise-95 bfm:paris ici:107-1`],
  nor: ['Normandie', 'normandie', 'normandie', `
14|Calvados|calvados|ici:normandie-caen bfm:normandie
27|Eure|eure|ici:normandie-rouen bfm:normandie
50|Manche|manche|ici:cotentin bfm:normandie
61|Orne|orne|ici:normandie-caen bfm:normandie
76|Seine-Maritime|seine-maritime|ici:normandie-rouen bfm:normandie`],
  naq: ['Nouvelle-Aquitaine', 'nouvelle-aquitaine', 'nouvelle-aquitaine', `
16|Charente|charente|charentelibre so:charente
17|Charente-Maritime|charente-maritime|so:charente-maritime ici:la-rochelle
19|Corrèze|correze|ici:limousin
23|Creuse|creuse|ici:creuse
24|Dordogne|dordogne|so:dordogne ici:perigord
33|Gironde|gironde|so:gironde ici:gironde 20m:bordeaux
40|Landes|landes|so:landes ici:gascogne
47|Lot-et-Garonne|lot-et-garonne|so:lot-et-garonne
64|Pyrénées-Atlantiques|pyrenees-atlantiques|so:pyrenees-atlantiques ici:bearn ici:pays-basque
79|Deux-Sèvres|deux-sevres|ici:poitou
86|Vienne|vienne|ici:poitou
87|Haute-Vienne|haute-vienne|ici:limousin`],
  occ: ['Occitanie', 'occitanie', 'occitanie', `
09|Ariège|ariege|ladepeche*
11|Aude|aude|ind:aude ml:aude
12|Aveyron|aveyron|ml:aveyron ladepeche*
30|Gard|gard|ml:gard ici:gard-lozere
31|Haute-Garonne|haute-garonne|ici:toulouse 20m:toulouse ladepeche*
32|Gers|gers|so:gers ladepeche*
34|Hérault|herault|ml:herault ici:herault
46|Lot|lot|ladepeche*
48|Lozère|lozere|ml:lozere ici:gard-lozere
65|Hautes-Pyrénées|hautes-pyrenees|ici:bearn* ladepeche*
66|Pyrénées-Orientales|pyrenees-orientales|ind:pyrenees-orientales ici:roussillon
81|Tarn|tarn|ladepeche*
82|Tarn-et-Garonne|tarn-et-garonne|ladepeche*`],
  pdl: ['Pays de la Loire', 'pays-de-la-loire', 'pays-de-la-loire', `
44|Loire-Atlantique|loire-atlantique|ici:loire-ocean
49|Maine-et-Loire|maine-et-loire|ici:loire-ocean*
53|Mayenne|mayenne|ici:mayenne
72|Sarthe|sarthe|ici:maine
85|Vendée|vendee|ici:loire-ocean`],
  pac: ["Provence-Alpes-Côte d'Azur", 'provence-alpes-cote-d-azur', 'provence-alpes-cote-d-azur', `
04|Alpes-de-Haute-Provence|alpes-de-haute-provence|ici:provence*
05|Hautes-Alpes|hautes-alpes|ledauphine:hautes-alpes
06|Alpes-Maritimes|alpes-maritimes|nicematin ici:azur bfm:cote-d-azur 20m:nice
13|Bouches-du-Rhône|bouches-du-rhone|ici:provence bfm:marseille 20m:marseille
83|Var|var|bfm:var bfm:toulon ici:provence*
84|Vaucluse|vaucluse|ledauphine:vaucluse ici:vaucluse`],
};

// Outre-mer : région et département se confondent.
const OUTREMER = [
  ['971', 'Guadeloupe', 'America/Guadeloupe', 'la1:guadeloupe karib'],
  ['972', 'Martinique', 'America/Martinique', 'la1:martinique'],
  ['973', 'Guyane', 'America/Cayenne', 'la1:guyane guyaweb'],
  ['974', 'La Réunion', 'Indian/Reunion', 'la1:reunion zinfos imaz freedom clicanoo'],
  ['976', 'Mayotte', 'Indian/Mayotte', 'la1:mayotte mayotte'],
  ['975', 'Saint-Pierre-et-Miquelon', 'America/Miquelon', 'la1:saintpierremiquelon'],
  ['987', 'Polynésie française', 'Pacific/Tahiti', 'la1:polynesie'],
  ['988', 'Nouvelle-Calédonie', 'Pacific/Noumea', 'la1:nouvellecaledonie'],
];

const f3 = (chemin) => `https://france3-regions.franceinfo.fr/${chemin}/rss`;

export const REGIONS = {};
export const DEPARTEMENTS = {};
for (const [id, [nom, seg3, segActu, lignes]] of Object.entries(R)) {
  const deps = [];
  for (const l of lignes.trim().split('\n')) {
    const [code, nomDep, seg, srcs] = l.trim().split('|');
    deps.push(code);
    DEPARTEMENTS[code] = {
      nom: nomDep, region: id,
      flux: [
        // On ne garde que les articles rangés par France 3 dans ce département.
        { nom: 'France 3', url: f3(`${seg3}/${seg}`), lien: `/${seg}/` },
        // actu.fr indique le code INSEE de la commune dans l'adresse.
        { nom: 'actu.fr', url: `https://actu.fr/${segActu}/rss.xml`, insee: code },
        ...srcs.split(' ').map((c) => {
          // « * » : source qui couvre plusieurs départements → l'article doit citer celui-ci.
          const [n, u] = source(c.replace('*', ''));
          return { nom: n, url: u, cite: c.endsWith('*') };
        }),
      ],
    };
  }
  REGIONS[id] = {
    nom, departements: deps,
    flux: [{ nom: 'France 3', url: f3(seg3) }, { nom: 'actu.fr', url: `https://actu.fr/${segActu}/rss.xml` }],
  };
}
for (const [code, nom, fuseau, srcs] of OUTREMER) {
  const flux = srcs.split(' ').map((c) => { const [n, u] = source(c); return { nom: n, url: u }; });
  DEPARTEMENTS[code] = { nom, region: `om${code}`, fuseau, flux };
  REGIONS[`om${code}`] = { nom, fuseau, departements: [code], flux: [] };
}
