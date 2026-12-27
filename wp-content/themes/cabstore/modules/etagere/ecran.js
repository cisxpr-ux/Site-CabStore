/*
 * L'écran posé sur son plateau de chêne : un Dell UltraSharp U2724D et son pied, aux cotes des photos officielles (Clément, 26/12/2026, 22 h 03). Au téléphone, il pivote debout, comme le vrai.
 * Rien n'y bouge : il se dessine une fois par taille, dans une image à lui. Ce qu'il montre (Cabine) est posé dessus, au pixel près.
 *   const e = CabEcran(rendu, lumiere, { chene, cou });   rendu, lumiere : ceux de scene.js ; chene : l'image du plateau ; cou : celle du pied
 *   e.toile
 *   e.cadrer(l, h, debout, marge)    le plus grand écran qui tienne tout entier, bordures, pied et air compris ; rend la dalle { x, y, l, h }, en pixels
 */
window.CabEcran = (rendu, lumiere, { chene, cou }) => {
	const { rond, dalle, face } = CabVolumes, Q = Math.PI / 2, toile = Object.assign(document.createElement('canvas'), { className: 'etagere__monture' }), papier = toile.getContext('2d');
	const matiere = (o) => new THREE.MeshStandardMaterial(o), image = (source, roughness) => { const t = new THREE.Texture(source); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return matiere({ map: t, roughness }); };
	const metal = matiere({ color: '#e3e4e3', roughness: .36, metalness: .45 }), nuit = matiere({ color: '#0b0c10', roughness: .3 }), pied = image(cou, .5), bois = image(chene, .46);
	bois.map.wrapS = bois.map.wrapT = THREE.RepeatWrapping;
	bois.color.set('#e9d9c6');
	/* Là où une chose se pose, le bois s'assombrit : une tache floue, dessinée une fois. */
	const tache = (() => { const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), p = c.getContext('2d'); p.filter = 'blur(11px)'; p.fillStyle = '#fff'; p.beginPath(); p.roundRect(30, 30, 68, 68, 16); p.fill(); return new THREE.CanvasTexture(c); })();
	const contact = (opacity) => new THREE.MeshBasicMaterial({ color: '#05060a', opacity, map: tache, transparent: true, depthWrite: false, toneMapped: false }), pose = contact(.5), large = contact(.16);
	const monde = new THREE.Scene(), camera = new THREE.PerspectiveCamera(27, 1, .8, 60), TAN = Math.tan(27 * Math.PI / 360);
	lumiere(monde);
	let pieces = [];
	const poser = (g, m) => { const o = new THREE.Mesh(g, m); pieces.push(o); monde.add(o); }, plan = (l, h, x, y, z) => new THREE.PlaneGeometry(l, h).rotateX(-Q).translate(x, y, z);

	/* Un contour à angles francs, un peu adoucis. */
	const angles = (points, r) => points.flatMap(([x, y], i) => {
		const a = points.at(i - 1), b = points[(i + 1) % points.length], u = [x - a[0], y - a[1]], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v), nu = [u[1] / lu, -u[0] / lu], nv = [v[1] / lv, -v[0] / lv], s = 1 + nu[0] * nv[0] + nu[1] * nv[1], cx = x - (nu[0] + nv[0]) / s * r, cy = y - (nu[1] + nv[1]) / s * r;
		return Array.from({ length: 6 }, (_, k) => { const w = [nu[0] + (nv[0] - nu[0]) * k / 5, nu[1] + (nv[1] - nu[1]) * k / 5], n = Math.hypot(...w), nx = w[0] / n, ny = w[1] / n; return { x: cx + nx * r, y: cy + ny * r, nx, ny }; });
	});

	/* Une unité = un sixième et demi de la largeur couchée ; la face de l'écran est à z = 0, le bois à y = 0. */
	const G = 6.6, SOCLE = .092, COU = .46, DESSOUS = .44;
	function batir(L, H, b) {
		pieces.forEach((o) => { monde.remove(o); o.geometry.dispose(); });
		pieces = [];
		const bas = SOCLE + COU + b.bas, LARGE = L + 2 * b.cote, haute = H + b.haut + b.bas, milieu = bas + (H + b.haut - b.bas) / 2;
		/* La façade noire, puis le fil de métal qui en fait le tour, un peu en retrait. */
		poser(dalle(rond(LARGE, haute, .03, 6), .12, .012, 4).translate(0, milieu, -.06), nuit);
		poser(dalle(rond(LARGE + .034, haute + .034, .045, 6), .3, .03, 5).translate(0, milieu, -.19), metal);
		/* Le pied : son cou porte la photo officielle, nom compris ; sa base, plus étroite devant, un dessous noir en retrait. */
		const lc = .386, hc = lc * cou.height / cou.width, z = -.82, base = (e) => angles([[-1.25 + e, -.88 + e], [1.25 - e, -.88 + e], [1.39 - e, .88 - e], [-1.39 + e, .88 - e]], .04);
		poser(dalle(rond(lc, 1.98, .026, 4), .33, .026, 3).translate(0, SOCLE + .99, z - .17), metal);
		poser(face(rond(lc, hc, .013, 3)).translate(0, SOCLE + hc / 2, z + .001), pied);
		poser(dalle(base(0), SOCLE * .62, .0145, 4).rotateX(-Q).translate(0, SOCLE * .69, -.42), metal);
		poser(dalle(base(.053), SOCLE * .4, .0066, 2).rotateX(-Q).translate(0, SOCLE * .2, -.42), nuit);
		/* Le plateau de chêne, d'un bord à l'autre de la page, son fil en long, son chant devant. */
		const g = dalle(rond(90, .17, .03, 5), 3.1, .02, 5), q = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
		for (let i = 0; i < q.count; i += 1) uv.setXY(i, q.getX(i) / 2.6, (Math.abs(n.getY(i)) > .6 ? q.getZ(i) : q.getY(i) + .37) / 2.6);
		poser(g.translate(0, -.085, -.42), bois);
		poser(plan(4.4, 2.8, 0, .003, -.36), pose);
		poser(plan(LARGE * 1.28, .8, 0, .002, -.05), large);
		return bas;
	}

	return {
		toile,
		cadrer(l, h, debout, marge) {
			const L = debout ? 3.8 : G, H = debout ? L * 16 / 9 : L * 9 / 16, AIR = debout ? 10 : 14;
			/* k : les pixels d'une unité. Les bordures font au moins 8 px, celle du bas un peu plus : sur le plus petit écran, elles se voient encore. */
			let k = 100, b;
			for (let i = 0; i < 4; i += 1) {
				b = { cote: Math.max(.085, 8 / k), haut: Math.max(.085, 8 / k), bas: Math.max(.125, 10 / k) };
				k = Math.min((l - 2 * marge) / (L + 2 * b.cote + .04), (h - AIR) / (H + b.haut + b.bas + SOCLE + COU + DESSOUS));
			}
			/* La dalle tombe sur des pixels entiers : l'image va jusqu'aux bordures, sans un jour. */
			const place = { l: 2 * Math.round(L * k / 2), h: Math.round(H * k) }, bas = batir(L, H, b), finesse = Math.min(devicePixelRatio, 2);
			place.x = Math.round((l - place.l) / 2);
			place.y = Math.round(h - (DESSOUS + bas) * k - H * k);
			/* Une largeur qui bride laisse de la place : l'écran remonte à mi-hauteur de ce vide. */
			const monte = Math.round(Math.max(0, place.y - b.haut * k - AIR) / 2);
			place.y -= monte;
			const hauteur = h / k, centre = hauteur / 2 - DESSOUS - monte / k;
			camera.aspect = l / h;
			camera.position.set((l / 2 - place.x - place.l / 2) / k, centre, hauteur / 2 / TAN);
			camera.updateProjectionMatrix();
			rendu.setPixelRatio(finesse); rendu.setSize(l, h, false); rendu.setScissorTest(false);
			rendu.clear(); rendu.render(monde, camera);
			toile.width = rendu.domElement.width; toile.height = rendu.domElement.height;
			papier.drawImage(rendu.domElement, 0, 0);
			return place;
		},
	};
};
