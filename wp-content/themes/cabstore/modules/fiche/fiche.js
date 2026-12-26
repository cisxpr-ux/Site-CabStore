/* Relie les boutons de choix aux menus natifs de WooCommerce, et tient la galerie, la caisse et la barre d'achat à jour. */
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

	/* Les photos : une vignette qui montre une couleur la choisit ; au doigt, on glisse de l'une à l'autre. */
	const minis = [...tous('.galerie__mini')];
	function montrerPhoto(adresse, sens = 0) {
		minis.forEach((m) => m.classList.toggle('est-active', m.dataset.image === adresse));
		const image = page.querySelector('.galerie__image');
		if (!image || image.src === adresse) return;
		image.removeAttribute('srcset');
		image.src = adresse;
		page.querySelectorAll('[data-recap-photo] img').forEach((i) => { i.removeAttribute('srcset'); i.src = adresse; });
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) image.parentElement.animate([{ opacity: 0, transform: sens ? `translateX(${sens * 48}px)` : 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.23, 1, .32, 1)' });
	}
	function prendre(mini, sens) {
		const choix = mini.dataset.pour && page.querySelector(`.choix[data-pour="${mini.dataset.pour}"] [data-valeur="${mini.dataset.choixPhoto}"]`);
		montrerPhoto(mini.dataset.image, sens);
		if (choix && !choix.disabled) choix.click();
	}
	minis.forEach((mini) => mini.addEventListener('click', () => prendre(mini)));
	const vue = page.querySelector('.galerie__vue');
	if (minis.length > 1) {
		let depart = null;
		const suivre = (x) => { vue.firstElementChild.style.translate = x ? `${x}px` : ''; };
		vue.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') depart = e.clientX; });
		vue.addEventListener('pointermove', (e) => { if (depart !== null) suivre((e.clientX - depart) * .6); });
		vue.addEventListener('pointerup', (e) => {
			if (depart === null) return;
			const ecart = e.clientX - depart;
			depart = null;
			suivre(0);
			if (Math.abs(ecart) < 40) return;
			const sens = ecart < 0 ? 1 : -1;
			const suivante = minis[minis.findIndex((m) => m.classList.contains('est-active')) + sens];
			if (suivante) prendre(suivante, sens);
		});
		vue.addEventListener('pointercancel', () => { depart = null; suivre(0); });
	}

	/* La barre d'achat paraît quand le vrai bouton n'est pas à l'écran. */
	const vrai = page.querySelector('.single_add_to_cart_button');
	const barre = page.querySelector('[data-achat]');
	if (vrai && barre) {
		new IntersectionObserver(([vue]) => barre.classList.toggle('est-la', !vue.isIntersecting)).observe(vrai);
		barre.querySelector('[data-acheter]').addEventListener('click', () => vrai.click());
	}

	/* L'envoi choisi, redit dans la caisse ; un produit simple n'a que ça à tenir. */
	const envois = [...tous('[name=cab_envoi]')];
	const envoi = () => envois.find((e) => e.checked);
	function direEnvoi() {
		const mode = envoi();
		page.querySelector('[data-envoi]').textContent = mode?.dataset.nom ?? 'Livraison ou retrait';
		page.querySelector('[data-delai-dit]').textContent = mode?.dataset.delai ?? '';
		page.querySelector('[data-cout-dit]').textContent = mode?.dataset.cout ?? '';
	}
	if (!form) { envois.forEach((e) => e.addEventListener('change', direEnvoi)); return; }
	const groupes = [...form.querySelectorAll('.choix')];
	const versions = JSON.parse(form.dataset.product_variations) || [];
	const menu = (groupe) => form.querySelector(`select[name="${groupe.dataset.pour}"]`);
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
				if (actif && groupe.matches('.choix--couleur')) etiquette.dataset.choisi = bouton.dataset.nom;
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
		tous('[data-prix]').forEach((e) => { e.textContent = euros(prix); });
		tous('[data-economie]').forEach((e) => { e.hidden = neuf <= prix; e.textContent = `${euros(neuf - prix)} d'économie`; });
		if (version.cab_garantie) {
			form.querySelector('[data-garantie]').textContent = `${version.cab_garantie} mois`;
			page.querySelector('[data-garantie-courte] b').textContent = `Garantie ${version.cab_garantie} mois`;
		}
		const phrase = groupes.map((g) => g.querySelector('[aria-checked=true]')?.dataset.nom).filter(Boolean).join(' · ');
		tous('[data-choix]').forEach((e) => { e.textContent = phrase; });
		direEnvoi();
		if (!version.is_in_stock) {
			form.querySelector('[data-envoi]').textContent = 'Cette version est épuisée';
			form.querySelector('[data-delai-dit]').textContent = 'Essayez une autre couleur ou un autre état.';
			form.querySelector('[data-cout-dit]').textContent = '';
		}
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
