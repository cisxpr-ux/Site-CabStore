/* Un usage touché : son panneau s'ouvre, ses produits, son lien. Certains panneaux ont une scène à la place de leur photo : elle se charge à l'approche, au calme, et ne vit que lorsqu'on la voit. */
document.querySelectorAll('[data-quotidien]').forEach((zone) => {
	const boutons = [...zone.querySelectorAll('[data-usage]')];
	const bande = zone.querySelector('.quotidien__bande'), lien = zone.querySelector('.lien'), phrase = zone.querySelector('.quotidien__phrase');
	const cartes = [...bande.children].map((el) => ({ el, rangs: JSON.parse(el.dataset.pour) }));
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	/* Une scène : ses fichiers, puis CabScenes[nom](zone) la monte et rend { vivre(oui), agir() } : vivre, quand elle entre en vue, en sort, ou que l'onglet se cache ; agir, quand on touche l'étiquette du panneau déjà ouvert : Jouer, Étudier… */
	const scenes = [...zone.querySelectorAll('[data-scene]')].filter((el) => !(el.dataset.scene === 'planete' && calme.matches)).map((el) => {
		const bouton = el.closest('.quotidien__panneau').firstElementChild, s = { bouton, vue: false, scene: null, demandee: null };
		s.regler = () => { const la = s.vue && !document.hidden && bouton.getAttribute('aria-pressed') === 'true'; if (la) s.monter(); s.scene?.vivre(la); };
		s.monter = () => { s.demandee ??= (async () => {
			for (const src of JSON.parse(el.dataset.pieces)) await CabApporter(src);
			s.scene = await CabScenes[el.dataset.scene](el);
			s.regler();
		})().catch(() => { el.hidden = true; }); };
		return s;
	});
	if (scenes.length) {
		const repos = window.requestIdleCallback ?? ((f) => setTimeout(f, 300));
		/* Qui économise ses données ne charge une scène qu'en ouvrant son panneau. */
		new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); if (!navigator.connection?.saveData) scenes.forEach((s) => repos(s.monter)); }, { rootMargin: '500px 0px' }).observe(zone);
		new IntersectionObserver(([e]) => scenes.forEach((s) => { s.vue = e.isIntersecting; s.regler(); })).observe(zone.querySelector('.quotidien__usages'));
		document.addEventListener('visibilitychange', () => scenes.forEach((s) => s.regler()));
	}
	function choisir(n) {
		const { usage, lien: vers, phrase: dit, tout } = boutons[n].dataset;
		boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
		cartes.forEach((c) => { c.el.hidden = !(usage in c.rangs); });
		bande.append(...cartes.filter((c) => usage in c.rangs).sort((a, b) => a.rangs[usage] - b.rangs[usage]).map((c) => c.el));
		bande.scrollTo({ left: 0, behavior: 'instant' });
		lien.href = vers; lien.firstChild.data = tout; phrase.textContent = dit;
		scenes.forEach((s) => s.regler());
		/* Les flèches se règlent au défilement de la bande (socle.js). */
		bande.dispatchEvent(new Event('scroll'));
	}
	/* La plus haute de toutes les cartes donne la hauteur : la section ne bouge pas d'un usage à l'autre. */
	let large = 0;
	new ResizeObserver(() => {
		if (bande.clientWidth === large) return;
		large = bande.clientWidth;
		const cachees = cartes.filter((c) => c.el.hidden);
		cachees.forEach((c) => { c.el.hidden = false; });
		bande.style.minHeight = '';
		bande.style.minHeight = `${bande.offsetHeight}px`;
		cachees.forEach((c) => { c.el.hidden = true; });
	}).observe(bande);
	choisir(0);
	boutons.forEach((b, n) => b.addEventListener('click', () => {
		if (b.getAttribute('aria-pressed') === 'true') { const s = scenes.find((x) => x.bouton === b); if (s) { s.monter(); s.demandee.then(() => s.scene?.agir()); } return; }
		choisir(n);
		if (!calme.matches) bande.animate({ opacity: [0, 1] }, { duration: 250, easing: 'ease-out' });
	}));
});
