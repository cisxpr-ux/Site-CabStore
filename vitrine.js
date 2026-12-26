/*
 * La version en ligne n'a pas de serveur. Ce fichier tient le panier dans le navigateur,
 * répond à la recherche et reçoit les formulaires sans rien envoyer. La vraie boutique ne le charge pas.
 */
(() => {
	const NOTE = 'Démonstration : rien n\'a été envoyé.';
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
	const nombre = (t) => Number(t.replace(/[^\d,]/g, '').replace(',', '.')) || 0;

	/* Les routes que le thème appelle. */
	const vraiFetch = window.fetch.bind(window);
	window.fetch = async (demande, options) => {
		const adresse = String(demande?.url ?? demande);
		const json = (corps) => new Response(JSON.stringify(corps), { headers: { 'Content-Type': 'application/json' } });
		if (adresse.includes('cab_panier')) return json(repondre(options.body));
		/* Un dossier d'exemple, le même pour tous : le code donné en fin de demande l'ouvre, et le devis s'y accepte. */
		const exemple = async () => (await vraiFetch(`${window.VITRINE}/suivi.json`)).json();
		if (adresse.includes('/cab/v1/demandes')) return json({ recu: true, message: NOTE, code: options.body instanceof FormData && ['reparation', 'reprise'].includes(options.body.get('type')) ? (await exemple()).code : '' });
		if (adresse.includes('/cab/v1/compte/')) return json({ dit: NOTE, html: document.querySelector('[data-profil]')?.innerHTML ?? '' });
		if (adresse.includes('/cab/v1/favoris')) {
			const { id, garde } = JSON.parse(options.body), { ids } = window.CAB_FAVORIS;
			window.CAB_FAVORIS.ids = garde ? [id, ...ids.filter((n) => n !== id)] : ids.filter((n) => n !== id);
			return json({ ids: window.CAB_FAVORIS.ids });
		}
		if (adresse.includes('/cab/v1/suivi')) return json({ html: (await exemple()).vues[JSON.parse(options.body).reponse ?? ''] });
		if (adresse.includes('/cab/v1/chercher')) {
			const mots = new URL(adresse).searchParams.get('mots').toLowerCase();
			const produits = await (await vraiFetch(`${window.VITRINE}/produits.json`)).json();
			return json(produits.filter((p) => `${p.nom} ${p.mots}`.toLowerCase().includes(mots)).slice(0, 8));
		}
		return vraiFetch(demande, options);
	};

	const panier = {
		lire() { try { return JSON.parse(localStorage.getItem('cabstore-panier')) ?? { lignes: [], envoi: '' }; } catch { return { lignes: [], envoi: '' }; } },
		garder(p) { try { localStorage.setItem('cabstore-panier', JSON.stringify(p)); } catch { /* Navigation privée : le panier vit le temps de la page. */ } compter(p); },
	};
	/* L'état du panier, sous la forme que rend modules/tiroir-panier/module.php. */
	function etat(p = panier.lire()) {
		return {
			lignes: p.lignes.map((l) => ({ cle: l.cle, nom: l.nom, details: l.choix.map(([, v]) => v).join(' · '), nombre: l.nombre, max: 9, prix: l.prix * l.nombre, lien: l.lien, visuel: l.visuel })),
			nombre: p.lignes.reduce((n, l) => n + l.nombre, 0),
			total: p.lignes.reduce((n, l) => n + l.prix * l.nombre, 0),
		};
	}
	const compter = (p) => document.dispatchEvent(new CustomEvent('cab:panier', { detail: etat(p) }));
	function dire(texte, ou) {
		document.querySelector('[data-vitrine-note]')?.remove();
		const note = Object.assign(document.createElement('div'), { className: 'woocommerce-message', role: 'status', textContent: texte });
		note.dataset.vitrineNote = '';
		(ou.closest('dialog') ?? document.querySelector('main .cadre')).prepend(note);
		note.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}

	/* Ce que la fiche montre au moment de l'ajout. */
	function depuisFiche(form) {
		const fiche = document.querySelector('.fiche-page');
		const choix = [...form.querySelectorAll('.choix')].map((g) => [g.getAttribute('aria-label'), g.querySelector('[aria-checked=true]')?.dataset.nom]);
		if (choix.some(([, valeur]) => !valeur)) return null;
		/* Comme au vrai panier, la réponse d'origine ne s'écrit pas ; le prix montré compte déjà les suppléments. */
		form.querySelectorAll('[data-option]:checked').forEach((o) => { if (!o.defaultChecked) choix.push([o.dataset.question, o.dataset.court]); });
		return { nom: fiche.querySelector('.fiche__titre').textContent, choix, nombre: Number(form.querySelector('.qty')?.value) || 1, prix: nombre(fiche.querySelector('[data-prix]').textContent), lien: location.href, visuel: fiche.querySelector('[data-recap-photo]').innerHTML, magasin: Boolean(form.querySelector('.choix [data-magasin][aria-checked=true]')) };
	}
	function depuisOffre(form) {
		const o = JSON.parse(form.dataset.offre);
		const carte = form.produit ?? form.closest('article');
		return { nom: o.nom, choix: Object.entries(o.choix), nombre: 1, prix: o.prix, lien: (carte.matches('a') ? carte : carte.querySelector('a')).href, visuel: (carte.querySelector('img') ?? carte.querySelector('svg')).outerHTML, magasin: o.magasin };
	}
	/* Un ajout, une quantité, un retrait, ou rien : le panier tel qu'il devient. */
	function repondre(saisie) {
		const p = panier.lire();
		const produit = saisie.get('add-to-cart');
		if (produit) {
			const memes = (f) => f.querySelector('[name=add-to-cart]')?.value === produit && (f.querySelector('[name=variation_id]')?.value ?? null) === saisie.get('variation_id');
			/* La fiche ouverte passe d'abord : la page dessous peut proposer la même version (Les offres). */
			const form = [...document.querySelectorAll('#apercu form.cart'), ...document.querySelectorAll('form.cart, [data-offre]')].find(memes);
			const ligne = form.matches('[data-offre]') ? depuisOffre(form) : depuisFiche(form);
			if (!ligne) return { ...etat(p), erreur: 'Choisissez une version.' };
			ligne.cle = JSON.stringify([ligne.nom, ligne.choix]);
			const deja = p.lignes.find((l) => l.cle === ligne.cle);
			if (deja) deja.nombre += ligne.nombre;
			else p.lignes.push(ligne);
			p.envoi = saisie.get('cab_envoi') ?? p.envoi;
		}
		const touchee = p.lignes.find((l) => l.cle === saisie.get('cle'));
		if (touchee) touchee.nombre = Number(saisie.get('nombre'));
		p.lignes = p.lignes.filter((l) => l.nombre > 0);
		panier.garder(p);
		return etat(p);
	}

	const details = (l) => l.choix.map(([n, v]) => `<dt>${n} :</dt><dd><p>${v}</p></dd>`).join('');
	/* Les modes d'envoi du modèle, sans la livraison quand un état se retire en magasin. */
	function envois(zone, p, change) {
		const modes = [...zone.querySelectorAll('li')];
		const permis = modes.filter((li) => !p.lignes.some((l) => l.magasin) || li.querySelector('input').value.startsWith('local_pickup'));
		modes.forEach((li) => { li.hidden = !permis.includes(li); });
		const pris = permis.find((li) => li.querySelector('input').value === p.envoi) ?? permis[0];
		pris.querySelector('input').checked = true;
		zone.onchange = (e) => { p.envoi = e.target.value; panier.garder(p); change(); };
		return nombre(pris.querySelector('label').textContent.split(':')[1] ?? '');
	}

	function pagePanier(boite) {
		const modele = boite.querySelector('.cart_item');
		const corps = modele.parentElement;
		const actions = boite.querySelector('.actions');
		actions.closest('tr').hidden = true;
		boite.querySelectorAll('.woocommerce-shipping-destination, .woocommerce-shipping-calculator').forEach((e) => e.remove());
		modele.remove();
		(function dessiner() {
			const p = panier.lire();
			if (!p.lignes.length) {
				boite.innerHTML = `<div class="vide"><h2 class="titre-3">Votre panier est vide.</h2><a class="bouton" href="${window.VITRINE}/boutique/">Voir la boutique</a></div>`;
				return;
			}
			corps.querySelectorAll('.cart_item').forEach((l) => l.remove());
			p.lignes.forEach((l, rang) => {
				const ligne = modele.cloneNode(true);
				ligne.querySelector('.product-thumbnail').innerHTML = l.visuel;
				ligne.querySelector('.product-name').innerHTML = `<a href="${l.lien}">${l.nom}</a><dl class="variation">${details(l)}</dl>`;
				ligne.querySelector('.product-price').textContent = euros(l.prix);
				ligne.querySelector('.product-subtotal').textContent = euros(l.prix * l.nombre);
				const quantite = ligne.querySelector('.qty');
				ligne.querySelector('.quantity label').textContent = `Quantité de ${l.nom}`;
				quantite.value = l.nombre;
				quantite.min = 1;
				quantite.addEventListener('change', () => { l.nombre = Math.max(1, Math.round(quantite.value) || 1); panier.garder(p); dessiner(); });
				ligne.querySelector('.product-remove a').addEventListener('click', (e) => { e.preventDefault(); p.lignes.splice(rang, 1); panier.garder(p); dessiner(); });
				corps.insertBefore(ligne, actions.closest('tr'));
			});
			const somme = p.lignes.reduce((n, l) => n + l.prix * l.nombre, 0);
			const port = envois(boite.querySelector('.woocommerce-shipping-methods'), p, dessiner);
			boite.querySelector('.cart-subtotal td').textContent = euros(somme);
			boite.querySelector('.order-total td').innerHTML = `<strong>${euros(somme + port)}</strong>`;
		})();
	}

	function pageCommande(form) {
		const table = form.querySelector('.woocommerce-checkout-review-order-table');
		document.querySelector('.woocommerce-form-coupon-toggle')?.remove();
		document.querySelector('.checkout_coupon')?.remove();
		(function dessiner() {
			const p = panier.lire();
			if (!p.lignes.length) { location.replace(`${window.VITRINE}/panier/`); return; }
			table.querySelector('tbody').innerHTML = p.lignes.map((l) => `<tr class="cart_item"><td class="product-name">${l.nom} <strong>× ${l.nombre}</strong><dl class="variation">${details(l)}</dl></td><td>${euros(l.prix * l.nombre)}</td></tr>`).join('');
			const somme = p.lignes.reduce((n, l) => n + l.prix * l.nombre, 0);
			const port = envois(table.querySelector('.woocommerce-shipping-methods'), p, dessiner);
			table.querySelector('.cart-subtotal td').textContent = euros(somme);
			table.querySelector('.order-total td').innerHTML = `<strong>${euros(somme + port)}</strong>`;
		})();
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			panier.garder({ lignes: [], envoi: '' });
			form.replaceWith(Object.assign(document.createElement('div'), { className: 'vide', innerHTML: `<h2 class="titre-3">Le parcours va jusqu'au bout.</h2><p class="doux">Démonstration : aucune commande n'est passée, rien n'est payé ni envoyé.</p><a class="bouton" href="${window.VITRINE}/">Revenir à l'accueil</a>` }));
			scrollTo({ top: 0 });
		});
	}

	document.addEventListener('DOMContentLoaded', () => {
		compter();
		const boite = document.querySelector('.woocommerce-cart main .woocommerce');
		const commande = document.querySelector('form.checkout');
		if (boite?.querySelector('.cart_item')) pagePanier(boite);
		if (commande) pageCommande(commande);
		/* Aucun formulaire ne part : ceux du thème ont déjà leur réponse, les autres reçoivent la note. */
		document.addEventListener('submit', (e) => {
			if (e.defaultPrevented) return;
			if (e.target.matches('.recherche__champ')) { e.preventDefault(); return; }
			e.preventDefault();
			/* La connexion mène au compte d'exemple. */
			if (e.target.closest('.connexion')) { location.href = `${window.VITRINE}/mon-compte/`; return; }
			dire(NOTE, e.target);
		});
	});
	window.addEventListener('pageshow', () => compter());
})();
