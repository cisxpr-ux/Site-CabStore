/*
 * Un lien vers un produit ouvre sa fiche ici. L'historique fait foi : chaque fiche ouverte y pose un cran ({ apercu: rang, nom }),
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
	const UTILES = /^(jquery-core|jquery-migrate|wc-jquery-blockui|underscore|wp-util|wc-single-product|wc-add-to-cart-variation|cab-galerie|cab-livraison|cab-fiche|ko-tunnel|ko|cab-essayer|cab-controle)-js$/;
	const pages = new Map();
	/* Les fiches déjà montées, par adresse : une fois chargée, une fiche reste, avec ce qu'on y avait choisi ; la rouvrir ne charge plus rien (Clément, 23 h 11). */
	const montees = new Map(), SQUELETTE = 450;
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
			&& (e.localName === 'link' || e.type === 'text/template' || e.id === 'ko-donnees' || UTILES.test(e.id)));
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

	/* La fiche se monte cachée, sous le squelette, par morceaux : entre deux, le navigateur dessine, rien ne saccade. D'abord ce qu'on voit, la suite après l'ouverture (suivre). */
	const souffler = () => new Promise((suite) => { requestAnimationFrame(() => setTimeout(suite)); });
	const prendre = (doc, quoi) => [...doc.querySelectorAll(`main ${quoi}`)].map((e) => document.importNode(e, true));
	async function monter(doc) {
		const page = Object.assign(document.createElement('div'), { className: 'fiche-page est-neuve', hidden: true });
		page.append(...prendre(doc, ':is(.fiche__haut, .fiche, .fiche__suite)'));
		/* Le bas de la fiche n'est pas encore mis en page : on le découvre une fois la fenêtre dessinée. */
		page.querySelectorAll('.fiche__suite, .rangee:not(.rangee--tete), .fiche__achat').forEach((e) => { e.dataset.plusTard = ''; });
		scene.append(page);
		await souffler();
		CabFiche(page);
		CabFavoris.montrer(page);
		await souffler();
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

	async function suivre(page) {
		for (const e of [...page.querySelectorAll('[data-plus-tard]')]) { await souffler(); delete e.dataset.plusTard; }
		page.querySelectorAll('[data-controle]').forEach(CabControle);
		page.classList.remove('est-neuve');
	}

	async function montrer() {
		const cran = history.state;
		const moi = ++demande;
		document.querySelectorAll('dialog[open]').forEach((d) => { if (d !== fenetre) d.close(); });
		const deja = montees.get(location.href);
		scene.replaceChildren(deja?.page ?? attente.content.cloneNode(true));
		retour.hidden = cran.apercu < 2;
		fenetre.setAttribute('aria-label', cran.nom);
		if (!fenetre.open) fenetre.showModal();
		if (deja) { document.title = deja.titre; scene.scrollTop = 0; return; }
		const debut = performance.now();
		try {
			const doc = await preparer(location.href);
			if (moi !== demande) return;
			document.title = doc.title;
			const page = await monter(doc);
			/* La première fois, le squelette se voit toujours, même si la fiche était déjà en route. */
			await attendre(SQUELETTE - (performance.now() - debut));
			if (moi !== demande) { page.remove(); return; }
			montees.set(location.href, { page, titre: doc.title });
			page.hidden = false;
			scene.replaceChildren(page);
			scene.scrollTop = 0;
			await suivre(page);
		} catch (erreur) {
			if (moi === demande) location.reload();
		}
	}
	function quitter() {
		demande += 1;
		scene.replaceChildren();
		document.title = titre;
	}

	/* Le nom de la fenêtre, pour qui l'écoute : celui de la carte touchée. */
	const nommer = (lien) => (lien.closest('.produit, .offre, .modele, .ligne') ?? lien).querySelector('h2, h3, strong, .ligne__nom')?.textContent.trim() ?? '';

	/* La souris s'arrête sur un produit : sa fiche commence à venir avant le clic. */
	let approche = 0;
	document.addEventListener('pointerover', (e) => {
		if (e.pointerType !== 'mouse') return;
		const lien = e.target.closest?.('a[href]');
		clearTimeout(approche);
		if (produit(lien)) approche = setTimeout(() => preparer(lien.href).catch(() => {}), 90);
	}, { passive: true });
	document.addEventListener('pointerdown', (e) => {
		const lien = e.target.closest?.('a[href]');
		if (e.button === 0 && produit(lien)) preparer(lien.href).catch(() => {});
	}, { passive: true });
	document.addEventListener('click', (e) => {
		const lien = e.target.closest('a[href]');
		if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !produit(lien)) return;
		e.preventDefault();
		history.pushState({ apercu: (history.state?.apercu ?? 0) + 1, nom: nommer(lien) }, '', lien.href);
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
