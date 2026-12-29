/*
 * Le geste de l'ordinateur, en direct : son écran montre le nom de la maison, il se met droit de face et se ferme ; en remontant, le capot se relève, puis il reprend sa pose (Clément, 27/12/2026, 1 h 58 : « comme un vrai ordinateur, hyper fluide »).
 *   const geste = CabGeste(toile, fixe, apres)     apres : la promesse à attendre avant de charger la 3D (SEA est née) ; fixe : l'image du repos, avec ses cartes ; elle reste tant que la 3D n'est pas prête, et partout où il n'y a pas de WebGL
 *   geste.vivre(dt, ferme)                  le fait avancer vers fermé ou ouvert ; dit s'il bouge encore ; dt infini : il y est
 *   geste.repos                             vrai : ouvert, dans sa pose de départ
 *   geste.clos                              vrai : son capot est presque rabattu
 *   geste.monter(y, e)                      le déplacer de y pixels, à l'échelle e : fermé, il laisse la place aux cartes
 *   geste.montrer(parti, nuit)              parti : ses cartes l'ont quitté ; nuit : de 0, l'écran violet, à 1, le nom de la maison
 * Chaque charnière est un ressort qui suit une main : la main va d'un pas égal, le ressort lui donne le poids. Interrompu, il garde son élan. Rien n'est dessiné tant que rien ne bouge.
 */
window.CabGeste = (toile, fixe, apres) => {
	/* La main : combien de temps elle met ; raide et mou : le ressort. Fermer se pose sans rebond ; relevé, le capot dépasse un peu son point d'arrêt et revient. */
	const FERMER = { temps: .8, raide: 10, mou: 1 }, OUVRIR = { temps: .8, raide: 9, mou: .74 }, TOURNER = { temps: .85, raide: 8, mou: 1 };
	const capot = { main: 0, x: 0, v: 0 }, pivot = { main: 0, x: 0, v: 0 }, borner = (v, a, b) => Math.min(b, Math.max(a, v));
	let mac = null, vu = '', parti = false, nuit = 0;

	function avancer(c, but, { temps, raide, mou }, dt) {
		if (dt === Infinity) { Object.assign(c, { main: but, x: but, v: 0 }); return false; }
		if (c.main === but && c.x === but) return false;
		for (let reste = dt; reste > 0; reste -= 1 / 240) {
			const p = Math.min(reste, 1 / 240);
			c.main += borner(but - c.main, -p / temps, p / temps);
			c.v += (raide * raide * (c.main - c.x) - 2 * mou * raide * c.v) * p;
			c.x += c.v * p;
		}
		if (c.main === but && Math.abs(c.x - but) < .0004 && Math.abs(c.v) < .004) { c.x = but; c.v = 0; }
		return true;
	}
	async function charger() {
		for (const src of JSON.parse(toile.dataset.pieces)) await CabApporter(src);
		const pomme = new Image();
		pomme.src = toile.dataset.pomme;
		await Promise.all([pomme.decode(), document.fonts.load('96px Pacifico')]);
		const rendu = new THREE.WebGLRenderer({ canvas: toile, alpha: true, antialias: true }), neuf = CabMac(rendu, toile, pomme);
		const tailler = () => { rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); rendu.setSize(toile.parentNode.offsetWidth, toile.parentNode.offsetHeight, false); vu = ''; peindre(); };
		neuf.montrer(0); neuf.poser(0, 0);
		await neuf.preparer();
		mac = neuf;
		new ResizeObserver(tailler).observe(toile.parentNode);
	}
	function peindre() {
		toile.hidden = !parti || !mac;
		fixe.style.visibility = toile.hidden ? '' : 'hidden';
		const fait = `${nuit.toFixed(2)} ${pivot.x.toFixed(5)} ${capot.x.toFixed(5)}`;
		if (toile.hidden || fait === vu) return;
		vu = fait;
		mac.montrer(nuit); mac.poser(pivot.x, capot.x); mac.dessiner();
	}
	apres.then(() => (window.requestIdleCallback ?? ((f) => setTimeout(f, 300)))(() => charger().catch(() => {}), { timeout: 600 }));
	return {
		/* Il se met de face avant de se fermer ; il se relève avant de reprendre sa pose. */
		vivre(dt, ferme) {
			const net = dt === Infinity, a = avancer(pivot, ferme || (!net && capot.x > .5) ? 1 : 0, TOURNER, dt), b = avancer(capot, ferme && (net || pivot.x > .55) ? 1 : 0, ferme ? FERMER : OUVRIR, dt);
			return a || b || (ferme ? capot.x < 1 : pivot.x > 0);
		},
		get clos() { return capot.x > .6; },
		monter(y, e) { toile.style.transform = fixe.style.transform = y || e !== 1 ? `translateY(${y.toFixed(1)}px) scale(${e.toFixed(4)})` : ''; },
		get repos() { return pivot.x === 0 && capot.x === 0; },
		montrer(...quoi) { [parti, nuit] = quoi; peindre(); },
	};
};
