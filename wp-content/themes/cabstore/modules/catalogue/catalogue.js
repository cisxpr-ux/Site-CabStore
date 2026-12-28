/* Filtre et trie les cartes déjà présentes ; les choix vivent dans l'adresse. */
(() => {
	const page = document.querySelector('[data-catalogue]');
	const grille = page.querySelector('.grille');
	const cartes = [...grille.children];
	/* Un paquet de cartes à la fois ; « Voir plus » montre le suivant. Un filtre ou un tri repart du premier. Trois de plus que le paquet se montrent d'un coup : un bouton pour si peu n'aide personne. */
	const suite = page.querySelector('[data-suite]'), PAQUET = Number(grille.dataset.paquet);
	let limite = PAQUET;
	const boutons = [...page.querySelectorAll('[data-filtre]')];
	const barre = page.querySelector('.barre-filtres');
	const boite = document.getElementById('filtres');
	const questions = [...boite.querySelectorAll('[data-question]')];
	const listeTri = document.getElementById('tri');
	/* Le tri est dans sa boîte, et dans le tiroir au téléphone. */
	const tris = [...listeTri.querySelectorAll('[data-tri]')], triTiroir = boite.querySelector('[data-trier]'), tousTris = [...page.querySelectorAll('[data-tri]')];
	const LISTES = [...new Set(boutons.map((b) => b.dataset.filtre))].filter((cle) => !['usage', 'dispo', 'promo'].includes(cle));
	const ordre = {
		ventes: (a, b) => b.dataset.ventes - a.dataset.ventes,
		prix: (a, b) => CabFiltre.prix(a) - CabFiltre.prix(b),
		'prix-bas': (a, b) => CabFiltre.prix(b) - CabFiltre.prix(a),
		date: (a, b) => b.dataset.date - a.dataset.date,
	};
	const lire = () => {
		const adresse = new URLSearchParams(location.search);
		return Object.fromEntries(['budget', 'usage', 'dispo', 'promo', 'tri', ...LISTES].map((cle) => [cle, LISTES.includes(cle) ? (adresse.get(cle) || '').split(',').filter(Boolean) : adresse.get(cle) || '']));
	};
	let choix = lire();
	const zonePrix = page.querySelector('[data-prix-choix]');
	const prix = CabPrix(zonePrix, cartes, (budget) => { choix.budget = budget; changer(); });
	/* Un seul prix dans le rayon : rien à choisir, ni capsule ni question. */
	if (zonePrix.hidden) page.querySelectorAll('[data-seule=budget], [data-question=budget]').forEach((p) => { p.hidden = true; });

	const euros = (n) => `${Number(n).toLocaleString('fr-FR')} €`;
	/* La réponse en cours, telle qu'on la dirait. */
	function dire(cle) {
		if (cle === 'budget') {
			const [bas, haut] = (choix.budget || '-').split('-');
			return bas && haut ? `${Number(bas).toLocaleString('fr-FR')} à ${euros(haut)}` : bas ? `${euros(bas)} et plus` : haut ? `Jusqu'à ${euros(haut)}` : '';
		}
		const pris = questions.find((q) => q.dataset.question === cle).querySelectorAll('[aria-pressed=true] .option__nom');
		return pris.length > 1 ? `${pris[0].textContent} +${pris.length - 1}` : pris[0]?.textContent ?? '';
	}
	const pose = (cle) => (cle === 'dispo' ? Boolean(choix.dispo || choix.promo) : choix[cle].length > 0);

	/* Tant qu'on ne demande pas une couleur, la carte garde celle de sa première photo, si une version y répond. */
	const vue = (carte, version) => {
		const couleur = [carte.querySelector('[data-photo]')?.dataset.photo].filter(Boolean);
		return choix.couleur?.length ? version : CabFiltre.version(carte, { ...choix, couleur }) ?? version;
	};
	/* La photo d'une carte ; devant une couleur, celle du produit dans cette couleur. */
	const image = (carte, couleur) => {
		const rang = couleur ? [...carte.querySelectorAll('[data-photo]')].findIndex((b) => b.dataset.photo === couleur) : 0;
		return carte.querySelectorAll('.produit__visuel img')[Math.max(rang, 0)];
	};
	/* Les modèles qui répondent à un choix : leurs photos plutôt qu'un chiffre nu. Le compte se lit quand même. */
	function presenter(zone, qui, couleur) {
		const cle = qui.map((carte) => cartes.indexOf(carte)).join();
		if (zone.dataset.compte === cle && zone.firstChild) return;
		zone.dataset.compte = cle;
		const photos = qui.map((carte) => image(carte, couleur)).filter(Boolean).slice(0, 3);
		const reste = qui.length - photos.length;
		zone.replaceChildren(
			Object.assign(document.createElement('span'), { className: 'cache', textContent: `${qui.length} modèle${qui.length > 1 ? 's' : ''}` }),
			...photos.map((photo) => Object.assign(new Image(), { src: photo.currentSrc || photo.src, alt: '' })),
			...(reste ? [Object.assign(document.createElement('b'), { textContent: `+${reste}`, ariaHidden: 'true' })] : []),
		);
	}
	function montrer() {
		const versions = new Map(cartes.map((carte) => [carte, CabFiltre.version(carte, choix)]));
		cartes.forEach((carte) => { const version = versions.get(carte); carte.hidden = !version; if (version) [carte.dataset.prix] = version; });
		grille.append(...(ordre[choix.tri] ? [...cartes].sort(ordre[choix.tri]) : cartes));
		/* Après le rangement : déplacer une carte ramènerait ses photos au début. */
		const visibles = cartes.filter((carte) => !carte.hidden);
		visibles.forEach((carte) => CabFiltre.montrer(carte, vue(carte, versions.get(carte))));
		const reste = visibles.length - limite > 3 ? visibles.length - limite : 0;
		if (reste) visibles.slice(limite).forEach((carte) => { carte.hidden = true; });
		suite.hidden = !reste;
		suite.lastElementChild.textContent = `${visibles.length - reste} sur ${visibles.length}`;
		page.querySelector('[data-rien]').hidden = visibles.length > 0;
		boutons.forEach((b) => {
			const { filtre, valeur } = b.dataset;
			const liste = LISTES.includes(filtre);
			const actif = liste ? choix[filtre].includes(valeur) : choix[filtre] === valeur;
			b.setAttribute('aria-pressed', actif);
			/* Combien de modèles si on ne prenait que ce choix, les autres réponses gardées. */
			const qui = cartes.filter((carte) => CabFiltre.convient(carte, { ...choix, [filtre]: liste ? [valeur] : valeur }));
			const nombre = qui.length;
			if (b.matches('.option')) presenter(b.querySelector('[data-compte]'), qui, filtre === 'couleur' && valeur);
			b.disabled = !nombre && !actif;
		});
		page.querySelectorAll('[data-dit]').forEach((dit) => {
			dit.textContent = dire(dit.dataset.dit);
		});
		barre.querySelectorAll('[data-seule]').forEach((c) => {
			const pris = Boolean(pose(c.dataset.seule)), nom = c.firstChild.textContent;
			c.classList.toggle('est-pris', pris);
			c.setAttribute('aria-label', pris ? `${nom} : ${dire(c.dataset.seule)}` : nom);
		});
		const poses = questions.filter((q) => pose(q.dataset.question)).length;
		const nombre = barre.querySelector('[data-poses]');
		nombre.hidden = !poses;
		nombre.textContent = poses;
		const tri = tris.find((t) => t.dataset.tri === choix.tri) ?? tris[0];
		tousTris.forEach((t) => { const pris = t.dataset.tri === tri.dataset.tri; t.setAttribute('aria-selected', pris); t.tabIndex = pris || triTiroir.contains(t) ? 0 : -1; t.autofocus = t === tri; });
		triTiroir.querySelector('[data-dit-tri]').textContent = tri.textContent;
		[...barre.querySelector('[data-tri-dit]').children].forEach((d, n) => d.classList.toggle('est-dit', tris[n] === tri));
		const articles = `${visibles.length} article${visibles.length > 1 ? 's' : ''}`;
		boite.querySelector('[data-voir]').textContent = visibles.length ? 'Voir les articles' : 'Aucun article';
		page.querySelectorAll('[data-annonce]').forEach((a) => { a.textContent = visibles.length ? articles : 'Aucun article'; });
		boite.querySelector('[data-effacer]').disabled = !(boite.dataset.seule ? pose(boite.dataset.seule) : poses);
	}
	function changer() {
		const adresse = new URL(location.href);
		Object.entries(choix).forEach(([cle, valeur]) => (valeur.length ? adresse.searchParams.set(cle, [valeur].flat().join(',')) : adresse.searchParams.delete(cle)));
		history.replaceState(null, '', adresse);
		limite = PAQUET;
		montrer();
		/* Barre collée en haut : la sélection reprend à sa première carte, sinon on resterait au milieu d'une liste qui a changé. */
		const cache = parseFloat(getComputedStyle(barre).top) + barre.offsetHeight - grille.getBoundingClientRect().top;
		if (cache > 0) scrollBy({ top: -cache - 12, behavior: 'instant' });
		if (ancre && document.querySelector('.panneau[open]')) placer();
	}

	/* La boîte s'ouvre sous la capsule touchée, ou au-dessus quand il n'y a pas la place. */
	let ancre;
	function placer() {
		const { left, top, bottom } = ancre.getBoundingClientRect();
		const sous = innerHeight - bottom;
		const dessus = sous < 360 && top > sous;
		Object.entries({ gauche: `${left}px`, bord: `${grille.getBoundingClientRect().right}px`, haut: dessus ? 'auto' : `${bottom + 8}px`, bas: dessus ? `${innerHeight - top + 8}px` : 'auto', place: `${(dessus ? top : sous) - 24}px` })
			.forEach(([nom, valeur]) => document.getElementById(ancre.dataset.ouvre).style.setProperty(`--${nom}`, valeur));
	}
	/* Avant que le socle ouvre la boîte : une seule question, ou toutes (le prix et celles qui ont une réponse sont dépliées). */
	function preparer(seule) {
		const titre = seule ? barre.querySelector(`[data-seule=${seule}]`).firstChild.textContent : barre.querySelector('[data-titre]').innerText;
		boite.className = seule ? 'panneau' : 'tiroir tiroir--droite';
		boite.dataset.seule = seule;
		boite.setAttribute('aria-label', titre);
		boite.querySelector('h2').textContent = titre;
		boite.classList.toggle('est-entier', !seule);
		triTiroir.open = false;
		questions.forEach((q) => {
			const { question } = q.dataset;
			q.hidden = seule ? question !== seule : question === 'budget' && zonePrix.hidden;
			q.open = seule ? question === seule : question === questions[0].dataset.question || pose(question);
		});
		montrer();
	}

	const VIDE = { budget: '', usage: '', dispo: '', promo: '', ...Object.fromEntries(LISTES.map((cle) => [cle, []])) };
	/* Une capsule d'un toucher qui ne donnerait rien dans tout le rayon n'a pas lieu d'être. */
	page.querySelectorAll('.languette').forEach((b) => { b.hidden = !cartes.some((carte) => CabFiltre.convient(carte, { ...VIDE, [b.dataset.filtre]: b.dataset.valeur })); });
	const vider = (cles) => {
		cles.forEach((cle) => { choix[cle] = VIDE[cle]; });
		if (cles.includes('budget')) prix.poser('');
		changer();
	};
	page.addEventListener('click', (e) => {
		/* La croix d'une capsule répondue retire la réponse, sans ouvrir la question. */
		const croix = e.target.closest('.est-pris [data-vide]');
		if (croix) { e.stopPropagation(); e.preventDefault(); vider([croix.closest('[data-seule]').dataset.seule]); return; }
		const ouvre = e.target.closest('[data-ouvre=filtres], [data-ouvre=tri]');
		if (ouvre) {
			ancre = ouvre;
			if (ouvre.dataset.ouvre === 'filtres') preparer(ouvre.dataset.seule ?? '');
			ouvre.setAttribute('aria-expanded', true);
			placer();
			return;
		}
		const tri = e.target.closest('[data-tri]');
		/* L'interrupteur glisse, puis la boîte se ferme. */
		if (tri) { choix.tri = tri.dataset.tri; changer(); if (listeTri.open) setTimeout(() => listeTri.close(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320); return; }
		const efface = e.target.closest('[data-effacer]');
		if (efface) {
			/* La corbeille d'une question n'efface qu'elle ; les autres remettent tout à zéro. */
			const seule = boite.contains(efface) ? boite.dataset.seule : '';
			const cles = { '': Object.keys(VIDE), dispo: ['dispo', 'promo'] }[seule] ?? [seule];
			vider(cles);
			return;
		}
		const bouton = e.target.closest('[data-filtre]');
		if (!bouton) return;
		const { filtre, valeur } = bouton.dataset;
		if (LISTES.includes(filtre)) choix[filtre] = choix[filtre].includes(valeur) ? choix[filtre].filter((v) => v !== valeur) : [...choix[filtre], valeur];
		else choix[filtre] = choix[filtre] === valeur ? '' : valeur;
		changer();
	});
	/* Une longue liste se cherche. */
	boite.addEventListener('input', (e) => {
		if (!e.target.matches('[data-chercher]')) return;
		const mots = e.target.value.trim().toLowerCase();
		e.target.closest('.question').querySelectorAll('.option').forEach((o) => { o.hidden = !o.querySelector('.option__nom').textContent.toLowerCase().includes(mots); });
	});
	[boite, listeTri].forEach((d) => d.addEventListener('close', () => {
		ancre.setAttribute('aria-expanded', false);
		/* La réponse a pu pousser la capsule hors de la bande : elle revient entière. */
		ancre.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
	}));
	/* Le tri au clavier : les flèches, le début, la fin ; Entrée choisit. */
	listeTri.addEventListener('keydown', (e) => {
		const rang = tris.indexOf(document.activeElement);
		const vers = { ArrowDown: Math.min(rang + 1, tris.length - 1), ArrowUp: Math.max(rang - 1, 0), Home: 0, End: tris.length - 1 }[e.key];
		if (vers === undefined) return;
		e.preventDefault();
		tris[vers].focus();
	});
	suite.firstElementChild.addEventListener('click', () => {
		const vues = limite;
		limite += PAQUET;
		montrer();
		/* Au clavier, on continue sur la première carte arrivée. */
		[...grille.children].filter((carte) => !carte.hidden)[vues]?.querySelector('a').focus({ preventScroll: true });
	});
	prix.poser(choix.budget);
	montrer();
})();
