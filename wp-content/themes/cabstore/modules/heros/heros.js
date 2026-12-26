/*
 * Au repos rien ne tourne ici : les objets flottent en CSS, l'ordinateur est une image. Le défilement réveille une boucle,
 * qui s'arrête dès que tout est posé. Elle n'écrit que transform et ne mesure rien : les places se lisent une fois, quand la page change de taille.
 * Un objet va de l'écran à sa carte selon le défilement, dans les deux sens. Arrivé, il s'efface et la carte montre la même image, à la même taille.
 */
document.querySelectorAll('[data-heros]').forEach((heros) => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const boite = heros.querySelector('.heros__ordinateur');
	const cartes = [...document.querySelectorAll('.defile__rayons .vue__case')];
	const objets = [...heros.querySelectorAll('.heros__objets i')].map((el, i) => ({ el, i, but: cartes[i]?.firstElementChild, e: Number(getComputedStyle(el).getPropertyValue('--e')), flotte: el.firstElementChild.getAnimations()[0], ecart: 0, k: 0, arrive: null, sorti: false }));
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (k) => k * k * (3 - 2 * k);
	const meler = (a, b, k) => a + (b - a) * k;
	let visible = false, image = 0, avant = 0, course = 1;

	function mesurer() {
		course = innerHeight * .5;
		const haut = heros.getBoundingClientRect(), x = boite.offsetLeft - boite.offsetWidth / 2, y = boite.offsetTop - boite.offsetHeight / 2;
		objets.forEach((o) => {
			if (!o.but) return;
			o.cote = o.el.offsetWidth;
			o.x = x + o.el.offsetLeft + o.cote / 2;
			o.y = y + o.el.offsetTop + o.cote / 2;
			const b = o.but.getBoundingClientRect();
			o.fin = { x: b.left - haut.left + b.width / 2, y: b.top - haut.top + b.height / 2, e: Math.min(b.width, b.height) / o.cote };
		});
		if (visible) reveiller(); else objets.forEach(rejoindre);
	}

	/* De 0, dans l'écran, à 1, dans sa carte. Ils partent l'un après l'autre et arrivent ensemble, à une demi-fenêtre de défilement. */
	const chemin = (o) => { const depart = .3 * o.i / objets.length; return borner((scrollY / course - depart) / (1 - depart)); };
	function poser(o) {
		if (!o.fin) return;
		const arrive = o.k === 1;
		if (arrive !== o.arrive) { o.arrive = arrive; o.el.style.visibility = arrive ? 'hidden' : ''; o.but.classList.toggle('est-attendu', !arrive); }
		/* Le flottement s'arrête où il en est ; le trajet efface ce décalage, et au retour il reprend de là. */
		if (o.k > 0 !== o.sorti) {
			o.sorti = o.k > 0;
			if (o.sorti) { o.flotte?.pause(); o.ecart = parseFloat(getComputedStyle(o.el.firstElementChild).translate.split(' ')[1]) / 100 * o.cote || 0; } else o.flotte?.play();
		}
		if (arrive) return;
		const k = doux(o.k), e = meler(o.e, o.fin.e, k);
		const x = (o.fin.x - o.x) * k;
		const y = (o.fin.y - o.y) * k - (o.sorti ? o.ecart * e * k : 0);
		o.el.style.transform = `translate3d(${(x / o.e).toFixed(2)}px, ${(y / o.e).toFixed(2)}px, 0) scale(${(e / o.e).toFixed(4)})`;
	}
	const rejoindre = (o) => { o.k = chemin(o); poser(o); };
	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, .001, .05);
		avant = maintenant;
		let bouge = false;
		objets.forEach((o) => {
			const but = chemin(o);
			o.k = Math.abs(but - o.k) < .002 ? but : meler(but, o.k, Math.exp(-18 * dt));
			if (o.k !== but) bouge = true;
		});
		objets.forEach(poser);
		image = bouge && visible ? requestAnimationFrame(battre) : 0;
	}
	function reveiller() {
		if (image || !visible) return;
		avant = performance.now() - 16;
		image = requestAnimationFrame(battre);
	}

	addEventListener('scroll', reveiller, { passive: true });
	/* Les images des cartes sont prêtes avant l'arrivée. */
	cartes.slice(0, objets.length).forEach((c) => c.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; }));
	new ResizeObserver(mesurer).observe(document.body);
	new IntersectionObserver(([vu]) => {
		visible = vu.isIntersecting;
		if (visible) reveiller(); else objets.forEach(rejoindre);
	}).observe(heros);
});
