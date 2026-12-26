/* Un grand chiffre touché ouvre le groupe d'où il vient, et l'amène à l'écran. */
document.addEventListener('click', (e) => {
	const chiffre = e.target.closest('[data-groupe]');
	const groupe = chiffre?.closest('.technique').querySelector(`details[data-nom="${chiffre.dataset.groupe}"]`);
	if (!groupe) return;
	groupe.open = true;
	groupe.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});
