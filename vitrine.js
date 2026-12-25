/*
 * La version en ligne n'a pas de serveur. Ce fichier tient le panier dans le navigateur,
 * répond à la recherche et reçoit les formulaires sans rien envoyer. La vraie boutique ne le charge pas.
 */
(() => {
	const NOTE = 'Démonstration : rien n\'a été envoyé.';
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
	const nombre = (t) => Number(t.replace(/[^\d,]/g, '').replace(',', '.')) || 0;

	/* Les deux routes que le thème appelle. */
	const vraiFetch = window.fetch.bind(window);
	window.fetch = async (demande, options) => {
		const adresse = String(demande?.url ?? demande);
		const json = (corps) => new Response(JSON.stringify(corps), { headers: { 'Content-Type': 'application/json' } });
		if (adresse.includes('/cab/v1/demandes')) return json({ recu: true, message: NOTE });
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
	function compter(p = panier.lire()) {
		const total = p.lignes.reduce((n, l) => n + l.nombre, 0);
		document.querySelectorAll('.barre__compteur').forEach((c) => { c.hidden = !total; c.textContent = total; });
	}
	function dire(texte, lien) {
		document.querySelector('[data-vitrine-note]')?.remove();
		const note = Object.assign(document.createElement('div'), { className: 'woocommerce-message', role: 'status' });
		note.dataset.vitrineNote = '';
		note.append(texte);
		if (lien) note.append(Object.assign(document.createElement('a'), { className: 'bouton', href: lien.href, textContent: lien.nom }));
		document.querySelector('main .cadre').prepend(note);
		scrollTo({ top: 0, behavior: 'smooth' });
	}

	function ajouter(form) {
		const fiche = document.querySelector('.fiche-page');
		const choix = [...form.querySelectorAll('.choix')].map((g) => [g.getAttribute('aria-label'), g.querySelector('[aria-checked=true]')?.dataset.nom]);
		if (choix.some(([, valeur]) => !valeur) || form.querySelector('.single_add_to_cart_button.disabled')) return;
		if (form.querySelector('[name=cab_batterie][value=neuve]:checked')) choix.push(['Batterie', 'Neuve']);
		const nom = fiche.querySelector('.fiche__titre').textContent;
		const cle = JSON.stringify([nom, choix]);
		const p = panier.lire();
		const deja = p.lignes.find((l) => l.cle === cle);
		const quantite = Number(form.querySelector('.qty')?.value) || 1;
		if (deja) deja.nombre += quantite;
		else p.lignes.push({ cle, nom, choix, nombre: quantite, prix: nombre(fiche.querySelector('[data-prix]').textContent), lien: location.href, visuel: fiche.querySelector('.galerie__vue > :not([hidden])').innerHTML, magasin: Boolean(form.querySelector('.choix [data-magasin][aria-checked=true]')) });
		p.envoi = form.querySelector('[name=cab_envoi]:checked')?.value ?? p.envoi;
		panier.garder(p);
		dire(`« ${nom} » est dans votre panier.`, { nom: 'Voir le panier', href: `${window.VITRINE}/panier/` });
	}

	function ajouterOffre(form) {
		const o = JSON.parse(form.dataset.offre);
		const carte = form.closest('.offre');
		const choix = Object.entries(o.choix);
		const cle = JSON.stringify([o.nom, choix]);
		const p = panier.lire();
		const deja = p.lignes.find((l) => l.cle === cle);
		if (deja) deja.nombre += 1;
		else p.lignes.push({ cle, nom: o.nom, choix, nombre: 1, prix: o.prix, lien: carte.querySelector('a').href, visuel: carte.querySelector('.produit__visuel').firstElementChild.outerHTML, magasin: o.magasin });
		panier.garder(p);
		dire(`« ${o.nom} » est dans votre panier.`, { nom: 'Voir le panier', href: `${window.VITRINE}/panier/` });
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
			if (e.target.matches('form.cart')) { e.preventDefault(); ajouter(e.target); return; }
			if (e.target.matches('[data-offre]')) { e.preventDefault(); ajouterOffre(e.target); return; }
			if (e.target.matches('.recherche__champ')) { e.preventDefault(); return; }
			e.preventDefault();
			dire(NOTE);
		});
	});
	window.addEventListener('pageshow', () => compter());
})();
