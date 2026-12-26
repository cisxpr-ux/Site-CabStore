/* Le volet de la recherche s'ouvre à la hauteur de la barre ; les services et Mon compte, sous leur bouton. */
(() => {
	const barre = document.querySelector('.barre');
	document.addEventListener('click', (e) => {
		if (e.target.closest('[data-ouvre=recherche]')) document.getElementById('recherche').style.setProperty('--haut', `${Math.max(0, barre.getBoundingClientRect().top)}px`);
	}, { capture: true });

	/* Les services et Mon compte : sous leur bouton, le bord droit au bord du cadre. */
	document.querySelectorAll('#menu-compte, [data-sous-barre]').forEach((panneau) => panneau.addEventListener('beforetoggle', () => {
		const bouton = document.querySelector(`[popovertarget=${panneau.id}]`).getBoundingClientRect();
		const bout = 'sousBarre' in panneau.dataset ? barre.querySelector('.barre__actions').getBoundingClientRect() : bouton;
		panneau.style.setProperty('--haut', `${bouton.bottom + 14}px`);
		panneau.style.setProperty('--droite', `${document.documentElement.clientWidth - bout.right + 12}px`);
	}));
})();
