/*
 * Les yeux d'Ory sautent au moins deux fois, le temps que l'accueil soit là ; puis la page se déchire du milieu vers le haut et vers le bas. Rien d'un papier : une fente en escalier, dont les bords se changent en caractères avant de disparaître.
 * Une rangée de cases à la fois : à gauche et à droite de la fente, un rectangle plein ; sur ses bords, les caractères. Rien n'est gardé après.
 */
(() => {
	const zone = document.querySelector('.ouverture'), racine = document.documentElement;
	if (!zone) return;
	if (!racine.classList.contains('s-ouvre')) { zone.remove(); return; }
	try { sessionStorage.setItem('cab-ouvert', '1'); } catch { /* navigation privée : elle se rejouera */ }
	const PATIENCE = 2600, DUREE = 850, SIGNES = '01<>/{}[]=+*#%&CAB', yeux = zone.querySelector('.ouverture__yeux');
	for (const g of ['wheel', 'touchmove']) zone.addEventListener(g, (e) => e.preventDefault(), { passive: false });

	const pret = Promise.race([new Promise((ok) => { document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true }); }), new Promise((ok) => { setTimeout(ok, PATIENCE); })]);
	/* Ils ne s'arrêtent jamais en l'air : la page cède à la fin d'un saut. */
	let sauts = 0, la = false;
	pret.then(() => { la = true; });
	yeux.addEventListener('animationiteration', function voir(e) {
		if (e.target !== yeux || ++sauts < 2 || !la) return;
		yeux.removeEventListener('animationiteration', voir);
		dechirer();
	});

	function dechirer() {
		const toile = zone.querySelector('canvas'), c = toile.getContext('2d'), L = innerWidth, H = innerHeight, fin = Math.min(devicePixelRatio, 2), pas = L < 861 ? 13 : 17, rangs = Math.ceil(H / pas), page = document.createElement('i');
		/* Les couleurs, telles que le navigateur les calcule. */
		zone.append(page); const lire = (n) => { page.style.color = `var(${n})`; return getComputedStyle(page).color; }, fond = lire('--page'), code = lire('--code'); page.remove();
		toile.width = L * fin; toile.height = H * fin; c.scale(fin, fin); c.font = `500 ${pas * .82}px ui-monospace, Menlo, Consolas, monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
		/* La fente : une marche de quelques cases à chaque rangée, un peu penchée. */
		const fente = []; let x = L / 2 + H * .09; for (let r = 0; r < rangs; r += 1) { fente.push(x); x += -.18 * pas + (Math.random() < .42 ? (Math.random() < .5 ? -1 : 1) * pas * Math.ceil(Math.random() * 3) : 0); }
		const decale = L / 2 - fente[rangs >> 1], bord = fente.map(() => Math.random());
		const peindre = (k) => {
			c.clearRect(0, 0, L, H);
			for (let r = 0; r < rangs; r += 1) {
				const y = r * pas, loin = Math.abs(r / rangs - .5) * 2, t = Math.min(1, Math.max(0, (k - loin * .34) / .66)), ouvert = t * t * (L * .5 + 14 * pas) * (1 + bord[r] * .12), centre = Math.round((fente[r] + decale) / pas) * pas;
				/* À trois cases du vide, la page n'est plus que du code. */
				for (const cote of [-1, 1]) {
					const large = t ? (3 + Math.floor(bord[r] * 5)) * pas : 0, b = centre + cote * Math.round(ouvert / pas) * pas, plein = b + cote * large;
					c.fillStyle = fond;
					if (cote < 0) c.fillRect(0, y, Math.max(0, plein), pas + .5); else c.fillRect(plein, y, Math.max(0, L - plein), pas + .5);
					for (let q = 0; q < large; q += pas) {
						const place = b + cote * (q + pas / 2), part = q / large; if (place < -pas || place > L + pas) continue;
						if (Math.random() < part + .15) { c.fillStyle = fond; c.fillRect(place - pas / 2, y, pas + .5, pas + .5); }
						c.fillStyle = code; if (Math.random() > part * .5) c.fillText(SIGNES[Math.floor(Math.random() * SIGNES.length)], place, y + pas / 2);
					}
				}
			}
		};
		peindre(0); zone.classList.add('se-dechire');
		const debut = performance.now();
		requestAnimationFrame(function tour(t) {
			const k = Math.min(1, Math.max(0, (t - debut) / DUREE));
			peindre(k);
			if (k < 1) requestAnimationFrame(tour); else { zone.remove(); racine.classList.remove('s-ouvre'); }
		});
	}
})();
