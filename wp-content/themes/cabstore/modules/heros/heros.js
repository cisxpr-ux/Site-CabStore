/*
 * Le héros vit de trois choses, mêlées à chaque image : un objet flotte à sa place ; l'écran l'aspire puis le relâche vers nous ;
 * le défilement le descend, en ligne droite, dans la vignette de son rayon. Arrivé, il s'efface et la vignette montre la même image.
 * L'ordinateur en 3D se charge une fois la page montrée ; tant qu'il n'est pas là, son image tient la place. Rien ne tourne hors de l'écran.
 */
document.querySelectorAll('[data-heros]').forEach((heros) => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const boite = heros.querySelector('.heros__ordinateur');
	const vignettes = [...document.querySelectorAll('main .vues .vue__case, #contenu .vues .vue__case')];
	const objets = [...heros.querySelectorAll('.heros__objets i')].map((el, i) => ({
		el, i, nom: el.dataset.nom, image: el.querySelector('img'), but: vignettes[i]?.firstElementChild,
		angle: parseFloat(getComputedStyle(el).getPropertyValue('--angle')) || 0, debut: Infinity, tenue: 0, arrive: null,
	}));
	const ASPIRE = .6, SORT = 1.25, TENUE = .5;
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (k) => k * k * (3 - 2 * k);
	const meler = (a, b, k) => a + (b - a) * k;
	const vise = { x: 0, y: 0, vx: 0, vy: 0 };
	let scene = null, ecran = null, visible = false, image = 0, avant = 0, t = 0, vitre = null, prochain = Infinity, tour = -1, nomme = true;

	function mesurer() {
		const haut = heros.getBoundingClientRect();
		vignettes.slice(0, objets.length).forEach((v) => v.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; }));
		objets.forEach((o) => {
			o.x = o.el.offsetLeft + o.el.offsetWidth / 2;
			o.y = o.el.offsetTop + o.el.offsetHeight / 2;
			o.t = o.el.offsetWidth;
			if (!o.but) return;
			const b = o.but.getBoundingClientRect();
			o.fin = { x: b.left - haut.left + b.width / 2, y: b.top - haut.top + b.height / 2, t: Math.min(b.width, b.height) };
			/* Il est posé quand sa vignette passe aux six dixièmes de l'écran. */
			o.course = borner(b.top + scrollY + b.height / 2 - innerHeight * .6, 220, haut.height * .86);
		});
	}

	/* De 0, dans l'écran, à 1, à sa place ; et sa taille, qui passe tout près de nous en sortant. */
	function sortir(o) {
		const s = t - o.debut;
		if (s < 0 || !vitre) return { k: 1, taille: 1, voir: 1, pres: 0 };
		if (s < ASPIRE) { const k = (s / ASPIRE) ** 2.4; return { k: 1 - k, taille: meler(1, .08, k), voir: borner((1 - k) * 8), pres: 0 }; }
		const attend = s - ASPIRE - o.tenue;
		if (attend < 0) return { k: 0, taille: .05, voir: 0, pres: 0 };
		const k = borner(attend / SORT);
		if (k === 1) o.debut = Infinity;
		const dedans = vitre.h * ecran.PART / o.t;
		const pres = Math.max(1.5, dedans * 1.12);
		const taille = k < .42 ? meler(dedans, pres, Math.sin(k / .42 * Math.PI / 2)) : meler(pres, 1, 1 - (1 - (k - .42) / .58) ** 3);
		return { k: 1 - (1 - borner((k - .12) / .88)) ** 3 * (1 + 1.2 * borner((k - .12) / .88)), taille, voir: 1, pres: Math.sin(Math.PI * k) };
	}
	function poser(o) {
		const d = o.fin ? doux(borner(scrollY / o.course)) : 0;
		const arrive = d === 1;
		if (arrive !== o.arrive) { o.arrive = arrive; o.el.style.visibility = arrive ? 'hidden' : ''; o.but?.classList.toggle('est-attendu', !arrive); }
		if (arrive) return;
		const s = sortir(o);
		/* Dès qu'on défile, celui qui était dans l'écran rejoint les autres. */
		const hate = borner(d * 4);
		const k = meler(s.k, 1, hate), taille = meler(s.taille, 1, hate), voir = meler(s.voir, 1, hate), pres = s.pres * (1 - hate);
		const profond = o.t / 190;
		const libre = (1 - d) * k;
		let x = o.x + (Math.sin(t * .5 + o.i * 1.7) * 5 - vise.x * 26 * profond) * libre;
		let y = o.y + (Math.sin(t * .8 + o.i * 2.3) * 9 - vise.y * 16 * profond) * libre;
		if (k < 1) { x = meler(vitre.x, x, k); y = meler(vitre.y, y, k) + pres * vitre.h * .12; }
		let grand = taille;
		if (d) { x = meler(x, o.fin.x, d); y = meler(y, o.fin.y, d); grand = meler(taille, o.fin.t / o.t, d); }
		const tourne = (o.angle + Math.sin(t * .6 + o.i) * 2.5) * (1 - d) * k;
		o.el.style.transform = `translate3d(${(x - o.x).toFixed(1)}px, ${(y - o.y).toFixed(1)}px, 0) rotate(${tourne.toFixed(2)}deg) scale(${grand.toFixed(4)})`;
		o.el.style.opacity = voir;
		o.el.style.zIndex = pres ? 2 : '';
	}

	/* L'écran : tout sort d'abord, l'un après l'autre ; puis, un rayon à la fois, son nom paraît et son objet replonge et ressort. */
	function diriger() {
		if (scrollY > 40) { prochain = Math.max(prochain, t + .8); return; }
		if (t < prochain) return;
		if (tour < 0) {
			objets.forEach((o, i) => { o.debut = t + i * .06; o.tenue = .3 + i * .17; });
			prochain = t + ASPIRE + .3 + objets.length * .23 + SORT + .5;
		} else {
			const o = objets[tour % objets.length];
			o.debut = t; o.tenue = TENUE; nomme = false;
			prochain = t + 4.2;
		}
		tour += 1;
	}
	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, 0, .05);
		avant = maintenant;
		t += dt;
		const k = 1 - Math.exp(-5 * dt);
		vise.x += (vise.vx - vise.x) * k;
		vise.y += (vise.vy - vise.y) * k;
		if (scene) {
			diriger();
			/* Dès qu'on défile, l'objet est dehors : l'écran ne le montre plus. */
			const dedans = scrollY > 20 ? null : objets.find((o) => { const s = t - o.debut - ASPIRE; return s >= 0 && s < o.tenue && o.tenue - s <= TENUE; });
			if (dedans && !nomme) { ecran.montrer(dedans.i, t); nomme = true; }
			ecran.sortir(dedans?.i ?? 0, dedans ? 1 - (dedans.tenue - (t - dedans.debut - ASPIRE)) / TENUE : 0);
			scene.vivre(dt, t);
			const v = scene.vitre();
			vitre = { x: boite.offsetLeft - boite.offsetWidth / 2 + v.x, y: boite.offsetTop - boite.offsetHeight / 2 + v.y, h: v.h };
		}
		objets.forEach(poser);
		image = visible ? requestAnimationFrame(battre) : 0;
	}

	/* Une pièce après l'autre : chacune se sert de la précédente. */
	const charger = (src) => new Promise((fini, rate) => { document.head.append(Object.assign(document.createElement('script'), { src, onload: fini, onerror: rate })); });
	async function animer() {
		for (const src of JSON.parse(heros.dataset.pieces)) await charger(src);
		await document.fonts.ready;
		ecran = CabEcran(objets, boite);
		scene = CabOrdinateur(ecran);
		if (!scene) return;
		boite.append(scene.toile);
		scene.cadrer();
		/* La première image prépare les matières, la seconde les montre : on ne voit que celle-là. */
		scene.vivre(.1, 0); scene.vivre(.1, 0);
		new ResizeObserver(() => scene.cadrer()).observe(boite);
		scene.toile.addEventListener('webglcontextlost', () => { scene = null; vitre = null; boite.classList.remove('est-vivant'); });
		requestAnimationFrame(() => { boite.classList.add('est-vivant'); prochain = t + .7; });
	}

	heros.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse') return;
		const r = heros.getBoundingClientRect();
		vise.vx = ((e.clientX - r.left) / r.width - .5) * 2;
		vise.vy = ((e.clientY - r.top) / r.height - .5) * 2;
		scene?.viser(vise.vx, vise.vy);
	});
	new ResizeObserver(() => { mesurer(); objets.forEach(poser); }).observe(document.body);
	new IntersectionObserver(([vu]) => {
		visible = vu.isIntersecting;
		objets.forEach(poser);
		if (visible && !image) { avant = performance.now(); image = requestAnimationFrame(battre); }
	}).observe(heros);
	const quand = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
	const pret = () => quand(() => animer().catch(() => {}), { timeout: 1500 });
	if (document.readyState === 'complete') pret(); else addEventListener('load', pret, { once: true });
});
