/*
 * Une fiche : relie les boutons de choix aux menus natifs de WooCommerce, et tient la caisse et la barre d'achat à jour. La galerie est dans modules/galerie.
 * Appelée pour la page produit (en bas), et pour chaque fiche ouverte dans la fenêtre (modules/apercu).
 */
window.CabFiche = (page) => {
	const $ = jQuery;
	const form = page.querySelector('.variations_form');
	const tous = (selecteur) => page.querySelectorAll(selecteur);
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);


	const galerie = CabGalerie(page);

	/* La note mène aux avis, dans leur fenêtre. */
	page.querySelector('.woocommerce-review-link')?.addEventListener('click', (e) => { e.preventDefault(); page.querySelector('dialog.avis').showModal(); });

	/* Le nom est-il passé, le vrai bouton est-il à l'écran ? La mise en page décide laquelle des deux barres d'achat se montre. */
	const vrai = page.querySelector('.single_add_to_cart_button');
	/* Hors des pages de WooCommerce, son bouton n'a pas notre dessin : il en prend la classe. */
	vrai?.classList.add('bouton');
	const acheter = page.querySelector('[data-acheter]');
	if (vrai && acheter) {
		const fiche = page.querySelector('.fiche');
		new IntersectionObserver(([vu]) => fiche.classList.toggle('bouton-vu', vu.isIntersecting)).observe(vrai);
		/* Sous la bande du haut, le nom ne se lit plus ; une fiche encore cachée n'a pas de hauteur. */
		new IntersectionObserver(([vu]) => fiche.classList.toggle('titre-passe', !vu.isIntersecting && vu.boundingClientRect.height > 0), { root: page.closest('dialog') && page.querySelector('.fiche__droite'), rootMargin: '-64px 0px 0px' }).observe(page.querySelector('.fiche__titre'));
		acheter.addEventListener('click', () => vrai.click());
	}

	/* Les chevrons d'une bande de la fiche. */
	const bande = page.querySelector('.verifie .bande');
	if (bande) {
		const chevrons = [...tous('[data-glisse]')];
		const regler = () => {
			chevrons[0].disabled = bande.scrollLeft < 4;
			chevrons[1].disabled = bande.scrollLeft + bande.clientWidth > bande.scrollWidth - 4;
			chevrons.forEach((c) => { c.hidden = chevrons.every((x) => x.disabled); });
		};
		chevrons.forEach((c) => c.addEventListener('click', () => bande.scrollBy({ left: c.dataset.glisse * bande.clientWidth * .8, behavior: 'smooth' })));
		bande.addEventListener('scroll', regler, { passive: true });
		new ResizeObserver(regler).observe(bande);
	}

	/* Le prix, ce qu'on gagne, et les choix en étiquettes : la même caisse pour une version et pour un produit simple, options comprises. */
	const recap = page.querySelector('.recap');
	if (!recap) return;
	const options = () => [...tous('[data-option]:checked')];
	function compter(base, choix = []) {
		const prix = options().reduce((somme, o) => somme + Number(o.dataset.supplement), base);
		const neuf = Number(recap.dataset.neuf);
		tous('[data-prix]').forEach((e) => { e.textContent = euros(prix); });
		tous('[data-economie]').forEach((e) => { e.hidden = neuf <= prix; e.textContent = `${euros(neuf - prix)} d'économie`; });
		tous('[data-avant]').forEach((e) => { e.hidden = neuf <= prix; });
		tous('[data-choix]').forEach((e) => { e.textContent = choix.map(([mot]) => mot).join(' · '); });
		page.querySelector('[data-etiquettes]').replaceChildren(...[...choix, ...options().map((o) => [o.dataset.court, o.closest('fieldset')])].map(([mot, question]) => {
			const etiquette = Object.assign(document.createElement('button'), { type: 'button', textContent: mot });
			etiquette.addEventListener('click', () => question.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
			return etiquette;
		}));
	}
	if (!form) {
		const dire = () => compter(Number(recap.dataset.base));
		page.querySelector('form.cart').addEventListener('change', dire);
		dire();
		return;
	}
	const envois = [...tous('[name=cab_envoi]')];
	const groupes = [...form.querySelectorAll('.choix')];
	const versions = JSON.parse(form.dataset.product_variations) || [];
	const menu = (groupe) => form.querySelector(`select[name="${groupe.dataset.pour}"]`);
	let version = null;
	/* La photo de la dernière version : changer de capacité ne chasse pas la vue qu'on regarde. */
	let photo = '';

	/* La version que porte l'adresse (celle de la carte touchée) : choisie avant que WooCommerce ne lise les menus, sa photo déjà là. */
	new URLSearchParams(location.search).forEach((valeur, nom) => {
		const liste = form.querySelector(`select[name="${CSS.escape(nom)}"]`);
		if (![...liste?.options ?? []].some((o) => o.value === valeur)) return;
		liste.value = valeur;
		galerie.montrerChoix(nom, valeur);
	});

	const choisis = () => Object.fromEntries(groupes.map((g) => [g.dataset.pour, menu(g).value]));
	const trouver = (voulu) => versions.find((v) => Object.entries(voulu).every(([nom, valeur]) => !v.attributes[nom] || v.attributes[nom] === valeur));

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
			groupe.querySelectorAll('.choix__bouton').forEach((bouton) => {
				const actif = voulu[groupe.dataset.pour] === bouton.dataset.valeur;
				const v = trouver({ ...voulu, [groupe.dataset.pour]: bouton.dataset.valeur });
				bouton.setAttribute('aria-checked', actif);
				bouton.disabled = !v;
				bouton.classList.toggle('est-absent', Boolean(v && !v.is_in_stock));
				const prix = bouton.querySelector('.choix__prix');
				if (prix) prix.textContent = direPrix(v, actif, groupe.classList.contains('choix--etat'));
				if (actif && 'texte' in bouton.dataset) { const dit = groupe.nextElementSibling; dit.textContent = bouton.dataset.texte; dit.hidden = !bouton.dataset.texte; }
			});
		});
		const couleur = voulu.attribute_pa_couleur;
		const vues = [...tous('[data-couleur]')];
		const vue = vues.find((v) => v.dataset.couleur === couleur);
		if (vue) {
			vues.forEach((v) => { v.hidden = v !== vue; });
			tous('[data-recap-photo]').forEach((e) => { e.innerHTML = vue.innerHTML; });
		}
		if (version) recapituler();
	}

	function recapituler() {
		/* L'état d'abord : c'est lui qui fait le prix. */
		compter(version.display_price, [...groupes].sort((a, b) => b.matches('.choix--etat') - a.matches('.choix--etat')).map((g) => [g.querySelector('[aria-checked=true]')?.dataset.court, g.closest('tr')]).filter(([mot]) => mot));
		vrai.textContent = version.is_in_stock ? 'Ajouter au panier' : 'Indisponible';
		if (acheter) acheter.disabled = !version.is_in_stock;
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
		.on('found_variation', (e, v) => { version = v; if (v.image?.src && v.image_id && v.image.src !== photo) galerie.montrer(v.image.src); photo = v.image?.src; accorder(false); dessiner(); })
		.on('reset_data', () => { version = null; })
		.on('woocommerce_update_variation_values', dessiner);
	dessiner();
};
document.querySelectorAll('main .fiche-page').forEach(CabFiche);
