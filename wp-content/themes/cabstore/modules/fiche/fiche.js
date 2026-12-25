/* Relie les boutons de choix aux menus natifs de WooCommerce, et tient prix, récapitulatif et barre d'achat à jour. */
(($) => {
	const page = document.querySelector('.fiche-page');
	const form = page.querySelector('.variations_form');
	const tous = (selecteur) => page.querySelectorAll(selecteur);
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);

	page.querySelector('[data-partage]').addEventListener('click', async (e) => {
		const mot = e.currentTarget.querySelector('span');
		if (navigator.share) { navigator.share({ title: document.title, url: location.href }).catch(() => {}); return; }
		await navigator.clipboard.writeText(location.href);
		mot.textContent = 'Lien copié';
		setTimeout(() => { mot.textContent = 'Partager'; }, 1800);
	});

	/* Les photos. */
	function montrerPhoto(adresse) {
		const image = page.querySelector('.galerie__image');
		if (!image || image.src === adresse) return;
		image.removeAttribute('srcset');
		image.src = adresse;
		page.querySelectorAll('[data-recap-photo] img').forEach((i) => { i.removeAttribute('srcset'); i.src = adresse; });
		image.parentElement.style.animation = 'none';
		requestAnimationFrame(() => { image.parentElement.style.animation = ''; });
	}
	tous('.galerie__mini').forEach((mini) => mini.addEventListener('click', () => {
		page.querySelector('.galerie__mini.est-active')?.classList.remove('est-active');
		mini.classList.add('est-active');
		montrerPhoto(mini.dataset.image);
	}));

	/* La barre d'achat paraît quand le vrai bouton n'est pas à l'écran. */
	const vrai = page.querySelector('.single_add_to_cart_button');
	const barre = page.querySelector('[data-achat]');
	if (vrai && barre) {
		new IntersectionObserver(([vue]) => barre.classList.toggle('est-la', !vue.isIntersecting)).observe(vrai);
		barre.querySelector('[data-acheter]').addEventListener('click', () => vrai.click());
	}

	if (!form) return;
	const groupes = [...form.querySelectorAll('.choix')];
	const versions = JSON.parse(form.dataset.product_variations) || [];
	const menu = (groupe) => form.querySelector(`select[name="${groupe.dataset.pour}"]`);
	const envois = [...form.querySelectorAll('[name=cab_envoi]')];
	const envoi = () => envois.find((e) => e.checked);
	let version = null;

	const choisis = () => Object.fromEntries(groupes.map((g) => [g.dataset.pour, menu(g).value]));
	const trouver = (voulu) => versions.find((v) => Object.entries(voulu).every(([nom, valeur]) => !v.attributes[nom] || v.attributes[nom] === valeur));
	const supplement = () => Number(form.querySelector('[name=cab_batterie]:checked')?.dataset.supplement || 0);

	/* Un état dit son prix. Une capacité dit ce qu'elle ajoute au prix en cours : c'est l'écart qui décide. */
	function direPrix(v, actif, entier) {
		if (!v) return '';
		if (!v.is_in_stock) return 'Épuisé';
		if (entier) return euros(v.display_price);
		const ecart = actif || !version ? 0 : v.display_price - version.display_price;
		return ecart ? `${ecart > 0 ? '+' : '−'} ${euros(Math.abs(ecart))}` : actif ? 'Choisi' : 'Même prix';
	}

	function dessiner() {
		const voulu = choisis();
		groupes.forEach((groupe) => {
			const etiquette = groupe.closest('tr').querySelector('label');
			groupe.querySelectorAll('.choix__bouton').forEach((bouton) => {
				const actif = voulu[groupe.dataset.pour] === bouton.dataset.valeur;
				const v = trouver({ ...voulu, [groupe.dataset.pour]: bouton.dataset.valeur });
				bouton.setAttribute('aria-checked', actif);
				bouton.disabled = !v;
				bouton.classList.toggle('est-absent', Boolean(v && !v.is_in_stock));
				const prix = bouton.querySelector('.choix__prix');
				if (prix) prix.textContent = direPrix(v, actif, groupe.classList.contains('choix--etat'));
				if (actif && 'texte' in bouton.dataset) { const dit = groupe.nextElementSibling; dit.textContent = bouton.dataset.texte; dit.hidden = !bouton.dataset.texte; }
				if (actif && groupe.classList.contains('choix--couleur')) etiquette.dataset.choisi = bouton.dataset.nom;
			});
		});
		const couleur = voulu.attribute_pa_couleur;
		const vues = [...tous('[data-couleur]')];
		const vue = vues.find((v) => v.dataset.couleur === couleur);
		if (vue) {
			vues.forEach((v) => { v.hidden = v !== vue; });
			page.querySelector('[data-recap-photo]').innerHTML = vue.innerHTML;
		}
		if (version) recapituler();
	}

	function recapituler() {
		const prix = version.display_price + supplement();
		const neuf = Number(page.querySelector('[data-neuf]')?.dataset.neuf || 0);
		const garantie = form.querySelector('[data-garantie]');
		const mode = envoi();
		tous('[data-prix]').forEach((e) => { e.textContent = euros(prix); });
		tous('[data-economie]').forEach((e) => { e.hidden = neuf <= prix; e.textContent = `${euros(neuf - prix)} d'économie`; });
		garantie.hidden = !version.cab_garantie;
		garantie.textContent = `Garantie ${version.cab_garantie} mois`;
		if (version.cab_garantie) page.querySelector('[data-garantie-courte] b').textContent = garantie.textContent;
		const phrase = groupes.map((g) => g.querySelector('[aria-checked=true]')?.dataset.nom).filter(Boolean).join(' · ');
		tous('[data-choix]').forEach((e) => { e.textContent = phrase; });
		form.querySelector('[data-envoi]').textContent = version.is_in_stock ? (mode?.dataset.nom ?? 'Livraison ou retrait') : 'Cette version est épuisée';
		form.querySelector('[data-delai-dit]').textContent = version.is_in_stock ? (mode?.dataset.delai ?? '') : 'Essayez une autre couleur ou un autre état.';
		vrai.textContent = version.is_in_stock ? 'Ajouter au panier' : 'Indisponible';
	}

	/* « Uniquement en magasin » et la livraison s'accordent : choisir l'un corrige l'autre. */
	function accorder(depuisEnvoi) {
		const retrait = envois.find((e) => e.dataset.retrait === '1');
		if (!version?.cab_magasin || !retrait || retrait.checked) return;
		if (depuisEnvoi) form.querySelector('.choix--etat .choix__bouton:not([data-magasin], :disabled)')?.click();
		else retrait.checked = true;
	}

	groupes.forEach((groupe) => groupe.addEventListener('click', (e) => {
		const bouton = e.target.closest('.choix__bouton');
		if (bouton) $(menu(groupe)).val(bouton.dataset.valeur).trigger('change');
	}));
	form.addEventListener('change', (e) => {
		if (e.target.name === 'cab_envoi') accorder(true);
		if (e.target.name?.startsWith('cab_') && version) recapituler();
	});
	$(form)
		.on('found_variation', (e, v) => { version = v; if (v.image?.src && v.image_id) montrerPhoto(v.image.src); accorder(false); dessiner(); })
		.on('reset_data', () => { version = null; })
		.on('woocommerce_update_variation_values', dessiner);
	dessiner();
})(jQuery);
