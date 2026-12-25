/* Le tiroir du menu : chaque rayon ouvre son étage. */
(() => {
	const menu = document.getElementById('menu');
	function monter(bouton) {
		menu.querySelectorAll('[data-etage]').forEach((b) => b.setAttribute('aria-expanded', b === bouton));
		menu.querySelectorAll('.menu__etage').forEach((e) => e.classList.toggle('est-la', e.id === `etage-${bouton.dataset.etage}`));
	}
	menu.addEventListener('click', (e) => {
		const bouton = e.target.closest('[data-etage]');
		if (bouton) { monter(bouton); menu.classList.add('est-monte'); }
		if (e.target.closest('[data-retour]')) menu.classList.remove('est-monte');
	});
	menu.addEventListener('close', () => menu.classList.remove('est-monte'));
})();
