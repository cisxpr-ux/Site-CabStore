/* Un usage touché : sa photo, ses produits, son lien. Les autres photos se chargent à l'approche de la section. */
document.querySelectorAll('[data-quotidien]').forEach((zone) => {
	const boutons = [...zone.querySelectorAll('[data-usage]')], photos = [...zone.querySelector('.quotidien__photos').children];
	const bande = zone.querySelector('.quotidien__bande'), lien = zone.querySelector('.quotidien__choix > .lien');
	const cartes = [...bande.children].map((el) => ({ el, rangs: JSON.parse(el.dataset.pour) }));
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	function choisir(n) {
		const { usage, lien: vers } = boutons[n].dataset;
		boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
		photos.forEach((p, i) => p.classList.toggle('est-vue', i === n));
		cartes.forEach((c) => { c.el.hidden = !(usage in c.rangs); });
		bande.append(...cartes.filter((c) => usage in c.rangs).sort((a, b) => a.rangs[usage] - b.rangs[usage]).map((c) => c.el));
		bande.scrollTo({ left: 0, behavior: 'instant' });
		lien.href = vers;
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
	zone.querySelector('.quotidien__usages').hidden = false;
	choisir(0);
	boutons.forEach((b, n) => b.addEventListener('click', () => {
		if (b.getAttribute('aria-pressed') === 'true') return;
		choisir(n);
		if (!calme.matches) bande.animate({ opacity: [0, 1] }, { duration: 250, easing: 'ease-out' });
	}));
	new IntersectionObserver(([vu], moi) => {
		if (!vu.isIntersecting) return;
		moi.disconnect();
		photos.forEach((p) => { p.hidden = false; });
	}, { rootMargin: '200px 0px' }).observe(zone);
});
