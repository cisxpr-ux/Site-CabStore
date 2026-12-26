/* L'ordinateur sombre : un bureau à nous. La flèche touche un dessin, une fenêtre en sort et se remplit ; un second, une autre. Puis tout rentre, et recommence. */
(() => {
	const { pas, doux, pave, rond, fondu } = CabTrace;
	const DUREE = 12, FIN = 10.4;
	const ENCRE = '#17323a', CREME = '#fbf6ea', CORAIL = '#f2704a', MIEL = '#f6b84b', EAU = '#4aa7a0';
	/* La fenêtre dépasse un rien, puis se pose. */
	const ressort = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;

	const DESSINS = [
		(c, x, y) => rond(c, x, y, 5, CORAIL),
		(c, x, y) => pave(c, x - 4.7, y - 4.7, 9.4, 9.4, 2.4, MIEL),
		(c, x, y) => { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); pave(c, -4.2, -4.2, 8.4, 8.4, 1.6, EAU); c.restore(); },
	];
	const place = (n) => [14, 26 + n * 24];

	function fond(c, l, t) {
		c.fillStyle = fondu(c, 0, 0, l, 100, ['#0e2229', '#17464c', '#0f2a33']);
		c.fillRect(0, 0, l, 100);
		/* De grands pétales qui tournent lentement. */
		c.save();
		c.translate(l * .78, 78);
		for (let n = 0; n < 9; n++) {
			c.rotate(6.2832 / 9);
			c.save();
			c.rotate(Math.sin(t * 6.2832 / DUREE + n * .7) * .06);
			c.beginPath(); c.ellipse(0, -44, 17, 44, 0, 0, 7);
			c.fillStyle = n % 3 ? 'rgb(74 167 160 / .2)' : 'rgb(242 112 74 / .26)';
			c.fill();
			c.restore();
		}
		c.restore();
	}

	/* Une fenêtre grandit depuis son dessin. p : 0 rangée, 1 ouverte. */
	function fenetre(c, n, [x, y, l, h], p, contenu) {
		if (p <= 0) return;
		const [dx, dy] = place(n), e = ressort(p);
		c.save();
		c.globalAlpha = Math.min(1, p * 4);
		c.translate(dx + (x - dx) * e, dy + (y - dy) * e);
		c.scale(Math.max(.02, e), Math.max(.02, e));
		pave(c, 0, 0, l, h, 3, CREME);
		contenu(l, h);
		c.restore();
	}
	const COLONNES = [.38, .56, .46, .74, .92];
	const colonnes = (c, t) => (l, h) => {
		pave(c, 7, 7, 24, 3.6, 2, ENCRE);
		COLONNES.forEach((v, n) => {
			const large = (l - 14 - 4 * 4) / 5, haut = Math.max(1, (h - 24) * v * doux(pas(t, n * .14, n * .14 + .8)));
			pave(c, 7 + n * (large + 4), h - 7 - haut, large, haut, 1.6, n === 4 ? CORAIL : n % 2 ? MIEL : EAU);
		});
	};
	const LIGNES = [1, .86, .94, .55];
	const lettre = (c, t) => (l, h) => {
		rond(c, 13, 13, 6, MIEL);
		pave(c, 23, 11, (l - 34) * .7, 3.6, 2, ENCRE);
		LIGNES.forEach((v, n) => {
			const p = pas(t, .4 + n * .5, .9 + n * .5);
			if (p > 0) pave(c, 7, 26 + n * 7, Math.max(2, (l - 14) * v * p), 3, 1.5, n % 2 ? '#b9c6c2' : '#93a9a6');
		});
	};

	/* La flèche : arrondie, claire, cernée d'encre. */
	function fleche(c, x, y, appui) {
		c.save();
		c.translate(x, y); c.scale(1 - appui * .18, 1 - appui * .18);
		c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 12); c.lineTo(3.5, 9.2); c.lineTo(8.6, 9); c.closePath();
		c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = '#0b1a1f'; c.stroke();
		c.lineWidth = 1.2; c.strokeStyle = c.fillStyle = '#ffffff'; c.stroke(); c.fill();
		c.restore();
	}

	CabScenes.bureau = { fixe: 9.4, monter: () => (c, l, t) => {
		const s = t % DUREE, range = pas(s, FIN, FIN + .5), depart = [l * .62, 80];
		const touche = (quand) => Math.max(0, 1 - Math.abs(s - quand) / .16);
		const chemin = [[0, depart], [.5, depart], [1.4, place(0)], [2.2, place(0)], [3, [l * .5, 60]], [4.4, [l * .5, 60]], [5.3, place(2)], [6, place(2)], [7, depart], [DUREE, depart]];
		const i = chemin.findIndex(([quand]) => s < quand) - 1, [t0, a] = chemin[i], [t1, b] = chemin[i + 1], p = doux(pas(s, t0, t1));
		fond(c, l, t);
		DESSINS.forEach((dessin, n) => {
			const [x, y] = place(n), e = 1.25 * (1 - .22 * touche(n === 2 ? 5.5 : n ? -9 : 1.6));
			c.save(); c.translate(x, y); c.scale(e, e); dessin(c, 0, 0); c.restore();
		});
		fenetre(c, 0, [l * .2, 12, l * .44, 60], Math.min(pas(s, 1.65, 2.2), 1 - range), colonnes(c, s - 2));
		fenetre(c, 2, [l * .5, 29, l * .42, 57], Math.min(pas(s, 5.55, 6.1), 1 - range), lettre(c, s - 6));
		fleche(c, a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, touche(1.6) + touche(5.5));
	} };
})();
