/* Au défilement, la barre se range en descendant et revient en remontant.
   Le volet de la recherche s'ouvre à la hauteur de la barre ; les services et Mon compte, sous leur bouton. */
(() => {
	const barre = document.querySelector('.barre');
	document.addEventListener('click', (e) => {
		if (e.target.closest('[data-ouvre=recherche]')) document.getElementById('recherche').style.setProperty('--haut', `${Math.max(0, barre.getBoundingClientRect().top)}px`);
	}, { capture: true });

	/* Elle reste là en haut de page, quand son menu est ouvert et quand on la parcourt au clavier. Un tremblement du doigt ne compte pas : il faut 12 px dans un sens. */
	const racine = document.documentElement;
	let repere = scrollY, seuil = 0;
	new ResizeObserver(() => { seuil = barre.offsetHeight + 60; }).observe(barre);
	addEventListener('scroll', () => {
		const y = Math.max(0, scrollY), ecart = y - repere;
		if (y > seuil && Math.abs(ecart) < 12) return;
		repere = y;
		const tenue = y <= seuil || ecart < 0 || barre.querySelector('[data-menu][aria-expanded=true], :focus-visible');
		if (tenue) delete racine.dataset.barre; else racine.dataset.barre = 'rangee';
	}, { passive: true });
	barre.addEventListener('focusin', () => { delete racine.dataset.barre; });

	/* Les services et Mon compte : sous leur bouton, le bord droit au bord du cadre. */
	document.querySelectorAll('#menu-compte, [data-sous-barre]').forEach((panneau) => panneau.addEventListener('beforetoggle', () => {
		const bouton = document.querySelector(`[popovertarget=${panneau.id}]`).getBoundingClientRect();
		const bout = 'sousBarre' in panneau.dataset ? barre.querySelector('.barre__actions').getBoundingClientRect() : bouton;
		panneau.style.setProperty('--haut', `${bouton.bottom + 14}px`);
		panneau.style.setProperty('--droite', `${document.documentElement.clientWidth - bout.right + 12}px`);
		/* Sa pointe est sous le milieu du bouton : on voit d'où il sort. */
		panneau.style.setProperty('--pointe', `${bout.right - 12 - bouton.left - bouton.width / 2}px`);
	}));
})();
