/* CabPassage(nouvelle, ancienne) : la nouvelle image monte par-dessus l'ancienne derrière une vague (passage.css). Les deux occupent la même place. fini() : ce qu'il reste à ranger. */
window.CabPassage = (nouvelle, ancienne, fini = () => {}) => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || !ancienne || !nouvelle.offsetHeight) { fini(); return; }
	/* Un choix fait pendant un passage le remplace. */
	nouvelle.parentElement.querySelectorAll('.passe-dessous, .passe-dessus').forEach((e) => e.classList.remove('passe-dessous', 'passe-dessus'));
	nouvelle.style.setProperty('--haut', `${nouvelle.offsetHeight}px`);
	ancienne.classList.add('passe-dessous');
	nouvelle.classList.add('passe-dessus');
	const ranger = (e) => {
		if (e.target !== nouvelle) return;
		nouvelle.removeEventListener('animationend', ranger);
		nouvelle.removeEventListener('animationcancel', ranger);
		nouvelle.classList.remove('passe-dessus');
		ancienne.classList.remove('passe-dessous');
		fini();
	};
	nouvelle.addEventListener('animationend', ranger);
	nouvelle.addEventListener('animationcancel', ranger);
};
