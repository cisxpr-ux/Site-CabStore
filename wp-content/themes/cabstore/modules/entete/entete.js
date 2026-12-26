/* La ligne de recherche du téléphone se replie quand on descend, et revient dès qu'on remonte. Le menu de Mon compte s'ouvre sous son bouton. */
(() => {
	const racine = document.documentElement;
	const depart = document.querySelector('.barre-recherche').offsetTop + 56;
	let avant = scrollY;
	addEventListener('scroll', () => {
		const ici = scrollY;
		if (Math.abs(ici - avant) < 6) return;
		racine.classList.toggle('est-descendu', ici > avant && ici > depart);
		avant = ici;
	}, { passive: true });

	const menu = document.getElementById('menu-compte');
	menu?.addEventListener('beforetoggle', () => {
		const bouton = document.querySelector('[popovertarget=menu-compte]').getBoundingClientRect();
		menu.style.setProperty('--haut', `${bouton.bottom + 14}px`);
		menu.style.setProperty('--droite', `${racine.clientWidth - bouton.right}px`);
	});
})();
