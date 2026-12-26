/*
 * L'armoire de l'étagère et sa caméra. Une unité = la hauteur d'un téléphone ; le devant de l'armoire est à z = 0.
 *   const s = await CabMeuble(planches, { serre, chene, tasseaux, fond, encre });   null sans WebGL ; planches : [[objet, …], …], ce que lit CabObjets
 *                                serre : l'armoire étroite d'un téléphone, une seule colonne ; chene, tasseaux : les images du bois, chargées
 *   s.toile ; s.cadrer(l, h, utile) à poser dans la page, à sa taille ; utile : la largeur de l'armoire, celle du contenu de la page
 *   s.regarder(planche)            la caméra monte ou descend jusqu'à cette planche ; l'armoire garde toute sa largeur. s.glisser(dx) : de côté, en pixels ; s.lacher() : l'élan continue
 *   s.viser(x, y)                  de -1 à 1 : la vue se décale, le devant de l'armoire reste en place, sa profondeur glisse
 *   s.prendre(i) ; s.poser()       l'objet vient à nous ; il se repose. s.tourner(dx, dy) en pixels, puis s.lacher()
 *   s.colorer(i, teinte) ; s.etiqueter(i, prix, grade)   grade : son image, chargée, ou rien
 *   s.vivre(dt)                    un pas de temps, dessiné ; rend faux quand plus rien ne bouge ; vivre(dt, false) avance sans dessiner
 *   s.place(i)                     où est l'objet posé, dans la toile, en pixels : { x, y, l, h } ; s.tenu() : de même pour l'objet pris
 *   s.montrer()                    dessine sans avancer
 *   s.tirer(dy)                    l'objet pris descend sous le doigt, en pixels ; s.lacher() rend vrai si on l'a tiré assez pour le reposer
 *   s.finesse(k)                   la part des pixels de l'écran que la scène dessine, de 0,5 à 1
 *   s.volumes()                    pour les essais : chaque objet et chaque pièce de bois, en boîtes { nom, centre, demi, axes }
 * Tout ce qui bouge est un ressort amorti : il arrive sans dépasser, et on peut l'interrompre à tout moment.
 * Le chemin d'un objet n'a qu'une mesure, sa sortie, de 0 (posé) à 1 (tenu) : place, taille et pose en découlent, à l'aller comme au retour.
 * Il quitte d'abord sa planche tout droit ; une fois dehors seulement, il glisse à sa place et se tourne. L'appareil montré de dos, lui, ne quitte pas la planche.
 */
window.CabMeuble = async (planches, { serre, chene, tasseaux, fond, encre }) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.1;
	rendu.setClearColor(0, 0);
	rendu.autoClear = false;
	const { rond, dalle, unir } = CabVolumes, scene = new THREE.Scene(), Q = Math.PI / 2;
	const lampe = ORDINATEUR.eclairer(scene, rendu, { force: 1.15 });
	/* Une seule lampe porte des ombres : celles des planches et des objets sur le bois. Elles ne se recalculent que lorsqu'un objet sort ou rentre. */
	rendu.shadowMap.enabled = lampe.castShadow = true;
	rendu.shadowMap.type = THREE.PCFShadowMap;
	rendu.shadowMap.autoUpdate = false;
	lampe.layers.enable(1);
	lampe.intensity = 1.25;
	/* Une lumière qui vient de partout, sans éclat dans les écrans : le dessous des planches reste clair. */
	const partout = new THREE.HemisphereLight('#ffffff', '#f3e6d4', .75);
	partout.layers.enable(1);
	scene.add(partout);
	const atelier = CabObjets(Math.min(8, rendu.capabilities.getMaxAnisotropy()));

	/* Les cotes. clair : la hauteur libre d'un casier ; bas : les portes, sous la dernière planche. */
	const CLAIR = 1.34, PLANCHE = .06, PAS = CLAIR + PLANCHE, FLANC = .08, PROFOND = 1.46, PIED = .14, BAS = .6, AIR = serre ? .2 : .22, CHAMP = 27;
	const borner = (v, a, b) => Math.min(b, Math.max(a, v)), meler = (a, b, k) => a + (b - a) * k;
	/* De 0 à 1, sans à-coup au départ ni à l'arrivée. */
	const doux = (t) => { const k = borner(t, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); };

	/* --- Les objets, puis l'armoire à leur mesure. --- */
	const garnis = await Promise.all(planches.map((p) => Promise.all(p.map(atelier.creer))));
	/* Au téléphone, l'appareil est seul : son double de dos prendrait la place d'un autre. */
	if (serre) garnis.flat().forEach((o) => { o.jumeau = o.ecart = null; });
	/* À côté de chaque objet, sa carte : un éclaté en carton fluo, rempli au feutre, comme dans le magasin de David (Clément, 19 h 02). Sa plus longue pointe montre l'objet. */
	const FICHE = { l: .84, h: .66, ecart: .06, z: -.3, penche: .1 };
	const large = (o) => (o.ecart ? o.l + 2 * o.ecart.x : o.l * Math.cos(o.cap) + o.p * Math.abs(Math.sin(o.cap)) * .6), ecarter = (o) => FICHE.ecart + o.p * .11, tient = (o) => large(o) + ecarter(o) + FICHE.l;
	/* Au téléphone, une planche se remplit jusqu'à cette largeur, puis on passe à la suivante : tout se voit sans glisser de côté. */
	const couper = (p) => {
		if (!serre) return [p];
		const rangs = [[]];
		let l = AIR;
		p.forEach((o) => { if (rangs.at(-1).length && l + tient(o) + AIR > 3.9) { rangs.push([]); l = AIR; } rangs.at(-1).push(o); l += tient(o) + AIR; });
		return rangs;
	};
	/* Un casier : ce qu'il porte et la largeur qu'il lui faut. Une famille par planche ; deux petites familles se partagent la leur si elles y tiennent, un montant entre elles. */
	const casiers = garnis.flatMap((p, planche) => couper(p).map((liste) => ({ planche, liste, besoin: liste.reduce((t, o) => t + tient(o) + AIR, AIR) })));
	const rangs = [], somme = (r) => r.reduce((t, c) => t + c.besoin, 0), MAX = Math.max(...casiers.map((c) => c.besoin));
	casiers.forEach((c) => { if (!serre && rangs.length && somme(rangs.at(-1)) + c.besoin <= MAX) rangs.at(-1).push(c); else rangs.push([c]); });
	const R = rangs.length, L = Math.max(...rangs.map((r) => somme(r) + PLANCHE * (r.length - 1)));
	const SOCLE = PIED + PLANCHE + (BAS ? BAS + PLANCHE : 0), sol = (rang) => SOCLE + (R - 1 - rang) * PAS, H = sol(0) + CLAIR + FLANC;
	rangs.forEach((r, rang) => {
		let x = -L / 2;
		const libre = L - PLANCHE * (r.length - 1) - somme(r);
		r.forEach((c) => { c.l = c.besoin + libre * c.besoin / somme(r); c.x = x + c.l / 2; c.rang = rang; c.y = sol(rang); x += c.l + PLANCHE; });
	});
	const objets = casiers.flatMap((c) => {
		const vide = (c.l - c.liste.reduce((t, o) => t + tient(o), 0)) / (c.liste.length + 1);
		let x = c.x - c.l / 2;
		return c.liste.map((o) => {
			const t = tient(o), sien = large(o), socle = o.pied ? .05 : 0, z = -(o.recul ?? .42);
			x += vide + sien / 2;
			const lieu = { x, y: c.y + socle + (o.assise ?? o.h / 2) - (socle ? .014 : 0), z };
			const fiche = x + sien / 2 + ecarter(o) + FICHE.l / 2;
			x += t - sien / 2;
			/* depart : d'où part l'appareil qu'on prend ; creux : ce qu'il lui faut avancer pour être tout entier hors de l'armoire. */
			const depart = { x: lieu.x + (o.ecart?.x ?? 0), y: lieu.y, z: z + (o.ecart?.z ?? 0) };
			const creux = .06 - depart.z + (o.p * Math.cos(o.cap) + o.l * Math.abs(Math.sin(o.cap)) + o.h * Math.sin(o.penche)) / 2;
			return { ...o, casier: c, lieu, depart, creux, fiche, large: sien, dehors: 0, base: o.cap, sortie: ressort(0, 46), tour: ressort(o.cap, 40), pique: ressort(0, 60), ecartTour: ressort(0, 90), chute: ressort(0, 60), teinte: ressort(1, 30) };
		});
	});
	/* Un ressort : x va vers vers, avec sa vitesse v. Son frein est le plus petit qui l'empêche d'osciller. */
	function ressort(x, raideur) { return { x, v: 0, vers: x, raideur, frein: 2 * Math.sqrt(raideur) }; }

	/* --- L'armoire : du chêne partout, des portes à tasseaux, un filet de laiton. --- */
	const essence = (source, roughness) => {
		const t = new THREE.Texture(source);
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		t.needsUpdate = true;
		return atelier.matiere({ map: t, roughness });
	};
	const M = { chene: essence(chene, .56), porte: essence(tasseaux, .62), laiton: atelier.matiere({ color: '#c8a566', roughness: .3, metalness: .9 }), plinthe: atelier.matiere({ color: '#2a2320', roughness: .8 }), socle: atelier.matiere({ color: '#fdfdfd', roughness: .45 }) };
	const pieces = [], boite = (l, h, p, x, y, z, b = .012) => dalle(rond(l, h, b * 1.4, 4), p, b, 4).translate(x, y, z);
	/* Le fil du bois suit la pièce, couchée ou debout, à la même échelle partout ; chaque pièce est coupée ailleurs dans la planche. */
	const veiner = (g, debout) => {
		const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, d = pieces.length * .37, T = 1.9;
		for (let i = 0; i < p.count; i += 1) {
			const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
			if (debout) uv.setXY(i, y / T + d, (Math.abs(n.getX(i)) > .6 ? z : x) / T + d * 1.7); else uv.setXY(i, x / T + d, (Math.abs(n.getY(i)) > .6 ? z : y) / T + d * 1.7);
		}
		return g;
	};
	/* Une pièce de bois, retenue aussi en boîte pour les essais. */
	const tailler = (nom, l, h, p, x, y, z, debout, b) => { const g = veiner(boite(l, h, p, x, y, z, b), debout); pieces.push({ nom, centre: [x, y, z], demi: [l / 2, h / 2, p / 2] }); return g; };
	const meuble = new THREE.Group();
	const poser = (g, m, ou = meuble) => { const o = new THREE.Mesh(g, m); ou.add(o); return o; };
	const porter = (o) => { o.castShadow = o.receiveShadow = true; return o; };
	const dehors = L + 2 * FLANC, fondZ = -PROFOND, corps = H - PIED, RETRAIT = .035;
	porter(poser(unir([
		...[-1, 1].map((c) => tailler('flanc', FLANC, corps - FLANC, PROFOND, c * (L + FLANC) / 2, PIED + (corps - FLANC) / 2, -PROFOND / 2, true)),
		tailler('dessus', dehors + .06, FLANC, PROFOND + .03, 0, H - FLANC / 2, -PROFOND / 2 + .015, false, .018),
		tailler('fond', L, corps - .02, .03, 0, PIED + corps / 2, fondZ - .015, false, .004),
		...(BAS ? [tailler('bas', L, PLANCHE, PROFOND - RETRAIT, 0, PIED + PLANCHE / 2, -(PROFOND + RETRAIT) / 2)] : []),
		...rangs.flatMap((r, rang) => [
			tailler('planche', L, PLANCHE, PROFOND - RETRAIT, 0, sol(rang) - PLANCHE / 2, -(PROFOND + RETRAIT) / 2),
			...r.slice(1).map((c) => tailler('montant', PLANCHE, CLAIR, PROFOND - RETRAIT - .02, c.x - c.l / 2 - PLANCHE / 2, sol(rang) + CLAIR / 2, -(PROFOND + RETRAIT + .02) / 2, true)),
		]),
	]), M.chene));
	porter(poser(boite(dehors - .24, PIED + .02, PROFOND - .2, 0, PIED / 2, -PROFOND / 2 - .04), M.plinthe));
	/* Le filet de laiton, au bord de chaque planche. */
	poser(unir(rangs.map((_, rang) => boite(L, .014, .012, 0, sol(rang) - PLANCHE / 2, -RETRAIT + .003, .003))), M.laiton);
	if (BAS) {
		/* Les portes, deux par deux, à la largeur d'un nombre entier de tasseaux ; leur bouton, là où elles se rejoignent. */
		const n = 2 * Math.max(1, Math.round(L / 3.2)), l = L / n, LATTE = 1.36, y = PIED + PLANCHE + BAS / 2;
		porter(poser(unir(Array.from({ length: n }, (_, i) => {
			const x = -L / 2 + l * (i + .5), g = boite(l - .014, BAS - .014, .04, x, y, -RETRAIT - .03, .008), p = g.attributes.position, uv = g.attributes.uv, lattes = Math.round(l / LATTE * 16) / 16;
			for (let k = 0; k < p.count; k += 1) uv.setXY(k, (p.getX(k) - x + l / 2) / l * lattes, p.getY(k) / LATTE + i * .23);
			return g;
		})), M.porte));
		poser(unir(Array.from({ length: n }, (_, i) => CabVolumes.tour([[0, 0], [.012, 0], [.012, .03], [.026, .034], ...CabVolumes.arc(.022, .048, .006, 0, Q, 4), [0, .054]], 24).rotateX(Q).translate(-L / 2 + l * (i + (i % 2 ? .07 : .93)), y + BAS * .3, -RETRAIT - .01))), M.laiton);
	}

	/* La lumière qui manque dans les coins, et celle du bandeau sous chaque planche : une image de dégradé, étirée là où il faut. */
	const teinte = (map, color, opacity, plus) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, toneMapped: false, ...plus });
	const plan = (l, h, x, y, z, a = 0, b = 0) => new THREE.PlaneGeometry(l, h).rotateX(a).rotateY(b).translate(x, y, z);
	const voile = (points) => atelier.image(4, 128, (p, l, h) => { const g = p.createLinearGradient(0, 0, 0, h); points.forEach(([k, a]) => g.addColorStop(k, `rgb(255 255 255 / ${a})`)); p.fillStyle = g; p.fillRect(0, 0, l, h); });
	const coin = voile([[0, 1], [.25, .4], [.6, .1], [1, 0]]), OMBRE = '#3b2512', cy = (c) => c.y + CLAIR / 2;
	poser(unir(casiers.map((c) => plan(c.l, PROFOND - RETRAIT, c.x, c.y + .003, -(PROFOND + RETRAIT) / 2, -Q))), teinte(coin, OMBRE, .34));
	poser(unir(casiers.flatMap((c) => [-1, 1].map((k) => new THREE.PlaneGeometry(CLAIR, .55).rotateZ(-k * Q).translate(c.x + k * (c.l / 2 - .275), cy(c), fondZ + .004)))), teinte(coin, OMBRE, .22));
	poser(unir(casiers.map((c) => plan(c.l, .5, c.x, c.y + .25, fondZ + .005, 0, 0).rotateZ(0))), teinte(voile([[0, 0], [.5, .12], [1, 1]]), OMBRE, .2));
	poser(unir(casiers.map((c) => plan(c.l, CLAIR, c.x, cy(c), fondZ + .006))), teinte(voile([[0, 1], [.16, .62], [.42, .24], [.75, .05], [1, 0]]), '#ffe6c2', .24, { blending: THREE.AdditiveBlending }));
	poser(unir(casiers.map((c) => boite(c.l - .06, .014, .03, c.x, c.y + CLAIR - .007, -.16, .004))), new THREE.MeshBasicMaterial({ color: '#fff4e0', toneMapped: false }));
	const flou = atelier.image(128, 128, (p, l, h) => { p.filter = 'blur(11px)'; p.fillStyle = '#fff'; p.beginPath(); p.roundRect(30, 30, l - 60, h - 60, 16); p.fill(); });
	const contact = (l, p, x, y, z, force) => poser(plan(l * 1.6, p * 1.6, x, y, z, -Q), teinte(flou, OMBRE, force));
	contact(dehors * .96, PROFOND * .9, 0, .002, -PROFOND / 2 + .1, .3);

	/* Les supports : un petit bloc blanc fendu où l'appareil se tient debout. */
	const supports = objets.flatMap((o) => {
		if (!o.pied) return [];
		const bloc = (x, z) => { pieces.push({ nom: 'support', de: o, centre: [o.lieu.x + x, o.casier.y + .0275, o.lieu.z + z], demi: [o.pied / 2, .0275, .1] }); return boite(o.pied, .055, .2, o.lieu.x + x, o.casier.y + .0275, o.lieu.z + z, .014); };
		return o.ecart ? [bloc(-o.ecart.x, -o.ecart.z), bloc(o.ecart.x, o.ecart.z)] : [bloc(0, 0)];
	});
	if (supports.length) porter(poser(unir(supports), M.socle));
	const ombrer = (g) => g.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = false; } });
	objets.forEach((o) => {
		const p = o.ecart ? .38 : borner(o.p * Math.cos(o.cap) + o.l * Math.abs(Math.sin(o.cap)), .22, .8);
		contact(o.large * .94, p, o.lieu.x, o.casier.y + .006, o.lieu.z - .01, .3);
		ombrer(o.tout);
		scene.add(o.tout);
		if (!o.jumeau) return;
		/* Le même appareil, vu de dos : il reste sur la planche quand on prend l'autre. */
		o.jumeau.position.set(o.lieu.x - o.ecart.x, o.lieu.y, o.lieu.z - o.ecart.z);
		o.jumeau.rotation.set(-o.penche, Math.PI, 0);
		ombrer(o.jumeau);
		scene.add(o.jumeau);
	});
	/* La lampe éclaire de face, un peu haut, de gauche, hors du reflet des écrans : chaque planche ombre le haut de son casier, pas plus. */
	const portee = Math.max(dehors, H) / 2 + .6;
	lampe.position.set(-6, H / 2 + 4.8, 9);
	lampe.target.position.set(0, H / 2, -.6);
	scene.add(lampe.target);
	Object.assign(lampe.shadow.camera, { left: -portee, right: portee, top: portee, bottom: -portee, near: 3, far: 20 });
	Object.assign(lampe.shadow, { radius: 5, bias: -.0006, normalBias: .012 });
	lampe.shadow.mapSize.set(1536, 1536);
	lampe.shadow.camera.updateProjectionMatrix();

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
		const carte = new THREE.Mesh(new THREE.PlaneGeometry(FICHE.l, FICHE.h), carton), uv = carte.geometry.attributes.uv, [c, r] = [i % COLS, Math.floor(i / COLS)];
		for (let k = 0; k < 4; k += 1) uv.setXY(k, (c + uv.getX(k)) / COLS, 1 - (r + 1 - uv.getY(k)) / rangees);
		carte.castShadow = true;
		carte.position.set(o.fiche, o.casier.y + PIED_CARTE * Math.cos(FICHE.penche), FICHE.z);
		carte.rotation.set(-FICHE.penche, 0, i % 2 ? .04 : -.03);
		meuble.add(carte);
		contact(FICHE.l * .5, .16, o.fiche, o.casier.y + .005, FICHE.z + .02, .3);
	});
	/* Au feutre noir : la marque, le nom, le prix ; le grade est collé à côté du prix. */
	function etiqueter(i, texte, grade) {
		const { nom, marque } = objets[i], cx = (i % COLS) * CASE.l + CASE.l / 2, y = Math.floor(i / COLS) * CASE.h;
		plume.clearRect(cx - CASE.l / 2, y, CASE.l, CASE.h);
		plume.fillStyle = FLUO[i % FLUO.length]; plume.lineJoin = 'round'; plume.beginPath();
		eclate.forEach(([gx, gy]) => plume.lineTo(cx + gx * CASE.l, y + CASE.h / 2 + gy * CASE.h));
		plume.closePath(); plume.fill();
		plume.fillStyle = encre; plume.textAlign = 'center'; plume.textBaseline = 'middle';
		const police = (corps) => { plume.font = `${corps}px "Permanent Marker", cursive`; };
		const ecrire = (mots, corps, large, h) => { do police(corps -= 1); while (plume.measureText(mots).width > large && corps > 18); plume.fillText(mots, cx, y + h); };
		const suite = marque && nom.startsWith(`${marque} `) ? nom.slice(marque.length + 1) : nom;
		if (marque) { ecrire(marque, 38, 190, 98); ecrire(suite, 50, 280, 146); } else {
			/* Sans marque, le nom prend les deux lignes, coupé au plus près de son milieu. */
			const mots = nom.split(' '), coupe = mots.map((_, n) => n).slice(1).sort((a, b) => Math.abs(mots.slice(0, a).join(' ').length - nom.length / 2) - Math.abs(mots.slice(0, b).join(' ').length - nom.length / 2))[0];
			if (coupe) { ecrire(mots.slice(0, coupe).join(' '), 44, 210, 98); ecrire(mots.slice(coupe).join(' '), 44, 280, 144); } else ecrire(nom, 52, 280, 124);
		}
		police(66);
		const C = grade ? 58 : 0, l = plume.measureText(texte).width, debut = cx - (l + (C ? C + 12 : 0)) / 2;
		plume.fillText(texte, debut + l / 2, y + 210);
		if (grade) { plume.save(); plume.beginPath(); plume.roundRect(debut + l + 12, y + 181, C, C, 8); plume.clip(); plume.drawImage(grade, debut + l + 12 - C * .06, y + 181 - C * .06, C * 1.12, C * 1.12); plume.restore(); }
		planche.needsUpdate = true;
		reveil = true;
	}
	scene.add(meuble);

	/* Le voile : quand un objet est pris, l'armoire s'efface vers le fond de la page. */
	const brume = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: fond, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
	brume.renderOrder = 9;
	brume.layers.set(2);
	scene.add(brume);

	/* --- La caméra --- */
	const camera = new THREE.PerspectiveCamera(CHAMP, 1, .8, 40), TAN = Math.tan(CHAMP * Math.PI / 360);
	const vue = { x: ressort(0, 34), y: ressort(H / 2, 34), h: ressort(H, 34), dx: ressort(0, 40), dy: ressort(0, 40) };
	/* Sous cette sortie, celui qui rentre laisse partir le suivant. */
	const CROISE = .35;
	let taille = { l: 1, h: 1, utile: 1 }, etroit = false, choisie = 0, pris = -1, reveil = true, ombres = true, saisie = false, part = 1;
	const ratio = () => taille.l / taille.h;
	const largeVue = () => vue.h.vers * ratio();
	/* L'air laissé autour de l'armoire, dans l'image. */
	const TOUR = .2;
	const borneX = () => Math.max(0, (dehors + TOUR - largeVue()) / 2);
	/* La hauteur de la vue et son milieu : toute la largeur de l'armoire, la planche choisie en haut, la suite dessous. */
	const cadre = (r) => {
		const h = (dehors + .06) * taille.l / taille.utile / ratio(), haut = casiers.find((c) => c.planche === r).y + CLAIR + FLANC + TOUR / 2;
		return { h, x: 0, y: h > H + TOUR ? H / 2 : borner(haut - h / 2, h / 2 - TOUR / 2, H + TOUR / 2 - h / 2) };
	};
	function regarder(r, x = null) {
		const change = r !== choisie, c = cadre(r);
		choisie = r;
		vue.h.vers = c.h; vue.y.vers = c.y;
		if (x !== null) vue.x.vers = x; else if (change) vue.x.vers = c.x;
		vue.x.vers = borner(vue.x.vers, -borneX(), borneX());
		reveil = true;
	}
	function cadrer(l, h, utile = l) {
		taille = { l, h, utile };
		etroit = l < 700;
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * part);
		rendu.setSize(l, h, false);
		camera.aspect = l / h;
		regarder(choisie);
		for (const k of ['x', 'y', 'h']) { vue[k].x = vue[k].vers; vue[k].v = 0; }
	}
	/* Où se tient l'objet pris : son milieu dans la toile, de -1 à 1, et la part de la hauteur qu'il remplit. */
	const tenue = () => etroit ? { u: 0, v: .4, part: .44, large: .6 } : { u: -.24, v: .02, part: .66, large: .32 };

	const sommet3 = new THREE.Vector3();
	function placer(o) {
		const s = borner(o.sortie.x, 0, 1), t = tenue(), petit = .6 + .4 * Math.min(1, Math.max(o.l, o.h)), D = camera.position.z, e = camera.projectionMatrix.elements;
		/* petit : une petite pièce ne se montre pas aussi grande qu'un ordinateur. */
		const d = Math.max(o.h / (t.part * 2 * TAN), Math.hypot(o.l, o.p * .6) / (t.large * 2 * TAN * ratio())) / petit;
		/* Toujours devant l'armoire : s'il devait s'éloigner davantage pour tenir, il rapetisse. */
		const pres = Math.min(d, D - 1.2), loin = D - o.depart.z, ici = loin * (pres / loin) ** s;
		/* seuil : la sortie où il a tout entier quitté l'armoire. Avant, il va droit ; après, dehors va de 0 à 1 et mène le côté, la taille et la pose. */
		const seuil = Math.log(loin / (loin - o.creux)) / Math.log(loin / pres), k = o.dehors = doux((s - seuil) / (1 - seuil));
		o.tout.position.set(
			meler(o.depart.x, camera.position.x + (t.u + e[8]) * ici / e[0], k),
			meler(o.depart.y + (o.pied ? .02 * doux(s / .03) : 0), camera.position.y + (t.v + e[9] - o.chute.x * 2 / taille.h) * ici / e[5], k),
			D - ici);
		o.tout.scale.setScalar(meler(1, pres / d, k));
		o.tout.rotation.set(meler(-o.penche, o.pique.x, k), meler(o.base, o.tour.x, k) + o.ecartTour.x, 0, 'XYZ');
	}
	function viserCamera() {
		/* L'armoire recule quand un objet vient. */
		const sorti = borner(Math.max(...objets.map((o) => o.sortie.x)), 0, 1), D = vue.h.x * (1 + .16 * sorti) / 2 / TAN, e = camera.projectionMatrix.elements;
		camera.position.set(vue.x.x + vue.dx.x, vue.y.x + vue.dy.x, D);
		camera.updateProjectionMatrix();
		/* Le centre de l'image reste sur le devant de l'armoire : seule la profondeur glisse, comme derrière une vitre. */
		e[8] = -e[0] * vue.dx.x / D;
		e[9] = -e[5] * vue.dy.x / D;
		camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
		camera.updateMatrixWorld();
	}

	/* Un seul objet dehors à la fois : le suivant attend que le précédent soit presque rentré, leurs chemins ne se croisent pas (vivre). */
	function prendre(i) {
		const o = objets[i];
		if (pris === i) return;
		if (pris >= 0) reposer(objets[pris]);
		pris = i;
		o.tour.vers = o.base - o.cap - .42;
		o.pique.vers = o.incline ?? .06;
		if (!o.sortie.x) { o.tour.x = o.tour.vers; o.pique.x = o.pique.vers; o.tour.v = o.pique.v = 0; }
		regarder(o.casier.planche, borner(o.lieu.x, -borneX(), borneX()));
		reveil = true;
	}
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
		if (pris >= 0 && !objets[pris].sortie.vers) {
			bouge = true;
			if (objets.every((o, i) => i === pris || o.sortie.x < CROISE)) objets[pris].sortie.vers = 1;
		}
		for (const o of objets) {
			if (avancer(o.sortie, dt)) bouge = ombres = true;
			bouge = avancer(o.ecartTour, dt) || bouge;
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
		rendu.shadowMap.needsUpdate = ombres;
		ombres = false;
		const sorti = Math.max(...objets.map((o) => o.sortie.x)), dehors = objets.filter((o) => o.sortie.x > .002);
		/* Tout ; le voile ; puis, par-dessus, encore une fois ce qui est pris, au même endroit : il ne s'efface pas, et rien ne change à l'image où il part. */
		for (const o of objets) { const c = o.sortie.x > .002 ? 1 : 0; if (o.couche !== c) { o.couche = c; o.tout.traverse((m) => { if (c) m.layers.enable(1); else m.layers.disable(1); }); } }
		rendu.clear();
		camera.layers.set(0);
		rendu.render(scene, camera);
		if (!dehors.length) return;
		brume.material.opacity = doux(sorti);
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
	const place = (i) => { const o = objets[i], bas = o.casier.y, gauche = o.lieu.x - o.large / 2, droite = o.fiche + FICHE.l / 2, sommet = o.lieu.y + o.h / 2; return boiteEcran((gauche + droite) / 2, (bas + sommet) / 2, o.lieu.z, droite - gauche, sommet - bas, .1); };
	const tenu = () => { const o = objets[pris], p = o.tout.position, l = Math.hypot(o.l, o.p); return boiteEcran(p.x, p.y, p.z, l * o.tout.scale.x, o.h * o.tout.scale.x, .1); };

	return {
		toile, cadrer, regarder, glisser, tirer, lacher, tourner, prendre, vivre, montrer: dessiner, place, tenu, etiqueter,
		get etroit() { return etroit; }, get choisie() { return choisie; }, get pris() { return pris; },
		viser(x, y) { vue.dx.vers = x * .6; vue.dy.vers = -y * .3; reveil = true; },
		poser() { if (pris < 0) return; reposer(objets[pris]); pris = -1; saisie = false; regarder(choisie); },
		colorer(i, hex) { const o = objets[i]; o.attend = hex; o.teinte.x = o.teinte.x < .5 ? o.teinte.x : Math.max(0, 1 - o.teinte.x); o.teinte.vers = 1; reveil = true; },
		amener(i) { const o = objets[i]; regarder(o.casier.planche, o.lieu.x); },
		volumes() {
			viserCamera();
			objets.forEach(placer);
			const boiteDe = (nom, g, o) => { g.updateMatrixWorld(true); const m = g.matrixWorld.elements, k = g.scale.x; return { nom, de: objets.indexOf(o), centre: [m[12], m[13], m[14]], demi: [o.l * k / 2, o.h * k / 2, o.p * k / 2], axes: [0, 4, 8].map((c) => [m[c] / k, m[c + 1] / k, m[c + 2] / k]) }; };
			return [...objets.map((o) => boiteDe('objet', o.tout, o)), ...objets.filter((o) => o.jumeau).map((o) => boiteDe('dos', o.jumeau, o)), ...pieces.map((p) => ({ ...p, de: p.de ? objets.indexOf(p.de) : -1, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }))];
		},
		finesse(k) { part = k; rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * k); reveil = true; },
		get finesseVue() { return part; },
	};
};
