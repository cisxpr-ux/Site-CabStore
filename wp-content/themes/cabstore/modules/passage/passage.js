/*
 * CabPassage(nouvelle, ancienne) : d'une image à une autre. Le fond ne bouge pas : l'objet s'en va, puis le suivant arrive ; jamais deux à la fois (Clément, 27/12/2026, 7 h 02 et 7 h 04).
 * Les deux occupent la même place. Un objet entre et sort par le côté que dit --d-ou (« x y », passage.css). fini() : ce qu'il reste à ranger.
 */
window.CabPassage = (() => {
	const PART = 240, ARRIVE = 560;
	const objets = (cadre) => [...cadre.querySelectorAll(':scope > :is(img, svg, video)')];
	const dehors = (objet) => getComputedStyle(objet).getPropertyValue('--d-ou').trim();
	return (nouvelle, ancienne, fini = () => {}) => {
		/* Un choix fait pendant un passage le remplace. */
		const place = nouvelle.parentElement;
		place.getAnimations({ subtree: true }).filter((a) => a.id === 'passage').forEach((a) => a.finish());
		const sort = ancienne ? objets(ancienne) : [], entre = objets(nouvelle);
		if (matchMedia('(prefers-reduced-motion: reduce)').matches || !sort.length || !nouvelle.offsetHeight) { fini(); return; }
		const jouer = (objet, etapes, reglages) => { const a = objet.animate(etapes, reglages); a.id = 'passage'; return a; };
		ancienne.classList.add('passe-dessous');
		const departs = sort.map((o) => jouer(o, [{ translate: '0 0' }, { translate: dehors(o) }], { duration: PART, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' }));
		entre.forEach((o) => jouer(o, [{ translate: dehors(o) }, { translate: '0 0' }], { duration: ARRIVE, delay: PART, easing: 'cubic-bezier(.2, .9, .25, 1)', fill: 'backwards' }));
		Promise.all(departs.map((a) => a.finished)).then(() => {
			ancienne.classList.remove('passe-dessous');
			fini();
			departs.forEach((a) => a.cancel());
		}, () => {});
	};
})();
