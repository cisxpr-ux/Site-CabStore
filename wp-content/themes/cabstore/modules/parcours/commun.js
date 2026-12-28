/* Ce que toutes les pièces d'un parcours partagent : créer un élément, dessiner, ouvrir une fenêtre. */
window.CabParcours = (() => {
	const creer = (balise, reglages = {}, ...enfants) => {
		const e = Object.assign(document.createElement(balise), reglages);
		e.append(...enfants.filter(Boolean));
		return e;
	};
	/* Les dessins et les icônes viennent du thème, jamais du visiteur. */
	const dessin = (svg, classe) => creer('span', { className: classe, innerHTML: svg });
	const bouton = (reglages, ...enfants) => creer('button', { type: 'button', ...reglages }, ...enfants);
	const doux = (texte) => creer('span', { className: 'doux petit', textContent: texte });
	const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	/* Un point, à la ligne. */
	const phrases = (texte) => texte.split(/(?<=[.!?])\s+(?=\p{Lu})|\n/u).map((p) => creer('span', { className: 'phrase', textContent: p }));
	/** Une fenêtre qui s'ouvre et se jette : son titre, sa croix, son contenu. */
	function fenetre(titre, croix, ...corps) {
		const f = creer('dialog', { className: 'fenetre fenetre--parcours', ariaLabel: titre }, creer('div', { className: 'fenetre__tete' }, creer('h2', { textContent: titre }), bouton({ className: 'croix', ariaLabel: 'Fermer', innerHTML: croix })), ...corps);
		f.querySelector('.croix').addEventListener('click', () => f.close());
		f.addEventListener('close', () => f.remove());
		document.body.append(f);
		f.showModal();
		return f;
	}
	/* Une étape qui a sa pièce à elle (« piece » dans contenu/parcours) : pieces[nom]({ choix, prise, prendre, … }) rend ses éléments. */
	const pieces = {};
	/** « 19 € », « 19,90 € » : un prix se dit exact. */
	const euros = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
	return { creer, dessin, bouton, doux, calme, phrases, fenetre, pieces, euros };
})();
