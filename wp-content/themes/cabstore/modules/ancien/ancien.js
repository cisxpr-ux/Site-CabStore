/* Garde l'ancien appareil choisi, et le montre dans chaque bloc de la page. */
(() => {
	const CLE = 'cab-ancien';
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
	const enNombre = (texte) => Number(texte?.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
	const vides = new Map();
	let ancien = null, demande = false;
	try { ancien = JSON.parse(localStorage.getItem(CLE)); } catch { /* Sans mémoire, le choix vaut pour cette page. */ }

	function garder(choix) {
		ancien = choix;
		try { choix ? localStorage.setItem(CLE, JSON.stringify(choix)) : localStorage.removeItem(CLE); } catch { /* Même raison. */ }
		montrer();
	}
	/* Le prix d'à côté : celui que le bloc porte, celui du tiroir, ou celui de la fiche. */
	function aPayer(bloc) {
		return Number(bloc.dataset.ancien) || enNombre((bloc.closest('#panier')?.querySelector('[data-poche-total]') ?? bloc.closest('.fiche-page')?.querySelector('.fiche__prix [data-prix]'))?.textContent);
	}
	function montrer() {
		document.querySelectorAll('[data-ancien]').forEach((bloc) => {
			const trouver = (quoi) => bloc.querySelector(`[data-ancien-${quoi}]`), image = bloc.querySelector('.ancien__image');
			if (!vides.has(bloc)) vides.set(bloc, { nom: trouver('nom').textContent, valeur: trouver('valeur').textContent, image: image.innerHTML });
			const vide = vides.get(bloc), prix = aPayer(bloc);
			trouver('nom').textContent = ancien?.modele ?? vide.nom;
			trouver('valeur').textContent = ancien ? `Repris jusqu'à ${euros(ancien.prix)}` : vide.valeur;
			if (ancien?.photo) image.replaceChildren(Object.assign(new Image(), { src: ancien.photo, alt: '' }));
			else image.innerHTML = vide.image;
			trouver('compte').hidden = !ancien || !prix;
			if (ancien) trouver('reste').textContent = euros(Math.max(0, prix - ancien.prix));
		});
	}

	document.addEventListener('click', (e) => {
		const ouvre = e.target.closest('[data-modeles]');
		if (ouvre) demande = Boolean(ouvre.closest('[data-ancien]'));
		if (e.target.closest('[data-ancien-retirer]')) garder(null);
	}, true);
	/* Le tiroir des modèles demande qui prend le modèle touché. Sans prix connu, il mène au parcours d'estimation. */
	document.addEventListener('cab:modele', ({ detail }) => {
		if (!demande || !detail.prix) return;
		detail.pris = true;
		garder({ modele: detail.modele, prix: detail.prix, photo: detail.photo });
	});
	/* Un prix qui change (une autre version, une quantité) change le compte. */
	const veille = new MutationObserver(montrer);
	const veiller = () => document.querySelectorAll('.fiche__prix [data-prix], [data-poche-total]').forEach((p) => veille.observe(p, { childList: true, characterData: true, subtree: true }));
	window.jQuery?.(document.body).on('updated_cart_totals', montrer);
	document.addEventListener('cab:ancien', () => { veiller(); montrer(); });
	veiller();
	montrer();
})();
