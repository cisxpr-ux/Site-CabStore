/*
 * Le meuble de l'étagère et sa caméra. Une unité = la hauteur d'un téléphone ; le devant du meuble est à z = 0.
 *   const s = await CabMeuble(planches, { serre, chene, fond, prix, prixFond });   null sans WebGL ; planches : [[objet, …], …], ce que lit CabObjets
 *                                serre : un meuble étroit, pour un téléphone ; chene : l'image du bois, chargée
 *   s.toile ; s.cadrer(l, h)       à poser dans la page, à sa taille
 *   s.regarder(planche)            la caméra devant cette planche ; -1 : tout le meuble. s.glisser(dx) : de côté, en pixels ; s.lacher() : l'élan continue
 *   s.viser(x, y)                  de -1 à 1 : la vue se décale, le devant du meuble reste en place, sa profondeur glisse
 *   s.prendre(i) ; s.poser()       l'objet vient à nous ; il se repose. s.tourner(dx, dy) en pixels, puis s.lacher()
 *   s.colorer(i, teinte) ; s.etiqueter(i, texte)
 *   s.vivre(dt)                    un pas de temps, dessiné ; rend faux quand plus rien ne bouge ; vivre(dt, false) avance sans dessiner
 *   s.place(i)                     où est l'objet posé, dans la toile, en pixels : { x, y, l, h } ; s.tenu() : de même pour l'objet pris
 *   s.montrer()                    dessine sans avancer
 *   s.tirer(dy)                    l'objet pris descend sous le doigt, en pixels ; s.lacher() rend vrai si on l'a tiré assez pour le reposer
 *   s.finesse(k)                   la part des pixels de l'écran que la scène dessine, de 0,5 à 1
 * Tout ce qui bouge est un ressort amorti : il arrive sans dépasser, et on peut l'interrompre à tout moment.
 */
window.CabMeuble = async (planches, { serre, chene, fond, prix, prixFond }) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.1;
	rendu.setClearColor(0, 0);
	rendu.autoClear = false;
	const { rond, dalle, unir } = CabVolumes, scene = new THREE.Scene(), Q = Math.PI / 2;
	const lampe = ORDINATEUR.eclairer(scene, rendu, { force: 1.15 });
	/* Ses ombres sont peintes, une fois pour toutes : rien à recalculer quand un objet bouge. */
	rendu.shadowMap.enabled = lampe.castShadow = false;
	lampe.layers.enable(1);
	/* Le sol blanc renvoie la lumière : le dessous des planches reste clair. */
	const plancher = new THREE.DirectionalLight('#ffffff', .95);
	plancher.position.set(1.5, -5, 6);
	plancher.layers.enable(1);
	scene.add(plancher);
	const atelier = CabObjets(Math.min(8, rendu.capabilities.getMaxAnisotropy()));

	const PAS = 1.53, BOIS = .19, PROFOND = 1.46, COTE = .075, PIED = .3, AIR = serre ? .2 : .3, LARGE = serre ? 0 : 6.3, CHAMP = 27;
	const borner = (v, a, b) => Math.min(b, Math.max(a, v)), meler = (a, b, k) => a + (b - a) * k;

	/* --- Les objets, puis le meuble à leur mesure. --- */
	const rangs = await Promise.all(planches.map((p) => Promise.all(p.map(atelier.creer))));
	const tient = (o) => o.ecart ? o.l + 2 * o.ecart.x : o.l * Math.cos(o.cap) + o.p * Math.abs(Math.sin(o.cap)) * .6;
	const L = Math.max(LARGE, ...rangs.map((r) => r.reduce((s, o) => s + tient(o) + AIR, AIR))), N = rangs.length, H = N * PAS + PIED + COTE;
	const sol = (r) => PIED + (N - 1 - r) * PAS + BOIS;
	const objets = rangs.flatMap((r, rang) => {
		const vide = (L - r.reduce((s, o) => s + tient(o), 0)) / r.length;
		let x = -L / 2;
		return r.map((o) => {
			const t = tient(o), socle = o.pied ? .05 : 0;
			x += vide / 2 + t / 2;
			const lieu = { x, y: sol(rang) + socle + (o.assise ?? o.h / 2) - (socle ? .014 : 0), z: -(o.recul ?? .42) };
			x += t / 2 + vide / 2;
			return { ...o, rang, lieu, large: t, sortie: ressort(0, 34), tour: ressort(o.cap, 40), pique: ressort(-o.penche, 60), chute: ressort(0, 60), teinte: ressort(1, 30) };
		});
	});
	/* Un ressort : x va vers vers, avec sa vitesse v. Son frein est le plus petit qui l'empêche d'osciller. */
	function ressort(x, raideur) { return { x, v: 0, vers: x, raideur, frein: 2 * Math.sqrt(raideur) }; }

		/* Le chêne clair : la même image que l'étagère en HTML. */
	const bois = new THREE.Texture(chene);
	bois.wrapS = bois.wrapT = THREE.RepeatWrapping;
	bois.colorSpace = THREE.SRGBColorSpace;
	bois.anisotropy = 8;
	bois.needsUpdate = true;
	const M = { laque: atelier.matiere({ color: '#ffffff', roughness: .62, emissive: '#ffffff', emissiveIntensity: .14 }), bois: atelier.matiere({ map: bois, roughness: .58, emissive: '#e2c08f', emissiveIntensity: .13 }), socle: atelier.matiere({ color: '#fdfdfd', roughness: .45 }) };
	const boite = (l, h, p, x, y, z, b = .012) => dalle(rond(l, h, b * 1.4, 3), p, b, 3).translate(x, y, z);
	/* Le fil du bois suit la planche, à la même échelle partout. */
	const veiner = (g, decale) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / 3.6 + decale, (Math.abs(n.getY(i)) > .6 ? p.getZ(i) : p.getY(i)) / 1.1 + decale * 3); return g; };
	const meuble = new THREE.Group();
	const poser = (g, m, ou = meuble) => { const o = new THREE.Mesh(g, m); ou.add(o); return o; };
	const dehors = L + 2 * COTE, fondZ = -PROFOND;
	poser(unir([
		boite(COTE, H - PIED + .06, PROFOND + .02, -L / 2 - COTE / 2, (H + PIED - .06) / 2, -PROFOND / 2), boite(COTE, H - PIED + .06, PROFOND + .02, L / 2 + COTE / 2, (H + PIED - .06) / 2, -PROFOND / 2),
		boite(dehors, COTE, PROFOND + .02, 0, H + .001, -PROFOND / 2), boite(dehors, H - PIED, .03, 0, (H + PIED) / 2, fondZ - .015, .004),
		boite(dehors - .3, PIED - .05, PROFOND - .2, 0, (PIED - .05) / 2, -PROFOND / 2 - .06),
	]), M.laque);
	poser(unir(rangs.map((_, r) => veiner(boite(L, BOIS, PROFOND, 0, sol(r) - BOIS / 2, -PROFOND / 2), r * .37))), M.bois);
	/* La réglette, clipsée sur le bord de chaque planche. */
	poser(unir(rangs.map((_, r) => boite(L, .012, .016, 0, sol(r) - BOIS + .014, .018, .004))), M.laque);

	/* Les ombres peintes : une image de dégradé, étirée là où la lumière manque. */
	const noir = (map, force) => new THREE.MeshBasicMaterial({ map, color: '#2b2622', transparent: true, opacity: force, depthWrite: false, toneMapped: false });
	const plan = (l, h, x, y, z, a = 0, b = 0) => new THREE.PlaneGeometry(l, h).rotateX(a).rotateY(b).translate(x, y, z);
	const voile = (points) => atelier.image(4, 128, (p, l, h) => { const g = p.createLinearGradient(0, 0, 0, h); points.forEach(([k, a]) => g.addColorStop(k, `rgb(255 255 255 / ${a})`)); p.fillStyle = g; p.fillRect(0, 0, l, h); });
	const haut = PAS - BOIS, milieu = (r) => sol(r) + haut / 2;
	const tombe = voile([[0, 1], [.12, .62], [.34, .26], [.7, .06], [.9, .05], [1, .3]]), coin = voile([[0, 1], [.25, .4], [.6, .1], [1, 0]]);
	poser(unir(rangs.map((_, r) => plan(L, haut, 0, milieu(r), fondZ + .003))), noir(tombe, .18));
	poser(unir(rangs.map((_, r) => plan(L, PROFOND, 0, sol(r) + .003, -PROFOND / 2, -Q))), noir(coin, .2));
	poser(unir(rangs.flatMap((_, r) => [plan(PROFOND, haut, -L / 2 + .003, milieu(r), -PROFOND / 2, 0, Q), plan(PROFOND, haut, L / 2 - .003, milieu(r), -PROFOND / 2, 0, -Q)])), noir(tombe, .14));
	poser(unir(rangs.map((_, r) => plan(L, PROFOND, 0, sol(r) + haut - .003, -PROFOND / 2, Q))), noir(voile([[0, .55], [1, .85]]), .08));
	/* Les coins du fond, de chaque côté. */
	poser(unir(rangs.flatMap((_, r) => [-1, 1].map((c) => new THREE.PlaneGeometry(haut, .7).rotateZ(-c * Q).translate(c * (L / 2 - .35), milieu(r), fondZ + .005)))), noir(coin, .1));
	const flou = atelier.image(128, 128, (p, l, h) => { p.filter = 'blur(11px)'; p.fillStyle = '#fff'; p.beginPath(); p.roundRect(30, 30, l - 60, h - 60, 16); p.fill(); });
	const contact = (l, p, x, y, z, force, ou) => poser(plan(l * 1.6, p * 1.6, x, y, z, -Q), noir(flou, force), ou);

	/* Les supports : un petit bloc blanc fendu où l'appareil se tient debout. */
	const supports = objets.flatMap((o) => {
		if (!o.pied) return [];
		const bloc = (x, z) => boite(o.pied, .055, .2, o.lieu.x + x, sol(o.rang) + .0275, o.lieu.z + z, .014);
		return o.ecart ? [bloc(-o.ecart.x, -o.ecart.z), bloc(o.ecart.x, o.ecart.z)] : [bloc(0, 0)];
	});
	if (supports.length) poser(unir(supports), M.socle);
	objets.forEach((o) => {
		const p = o.ecart ? .38 : borner(o.p * Math.cos(o.cap) + o.l * Math.abs(Math.sin(o.cap)), .22, .8);
		o.ombre = contact(o.large * .94, p, o.lieu.x, sol(o.rang) + .006, o.lieu.z - .01, .18);
		scene.add(o.tout);
	});

	/* Les étiquettes : une seule planche d'images, un petit carton vert par objet. */
	const CASE = { l: 300, h: 84 }, COLS = 3, rangees = Math.ceil(objets.length / COLS), cartons = document.createElement('canvas'), encre = cartons.getContext('2d');
	cartons.width = CASE.l * COLS; cartons.height = CASE.h * rangees;
	const planche = new THREE.CanvasTexture(cartons);
	planche.colorSpace = THREE.SRGBColorSpace;
	planche.anisotropy = 4;
	const papier = new THREE.MeshBasicMaterial({ map: planche, transparent: true, toneMapped: false }), GRAND = .142 / CASE.h;
	objets.forEach((o, i) => { o.carton = poser(new THREE.PlaneGeometry(CASE.l * GRAND, CASE.h * GRAND), papier); o.carton.position.set(o.lieu.x, sol(o.rang) - BOIS / 2 + .006, .012); const uv = o.carton.geometry.attributes.uv, [c, r] = [i % COLS, Math.floor(i / COLS)]; for (let k = 0; k < 4; k += 1) uv.setXY(k, (c + uv.getX(k)) / COLS, 1 - (r + 1 - uv.getY(k)) / rangees); });
	function etiqueter(i, texte) {
		const x = (i % COLS) * CASE.l, y = Math.floor(i / COLS) * CASE.h;
		encre.clearRect(x, y, CASE.l, CASE.h);
		encre.font = '50px Chiffres, Geist, system-ui, sans-serif';
		const l = Math.min(CASE.l - 4, encre.measureText(texte).width + 74);
		/* La même étiquette que partout : une pointe à gauche, son œillet, le prix. */
		const g = x + (CASE.l - l) / 2, h = y + 2, H = CASE.h - 4, P = H * .56;
		encre.fillStyle = prixFond; encre.beginPath();
		encre.moveTo(g + P, h); encre.arcTo(g + l, h, g + l, h + H, 12); encre.arcTo(g + l, h + H, g + P, h + H, 12); encre.lineTo(g + P, h + H);
		encre.arcTo(g + P * .76, h + H, g, h + H / 2, H * .16); encre.arcTo(g, h + H / 2, g + P * .76, h, H * .18); encre.arcTo(g + P * .76, h, g + P, h, H * .16); encre.closePath();
		encre.arc(g + P * .62, h + H / 2, H * .085, 0, 7, true); encre.fill('evenodd');
		encre.fillStyle = prix; encre.textAlign = 'center'; encre.textBaseline = 'middle'; encre.fillText(texte, x + CASE.l / 2 + 13, y + CASE.h / 2 + 3);
		planche.needsUpdate = true;
		reveil = true;
	}
	scene.add(meuble);

	/* Le voile : quand un objet est pris, le reste s'efface vers le fond de la page. */
	const brume = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: fond, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
	brume.renderOrder = 9;
	brume.layers.set(2);
	scene.add(brume);

	/* --- La caméra --- */
	const camera = new THREE.PerspectiveCamera(CHAMP, 1, .8, 40), TAN = Math.tan(CHAMP * Math.PI / 360);
	const vue = { x: ressort(0, 34), y: ressort(H / 2, 34), h: ressort(H, 34), dx: ressort(0, 40), dy: ressort(0, 40) };
	let taille = { l: 1, h: 1 }, etroit = false, choisie = -1, pris = -1, reveil = true, saisie = false, part = 1;
	const ratio = () => taille.l / taille.h;
	const largeVue = () => vue.h.vers * ratio();
	const borneX = () => Math.max(0, dehors / 2 + .02 - largeVue() / 2);
	const cadre = (r) => {
		if (r < 0) return { h: Math.max(H + .5, (dehors + .5) / ratio()), y: H / 2 - .02 };
		/* Au doigt, deux planches à la fois ; sinon la planche, et un bout de ses voisines. */
		if (!etroit || N < 2) {
			const h = PAS * 1.74;
			return { h, y: borner(sol(r) + haut / 2 - .06, h / 2 - .3, H + .22 - h / 2) };
		}
		const haute = Math.min(r, N - 2);
		return { h: PAS * 2 + .24, y: sol(haute) + haut - .02 - PAS };
	};
	function regarder(r, x = null) {
		const change = r !== choisie;
		choisie = etroit ? Math.max(0, r) : r;
		const c = cadre(choisie);
		vue.h.vers = c.h; vue.y.vers = c.y;
		if (x !== null) vue.x.vers = x; else if (change) vue.x.vers = etroit ? -Infinity : 0;
		vue.x.vers = borner(vue.x.vers, -borneX(), borneX());
		reveil = true;
	}
	function cadrer(l, h) {
		const avant = etroit;
		taille = { l, h };
		etroit = l < 700;
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * part);
		rendu.setSize(l, h, false);
		camera.aspect = l / h;
		if (avant === etroit) regarder(choisie); else { choisie = NaN; regarder(etroit ? 0 : -1); }
		for (const k of ['x', 'y', 'h']) { vue[k].x = vue[k].vers; vue[k].v = 0; }
	}
	/* Où se tient l'objet pris : son milieu dans la toile, de -1 à 1, et la part de la hauteur qu'il remplit. */
	const tenue = () => etroit ? { u: 0, v: .4, part: .44, large: .6 } : { u: -.24, v: .02, part: .58, large: .32 };

	const sommet3 = new THREE.Vector3();
	function placer(o) {
		const s = borner(o.sortie.x, 0, 1), t = tenue(), petit = .6 + .4 * Math.min(1, Math.max(o.l, o.h)), D = camera.position.z, e = camera.projectionMatrix.elements;
		const d = Math.max(o.h / (t.part * 2 * TAN), Math.hypot(o.l, o.p * .6) / (t.large * 2 * TAN * ratio())) / petit;
		/* petit : une petite pièce ne se montre pas aussi grande qu'un ordinateur. */
		/* Toujours devant le meuble : s'il devait s'éloigner davantage pour tenir, il rapetisse. */
		const pres = Math.min(d, D - 1.2);
		/* Son chemin se compte dans l'image : il vient d'abord droit vers nous, puis glisse à sa place. Il ne sort jamais du cadre. */
		const loin = D - o.lieu.z, avance = 1 - (1 - Math.min(1, s)) ** 2, cote = s * s * (3 - 2 * s);
		const u = meler((o.lieu.x - camera.position.x) * e[0] / loin - e[8], t.u, cote), v = meler((o.lieu.y - camera.position.y) * e[5] / loin - e[9], t.v, cote) - o.chute.x * 2 / taille.h;
		const ici = loin * (pres / loin) ** avance;
		o.tout.position.set(camera.position.x + (u + e[8]) * ici / e[0], camera.position.y + (v + e[9]) * ici / e[5], D - ici);
		o.tout.scale.setScalar(meler(1, pres / d, cote));
		o.tout.rotation.set(o.pique.x, o.tour.x, 0, 'XYZ');
		if (o.jumeau) {
			const k = 1 - borner(s * 1.7, 0, 1), doux = k * k * (3 - 2 * k);
			o.devant.position.set(o.ecart.x * doux, 0, o.ecart.z * doux);
			o.jumeau.position.set(-o.ecart.x * doux, 0, -o.ecart.z * doux);
			o.jumeau.rotation.y = Math.PI;
			o.jumeau.visible = doux > .002;
		}
		/* Son étiquette glisse sur la réglette pour rester sous lui, d'où qu'on regarde. */
		o.carton.position.x = camera.position.x + (o.lieu.x - camera.position.x) * D / (D - o.lieu.z);
		o.carton.scale.setScalar(borner(21 * vue.h.x / taille.h / .142, 1, 1.3));
		o.ombre.material.opacity = .18 * borner(1 - s * 3, 0, 1);
	}
	function viserCamera() {
		/* Le meuble recule quand un objet vient. */
		const sorti = borner(Math.max(...objets.map((o) => o.sortie.x)), 0, 1), D = vue.h.x * (1 + .16 * sorti) / 2 / TAN, e = camera.projectionMatrix.elements;
		camera.position.set(vue.x.x + vue.dx.x, vue.y.x + vue.dy.x, D);
		camera.updateProjectionMatrix();
		/* Le centre de l'image reste sur le devant du meuble : seule la profondeur glisse, comme derrière une vitre. */
		e[8] = -e[0] * vue.dx.x / D;
		e[9] = -e[5] * vue.dy.x / D;
		camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
		camera.updateMatrixWorld();
	}

	function prendre(i) {
		const o = objets[i];
		if (pris === i) return;
		if (pris >= 0) reposer(objets[pris]);
		pris = i;
		o.sortie.vers = 1;
		o.tour.vers = -.42;
		o.pique.vers = o.incline ?? .06;
		if (etroit || choisie >= 0) regarder(o.rang, borner(o.lieu.x, -borneX(), borneX()));
		reveil = true;
	}
	function reposer(o) {
		o.sortie.vers = o.chute.vers = 0;
		/* Le plus court chemin vers sa pose, sans défaire les tours. */
		o.tour.x -= Math.round((o.tour.x - o.cap) / (4 * Q)) * 4 * Q;
		o.tour.vers = o.cap;
		o.pique.vers = -o.penche;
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
		const u = -dx * vue.h.x / taille.h, b = borneX(), x = vue.x.x + u;
		saisie = true;
		vue.x.x += Math.abs(x) > b && Math.sign(u) === Math.sign(x) ? u * .3 : u;
		vue.x.v = vue.x.v * .5 + u * 30;
		vue.x.vers = vue.x.x;
		reveil = true;
	}
	function lacher() {
		if (!saisie) return false;
		saisie = false;
		reveil = true;
		if (pris >= 0 && objets[pris].chute.x > 0) { const c = objets[pris].chute, assez = c.x + c.v * .12 > 80; c.vers = 0; return assez; }
		if (pris >= 0) { const o = objets[pris]; o.tour.v = borner(o.tour.v, -14, 14); o.tour.vers = o.tour.x + o.tour.v * .24; o.pique.vers = o.incline ?? .06; }
		else { vue.x.v = borner(vue.x.v, -16, 16); vue.x.vers = borner(vue.x.x + vue.x.v * .3, -borneX(), borneX()); }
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
		if (saisie) { const r = pris < 0 ? vue.x : objets[pris].chute.x > 0 ? objets[pris].chute : objets[pris].tour; r.v *= Math.exp(-14 * dt); bouge = bouge || Math.abs(r.v) > .01; }
		reveil = false;
		for (const k in vue) if (!(saisie && k === 'x' && pris < 0)) bouge = avancer(vue[k], dt) || bouge;
		for (const o of objets) {
			bouge = avancer(o.sortie, dt) || bouge;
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
		const sorti = Math.max(...objets.map((o) => o.sortie.x)), dehors = objets.filter((o) => o.sortie.x > .002);
		/* Le meuble et les objets posés ; le voile ; puis, par-dessus, ce qui est pris. */
		for (const o of objets) { const c = o.sortie.x > .002 ? 1 : 0; if (o.couche !== c) { o.couche = c; o.tout.traverse((m) => m.layers.set(c)); } }
		rendu.clear();
		camera.layers.set(0);
		rendu.render(scene, camera);
		if (!dehors.length) return;
		brume.material.opacity = borner(sorti, 0, 1);
		brume.position.set(camera.position.x, camera.position.y, camera.position.z - 2);
		camera.layers.set(2);
		rendu.render(scene, camera);
		camera.layers.set(1);
		rendu.render(scene, camera);
	}

	/* Les bords d'un volume, dans la toile. */
	function boiteEcran(x, y, z, l, h, p) {
		let [g, d, t, b] = [Infinity, -Infinity, Infinity, -Infinity];
		for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { sommet3.set(x + i * l / 2, y + j * h / 2, z + k * p / 2).project(camera); g = Math.min(g, sommet3.x); d = Math.max(d, sommet3.x); t = Math.min(t, -sommet3.y); b = Math.max(b, -sommet3.y); }
		return { x: (g + 1) / 2 * taille.l, y: (t + 1) / 2 * taille.h, l: (d - g) / 2 * taille.l, h: (b - t) / 2 * taille.h };
	}
	const place = (i) => { const o = objets[i], bas = sol(o.rang) - BOIS, sommet = o.lieu.y + o.h / 2; return boiteEcran(o.lieu.x, (bas + sommet) / 2, o.lieu.z, Math.max(o.large, .5), sommet - bas, .1); };
	const tenu = () => { const o = objets[pris], p = o.tout.position, l = Math.hypot(o.l, o.p); return boiteEcran(p.x, p.y, p.z, l * o.tout.scale.x, o.h * o.tout.scale.x, .1); };

	return {
		toile, cadrer, regarder, glisser, tirer, lacher, tourner, prendre, vivre, montrer: dessiner, place, tenu, etiqueter,
		get etroit() { return etroit; }, get choisie() { return choisie; }, get pris() { return pris; },
		viser(x, y) { vue.dx.vers = x * .95; vue.dy.vers = -y * .5; reveil = true; },
		poser() { if (pris < 0) return; reposer(objets[pris]); pris = -1; saisie = false; regarder(choisie); },
		colorer(i, hex) { const o = objets[i]; o.attend = hex; o.teinte.x = o.teinte.x < .5 ? o.teinte.x : Math.max(0, 1 - o.teinte.x); o.teinte.vers = 1; reveil = true; },
		amener(i) { const o = objets[i]; regarder(choisie < 0 ? -1 : o.rang, o.lieu.x); },
		finesse(k) { part = k; rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * k); reveil = true; },
		get finesseVue() { return part; },
	};
};
