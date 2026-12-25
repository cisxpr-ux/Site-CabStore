/* Filtre et trie les cartes déjà présentes ; les choix vivent dans l'adresse. */
(() => {
	const page = document.querySelector('[data-catalogue]');
	const grille = page.querySelector('.grille');
	const cartes = [...grille.children];
	const tri = page.querySelector('[data-tri]');
	const mots = [...tri.querySelectorAll('[data-valeur]')];
	const boutons = [...page.querySelectorAll('[data-filtre]')];
	const LISTES = ['capacite', 'couleur', 'etat'];
	const ordre = {
		ventes: (a, b) => b.dataset.ventes - a.dataset.ventes,
		prix: (a, b) => CabFiltre.prix(a) - CabFiltre.prix(b),
		'prix-bas': (a, b) => CabFiltre.prix(b) - CabFiltre.prix(a),
		date: (a, b) => b.dataset.date - a.dataset.date,
	};
	const lire = () => {
		const adresse = new URLSearchParams(location.search);
		return Object.fromEntries(['budget', 'usage', 'dispo', 'promo', 'tri', ...LISTES].map((cle) => [cle, LISTES.includes(cle) ? (adresse.get(cle) || '').split(',').filter(Boolean) : adresse.get(cle) || '']));
	};
	let choix = lire();
	const prix = CabPrix(page.querySelector('[data-prix-choix]'), cartes, (budget) => { choix.budget = budget; changer(); });

	function montrer() {
		const visibles = cartes.filter((carte) => { carte.hidden = !CabFiltre.convient(carte, choix); return !carte.hidden; });
		grille.append(...(ordre[choix.tri] ? [...cartes].sort(ordre[choix.tri]) : cartes));
		const phrase = `${visibles.length} modèle${visibles.length > 1 ? 's' : ''}`;
		page.querySelector('[data-rien]').hidden = visibles.length > 0;
		boutons.forEach((b) => {
			const actif = LISTES.includes(b.dataset.filtre) ? choix[b.dataset.filtre].includes(b.dataset.valeur) : choix[b.dataset.filtre] === b.dataset.valeur;
			b.setAttribute('aria-pressed', actif);
		});
		const actifs = LISTES.reduce((n, cle) => n + choix[cle].length, 0) + ['budget', 'dispo', 'promo', 'usage'].filter((cle) => choix[cle]).length;
		const pastille = page.querySelector('[data-actifs]');
		pastille.hidden = !actifs;
		pastille.textContent = actifs;
		mots.forEach((m) => m.setAttribute('aria-checked', m.dataset.valeur === choix.tri));
		tri.querySelector('[data-tri-dit]').textContent = (mots.find((m) => m.dataset.valeur === choix.tri) ?? mots[0]).textContent;
		page.querySelector('[data-voir]').textContent = visibles.length ? `Voir ${phrase}` : 'Aucun modèle';
		page.querySelectorAll('[data-dit]').forEach((dit) => {
			const pris = [...dit.closest('details').querySelectorAll('[aria-pressed=true] > span')].map((s) => s.textContent);
			dit.textContent = pris.length > 2 ? `${pris.length} choix` : pris.join(', ');
		});
	}
	function changer() {
		const adresse = new URL(location.href);
		Object.entries(choix).forEach(([cle, valeur]) => (valeur.length ? adresse.searchParams.set(cle, [valeur].flat().join(',')) : adresse.searchParams.delete(cle)));
		history.replaceState(null, '', adresse);
		montrer();
	}

	page.addEventListener('click', (e) => {
		if (e.target.closest('[data-effacer]')) { choix = { budget: '', usage: '', dispo: '', promo: '', tri: choix.tri, capacite: [], couleur: [], etat: [] }; prix.poser(''); changer(); return; }
		const bouton = e.target.closest('[data-filtre]');
		if (!bouton) return;
		const { filtre, valeur } = bouton.dataset;
		if (LISTES.includes(filtre)) choix[filtre] = choix[filtre].includes(valeur) ? choix[filtre].filter((v) => v !== valeur) : [...choix[filtre], valeur];
		else choix[filtre] = choix[filtre] === valeur ? '' : valeur;
		changer();
	});

	/* Le menu du tri : il se ferme au choix, au toucher dehors et avec Échap. */
	const mot = tri.querySelector('.tri__mot');
	const menu = tri.querySelector('.tri__menu');
	const ouvrir = (oui) => { menu.hidden = !oui; mot.setAttribute('aria-expanded', oui); };
	mot.addEventListener('click', () => { ouvrir(menu.hidden); if (!menu.hidden) menu.querySelector('[aria-checked=true]').focus({ focusVisible: false }); });
	menu.addEventListener('click', (e) => {
		const m = e.target.closest('[data-valeur]');
		if (!m) return;
		choix.tri = m.dataset.valeur;
		changer();
		ouvrir(false);
		mot.focus({ focusVisible: false });
	});
	document.addEventListener('pointerdown', (e) => { if (!tri.contains(e.target)) ouvrir(false); });
	tri.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') { ouvrir(false); mot.focus(); }
		const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key];
		if (!pas || menu.hidden) return;
		e.preventDefault();
		mots[(mots.indexOf(document.activeElement) + pas + mots.length) % mots.length].focus();
	});
	prix.poser(choix.budget);
	montrer();
})();
