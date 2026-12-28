/*
 * Les écrans allumés des photos : une toile par écran, posée au pixel près sur le noir de l'appareil, coins arrondis compris.
 * Où est chaque écran dans sa photo : contenu/ecrans.json. Ce qu'on y voit : un fichier par scène dans scenes/, qui se range ici dans CabScenes :
 *   CabScenes.nom = { fixe, monter }   fixe : la seconde montrée à qui refuse les animations
 *   monter() rend peindre( c, l, t, k )   100 unités de haut, l de large ; t : secondes jouées ; k : pixels réels par unité
 * Une horloge pour tous, à 30 images par seconde : une scène n'avance que si sa tuile se voit.
 */
window.CabScenes = window.CabScenes || {};

/* Les gestes communs aux scènes. pas : où en est t entre a et b, de 0 à 1. doux : part et arrive lentement. */
window.CabTrace = {
	pas: (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))),
	doux: (p) => p * p * (3 - 2 * p),
	pave: (c, x, y, l, h, r, couleur) => { c.fillStyle = couleur; c.beginPath(); c.roundRect(x, y, l, h, Math.min(r, l / 2, h / 2)); c.fill(); },
	rond: (c, x, y, r, couleur) => { c.fillStyle = couleur; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
	fondu: (c, x0, y0, x1, y1, couleurs) => { const f = c.createLinearGradient(x0, y0, x1, y1); couleurs.forEach((n, i) => f.addColorStop(i / (couleurs.length - 1), n)); return f; },
};

(() => {
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const tuiles = [];
	let image = 0, avant = 0;

	/* La photo couvre la tuile, calée comme le dit son object-position : où tombe un point donné en parts de la photo. */
	function cadrage(photo) {
		const { width, height } = photo.getBoundingClientRect(), echelle = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
		const l = photo.naturalWidth * echelle, h = photo.naturalHeight * echelle;
		const [px, py] = getComputedStyle(photo).objectPosition.split(' ').map((n) => parseFloat(n) / 100);
		return ([x, y]) => [(width - l) * px + x * l, (height - h) * py + y * h];
	}

	/* Un écran est un parallélogramme : son origine, son bord du haut et son bord de gauche, moyennés sur les quatre coins (dans le sens des aiguilles, depuis le haut à gauche).
	   La toile est le rectangle qui l'entoure, calé sur les pixels de l'appareil : le dessin se fait déjà penché, rien n'est étiré après coup. */
	function poser(ecran, photo) {
		const net = Math.min(2, devicePixelRatio || 1), coins = ecran.coins.map(cadrage(photo)), boite = photo.getBoundingClientRect();
		const [hg, hd, bd, bg] = coins, moitie = (a, b, c, d) => [0, 1].map((i) => (b[i] - a[i] + d[i] - c[i]) / 2);
		const u = moitie(hg, hd, bg, bd), v = moitie(hg, bg, hd, bd), centre = [0, 1].map((i) => coins.reduce((s, p) => s + p[i], 0) / 4);
		const bords = [0, 1].map((i) => (Math.abs(u[i]) + Math.abs(v[i])) / 2);
		const [x, y] = [0, 1].map((i) => { const coin = [boite.left, boite.top][i]; return Math.floor((centre[i] - bords[i] + coin) * net) / net - coin; });
		const [l, h] = [0, 1].map((i) => Math.ceil(bords[i] * 2 * net) + 2);
		const { toile } = ecran;
		Object.assign(toile, { width: l, height: h });
		Object.assign(toile.style, { left: `${x}px`, top: `${y}px`, width: `${l / net}px`, height: `${h / net}px` });
		ecran.large = 100 * (ecran.proportion || Math.hypot(...u) / Math.hypot(...v));
		ecran.repere = [u[0] / ecran.large, u[1] / ecran.large, v[0] / 100, v[1] / 100, centre[0] - (u[0] + v[0]) / 2 - x, centre[1] - (u[1] + v[1]) / 2 - y].map((n) => n * net);
		ecran.k = Math.hypot(...v) * net / 100;
		peindre(ecran);
	}

	function peindre(ecran) {
		const { c, large, repere, k } = ecran;
		c.reset();
		c.setTransform(...repere);
		c.beginPath();
		c.roundRect(0, 0, large, 100, ecran.arrondi * large);
		c.clip();
		ecran.peindre(c, large, calme.matches ? ecran.fixe : ecran.temps, k);
	}

	/* La photo peut changer de cadrage avec la largeur de la page (cab_image_double) : on prend les écrans de celle qui est montrée. */
	function mesurer(tuile) {
		const { photo } = tuile, nom = Object.keys(tuile.photos).find((n) => photo.currentSrc.includes(`/${n}.webp`));
		if (!photo.complete || !photo.naturalWidth || !photo.offsetWidth || !nom) return;
		if (nom !== tuile.nom) {
			tuile.ecrans.forEach((e) => e.toile.remove());
			tuile.nom = nom;
			tuile.ecrans = tuile.photos[nom].map((e) => {
				const toile = document.createElement('canvas'), { fixe, monter } = CabScenes[e.scene];
				toile.setAttribute('aria-hidden', 'true');
				tuile.element.querySelector('h3, strong').before(toile);
				/* L'écran s'allume. */
				if (!calme.matches) toile.animate({ opacity: [0, 1] }, { duration: 700, easing: 'ease-out' });
				return { ...e, toile, c: toile.getContext('2d'), fixe, peindre: monter(), temps: 0 };
			});
		}
		tuile.ecrans.forEach((e) => poser(e, photo));
	}

	function jouer(maintenant) {
		image = 0;
		const vues = tuiles.filter((t) => t.visible);
		if (!vues.length || calme.matches) return;
		image = requestAnimationFrame(jouer);
		const passe = maintenant - avant;
		if (passe < 32) return;
		avant = maintenant;
		vues.forEach((t) => t.ecrans.forEach((e) => { e.temps += Math.min(passe, 100) / 1000; peindre(e); }));
	}
	/* Un onglet caché ne reçoit plus d'images du navigateur : l'horloge s'y arrête seule. */
	const reveiller = () => { image ||= requestAnimationFrame(jouer); };

	window.CabEcrans = (element) => {
		const tuile = { element, photo: element.querySelector('img'), photos: JSON.parse(element.dataset.ecrans), ecrans: [], visible: false };
		tuiles.push(tuile);
		tuile.photo.addEventListener('load', () => mesurer(tuile));
		new ResizeObserver(() => mesurer(tuile)).observe(element);
		new IntersectionObserver(([vu]) => { tuile.visible = vu.isIntersecting; reveiller(); }).observe(element);
	};
	calme.addEventListener('change', () => { tuiles.forEach((t) => t.ecrans.forEach(peindre)); reveiller(); });
})();
