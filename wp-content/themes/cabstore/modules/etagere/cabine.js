/*
 * Cabine, le système de l'écran : où l'on est, et ce que chaque geste y change. Rien d'affiché ici : croix.js, scene.js et etagere.js écoutent.
 *   const c = CabCabine(categories, { changer(quoi), partir(lien), regler(ligne, feuille) });
 *   categories : [{ id, nom, lignes: [{ id, nom, lien } ou { id, nom, feuilles: [{ objet } ou { choix }] }] }]
 * Quatre états, jamais un autre : « eveil » (il démarre) → « menu » (catégories et lignes) → « liste » (les lignes en travers, leurs feuilles en colonne) → « objet » (un appareil, seul).
 * Le menu est là, ou à un geste : menu() y ramène de partout, revenir() remonte d'un cran, et une ligne vidée sous nos pieds y ramène aussi.
 *   c.aller(dx, dy)     d'un cran sur un axe ; faux au bout : l'appelant peut laisser la page défiler
 *   c.viser({ cat, ligne, feuille })   droit sur une case, sans changer d'état
 *   c.entrer() ; c.revenir() ; c.menu() ; c.eveiller()
 *   c.remplacer(id, lignes)   une catégorie change (les favoris) ; vide, elle disparaît
 *   c.garder() ; c.rendre(garde)   la place, à retrouver en revenant sur la page
 * changer reçoit { avant, etat, dx, dy } : d'où l'on vient, et le sens du geste.
 */
window.CabCabine = (categories, { changer = () => {}, partir = () => {}, regler = () => {} } = {}) => {
	const borner = (v, n) => Math.max(0, Math.min(n - 1, v));
	const garnir = (liste) => liste.filter((l) => l.lien || l.feuilles?.length);
	const toutes = categories.map((c) => ({ ...c, lignes: garnir(c.lignes), rang: 0 }));
	/* Le rang où l'on en était dans une ligne la suit : revenir à un rayon rend l'appareil qu'on y regardait. */
	const rangs = new Map();
	let etat = 'eveil', la = toutes.find((c) => c.lignes.length).id;
	const cats = () => toutes.filter((c) => c.lignes.length), cat = () => toutes.find((c) => c.id === la), ligne = () => cat().lignes[cat().rang];
	const cle = (l = ligne()) => `${la}/${l.id}`, rang = (l = ligne()) => borner(rangs.get(cle(l)) ?? 0, l.feuilles?.length ?? 1);

	/* La seule porte d'un état à l'autre : une place qui n'a ni feuilles ni appareil n'est jamais une liste ni un objet, c'est le menu. */
	function passer(vers, dx = 0, dy = 0) {
		const avant = etat, tient = vers === 'liste' ? ligne().feuilles : vers === 'objet' ? ligne().feuilles?.[rang()].objet !== undefined : true;
		etat = tient ? vers : 'menu';
		changer({ avant, etat, dx, dy });
		return true;
	}
	/* En travers, dans une liste : les autres lignes de la catégorie qui ont des feuilles. */
	const voisines = () => cat().lignes.filter((l) => l.feuilles);
	function viser({ cat: c, ligne: l, feuille: f }) {
		const avant = [cats().indexOf(cat()), cat().rang, rang()];
		if (c !== undefined) la = cats()[borner(c, cats().length)].id;
		if (l !== undefined) cat().rang = borner(l, cat().lignes.length);
		if (f !== undefined && ligne().feuilles) rangs.set(cle(), borner(f, ligne().feuilles.length));
		const apres = [cats().indexOf(cat()), cat().rang, rang()], [dc, dl, df] = apres.map((v, i) => Math.sign(v - avant[i]));
		if (!dc && !dl && !df) return false;
		/* Le sens se lit sur l'axe où la case se trouve : une ligne est en colonne au menu, en travers dans la liste. */
		if (etat === 'menu' || etat === 'eveil') return passer(etat, dc, dc ? 0 : dl);
		return etat === 'liste' ? passer(etat, dl, dl ? 0 : df) : passer(etat, df || dl, 0);
	}
	const c = {
		get etat() { return etat; }, get cats() { return cats(); }, get cat() { return cat(); }, get ligne() { return ligne(); }, get voisines() { return voisines(); },
		get feuille() { return ligne().feuilles?.[rang()] ?? null; }, get rang() { return rang(); }, rangDe: rang,
		viser,
		aller(dx, dy) {
			if (etat === 'eveil') return c.eveiller();
			if (etat === 'menu') return viser(dx ? { cat: cats().indexOf(cat()) + dx } : { ligne: cat().rang + dy });
			if (etat === 'objet') return Boolean(dx) && viser({ feuille: rang() + dx });
			if (!dx) return viser({ feuille: rang() + dy });
			const autre = voisines()[voisines().indexOf(ligne()) + dx];
			return Boolean(autre) && viser({ ligne: cat().lignes.indexOf(autre) });
		},
		entrer() {
			if (etat === 'eveil') return c.eveiller();
			if (etat === 'menu') { if (!ligne().lien) return passer('liste'); partir(ligne().lien); return true; }
			const f = c.feuille;
			if (etat === 'liste' && f.objet !== undefined) return passer('objet');
			if (etat === 'liste') { regler(ligne(), f); return true; }
			return false;
		},
		revenir: () => (etat === 'menu' ? false : passer(etat === 'objet' ? 'liste' : 'menu')),
		menu: () => (etat === 'menu' ? false : passer('menu')),
		eveiller: () => (etat === 'eveil' ? passer('menu') : false),
		remplacer(id, lignes) {
			const une = toutes.find((t) => t.id === id), ici = une.id === la, tenue = ici ? ligne().id : null, montree = c.feuille?.objet;
			une.lignes = garnir(lignes);
			const meme = une.lignes.findIndex((l) => l.id === tenue);
			une.rang = borner(ici ? meme : une.rang, Math.max(1, une.lignes.length));
			if (!ici) { passer(etat); return; }
			if (!une.lignes.length) la = cats()[0].id;
			/* L'appareil qu'on tient reste en main tant qu'il est dans la liste ; parti, on revient au menu. */
			const n = meme < 0 || !ligne().feuilles ? -1 : ligne().feuilles.findIndex((f) => f.objet === montree);
			if (n >= 0) rangs.set(cle(), n);
			passer(etat === 'eveil' || etat === 'menu' || n >= 0 ? etat : 'menu');
		},
		garder: () => ({ la, rangs: [...rangs], lignes: Object.fromEntries(toutes.map((t) => [t.id, t.lignes[t.rang]?.id])) }),
		rendre(g) {
			if (!g?.lignes) return;
			for (const t of toutes) t.rang = Math.max(0, t.lignes.findIndex((l) => l.id === g.lignes[t.id]));
			for (const [k, v] of g.rangs ?? []) rangs.set(k, Number(v) || 0);
			if (cats().some((t) => t.id === g.la)) la = g.la;
			passer(etat);
		},
	};
	return c;
};
