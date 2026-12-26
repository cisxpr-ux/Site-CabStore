/*
 * La boule d'objets (SEA, outils/sites/pieces/sphere ; mesures : savoir/motion/boule-en-mur.md). C'est un mur d'objets sans fin, enroulé sur lui-même :
 * un objet reste face à nous, seule sa place se courbe, une photo détourée suffit.
 * c, la courbure : 1 la boule, 0 le mur. Une case à n pas du centre est à pas × sin(n·angle·c) / (angle·c) : la même formule enroule et déroule.
 * Chaque grandeur s'amortit vers sa cible selon le temps écoulé : un geste s'interrompt à tout moment, et va pareil sur tous les écrans.
 */
document.querySelectorAll('[data-boule]').forEach((zone) => {
	const scene = zone.querySelector('.boule__scene');
	const toile = scene.querySelector('canvas');
	const g = toile.getContext('2d');
	const prise = scene.querySelector('.boule__prise');
	const liens = [...zone.querySelectorAll('ul a')];
	const calme = matchMedia('(prefers-reduced-motion: reduce)');

	const BORD = 80 * Math.PI / 180;
	const LENTE = .16;
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (a, b, v) => { const t = borner((v - a) / (b - a)); return t * t * (3 - 2 * t); };
	const meler = (a, b, t) => a + (b - a) * t;
	const vers = (a, b, vite, dt) => (calme.matches || Math.abs(b - a) < .0004 ? b : b + (a - b) * Math.exp(-vite * dt));
	/* Un hasard, toujours le même pour une case. */
	const lancer = (c, r, k) => { const s = Math.sin(c * 127.1 + r * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

	/* L'état : ce qui est, et vers quoi ça va. */
	const L = { l: 0, h: 0, dpr: 1 };
	const pas = { x: 0, y: 0 };
	const centre = { x: 0, y: 0, vx: 0, vy: 0 };
	const main = { tient: false, bouge: 0 };
	const photos = liens.map(() => null);
	let vues = [], pris = null, devant = 0, proche = 0, pose = 0, pret = false, glisse = null, visible = false, image = 0, avant = 0, temps = 0;
	const tenu = () => pris && !pris.part;
	/* Chaque rangée part d'un autre objet : jamais deux pareils l'un sous l'autre. */
	const objetDe = (c, r) => { const n = liens.length; return (((c + r * Math.max(1, Math.round(n * .38))) % n) + n) % n; };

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
		/* Sur un écran étroit : moins d'objets, plus grands. */
		const etroit = L.l < 700;
		pas.x = (etroit ? 21 : 17) * Math.PI / 180;
		pas.y = (etroit ? 19 : 15.5) * Math.PI / 180;
		L.r = Math.min(L.h * .47, L.l * .47);
		L.objet = L.r * Math.sin(pas.y) * .9;
		L.mur = etroit ? L.l * .48 : L.h * .3;
		L.pris = Math.min(L.h * .44, L.l * .56, 300);
		L.y = L.h / 2 - 54;
		scene.style.setProperty('--pris', `${L.pris}px`);
		scene.style.setProperty('--haut', `${L.y - L.pris / 2}px`);
		dessiner();
	}

	/* Où va une case. v : 0 posée, 1 soufflée au loin. Vers les pôles une rangée porte moins d'objets : le contour reste rond et rien ne se chevauche. */
	function place(dc, dr, v, hx, hy) {
		const c = 1 - proche;
		const ay = dr * pas.y * c;
		if (Math.abs(ay) > BORD) return null;
		const cy = Math.cos(ay);
		const ax = dc * pas.x * c / cy;
		if (Math.abs(ax) > BORD) return null;
		const px = meler(L.mur, L.r * pas.x, c);
		const py = meler(L.mur, L.r * pas.y, c);
		const z = cy * Math.cos(ax);
		const loin = 1 + v * 1.1;
		const x = c > .001 ? px * Math.sin(ax) * cy / (pas.x * c) : px * dc;
		const y = c > .001 ? py * Math.sin(ay) / (pas.y * c) : py * dr;
		return {
			x: L.l / 2 + x * loin + (hx - .5) * v * L.r * .7,
			y: L.h / 2 + y * loin + (hy - .5) * v * L.r * .7,
			z,
			large: meler(L.mur * .66, L.objet, c) * meler(1, .32 + .68 * z, c) * (1 - v * .55),
			voir: (1 - v) * (1 - doux(BORD * .84, BORD, Math.max(Math.abs(ax), Math.abs(ay)))),
		};
	}
	function cases() {
		const c = Math.max(1 - proche, .01);
		const faites = [];
		const v = (1 - pose) ** 3 * .75;
		const mx = Math.ceil(Math.min(BORD / (pas.x * c), L.l / 2 / Math.min(L.mur, L.r * pas.x) + 1));
		const my = Math.ceil(Math.min(BORD / (pas.y * c), L.h / 2 / Math.min(L.mur, L.r * pas.y) + 1));
		const c0 = Math.round(centre.x), r0 = Math.round(centre.y);
		for (let r = r0 - my; r <= r0 + my; r++) for (let q = c0 - mx; q <= c0 + mx; q++) {
			const p = place(q - centre.x, r - centre.y, v, lancer(q, r, 1), lancer(q, r, 2));
			if (!p || p.x < -p.large || p.x > L.l + p.large) continue;
			/* Le mur n'a pas de fin, et les objets arrivent de loin : ils s'effacent en haut et en bas. */
			p.voir *= meler(1, doux(-10, 70, p.y) * (1 - doux(L.h - 70, L.h + 10, p.y)), Math.max(proche, 1 - pose));
			faites.push({ ...p, c: q, r, o: objetDe(q, r) });
		}
		return faites.sort((a, b) => a.z - b.z);
	}

	function dessiner() {
		if (!L.l) return;
		g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
		g.clearRect(0, 0, L.l, L.h);
		vues = pret ? cases() : [];
		const recule = doux(0, 1, devant);
		const petit = 1 - recule * .5;
		const pale = 1 - recule * .7;
		/* Les cases derrière l'objet pris et ses mots se vident : on ne lit que lui. */
		const libre = (p) => 1 - recule * (1 - doux(0, 40, Math.max(Math.abs(p.y - L.h / 2) - L.pris / 2 - 30 - p.large * petit / 2, Math.abs(p.x - L.l / 2) - L.pris / 2 - 50 - p.large * petit / 2)));
		for (const p of vues) if (!pris || p.c !== pris.c || p.r !== pris.r) peindre(p.o, p.x, p.y, p.large * petit, p.voir * pale * libre(p));
		if (!pris) return;
		const p = place(pris.c - centre.x, pris.r - centre.y, 0, 0, 0) ?? { x: L.l / 2, y: L.h / 2, large: 10 };
		const flotte = calme.matches ? 0 : Math.sin(temps * 1.1) * 4 * devant;
		peindre(pris.o, meler(p.x, L.l / 2, devant), meler(p.y, L.y, devant) + flotte, meler(p.large, L.pris, devant), 1);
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
		proche = vers(proche, tenu() ? 1 : 0, 5.2, dt);
		devant = vers(devant, tenu() ? 1 : 0, 7, dt);
		if (pris?.part && devant < .004) { pris = null; devant = 0; }
		if (glisse) {
			centre.x = vers(centre.x, glisse.x, 6, dt);
			centre.y = vers(centre.y, glisse.y, 6, dt);
			if (centre.x === glisse.x && centre.y === glisse.y) glisse = null;
		} else if (!main.tient) {
			/* Lâchée, elle glisse, puis garde une rotation très lente. */
			const f = Math.exp(-2.6 * dt);
			centre.x += centre.vx * dt;
			centre.y += centre.vy * dt;
			centre.vx = centre.vx * f + (pris || calme.matches ? 0 : LENTE * (1 - f));
			centre.vy *= f;
		}
		dessiner();
	}
	/* En mouvement réduit, une seule image par geste : tout arrive d'un coup. */
	function reveiller() {
		if (!visible || image) return;
		avant = performance.now();
		image = requestAnimationFrame(tourner);
	}

	function prendre(p) {
		pris = { c: p.c, r: p.r, o: p.o };
		centre.vx = centre.vy = 0;
		glisse = { x: p.c, y: p.r };
		const lien = liens[p.o];
		prise.href = lien.href;
		prise.querySelector('img').src = lien.dataset.photo;
		prise.querySelector('.boule__nom').replaceChildren(...[...lien.children].map((e) => e.cloneNode(true)));
		scene.style.setProperty('--pris-haut', `${L.pris * photos[p.o].bas}px`);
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
		centre.vx = centre.vy = 0;
		toile.setPointerCapture(e.pointerId);
	});
	toile.addEventListener('pointermove', (e) => {
		if (!main.tient) return;
		const dt = Math.max(e.timeStamp - main.t, 1) / 1000;
		const dx = (e.clientX - main.x) / meler(L.mur, L.r * pas.x, 1 - proche);
		const dy = main.doigt ? 0 : (e.clientY - main.y) / meler(L.mur, L.r * pas.y, 1 - proche);
		main.bouge += Math.abs(e.clientX - main.x) + Math.abs(e.clientY - main.y);
		Object.assign(main, { x: e.clientX, y: e.clientY, t: e.timeStamp });
		/* Tourner repose l'objet pris. */
		if (tenu()) { if (main.bouge < 7) return; reposer(); }
		centre.x -= dx;
		centre.y -= dy;
		centre.vx = meler(centre.vx, -dx / dt, .4);
		centre.vy = meler(centre.vy, -dy / dt, .4);
		reveiller();
	});
	const lacher = (e) => {
		if (!main.tient) return;
		main.tient = false;
		if (e.timeStamp - main.t > 90 || calme.matches) centre.vx = centre.vy = 0;
		centre.vx = borner(centre.vx, -14, 14);
		centre.vy = borner(centre.vy, -14, 14);
		if (e.type !== 'pointerup' || main.bouge > 6) return;
		if (main.tenait) { reposer(); return; }
		const b = toile.getBoundingClientRect();
		const p = sous(e.clientX - b.left, e.clientY - b.top);
		if (p) prendre(p);
	};
	toile.addEventListener('pointerup', lacher);
	toile.addEventListener('pointercancel', lacher);
	scene.querySelector('.croix').addEventListener('click', reposer);
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog:modal')) reposer(); });

	/* Au clavier, le lien visé amène son objet devant. */
	zone.addEventListener('focusin', (e) => {
		const o = liens.indexOf(e.target);
		if (o < 0 || !photos[o] || !e.target.matches(':focus-visible')) return;
		const r = Math.round(centre.y);
		let c = Math.round(centre.x);
		while (objetDe(c, r) !== o) c++;
		prendre({ c, r, o });
	});
	zone.addEventListener('focusout', (e) => { if (liens.includes(e.target) && !zone.contains(e.relatedTarget) && !document.querySelector('dialog:modal')) reposer(); });

	new ResizeObserver(tailler).observe(scene);
	new IntersectionObserver(([vu]) => { visible = vu.isIntersecting; reveiller(); }).observe(scene);
	const approche = new IntersectionObserver(([vu]) => { if (vu.isIntersecting) { approche.disconnect(); charger(); } }, { rootMargin: '800px' });
	approche.observe(scene);
});
