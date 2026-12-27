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

	/* Les photos arrivent quand la page a fini de se charger : au premier toucher du menu, elles sont déjà là. Sur un forfait qu'on économise, à l'ouverture. */
	const apporter = () => menu.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
	const plusTard = () => { if (!navigator.connection?.saveData) setTimeout(apporter, 600); };
	if (document.readyState === 'complete') plusTard(); else addEventListener('load', plusTard, { once: true });

	function basculer(oui) {
		if (oui === ouvert()) return;
		const bouton = boutons.find((b) => b.offsetParent);
		barre.style.setProperty('--haut', `${Math.max(0, barre.getBoundingClientRect().top)}px`);
		menu.toggleAttribute('data-ouvert', oui);
		boutons.forEach((b) => b.setAttribute('aria-expanded', oui));
		if (oui) apporter();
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
	/* Une marque, un budget, une famille : le menu montre ses modèles, sans quitter la page. « Tout voir » mène au rayon, déjà filtré. */
	menu.addEventListener('click', (e) => {
		const choix = e.target.closest('[data-choix]');
		if (!choix) return;
		const rayon = choix.closest('.menu__rayon');
		const [cle, valeur] = choix.dataset.choix.split('=');
		const [bas, haut] = (valeur ?? '').split('-').map(Number);
		const convient = (li) => !cle || (cle === 'budget' ? Number(li.dataset.montant) >= bas && (!haut || Number(li.dataset.montant) <= haut) : li.dataset[cle].split(' ').includes(valeur));
		rayon.querySelectorAll('[data-choix]').forEach((c) => c.setAttribute('aria-pressed', c === choix));
		let vus = 0;
		rayon.querySelectorAll('.menu__modeles > li').forEach((li) => { li.hidden = !convient(li) || ++vus > rayon.dataset.lignes; });
		rayon.querySelector('.menu__suite').href = choix.dataset.lien;
	});
	menu.addEventListener('keydown', (e) => {
		const ici = noms.indexOf(document.activeElement);
		if (e.key === 'ArrowLeft' && document.activeElement.closest('.menu__rayon')) montre().focus();
		if (ici < 0) return;
		if (e.key === 'ArrowRight') { montrer(noms[ici]); noms[ici].nextElementSibling.querySelector('button, a').focus(); }
		const suivant = noms[ici + ({ ArrowDown: 1, ArrowUp: -1 }[e.key] ?? NaN)];
		if (!suivant) return;
		e.preventDefault();
		montrer(suivant);
		suivant.focus();
	});
})();
