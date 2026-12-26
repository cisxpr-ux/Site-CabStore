/*
 * Au repos rien ne tourne ici : l'ordinateur est une image, ou une pose de son geste, chaque objet est dans sa case. Le défilement réveille une boucle,
 * qui s'arrête dès que tout est posé. Elle n'écrit que transform et ne mesure rien : les places se lisent une fois, quand la page change de taille.
 * D'abord le décor en lettres entre dans l'écran et y devient une bulle ; les objets quittent leurs cases et y entrent ; puis elle descend, passe au-dessus de chaque carte
 * et y lâche le sien, l'un après l'autre (Clément, 19 h 43 et 21 h 07). Tout se déduit d'un seul nombre, a, l'avancée : en remontant, la bulle les reprend et le décor revient.
 * La page défile librement ; a suit le doigt, mais à son pas : jamais plus vite que VITE, pour qu'on voie tout.
 * Le dernier reste au milieu de la bulle : elle l'accompagne, devient la bordure de sa carte, puis ses couleurs filent dans les vagues de toutes les cartes (20 h 18).
 * Arrivé, un objet s'efface et la carte montre la même image, à la même taille.
 */
document.querySelectorAll('[data-heros]').forEach((heros) => {
	const toileBulle = heros.querySelector('.heros__bulle'), bulle = window.CabBulle?.(toileBulle);
	const lettres = CabLettres(heros.querySelector('.heros__lettres'), heros.querySelector('.heros__ordinateur'), (l) => bulle?.remplir(l));
	heros.classList.toggle('est-en-lettres', Boolean(lettres));
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const boite = heros.querySelector('.heros__ordinateur');
	const cartes = [...document.querySelectorAll('.defile__rayons .vue__case')];
	const objets = [...heros.querySelectorAll('.heros__objets i')].map((el, i) => ({ el, i, but: cartes[i]?.firstElementChild, e: Number(getComputedStyle(el).getPropertyValue('--e')), arrive: null })).filter((o) => o.but);
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (k) => k * k * (3 - 2 * k);
	const meler = (a, b, k) => a + (b - a) * k;
	let visible = false, image = 0, avant = 0, course = 1, a = 0, s = 0, route = [], rayon = 0, carte = null, ecran = null, partie = false;

	function mesurer() {
		course = innerHeight * .8;
		const haut = heros.getBoundingClientRect(), x = boite.offsetLeft - boite.offsetWidth / 2, y = boite.offsetTop - boite.offsetHeight / 2;
		objets.forEach((o) => {
			o.cote = o.el.offsetWidth;
			o.x = x + o.el.offsetLeft + o.cote / 2;
			o.y = y + o.el.offsetTop + o.cote / 2;
			const b = o.but.getBoundingClientRect();
			o.fin = { x: b.left - haut.left + b.width / 2, y: b.top - haut.top + b.height / 2, e: Math.min(b.width, b.height) / o.cote };
		});
		/* La route de la sphère : l'écran, le bas de l'ordinateur, puis le dessus de chaque carte. */
		rayon = boite.offsetWidth * .15;
		const milieu = x + boite.offsetWidth * .56;
		ecran = { x: milieu, y: y + boite.offsetHeight * .36 };
		const derniere = cartes[objets.length - 1].closest('.vue').getBoundingClientRect();
		carte = { x: derniere.left - haut.left + derniere.width / 2, y: derniere.top - haut.top + derniere.height / 2, l: derniere.width, h: derniere.height };
		route = [{ t: 0, ...ecran }, { t: .2, x: milieu, y: y + boite.offsetHeight * .92 }, ...objets.map((o) => ({ t: lacher(o.i), x: o.fin.x, y: o.fin.y - rayon * 1.100 - o.cote * o.fin.e / 2 })), { t: 1, x: objets.at(-1).fin.x, y: objets.at(-1).fin.y }];
		if (visible) reveiller(); else arriver();
	}

	/* Le moment où la sphère lâche l'objet i, et le temps qu'il met à tomber dans sa carte. */
	const CHUTE = .1, lacher = (i) => .42 + i * (1 - CHUTE - .42) / Math.max(1, objets.length - 1);
	/* Une courbe qui passe par chaque étape sans s'y arrêter. */
	function centre() {
		let n = route.findIndex((p) => p.t > s);
		if (n < 0) return route.at(-1);
		n = Math.max(1, n);
		const [a, b, c, d] = [route[Math.max(0, n - 2)], route[n - 1], route[n], route[Math.min(route.length - 1, n + 1)]], u = (s - b.t) / (c.t - b.t);
		const lier = (p) => .5 * (2 * b[p] + (c[p] - a[p]) * u + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * u * u + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * u ** 3);
		return { x: lier('x'), y: lier('y') };
	}
	/* Les places de la sphère : deux couronnes décalées, pour que personne ne se touche ; elle tourne avec le défilement. Une place devant est plus grande et passe devant. */
	function place(i, r) {
		const haut = i % 2 ? -1 : 1, tour = i * Math.PI * 2 / objets.length + s * 7, z = Math.cos(tour) * .86;
		return { x: Math.sin(tour) * .92 * r, y: (haut * .56 + z * .3) * r, z };
	}
	const rangCartes = cartes[0]?.closest('.defile__rayons'), MARGE = 10;
	function poser() {
		/* La bulle tient dans l'écran, puis prend sa taille en sortant. */
		const souffle = meler(.62, 1, doux(borner(s / .3)));
		lettres?.peindre(borner(a / FORMER), ecran, rayon * souffle * 1.5);
		const c = centre(), n = objets.length, reste = objets.reduce((t, o) => t + 1 - doux(borner((s - lacher(o.i)) / CHUTE)), 0) / n;
		/* Seul, le dernier garde sa bulle, à sa taille ; à la fin, elle prend la forme de la carte. */
		const dernier = objets.at(-1), juste = dernier.cote * dernier.fin.e * .82;
		const r = Math.max(juste * borner(s / .4), rayon * Math.cbrt(reste)) * souffle, seul = borner((reste * n - 1) / 1.500), cadre = doux(borner((s - .93) / .07));
		if (bulle) {
			toileBulle.hidden = a < FORMER;
			const l = meler(r * 3, carte.l + 2, cadre) + 2 * MARGE, h = meler(r * 3, carte.h + 2, cadre) + 2 * MARGE;
			toileBulle.style.transform = `translate3d(${meler(c.x, carte.x, cadre).toFixed(1)}px, ${meler(c.y, carte.y, cadre).toFixed(1)}px, 0) scale(${(l / 240).toFixed(4)}, ${(h / 240).toFixed(4)})`;
			if (!toileBulle.hidden) bulle.peindre(l, h, cadre, s * 5);
		}
		const fini = s > .998;
		/* Sa course finie, elle devient le compagnon du site (modules/compagnon). */
		if (fini !== partie) { partie = fini; dispatchEvent(new CustomEvent('cab:bulle', { detail: fini ? { de: cartes[objets.length - 1].getBoundingClientRect() } : null })); }
		toileBulle.classList.toggle('est-partie', fini);
		rangCartes?.classList.toggle('est-irise', fini);
		objets.forEach((o) => {
			const arrive = s >= lacher(o.i) + CHUTE - .001;
			if (arrive !== o.arrive) { o.arrive = arrive; o.el.style.visibility = arrive ? 'hidden' : ''; o.but.classList.toggle('est-attendu', !arrive); }
			if (arrive) return;
			const p = place(o.i, o === dernier ? r * seul : r), entre = doux(borner((s - o.i * .012) / .2)), sort = o === dernier ? doux(borner((s - .93) / .07)) : doux(borner((s - lacher(o.i)) / CHUTE));
			const petit = o.e * (.74 + .2 * p.z) * souffle;
			const px = meler(meler(o.x, c.x + p.x, entre), o.fin.x, sort), py = meler(meler(o.y, c.y + p.y, entre), o.fin.y, sort), e = meler(meler(o.e, petit, entre), o.fin.e, sort);
			o.el.style.transform = `translate3d(${((px - o.x) / o.e).toFixed(2)}px, ${((py - o.y) / o.e).toFixed(2)}px, 0) scale(${(e / o.e).toFixed(4)})`;
			const plan = p.z > 0 ? 2 : 1;
			if (plan !== o.plan) { o.plan = plan; o.el.style.zIndex = plan; }
		});
	}
	/* FORMER : la part de l'avancée où le décor devient la bulle ; ensuite vient s, le voyage. VITE : l'avancée la plus rapide, par seconde. */
	const FORMER = .3, VITE = .36, viser = () => borner(scrollY / course), avancer = (ou) => { a = ou; s = borner((a - FORMER) / (1 - FORMER)); };
	function arriver() { avancer(viser()); poser(); }
	/* Le geste de l'ordinateur : vingt poses, de celle du héros à droit de face, l'écran en veille. Elles se chargent au calme, après la page ; tant qu'il en manque, l'image fixe reste. */
	const fixe = boite.querySelector('img'), toile = boite.querySelector('canvas'), POSES = 20, poses = [];
	let pose = 0;
	async function charger() {
		const petit = boite.offsetWidth * Math.min(devicePixelRatio, 2) < 900 ? '-petit' : '';
		const images = await Promise.all(Array.from({ length: POSES }, async (_, n) => {
			const i = new Image();
			i.src = `${toile.dataset.poses}${String(n + 1).padStart(2, '0')}${petit}.webp?ver=${toile.dataset.version}`;
			await i.decode();
			return i;
		}));
		toile.width = images[0].naturalWidth; toile.height = images[0].naturalHeight;
		poses.push(fixe, ...images);
		tourner();
	}
	const plume = toile.getContext('2d');
	/* Purple part du fond de l'écran, petite, et finit en grand, à cheval sur son bord, devant l'ordinateur. Son chemin est une courbe ; elle penche vers le haut en montant. */
	const purple = boite.querySelector('.heros__purple');
	function voler(v) {
		purple.hidden = !v;
		if (!v) return;
		const k = 1 - (1 - v) ** 3, l = boite.offsetWidth;
		purple.style.transform = `translate(${((1 - k) * .42 * l).toFixed(1)}px, ${((1 - k) * .2 * l + Math.sin(k * Math.PI) * .07 * l).toFixed(1)}px) rotate(${((1 - k) * -26).toFixed(1)}deg) scale(${(-.22 - .78 * k).toFixed(3)}, ${(.22 + .78 * k).toFixed(3)})`;
		purple.style.opacity = borner(v * 6);
	}
	/* Il part avec les premiers objets et finit tant que l'ordinateur est entier à l'écran : on voit la veille et Purple avant de descendre. */
	const tour = () => borner((s - .02) / .24);
	function tourner() {
		if (!poses.length) return;
		const geste = tour(), n = Math.round(geste * POSES);
		voler(borner((geste - .5) / .5));
		if (n === pose) return;
		pose = n;
		if (n) { plume.clearRect(0, 0, toile.width, toile.height); plume.drawImage(poses[n], 0, 0, toile.width, toile.height); }
		toile.hidden = !n;
		fixe.style.visibility = n ? 'hidden' : '';
	}
	const calme = () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 300)))(() => charger().catch(() => {}), { timeout: 2500 });
	if (document.readyState === 'complete') calme(); else addEventListener('load', calme, { once: true });

	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, .001, .05);
		avant = maintenant;
		/* Un cran de molette ne saute rien : la scène rattrape le doigt, calmement. */
		const but = viser();
		avancer(Math.abs(but - a) < .0008 ? but : a + borner((but - a) * (1 - Math.exp(-7 * dt)), -VITE * dt, VITE * dt));
		poser();
		tourner();
		image = a !== but && visible ? requestAnimationFrame(battre) : 0;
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
		if (visible) reveiller(); else arriver();
	}).observe(heros);
});
