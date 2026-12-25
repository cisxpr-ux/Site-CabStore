/* Filtre et trie les cartes déjà présentes ; les choix vivent dans l'adresse. */
(() => {
	const page = document.querySelector('[data-catalogue]');
	const grille = page.querySelector('.grille');
	const cartes = [...grille.children];
	const tri = page.querySelector('[data-tri]');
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

	function montrer() {
		const visibles = cartes.filter((carte) => { carte.hidden = !CabFiltre.convient(carte, choix); return !carte.hidden; });
		grille.append(...(ordre[choix.tri] ? [...cartes].sort(ordre[choix.tri]) : cartes));
		const phrase = `${visibles.length} modèle${visibles.length > 1 ? 's' : ''}`;
		page.querySelector('[data-nombre]').textContent = phrase;
		page.querySelector('[data-rien]').hidden = visibles.length > 0;
		boutons.forEach((b) => {
			const actif = LISTES.includes(b.dataset.filtre) ? choix[b.dataset.filtre].includes(b.dataset.valeur) : choix[b.dataset.filtre] === b.dataset.valeur;
			b.classList.toggle('est-active', actif);
			b.setAttribute('aria-pressed', actif);
		});
		const actifs = LISTES.reduce((n, cle) => n + choix[cle].length, 0) + ['dispo', 'promo', 'usage'].filter((cle) => choix[cle]).length;
		const pastille = page.querySelector('[data-actifs]');
		pastille.hidden = !actifs;
		pastille.textContent = actifs;
		tri.value = choix.tri;
	}
	function changer() {
		const adresse = new URL(location.href);
		Object.entries(choix).forEach(([cle, valeur]) => (valeur.length ? adresse.searchParams.set(cle, [valeur].flat().join(',')) : adresse.searchParams.delete(cle)));
		history.replaceState(null, '', adresse);
		if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(montrer);
		else montrer();
	}

	page.addEventListener('click', (e) => {
		const deplie = e.target.closest('[data-deplier]');
		if (deplie) { const zone = document.getElementById(deplie.dataset.deplier); zone.hidden = !zone.hidden; deplie.setAttribute('aria-expanded', !zone.hidden); return; }
		if (e.target.closest('[data-effacer]')) { choix = { budget: '', usage: '', dispo: '', promo: '', tri: choix.tri, capacite: [], couleur: [], etat: [] }; changer(); return; }
		const bouton = e.target.closest('[data-filtre]');
		if (!bouton) return;
		const { filtre, valeur } = bouton.dataset;
		if (LISTES.includes(filtre)) choix[filtre] = choix[filtre].includes(valeur) ? choix[filtre].filter((v) => v !== valeur) : [...choix[filtre], valeur];
		else choix[filtre] = choix[filtre] === valeur ? '' : valeur;
		changer();
	});
	tri.addEventListener('change', () => { choix.tri = tri.value; changer(); });
	montrer();
})();
