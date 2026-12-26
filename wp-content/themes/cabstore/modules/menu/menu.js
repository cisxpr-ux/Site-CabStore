/* Le menu : le déplier, montrer un rayon, le refermer. */
(() => {
	const menu = document.getElementById('menu');
	const barre = menu.closest('.barre');
	const boutons = [...barre.querySelectorAll('[data-menu]')];
	const noms = [...menu.querySelectorAll('.menu__nom')];
	const montre = () => noms.find((n) => n.getAttribute('aria-expanded') === 'true');
	const ouvert = () => 'ouvert' in menu.dataset;
	const montrer = (nom) => {
		noms.forEach((n) => n.setAttribute('aria-expanded', n === nom));
		nom.closest('.menu__rayons').style.setProperty('--rang', noms.indexOf(nom));
	};

	function basculer(oui) {
		if (oui === ouvert()) return;
		const bouton = boutons.find((b) => b.offsetParent);
		barre.style.setProperty('--haut', `${Math.max(0, barre.getBoundingClientRect().top)}px`);
		menu.toggleAttribute('data-ouvert', oui);
		boutons.forEach((b) => b.setAttribute('aria-expanded', oui));
		CabEntree(oui ? boutons[0] : undefined);
		/* Les photos arrivent toutes à l'ouverture : ensuite, plus aucune attente. */
		if (oui) menu.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
		/* Le clavier entre par le rayon montré, et ressort par le bouton. */
		if (oui) montre().focus();
		else if (menu.contains(document.activeElement)) bouton?.focus();
	}
	boutons.forEach((b) => b.addEventListener('click', (e) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		basculer(!ouvert());
	}));
	/* Hors du panneau et de sa barre, un toucher ferme ; la loupe, le compte et le panier aussi. */
	document.addEventListener('click', (e) => {
		if (ouvert() && (e.target === barre || !barre.contains(e.target) || e.target.closest('.barre__bouton:not([data-menu])'))) basculer(false);
	}, { capture: true });
	document.addEventListener('focusin', (e) => { if (ouvert() && !barre.contains(e.target)) basculer(false); });
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ouvert()) basculer(false); });
	matchMedia('(min-width: 901px)').addEventListener('change', () => basculer(false));
	addEventListener('pageshow', (e) => { if (e.persisted) basculer(false); });

	noms.forEach((nom) => nom.addEventListener('click', (e) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || nom === montre()) return;
		e.preventDefault();
		montrer(nom);
	}));
	menu.addEventListener('keydown', (e) => {
		const ici = noms.indexOf(document.activeElement);
		if (e.key === 'ArrowLeft' && document.activeElement.closest('.menu__rayon')) montre().focus();
		if (ici < 0) return;
		if (e.key === 'ArrowRight') { montrer(noms[ici]); noms[ici].nextElementSibling.querySelector('a').focus(); }
		const suivant = noms[ici + ({ ArrowDown: 1, ArrowUp: -1 }[e.key] ?? NaN)];
		if (!suivant) return;
		e.preventDefault();
		montrer(suivant);
		suivant.focus();
	});
})();
