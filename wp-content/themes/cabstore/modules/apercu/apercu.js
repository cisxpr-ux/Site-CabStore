/*
 * Un lien vers un produit ouvre sa fiche ici. L'historique fait foi : chaque fiche ouverte y pose un cran ({ apercu: rang, nom, photo }),
 * Retour revient d'un cran, fermer revient à la page. Au moindre échec, le navigateur va à la page du produit.
 */
(() => {
	/* Sur la page d'un produit, un lien mène à une page. Rechargée depuis la fenêtre, elle partage son historique : Retour recharge. */
	if (document.querySelector('main .fiche-page')) {
		const ici = location.pathname;
		window.addEventListener('popstate', () => { if (location.pathname !== ici) location.reload(); });
		return;
	}
	const fenetre = document.getElementById('apercu');
	const scene = fenetre.querySelector('.apercu__scene');
	const attente = fenetre.querySelector('template');
	const retour = fenetre.querySelector('.apercu__retour');
	/* Ce que la fiche demande à WooCommerce, et la fiche elle-même : pris sur la page du produit, chacun une seule fois. */
	const UTILES = /^(jquery-core|jquery-migrate|wc-jquery-blockui|underscore|wp-util|wc-single-product|wc-add-to-cart-variation|cab-galerie|cab-fiche)-js/;
	const pages = new Map();
	const titre = document.title;
	let demande = 0;

	const produit = (lien) => lien && !lien.target && !lien.hasAttribute('download') && lien.href.startsWith(CAB_APERCU.base) && lien.href.length > CAB_APERCU.base.length;
	const attendre = (ms) => new Promise((fini) => { setTimeout(fini, ms); });

	function chercher(adresse) {
		const { origin, pathname } = new URL(adresse);
		if (!pages.has(pathname)) {
			const page = fetch(origin + pathname).then(async (r) => {
				if (!r.ok) throw new Error(r.status);
				const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
				if (!doc.querySelector('.fiche')) throw new Error('Pas de fiche ici');
				return doc;
			});
			page.catch(() => pages.delete(pathname));
			pages.set(pathname, page);
		}
		return pages.get(pathname);
	}

	/* Un élément lu ailleurs ne s'exécute pas : on en pose une copie neuve, et on attend celles qui ont un fichier. */
	function poser(modele) {
		const copie = document.createElement(modele.localName);
		[...modele.attributes].forEach((a) => copie.setAttribute(a.name, a.value));
		copie.textContent = modele.textContent;
		copie.async = false;
		const pret = copie.src || copie.href ? new Promise((oui, non) => { copie.onload = oui; copie.onerror = non; }) : null;
		document.head.append(copie);
		return pret;
	}
	async function equiper(doc) {
		const manque = [...doc.querySelectorAll('link[rel=stylesheet][id], script[id]')].filter((e) => !document.getElementById(e.id)
			&& (e.localName === 'link' || e.type === 'text/template' || UTILES.test(e.id)));
		await Promise.all(manque.map(poser));
		/* Les scripts qui attendent la page (WooCommerce) finissent avant nous. */
		await new Promise((pret) => { jQuery(pret); });
	}
	let equipement = Promise.resolve();
	/* L'un après l'autre : deux fiches préparées ensemble ne chargent pas deux fois la même chose. */
	function preparer(adresse) {
		return chercher(adresse).then((doc) => {
			equipement = equipement.catch(() => {}).then(() => equiper(doc));
			return equipement.then(() => doc);
		});
	}

	function patienter({ nom, photo }) {
		const vide = attente.content.cloneNode(true);
		vide.querySelector('.fiche__titre').textContent = nom;
		vide.querySelector('.fiche__titre').style.setProperty('--long', (nom.length * .58).toFixed(1));
		vide.querySelector('.galerie__vue span').innerHTML = photo;
		scene.replaceChildren(vide);
	}

	/* La fiche se monte cachée, sous la photo qui attend, et paraît quand son prix et sa photo sont justes. */
	async function monter(doc) {
		const page = Object.assign(document.createElement('div'), { className: 'fiche-page', hidden: true });
		page.append(document.importNode(doc.querySelector('.fiche'), true));
		/* Les avis et les produits proches, sous la fiche dans la page, viennent ici à la suite des choix. */
		page.querySelector('.fiche__droite').append(...[...doc.querySelectorAll('main .avis-fiche, main .proches')].map((e) => document.importNode(e, true)));
		scene.append(page);
		CabFiche(page);
		CabFavoris.montrer(page);
		const form = page.querySelector('.variations_form');
		if (form) {
			const pret = new Promise((oui) => { jQuery(form).one('wc_variation_form', oui); });
			jQuery(form).wc_variation_form();
			await Promise.race([pret, attendre(1000)]);
		}
		const image = page.querySelector('.galerie__image');
		if (image) {
			image.loading = 'eager';
			await Promise.race([image.decode().catch(() => {}), attendre(600)]);
		}
		return page;
	}

	async function montrer() {
		const cran = history.state;
		const moi = ++demande;
		document.querySelectorAll('dialog[open]').forEach((d) => { if (d !== fenetre) d.close(); });
		patienter(cran);
		retour.hidden = cran.apercu < 2;
		fenetre.setAttribute('aria-label', cran.nom);
		if (!fenetre.open) fenetre.showModal();
		try {
			const doc = await preparer(location.href);
			if (moi !== demande) return;
			document.title = doc.title;
			const page = await monter(doc);
			if (moi !== demande) { page.remove(); return; }
			page.hidden = false;
			scene.replaceChildren(page);
		} catch (erreur) {
			if (moi === demande) location.reload();
		}
	}
	function quitter() {
		demande += 1;
		scene.replaceChildren();
		document.title = titre;
	}

	/* Ce que la carte touchée montre déjà : sa photo (celle de la couleur vue) et son nom. */
	function apercevoir(lien) {
		const carte = lien.closest('.produit, .offre, .modele, .ligne') ?? lien;
		const photos = carte.querySelector('.produit__photos');
		const vue = photos ? photos.children[Math.round(photos.scrollLeft / photos.clientWidth) || 0] : carte;
		const image = vue.querySelector('img, svg:not(.icone)')?.cloneNode(true);
		if (image?.localName === 'img') { image.removeAttribute('loading'); image.removeAttribute('sizes'); }
		return { nom: carte.querySelector('h2, h3, strong, .ligne__nom')?.textContent.trim() ?? '', photo: image?.outerHTML ?? '' };
	}

	document.addEventListener('pointerdown', (e) => {
		const lien = e.target.closest?.('a[href]');
		if (e.button === 0 && produit(lien)) preparer(lien.href).catch(() => {});
	}, { passive: true });
	document.addEventListener('click', (e) => {
		const lien = e.target.closest('a[href]');
		if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !produit(lien)) return;
		e.preventDefault();
		history.pushState({ apercu: (history.state?.apercu ?? 0) + 1, ...apercevoir(lien) }, '', lien.href);
		montrer();
	});
	/* Un lien vers un endroit de la fiche (sa note, vers les avis) y descend, sans cran dans l'historique. */
	scene.addEventListener('click', (e) => {
		const ancre = e.target.closest('a[href^="#"]');
		if (!ancre) return;
		e.preventDefault();
		scene.querySelector(ancre.getAttribute('href'))?.scrollIntoView({ block: 'start' });
	});
	window.addEventListener('popstate', () => {
		if (history.state?.apercu) montrer();
		else if (fenetre.open) fenetre.close();
	});
	/* La croix, Échap ou un clic à côté : on revient à la page d'où l'on vient. */
	fenetre.addEventListener('close', () => {
		quitter();
		if (history.state?.apercu) history.go(-history.state.apercu);
	});
	retour.addEventListener('click', () => history.back());
})();
