/* Filtre et trie les cartes déjà présentes ; les choix vivent dans l'adresse. */
(() => {
	const page = document.querySelector('[data-catalogue]');
	const grille = page.querySelector('.grille');
	const cartes = [...grille.children];
	const boutons = [...page.querySelectorAll('[data-filtre]')];
	const LISTES = [...new Set(boutons.map((b) => b.dataset.filtre))].filter((cle) => !['usage', 'dispo', 'promo', 'tri'].includes(cle));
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

	const euros = (n) => `${Number(n).toLocaleString('fr-FR')} €`;
	/* La réponse en cours, telle qu'on la dirait. */
	function dire(cle) {
		if (cle === 'budget') {
			const [bas, haut] = (choix.budget || '-').split('-');
			return bas && haut ? `${Number(bas).toLocaleString('fr-FR')} à ${euros(haut)}` : bas ? `Dès ${euros(bas)}` : haut ? `Jusqu'à ${euros(haut)}` : '';
		}
		const pris = [...document.getElementById(`filtre-${cle}`).querySelectorAll('[aria-pressed=true] strong')].map((s) => s.textContent);
		return pris.length > 1 ? `${pris.length} choix` : pris[0] ?? '';
	}
	const pose = (cle) => (cle === 'dispo' ? Boolean(choix.dispo || choix.promo) : cle !== 'tri' && choix[cle].length > 0);

	function montrer() {
		const visibles = cartes.filter((carte) => { carte.hidden = !CabFiltre.convient(carte, choix); return !carte.hidden; });
		grille.append(...(ordre[choix.tri] ? [...cartes].sort(ordre[choix.tri]) : cartes));
		page.querySelector('[data-rien]').hidden = visibles.length > 0;
		boutons.forEach((b) => {
			const { filtre, valeur } = b.dataset;
			const liste = LISTES.includes(filtre);
			const actif = liste ? choix[filtre].includes(valeur) : choix[filtre] === valeur;
			b.setAttribute('aria-pressed', actif);
			const compte = b.querySelector('[data-compte]');
			if (!compte) return;
			/* Combien de modèles si on ne prenait que ce choix, les autres réponses gardées. */
			const nombre = cartes.filter((carte) => CabFiltre.convient(carte, { ...choix, [filtre]: liste ? [valeur] : valeur })).length;
			compte.textContent = nombre;
			b.disabled = !nombre && !actif;
		});
		page.querySelectorAll('[data-dit]').forEach((dit) => {
			dit.textContent = dire(dit.dataset.dit) || dit.dataset.vide;
			dit.parentElement.classList.toggle('est-pris', pose(dit.dataset.dit));
		});
		page.querySelector('.tout-effacer').hidden = !['budget', 'usage', 'dispo', ...LISTES].some(pose);
		const phrase = visibles.length ? `Voir ${visibles.length} article${visibles.length > 1 ? 's' : ''}` : 'Aucun article';
		page.querySelectorAll('[data-voir]').forEach((v) => { v.textContent = phrase; });
	}
	function changer() {
		const adresse = new URL(location.href);
		Object.entries(choix).forEach(([cle, valeur]) => (valeur.length ? adresse.searchParams.set(cle, [valeur].flat().join(',')) : adresse.searchParams.delete(cle)));
		history.replaceState(null, '', adresse);
		montrer();
	}

	const VIDE = { budget: '', usage: '', dispo: '', promo: '', ...Object.fromEntries(LISTES.map((cle) => [cle, []])) };
	page.addEventListener('click', (e) => {
		const efface = e.target.closest('[data-effacer]');
		if (efface) {
			const cles = { '': Object.keys(VIDE), dispo: ['dispo', 'promo'] }[efface.dataset.effacer] ?? [efface.dataset.effacer];
			cles.forEach((cle) => { choix[cle] = VIDE[cle]; });
			if (cles.includes('budget')) prix.poser('');
			changer();
			return;
		}
		const bouton = e.target.closest('[data-filtre]');
		if (!bouton) return;
		const { filtre, valeur } = bouton.dataset;
		if (LISTES.includes(filtre)) choix[filtre] = choix[filtre].includes(valeur) ? choix[filtre].filter((v) => v !== valeur) : [...choix[filtre], valeur];
		else choix[filtre] = filtre !== 'tri' && choix[filtre] === valeur ? '' : valeur;
		changer();
	});
	prix.poser(choix.budget);
	montrer();
})();
