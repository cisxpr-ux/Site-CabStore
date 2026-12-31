/*
 * La roue des cartes : une ronde de verre dont quatre cartes s'ouvrent. Toutes les places se calculent d'un seul endroit, à partir de trois nombres qui se rejoignent doucement.
 *   const roue = await CabRoue(toile, boutons, teintes)
 *   roue.ouvrir(vite)   la roue arrive, s'ouvre, le métal descend        roue.prendre(n)   la carte n s'avance, les autres passent en verre ; null : toutes reviennent
 *   roue.tailler()      à la taille de la section                        roue.voir(oui)    elle ne se dessine que visible, et s'arrête quand plus rien ne bouge
 */
window.CabRoue = async (toile, boutons, teintes) => {
	const T = THREE, C = window.CabCarte, H = 1.6, L = 1, VERRES = 9;   // une carte : 1 × 1,6 ; neuf verres de chaque côté
	const rendu = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
	rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
	rendu.toneMapping = T.NeutralToneMapping;
	const scene = new T.Scene(), camera = new T.PerspectiveCamera(20, 1, 1, 80), studio = C.lumiere(rendu);
	const forme = new T.Shape(), x = L / 2, y = H / 2, r = .085;
	forme.moveTo(-x + r, -y); forme.lineTo(x - r, -y); forme.quadraticCurveTo(x, -y, x, -y + r); forme.lineTo(x, y - r); forme.quadraticCurveTo(x, y, x - r, y); forme.lineTo(-x + r, y); forme.quadraticCurveTo(-x, y, -x, y - r); forme.lineTo(-x, -y + r); forme.quadraticCurveTo(-x, -y, -x + r, -y);
	const volume = new T.ExtrudeGeometry(forme, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 8 });
	volume.translate(0, 0, -.015);
	const photos = await Promise.all(boutons.map((b) => C.photo(b.querySelector('img'))));
	const porte = boutons.length, neutre = new T.Color('#c9ccc6');
	/* rang : sa place dans la ronde, de gauche à droite ; les quatre portes sont au milieu. */
	const cartes = Array.from({ length: VERRES * 2 + porte }, (_, rang) => {
		const n = rang - VERRES, est = n >= 0 && n < porte;
		const o = new T.Mesh(volume, C.matiere(est ? new T.Color(teintes[n]) : neutre, est ? photos[n] : null, studio));
		scene.add(o);
		return { o, u: o.material.userData.nombres, rang, n: est ? n : null, avance: 0, metal: 0 };
	});
	const milieu = (cartes.length - 1) / 2, doux = (t) => t * t * (3 - 2 * t), entre = (a, b, t) => a + (b - a) * t, borne = (t) => Math.min(1, Math.max(0, t));
	const etat = { arrive: 0, ouvert: 0, pris: null, large: 1, haut: 1, rayon: 3, vu: false, depuis: 0, joue: false };
	let demande = 0, avant = 0;

	/* La place d'une carte : son angle autour de la roue, son tour sur elle-même (de face quand elle est ouverte), sa distance au moyeu. */
	const placer = (c) => {
		const o = etat.ouvert, ecart = c.rang - milieu;
		const ferme = ecart * .148 - (1 - etat.arrive) * 1.5;
		const pas = 1.08 / (etat.rayon - .64), bord = pas * (porte / 2), cote = Math.sign(ecart) * (bord + .04 + (Math.abs(ecart) - porte / 2) * .37 / etat.rayon);
		const angle = entre(ferme, c.n === null ? cote : (c.n - (porte - 1) / 2) * pas, o);
		const biais = c.n === null ? entre(.72, .98, o) : entre(.72, .0, o);
		const s = 1 + c.avance * .2, d = etat.rayon + (c.n === null ? -.1 * o : .16 * o) - c.avance * .2;   // choisie, elle grandit vers le creux, sans sortir du cadre
		c.o.position.set(Math.sin(angle) * d, Math.cos(angle) * d, (c.n === null ? 0 : .12 * o) + c.rang * .012 + c.avance * .9);
		c.o.rotation.set(0, 0, -angle * (1 - c.avance * .55));
		c.o.rotateY(biais + (c.n === null ? 0 : (1 - c.avance) * .16 * o * Math.sign(ecart) * -1));
		c.o.scale.setScalar(s);
		c.u.metal.value = c.metal;
		c.o.material.depthWrite = c.metal > .5;
		c.o.renderOrder = c.avance > .01 ? 90 : c.n === null ? c.rang : 40 + c.rang;
		/* Loin sur les côtés, la carte s'efface avant le bord de l'écran. */
		c.u.estompe.value = borne((1.62 - Math.abs(angle)) / .5);
		c.o.visible = c.u.estompe.value > .01;
	};

	/* Le bouton est posé sur sa carte, à sa taille, mais droit : penchés, deux voisins se chevaucheraient dans les coins. Seul son contour, au clavier, suit la carte (--penche). */
	const point = new T.Vector3();
	const poserBoutons = () => cartes.forEach((c) => {
		if (c.n === null) return;
		c.o.updateMatrixWorld();
		const s = c.o.scale.x;
		point.setFromMatrixPosition(c.o.matrixWorld).project(camera);
		const cx = (point.x + 1) / 2 * etat.large, cy = (1 - point.y) / 2 * etat.haut;
		const z = camera.position.z - c.o.position.z, parUnite = etat.haut / (2 * Math.tan(camera.fov * Math.PI / 360) * z);
		Object.assign(boutons[c.n].style, { width: `${(L * s * parUnite).toFixed(1)}px`, height: `${(H * s * parUnite).toFixed(1)}px`, transform: `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) translate(-50%, -50%)`, zIndex: c.avance > .5 ? 2 : 1 });
		boutons[c.n].style.setProperty('--penche', `${(-c.o.rotation.z).toFixed(4)}rad`);
	});

	const dessiner = () => { cartes.forEach(placer); poserBoutons(); rendu.render(scene, camera); };
	const vers = (a, b, t) => (Math.abs(b - a) < .002 ? b : a + (b - a) * t);
	const image = (t) => {
		demande = 0;
		const dt = Math.min(.05, (t - avant) / 1000 || .016); avant = t;
		let bouge = false;
		if (etat.joue) {
			etat.depuis += dt;
			etat.arrive = 1 - (1 - borne(etat.depuis / 1.1)) ** 3;
			etat.ouvert = doux(borne((etat.depuis - .55) / .95));
			bouge = etat.depuis < 1.5;
			if (!bouge) etat.joue = false;
		}
		cartes.forEach((c) => {
			if (c.n === null) return;
			const pris = etat.pris === c.n, veut = etat.ouvert > .45 + c.n * .1 && (etat.pris === null || pris) ? 1 : 0;
			const a = vers(c.avance, pris ? 1 : 0, 1 - Math.exp(-dt * 9)), m = vers(c.metal, veut, 1 - Math.exp(-dt * 5));
			bouge ||= a !== c.avance || m !== c.metal;
			c.avance = a; c.metal = m;
		});
		dessiner();
		if (bouge && etat.vu) demande = requestAnimationFrame(image);
	};
	const vivre = () => { if (!demande && etat.vu) { avant = performance.now(); demande = requestAnimationFrame(image); } };

	/* Le cadre : le moyeu en bas, au milieu ; la roue touche presque le haut. */
	const tailler = () => {
		const { clientWidth: l, clientHeight: h } = toile;
		if (!l || !h) return;
		Object.assign(etat, { large: l, haut: h });
		rendu.setSize(l, h, false);
		camera.aspect = l / h;
		/* Ce qu'on voit en largeur, en cartes : assez au téléphone pour les quatre, sans les rapetisser à l'ordinateur. */
		const vue = Math.max(6.1, Math.min(9.6, l / h * 5.2)), d = vue / camera.aspect / 2 / Math.tan(camera.fov * Math.PI / 360), haut = vue / camera.aspect;
		etat.rayon = Math.min(l > 700 ? 3.3 : 2.75, haut * .68);
		camera.position.set(0, etat.rayon + 1.28 - haut / 2, d);
		camera.lookAt(0, camera.position.y, 0);
		camera.updateProjectionMatrix();
		dessiner();
	};
	tailler();
	await rendu.compileAsync(scene, camera);
	return {
		tailler,
		voir(oui) { etat.vu = oui; vivre(); },
		ouvrir(vite) {
			if (vite) { Object.assign(etat, { arrive: 1, ouvert: 1 }); cartes.forEach((c) => { if (c.n !== null) c.metal = 1; }); dessiner(); } else etat.joue = true;
			vivre();
		},
		prendre(n, vite) {
			etat.pris = n;
			if (vite) { cartes.forEach((c) => { if (c.n !== null) { c.avance = +(c.n === n); c.metal = +(n === null || c.n === n); } }); dessiner(); }
			vivre();
		},
	};
};
