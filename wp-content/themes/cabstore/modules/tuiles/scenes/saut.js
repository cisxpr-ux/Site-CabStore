/* La console : un jeu de saut à nous. Un cube court tout seul, saute les plots et le trou, monte sur l'estrade, ramasse des gemmes. Tout revient au départ après huit secondes : la boucle ne se voit pas. */
(() => {
	const { pas, doux, pave, rond, fondu } = CabTrace;
	const DUREE = 8, TOUR = 600, VITESSE = TOUR / DUREE, SOL = 80, COTE = 20, CUBE = 48;
	const CREME = '#fff3d6', CORAIL = '#ff6b4a', MIEL = '#ffc145', MENTHE = '#a5f3d3';
	/* Le parcours, en distance : [ x, largeur, hauteur ]. */
	const PLOTS = [[112, 14, 13], [226, 13, 13], [239, 13, 20], [348, 96, 16]];
	const TROU = [500, 34];
	/* Les sauts : d'où, jusqu'où, de quelle hauteur à quelle hauteur, et l'élan. Un quart de tour chacun : le cube retombe toujours à plat. */
	const SAUTS = [[86, 152, 0, 0, 30], [200, 278, 0, 0, 38], [304, 368, 0, 16, 26], [446, 484, 16, 0, 5], [490, 552, 0, 0, 27]];
	const GEMMES = [[119, 42], [239, 50], [396, 28], [517, 39]];

	const boucle = (x) => ((x % TOUR) + TOUR) % TOUR;
	function etat(x) {
		const s = SAUTS.findIndex(([a, b]) => x >= a && x < b);
		if (s >= 0) { const [a, b, h0, h1, h] = SAUTS[s], p = (x - a) / (b - a); return { haut: h0 + (h1 - h0) * p + 4 * h * p * (1 - p), tour: p, saut: true }; }
		return { haut: x >= 368 && x < 446 ? 16 : 0, tour: 0, saut: false };
	}
	/* Un décor qui se répète : ce qui est loin glisse moins vite. Son pas divise ce qu'il parcourt en un tour. */
	const repeter = (l, glisse, pas, trace) => { for (let x = -(glisse % pas) - pas; x < l + pas; x += pas) trace(x); };

	function decor(c, l, x) {
		c.fillStyle = fondu(c, 0, 0, 0, SOL, ['#0d2b45', '#1c5f78', '#5fb0a6']);
		c.fillRect(0, 0, l, 100);
		/* Le soleil en tranches des vieux jeux. */
		rond(c, l * .7, 44, 23, MIEL);
		[46, 53, 60].forEach((y, n) => { c.fillStyle = ['#2f7785', '#38828b', '#418c91'][n]; const m = Math.sqrt(23 ** 2 - (y - 44) ** 2) + .4; c.fillRect(l * .7 - m, y, m * 2, 1.6 + n * .9); });
		repeter(l, x * .1, 60, (p) => { [[8, 12, 1.1], [27, 24, .8], [44, 8, .9]].forEach(([a, b, r]) => rond(c, p + a, b, r, 'rgb(255 243 214 / .7)')); });
		repeter(l, x * .25, 75, (p) => { c.fillStyle = '#1d6472'; c.beginPath(); c.ellipse(p + 20, SOL, 30, 24, 0, 3.14, 0); c.ellipse(p + 58, SOL, 24, 15, 0, 3.14, 0); c.fill(); });
		repeter(l, x * .5, 100, (p) => { [[4, 14, 26], [21, 12, 17], [62, 16, 21]].forEach(([a, b, h]) => pave(c, p + a, SOL - h, b, h + 4, 2.5, '#123f55')); });
	}
	function terrain(c, l, x) {
		const vers = (a) => { const p = boucle(a - x + CUBE + 100) - 100; return p; };
		c.fillStyle = '#0b2233'; c.fillRect(0, SOL, l, 21);
		c.fillStyle = CREME; c.fillRect(0, SOL, l, 2.6);
		repeter(l, x, 20, (p) => pave(c, p + 4, SOL + 9, 9, 3.4, 1.4, '#1c4a5e'));
		const t = vers(TROU[0]);
		c.fillStyle = '#04101a'; c.fillRect(t, SOL, TROU[1], 21);
		PLOTS.forEach(([a, large, h]) => {
			const p = vers(a);
			if (p > l) return;
			pave(c, p, SOL - h, large, h, 2.4, CORAIL);
			pave(c, p + 2, SOL - h + 2, large - 4, 3, 1.5, '#ffb199');
		});
		GEMMES.forEach(([a, h], n) => {
			const p = vers(a), pris = pas(CUBE - p, 0, 26);
			if (p > l + 6 || pris >= 1) return;
			if (pris > 0) { c.globalAlpha = 1 - pris; for (let i = 0; i < 6; i++) rond(c, p + Math.cos(i * 1.047) * (4 + pris * 12), SOL - h + Math.sin(i * 1.047) * (4 + pris * 12), 1.7, CREME); c.globalAlpha = 1; return; }
			c.save(); c.translate(p, SOL - h + Math.sin(x / TOUR * 6.2832 * 8 + n) * 1.5); c.rotate(Math.PI / 4); pave(c, -4.2, -4.2, 8.4, 8.4, 1.4, MENTHE); pave(c, -2.2, -2.2, 2.6, 2.6, .8, '#ffffff'); c.restore();
		});
	}
	function cube(c, x, y, tour, alpha, ecrase) {
		c.save();
		c.globalAlpha = alpha;
		c.translate(x, y - COTE / 2 * (1 - ecrase)); c.rotate(tour * Math.PI / 2); c.scale(1 + ecrase * .7, 1 - ecrase);
		pave(c, -COTE / 2, -COTE / 2, COTE, COTE, 5, CREME);
		pave(c, -COTE / 4, -COTE / 4, COTE / 2, COTE / 2, 2.4, CORAIL);
		c.restore();
	}

	CabScenes.saut = { fixe: 1.62, monter: () => (c, l, t) => {
		const x = (t % DUREE) * VITESSE, ici = etat(x);
		decor(c, l, x);
		terrain(c, l, x);
		/* Le cube laisse trois images de lui en l'air, et s'écrase un rien quand il retombe. */
		if (ici.saut) [18, 12, 6].forEach((d, n) => { const la = etat(boucle(x - d)); if (la.saut) cube(c, CUBE - d, SOL - la.haut, la.tour, .12 + n * .08, 0); });
		const tombe = SAUTS.map(([, b]) => x - b).filter((d) => d >= 0 && d < 16)[0];
		if (tombe !== undefined) { c.globalAlpha = 1 - tombe / 16; [-1, 1].forEach((sens) => [4, 9].forEach((d) => rond(c, CUBE - tombe + sens * (9 + d * tombe / 14), SOL - ici.haut - 1.5 - d * .3 * tombe / 16, 1.8, CREME))); c.globalAlpha = 1; }
		cube(c, CUBE, SOL - ici.haut, ici.tour, 1, tombe === undefined ? 0 : .16 * (1 - doux(tombe / 16)));
	} };
})();
