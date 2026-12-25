/* Le filtre commun à l'accueil et aux rayons : une carte convient si une même version réunit tous les choix. */
window.CabFiltre = {
	convient(carte, choix) {
		const [bas, haut] = (choix.budget || '-').split('-').map((n) => (n ? Number(n) : null));
		const dans = (liste, valeur) => !liste?.length || liste.includes(valeur);
		if (choix.promo && carte.dataset.promo !== '1') return false;
		if (choix.usage && !carte.dataset.usages.split(' ').includes(choix.usage)) return false;
		return JSON.parse(carte.dataset.versions).some(([prix, stock, capacite, couleur, etat]) =>
			(bas === null || prix >= bas) && (haut === null || prix < haut) && (!choix.dispo || stock)
			&& dans(choix.capacite, capacite) && dans(choix.couleur, couleur) && dans(choix.etat, etat));
	},
	prix: (carte) => Math.min(...JSON.parse(carte.dataset.versions).map(([prix]) => prix)),
};
