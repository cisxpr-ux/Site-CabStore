/* L'ordinateur clair : une soie qui ondule, et « bonjour » qui s'écrit à la main, en Pacifico. Le mot reste, s'efface, puis se réécrit. */
(() => {
	const { pas, doux, fondu } = CabTrace;
	const DUREE = 9, ECRIT = 3.2;
	/* Le chemin de la plume, trait par trait, relevé sur le mot en corps 200 : l'origine est au début de la ligne d'écriture. Le point du j vient en dernier. */
	const O = [114, -48, 120, -68, 129, -80, 142, -84, 156, -78, 166, -60, 167, -38, 160, -20, 148, -12, 136, -11, 124, -17, 116, -30, 114, -50], SORTIE = [153, -76, 153, -62, 163, -48, 180, -47, 206, -48];
	const PLUME = [
		[53, -84, 60, -105, 72, -135, 75, -160, 72, -174, 63, -179, 52, -175, 42, -160, 32, -130, 26, -95, 24, -60, 26, -35, 33, -18, 48, -11, 64, -15, 75, -30, 79, -48, 71, -72, 57, -84, 57, -66, 70, -47, 90, -47, 114, -48],
		O, SORTIE,
		[219, -90, 212, -75, 208, -50, 207, -30, 209, -9],
		[209, -14, 213, -32, 225, -46, 237, -67, 250, -76, 264, -80, 263, -60, 259, -35, 258, -20, 265, -11, 285, -14, 304, -21],
		[315, -87, 309, -60, 305, -25, 301, 5, 294, 35, 282, 65, 270, 79, 258, 80, 249, 72, 250, 53, 262, 33, 280, 16, 305, -3, 324, -16, 338, -27, 354, -36],
		...[O, SORTIE].map((p) => p.map((n, i) => (i % 2 ? n : n + 240))),
		[458, -87, 450, -65, 446, -35, 448, -20, 456, -15, 470, -21, 482, -34, 495, -55, 504, -87, 496, -60, 490, -35, 492, -18, 500, -11, 513, -13, 528, -20, 540, -24],
		[553, -90, 544, -75, 540, -50, 540, -30, 541, -10],
		[541, -16, 546, -35, 557, -45, 566, -65, 578, -76, 594, -80, 598, -74, 594, -58, 598, -50, 604, -52],
		[310, -123, 320, -123],
	];
	const CORPS = 200, LARGE = 616, longueur = (p) => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };
	const longueurs = PLUME.map(longueur), total = longueurs.reduce((a, b) => a + b);

	function plume(c, part) {
		let reste = part * total;
		c.lineWidth = 31; c.lineCap = c.lineJoin = 'round';
		PLUME.forEach((p, n) => {
			if (reste <= 0) return;
			c.beginPath(); c.moveTo(p[0], p[1]);
			for (let i = 2, r = reste; i < p.length && r > 0; i += 2) {
				const d = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), f = Math.min(1, r / d);
				c.lineTo(p[i - 2] + (p[i] - p[i - 2]) * f, p[i - 1] + (p[i + 1] - p[i - 1]) * f);
				r -= d;
			}
			c.stroke();
			reste -= longueurs[n];
		});
	}

	/* La soie : des plis l'un devant l'autre, chacun clair sur sa crête et profond dans son creux. */
	const PLIS = [
		{ y: 22, a: 13, n: 1.1, v: .32, tons: ['#4f9bc4', '#1d5b8f', '#123a6b'] },
		{ y: 44, a: 15, n: .9, v: -.26, tons: ['#f5ad78', '#e07a50', '#9c3f35'] },
		{ y: 63, a: 12, n: 1.3, v: .3, tons: ['#f7815a', '#c2412f', '#6d1f2e'] },
		{ y: 82, a: 10, n: 1, v: -.35, tons: ['#3f7fb0', '#173f70', '#0c2146'] },
	];
	/* Elle se glisse sous le mot : le pli de devant se pose donc le premier, le fond en dernier. */
	function soie(c, l, t) {
		for (let n = PLIS.length - 1; n >= 0; n--) {
			const p = PLIS[n], y = (x) => p.y + p.a * Math.sin(x / l * p.n * 6.28 + t * p.v + n * 1.7) + p.a * .35 * Math.sin(x / l * 9 - t * p.v * 1.6 + n);
			c.beginPath(); c.moveTo(0, 101);
			for (let x = 0; x <= l + 3; x += 3) c.lineTo(x, y(x));
			c.lineTo(l + 3, 101);
			c.fillStyle = fondu(c, l * .45, p.y - p.a, l * .55, p.y + 34, p.tons);
			c.fill();
		}
		c.fillStyle = fondu(c, 0, 0, l, 40, ['#0e2a55', '#2b6ea5', '#0f2f5e']);
		c.fillRect(0, 0, l, 100);
	}

	CabScenes.bonjour = { fixe: 5, monter: () => (c, l, t) => {
		const s = t % DUREE, echelle = l * .74 / LARGE;
		/* Le mot d'abord, seulement là où la plume est passée ; la soie ensuite. */
		c.save();
		c.translate(l * .13, 56);
		c.scale(echelle, echelle);
		const ecrit = doux(pas(s, .3, .3 + ECRIT));
		if (ecrit < 1) { plume(c, ecrit); c.globalCompositeOperation = 'source-in'; }
		c.globalAlpha = 1 - doux(pas(s, DUREE - .9, DUREE - .1));
		c.font = `${CORPS}px Pacifico`;
		c.fillStyle = '#fffaf0';
		c.fillText('bonjour', 0, 0);
		c.restore();
		c.globalCompositeOperation = 'destination-over';
		soie(c, l, t);
	} };
})();
