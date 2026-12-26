/* Le filtre commun à l'accueil et aux rayons : une carte convient si une même version réunit tous les choix, et c'est elle qu'elle montre. */
window.CabFiltre = {
	/* La version qui répond à tous les choix : la moins chère, en stock d'abord. */
	version(carte, choix) {
		const { budget, usage, dispo, promo, tri, ...attributs } = choix;
		const [bas, haut] = (budget || '-').split('-').map((n) => (n ? Number(n) : null));
		/* Une version sans valeur accepte tout : c'est « n'importe laquelle » dans WooCommerce. */
		const dans = (liste, valeur) => !liste.length || valeur === '' || [valeur].flat().some((v) => liste.includes(v));
		if (usage && !carte.dataset.usages.split(' ').includes(usage)) return undefined;
		return JSON.parse(carte.dataset.versions).filter(([prix, stock, valeurs, , , , , avant]) =>
			(!promo || avant) && (bas === null || prix >= bas) && (haut === null || prix <= haut) && (!dispo || stock)
			&& Object.entries(attributs).every(([cle, liste]) => dans(liste, valeurs[cle])))
			.sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
	},
	convient: (carte, choix) => Boolean(CabFiltre.version(carte, choix)),
	prix: (carte) => Number(carte.dataset.prix ?? Math.min(...JSON.parse(carte.dataset.versions).map(([prix]) => prix))),
	/* La carte montre cette version-là : son prix exact, ses mots, sa photo, et la fiche s'ouvrira dessus. */
	montrer(carte, version) {
		const [prix, stock, valeurs, mots, court, garantie, ajout, avant] = version;
		const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
		carte.dataset.prix = prix;
		carte.querySelector('.prix-etiquette').textContent = euros(prix);
		/* Barré : le prix d'avant la promotion, sinon celui du neuf ; plus bas que le prix de la version, il ne se montre pas. */
		const barre = avant || Number(carte.dataset.neuf);
		const economie = carte.querySelector('[data-economie]');
		economie.hidden = barre <= prix;
		economie.firstElementChild.textContent = `${avant ? 'Prix avant promotion' : 'Prix neuf'} : `;
		economie.lastElementChild.textContent = euros(barre);
		const promotion = carte.querySelector('.produit__etiquette--promo');
		if (promotion) promotion.hidden = !avant;
		if (mots) {
			const dit = carte.querySelector('[data-mots]');
			dit.dataset.mots = mots;
			dit.textContent = court;
		}
		const sur = carte.querySelector('[data-sur]');
		sur.textContent = !stock ? 'Sur commande' : sur.dataset.reste || (garantie ? `Garanti ${garantie} mois` : '');
		/* « Ajouter » prend la version montrée ; un choix resté ouvert se fait sur la fiche. */
		const form = carte.querySelector('[data-offre]');
		form.hidden = !stock || !ajout;
		if (!form.hidden) {
			form.dataset.offre = JSON.stringify({ ...JSON.parse(form.dataset.offre), prix, choix: ajout.choix, magasin: ajout.magasin });
			form.querySelectorAll('input').forEach((i) => i.remove());
			form.prepend(...Object.entries(ajout.champs).map(([name, value]) => Object.assign(document.createElement('input'), { type: 'hidden', name, value })));
		}
		/* Le sceau du grade ; un état commun à plusieurs versions n'en a pas. */
		const etats = [valeurs.etat].flat().filter(Boolean);
		const sceau = etats.length === 1 && document.getElementById('sceaux').content.querySelector(`[data-etat="${etats[0]}"]`)?.firstChild;
		carte.querySelector('[data-sceau]').replaceChildren(...(sceau ? [sceau.cloneNode(true)] : []));
		const pastilles = [...carte.querySelectorAll('[data-photo]')];
		const rang = pastilles.findIndex((p) => p.dataset.photo === valeurs.couleur);
		if (rang >= 0) {
			pastilles.forEach((p, i) => p.setAttribute('aria-pressed', i === rang));
			const bande = carte.querySelector('.produit__photos');
			if (Math.round(bande.scrollLeft / bande.clientWidth) !== rang) bande.scrollTo({ left: rang * bande.clientWidth, behavior: 'instant' });
		}
		carte.querySelectorAll('a').forEach((lien) => {
			const adresse = new URL(lien.href);
			adresse.searchParams.forEach((_, cle) => { const valeur = valeurs[cle.replace('attribute_pa_', '')]; if (typeof valeur === 'string') adresse.searchParams.set(cle, valeur); });
			lien.href = adresse;
		});
	},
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

/* « Caractéristiques techniques » : la fenêtre commune prend le nom et les lignes de la carte touchée, puis s'ouvre (data-ouvre, socle.js). */
document.addEventListener('click', (e) => {
	const lien = e.target.closest('.produit__technique');
	if (!lien) return;
	const fenetre = document.getElementById(lien.dataset.ouvre);
	fenetre.querySelector('h2').textContent = lien.closest('.produit').querySelector('h3').textContent;
	fenetre.querySelector('[data-technique]').replaceChildren(lien.nextElementSibling.content.cloneNode(true));
}, true);

/* Les photos d'une carte : la pastille amène la sienne, le doigt fait glisser, et le lien ouvre la fiche dans la couleur vue. */
(() => {
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const photos = (carte) => carte.querySelector('.produit__photos');
	/* Les photos suivantes se chargent dès qu'on touche la carte, pas avant. */
	const reveiller = (e) => { const carte = e.target.closest?.('.produit'); if (carte) photos(carte)?.querySelectorAll('[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); };
	document.addEventListener('pointerdown', reveiller, { passive: true });
	document.addEventListener('focusin', reveiller);
	document.addEventListener('click', (e) => {
		const pastille = e.target.closest('[data-photo]');
		if (!pastille) return;
		const bande = photos(pastille.closest('.produit'));
		bande.scrollTo({ left: [...pastille.parentElement.children].indexOf(pastille) * bande.clientWidth, behavior: calme.matches ? 'instant' : 'smooth' });
	});
	document.addEventListener('scroll', (e) => {
		if (!e.target.classList?.contains('produit__photos')) return;
		const carte = e.target.closest('.produit');
		const rang = Math.round(e.target.scrollLeft / e.target.clientWidth);
		const pastilles = [...carte.querySelectorAll('[data-photo]')];
		if (!pastilles[rang] || pastilles[rang].getAttribute('aria-pressed') === 'true') return;
		/* La même version dans cette couleur ; sinon la moins chère qui existe. */
		const couleur = [pastilles[rang].dataset.photo];
		const { mots } = carte.querySelector('[data-mots]').dataset;
		const meme = JSON.parse(carte.dataset.versions).find((v) => v[1] && v[2].couleur === couleur[0] && v[3] === mots);
		CabFiltre.montrer(carte, meme ?? CabFiltre.version(carte, { couleur }));
	}, { capture: true, passive: true });
})();
