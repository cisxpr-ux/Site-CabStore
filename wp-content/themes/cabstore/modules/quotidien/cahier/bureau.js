/*
 * Le bureau des Études prend vie (Clément, 26/12/2026, 21 h) : une main apporte le café, le pose, s'en va ; elle revient, ouvre le MacBook, et l'écran dit bonjour.
 *   const b = CabBureau(boite) ; await b.jouer()     une seule fois, à la première vue ; b.vivre(oui)     l'écran ne bat que si on le voit
 * Tout est fait des morceaux d'une même photo prise du dessus (outils/cahier/bureau.py), posés au pixel près : au départ, on ne voit que la photo. Le capot tourne vraiment autour de sa charnière.
 */
window.CabBureau = (boite) => {
	const trouver = (n) => boite.querySelector(`.bureau__${n}`), [porte, ombre, tasse, main, ouvre, capot, ecran] = ['porte', 'ombre', 'tasse', 'main', 'ouvre', 'capot', 'ecran'].map(trouver);
	const OUVERT = 119, rad = Math.PI / 180, doux = (k) => k * k * (3 - 2 * k), pause = (ms) => new Promise((f) => { setTimeout(f, ms); });
	const L = () => boite.offsetWidth, jouer = (el, pas, duree, courbe = 'ease-in-out') => el.animate(pas, { duration: duree, easing: courbe, fill: 'both' }).finished;
	const ici = (x, y = 0, suite = '') => ({ transform: `translate(${(x * L()).toFixed(1)}px, ${(y * L()).toFixed(1)}px) ${suite}` });
	let joue = null, vit = false, allume = 0, image = 0, avant = 0;

	/* L'écran : la même scène que l'ordinateur des rayons. Il est couché dans la photo : son haut est du côté du bord. */
	const p = ecran.getContext('2d'), scene = window.CabScenes?.bonjour?.monter();
	function peindre(t) {
		image = 0;
		if (t - avant > 31) {
			avant = t;
			const [l, h] = [ecran.width, ecran.height], k = l / 100;
			/* Chaque image repart d'une toile vide : la scène peint son mot, puis glisse la soie dessous. */
			p.reset();
			p.setTransform(0, -k, k, 0, 0, h);
			p.beginPath(); p.rect(0, 0, h / k, 100); p.clip();
			if (scene) scene(p, h / k, Math.max(0, t - allume) / 1000, k); else { p.fillStyle = '#5b34a8'; p.fillRect(0, 0, h / k, 100); }
		}
		if (vit) image = requestAnimationFrame(peindre);
	}
	const reveiller = () => { if (vit && allume && !image) image = requestAnimationFrame(peindre); };

	async function derouler() {
		await Promise.all([...boite.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode(); }));
		await pause(400);
		/* Le café arrive, un peu au-dessus de la table, et se pose. */
		for (const el of [porte, ombre]) el.style.visibility = 'visible';
		ombre.animate([{ ...ici(.5, -.14), opacity: .25 }, { ...ici(-.012, .03), opacity: .45, offset: .8 }, { ...ici(0), opacity: 1 }], { duration: 1700, easing: 'cubic-bezier(.3, .6, .3, 1)', fill: 'both' });
		await jouer(porte, [ici(.52, -.2, 'rotate(5deg) scale(1.08)'), { ...ici(.004, -.004, 'scale(1.05)'), offset: .8 }, ici(0)], 1700, 'cubic-bezier(.3, .6, .3, 1)');
		await pause(260);
		await jouer(main, [ici(0), { ...ici(.012, -.006), offset: .15 }, ici(.46, -.16, 'rotate(5deg)')], 1100);
		main.style.visibility = 'hidden';
		await pause(300);
		/* Elle revient, prend le bord du capot. */
		ouvre.style.visibility = 'visible';
		const BORD = .103, LARGE = capot.offsetWidth / L();
		await jouer(ouvre, [ici(.5, .05, 'rotate(-4deg)'), ici(BORD)], 1100, 'cubic-bezier(.25, .7, .3, 1)');
		await pause(180);
		/* Il s'ouvre ; elle l'accompagne jusqu'à ce qu'il tienne seul, puis le laisse finir. */
		const PAS = 24, angle = (k) => OUVERT * doux(k), leve = Array.from({ length: PAS + 1 }, (_, n) => n / PAS), lache = leve.find((k) => angle(k) > 62), place = (k) => BORD - LARGE * (1 - Math.cos(angle(k) * rad));
		allume = performance.now() + 1100; ecran.width = Math.round(capot.offsetWidth * Math.min(2, devicePixelRatio) * .94); ecran.height = Math.round(capot.offsetHeight * Math.min(2, devicePixelRatio) * .96); reveiller();
		const tourne = capot.animate(leve.map((k) => ({ transform: `rotateY(${-angle(k)}deg)` })), { duration: 2000, fill: 'both' }).finished;
		/* En se levant, le dessus perd le soleil. */
		capot.querySelector('img').animate(leve.map((k) => ({ filter: `brightness(${(1 - .4 * Math.sin(Math.min(90, angle(k)) * rad)).toFixed(3)})` })), { duration: 2000, fill: 'both' });
		ecran.animate({ opacity: [0, 0, 1] }, { duration: 2300, fill: 'both' });
		jouer(ouvre, leve.map((k) => (k <= lache ? ici(place(k), 0, `scale(${(1 + .1 * Math.sin(angle(k) * rad)).toFixed(3)})`) : ici(place(lache) + (.5 - place(lache)) * doux((k - lache) / (1 - lache)), .03 * doux((k - lache) / (1 - lache)), 'scale(1.06)'))), 2000, 'linear').then(() => { ouvre.style.visibility = 'hidden'; });
		await tourne;
	}
	return {
		jouer: () => joue ??= derouler().catch(() => {}),
		vivre(oui) { vit = oui; reveiller(); },
	};
};
