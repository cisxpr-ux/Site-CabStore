/*
 * Les mots d'une zone. Ils viennent de son fichier de contenu (zones.json, « contenu ») : on lit ce fichier, et chaque mot retrouvé tel quel dans la zone peut s'écrire.
 * Ce qui n'y est pas ne s'écrit pas ici : un prix, un nom d'appareil se changent dans l'Espace vendeur.
 *   lire(z) → [{ fichier, chemin, depart, valeur, noeuds }]   ecrire(t, mots)   montrer(t, mots), sans enregistrer, pendant qu'on tape   appliquer(), la page au brouillon
 */
const RESERVES = new Set(['bloc', 'icone', 'image', 'page', 'cle', 'scene', 'dessin', 'mur', 'vers', 'fond', 'devis', 'motif', 'de', 'unite']);
export default function ({ plan: adresse, etat, zones }) {
	const net = (t) => t.replace(/[\s\u00a0\u202f]+/g, ' ').trim(), lus = new Map(), poses = new Map();
	const fichier = (nom) => { if (!lus.has(nom)) lus.set(nom, fetch(new URL(`../contenu/${nom}.json`, adresse)).then((r) => (r.ok ? r.json() : null)).catch(() => null)); return lus.get(nom); };
	const feuilles = function* (o, chemin = '') { if (typeof o === 'string') { if (net(o)) yield [chemin, o]; } else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!RESERVES.has(k)) yield* feuilles(v, `${chemin}/${k}`); };
	/** Où sont les mots d'une zone : le fichier, la branche qui est la sienne, et la clé sous laquelle ils se gardent. */
	async function branche(z) {
		const de = z.ajout ? zones.find((x) => x.cle === z.ajout) : z;
		if (!de?.contenu) return null;
		const nom = de.contenu.replace(/^contenu\/|\.json$/g, ''), donnees = await fichier(nom), cle = de.cle.slice(de.cle.indexOf('.') + 1);
		if (!donnees) return null;
		let racine = '';
		if (Array.isArray(donnees)) { const vus = {}; const i = donnees.findIndex((b) => { const n = (vus[b.bloc] = (vus[b.bloc] ?? 0) + 1); return cle === b.bloc + (n > 1 ? `-${n}` : ''); }); if (i < 0) return null; racine = `/${i}`; }
		else if (donnees[cle] && typeof donnees[cle] === 'object') racine = `/${cle}`;
		const la = racine ? donnees[racine.slice(1)] : donnees;
		return z.ajout ? { cle: `ajout/${z.cle}`, racine: '', la } : { cle: nom, racine, la };
	}
	const noeuds = (e) => { const l = [], m = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest('script, style, template, .zones-toile, .zones-livre, [aria-hidden=true]') ? NodeFilter.FILTER_REJECT : net(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)); while (m.nextNode()) l.push(m.currentNode); return l; };
	async function lire(z) {
		const b = await branche(z), e = document.querySelector(z.ou);
		if (!b || !e) return [];
		const par = new Map(); for (const n of noeuds(e)) { const t = net(n.data); par.set(t, [...(par.get(t) ?? []), n]); }
		const pris = new Map(), sortie = [];
		for (const [chemin, depart] of feuilles(b.la, b.racine)) {
			const cle = `${b.cle} ${chemin}`, valeur = etat.la.textes[b.cle]?.[chemin] ?? depart, montree = net(poses.get(cle) ?? etat.publie.textes[b.cle]?.[chemin] ?? depart), rang = pris.get(montree) ?? 0, trouves = par.get(montree) ?? [];
			pris.set(montree, rang + 1);
			/* Le même mot deux fois dans le fichier : chacun prend le sien, dans l'ordre. Une seule fois, il les prend tous. */
			sortie.push({ zone: z, fichier: b.cle, chemin, cle, depart, valeur, noeuds: trouves, rang });
		}
		const combien = (t) => sortie.filter((x) => x.noeuds === t.noeuds).length;
		for (const t of sortie) t.siens = combien(t) > 1 ? t.noeuds.slice(t.rang, t.rang + 1) : t.noeuds;
		return sortie.filter((t) => t.siens.length).map(({ noeuds: _, siens, ...t }) => ({ ...t, noeuds: siens })).sort((x, y) => (x.noeuds[0].compareDocumentPosition(y.noeuds[0]) & 4 ? -1 : 1));
	}
	const montrer = (t, mots) => { for (const n of t.noeuds) n.data = n.data.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, a, z) => a + mots + z); poses.set(t.cle, mots); };
	return {
		lire, montrer,
		ecrire(t, mots) { const m = net(mots); if (!m || m === net(t.valeur)) return montrer(t, t.valeur); montrer(t, m); etat.changer((b) => { const f = (b.textes[t.fichier] ??= {}); if (m === net(t.depart)) delete f[t.chemin]; else f[t.chemin] = m; }); },
		/* Seulement les zones de la page dont un mot a bougé, dans un sens ou dans l'autre. */
		async appliquer(ici) { const touches = new Set([...Object.keys(etat.la.textes), ...Object.keys(etat.publie.textes), ...[...poses.keys()].map((c) => c.split(' ')[0])]); for (const z of ici) { const b = await branche(z); if (b && touches.has(b.cle)) for (const t of await lire(z)) montrer(t, t.valeur); } },
	};
}
