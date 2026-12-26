/* La plaque d'encre glisse sous l'entrée touchée. Le volet de la recherche s'ouvre à la hauteur de la barre ; le menu de Mon compte, sous son bouton. */
(() => {
	const barre = document.querySelector('.barre');
	const entrees = barre.querySelector('.barre__rang .entrees');
	const liens = [...entrees.querySelectorAll('a')];
	const ici = liens.find((l) => 'encre' in l.dataset);

	/* Sans entrée donnée, la plaque revient à la page où l'on est. */
	window.CabEntree = (entree = ici) => {
		liens.forEach((l) => l.toggleAttribute('data-encre', l === entree));
		if (entree) entrees.style.setProperty('--rang', liens.indexOf(entree));
	};
	entrees.addEventListener('click', (e) => {
		const entree = e.target.closest('a:not([data-menu])');
		if (entree && !e.metaKey && !e.ctrlKey && !e.shiftKey) CabEntree(entree);
	});
	/* Revenue par le bouton Précédent, la page a gardé la plaque partie : on la remet. */
	addEventListener('pageshow', (e) => { if (e.persisted) CabEntree(); });

	document.addEventListener('click', (e) => {
		if (e.target.closest('[data-ouvre=recherche]')) document.getElementById('recherche').style.setProperty('--haut', `${Math.max(0, barre.getBoundingClientRect().top)}px`);
	}, { capture: true });

	const menu = document.getElementById('menu-compte');
	menu?.addEventListener('beforetoggle', () => {
		const bouton = document.querySelector('[popovertarget=menu-compte]').getBoundingClientRect();
		menu.style.setProperty('--haut', `${bouton.bottom + 14}px`);
		menu.style.setProperty('--droite', `${document.documentElement.clientWidth - bouton.right + 12}px`);
	});
})();
