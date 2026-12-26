/* Le menu : l'index mène à un rayon et suit la lecture ; un mot de la barre ouvre le tiroir à sa place. */
(() => {
	const menu = document.getElementById('menu');
	const tout = menu.querySelector('.menu__tout');
	const index = [...menu.querySelectorAll('[data-vers]')];
	const zone = (bouton) => document.getElementById(`menu-${bouton.dataset.vers}`);
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	let vise = null;

	function montrer(bouton) {
		if (bouton.getAttribute('aria-current')) return;
		index.forEach((b) => (b === bouton ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
		bouton.scrollIntoView({ block: 'nearest' });
	}
	function aller(bouton, doux) {
		vise = bouton;
		montrer(bouton);
		tout.scrollTo({ top: zone(bouton).offsetTop, behavior: doux && !calme.matches ? 'smooth' : 'instant' });
	}
	index.forEach((b) => b.addEventListener('click', () => aller(b, true)));

	/* Le rayon lu est le dernier dont le haut est passé ; pendant un trajet, l'index reste sur l'arrivée. */
	tout.addEventListener('scroll', () => {
		if (vise) return;
		const haut = tout.scrollTop + 90;
		montrer(tout.scrollTop + tout.clientHeight > tout.scrollHeight - 4 ? index.at(-1) : index.findLast((b) => zone(b).offsetTop <= haut) ?? index[0]);
	}, { passive: true });
	tout.addEventListener('scrollend', () => { vise = null; });
	['wheel', 'touchstart'].forEach((geste) => tout.addEventListener(geste, () => { vise = null; }, { passive: true }));

	document.querySelectorAll('[data-menu]').forEach((lien) => lien.addEventListener('click', (e) => {
		if (e.metaKey || e.ctrlKey) return;
		e.preventDefault();
		menu.showModal();
		aller(index.find((b) => b.dataset.vers === lien.dataset.menu), false);
	}));
})();
