/*
 * L'écran qui présente les rayons, et sa caméra : un Dell UltraSharp U2724D sur son pied, posé sur un sol de chêne ; dedans, un menu à l'ancienne, un rayon par page, les appareils debout sur des tablettes de verre (Clément, 26/12/2026, 22 h 03).
 * Une unité = la hauteur d'un téléphone ; la dalle de l'écran est à z = 0, le sol à y = 0. Les cotes viennent des photos officielles de Dell. Au téléphone, il pivote debout, comme le vrai.
 *   const s = await CabEcran(planches, { serre, chene, cou, marques, encre });   null sans WebGL ; planches : [[objet, …], …], ce que lit CabObjets
 *                                serre : l'écran debout d'un téléphone ; chene : l'image du sol ; cou : celle du pied ; marques : les logos, chargés, par nom
 *   s.toile ; s.cadrer(l, h, utile) à poser dans la page, à sa taille ; utile : la largeur du contenu de la page
 *   s.repos                        la dalle quand on est dehors, au même format
 *   s.dalle                        où est l'image de l'écran, dans la toile, en pixels : { x, y, l, h }. La toile y est transparente : le fond (vagues.js) passe dessous, le menu dessus
 *   s.regarder(planche)            la page de ce rayon glisse dans l'écran. s.glisser(dx) : de côté, en pixels ; s.lacher() : la page la plus proche se cale
 *   s.viser(x, y)                  de -1 à 1 : la dalle reste en place, ce qu'elle contient glisse derrière, comme derrière une vitre
 *   s.prendre(i, sens)             on entre dans l'écran : la caméra plonge, le cadre sort de la vue, l'objet passe en première page, le reste s'efface devant le fond (Clément, 22 h 18). Déjà dedans, l'autre s'en va et lui arrive, du bas (sens 1) ou du haut (-1)
 *   s.poser()                      on ressort, l'objet retourne à sa place. s.tourner(dx, dy) en pixels, puis s.lacher()
 *   s.vignette(i, taille)          l'objet seul, de face, dans une petite toile à lui
 *   s.colorer(i, teinte) ; s.etiqueter(i, prix)
 *   s.vivre(dt)                    un pas de temps, dessiné ; rend faux quand plus rien ne bouge ; vivre(dt, false) avance sans dessiner
 *   s.place(i)                     où est l'objet posé, dans la toile, en pixels : { x, y, l, h } ; s.tenu() : de même pour l'objet pris
 *   s.montrer()                    dessine sans avancer
 *   s.tirer(dy)                    l'objet pris descend sous le doigt, en pixels ; s.lacher() rend vrai si on l'a tiré assez pour le reposer
 *   s.finesse(k)                   la part des pixels de l'écran que la scène dessine, de 0,5 à 1
 *   s.volumes()                    pour les essais : chaque objet, en boîte { nom, de, page, centre, demi, axes }
 * Tout ce qui bouge est un ressort amorti : il arrive sans dépasser, et on peut l'interrompre à tout moment.
 * Le chemin d'un objet n'a qu'une mesure, sa sortie, de 0 (posé) à 1 (tenu) : place, taille et pose en découlent, à l'aller comme au retour.
 * Il quitte d'abord l'écran tout droit ; une fois dehors seulement, il glisse à sa place et se tourne. L'appareil montré de dos, lui, reste dans l'écran.
 */
window.CabEcran = async (planches, { serre, chene, cou, marques, encre }) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.1;
	rendu.setClearColor(0, 0);
	rendu.autoClear = false;
	/* Deux scènes : monde, l'écran et son sol ; scene, ce que montre l'écran. */
	const { rond, dalle, face, unir } = CabVolumes, scene = new THREE.Scene(), monde = new THREE.Scene(), Q = Math.PI / 2;
	for (const s of [scene, monde]) {
		const lampe = ORDINATEUR.eclairer(s, rendu, { force: 1.15 }), partout = new THREE.HemisphereLight('#ffffff', '#f3e6d4', .75);
		lampe.castShadow = false;
		lampe.intensity = 1.25;
		lampe.position.set(-6, 5, 9);
		lampe.layers.enable(1);
		partout.layers.enable(1);
		s.add(partout);
	}
	rendu.shadowMap.enabled = false;
	const atelier = CabObjets(Math.min(8, rendu.capabilities.getMaxAnisotropy()), marques);
	const borner = (v, a, b) => Math.min(b, Math.max(a, v)), meler = (a, b, k) => a + (b - a) * k;
	/* De 0 à 1, sans à-coup au départ ni à l'arrivée. */
	const doux = (t) => { const k = borner(t, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); };
	/* Un ressort : x va vers vers, avec sa vitesse v. Son frein est le plus petit qui l'empêche d'osciller. */
	function ressort(x, raideur) { return { x, v: 0, vers: x, raideur, frein: 2 * Math.sqrt(raideur) }; }

	/* Les cotes de l'image, L x H, puis de l'appareil autour, en parts de son grand côté G : bords, pied. barre : la part du haut, au menu. */
	const L = serre ? 3.8 : 6.6, H = serre ? L * 16 / 9 : L * 9 / 16, G = Math.max(L, H), BARRE = H * (serre ? .115 : .19);
	const BORD = serre ? { g: .018 * G, d: .008 * G, h: .011 * G, b: .011 * G } : { g: .011 * G, d: .011 * G, h: .008 * G, b: .018 * G };
	const SOCLE = .014 * G, COU = .1 * G, BAS = SOCLE + COU + BORD.b, SOMMET = BAS + H + BORD.h, LARGE = L + BORD.g + BORD.d;
	const AIR = .18, CHAMP = 27, PAGE = L + .6;

	/* --- Ce que montre l'écran : une page par rayon. --- */
	const garnis = await Promise.all(planches.map((p) => Promise.all(p.map(atelier.creer))));
	/* Au téléphone, l'appareil est seul : son double de dos prendrait la place d'un autre. */
	if (serre) garnis.flat().forEach((o) => { o.jumeau = o.ecart = null; });
	/* À côté de chaque objet, sa carte : un éclaté en carton fluo, rempli au feutre, comme dans le magasin de David (Clément, 19 h 02). Sa plus longue pointe montre l'objet. */
	const FICHE = { l: .84, h: .66, ecart: .06, z: -.3, penche: .1 };
	const large = (o) => (o.ecart ? o.l + 2 * o.ecart.x : o.l * Math.cos(o.cap) + o.p * Math.abs(Math.sin(o.cap)) * .6), ecarter = (o) => FICHE.ecart + o.p * .11, tient = (o) => large(o) + ecarter(o) + FICHE.l;
	const besoin = (liste) => liste.reduce((t, o) => t + tient(o) + AIR, AIR), haute = (o) => Math.max(o.h, FICHE.h);
	/* Les objets d'une page, en rangées égales quand elles tiennent ; g : leur grossissement, une page peu garnie se montre plus grand. */
	const pages = garnis.map((liste, page) => {
		const rangs = [[]];
		liste.forEach((o) => { if (rangs.at(-1).length && besoin([...rangs.at(-1), o]) > L) rangs.push([]); rangs.at(-1).push(o); });
		const n = Math.ceil(liste.length / rangs.length), egales = Array.from({ length: Math.ceil(liste.length / n) }, (_, i) => liste.slice(i * n, i * n + n)), R = egales.every((r) => besoin(r) <= L) ? egales : rangs;
		const hauteurs = R.map((r) => Math.max(...r.map(haute)) + .27), place = H - BARRE - .1, g = Math.min(1.7, L / Math.max(...R.map(besoin)), place / hauteurs.reduce((t, h) => t + h, 0));
		const groupe = new THREE.Group();
		scene.add(groupe);
		let y = BAS + (place + hauteurs.reduce((t, h) => t + h, 0) * g) / 2 + .02;
		return { page, groupe, g, rangs: R.map((r, i) => { y -= hauteurs[i] * g; return { liste: r, y: y + .07 * g }; }) };
	});
	const objets = pages.flatMap(({ page, g, rangs }) => rangs.flatMap(({ liste, y }) => {
		const vide = (L / g - liste.reduce((t, o) => t + tient(o), 0)) / (liste.length + 1);
		let x = -L / g / 2;
		return liste.map((o) => {
			const t = tient(o), sien = large(o), z = -(o.recul ?? .42) * g;
			x += vide + sien / 2;
			const lieu = { x: x * g, y: y + (o.assise ?? o.h / 2) * g, z }, fiche = (x + sien / 2 + ecarter(o) + FICHE.l / 2) * g;
			x += t - sien / 2;
			/* depart : d'où part l'appareil qu'on prend ; creux : ce qu'il lui faut avancer pour être tout entier hors de l'écran. */
			const depart = { x: lieu.x + (o.ecart?.x ?? 0) * g, y: lieu.y, z: z + (o.ecart?.z ?? 0) * g };
			const creux = .06 - depart.z + (o.p * Math.cos(o.cap) + o.l * Math.abs(Math.sin(o.cap)) + o.h * Math.sin(o.penche)) / 2 * g;
			return { ...o, page, g, sol: y, lieu, depart, creux, fiche, large: sien * g, dehors: 0, base: o.cap, sortie: ressort(0, 46), tour: ressort(o.cap, 40), pique: ressort(0, 60), ecartTour: ressort(0, 90), chute: ressort(0, 60), teinte: ressort(1, 30), entre: ressort(1, 62), sens: 1, part: false };
		});
	}));

	const poser = (g, m, ou) => { const o = new THREE.Mesh(g, m); ou.add(o); return o; }, plan = (l, h, x, y, z, a = 0) => new THREE.PlaneGeometry(l, h).rotateX(a).translate(x, y, z);
	const lueur = (color, opacity, map = null) => new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false, toneMapped: false });
	const flou = atelier.image(128, 128, (p, l, h) => { p.filter = 'blur(11px)'; p.fillStyle = '#fff'; p.beginPath(); p.roundRect(30, 30, l - 60, h - 60, 16); p.fill(); });
	const contact = (ou, l, p, x, y, z, force) => poser(plan(l * 1.6, p * 1.6, x, y, z, -Q), lueur('#05060a', force, flou), ou);
	/* Une tablette de verre par rangée : son plateau, son bord qui prend la lumière. */
	const verre = lueur('#ffffff', .2), tranche = lueur('#ffffff', .72);
	pages.forEach(({ groupe, g, rangs }) => rangs.forEach(({ liste, y }) => {
		const l = Math.min(L - .24, (besoin(liste) + .1) * g), p = 1.05 * g;
		poser(plan(l, p, 0, y - .001, -p / 2 - .04, -Q), verre, groupe);
		poser(dalle(rond(l, .022, .01, 4), .02, .004, 3).translate(0, y - .012, -.04), tranche, groupe);
	}));
	objets.forEach((o) => {
		const { groupe } = pages[o.page], p = o.ecart ? .38 : borner(o.p * Math.cos(o.cap) + o.l * Math.abs(Math.sin(o.cap)), .22, .8);
		contact(groupe, o.large * .94, p * o.g, o.lieu.x, o.sol + .004, o.lieu.z - .01, .34);
		scene.add(o.tout);
		if (!o.jumeau) return;
		/* Le même appareil, vu de dos : il reste dans l'écran quand on prend l'autre. */
		o.jumeau.position.set(o.lieu.x - o.ecart.x * o.g, o.lieu.y, o.lieu.z - o.ecart.z * o.g);
		o.jumeau.rotation.set(-o.penche, Math.PI, 0);
		o.jumeau.scale.setScalar(o.g);
		groupe.add(o.jumeau);
	});

	/* --- L'écran lui-même, sur son sol. --- */
	const { matiere } = atelier, metal = matiere({ color: '#e3e4e3', roughness: .36, metalness: .45 }), nuit = matiere({ color: '#0b0c10', roughness: .3 }), gris = matiere({ color: '#34363b', roughness: .5 });
	const image = (source, roughness, plus) => { const t = new THREE.Texture(source); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return matiere({ map: t, roughness, ...plus }); };
	/* Un contour à angles francs, un peu adoucis. */
	const angles = (points, r) => points.flatMap(([x, y], i) => {
		const a = points.at(i - 1), b = points[(i + 1) % points.length], u = [x - a[0], y - a[1]], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v), nu = [u[1] / lu, -u[0] / lu], nv = [v[1] / lv, -v[0] / lv], s = 1 + nu[0] * nv[0] + nu[1] * nv[1], cx = x - (nu[0] + nv[0]) / s * r, cy = y - (nu[1] + nv[1]) / s * r;
		return Array.from({ length: 6 }, (_, k) => { const w = [meler(nu[0], nv[0], k / 5), meler(nu[1], nv[1], k / 5)], n = Math.hypot(...w), nx = w[0] / n, ny = w[1] / n; return { x: cx + nx * r, y: cy + ny * r, nx, ny }; });
	});
	const corps = [(BORD.d - BORD.g) / 2, BAS + (H + BORD.h - BORD.b) / 2, SOMMET - BAS + BORD.b];
	poser(dalle(rond(LARGE, corps[2], .0045 * G, 6), .03 * G, .003 * G, 4).translate(corps[0], corps[1], -.015 * G), nuit, monde);
	poser(dalle(rond(LARGE - .012 * G, corps[2] - .012 * G, .006 * G, 6), .05 * G, .02 * G, 6).translate(corps[0], corps[1], -.05 * G), metal, monde);
	poser(serre ? dalle(rond(.0035 * G, corps[2] - .02 * G, .001 * G, 2), .002, .0006, 1).translate(-L / 2 - BORD.g + .004 * G, corps[1], .001) : dalle(rond(LARGE - .02 * G, .0035 * G, .001 * G, 2), .002, .0006, 1).translate(0, BAS - BORD.b + .004 * G, .001), gris, monde);
	/* Le pied : son cou porte la photo officielle, nom compris ; sa base, plus étroite devant, un dessous noir en retrait. */
	const lc = .0585 * G, hc = lc * cou.height / cou.width, pz = -.124 * G, base = (e) => angles([[-.189 * G + e, -.133 * G + e], [.189 * G - e, -.133 * G + e], [.21 * G - e, .133 * G - e], [-.21 * G + e, .133 * G - e]], .006 * G);
	poser(dalle(rond(lc, .3 * G, .004 * G, 4), .05 * G, .004 * G, 3).translate(0, SOCLE + .15 * G, pz - .0255 * G), metal, monde);
	poser(face(rond(lc, hc, .002 * G, 3)).translate(0, SOCLE + hc / 2, pz + .001), image(cou, .5), monde);
	poser(dalle(base(0), SOCLE * .62, .0022 * G, 4).rotateX(-Q).translate(0, SOCLE * .69, -.063 * G), metal, monde);
	poser(dalle(base(.008 * G), SOCLE * .4, .001 * G, 2).rotateX(-Q).translate(0, SOCLE * .2, -.063 * G), nuit, monde);
	/* Le sol : un plateau de chêne d'un bord à l'autre de la page, son fil en long, son chant devant. */
	const sol = image(chene, .46), plateau = boiteBois(60, .17, 3.1);
	sol.map.wrapS = sol.map.wrapT = THREE.RepeatWrapping;
	sol.color.set('#e9d9c6');
	poser(plateau.translate(0, -.085, -.42), sol, monde);
	function boiteBois(l, h, p) {
		const g = dalle(rond(l, h, .03, 5), p, .02, 5), q = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
		for (let i = 0; i < q.count; i += 1) uv.setXY(i, q.getX(i) / 2.6, (Math.abs(n.getY(i)) > .6 ? q.getZ(i) : q.getY(i) + .37) / 2.6);
		return g;
	}
	contact(monde, .42 * G, .27 * G, 0, .003, -.055 * G, .5);
	contact(monde, LARGE * .8, .5, 0, .002, -.05, .16);

	/* Les cartes : une seule planche d'images, le carton découpé et ce qui y est écrit. Une couleur après l'autre, celles du paquet. */
	const FLUO = ['#ff5a4f', '#ffe81a', '#4fe05a', '#ff9326', '#d77bff', '#45c8ff'], CASE = { l: 420, h: 330 }, COLS = 4, rangees = Math.ceil(objets.length / COLS), cartons = document.createElement('canvas'), plume = cartons.getContext('2d');
	/* Le contour : dix-neuf pointes inégales autour d'une ellipse, en part de la carte ; la plus longue, en bas à gauche, va vers l'objet. */
	const POINTES = 19, LONGUE = 12, eclate = Array.from({ length: POINTES * 2 }, (_, k) => {
		const a = -Q - k * Math.PI / POINTES, long = k % 2 ? .76 : k === LONGUE ? 1 : .88 + .08 * Math.sin(k * 2.3);
		return [Math.cos(a) * long / 2, Math.sin(a) * long / 2];
	}), PIED_CARTE = Math.max(...eclate.map(([, h]) => h)) * FICHE.h;
	cartons.width = CASE.l * COLS; cartons.height = CASE.h * rangees;
	const planche = new THREE.CanvasTexture(cartons);
	planche.colorSpace = THREE.SRGBColorSpace;
	planche.anisotropy = 8;
	const carton = new THREE.MeshBasicMaterial({ map: planche, transparent: true, alphaTest: .3, toneMapped: false });
	objets.forEach((o, i) => {
		const carte = new THREE.Mesh(new THREE.PlaneGeometry(FICHE.l, FICHE.h), carton), uv = carte.geometry.attributes.uv, [c, r] = [i % COLS, Math.floor(i / COLS)], { groupe } = pages[o.page];
		for (let k = 0; k < 4; k += 1) uv.setXY(k, (c + uv.getX(k)) / COLS, 1 - (r + 1 - uv.getY(k)) / rangees);
		carte.position.set(o.fiche, o.sol + PIED_CARTE * Math.cos(FICHE.penche) * o.g, FICHE.z * o.g);
		carte.rotation.set(-FICHE.penche, 0, i % 2 ? .04 : -.03);
		carte.scale.setScalar(o.g);
		groupe.add(carte);
		contact(groupe, FICHE.l * .5 * o.g, .16 * o.g, o.fiche, o.sol + .003, (FICHE.z + .02) * o.g, .3);
	});
	/* Au feutre noir : la marque, le nom, et le prix seul au milieu ; le grade est sur la fiche de l'objet (Clément, 19 h 41). */
	function etiqueter(i, texte) {
		const { nom, marque } = objets[i], cx = (i % COLS) * CASE.l + CASE.l / 2, y = Math.floor(i / COLS) * CASE.h;
		plume.clearRect(cx - CASE.l / 2, y, CASE.l, CASE.h);
		plume.fillStyle = FLUO[i % FLUO.length]; plume.lineJoin = 'round'; plume.beginPath();
		eclate.forEach(([gx, gy]) => plume.lineTo(cx + gx * CASE.l, y + CASE.h / 2 + gy * CASE.h));
		plume.closePath(); plume.fill();
		plume.fillStyle = encre; plume.textAlign = 'center'; plume.textBaseline = 'middle';
		const police = (corps) => { plume.font = `${corps}px "Permanent Marker", cursive`; plume.wordSpacing = `${corps * .22}px`; };
		/* L'espace du feutre est très étroit : on l'ouvre, « Watch 5 » se lit en deux mots. */
		const ecrire = (mots, corps, large, h) => { do police(corps -= 1); while (plume.measureText(mots).width > large && corps > 18); plume.fillText(mots, cx, y + h); };
		/* La marque est déjà sur la première ligne : elle ne se redit pas dans le nom. */
		const suite = marque ? nom.replace(marque, '').replace(/ +/g, ' ').trim() || nom : nom;
		if (marque) { ecrire(marque, 38, 190, 98); ecrire(suite, 50, 280, 146); } else {
			/* Sans marque, le nom prend les deux lignes, coupé au plus près de son milieu. */
			const mots = nom.split(' '), coupe = mots.map((_, n) => n).slice(1).sort((a, b) => Math.abs(mots.slice(0, a).join(' ').length - nom.length / 2) - Math.abs(mots.slice(0, b).join(' ').length - nom.length / 2))[0];
			if (coupe) { ecrire(mots.slice(0, coupe).join(' '), 44, 210, 98); ecrire(mots.slice(coupe).join(' '), 44, 280, 144); } else ecrire(nom, 52, 280, 124);
		}
		police(66);
		plume.fillText(texte, cx, y + 210);
		planche.needsUpdate = true;
		reveil = true;
	}
	/* La gomme : quand un objet passe en première page, elle efface les tablettes et le reste, jusqu'à la transparence ; le fond qui ondule dessous reste seul. */
	const brume = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, blending: 5, blendEquation: 100, blendSrc: 200, blendDst: 205, blendSrcAlpha: 200, blendDstAlpha: 205 }));
	brume.renderOrder = 9;
	brume.layers.set(2);
	scene.add(brume);

	/* --- La caméra --- */
	const camera = new THREE.PerspectiveCamera(CHAMP, 1, .8, 40), TAN = Math.tan(CHAMP * Math.PI / 360);
	const vue = { page: ressort(0, 52), zoom: ressort(0, 34), dx: ressort(0, 40), dy: ressort(0, 40) };
	let taille = { l: 1, h: 1 }, haut = 1, dalleVue = { x: 0, y: 0, l: 1, h: 1 }, repos = dalleVue, etroit = false, choisie = 0, pris = -1, reveil = true, saisie = false, part = 1;
	const ratio = () => taille.l / taille.h, decale = (o) => (o.page - vue.page.x) * PAGE;
	function regarder(p) { choisie = vue.page.vers = p; reveil = true; }
	/* Dehors : l'écran entier, son pied et un peu de sol, aussi grand que la place le permet. Dedans : l'image de l'écran couvre toute la vue, son cadre est sorti. */
	const zoom = () => borner(vue.zoom.x, 0, 1), dedans = () => Math.min(H, L / ratio()) * .985, hauteur = () => haut * (dedans() / haut) ** zoom();
	const milieuDehors = () => SOMMET + .1 - haut / 2;
	/* Le milieu suit la hauteur : le point qu'on vise reste sur sa droite, la plongée est une seule poussée. */
	const centre = () => meler(BAS + H / 2, milieuDehors(), haut === dedans() ? 1 : (hauteur() - dedans()) / (haut - dedans()));
	function situer() { const k = taille.h / hauteur(); return { x: Math.round(taille.l / 2 - L / 2 * k), y: Math.round(taille.h / 2 - (BAS + H - centre()) * k), l: Math.round(L * k), h: Math.round(H * k) }; }
	function cadrer(l, h, utile = l) {
		taille = { l, h };
		etroit = l < 700;
		haut = Math.max(SOMMET + (serre ? .7 : .62), LARGE * l / utile / ratio());
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * part);
		rendu.setSize(l, h, false);
		camera.aspect = l / h;
		const ici = vue.zoom.x;
		vue.zoom.x = 0; repos = situer(); vue.zoom.x = ici; dalleVue = situer();
		reveil = true;
	}
	/* Où se tient l'objet pris : son milieu dans la toile, de -1 à 1, et la part de la hauteur qu'il remplit. */
	const tenue = () => etroit ? { u: 0, v: .3, part: .33, large: .56 } : { u: .42, v: .16, part: .56, large: .34 };

	const sommet3 = new THREE.Vector3();
	function placer(o) {
		const s = borner(o.sortie.x, 0, 1), t = tenue(), petit = .6 + .4 * Math.min(1, Math.max(o.l, o.h)), D = camera.position.z, e = camera.projectionMatrix.elements;
		/* petit : une petite pièce ne se montre pas aussi grande qu'un ordinateur. */
		const d = Math.max(o.h / (t.part * 2 * TAN), Math.hypot(o.l, o.p * .6) / (t.large * 2 * TAN * ratio())) / petit;
		/* Toujours devant l'écran : s'il devait s'éloigner davantage pour tenir, il rapetisse. */
		const pres = Math.min(d, D - 1.2), loin = D - o.depart.z, ici = loin * (pres / loin) ** s;
		/* seuil : la sortie où il a tout entier quitté l'écran. Avant, il va droit ; après, dehors va de 0 à 1 et mène le côté, la taille et la pose. */
		const seuil = Math.log(loin / (loin - o.creux)) / Math.log(loin / pres), k = o.dehors = doux((s - seuil) / (1 - seuil));
		o.tout.position.set(
			meler(o.depart.x + decale(o), camera.position.x + (t.u + e[8]) * ici / e[0], k),
			meler(o.depart.y, camera.position.y + (t.v + e[9] - o.chute.x * 2 / taille.h) * ici / e[5], k),
			D - ici);
		/* Il arrive en première page, ou la quitte, en glissant : la page tourne. */
		const e2 = o.entre.x;
		o.tout.position.y -= (1 - e2) * o.sens * hauteur() * .8;
		o.tout.scale.setScalar(meler(o.g, pres / d, k) * (.7 + .3 * e2));
		o.tout.rotation.set(meler(-o.penche, o.pique.x, k), meler(o.base, o.tour.x, k) + o.ecartTour.x, 0, 'XYZ');
		o.tout.visible = s > .002 || Math.abs(decale(o)) < PAGE;
	}
	function viserCamera() {
		dalleVue = situer();
		const D = hauteur() / 2 / TAN, e = camera.projectionMatrix.elements;
		camera.position.set(vue.dx.x, centre() + vue.dy.x, D);
		camera.updateProjectionMatrix();
		/* Le centre de l'image reste sur la dalle : seule la profondeur glisse, comme derrière une vitre. */
		e[8] = -e[0] * vue.dx.x / D;
		e[9] = -e[5] * vue.dy.x / D;
		camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
		camera.updateMatrixWorld();
		pages.forEach((p) => { p.groupe.position.x = (p.page - vue.page.x) * PAGE; p.groupe.visible = Math.abs(p.groupe.position.x) < PAGE; });
	}

	/* Le premier sort de sa tablette pendant que la caméra plonge ; ensuite, une page chasse l'autre. */
	function prendre(i, sens = 1) {
		const o = objets[i], avant = objets[pris];
		if (pris === i) return;
		pris = i;
		vue.zoom.vers = 1;
		o.tour.vers = o.base - o.cap - .42;
		o.pique.vers = o.incline ?? .06;
		o.tour.x = o.tour.vers; o.pique.x = o.pique.vers; o.tour.v = o.pique.v = 0;
		if (avant) {
			avant.part = true; avant.entre.vers = 0; avant.sens = -sens; avant.chute.vers = 0;
			if (!o.part) { o.entre.x = 0; o.sens = sens; }
			o.part = false; o.entre.vers = 1; o.sortie.x = o.sortie.vers = 1; o.sortie.v = 0;
		} else o.sortie.vers = 1;
		regarder(o.page);
	}
	/* Celui qui a quitté la première page est de retour sur sa tablette, sans qu'on l'ait vu faire. */
	function rentrer(o) { o.part = false; o.sortie.x = o.sortie.vers = o.chute.x = o.chute.vers = 0; o.entre.x = o.entre.vers = 1; o.base = o.tour.x = o.tour.vers = o.cap; o.ecartTour.x = 0; }
	function reposer(o) {
		o.sortie.vers = o.chute.vers = 0;
		o.tour.vers = o.tour.x + o.tour.v * .1;
		/* Le plus court chemin vers sa pose, sans défaire les tours : la base change de tour, et l'écart que cela ferait s'efface en douceur. */
		const ici = meler(o.base, o.tour.x, o.dehors) + o.ecartTour.x, base = o.cap + Math.round((ici - o.cap) / (4 * Q)) * 4 * Q;
		o.ecartTour.x += (o.base - base) * (1 - o.dehors);
		o.base = base;
	}
	function tourner(dx, dy) {
		const o = objets[pris], k = 2 * Math.PI / Math.min(620, taille.l * 1.15);
		saisie = true;
		o.tour.vers += dx * k;
		o.pique.vers = borner(o.pique.vers + dy * k * .7, -.75, .95);
		/* Sous le doigt, il suit sans retard ; sa vitesse reste celle du geste. */
		o.tour.v = o.tour.v * .5 + (o.tour.vers - o.tour.x) * 30; o.tour.x = o.tour.vers; o.pique.x = o.pique.vers; o.pique.v = 0;
		reveil = true;
	}
	function tirer(dy) { const c = objets[pris].chute; saisie = true; c.v = c.v * .5 + dy * 30; c.x = c.vers = Math.max(0, c.x + dy); reveil = true; }
	function glisser(dx) {
		const u = -dx / dalleVue.l * L / PAGE, x = vue.page.x + u;
		saisie = true;
		/* Passé la première ou la dernière page, elle résiste. */
		vue.page.x += x < 0 || x > pages.length - 1 ? u * .3 : u;
		vue.page.v = vue.page.v * .5 + u * 30;
		vue.page.vers = vue.page.x;
		reveil = true;
	}
	function lacher() {
		if (!saisie) return false;
		saisie = false;
		reveil = true;
		if (pris >= 0 && objets[pris].chute.x > 0) { const c = objets[pris].chute, assez = c.x + c.v * .12 > 80; c.vers = 0; return assez; }
		if (pris >= 0) { const o = objets[pris]; o.tour.v = borner(o.tour.v, -14, 14); o.tour.vers = o.tour.x + o.tour.v * .24; o.pique.vers = o.incline ?? .06; }
		else regarder(borner(Math.round(borner(vue.page.x + vue.page.v * .18, choisie - 1, choisie + 1)), 0, pages.length - 1));
		return false;
	}

	/* De petits pas : un ressort reste juste quand une image tarde. */
	function avancer(r, dt) {
		for (let t = dt; t > 0; t -= 1 / 240) { const p = Math.min(t, 1 / 240); r.v += (r.raideur * (r.vers - r.x) - r.frein * r.v) * p; r.x += r.v * p; }
		if (Math.abs(r.vers - r.x) < .0004 && Math.abs(r.v) < .002) { r.x = r.vers; r.v = 0; return false; }
		return true;
	}
	function vivre(dt, montrer = true) {
		let bouge = reveil;
		/* Le doigt s'arrête sans se lever : l'élan se perd. */
		if (saisie) { const r = pris < 0 ? vue.page : objets[pris].chute.x > 0 ? objets[pris].chute : objets[pris].tour; r.v *= Math.exp(-14 * dt); bouge = bouge || Math.abs(r.v) > .01; }
		reveil = false;
		for (const k in vue) if (!(saisie && k === 'page' && pris < 0)) bouge = avancer(vue[k], dt) || bouge;
		for (const o of objets) {
			bouge = avancer(o.sortie, dt) || bouge;
			bouge = avancer(o.ecartTour, dt) || bouge;
			bouge = avancer(o.entre, dt) || bouge;
			if (o.part && o.entre.x < .03) rentrer(o);
			if (!(saisie && objets[pris] === o)) { bouge = avancer(o.tour, dt) || bouge; bouge = avancer(o.pique, dt) || bouge; bouge = avancer(o.chute, dt) || bouge; }
			if (o.teinte.x !== o.teinte.vers) {
				bouge = avancer(o.teinte, dt) || bouge;
				/* L'écran s'éteint, l'appareil change, l'écran se rallume. */
				if (o.attend && o.teinte.x > .5) { o.teindre(o.attend); o.attend = null; }
				o.allumer(borner(Math.abs(o.teinte.x * 2 - 1), 0, 1));
			}
		}
		if (!bouge) return false;
		if (montrer) dessiner();
		return true;
	}
	function dessiner() {
		viserCamera();
		objets.forEach(placer);
		const sorti = Math.max(...objets.map((o) => o.sortie.x)), dehors = objets.some((o) => o.sortie.x > .002);
		for (const o of objets) { const c = o.sortie.x > .002 ? 1 : 0; if (o.couche !== c) { o.couche = c; o.tout.traverse((m) => { if (c) m.layers.enable(1); else m.layers.disable(1); }); } }
		rendu.clear();
		camera.layers.set(0);
		rendu.render(monde, camera);
		/* Dans la dalle, et nulle part ailleurs : on la vide, le fond passe dessous, puis on y pose la page. */
		const { x, y, l, h } = dalleVue;
		rendu.setScissor(x, taille.h - y - h, l, h);
		rendu.setScissorTest(true);
		rendu.clear();
		rendu.render(scene, camera);
		if (!dehors) { rendu.setScissorTest(false); return; }
		/* La gomme, dans la dalle seulement ; puis, par-dessus, encore une fois ce qui est pris, au même endroit : il ne s'efface pas, et rien ne change à l'image où il part. */
		brume.material.opacity = doux(sorti);
		brume.position.set(camera.position.x, camera.position.y, camera.position.z - 2);
		camera.layers.set(2);
		rendu.render(scene, camera);
		rendu.setScissorTest(false);
		camera.layers.set(1);
		rendu.render(scene, camera);
	}

	/* Les bords d'un volume, dans la toile. */
	function boiteEcran(x, y, z, l, h, p) {
		let [g, d, t, b] = [Infinity, -Infinity, Infinity, -Infinity];
		for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { sommet3.set(x + i * l / 2, y + j * h / 2, z + k * p / 2).project(camera); g = Math.min(g, sommet3.x); d = Math.max(d, sommet3.x); t = Math.min(t, -sommet3.y); b = Math.max(b, -sommet3.y); }
		return { x: (g + 1) / 2 * taille.l, y: (t + 1) / 2 * taille.h, l: (d - g) / 2 * taille.l, h: (b - t) / 2 * taille.h };
	}
	/* Un objet d'une autre page n'a pas de place : un point au milieu de la dalle, que le clavier peut encore viser. */
	const place = (i) => {
		const o = objets[i];
		if (o.page !== choisie) return { x: dalleVue.x + dalleVue.l / 2, y: dalleVue.y + dalleVue.h / 2, l: 0, h: 0 };
		const gauche = o.lieu.x - o.large / 2, droite = o.fiche + FICHE.l / 2 * o.g, sommet = o.lieu.y + o.h / 2 * o.g;
		return boiteEcran((gauche + droite) / 2 + decale(o), (o.sol + sommet) / 2, o.lieu.z, droite - gauche, sommet - o.sol, .1);
	};
	const tenu = () => { const o = objets[pris], p = o.tout.position, l = Math.hypot(o.l, o.p); return boiteEcran(p.x, p.y, p.z, l * o.tout.scale.x, o.h * o.tout.scale.x, .1); };

	return {
		toile, cadrer, regarder, glisser, tirer, lacher, tourner, prendre, vivre, montrer: dessiner, place, tenu, etiqueter,
		get dalle() { return situer(); }, get repos() { return repos; }, get choisie() { return choisie; }, get pris() { return pris; }, get pages() { return pages.length; },
		viser(x, y) { vue.dx.vers = x * .42; vue.dy.vers = -y * .2; reveil = true; },
		poser() { if (pris < 0) return; objets.filter((o) => o.part).forEach(rentrer); reposer(objets[pris]); vue.zoom.vers = 0; pris = -1; saisie = false; reveil = true; },
		vignette(i, n) {
			const o = objets[i], c = Object.assign(document.createElement('canvas'), { width: n, height: n }), cam = new THREE.PerspectiveCamera(8, 1, 1, 60), vus = [], place = [o.tout.position.clone(), o.tout.rotation.clone(), o.tout.scale.x];
			scene.children.forEach((m) => { if (!m.isLight && m !== o.tout && m.visible) { vus.push(m); m.visible = false; } });
			o.tout.visible = true; o.tout.position.set(0, 0, 0); o.tout.rotation.set(.05, o.cap * .7, 0); o.tout.scale.setScalar(1);
			cam.position.z = Math.max(o.h, o.l * 1.02) * .56 / Math.tan(Math.PI / 45) + o.p / 2; cam.layers.set(0);
			rendu.setPixelRatio(1); rendu.setSize(n, n, false); rendu.setScissorTest(false); rendu.clear(); rendu.render(scene, cam);
			c.getContext('2d').drawImage(toile, 0, 0);
			o.tout.position.copy(place[0]); o.tout.rotation.copy(place[1]); o.tout.scale.setScalar(place[2]); vus.forEach((m) => { m.visible = true; });
			rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * part); rendu.setSize(taille.l, taille.h, false); reveil = true;
			return c;
		},
		colorer(i, hex) { const o = objets[i]; o.attend = hex; o.teinte.x = o.teinte.x < .5 ? o.teinte.x : Math.max(0, 1 - o.teinte.x); o.teinte.vers = 1; reveil = true; },
		amener(i) { regarder(objets[i].page); },
		volumes() {
			viserCamera();
			objets.forEach(placer);
			return objets.map((o, de) => { o.tout.updateMatrixWorld(true); const m = o.tout.matrixWorld.elements, k = o.tout.scale.x; return { nom: o.nom, de, page: o.page, centre: [m[12], m[13], m[14]], demi: [o.l * k / 2, o.h * k / 2, o.p * k / 2], axes: [0, 4, 8].map((c) => [m[c] / k, m[c + 1] / k, m[c + 2] / k]) }; });
		},
		finesse(k) { part = k; rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * k); reveil = true; },
		get finesseVue() { return part; },
	};
};
