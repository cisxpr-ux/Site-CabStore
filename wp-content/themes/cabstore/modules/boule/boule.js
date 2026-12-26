/*
 * La réserve qui tourne : chaque objet disponible, une seule fois. Leur nombre donne la forme : un anneau, puis une spirale, puis une boule.
 * Plus la réserve se remplit, plus elle s'arrondit. Reprise de SEA, outils/sites/pieces/sphere (savoir/motion/boule-en-mur.md).
 * Un objet est un point de la forme et une photo détourée qui reste face à nous : seuls sa place, sa taille et sa force changent quand la forme tourne.
 * Chaque grandeur s'amortit vers sa cible selon le temps écoulé : un geste s'interrompt à tout moment, et va pareil sur tous les écrans.
 */
document.querySelectorAll('[data-boule]').forEach((zone) => {
	const scene = zone.querySelector('.boule__scene');
	const toile = scene.querySelector('canvas');
	const g = toile.getContext('2d');
	const prise = scene.querySelector('.boule__prise');
	const liens = [...zone.querySelectorAll('ul a')];
	const calme = matchMedia('(prefers-reduced-motion: reduce)');

	const TOUR = Math.PI * 2;
	/* Au repos : la vitesse, en radians par seconde, et le penchant qui laisse voir le fond de la forme. */
	const LENTE = .14;
	const PENCHE = { anneau: .36, spirale: .1, boule: .16 };
	/* Sur un écran étroit, l'anneau se penche plus : ses objets se rangent en hauteur au lieu de se toucher. */
	const DEBOUT = .3;
	/* Jusqu'à combien d'objets : l'anneau, puis la spirale. Au-delà, la boule. */
	/* L'air gardé entre la forme et les bords de sa zone. */
	const AIR = 20;
	const ANNEAU = 12, SPIRALE = 36, PAR_TOUR = 9;
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (a, b, v) => { const t = borner((v - a) / (b - a)); return t * t * (3 - 2 * t); };
	const meler = (a, b, t) => a + (b - a) * t;
	const vers = (a, b, vite, dt) => (calme.matches || Math.abs(b - a) < .0004 ? b : b + (a - b) * Math.exp(-vite * dt));
	/* L'état : ce qui est, et vers quoi ça va. */
	const L = { l: 0, h: 0, dpr: 1, objet: 0, etire: 1, milieu: 0 };
	const angle = { x: 0, y: 0, vx: 0, vy: 0 };
	const main = { tient: false, bouge: 0 };
	const photos = liens.map(() => null);
	let vues = [], points = [], forme = '', pris = null, devant = 0, pose = 0, pret = false, glisse = null, visible = false, image = 0, avant = 0, temps = 0;
	const tenu = () => pris && !pris.part;
	/* Les points de la forme, de rayon 1 ; a, l'angle autour de l'axe. */
	function former() {
		const n = liens.length, etroit = L.l < 700;
		L.etire = 1;
		forme = n <= ANNEAU ? 'anneau' : n <= SPIRALE ? 'spirale' : 'boule';
		if (forme === 'anneau') {
			/* L'anneau est large, puis aussi profond que la hauteur le permet : sur une fenêtre basse il s'aplatit, ses objets restent grands. */
			const large = Math.min(L.l * (etroit ? .37 : .36), 90 * n + 60, 520), libre = L.h - 2 * AIR;
			L.objet = Math.min(n > 2 ? large * 2 * Math.sin(Math.PI / n) * .62 : large, libre * .5, etroit ? 108 : 220);
			L.r = Math.min(large, (libre - L.objet * .75) / 2 / Math.sin(penchant()));
			L.etire = large / L.r;
			points = liens.map((_, i) => ({ a: i / n * TOUR, r: 1, y: 0 }));
		} else if (forme === 'spirale') {
			const tours = n / PAR_TOUR;
			L.r = Math.min(L.l * .38, L.h * .62);
			L.objet = Math.min(L.r * 2 * Math.sin(Math.PI / PAR_TOUR) * .7, L.h / (tours + .9) * .8);
			const haut = Math.min(L.h - L.objet * 1.25, L.objet * 1.3 * (n - 1) / PAR_TOUR) / L.r;
			points = liens.map((_, i) => ({ a: i / PAR_TOUR * TOUR, r: 1, y: (i / (n - 1) - .5) * haut }));
		} else {
			L.r = Math.min(L.h * .45, L.l * .44);
			L.objet = L.r * Math.sqrt(4 * Math.PI / n) * .72;
			points = liens.map((_, i) => { const y = 1 - 2 * (i + .5) / n; return { a: i * Math.PI * (3 - Math.sqrt(5)), r: Math.sqrt(1 - y * y), y }; });
		}
		zone.dataset.forme = forme;
		tenir();
	}

	/* Chaque photo est gardée aussi en moitié, quart, huitième : réduite d'un coup, elle scintille quand elle bouge. bas : où finit l'objet dans son carré. */
	function preparer(im) {
		const tailles = [im];
		let p;
		while (tailles.at(-1).width > 90) {
			const a = tailles.at(-1);
			const c = document.createElement('canvas');
			c.width = a.width >> 1; c.height = a.height >> 1;
			p = c.getContext('2d');
			p.imageSmoothingQuality = 'high';
			p.drawImage(a, 0, 0, c.width, c.height);
			tailles.push(c);
		}
		const { width, height } = tailles.at(-1);
		const points = p ? p.getImageData(0, 0, width, height).data : [];
		let fin = points.length - 1;
		while (fin > 0 && points[fin] < 20) fin -= 4;
		return { tailles, bas: p ? Math.ceil(fin / 4 / width) / height : 1 };
	}
	function charger() {
		const venues = liens.map((lien, i) => new Promise((fini) => {
			const im = new Image();
			im.onload = () => { photos[i] = preparer(im); fini(); };
			im.onerror = fini;
			im.src = lien.dataset.photo;
		}));
		Promise.all(venues).then(() => { pret = true; reveiller(); });
	}
	function peindre(o, x, y, large, voir) {
		if (!photos[o] || voir < .01 || large < 1) return;
		const { tailles } = photos[o];
		const im = tailles.findLast((t) => t.width >= large * L.dpr) ?? tailles[0];
		const haut = large * im.height / im.width;
		g.globalAlpha = voir;
		g.drawImage(im, x - large / 2, y - haut / 2, large, haut);
	}

	function tailler() {
		L.l = scene.clientWidth; L.h = scene.clientHeight; L.dpr = Math.min(devicePixelRatio || 1, 2);
		toile.width = L.l * L.dpr; toile.height = L.h * L.dpr;
		former();
		L.pris = Math.min(L.h * .44, L.l * .56, 300);
		L.y = L.h / 2 - 54;
		scene.style.setProperty('--pris', `${L.pris}px`);
		scene.style.setProperty('--haut', `${L.y - L.pris / 2}px`);
		dessiner();
	}

	/* Un point de la forme, vu de face : a, son angle ; t, le penchant. Autour de son milieu, en pixels. */
	function projeter(p, a, t) {
		const x = p.r * Math.sin(a), z0 = p.r * Math.cos(a);
		const y = p.y * Math.cos(t) + z0 * Math.sin(t), z = z0 * Math.cos(t) - p.y * Math.sin(t), pres = (z + 1) / 2;
		return { x: x * L.r * L.etire * meler(.9, 1, pres), y: y * L.r, z, large: L.objet * (forme === 'anneau' ? meler(.5, 1, pres) : meler(.25, 1, borner(z))) };
	}
	const penchant = () => PENCHE[forme] + (forme === 'anneau' && L.l < 700 ? DEBOUT : 0);
	/* La forme tient en entier dans sa zone : on mesure tout un tour, puis on la réduit et on la centre. Rien n'est jamais coupé, ni en haut ni en bas. */
	function tenir() {
		let gauche = 0, haut = 0, bas = 0;
		for (let tour = 0; tour < TOUR; tour += TOUR / 60) for (const p of points) {
			const o = projeter(p, p.a - tour, penchant()), demi = o.large / 2;
			gauche = Math.max(gauche, Math.abs(o.x) + demi); haut = Math.min(haut, o.y - demi); bas = Math.max(bas, o.y + demi);
		}
		const part = Math.min(1, (L.h - 2 * AIR) / (bas - haut), (L.l / 2 - AIR) / gauche);
		L.r *= part; L.objet *= part;
		L.milieu = L.h / 2 - (haut + bas) / 2 * part;
	}

	/* Où va un objet. La forme arrive de plus loin (pose), et s'ouvre quand un objet est pris (devant). */
	function placer(o) {
		const p = projeter(points[o], points[o].a - angle.x, penchant() + angle.y), loin = 1 + (1 - pose) ** 3 * .8;
		return {
			o, z: p.z, large: p.large,
			x: L.l / 2 + p.x * loin,
			y: L.milieu + p.y * loin,
			/* L'anneau se voit en entier, son fond plus petit et plus pâle. Les deux autres n'ont que leur face : un objet diminue et s'efface avant de toucher son voisin. */
			voir: pose * (forme === 'anneau' ? meler(.4, 1, doux(-1, -.1, p.z)) : doux(.12, .42, p.z)),
		};
	}

	function dessiner() {
		if (!L.l) return;
		g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
		g.clearRect(0, 0, L.l, L.h);
		vues = pret ? points.map((_, o) => placer(o)).sort((a, b) => a.z - b.z) : [];
		const recule = doux(0, 1, devant);
		const petit = 1 - recule * .5;
		const pale = 1 - recule * .7;
		/* Les cases derrière l'objet pris et ses mots se vident : on ne lit que lui. */
		const libre = (p) => 1 - recule * (1 - doux(0, 40, Math.max(Math.abs(p.y - L.h / 2) - L.pris / 2 - 30 - p.large * petit / 2, Math.abs(p.x - L.l / 2) - L.pris / 2 - 50 - p.large * petit / 2)));
		for (const p of vues) if (p.o !== pris?.o) peindre(p.o, p.x, p.y, p.large * petit, p.voir * pale * libre(p));
		if (!pris) return;
		const p = placer(pris.o);
		const flotte = calme.matches ? 0 : Math.sin(temps * 1.1) * 4 * devant;
		peindre(pris.o, meler(p.x, L.l / 2, devant), meler(p.y, L.y, devant) + flotte, meler(p.large, L.pris, devant), meler(p.voir, 1, devant));
	}

	/* La boucle : elle ne tourne qu'à l'écran, et attend quand une fenêtre est ouverte par-dessus la page. */
	function tourner(t) {
		image = 0;
		if (!visible) return;
		const dt = Math.min((t - avant) / 1000, .05);
		avant = t;
		if (!calme.matches) image = requestAnimationFrame(tourner);
		if (document.querySelector('dialog:modal')) return;
		temps += dt;
		if (pret) pose = calme.matches ? 1 : Math.min(1, pose + dt / 1.1);
		devant = vers(devant, tenu() ? 1 : 0, 7, dt);
		if (pris?.part && devant < .004) { pris = null; devant = 0; }
		if (glisse !== null) {
			angle.x = vers(angle.x, glisse, 6, dt);
			if (angle.x === glisse) glisse = null;
		} else if (!main.tient) {
			/* Lâchée, elle file, puis garde une rotation très lente. */
			const f = Math.exp(-2.6 * dt);
			angle.x += angle.vx * dt;
			angle.vx = angle.vx * f + (pris || calme.matches ? 0 : LENTE * (1 - f));
		}
		/* Le penchant revient toujours au sien. */
		if (!main.tient) angle.y = vers(angle.y, 0, 3, dt);
		dessiner();
	}
	/* En mouvement réduit, une seule image par geste : tout arrive d'un coup. */
	function reveiller() {
		if (!visible || image) return;
		avant = performance.now();
		image = requestAnimationFrame(tourner);
	}

	function prendre(o) {
		pris = { o };
		angle.vx = 0;
		/* Par le plus court chemin, l'objet vient face à nous. */
		glisse = angle.x + Math.atan2(Math.sin(points[o].a - angle.x), Math.cos(points[o].a - angle.x));
		const lien = liens[o];
		prise.href = lien.href;
		prise.querySelector('img').src = lien.dataset.photo;
		prise.querySelector('.boule__nom').replaceChildren(...[...lien.children].map((e) => e.cloneNode(true)));
		scene.style.setProperty('--pris-haut', `${L.pris * photos[o].bas}px`);
		zone.classList.add('est-prise');
		reveiller();
	}
	function reposer() {
		if (!tenu()) return;
		pris.part = true;
		glisse = null;
		zone.classList.remove('est-prise');
		reveiller();
	}

	const sous = (x, y) => vues.findLast((p) => p.voir > .4 && photos[p.o] && Math.hypot(p.x - x, p.y - y) < p.large * .6);
	toile.addEventListener('pointerdown', (e) => {
		if (e.button || !e.isPrimary) return;
		Object.assign(main, { tient: true, bouge: 0, x: e.clientX, y: e.clientY, t: e.timeStamp, doigt: e.pointerType === 'touch', tenait: tenu() });
		if (!tenu()) glisse = null;
		angle.vx = 0;
		toile.setPointerCapture(e.pointerId);
	});
	toile.addEventListener('pointermove', (e) => {
		if (!main.tient) return;
		const dt = Math.max(e.timeStamp - main.t, 1) / 1000;
		const dx = (e.clientX - main.x) / L.r;
		const dy = main.doigt ? 0 : (e.clientY - main.y) / L.r;
		main.bouge += Math.abs(e.clientX - main.x) + Math.abs(e.clientY - main.y);
		Object.assign(main, { x: e.clientX, y: e.clientY, t: e.timeStamp });
		/* Tourner repose l'objet pris. */
		if (tenu()) { if (main.bouge < 7) return; reposer(); }
		angle.x -= dx;
		angle.y = borner(angle.y + dy * .7, -.55, .55);
		angle.vx = meler(angle.vx, -dx / dt, .4);
		reveiller();
	});
	const lacher = (e) => {
		if (!main.tient) return;
		main.tient = false;
		if (e.timeStamp - main.t > 90 || calme.matches) angle.vx = 0;
		angle.vx = borner(angle.vx, -6, 6);
		if (e.type !== 'pointerup' || main.bouge > 6) return;
		if (main.tenait) { reposer(); return; }
		const b = toile.getBoundingClientRect();
		const p = sous(e.clientX - b.left, e.clientY - b.top);
		if (p) prendre(p.o);
	};
	toile.addEventListener('pointerup', lacher);
	toile.addEventListener('pointercancel', lacher);
	scene.querySelector('.croix').addEventListener('click', reposer);
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog:modal')) reposer(); });

	/* Au clavier, le lien visé amène son objet devant. */
	zone.addEventListener('focusin', (e) => {
		const o = liens.indexOf(e.target);
		if (o < 0 || !photos[o] || !e.target.matches(':focus-visible')) return;
		prendre(o);
	});
	zone.addEventListener('focusout', (e) => { if (liens.includes(e.target) && !zone.contains(e.relatedTarget) && !document.querySelector('dialog:modal')) reposer(); });

	new ResizeObserver(tailler).observe(scene);
	new IntersectionObserver(([vu]) => { visible = vu.isIntersecting; reveiller(); }).observe(scene);
	const approche = new IntersectionObserver(([vu]) => { if (vu.isIntersecting) { approche.disconnect(); charger(); } }, { rootMargin: '800px' });
	approche.observe(scene);
});
