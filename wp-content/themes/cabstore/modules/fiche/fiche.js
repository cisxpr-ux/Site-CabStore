/*
 * Une fiche : relie les boutons de choix aux menus natifs de WooCommerce, tient la barre d'achat à jour, et montre en face de chaque question l'image de la réponse prise.
 * La galerie est dans modules/galerie, les images dans vues.php. Appelée pour la page produit (en bas), et pour chaque fiche ouverte dans la fenêtre (modules/apercu).
 */
window.CabFiche = (page) => {
	const $ = jQuery;
	const form = page.querySelector('.variations_form');
	const tous = (selecteur) => page.querySelectorAll(selecteur);
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);

	const galerie = CabGalerie(page);

	const vrai = page.querySelector('.single_add_to_cart_button');
	/* Hors des pages de WooCommerce, son bouton n'a pas notre dessin : il en prend la classe. */
	vrai?.classList.add('bouton');

	/* Les chevrons des bandes de la fiche. */
	tous('.glisse').forEach((zone) => {
		const bande = zone.querySelector('.bande');
		const chevrons = [...zone.querySelectorAll('[data-glisse]')];
		const regler = () => {
			chevrons[0].disabled = bande.scrollLeft < 4;
			chevrons[1].disabled = bande.scrollLeft + bande.clientWidth > bande.scrollWidth - 4;
			const inutiles = chevrons.every((c) => c.disabled);
			chevrons.forEach((c) => { c.hidden = inutiles; });
		};
		chevrons.forEach((c) => c.addEventListener('click', () => bande.scrollBy({ left: c.dataset.glisse * bande.clientWidth * .8, behavior: 'smooth' })));
		bande.addEventListener('scroll', regler, { passive: true });
		new ResizeObserver(regler).observe(bande);
	});

	/* Les rails de la fenêtre « Livraison » (modules/livraison) : sa feuille montre ce qu'ils prennent. */
	tous('.livraison .rail').forEach((rail) => rail.addEventListener('click', (e) => { const mot = e.target.closest('button'); if (mot) CabRail(rail, mot); }));

	/* Au pied de chaque carte, le nom de l'étape suivante ; un appui y descend. */
	const etapes = [...tous('.rangee:not(.rangee--seule), .fiche__achat')];
	etapes.forEach((etape, i) => {
		const suite = etape.querySelector('.rangee__suite'), apres = etapes[i + 1], nom = apres?.querySelector('.fiche__question')?.textContent;
		if (!suite || !nom) return;
		suite.firstElementChild.textContent = nom;
		suite.hidden = false;
		suite.addEventListener('click', () => apres.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
	});

	/* En face de chaque question, l'image de sa réponse. Une réponse prise ne change que celle-là. */
	const rangees = [...tous('.rangee')].filter((r) => r.querySelector('.face__vue'));
	function montrer() {
		rangees.forEach((r) => {
			const reponse = r.querySelector('[aria-checked=true]')?.dataset.valeur ?? r.querySelector('input:checked')?.value;
			const vues = [...r.querySelectorAll('.face__vue')];
			const vue = vues.find((v) => v.dataset.reponse === reponse);
			if (vue) vues.forEach((v) => v.classList.toggle('est-vue', v === vue));
			r.querySelectorAll('.vignettes button').forEach((v) => v.classList.toggle('est-active', v.dataset.reponse === reponse));
		});
	}
	/* Toucher une vignette, c'est toucher la réponse qu'elle montre. */
	rangees.forEach((r) => r.querySelector('.vignettes')?.addEventListener('click', (e) => {
		const reponse = e.target.closest('button')?.dataset.reponse;
		if (reponse) r.querySelector(`[data-valeur="${CSS.escape(reponse)}"], input[value="${CSS.escape(reponse)}"]`)?.click();
	}));
	const formulaire = page.querySelector('form.cart');
	formulaire?.addEventListener('change', montrer);

	/* Le prix, options comprises, partout où il se lit : la même règle pour une version et pour un produit simple. */
	const recap = page.querySelector('.recap');
	if (!recap) return;
	function compter(base) {
		const prix = [...tous('[data-option]:checked')].reduce((somme, o) => somme + Number(o.dataset.supplement), base);
		tous('[data-prix]').forEach((e) => { e.textContent = euros(prix); });
		tous('[data-avant]').forEach((e) => { e.hidden = Number(recap.dataset.neuf) <= prix; });
	}
	if (!form) {
		const dire = () => compter(Number(recap.dataset.base));
		formulaire.addEventListener('change', dire);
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

	/* Rien de choisi : la version la moins chère en stock, celle dont le prix est affiché. */
	if (versions.length && groupes.every((g) => !menu(g).value)) {
		const [moindre] = [...versions].sort((a, b) => b.is_in_stock - a.is_in_stock || a.display_price - b.display_price);
		groupes.forEach((g) => { menu(g).value = moindre.attributes[g.dataset.pour] || g.firstElementChild.dataset.valeur; });
	}

	const choisis = () => Object.fromEntries(groupes.map((g) => [g.dataset.pour, menu(g).value]));
	const trouver = (voulu) => versions.find((v) => Object.entries(voulu).every(([nom, valeur]) => !v.attributes[nom] || v.attributes[nom] === valeur));

	/* Un état dit son prix. Une capacité dit ce qu'elle ajoute au prix en cours : c'est l'écart qui décide ; celle qu'on a prise ne dit rien. Tant que rien n'est choisi, chacune dit son prix. */
	function direPrix(ou, v, actif, entier) {
		const ecart = !v || actif || !version ? 0 : v.display_price - version.display_price;
		const montant = !v?.is_in_stock ? '' : entier || !version ? euros(v.display_price) : ecart ? `${ecart > 0 ? '+' : '−'} ${euros(Math.abs(ecart))}` : '';
		ou.classList.toggle('est-prix', Boolean(montant));
		ou.textContent = montant || (!v ? '' : !v.is_in_stock ? 'Épuisé' : actif ? '' : 'Même prix');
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
				if (prix) direPrix(prix, v, actif, groupe.classList.contains('choix--etat'));
				if (actif && bouton.dataset.texte) { const dit = groupe.parentElement.querySelector('.choix__dit'); dit.textContent = bouton.dataset.texte; dit.hidden = false; }
			});
		});
		const couleur = voulu.attribute_pa_couleur;
		const dessins = [...tous('.galerie [data-couleur]')];
		const vue = dessins.find((v) => v.dataset.couleur === couleur);
		if (vue) {
			dessins.forEach((v) => { v.hidden = v !== vue; });
			tous('[data-recap-photo]').forEach((e) => { e.innerHTML = vue.innerHTML; });
		}
		tous('[data-choisi]').forEach((e) => { e.textContent = groupes.map((g) => g.querySelector('[aria-checked=true]')?.dataset.nom).filter(Boolean).join(' · '); });
		if (version) recapituler();
		montrer();
	}

	function recapituler() {
		compter(version.display_price);
		tous('[data-stock]').forEach((e) => { e.textContent = version.is_in_stock ? 'En stock' : 'Épuisé'; });
		vrai.textContent = version.is_in_stock ? 'Ajouter au panier' : 'Indisponible';
		tous('[data-garantie]').forEach((e) => { e.textContent = version.cab_garantie ? `${version.cab_garantie} mois` : '2 ans'; });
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
