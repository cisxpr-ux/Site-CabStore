/*
 * Au repos rien ne tourne ici : l'ordinateur est une image, ou une pose de son geste, chaque objet est dans sa case. Le défilement réveille une boucle,
 * qui s'arrête dès que tout est posé. Elle n'écrit que transform et ne mesure rien : les places se lisent une fois, quand la page change de taille.
 * D'abord le décor en lettres entre dans l'écran et y devient une bulle. Elle absorbe les cartes : une par une, elles se plient sur leur objet en petites boules de papier et y entrent.
 * Puis elle descend, passe au-dessus de chaque place et y lâche sa boule, qui se déplie : la carte blanche, son objet, et la bande de couleur qui monte (Clément, 00 h 07 ; pli.js).
 * Le voyage se déduit d'un seul nombre, a, l'avancée. Se plier et se déplier prennent leur temps à eux : commencés, ils vont au bout, où que le doigt s'arrête. En remontant, tout se rejoue à l'envers.
 * La page défile librement ; a suit le doigt, mais à son pas : jamais plus vite que VITE, pour qu'on voie tout.
 * La dernière boule reste au milieu de la bulle : elle l'accompagne, devient la bordure de sa carte, puis ses couleurs filent dans les vagues de toutes les cartes (20 h 18).
 * Arrivé, un objet s'efface et la carte montre la même image, à la même taille.
 */
document.querySelectorAll('[data-heros]').forEach((heros) => {
	const toileBulle = heros.querySelector('.heros__bulle'), bulle = window.CabBulle?.(toileBulle);
	const lettres = CabLettres(heros.querySelector('.heros__lettres'), heros.querySelector('.heros__ordinateur'), (l) => bulle?.remplir(l));
	heros.classList.toggle('est-en-lettres', Boolean(lettres));
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const boite = heros.querySelector('.heros__ordinateur');
	const cartes = [...document.querySelectorAll('.defile__rayons .vue__case')];
	const objets = [...heros.querySelectorAll('.heros__objets i')].map((el, i) => ({ el, i, but: cartes[i]?.firstElementChild, vue: cartes[i]?.closest('.vue'), p: 0, q: 0, arrive: null })).filter((o) => o.but);
	/* Le papier de chaque carte, sous son objet. */
	objets.forEach((o) => {
		o.toile = document.createElement('canvas');
		o.el.before(o.toile);
		o.pli = CabPli(o.toile, getComputedStyle(o.vue).getPropertyValue('--bande'));
	});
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
			/* Sa carte, deux fois : dans l'écran, en perspective, et dans la page. Ses coins se comptent depuis son milieu. */
			const style = getComputedStyle(o.el), ici = style.getPropertyValue('--coins').trim().split(/\s+/).map(Number), v = o.vue.getBoundingClientRect(), dx = v.width / 2, dy = v.height / 2;
			o.e = Number(style.getPropertyValue('--e'));
			o.case = [0, 1, 2, 3].map((n) => ({ x: x + ici[2 * n] / 100 * boite.offsetWidth - o.x, y: y + ici[2 * n + 1] / 100 * boite.offsetHeight - o.y }));
			o.page = [{ x: -dx, y: -dy }, { x: dx, y: -dy }, { x: dx, y: dy }, { x: -dx, y: dy }];
			o.sol = { x: v.left - haut.left + dx, y: v.top - haut.top + dy };
			o.toile.style.left = `${o.el.offsetLeft + o.cote / 2}px`; o.toile.style.top = `${o.el.offsetTop + o.cote / 2}px`;
			o.pli.tailler(Math.max(v.width, ...o.case.map((c) => 2 * Math.abs(c.x))), Math.max(v.height, ...o.case.map((c) => 2 * Math.abs(c.y))));
			o.fait = '';
		});
		/* La route de la sphère : l'écran, le bas de l'ordinateur, puis le dessus de chaque carte. */
		rayon = boite.offsetWidth * .15;
		const milieu = x + boite.offsetWidth * .56;
		ecran = { x: milieu, y: y + boite.offsetHeight * .36 };
		const derniere = cartes[objets.length - 1].closest('.vue').getBoundingClientRect();
		carte = { x: derniere.left - haut.left + derniere.width / 2, y: derniere.top - haut.top + derniere.height / 2, l: derniere.width, h: derniere.height };
		route = [{ t: 0, ...ecran }, { t: .22, ...ecran }, { t: .33, x: milieu, y: y + boite.offsetHeight * .92 }, ...objets.map((o) => ({ t: lacher(o.i), x: o.sol.x, y: o.sol.y - rayon * 1.100 - o.page[2].y })), { t: 1, x: carte.x, y: carte.y }];
		if (visible) reveiller(); else arriver();
	}

	/* Le moment où la bulle appelle la carte i, puis celui où elle lâche sa boule ; la dernière attend la fin de la course. */
	const prendre = (i) => .005 + i * .11 / objets.length, lacher = (i) => (i === objets.length - 1 ? .93 : .44 + i * .44 / Math.max(1, objets.length - 1));
	/* Le temps de se plier et d'entrer dans la bulle, puis d'en tomber et de se déplier, en secondes. */
	const PLIER = .75, DEPLIER = .7;
	/* Chaque carte avance vers là où elle doit être ; dt infini : elle y est. */
	const vers = (v, but, pas) => v + borner(but - v, -pas, pas);
	function suivre(dt) {
		let bouge = false;
		objets.forEach((o) => {
			const p = o.q > 0 || s >= prendre(o.i) ? 1 : 0, q = s >= lacher(o.i) && o.p === 1 ? 1 : 0;
			o.p = vers(o.p, p, dt / PLIER); o.q = vers(o.q, q, dt / DEPLIER);
			bouge ||= o.p !== p || o.q !== q;
		});
		return bouge;
	}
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
		const c = centre(), n = objets.length, reste = objets.reduce((t, o) => t + 1 - doux(o.q), 0) / n;
		/* Seule, la dernière boule garde la bulle, à sa taille ; à la fin, la bulle prend la forme de la carte. */
		const dernier = objets.at(-1), r = Math.max(rayon * .5 * borner(s / .4), rayon * Math.cbrt(reste)) * souffle, seul = borner((reste * n - 1) / 1.500), cadre = doux(borner((s - .93) / .07));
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
		/* Dès qu'une carte part, l'écran est vide : celles qui attendent leur tour sont déjà en papier. */
		const parti = objets.some((o) => o.p > 0);
		objets.forEach((o) => {
			const arrive = o.q === 1;
			if (arrive !== o.arrive) { o.arrive = arrive; o.vue.classList.toggle('est-a-venir', !arrive); o.but.classList.toggle('est-attendu', !arrive); }
			const range = !parti || arrive;
			if (range !== o.range) { o.range = range; o.toile.style.visibility = range ? 'hidden' : ''; }
			o.el.style.visibility = arrive ? 'hidden' : '';
			if (arrive) return;
			/* k : pliée ou non. Le trajet commence quand elle est presque une boule, et finit avant qu'elle s'ouvre. */
			const descend = o.q > 0, k = descend ? 1 - doux(borner((o.q - .38) / .62)) : doux(borner(o.p / .62)), entre = doux(borner((o.p - .38) / .62)), sort = doux(borner(o.q / .5));
			const p = place(o.i, o === dernier ? r * seul : r), boule = rayon * .19 * (.86 + .2 * p.z);
			/* Elle entre et sort par une courbe, jamais tout droit. */
			const but = descend ? o.sol : o, reste = descend ? sort : 1 - entre, vole = Math.sin(Math.PI * reste) * rayon * .5 * (descend ? .4 : 1);
			const px = meler(c.x + p.x, but.x, reste) + vole * (o.i % 2 ? 1 : -1) * (descend ? 0 : .8), py = meler(c.y + p.y, but.y, reste) - vole;
			/* L'objet tient toujours dans l'ouverture du papier : il s'y range, il en sort. */
			const ouvert = 1 - doux(borner((k - .12) / .48)), dans = descend ? { x: o.fin.x - o.sol.x, y: o.fin.y - o.sol.y, e: o.fin.e } : { x: 0, y: 0, e: o.e };
			o.el.style.transform = `translate3d(${((px + dans.x * ouvert - o.x) / o.e).toFixed(2)}px, ${((py + dans.y * ouvert - o.y) / o.e).toFixed(2)}px, 0) scale(${(dans.e / o.e * ouvert).toFixed(4)})`;
			if (range) { o.fait = ''; return; }
			o.toile.style.transform = `translate3d(${(px - o.x).toFixed(1)}px, ${(py - o.y).toFixed(1)}px, 0)`;
			const tour = s * 9 + o.i, fait = `${descend}${k.toFixed(3)}${boule.toFixed(1)}${tour.toFixed(2)}`;
			if (fait !== o.fait) { o.fait = fait; o.pli.dessiner(descend ? o.page : o.case, k, boule, tour); }
			const plan = k > .5 ? (p.z > 0 ? 4 : 3) : 1;
			if (plan !== o.plan) { o.plan = plan; o.el.style.zIndex = o.toile.style.zIndex = plan; }
		});
	}
	/* FORMER : la part de l'avancée où le décor devient la bulle ; ensuite vient s, le voyage. Tôt : les cartes se plient pendant qu'on voit encore tout l'écran. VITE : l'avancée la plus rapide, par seconde. */
	const FORMER = .2, VITE = .26, viser = () => borner(scrollY / course), avancer = (ou) => { a = ou; s = borner((a - FORMER) / (1 - FORMER)); };
	function arriver() { avancer(viser()); suivre(Infinity); suivre(Infinity); poser(); tourner(); }
	/* Le geste de l'ordinateur : l'écran sans ses cartes, puis vingt-quatre poses jusqu'à droit de face et fermé ; en remontant, il se rouvre (Clément, 23 h 06). Elles se chargent au calme, après la page ; tant qu'il en manque, l'image fixe reste. */
	const fixe = boite.querySelector('img'), toile = boite.querySelector('canvas'), POSES = 24, poses = [];
	let pose = -1;
	async function charger() {
		const petit = boite.offsetWidth * Math.min(devicePixelRatio, 2) < 900 ? '-petit' : '';
		const images = await Promise.all(Array.from({ length: POSES + 1 }, async (_, n) => {
			const i = new Image();
			i.src = `${toile.dataset.poses}${String(n).padStart(2, '0')}${petit}.webp?ver=${toile.dataset.version}`;
			await i.decode();
			return i;
		}));
		toile.width = images[0].naturalWidth; toile.height = images[0].naturalHeight;
		poses.push(...images);
		tourner();
	}
	const plume = toile.getContext('2d');
	/* Tant qu'aucune carte n'est partie, l'image fixe. Il se tourne quand la dernière est dans la bulle, et se ferme dès qu'elle l'a quitté, tant qu'on le voit encore. */
	const tour = () => (objets.some((o) => o.p > 0) ? Math.round(borner((s - .22) / .22) * POSES) : -1);
	function tourner() {
		if (!poses.length) return;
		const n = tour();
		if (n === pose) return;
		pose = n;
		if (n >= 0) { plume.clearRect(0, 0, toile.width, toile.height); plume.drawImage(poses[n], 0, 0, toile.width, toile.height); }
		toile.hidden = n < 0;
		fixe.style.visibility = n < 0 ? '' : 'hidden';
	}
	const calme = () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 300)))(() => charger().catch(() => {}), { timeout: 2500 });
	if (document.readyState === 'complete') calme(); else addEventListener('load', calme, { once: true });

	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, .001, .05);
		avant = maintenant;
		/* Un cran de molette ne saute rien : la scène rattrape le doigt, calmement. */
		const but = viser();
		avancer(Math.abs(but - a) < .0008 ? but : a + borner((but - a) * (1 - Math.exp(-7 * dt)), -VITE * dt, VITE * dt));
		const bouge = suivre(dt);
		poser();
		tourner();
		image = (bouge || a !== but) && visible ? requestAnimationFrame(battre) : 0;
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
