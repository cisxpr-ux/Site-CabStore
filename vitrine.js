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
		/* Deux dossiers d'exemple, les mêmes pour tous : une réparation, dont le devis s'accepte, et une reprise, dont la venue se change. Le code donné en fin de demande ouvre le sien. */
		const exemples = async () => (await vraiFetch(`${window.VITRINE}/suivi.json`)).json();
		if (adresse.includes('/cab/v1/demandes')) {
			const d = options.body instanceof FormData && (await exemples())[options.body.get('type')];
			return json(d ? { recu: true, message: `C'est noté. ${NOTE}`, code: d.code, qr: d.qr } : { recu: true, message: NOTE });
		}
		if (adresse.includes('/cab/v1/compte/')) return json({ dit: NOTE, html: document.querySelector('[data-profil]')?.innerHTML ?? '' });
		if (adresse.includes('/cab/v1/favoris')) {
			const { id, garde } = JSON.parse(options.body), { ids } = window.CAB_FAVORIS;
			window.CAB_FAVORIS.ids = garde ? [id, ...ids.filter((n) => n !== id)] : ids.filter((n) => n !== id);
			return json({ ids: window.CAB_FAVORIS.ids });
		}
		if (adresse.includes('/cab/v1/suivi')) {
			const { code = '', reponse = '', quand } = JSON.parse(options.body), tous = await exemples(), d = Object.values(tous).find((x) => x.code === code.toUpperCase()) ?? tous.reparation;
			if (quand === undefined) return json({ html: d.vues[reponse] });
			const jour = quand && new Date(quand === 'maintenant' ? Date.now() : quand), dit = jour && `${CabDate(jour, { weekday: 'long', day: 'numeric', month: 'long' })} à ${jour.getHours()} h${jour.getMinutes() ? ` ${String(jour.getMinutes()).padStart(2, '0')}` : ''}`;
			return json({ html: dit ? d.vues[''].replace(/(carte-venue__quand">)[^<]*/, `$1${dit}`) : d.vues.annulee });
		}
		if (adresse.includes('/cab/v1/chercher')) {
			/* Comme cab_trouver (modules/recherche/trouver.php). */
			const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
			const mots = simple(new URL(adresse).searchParams.get('mots')).filter((m) => !['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'pour', 'avec', 'et'].includes(m)).map((m) => (m.length > 4 ? m.replace(/(es|e|s)$/, '') : m));
			if (!mots.length) return json([]);
			const nom = (p) => simple(p.nom).join('');
			const repond = (p) => mots.every((mot) => p.mots.some((m) => m.startsWith(mot)));
			const teinte = (p) => p.couleurs[Object.keys(p.couleurs).findLast((c) => mots.some((mot) => mot.length > 2 && c.startsWith(mot)))];
			const devant = (p) => (nom(p).startsWith(mots[0]) ? 0 : 1);
			const produits = await (await vraiFetch(`${window.VITRINE}/produits.json`)).json();
			return json(produits.filter(repond).sort((a, b) => devant(a) - devant(b)).slice(0, 8).map((p) => ({ ...p, ...teinte(p) })));
		}
		return vraiFetch(demande, options);
	};

	const panier = {
		lire() { try { return JSON.parse(localStorage.getItem('cabstore-panier')) ?? { lignes: [], envoi: '' }; } catch { return { lignes: [], envoi: '' }; } },
		garder(p) { try { localStorage.setItem('cabstore-panier', JSON.stringify(p)); } catch { /* Navigation privée : le panier vit le temps de la page. */ } compter(p); },
	};
	/* « 128 Go · Bleu · Vécu », comme cab_ligne_mots (modules/tiroir-panier). */
	const mots = (l) => l.choix.map(([, v]) => v.replace(/^Grade \S+ · /, '')).join(' · ');
	/* Ce qu'on économise, comme cab_panier_gain : la fiche dit le prix d'avant. */
	const gain = (p) => p.lignes.reduce((n, l) => n + Math.max(0, (l.avant || 0) - l.prix) * l.nombre, 0);
	/* L'état du panier, sous la forme que rend modules/tiroir-panier/module.php. */
	function etat(p = panier.lire()) {
		return {
			lignes: p.lignes.map((l) => ({ cle: l.cle, nom: l.nom, details: mots(l), nombre: l.nombre, max: 9, prix: l.prix * l.nombre, lien: l.lien, visuel: l.visuel })),
			nombre: p.lignes.reduce((n, l) => n + l.nombre, 0),
			total: p.lignes.reduce((n, l) => n + l.prix * l.nombre, 0),
			gain: gain(p),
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
		/* Dans l'ordre du vrai panier (data-rang) ; un choix unique n'a pas de bouton, il porte lui-même son nom (cab_fiche_fixe). */
		const choix = [...form.querySelectorAll('.choix')].sort((a, b) => a.dataset.rang - b.dataset.rang).map((g) => [g.getAttribute('aria-label') ?? g.firstElementChild.textContent, g.dataset.nom ?? g.querySelector('[aria-checked=true]')?.dataset.nom]);
		if (choix.some(([, valeur]) => !valeur)) return null;
		/* Comme au vrai panier, la réponse d'origine ne s'écrit pas ; le prix montré compte déjà les suppléments. */
		form.querySelectorAll('[data-option]:checked').forEach((o) => { if (!o.defaultChecked) choix.push([o.dataset.question, o.dataset.court]); });
		return { nom: fiche.querySelector('.fiche__titre').textContent, choix, nombre: Number(form.querySelector('.qty')?.value) || 1, prix: nombre(fiche.querySelector('[data-prix]').textContent), avant: Number(fiche.querySelector('.recap').dataset.neuf) || 0, lien: location.href, visuel: fiche.querySelector('[data-recap-photo]').innerHTML, magasin: Boolean(form.querySelector('.choix [data-magasin][aria-checked=true]')) };
	}
	function depuisOffre(form) {
		const o = JSON.parse(form.dataset.offre);
		const carte = form.produit ?? form.closest('article');
		return { nom: o.nom, choix: Object.entries(o.choix), nombre: 1, prix: o.prix, lien: (carte.matches('a') ? carte : carte.querySelector('a')).href, visuel: (carte.querySelector('img') ?? carte.querySelector('svg')).outerHTML, magasin: o.magasin };
	}
	/* Un ajout, une quantité, un retrait, ou rien : le panier tel qu'il devient. */
	function repondre(saisie) {
		const p = panier.lire();
		let proposes;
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
			/* Ce qui va avec : la liste que la fiche porte déjà, sans ce qui est au panier. */
			const liste = document.querySelector('.fiche-page .accords')?.cloneNode(true);
			liste?.querySelectorAll('.accord').forEach((a) => { if (p.lignes.some((l) => l.nom === a.querySelector('strong').textContent)) a.remove(); });
			[...liste?.querySelectorAll('.accord') ?? []].slice(3).forEach((a) => a.remove());
			proposes = liste?.querySelector('.accord') ? liste.outerHTML : '';
		}
		const touchee = p.lignes.find((l) => l.cle === saisie.get('cle'));
		if (touchee) touchee.nombre = Number(saisie.get('nombre'));
		p.lignes = p.lignes.filter((l) => l.nombre > 0);
		panier.garder(p);
		return { ...etat(p), accords: proposes };
	}

	const REGLAGES = window.VITRINE_REGLAGES;
	/* Le mode de livraison pris, et ceux qu'on peut prendre : un état réservé au magasin ne se livre pas. */
	function envoi(p) {
		const permis = REGLAGES.envois.filter((e) => !p.lignes.some((l) => l.magasin) || e.id.startsWith('local_pickup'));
		return { permis, pris: permis.find((e) => e.id === p.envoi) ?? permis[0] };
	}
	/* Remplit une ligne d'article (cab_ligne) prise pour modèle. */
	function remplir(modele, l, nom = l.nom) {
		const ligne = modele.cloneNode(true), morceau = (quoi) => ligne.querySelector(`.ligne__${quoi}`);
		morceau('photo').innerHTML = l.visuel;
		morceau('nom').textContent = nom;
		[morceau('photo'), morceau('nom')].forEach((e) => { if (e.matches('a')) e.href = l.lien; });
		morceau('details').textContent = mots(l);
		morceau('prix').textContent = euros(l.prix * l.nombre);
		return ligne;
	}
	/* Les montants (cab_totaux), et la garantie de ce qui est au panier. */
	function compterTotaux(zone, p) {
		const { pris } = envoi(p), somme = p.lignes.reduce((n, l) => n + l.prix * l.nombre, 0);
		const montant = (n) => `<span class="woocommerce-Price-amount">${euros(n)}</span>`;
		zone.querySelector('.cart-subtotal td').innerHTML = montant(somme);
		zone.querySelector('.shipping th').textContent = pris.nom;
		zone.querySelector('.shipping td').innerHTML = pris.cout ? montant(pris.cout) : 'Gratuit';
		zone.querySelector('.order-total td').innerHTML = montant(somme + pris.cout);
		const bloc = zone.querySelector('[data-gain]');
		bloc.hidden = !gain(p);
		bloc.lastElementChild.textContent = euros(gain(p));
		const arrive = zone.querySelector('[data-arrivee]');
		if (arrive) {
			arrive.hidden = !pris.delai;
			arrive.dataset.arrivee = pris.delai;
			arrive.querySelector('strong').textContent = pris.id.startsWith('local_pickup') ? 'Prêt au magasin' : 'Chez vous';
			document.dispatchEvent(new Event('cab:arrivee'));
		}
		const ancien = zone.querySelector('[data-ancien]');
		if (ancien) { ancien.dataset.ancien = somme + pris.cout; document.dispatchEvent(new Event('cab:ancien')); }
		const mois = [...new Set(p.lignes.map((l) => l.choix.reduce((m, [, v]) => REGLAGES.garanties[v.replace(/^Grade \S+ · /, '')] ?? m, 0)))].sort((x, y) => x - y);
		const garantie = [...zone.querySelectorAll('.rassure div')].find((d) => d.firstElementChild.textContent === 'Garantie');
		if (garantie) { garantie.hidden = !mois[0]; garantie.lastElementChild.textContent = `${mois.length > 1 ? `${mois[0]} à ${mois.at(-1)}` : mois[0]} mois`; }
		return somme + pris.cout;
	}
	/* Aucun code promo n'existe ici : le champ le dit à sa place. */
	function refuserCode(champ) {
		const la = champ.parentElement;
		la.querySelector('.coupon-error-notice')?.remove();
		la.append(Object.assign(document.createElement('span'), { className: 'coupon-error-notice', textContent: champ.value.trim() ? 'Démonstration : ce code n\'existe pas.' : 'Écrivez votre code.' }));
		la.lastElementChild.setAttribute('role', 'alert');
	}

	function pagePanier(boite) {
		const form = boite.querySelector('.woocommerce-cart-form'), liste = form.querySelector('.lignes'), modele = liste.querySelector('.cart_item');
		function dessiner() {
			const p = panier.lire();
			if (!p.lignes.length) { boite.replaceChildren(document.getElementById('panier-vide').content.cloneNode(true)); return; }
			liste.replaceChildren(...p.lignes.map((l) => {
				const ligne = remplir(modele, l), champ = ligne.querySelector('.qty');
				ligne.querySelector('.quantity label').textContent = `Quantité de ${l.nom}`;
				Object.assign(champ, { value: l.nombre, min: 1, max: 9 });
				ligne.querySelector('[data-pas="-1"]').disabled = l.nombre < 2;
				ligne.querySelector('[data-pas="1"]').disabled = l.nombre > 8;
				ligne.querySelector('.product-remove a').addEventListener('click', (e) => { e.preventDefault(); const q = panier.lire(); q.lignes = q.lignes.filter((x) => x.cle !== l.cle); panier.garder(q); dessiner(); });
				return ligne;
			}));
			const total = euros(compterTotaux(boite.querySelector('.cart_totals'), p));
			boite.querySelector('.payer__total strong').textContent = total;
		}
		/* modules/panier/panier.js écrit le nombre, puis appuie sur « Mettre à jour ». */
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			if (e.submitter?.name === 'apply_coupon') { refuserCode(form.querySelector('#coupon_code')); return; }
			const p = panier.lire();
			form.querySelectorAll('.qty').forEach((q, rang) => { if (p.lignes[rang]) p.lignes[rang].nombre = Math.min(9, Math.max(1, Math.round(q.value) || 1)); });
			panier.garder(p);
			dessiner();
		});
		dessiner();
	}

	function pageCommande(form) {
		const page = form.closest('.commande'), resume = page.querySelector('.resume'), liste = resume.querySelector('.lignes'), modele = liste.querySelector('.ligne');
		const modes = [...form.querySelectorAll('.commande__envois li')];
		if (matchMedia('(max-width: 860px)').matches) resume.open = false;
		if (!panier.lire().lignes.length) { location.replace(`${window.VITRINE}/panier/`); return; }
		function dessiner() {
			const p = panier.lire(), { permis, pris } = envoi(p);
			liste.replaceChildren(...p.lignes.map((l) => remplir(modele, l, l.nombre > 1 ? `${l.nom} × ${l.nombre}` : l.nom)));
			modes.forEach((li) => { const e = li.querySelector('input'); li.hidden = !permis.some((m) => m.id === e.value); e.checked = e.value === pris.id; });
			const total = euros(compterTotaux(resume, p));
			page.querySelectorAll('.resume__total, .payer__total strong').forEach((e) => { e.textContent = total; });
		}
		form.querySelector('.commande__envois').addEventListener('change', (e) => { const p = panier.lire(); p.envoi = e.target.value; panier.garder(p); dessiner(); });
		const ouvre = resume.querySelector('.showcoupon'), promo = resume.querySelector('.checkout_coupon');
		ouvre?.addEventListener('click', (e) => { e.preventDefault(); const oui = promo.style.display === 'none'; promo.style.display = oui ? '' : 'none'; ouvre.setAttribute('aria-expanded', oui); if (oui) promo.querySelector('input').focus(); });
		promo?.addEventListener('submit', (e) => { e.preventDefault(); refuserCode(promo.querySelector('#coupon_code')); });
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			/* L'écran de fin (gabarits/checkout/thankyou.php et order/), avec ce qui vient d'être choisi. Rien ne part, rien n'est gardé. */
			const dit = (nom) => form.elements[`billing_${nom}`]?.value.trim() ?? '';
			const carte = (classe, ...dedans) => { const s = Object.assign(document.createElement('section'), { className: `commande__carte ${classe}` }); s.append(...dedans); return s; };
			const bloc = (titre, lignes) => { const d = document.createElement('div'), a = document.createElement('address'); d.append(Object.assign(document.createElement('h2'), { className: 'titre-3', textContent: titre })); lignes.filter(Boolean).forEach((l) => a.append(l, document.createElement('br'))); d.append(a); return d; };
			const retour = Object.assign(document.createElement('a'), { className: 'bouton bouton--doux', href: `${window.VITRINE}/`, textContent: 'Revenir à l\'accueil' });
			const la = Object.assign(document.createElement('div'), { className: 'woocommerce-order' }), faite = Object.assign(document.createElement('div'), { className: 'commande commande--faite' });
			const retrait = envoi(panier.lire()).pris.id.startsWith('local_pickup');
			faite.append(carte('commande__gauche', liste, resume.querySelector('.totaux')), carte('commande__droite woocommerce-customer-details', bloc(retrait ? 'Facturation' : 'Livraison et facturation', [`${dit('first_name')} ${dit('last_name')}`.trim(), dit('address_1'), dit('address_2'), `${dit('postcode')} ${dit('city')}`.trim()]), bloc('Contact', [dit('phone'), dit('email')]), retour));
			la.append(Object.assign(document.createElement('p'), { className: 'doux', textContent: 'Démonstration : aucune commande n\'est passée, rien n\'est payé ni envoyé.' }), faite);
			document.querySelector('.ecran__titre').textContent = 'Merci.';
			page.replaceWith(la);
			document.body.classList.replace('woocommerce-checkout', 'woocommerce-order-received');
			panier.garder({ lignes: [], envoi: '' });
			scrollTo({ top: 0 });
		});
		dessiner();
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
			/* « Trier et filtrer » : la vraie boutique ouvre la page des résultats, la vitrine n'a que la boutique entière. */
			if (e.target.matches('.recherche__champ')) { e.preventDefault(); location.href = `${window.VITRINE}/boutique/`; return; }
			e.preventDefault();
			/* La connexion mène au compte d'exemple. */
			if (e.target.closest('.connexion')) { location.href = `${window.VITRINE}/mon-compte/`; return; }
			dire(NOTE, e.target);
		});
	});
	window.addEventListener('pageshow', () => compter());
})();
