/*
 * Un téléphone ouvert, pièce par pièce : la vitre, la dalle, le châssis, la batterie, la carte, les objectifs, le dos. Ce que montre l'atelier. Entièrement dessiné par nous.
 *   const o = CabEclate(teinte);   o.tout, o.l, o.h, o.p, comme les objets de objets.js
 *   o.ouvrir(k)                    de 0, refermé, à 1 : les pièces s'écartent, chacune à son tour
 */
window.CabEclate = (teinte) => {
	const { rond, dalle, face, tour } = CabVolumes, Q = Math.PI / 2, L = .49, H = 1, E = .05;
	const matiere = (o) => new THREE.MeshStandardMaterial(o), M = {
		coque: matiere({ color: teinte, roughness: .3, metalness: .75 }), noir: matiere({ color: '#0a0b0e', roughness: .2 }), verre: matiere({ color: '#dfe8f5', roughness: .06, metalness: .1, transparent: true, opacity: .17, side: THREE.DoubleSide }),
		acier: matiere({ color: '#c6c9d0', roughness: .3, metalness: .9 }), carte: matiere({ color: '#124c3d', roughness: .55 }), puce: matiere({ color: '#17191e', roughness: .45 }), or: matiere({ color: '#e0b25a', roughness: .3, metalness: .9 }), pile: matiere({ color: '#24262c', roughness: .5 }), creux: matiere({ color: '#2a2c33', roughness: .6, metalness: .4 }),
	};
	const image = (l, h, dessin) => { const c = Object.assign(document.createElement('canvas'), { width: l, height: h }); dessin(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true }); };
	/* L'image de la dalle : trois voiles, et son éclat. L'étiquette de la batterie : une jauge et son éclair, sans un mot. */
	const vue = image(490, 1000, (p, l, h) => {
		const f = p.createLinearGradient(0, 0, l, h); f.addColorStop(0, '#ffd9a0'); f.addColorStop(.45, '#ff7a59'); f.addColorStop(1, '#5a2fd0'); p.fillStyle = f; p.beginPath(); p.roundRect(0, 0, l, h, 52); p.fill(); p.clip();
		[['#ff9d6bcc', .34, .62], ['#c23a8acc', .55, .5], ['#3a1f9ecc', .8, .66]].forEach(([c, a, b]) => { p.fillStyle = c; p.beginPath(); p.moveTo(0, h * a); p.bezierCurveTo(l * .35, h * (a - .16), l * .6, h * (b + .2), l, h * b); p.lineTo(l, h); p.lineTo(0, h); p.fill(); });
	});
	const jauge = image(260, 520, (p, l, h) => {
		p.strokeStyle = '#ffffffd0'; p.lineWidth = 9; p.beginPath(); p.roundRect(76, 178, 108, 176, 22); p.stroke(); p.fillStyle = '#ffffffd0'; p.beginPath(); p.roundRect(108, 150, 44, 14, 7); p.fill();
		p.fillStyle = '#7fe3ad'; p.beginPath(); p.moveTo(138, 204); p.lineTo(102, 276); p.lineTo(127, 276); p.lineTo(120, 330); p.lineTo(158, 254); p.lineTo(133, 254); p.closePath(); p.fill();
	});
	const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; }, plaque = (l, h, r, e, b = .004) => dalle(rond(l, h, r, 10), e, b, 4);
	/* Le châssis : quatre barres, sans fond ; on voit au travers. */
	const cadre = [plaque(L, .024, .011, E, .008).translate(0, H / 2 - .012, 0), plaque(L, .024, .011, E, .008).translate(0, .012 - H / 2, 0), plaque(.022, H - .05, .009, E, .008).translate(.011 - L / 2, 0, 0), plaque(.022, H - .05, .009, E, .008).translate(L / 2 - .011, 0, 0)];
	const oeil = (x, y) => [mesh(tour([[0, -.018], [.062, -.018], [.066, -.012], [.066, .012], [.06, .018], [0, .018]], 40).rotateX(Q), M.acier, x, y), mesh(tour([[0, -.02], [.048, -.02], [.048, .02], [0, .02]], 40).rotateX(Q), M.noir, x, y), mesh(tour([[0, -.022], [.02, -.022], [.02, .022], [0, .022]], 32).rotateX(Q), M.creux, x, y)];
	/* De l'avant vers l'arrière : où chaque étage va quand tout s'ouvre. */
	const etages = [
		[.62, [mesh(plaque(L, H, .07, .008, .003), M.verre)]],
		[.4, [mesh(plaque(L - .03, H - .03, .06, .012), M.noir), mesh(face(rond(L - .044, H - .044, .054, 10)), vue, 0, 0, .0075)]],
		[.12, [...cadre.map((g) => mesh(g, M.coque)), mesh(plaque(L - .04, .07, .01, .008), M.acier, 0, -.05)]],
		[-.1, [mesh(plaque(.25, .52, .018, .03, .008), M.pile, .075, -.17), mesh(face(rond(.25, .52, .018, 6)), jauge, .075, -.17, .0165), mesh(plaque(.12, .74, .014, .012), M.carte, -.145, .06), mesh(plaque(.29, .27, .014, .012), M.carte, .08, .3),
			...[[-.145, .3, .08, .08], [-.145, .17, .07, .1], [-.145, .02, .08, .07], [-.15, -.14, .06, .12], [.02, .34, .11, .11], [.15, .33, .07, .09]].map(([x, y, l, h]) => mesh(plaque(l, h, .006, .014, .003), M.puce, x, y, .012)),
			...[-.1, -.122, -.144, -.166, -.188].map((x) => mesh(plaque(.01, .036, .002, .006, .001), M.or, x, -.262, .008)), mesh(plaque(.3, .05, .012, .022, .006), M.acier, .02, -.465)]],
		[-.32, [...oeil(-.13, .35), ...oeil(-.13, .19)]],
		[-.52, [mesh(plaque(L, H, .07, .014, .005), M.coque), mesh(plaque(.2, .34, .05, .02, .007), M.coque, -.13, .27, -.012)]],
	];
	const tout = new THREE.Group(), groupes = etages.map(([z, pieces], i) => { const g = new THREE.Group(); g.add(...pieces); g.position.z = .02 - i * .009; tout.add(g); return g; });
	const o = {
		/* Sa boîte, une fois ouvert. */
		tout, l: .9, h: 1.32, p: 1.1, cap: 0, penche: 0, nom: 'atelier',
		ouvrir(k) { groupes.forEach((g, i) => { const t = Math.max(0, Math.min(1, k * 1.25 - Math.abs(etages[i][0]) * .25)); g.position.z = .02 - i * .009 + etages[i][0] * t; }); },
		teindre() {}, allumer() {},
	};
	o.ouvrir(0);
	return o;
};
