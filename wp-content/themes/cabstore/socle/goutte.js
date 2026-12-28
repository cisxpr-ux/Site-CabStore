/*
 * La goutte : dans une rangée d'onglets ou de choix, le fond de celui qui est pris coule de l'un à l'autre (Clément, 28/12/2026, 2 h 22 : « l'animation de goutte d'eau, sur tous nos slides »).
 * Le bord qui part devant est vif, celui qui suit traîne : entre les deux elle s'étire, s'amincit et s'arrondit, dépasse un peu, puis se pose.
 * Un rail (.rail), des touches (.touches) ou <div data-goutte> : rien d'autre à faire, même pour une rangée née plus tard. Redessinée au même endroit, elle repart d'où elle était. Plusieurs choix à la fois : pas de goutte.
 */
(() => {
const QUOI = '[data-goutte], .rail, .touches', ETATS = ['aria-selected', 'aria-pressed', 'aria-checked', 'aria-current'], vues = new Map();
window.CabGoutte = (groupe) => {
	const calme = matchMedia('(prefers-reduced-motion: reduce)'), goutte = Object.assign(document.createElement('i'), { className: 'goutte', ariaHidden: 'true' });
	/* Ses quatre bords, chacun son ressort. */
	const bord = () => ({ x: 0, v: 0, vers: 0, k: 300 }), b = { gauche: bord(), droite: bord(), haut: bord(), bas: bord() };
	let image = 0, avant = 0, posee = false, rond = 5;
	const est = (e) => ETATS.some((a) => !['false', null].includes(e.getAttribute(a)));
	const nom = groupe.getAttribute('aria-label') ?? groupe.className;
	function peindre() {
		const l = b.droite.x - b.gauche.x, h = b.bas.x - b.haut.x, large = b.droite.vers - b.gauche.vers || 1, etire = Math.max(0, l / large - 1), mince = 1 / (1 + etire * .55), haut = h * mince;
		goutte.style.width = `${Math.max(0, l)}px`; goutte.style.height = `${Math.max(0, haut)}px`;
		goutte.style.transform = `translate(${b.gauche.x}px, ${b.haut.x + (h - haut) / 2}px)`;
		goutte.style.borderRadius = `${rond + (haut / 2 - rond) * Math.min(1, etire * 2.2)}px`;
	}
	function pas(t) {
		const dt = Math.min(.032, (t - avant) / 1000 || .016); avant = t; let bouge = false;
		for (const e of Object.values(b)) {
			for (let r = dt; r > 0; r -= .004) { const p = Math.min(r, .004); e.v += (e.k * (e.vers - e.x) - 2 * Math.sqrt(e.k) * .74 * e.v) * p; e.x += e.v * p; }
			if (Math.abs(e.vers - e.x) < .1 && Math.abs(e.v) < 4) { e.x = e.vers; e.v = 0; } else bouge = true;
		}
		peindre(); image = bouge ? requestAnimationFrame(pas) : 0;
	}
	function viser(anime = true) {
		const tous = [...groupe.children].filter((x) => x !== goutte && est(x)), e = tous.length === 1 ? tous[0] : null;
		goutte.hidden = !e; groupe.classList.toggle('a-goutte', Boolean(e));
		if (!e || !e.offsetWidth) { posee = false; return; }
		const vers = { gauche: e.offsetLeft, droite: e.offsetLeft + e.offsetWidth, haut: e.offsetTop, bas: e.offsetTop + e.offsetHeight }, sens = Math.sign(vers.gauche - b.gauche.vers), dessous = Math.sign(vers.haut - b.haut.vers);
		rond = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 5;
		b.gauche.k = sens > 0 ? 150 : 420; b.droite.k = sens > 0 ? 420 : 150; b.haut.k = dessous > 0 ? 150 : 420; b.bas.k = dessous > 0 ? 420 : 150;
		for (const n in b) { b[n].vers = vers[n]; if (!anime || !posee || calme.matches) { b[n].x = vers[n]; b[n].v = 0; } }
		posee = true; vues.set(nom, { ...vues.get(nom), la: vers });
		if (!image) { avant = performance.now(); image = requestAnimationFrame(pas); }
		if (!anime) peindre();
	}
	/* À la fin, jamais au début : qui compte les boutons par leur rang ne doit pas la compter (Clément, 28/12/2026, 11 h 53 : « De côté » allumait « De face »). */
	groupe.append(goutte);
	/* La même rangée vient d'être redessinée : la goutte part de son ancienne place. */
	const hier = vues.get(nom), suite = hier?.touche && performance.now() - hier.touche < 900;
	if (suite) { for (const n in b) { b[n].x = b[n].vers = hier.la[n]; } posee = true; }
	requestAnimationFrame(() => viser(Boolean(suite)));
	groupe.addEventListener('pointerdown', () => { const v = vues.get(nom); if (v) v.touche = performance.now(); }, true);
	new MutationObserver(() => viser()).observe(groupe, { subtree: true, attributes: true, attributeFilter: ETATS });
	new ResizeObserver(() => viser(false)).observe(groupe);
};
const naitre = () => document.querySelectorAll(QUOI).forEach((g) => { if (!g.goutte) { g.goutte = true; CabGoutte(g); } });
naitre();
new MutationObserver(naitre).observe(document.body, { childList: true, subtree: true });
})();
