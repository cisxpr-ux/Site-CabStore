/* La tablette : un coucher de soleil qui se peint, coup de pinceau après coup de pinceau. Fini, il reste un moment ; puis les premiers coups, larges, le recouvrent. */
(() => {
	const REPOS = 4, PAUSE = .05, VITESSE = 170;
	/* Un hasard toujours le même : la toile se repeint à l'identique après un changement de taille. */
	const hasard = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
	/* Un coup : sa couleur, sa largeur, les points où passe le pinceau (68 de large, 100 de haut). */
	const COUPS = [
		['#17345f', 17, -4, 6, 30, 3, 74, 8], ['#1f4a7d', 15, 74, 17, 40, 21, -5, 15], ['#2f6f9f', 13, -5, 27, 30, 24, 74, 29],
		['#5fa3b5', 11, 74, 37, 35, 34, -5, 38], ['#f3b58a', 11, -5, 46, 32, 44, 74, 47], ['#f58c5f', 10, 74, 54, 30, 53, -5, 55],
		['#e2603f', 8, -5, 60, 40, 60, 74, 60],
		['#123f55', 13, 74, 69, 30, 68, -5, 70], ['#0f5560', 13, -5, 80, 34, 78, 74, 81], ['#0c3a48', 16, 74, 93, 30, 92, -5, 94],
		['#7fc0c4', 4, 4, 14, 16, 11, 30, 14], ['#f8d2b0', 4, 8, 33, 22, 30, 36, 33], ['#f8d2b0', 3.4, 50, 20, 58, 18, 70, 21], ['#ffc9a0', 3, -2, 41, 10, 40, 20, 42],
		['#ffd56b', 8, 42, 40, 49, 44, 48, 52, 40, 54, 34, 48, 38, 41, 44, 42, 45, 48, 40, 48],
		['#fff0b8', 4, 38, 43, 43, 43, 44, 47],
		['#ffcf6b', 3.6, 32, 65, 42, 64.5, 51, 65], ['#ff9a55', 3.4, 48, 70, 40, 69.5, 34, 70], ['#ffcf6b', 3.2, 36, 75, 42, 74.6, 47, 75], ['#ff9a55', 3, 45, 80, 41, 79.6, 38, 80],
		['#2d8b8c', 3, 4, 72, 14, 71, 24, 72], ['#2d8b8c', 3, 66, 76, 58, 75, 52, 76], ['#2d8b8c', 2.8, 10, 79, 18, 78, 26, 79],
		['#0e3b2b', 13, -5, 86, 14, 86, 34, 95, 48, 104], ['#1d6b43', 6, -4, 81, 12, 81, 30, 89], ['#4fa35a', 3, -2, 79, 10, 79, 22, 83],
		['#e8452f', 4.4, 7, 88, 8.5, 87], ['#ffb347', 4, 15, 93, 16.5, 92], ['#e8452f', 4.4, 23, 95, 24.5, 94], ['#fff0d8', 3.4, 4, 95, 5.4, 94.4], ['#ff8a5c', 3.6, 15.5, 86, 16.8, 85.4],
	];
	/* Une couleur tirée vers le blanc ou vers la nuit. */
	const teinter = (hex, vers, part) => `rgb(${[1, 3, 5].map((i, n) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - part) + vers[n] * part)).join(' ')})`;
	/* Chaque coup découpé en petits pas, avec l'heure de chacun. Un poil suit sa propre ligne, à côté de celle du pinceau ; il part et s'arrête un peu avant ou après les autres : le bout d'un coup est rond et inégal. */
	const pas = [];
	let heure = REPOS;
	COUPS.forEach(([couleur, large, ...p], n) => {
		const points = [], ligne = [], poils = Math.max(4, Math.round(large / 1.1));
		for (let i = 0; i < p.length; i += 2) points.push([p[i], p[i + 1]]);
		if (points.length === 2) points.splice(1, 0, [0, 1].map((k) => (points[0][k] + points[1][k]) / 2));
		const milieu = (a, b) => [0, 1].map((k) => (a[k] + b[k]) / 2);
		/* Des courbes qui passent par le milieu de chaque segment : aucun angle. */
		for (let i = 1; i < points.length - 1; i++) {
			const a = i === 1 ? points[0] : milieu(points[i - 1], points[i]), z = i === points.length - 2 ? points[i + 1] : milieu(points[i], points[i + 1]);
			for (let f = i === 1 ? 0 : 1; f <= 8; f++) { const q = f / 8, r = 1 - q; ligne.push([0, 1].map((k) => r * r * a[k] + 2 * r * q * points[i][k] + q * q * z[k])); }
		}
		const dernier = ligne.length - 1;
		const brins = Array.from({ length: poils + 1 }, (_, j) => {
			const f = j / poils - .5, h = hasard(n * 31 + j * 3), bout = large * (.34 * Math.sqrt(1 - 4 * f * f) + .1 * h);
			const trace = ligne.map(([x, y], i) => {
				const a = ligne[Math.max(0, i - 1)], b = ligne[Math.min(dernier, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
				const loin = i === 0 ? -bout : i === dernier ? bout : 0;
				return [x - u[1] * f * large * .92 + u[0] * loin, y + u[0] * f * large * .92 + u[1] * loin];
			});
			/* L'arête de lumière d'un côté, le creux de l'autre, et des poils plus clairs ou plus sombres entre les deux. */
			const veine = j === 0 || h > .7 ? teinter(couleur, [255, 255, 255], .1 + h * .12) : j === poils || h < .32 ? teinter(couleur, [0, 14, 26], .24 - h * .3) : null;
			return { trace, veine };
		});
		for (let i = 1; i <= dernier; i++) {
			heure += Math.hypot(ligne[i][0] - ligne[i - 1][0], ligne[i][1] - ligne[i - 1][1]) / (large < 6 ? 80 : VITESSE);
			pas.push({ couleur, brins, i, epais: large / poils, heure });
		}
		heure += PAUSE;
	});
	const DUREE = heure;

	/* Un pas de pinceau : la pâte d'abord, puis ses veines, reprises un peu en arrière pour qu'aucun raccord ne se voie. */
	function poser(c, { couleur, brins, i, epais }) {
		c.lineCap = 'round';
		for (const veines of [false, true]) brins.forEach(({ trace, veine }) => {
			if (veines && !veine) return;
			const avant = trace[Math.max(0, i - (veines ? 2 : 1))];
			c.beginPath(); c.moveTo(...avant); c.lineTo(...trace[i - 1]); c.lineTo(...trace[i]);
			c.lineWidth = epais * (veines ? .75 : 1.6);
			c.strokeStyle = veines ? veine : couleur;
			c.stroke();
		});
	}

	CabScenes.peinture = { fixe: 0, monter: () => {
		const toile = document.createElement('canvas'), dessin = toile.getContext('2d');
		let faits = 0;
		return (c, l, t, k) => {
			const large = Math.ceil(l * k), haut = Math.ceil(100 * k);
			const tour = Math.floor(t / DUREE), s = t % DUREE, rang = pas.findIndex((p) => p.heure > s), voulus = tour * pas.length + (rang < 0 ? pas.length : rang);
			/* Une toile neuve porte d'abord le tableau fini, puis reprend le tour où il en est : jamais d'écran vide. */
			if (toile.width !== large || toile.height !== haut) {
				Object.assign(toile, { width: large, height: haut });
				dessin.scale(large / 68, haut / 100);
				faits = (tour - 1) * pas.length;
			}
			for (; faits < voulus; faits++) poser(dessin, pas[(faits + pas.length) % pas.length]);
			c.drawImage(toile, 0, 0, l, 100);
		};
	} };
})();
