/* Le filtre commun à l'accueil et aux rayons : une carte convient si une même version réunit tous les choix. */
window.CabFiltre = {
	convient(carte, choix) {
		const [bas, haut] = (choix.budget || '-').split('-').map((n) => (n ? Number(n) : null));
		const dans = (liste, valeur) => !liste?.length || liste.includes(valeur);
		if (choix.promo && carte.dataset.promo !== '1') return false;
		if (choix.usage && !carte.dataset.usages.split(' ').includes(choix.usage)) return false;
		return JSON.parse(carte.dataset.versions).some(([prix, stock, capacite, couleur, etat]) =>
			(bas === null || prix >= bas) && (haut === null || prix <= haut) && (!choix.dispo || stock)
			&& dans(choix.capacite, capacite) && dans(choix.couleur, couleur) && dans(choix.etat, etat));
	},
	prix: (carte) => Math.min(...JSON.parse(carte.dataset.versions).map(([prix]) => prix)),
};

/*
 * Le sélecteur de prix. Le diagramme compte les versions en vente à chaque prix ; hors de la plage, les barres s'éteignent.
 * Il dit son choix sous la forme « 200-400 » ; un bout laissé au bord ne compte pas (« -400 », « 200- », « »).
 */
window.CabPrix = (boite, cartes, dire) => {
	const PAS = 10;
	const BARRES = 28;
	const prix = cartes.flatMap((carte) => JSON.parse(carte.dataset.versions).map(([p]) => p));
	if (new Set(prix).size < 2) { boite.hidden = true; return { poser() {} }; }
	const min = Math.floor(Math.min(...prix) / PAS) * PAS;
	const max = Math.ceil(Math.max(...prix) / PAS) * PAS;
	const zone = boite.querySelector('.prix__barres');
	const pistes = { bas: boite.querySelector('[data-bout=bas]'), haut: boite.querySelector('[data-bout=haut]') };
	const montants = { bas: boite.querySelector('[data-montant=bas]'), haut: boite.querySelector('[data-montant=haut]') };
	const borner = (n) => Math.min(max, Math.max(min, n));

	const large = (max - min) / BARRES;
	const comptes = Array(BARRES).fill(0);
	prix.forEach((p) => { comptes[Math.min(BARRES - 1, Math.floor((p - min) / large))] += 1; });
	const sommet = Math.max(...comptes);
	const barres = comptes.map((n) => {
		const barre = document.createElement('i');
		barre.style.height = n ? `${18 + 82 * n / sommet}%` : '4px';
		return barre;
	});
	zone.replaceChildren(...barres);
	Object.values(pistes).forEach((p) => { p.min = min; p.max = max; p.step = PAS; });

	function dessiner() {
		const bas = Number(pistes.bas.value);
		const haut = Number(pistes.haut.value);
		montants.bas.value = bas;
		montants.haut.value = haut;
		barres.forEach((barre, i) => barre.classList.toggle('est-hors', min + (i + 1) * large <= bas || min + i * large >= haut));
		boite.style.setProperty('--bas', (bas - min) / (max - min));
		boite.style.setProperty('--haut', (haut - min) / (max - min));
		/* Les deux poignées au même endroit, à droite : celle du bas passe devant, sinon rien ne bougerait plus. */
		pistes.bas.style.zIndex = bas > (min + max) / 2 ? 2 : '';
	}
	function choisir(bout, valeur) {
		const n = borner(valeur);
		pistes[bout].value = bout === 'bas' ? Math.min(n, pistes.haut.value) : Math.max(n, pistes.bas.value);
		dessiner();
		const bas = Number(pistes.bas.value);
		const haut = Number(pistes.haut.value);
		dire(bas === min && haut === max ? '' : `${bas === min ? '' : bas}-${haut === max ? '' : haut}`);
	}
	Object.entries(pistes).forEach(([bout, piste]) => piste.addEventListener('input', () => choisir(bout, Number(piste.value))));
	Object.entries(montants).forEach(([bout, champ]) => {
		champ.addEventListener('change', () => choisir(bout, Number(champ.value.replace(/\D/g, '')) || (bout === 'bas' ? min : max)));
		champ.addEventListener('focus', () => champ.select());
	});
	/* Toucher le diagramme amène la poignée la plus proche. */
	zone.addEventListener('click', (e) => {
		const { left, width } = zone.getBoundingClientRect();
		const n = Math.round((min + (max - min) * (e.clientX - left) / width) / PAS) * PAS;
		choisir(Math.abs(n - pistes.bas.value) <= Math.abs(n - pistes.haut.value) ? 'bas' : 'haut', n);
	});
	return {
		poser(budget) {
			const [bas, haut] = (budget || '-').split('-');
			pistes.bas.value = borner(bas ? Number(bas) : min);
			pistes.haut.value = Math.max(borner(haut ? Number(haut) : max), pistes.bas.value);
			dessiner();
		},
	};
};
