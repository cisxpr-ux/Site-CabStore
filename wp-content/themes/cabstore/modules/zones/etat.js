/*
 * Le brouillon : tout ce qu'on change à la main, avant de l'enregistrer. { pages: { accueil: { ordre, caches, ajouts } }, textes: { accueil: { "/heros/titre": "…" } } }
 *   changer(faire)   une étape de plus : faire(brouillon) l'écrit ; annuler() et retablir() y reviennent
 *   suivre(faire)    prévenu à chaque changement
 *   enregistrer()    David : sur le site, pour tout le monde. Les autres : rien ne part, le brouillon reste sur leur appareil.
 * Le brouillon survit à une page rechargée ou quittée : il est gardé sur l'appareil jusqu'à ce qu'on l'enregistre ou qu'on le jette.
 */
const CLE = 'cab-zones';
export default function ({ route, jeton, choix = {} }) {
	const copier = (o) => JSON.parse(JSON.stringify(o)), objet = (o) => (o && !Array.isArray(o) ? o : {});
	const net = (o) => ({ pages: Object.fromEntries(Object.entries(objet(o?.pages)).map(([p, v]) => [p, { ordre: v.ordre ?? [], caches: v.caches ?? [], ajouts: objet(v.ajouts) }])), textes: copier(objet(o?.textes)) });
	let publie = net(choix), brouillon;
	try { brouillon = net(JSON.parse(localStorage.getItem(CLE)) ?? publie); } catch { brouillon = copier(publie); }
	const avant = [], apres = [], suiveurs = [];
	/* Une page remise comme au départ, un texte rendu à ses premiers mots : ils n'ont plus rien à garder. */
	const elaguer = () => {
		for (const [p, v] of Object.entries(brouillon.pages)) if (!v.ordre.length && !v.caches.length && !Object.keys(v.ajouts).length) delete brouillon.pages[p];
		for (const [f, v] of Object.entries(brouillon.textes)) if (!Object.keys(v).length) delete brouillon.textes[f];
	};
	const poser = () => {
		elaguer();
		try { if (modifie()) localStorage.setItem(CLE, JSON.stringify(brouillon)); else localStorage.removeItem(CLE); } catch { /* navigation privée */ }
		suiveurs.forEach((f) => f());
	};
	const trier = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, trier(o[k])])) : o);
	const modifie = () => JSON.stringify(trier(brouillon)) !== JSON.stringify(trier(publie));
	return {
		get la() { return brouillon; }, get publie() { return publie; }, get modifie() { return modifie(); }, get peut() { return Boolean(route); },
		get annulable() { return avant.length > 0; }, get retablissable() { return apres.length > 0; },
		page: (p) => (brouillon.pages[p] ??= { ordre: [], caches: [], ajouts: {} }),
		suivre: (f) => suiveurs.push(f),
		changer(faire) { avant.push(copier(brouillon)); apres.length = 0; faire(brouillon); poser(); },
		annuler() { if (avant.length) { apres.push(brouillon); brouillon = avant.pop(); poser(); } },
		retablir() { if (apres.length) { avant.push(brouillon); brouillon = apres.pop(); poser(); } },
		jeter() { this.changer(() => { brouillon = copier(publie); }); },
		async enregistrer() {
			const r = await fetch(route, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': jeton }, body: JSON.stringify(brouillon) }).catch(() => null);
			if (!r?.ok) return false;
			publie = net(await r.json()); brouillon = copier(publie); poser(); return true;
		},
	};
}
