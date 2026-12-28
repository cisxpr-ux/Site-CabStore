/*
 * La scène du héros (Clément, 27/12/2026, 1 h 04), en trois tableaux dans la même fenêtre (15 h 39 : « il faut plusieurs héros », « les cartes doivent se poser une par une ») : le héros reste collé sous la barre pendant toute l'ouverture, l'ordinateur ne part jamais avant la fin de son geste.
 * SEA, dans les angles, entre dans l'ordinateur et devient tout son fond d'écran ; derrière elle, les cartes se plient en petites boules.
 * Matière aimantée, elle se resserre autour de chacune et repart en petites sphères : il ne reste qu'un écran noir. Elles attendent autour de l'ordinateur, qui se met de face et se ferme ; puis elles descendent, et chacune s'ouvre en carte.
 * En remontant, tout se rejoue à l'envers.
 * Au repos rien ne tourne ici. a, l'avancée, suit le doigt, mais à son pas : jamais plus vite que VITE, pour qu'on voie tout. Un coup de molette trop fort arrive à la fin de l'ouverture, et la page s'arrête là le temps que tout se pose (retenir) : cinq secondes environ. Chaque pièce (l'écran qui se remplit, l'aimant, une sphère sur sa route,
 * un pli, l'ordinateur) rejoint ensuite sa valeur à son rythme et attend celle dont elle dépend : aucune ne saute, où que le doigt s'arrête.
 * La boucle n'écrit que transform et ne mesure rien : les places se lisent une fois, quand la page change de taille. Arrivé, un objet s'efface et la carte montre la même image, à la même taille.
 *   lettres.js : SEA · pli.js : une carte qui se plie · geste.js : l'ordinateur
 */
document.querySelectorAll('[data-heros]').forEach((heros) => {
	const boite = heros.querySelector('.heros__ordinateur'), toile = heros.querySelector('.heros__lettres');
	const cartes = [...document.querySelectorAll('.defile__rayons .vue__case')];
	const objets = [...heros.querySelectorAll('.heros__objets i')].map((el, i) => ({ el, i, but: cartes[i]?.firstElementChild, vue: cartes[i]?.closest('.vue'), arrive: null })).filter((o) => o.but);
	/* L'ordinateur dans le héros : son coin, les coins de sa vitre, le milieu de chaque carte. */
	const coin = () => ({ x: boite.offsetLeft - boite.offsetWidth / 2, y: boite.offsetTop - boite.offsetHeight / 2 });
	const coins = (el, nom) => { const { x, y } = coin(), v = getComputedStyle(el).getPropertyValue(nom).trim().split(/\s+/).map(Number); return [0, 1, 2, 3].map((n) => ({ x: x + v[2 * n] / 100 * boite.offsetWidth, y: y + v[2 * n + 1] / 100 * boite.offsetHeight })); };
	const milieu = (el) => ({ x: coin().x + el.offsetLeft + el.offsetWidth / 2, y: coin().y + el.offsetTop + el.offsetHeight / 2 });
	const lettres = CabLettres(toile, boite, () => ({ vitre: coins(boite, '--vitre'), cases: objets.map((o) => milieu(o.el)) }));
	heros.classList.toggle('est-en-lettres', Boolean(lettres));
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || !objets.length) return;

	const geste = CabGeste(boite.querySelector('canvas'), boite.querySelector('img'));
	/* Le papier de chaque carte, sous son objet. */
	objets.forEach((o) => {
		o.toile = document.createElement('canvas');
		o.el.before(o.toile);
		o.pli = CabPli(o.toile, getComputedStyle(o.vue).getPropertyValue('--bande'));
	});
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), doux = (k) => k * k * (3 - 2 * k), meler = (a, b, k) => a + (b - a) * k;
	const n = objets.length, rang = (o) => o.i / Math.max(1, n - 1);
	let visible = false, image = 0, avant = 0, course = 1, partie = false;

	/* Les heures du voyage, en part de l'avancée. Elles sortent ensemble, attendent (VOIR), puis se posent une à une, l'ordinateur fermé ; FIN : la dernière est posée. */
	const VITE = .42, ENTRER = .2, SORTIR = .15, VOIR = .66, DESCENDRE = .2, FIN = VOIR + .302 + DESCENDRE;
	const plier = (o) => ENTRER + .05 * rang(o), aimanter = (o) => ENTRER + .03 + .04 * rang(o), partir = (o) => .42 + .05 * rang(o), quitter = (o) => VOIR + .3 * rang(o);
	/* Ce que dure, en secondes : un pli, une carte qui s'ouvre, une sphère qui tombe, l'ordinateur qui laisse sa place. SUITE : la part de sa chute où la suivante part à son tour. */
	const PLIER = .6, OUVRIR = .7, TOMBER = .62, MONTER = .8, SUITE = .26;
	/* DEHORS : la part de sa route où une sphère attend. BAS : l'air sous les cartes, au bas de la fenêtre ; AIR : celui au-dessus. */
	const DEHORS = .4, BAS = 16, AIR = 32;
	const ouverture = heros.parentNode, suite = cartes[0].closest('.defile'), rangee = cartes[0].closest('.defile__rayons'), fond = heros.querySelector('.heros__fond'), dit = heros.querySelector('.heros__dit'), jouer = heros.querySelector('[data-jouer]');
	let debut = 0, place = { y: 0, e: 1, blanc: 0, large: true }, mesure = '';
	const etat = { a: 0, entre: 0, haut: 0, ferme: false, monte: false };
	objets.forEach((o) => Object.assign(o, { aimant: 0, u: 0, p: 0, q: 0 }));
	const boules = new Float32Array(32), cadres = new Float32Array(32);

	/* Ce qu'il reste à défiler avant la fin de l'ouverture : d'autant, les cartes sont encore sous leur place. */
	const reste = () => Math.max(0, debut + course - Math.max(scrollY, debut));

	function mesurer() {
		/* L'ouverture : un peu plus d'une fenêtre. Les cartes montent dans le bas du héros, et y sont juste à la fin. */
		const cle = [innerWidth, heros.offsetHeight, boite.offsetWidth, rangee.offsetWidth, rangee.offsetHeight, ouverture.offsetTop].join();
		if (cle === mesure) return;
		mesure = cle;
		course = Math.round(heros.offsetHeight * 1.1);
		ouverture.style.height = `${heros.offsetHeight + course}px`;
		debut = Math.max(0, ouverture.offsetTop - parseFloat(getComputedStyle(heros).top));
		document.documentElement.style.setProperty('--retenue', `${debut + course}px`);
		suite.style.marginTop = '';
		const haute = Math.min(rangee.offsetHeight + BAS, heros.offsetHeight - 96);
		suite.style.marginTop = `${-Math.round(haute + rangee.getBoundingClientRect().top - suite.getBoundingClientRect().top)}px`;
		/* L'ordinateur fermé, au milieu du blanc qui reste. Son capot rabattu est au bas de son image : 73 centièmes, haut de 24. */
		place.blanc = haute + AIR;
		const h = boite.offsetHeight, libre = heros.offsetHeight - place.blanc;
		place.e = borner(libre / (h * .36), .3, 1);
		place.y = libre * .52 - (coin().y + h / 2 + .235 * h * place.e);
		const haut = heros.getBoundingClientRect(), bas = reste();
		objets.forEach((o) => {
			o.cote = o.el.offsetWidth;
			Object.assign(o, milieu(o.el));
			const b = o.but.getBoundingClientRect(), v = o.vue.getBoundingClientRect(), dx = v.width / 2, dy = v.height / 2;
			o.fin = { x: b.left - haut.left + b.width / 2, y: b.top - haut.top - bas + b.height / 2, e: Math.min(b.width, b.height) / o.cote };
			/* Sa carte, deux fois : dans l'écran, en perspective, et dans la page. Ses coins se comptent depuis son milieu. */
			o.e = Number(getComputedStyle(o.el).getPropertyValue('--e'));
			o.case = coins(o.el, '--coins').map((c) => ({ x: c.x - o.x, y: c.y - o.y }));
			o.page = [{ x: -dx, y: -dy }, { x: dx, y: -dy }, { x: dx, y: dy }, { x: -dx, y: dy }];
			o.sol = { x: v.left - haut.left + dx, y: v.top - haut.top - bas + dy };
			/* Sa sphère : petite dans l'écran, un peu plus grande dehors. */
			o.r = [Math.abs(o.case[1].x - o.case[0].x) * .4, Math.min(...objets.map((x) => { const c = x.vue.getBoundingClientRect(); return Math.min(c.width, c.height) * .32; }), 58)];
			o.toile.style.left = `${o.el.offsetLeft + o.cote / 2}px`; o.toile.style.top = `${o.el.offsetTop + o.cote / 2}px`;
			o.pli.tailler(Math.max(v.width, ...o.case.map((c) => 2 * Math.abs(c.x))), Math.max(v.height, ...o.case.map((c) => 2 * Math.abs(c.y))));
			o.fait = '';
		});
		const premiere = objets[0].sol, tout = Math.max(1, ...objets.map((o) => o.sol.x - premiere.x + (o.sol.y - premiere.y) * .6));
		objets.forEach((o) => o.vue.style.setProperty('--ou', ((o.sol.x - premiere.x + (o.sol.y - premiere.y) * .6) / tout).toFixed(3)));
		attendre();
		/* SEA voyage du héros aux cartes : sa toile couvre les deux. */
		toile.style.height = `${Math.ceil(Math.max(...objets.map((o) => o.sol.y + o.page[2].y)) + 24)}px`;
		if (visible) reveiller(); else arriver();
	}

	/* Où elles attendent, dans l'ordre des cartes : personne ne se croise, celle du bas part la première. De chaque côté de l'ordinateur, sur deux colonnes ; s'il prend toute la largeur, chacune au-dessus de sa carte. */
	function attendre() {
		const { y } = coin(), l = heros.offsetWidth, cote = (l - boite.offsetWidth) / 2 + boite.offsetWidth * .04, moitie = Math.ceil(n / 2);
		place.large = cote > 150;
		objets.forEach((o) => {
			if (!place.large) { o.halte = { x: o.sol.x, y: o.sol.y - o.page[2].y * .5 }; return; }
			const droite = o.i >= moitie, k = droite ? o.i - moitie : o.i, col = Math.floor(k / 2);
			o.halte = { x: cote * (.3 + .4 * col) + (droite ? l - cote : 0), y: y + boite.offsetHeight * (.56 - .32 * (k % 2) + (col === (droite ? 1 : 0) ? .08 : 0)) };
		});
	}

	/* Chacun avance vers là où il doit être ; dt infini : il y est. */
	const vers = (v, but, pas) => v + borner(but - v, -pas, pas);
	function suivre(dt) {
		const { a } = etat, pas = dt * VITE * 1.7;
		let bouge = false;
		/* Arrivé à l'instant compte encore : les autres pièces, qui l'attendaient, partent à l'image suivante. */
		const tenir = (qui, cle, but, vite) => { const la = qui[cle]; qui[cle] = vers(la, but, vite); bouge ||= la !== but; };
		tenir(etat, 'entre', objets.some((o) => o.aimant > 0 || o.p > 0) ? 1 : borner(a / ENTRER), pas / ENTRER);
		/* L'ordinateur se ferme quand toutes l'ont quitté ; en remontant, il se rouvre avant leur retour. */
		if (etat.monte ? a < VOIR + .02 : objets.every((o) => o.u >= DEHORS)) etat.ferme = !etat.monte;
		if (geste.vivre(dt, etat.ferme)) bouge = true;
		/* Rabattu, il monte et laisse la place aux cartes ; il redescend avant de se rouvrir. À l'étroit, il monte dès qu'il se tourne : les sphères attendent devant lui, et l'on veut voir son geste. */
		tenir(etat, 'haut', etat.ferme && (geste.clos || !place.large) ? 1 : 0, dt / MONTER);
		objets.forEach((o) => {
			/* Une par une : elle attend que l'ordinateur soit fermé, et que celle d'avant soit partie. */
			const devant = objets[o.i - 1], libre = o.u > DEHORS || (geste.clos && (!devant || devant.u >= DEHORS + (1 - DEHORS) * SUITE));
			const route = borner((a - partir(o)) / SORTIR) * DEHORS + (libre ? borner((a - quitter(o)) / DESCENDRE) * (1 - DEHORS) : 0);
			tenir(o, 'p', o.u > 0 || o.aimant === 1 || (a >= plier(o) && etat.entre === 1) ? 1 : 0, dt / PLIER);
			tenir(o, 'aimant', o.u > 0 ? 1 : etat.entre === 1 ? borner((a - aimanter(o)) / .17) : 0, pas / .17);
			tenir(o, 'u', o.q > 0 ? 1 : o.p === 1 && o.aimant === 1 ? Math.max(route, geste.repos && !etat.haut ? 0 : DEHORS) : 0, o.u < DEHORS ? pas / SORTIR * DEHORS : dt / TOMBER * (1 - DEHORS));
			tenir(o, 'q', o.u === 1 && route === 1 ? 1 : 0, dt / OUVRIR);
		});
		return bouge;
	}
	/* La route d'une sphère : elle sort vers nous et gagne sa halte par une courbe ; puis elle tombe droit sur sa carte. */
	function lieu(o, bas) {
		const aller = o.u <= DEHORS, k = doux(aller ? o.u / DEHORS : (o.u - DEHORS) / (1 - DEHORS)), r = 1 - k, sol = { x: o.sol.x, y: o.sol.y + bas }, [de, vers] = aller ? [o, o.halte] : [o.halte, sol], loin = vers.y - de.y;
		const courbe = (a, b, c, d) => r ** 3 * a + 3 * r * r * k * b + 3 * r * k * k * c + k ** 3 * d;
		return aller
			? { x: courbe(de.x, meler(de.x, vers.x, .3), vers.x, vers.x), y: courbe(de.y, de.y - 40, vers.y - 70, vers.y) }
			: { x: courbe(de.x, de.x, vers.x, vers.x), y: courbe(de.y, de.y + loin * .2, vers.y - loin * .5, vers.y) };
	}
	function poser() {
		const bas = reste(), monte = doux(etat.haut), parti = doux(borner(etat.a / .16));
		fond.style.transform = `translateY(${(-place.blanc * monte).toFixed(1)}px)`;
		geste.monter(place.y * monte, meler(1, place.e, monte));
		/* Le titre s'efface quand la scène commence : les cartes prendront sa place. */
		dit.style.opacity = 1 - parti; dit.style.transform = `translateY(${(-24 * parti).toFixed(1)}px)`; dit.style.visibility = parti === 1 ? 'hidden' : '';
		/* Le play part avec le titre, et revient avec lui. */
		jouer.style.opacity = 1 - parti; jouer.style.visibility = parti === 1 ? 'hidden' : '';
		if (!parti && etat.monte) jouer.classList.remove('est-parti');
		objets.forEach((o) => {
			const c = lieu(o, bas), dehors = doux(borner(o.u / DEHORS)), ouvre = doux(borner(o.q / .62)), rayon = meler(...o.r, dehors) * (1 + .2 * Math.sin(Math.PI * borner(o.u / DEHORS)));
			boules.set([c.x, c.y, rayon, o.aimant], 4 * o.i);
			cadres.set([o.page[1].x, o.page[2].y, ouvre, 1 - doux(borner((o.q - .6) / .4))], 4 * o.i);
			const arrive = o.q === 1;
			if (arrive !== o.arrive) { o.arrive = arrive; o.vue.classList.toggle('est-a-venir', !arrive); o.but.classList.toggle('est-attendu', !arrive); }
			/* À plat dans l'écran, la carte est celle de l'image ; dès que l'écran se vide, elle est en papier. */
			const range = etat.entre < 1 || arrive;
			if (range !== o.range) { o.range = range; o.toile.style.visibility = range ? 'hidden' : ''; o.fait = ''; }
			o.el.style.visibility = arrive ? 'hidden' : '';
			if (arrive) return;
			/* k : pliée ou non. L'objet tient toujours dans l'ouverture du papier : il s'y range, il en sort. */
			const tombe = o.q > 0, k = tombe ? 1 - doux(borner((o.q - .06) / .8)) : doux(o.p), ouvert = 1 - doux(borner((k - .12) / .5)), dans = tombe ? { x: o.fin.x - o.sol.x, y: o.fin.y - o.sol.y, e: o.fin.e } : { x: 0, y: 0, e: o.e };
			o.el.style.transform = `translate3d(${((c.x + dans.x * ouvert - o.x) / o.e).toFixed(2)}px, ${((c.y + dans.y * ouvert - o.y) / o.e).toFixed(2)}px, 0) scale(${(dans.e / o.e * ouvert).toFixed(4)})`;
			if (range) return;
			o.toile.style.transform = `translate3d(${(c.x - o.x).toFixed(1)}px, ${(c.y - o.y).toFixed(1)}px, 0)`;
			const boule = rayon * .44, tour = o.u * 9 + o.i, fait = `${tombe}${k.toFixed(3)}${boule.toFixed(1)}${tour.toFixed(2)}`;
			if (fait !== o.fait) { o.fait = fait; o.pli.dessiner(tombe ? o.page : o.case, k, boule, tour); }
		});
		const fini = objets.every((o) => o.q === 1);
		lettres?.peindre(etat.entre, boules, cadres, fini);
		/* Toutes posées : un seul film chromé passe, de la première à la dernière (Clément, 27/12/2026, 13 h 48 ; defile.css). */
		if (fini !== partie) rangee.classList.toggle('est-irise', fini);
		/* La nuit tombe sur l'écran pendant qu'elle le remplit. */
		geste.montrer(etat.entre === 1, borner(Math.min(...objets.map((o) => o.p)) * 1.2));
		/* Sa course finie, elle devient le compagnon du site (modules/compagnon), depuis la dernière carte posée. */
		if (fini !== partie) { partie = fini; dispatchEvent(new CustomEvent('cab:bulle', { detail: fini ? { de: cartes[n - 1].getBoundingClientRect() } : null })); }
	}
	const viser = () => borner((scrollY - debut) / course) * FIN;
	function arriver() { if (!mesure) return; etat.a = viser(); etat.monte = false; for (let i = 0; i < n + 6; i += 1) suivre(Infinity); poser(); }

	/*
	 * La page retenue : tant que la dernière carte n'est pas là, rien n'existe plus bas que l'ouverture. Le défilement s'y arrête de lui-même, à la molette, au doigt ou au clavier, sans qu'on touche à sa vitesse.
	 * Seul un geste est retenu, la molette, le doigt ou les flèches : un lien qui mène plus bas dans la page y mène. On ne retient jamais qui revient en arrière, qui demande la fin de la page (touche Fin) ou qui passe au clavier à la suite ; ni plus de huit secondes.
	 */
	let retenu = false, libre = performance.getEntriesByType('navigation')[0]?.type === 'back_forward', garde = 0, touche = -9999;
	for (const quoi of ['wheel', 'touchmove', 'keydown']) addEventListener(quoi, () => { touche = performance.now(); }, { passive: true });
	function retenir() {
		const oui = !libre && (retenu || performance.now() - touche < 1500) && scrollY > 0 && scrollY <= debut + course + 2 && !objets.every((o) => o.u === 1);
		if (oui && !garde && scrollY >= debut + course - 2) garde = setTimeout(liberer, 8000);
		if (!oui) { clearTimeout(garde); garde = 0; }
		if (oui !== retenu) { retenu = oui; document.documentElement.classList.toggle('est-retenu', oui); }
	}
	function liberer() { libre = true; retenir(); }
	addEventListener('keydown', (e) => { if (e.key === 'End') liberer(); });
	document.addEventListener('focusin', (e) => { if (retenu && !heros.contains(e.target) && !rangee.contains(e.target) && heros.compareDocumentPosition(e.target) & Node.DOCUMENT_POSITION_FOLLOWING && getComputedStyle(e.target).position !== 'fixed') liberer(); });

	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, .001, .05), but = viser(), ecart = but - etat.a;
		avant = maintenant;
		if (Math.abs(ecart) > .002) etat.monte = ecart < 0;
		/* Un cran de molette ne saute rien : la scène rattrape le doigt, calmement. */
		etat.a = Math.abs(ecart) < .0008 ? but : etat.a + borner(ecart * (1 - Math.exp(-7 * dt)), -VITE * dt, VITE * dt);
		const bouge = suivre(dt);
		poser();
		retenir();
		image = (bouge || etat.a !== but) && visible ? requestAnimationFrame(battre) : 0;
	}
	/* Ni l'un ni l'autre avant la première mesure, qui les appelle elle-même : dans un cadre hors de l'écran (modules/demander), la page tourne avant de se mesurer. */
	function reveiller() {
		if (image || !visible || !mesure) return;
		avant = performance.now() - 16;
		image = requestAnimationFrame(battre);
	}

	addEventListener('scroll', () => { retenir(); reveiller(); }, { passive: true });
	/* Le play : comme un grand coup de molette, la page va à la fin de l'ouverture et y attend que tout se pose. Remonter la page rejoue le geste à l'envers, et rend le bouton. */
	jouer.hidden = false;
	jouer.addEventListener('click', () => { if (!mesure) return; jouer.classList.add('est-parti'); touche = performance.now(); scrollTo({ top: debut + course, behavior: 'instant' }); });
	/* Les images des cartes sont prêtes avant l'arrivée. */
	cartes.slice(0, n).forEach((c) => c.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; }));
	/* À l'image suivante : mesurer change la hauteur de la page, que ceci observe. */
	new ResizeObserver(() => requestAnimationFrame(mesurer)).observe(document.body);
	new IntersectionObserver(([vu]) => {
		visible = vu.isIntersecting;
		if (visible) reveiller(); else arriver();
	}).observe(heros);
});
