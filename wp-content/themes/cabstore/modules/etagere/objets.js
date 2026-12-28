/*
 * Les objets de l'étagère : le modèle du produit s'il en a un (modele.js), sinon notre objet dessiné, aux proportions du vrai, le logo de sa marque au dos.
 *   const atelier = CabObjets(netteté, marques);   marques : { apple: image, … }, le logo blanc sur rien, pris sur une vraie photo (assets/images/marques), jamais redessiné
 *   const o = await atelier.creer({ forme, variante, teinte, image, modele, vues });   vues : { ecran, dos, cadran… } les photos officielles mises à plat (officiels/, outils/habiller.py), posées sur le volume
 *   o.tout           à poser dans la scène ; son milieu est à l'origine ; o.l, o.h, o.p : sa boîte
 *   o.teindre(hex)   ses matières et son écran passent à cette couleur ; o.allumer(k) : son écran, de 0 à 1
 *   o.jumeau         le même appareil, à part : la scène le pose de dos, à côté de lui, et il y reste quand on prend o.tout ; o.ecart : où ils se tiennent
 *   o.cap, o.penche  comment il se tient sur sa planche ; o.pied : la largeur de son support, 0 sans support
 * Une forme inconnue : un présentoir découpé d'après l'image.
 */
window.CabObjets = (nettete, marques = {}) => {
	const V = CabVolumes, { rond, dalle, face, tour, arc, balayage, unir } = V, Q = Math.PI / 2;
	const garde = new Map();
	/* Une forme, une image ou une matière se fait une seule fois. */
	const une = (cle, faire) => { if (!garde.has(cle)) garde.set(cle, faire()); return garde.get(cle); };
	const matiere = (o) => new THREE.MeshStandardMaterial(o);
	const image = (l, h, dessin, couleurs = true) => {
		const c = document.createElement('canvas');
		c.width = l; c.height = h;
		dessin(c.getContext('2d'), l, h);
		const t = new THREE.CanvasTexture(c);
		if (couleurs) t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = nettete;
		return t;
	};

	const M = {
		noir: matiere({ color: '#08090b', roughness: .16, metalness: 0 }),
		mat: matiere({ color: '#17181b', roughness: .62 }),
		gomme: matiere({ color: '#1c1d20', roughness: .85 }),
		acier: matiere({ color: '#c9cbd0', roughness: .24, metalness: .95 }),
		blanc: matiere({ color: '#f3f3f4', roughness: .34 }),
		eclat: matiere({ color: '#fff3dc', roughness: .3 }),
		/* La vitre : ses seuls reflets, ajoutés à l'image. */
		vitre: matiere({ color: '#000', roughness: .1, envMapIntensity: .7, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
	};

	/* Les fonds d'écran : de grands voiles qui se recouvrent, dans la famille de la couleur. */
	function teintes(hex) {
		const c = new THREE.Color(hex).getHSL({}, THREE.SRGBColorSpace), gris = c.s < .16;
		if (gris && c.l < .4) return { t: .69, s: .42, bas: .13, haut: .62, pas: .11 };
		if (gris) return { t: .6, s: .5, bas: .52, haut: .93, pas: .13 };
		return { t: c.h, s: Math.min(.86, c.s * .7 + .34), bas: Math.max(.24, c.l * .62), haut: Math.min(.9, c.l * .5 + .52), pas: .07 };
	}
	function voiles(p, l, h, hex) {
		const { t, s, bas, haut, pas } = teintes(hex), ton = (k, d = 0, a = 1) => `hsl(${((t + d * pas + 1) % 1) * 360} ${s * 100}% ${(bas + (haut - bas) * k) * 100}% / ${a})`;
		const fond = p.createLinearGradient(0, 0, l * .4, h);
		fond.addColorStop(0, ton(.86, .6)); fond.addColorStop(.55, ton(.45)); fond.addColorStop(1, ton(.12, -.6));
		p.fillStyle = fond; p.fillRect(0, 0, l, h);
		[[.3, .74, .1, .9, .5], [.52, .36, .62, 1, -.4], [.6, .92, .5, .7, 1], [.86, .56, .9, .55, -1]].forEach(([g, m, d, clair, vire], i) => {
			const voile = p.createLinearGradient(l * (i % 2), h * (g - .14), l * (1 - i % 2) * .7 + l * .15, h * (d + .42));
			voile.addColorStop(0, ton(clair, vire, .96)); voile.addColorStop(.5, ton(clair * .5, vire * .4, .85)); voile.addColorStop(1, ton(.04, -vire, .9));
			p.fillStyle = voile;
			p.beginPath(); p.moveTo(-2, h * g); p.bezierCurveTo(l * .34, h * (g - .2), l * .5, h * (m + .16), l + 2, h * d); p.lineTo(l + 2, h + 2); p.lineTo(-2, h + 2); p.fill();
		});
	}
	const titre = (taille) => `500 ${taille}px "Funnel Display", system-ui, sans-serif`;
	const ecran = (nom, l, h, hex, dessus) => une(`${nom}${hex}`, () => image(l, h, (p) => {
		voiles(p, l, h, hex);
		p.fillStyle = '#fff'; p.textAlign = 'center'; p.textBaseline = 'alphabetic';
		dessus?.(p, l, h);
	}));
	const lentille = () => une('lentille', () => image(128, 128, (p) => {
		p.fillStyle = '#07080b'; p.fillRect(0, 0, 128, 128);
		for (const [r, c] of [[58, '#0d0f14'], [46, '#171b24'], [42, '#08090d'], [30, '#1a2340'], [24, '#0a0d1a'], [13, '#04050a']]) { p.fillStyle = c; p.beginPath(); p.arc(64, 64, r, 0, 7); p.fill(); }
		const lueur = p.createRadialGradient(48, 44, 0, 48, 44, 26); lueur.addColorStop(0, 'rgb(150 170 235 / .75)'); lueur.addColorStop(1, 'rgb(90 90 200 / 0)'); p.fillStyle = lueur; p.fillRect(0, 0, 128, 128);
	}));

	const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
	const groupe = (...o) => { const g = new THREE.Group(); g.add(...o); return g; };
	/* La couleur d'un métal ou d'un plastique s'éclaircit un peu : un noir pur n'a plus de relief. */
	const teinter = (m, hex, clair = 0) => m.color.set(hex).lerp(new THREE.Color('#fff'), clair);

	/* Un objectif, à plat, tourné vers -z : sa bague, son verre. */
	const objectif = (r, x, y, z) => ({
		bague: tour([[r, 0], ...arc(r - .004, .011, .004, 0, Q, 3), [r * .84, .015], [r * .84, .008]], 40).rotateX(-Q).translate(x, y, z),
		verre: tour([[r * .84, .009], [0, .0092]], 32).rotateX(-Q).translate(x, y, z),
		oeil: face(rond(r * 1.3, r * 1.3, r * .65, 8)).rotateY(Math.PI).translate(x, y, z - .0098),
	});
	/* Les blocs photo, vus de dos : leur socle, leurs objectifs [x, y, rayon] depuis le coin haut gauche, leur éclair. */
	const BLOCS = {
		diagonale: { socle: [.205, .215, .056], ou: [.118, .124], yeux: [[-.045, .047, .042], [.045, -.047, .042]], eclair: [.052, .056] },
		carre: { socle: [.215, .225, .05], ou: [.124, .13], yeux: [[-.05, .053, .04], [-.05, -.053, .04], [.05, -.053, .04]], eclair: [.05, .053] },
		colonne: { socle: null, ou: [.082, .16], yeux: [[0, .088, .036], [0, 0, .036], [0, -.088, .036]], eclair: [.072, .066] },
		barre: { socle: [0, .105, .008], ou: [0, .165], pastille: [.2, .078, -.06], yeux: [[-.112, 0, .029], [-.018, 0, .029]], eclair: [.105, 0] },
		duo: { socle: [.1, .215, .05], ou: [.078, .135], yeux: [[0, .05, .038], [0, -.05, .038]], eclair: [.075, .05] },
		seul: { socle: null, ou: [.075, .075], yeux: [[0, 0, .03]], eclair: null },
		/* Le dos est une vue officielle : elle montre déjà tout. */
		lisse: { socle: null, ou: [0, 0], yeux: [], eclair: null },
	};

	/* Largeur, épaisseur et arrondi pour une hauteur de 1, d'après les cotes publiées : Galaxy S23 70,9 x 146,3 x 7,6 mm ; Pixel 8 70,8 x 150,5 x 8,9 ; Xiaomi 13 71,5 x 152,8 x 8. */
	const GABARITS = { colonne: [.485, .052, .058], barre: [.47, .059, .088], carre: [.468, .052, .07] };
	/* Les boutons : côté, hauteur du milieu, longueur. L'iPhone en a des deux côtés ; les autres, à droite. */
	const DROITE = [[1, .2, .13], [1, .05, .075]], BOUTONS = { diagonale: [[-1, .24, .035], [-1, .15, .07], [-1, .06, .07], [1, .13, .11]], colonne: DROITE, carre: DROITE, duo: DROITE, lisse: DROITE, barre: [[1, .19, .075], [1, .04, .13]], seul: [[1, .37, .045], [1, .31, .045]] };
	/* Le logo au dos d'un appareil (signes.js). */
	function logo(marque, genre, l, h, z) {
		const cle = (marque ?? '').toLowerCase(), im = marques[cle], [part, y] = CabSigne.place(marque, genre) ?? [];
		if (!im || !part) return null;
		const map = une(`logo-${cle}`, () => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = nettete; t.needsUpdate = true; return t; });
		const encre = matiere({ map, transparent: true, roughness: .22, metalness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), large = part * l;
		return { mesh: () => mesh(new THREE.PlaneGeometry(large, large * im.height / im.width).rotateY(Math.PI), encre, 0, y * h, z), teindre(hex) { CabSigne.encre(encre, hex); } };
	}
	/* Une plaque à écran : téléphone et tablette. */
	function plaque(nom, { l, h, e, r, bord, bloc, points, marque, vues = {} }) {
		const f = une(nom, () => {
			const b = BLOCS[bloc], avant = rond(l - .012, h - .012, r - .006), dos = -e / 2;
			const vus = b.ou[0] ? [l / 2 - b.ou[0], h / 2 - b.ou[1]] : [0, h / 2 - b.ou[1]];
			const saut = b.socle ? .012 : 0, yeux = b.yeux.map(([x, y, R]) => objectif(R, vus[0] - x, vus[1] + y, dos - saut));
			const boutons = BOUTONS[bloc].map(([c, y, long]) => dalle(rond(.01, long * h, .004, 4), e * .42, .003, 3).translate(c * l / 2, y * h, 0));
			const prise = dalle(rond(.07, .02, .0095, 8), .004, .001, 1).rotateX(Q).translate(0, -h / 2, 0);
			return {
				coque: unir([dalle(rond(l, h, r), e, .007), ...boutons]),
				dos: unir([dalle(avant, .004, .0018, 3).translate(0, 0, dos), ...(b.socle ? [dalle(rond(b.socle[0] || l - .008, b.socle[1], b.socle[2]), .026, .006).translate(vus[0], vus[1], dos + .001)] : [])]),
				noir: unir([dalle(avant, .004, .0018, 3).translate(0, 0, e / 2), prise, ...yeux.map((y) => y.verre), ...(b.pastille ? [dalle(rond(b.pastille[0], b.pastille[1], b.pastille[1] / 2), .006, .002, 3).translate(vus[0] - b.pastille[2], vus[1], dos - saut)] : [])]),
				bagues: yeux.length && unir(yeux.map((y) => y.bague)), oeil: yeux.length && unir(yeux.map((y) => y.oeil)),
				eclair: b.eclair && tour([[.0135, 0], [.0135, .003], [0, .003]], 20).rotateX(-Q).translate(vus[0] - b.eclair[0], vus[1] + b.eclair[1], dos - saut - .001),
				ecran: face(rond(l - 2 * bord, h - 2 * bord, r - bord)).translate(0, 0, e / 2 + .0028), plein: face(avant).translate(0, 0, e / 2 + .0028), envers: face(avant).rotateY(Math.PI).translate(0, 0, dos - .0022), vitre: face(avant).translate(0, 0, e / 2 + .0032),
			};
		});
		const coque = matiere({ roughness: .3, metalness: .82 }), dos = matiere({ roughness: .3, metalness: .16 }), verre = vivant(new THREE.MeshBasicMaterial({ toneMapped: false }));
		const oeil = une('oeil', () => new THREE.MeshBasicMaterial({ map: lentille(), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
		const signe = vues.dos ? null : logo(marque, nom.split('-')[0], l, h, -e / 2 - .0046), photo = vues.dos && matiere({ map: vues.dos, roughness: .42, metalness: .2 });
		if (vues.ecran) verre.map = vues.ecran;
		const un = () => groupe(mesh(f.coque, coque), mesh(f.dos, dos), mesh(f.noir, M.noir), ...(f.oeil ? [mesh(f.bagues, coque), mesh(f.oeil, oeil)] : []), ...(photo ? [mesh(f.envers, photo)] : []), mesh(vues.ecran ? f.plein : f.ecran, verre), mesh(f.vitre, M.vitre), ...(f.eclair ? [mesh(f.eclair, M.eclat)] : []), ...(signe ? [signe.mesh()] : []));
		return {
			tout: un(), jumeau: un(), fond: true, l, h, p: e, penche: .1,
			teindre(hex) { teinter(coque, hex, .1); teinter(dos, hex, .04); signe?.teindre(hex); if (!vues.ecran) verre.map = ecran(nom, points[0], points[1], hex, points[2]); verre.needsUpdate = true; },
			allumer(k) { verre.color.setScalar(k); },
		};
	}
	/* L'onde des fonds d'écran, la même que sur les photos (modules/fonds) : de haut en bas seulement, éteinte sous l'encoche et sur la barre. Immobile tant qu'atelier.onduler() ne donne pas l'heure : le photographe, lui, prend le fond droit. */
	const onde = { temps: { value: 0 }, force: { value: 0 } };
	const vivant = (m) => {
		m.onBeforeCompile = (s) => {
			Object.assign(s.uniforms, { cabTemps: onde.temps, cabForce: onde.force });
			s.fragmentShader = `uniform float cabTemps, cabForce;\n${s.fragmentShader}`.replace('#include <map_fragment>', `
				vec2 cabV = vMapUv; float cabLibre = smoothstep(.05, .2, cabV.y) * (1. - smoothstep(.76, .93, cabV.y)) * cabForce;
				cabV.y += (sin(cabV.x * 5.2 + cabTemps * .9) * .5 + sin(cabV.x * 2.4 - cabTemps * .62 - cabV.y * 5.) * .8 + sin(cabV.x * 8.1 + cabTemps * 1.3 + cabV.y * 9.) * .22) * .034 * cabLibre;
				diffuseColor *= texture2D(map, cabV);`);
		};
		m.customProgramCacheKey = () => 'cab-onde';
		return m;
	};
	/* L'écran allumé d'un téléphone, sans heure : le même partout (extension/scene/fond.js). */
	const veille = KoVeille;
	const camera = (p, l, r, y) => { p.fillStyle = '#050608'; p.beginPath(); p.arc(l / 2, y, r, 0, 7); p.fill(); };

	const chiffres = (p, l, h) => { p.font = titre(150); p.fillText('10', l / 2, h / 2 - 14); p.fillText('24', l / 2, h / 2 + 128); };
	/* Ce que montre l'écran d'un modèle repris, et sa taille en pixels. L'encoche : 26,8 mm sur les 64,6 de l'écran. */
	const ECRANS = {
		telephone: [540, 1168, (p, l, h) => { veille(p, l, h); p.fillStyle = '#050608'; p.beginPath(); p.roundRect(l * .293, -40, l * .414, 88, 24); p.fill(); }],
		tablette: [800, 1150, () => {}], montre: [480, 588, chiffres], ordinateur: [1200, 780, () => {}],
	};

	/* L'écran d'un modèle repris, selon le nom de sa matière (outils/modeles.mjs) : « ecran » porte notre encoche ; « ecran-nu », rien : le modèle a la sienne ; « ecran-ile », l'îlot de l'iPhone 15. */
	const DESSUS = {
		ecran: {}, 'ecran-nu': { telephone: veille, console() {} },
		'ecran-ile': { telephone(p, l, h) { veille(p, l, h); p.fillStyle = '#000'; p.beginPath(); p.roundRect(l * .345, h * .0135, l * .31, h * .0425, 40); p.fill(); } },
	};

	const FORMES = {
		telephone({ variante, marque, vues }) {
			const bloc = BLOCS[variante] ? variante : 'duo';
			const o = plaque(`telephone-${bloc}`, { l: GABARITS[bloc]?.[0] ?? .485, h: 1, e: GABARITS[bloc]?.[1] ?? .052, r: GABARITS[bloc]?.[2] ?? .078, bord: .017, bloc, marque, vues, points: [540, 1156, (p, l, h) => { veille(p, l, h); camera(p, l, 15, 42); }] });
			return { ...o, ecart: { x: .19, z: .06 }, cap: 0, pied: .3 };
		},
		tablette({ variante, marque, vues }) {
			/* iPad Air M1 : 178,5 x 247,6 x 6,1 mm ; Galaxy Tab S8 : 165,3 x 253,8 x 6,3. */
			const o = plaque(`tablette-${variante}${vues?.dos ? '-vues' : ''}`, variante === 'longue' ? { l: .7, h: 1.075, e: .03, r: .045, bord: .035, bloc: vues?.dos ? 'lisse' : 'duo', marque, vues, points: [700, 1116, () => {}] } : { l: .757, h: 1.05, e: .03, r: .074, bord: .044, bloc: 'seul', marque, vues, points: [800, 1150, () => {}] });
			return { ...o, ecart: { x: .25, z: .06 }, cap: 0, pied: .46 };
		},
		ordinateur() {
			const E = .42, pieces = une('ordinateur', () => ORDINATEUR.pieces('ronde')), pc = ORDINATEUR.creer('#d3d5db', pieces);
			Object.assign(pc, { calme: true, angle: 99 });
			pc.sol.visible = false;
			/* Ni îlot ni reflet dessiné : le vrai n'en a pas. */
			pc.effacer(1);
			pc.coque.metalness = .6;
			pc.vivre(.001);
			pc.tout.scale.setScalar(E);
			pc.tout.position.set(0, -.5, .06);
			const lisses = [];
			pc.tout.traverse((m) => { if (m.material?.metalness === .85) lisses.push(m.material); });
			return {
				tout: groupe(pc.tout), l: ORDINATEUR.L * E, h: 1.04, p: 1.2, cap: -.16, penche: 0, pied: 0, recul: .64, assise: .5 + .043 * E,
				teindre(hex) { teinter(pc.coque, hex, .06); lisses.forEach((m) => teinter(m, hex, .06)); pc.verre.map = ecran('ordinateur', 1200, 780, hex); pc.verre.needsUpdate = true; },
				allumer(k) { pc.verre.color.setScalar(k); },
			};
		},
		montre({ variante, vues = {} }) {
			const ronde = variante === 'ronde', L = .4, H = ronde ? .4 : .47;
			const f = une(`montre-${ronde}`, () => {
				/* Le bracelet : une boucle vue de côté, dont le boîtier ferme le devant. */
				const boucle = Array.from({ length: 65 }, (_, i) => { const a = .5 + (4 * Q - 1) * i / 64; return [Math.cos(a) * .25 - .25, Math.sin(a) * .345]; });
				const section = rond(.024, .27, .011, 4).map((c) => [c.x, c.y]);
				const large = (t) => { const k = Math.abs(t * 2 - 1); return [1, .8 + .24 * k * k]; };
				const bracelet = balayage(boucle, section, { echelle: large }).rotateY(-Q);
				const passant = balayage([-1, -.5, 0, .5, 1].map((k) => { const a = 2 * Q + .55 + k * .09; return [Math.cos(a) * .258 - .25, Math.sin(a) * .353]; }), rond(.05, .25, .012, 4).map((c) => [c.x, c.y])).rotateY(-Q);
				const boitier = ronde ? tour([[0, -.05], [.15, -.05], ...arc(.17, -.03, .02, -Q, 0, 5), ...arc(.18, .028, .02, 0, Q, 5), [.17, .052], [0, .052]], 64).rotateX(Q) : dalle(rond(L, H, .115, 18), .115, .042, 10);
				/* La ronde a deux boutons plats, l'autre une couronne et un bouton. */
				const plat = () => dalle(rond(.022, .085, .009, 5), .034, .008, 4), haut = ronde ? plat().rotateZ(.4).translate(.18, .076, 0) : tour([[0, -.02], [.034, -.02], ...arc(.03, .016, .006, 0, Q, 3), [0, .022]], 28).rotateZ(-Q).translate(L / 2 + .012, .08, 0);
				const bas = ronde ? plat().rotateZ(-.4).translate(.18, -.076, 0) : dalle(rond(.016, .1, .007, 5), .03, .006, 4).translate(L / 2, -.075, 0);
				const glace = ronde ? tour([[.172, .05], ...arc(.16, .052, .012, 0, Q, 5), [0, .066]], 64).rotateX(Q) : dalle(rond(L - .03, H - .03, .1, 18), .05, .02, 8).translate(0, 0, .044);
				const cadran = ronde ? face(rond(.32, .32, .16, 18)).translate(0, 0, .0668) : face(rond(L - .085, H - .085, .072, 14)).translate(0, 0, .0695);
				return { bracelet: unir([bracelet, passant]), boitier: unir([boitier, haut, bas]), glace, cadran };
			});
			const boitier = matiere({ roughness: .28, metalness: .85 }), bracelet = matiere({ roughness: .72 }), verre = new THREE.MeshBasicMaterial({ toneMapped: false });
			const dedans = groupe(mesh(f.boitier, boitier), mesh(f.bracelet, bracelet), mesh(f.glace, M.noir), mesh(f.cadran, verre));
			dedans.position.z = .25;
			return {
				tout: groupe(dedans), l: L, h: .7, p: .6, cap: -.42, penche: .06, pied: 0,
				teindre(hex) {
					teinter(boitier, hex, .16); teinter(bracelet, hex, .02);
					if (vues.cadran) verre.map = vues.cadran; else verre.map = ecran(`montre-${ronde}`, 480, ronde ? 480 : 588, hex, (p, l, h) => {
						const x = l / 2, y = h / 2;
						if (ronde) for (let i = 0; i < 60; i += 1) { p.save(); p.translate(x, y); p.rotate(i * Math.PI / 30); p.globalAlpha = i % 5 ? .45 : 1; p.fillRect(-2, -y + 22, i % 5 ? 3 : 6, i % 5 ? 14 : 26); p.restore(); }
						if (ronde) { p.font = titre(128); p.fillText('10:24', x, y + 44); } else chiffres(p, l, h);
					});
					verre.needsUpdate = true;
				},
				allumer(k) { verre.color.setScalar(k); },
			};
		},
		casque() {
			const f = une('casque', () => {
				const R = .335, arceau = (r, de, a, n = 56) => Array.from({ length: n + 1 }, (_, i) => { const g = de + (a - de) * i / n; return [Math.cos(g) * r, Math.sin(g) * r * 1.12]; });
				const bande = (e, l) => rond(e, l, Math.min(e, l) * .48, 6).map((c) => [c.x, c.y]);
				const galbe = (t) => { const k = Math.sin(t * Math.PI); return [.8 + .2 * k, .62 + .38 * k]; };
				const ovale = rond(.33, .42, .164, 16), coussin = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 4 * Q; return [Math.cos(a) * .118, Math.sin(a) * .163]; });
				const cote = (c) => {
					const place = (g) => g.rotateY(c * Q).rotateZ(c * .06).translate(c * .345, -.27, 0);
					return {
						coque: [place(unir([dalle(ovale, .1, .044, 10).translate(0, 0, .035), dalle(rond(.25, .34, .124, 14), .02, .008).translate(0, 0, .086)])),
							balayage([[c * .334, .02], [c * .362, -.06], [c * .372, -.15], [c * .372, -.24]], bande(.022, .1))],
						gomme: [place(balayage(coussin, rond(.088, .088, .042, 5).map((k) => [k.x, k.y]), { ferme: true }).translate(0, 0, -.05)), place(face(rond(.24, .33, .118, 12)).rotateY(Math.PI).translate(0, 0, -.018))],
						acier: [balayage([[c * .331, .11], [c * .335, .02]], bande(.02, .06))],
					};
				}, [g, d] = [cote(-1), cote(1)];
				return {
					coque: unir([balayage(arceau(R, .3, 2 * Q - .3), bande(.042, .15), { echelle: galbe }), ...g.coque, ...d.coque]),
					gomme: unir([balayage(arceau(R - .032, .62, 2 * Q - .62), bande(.045, .13), { echelle: galbe }), ...g.gomme, ...d.gomme]), acier: unir([...g.acier, ...d.acier]),
				};
			});
			const coque = matiere({ roughness: .5, metalness: .1 });
			const dedans = groupe(mesh(f.coque, coque), mesh(f.gomme, M.gomme), mesh(f.acier, M.acier));
			dedans.position.y = .05;
			return { tout: groupe(dedans), l: .86, h: .88, p: .4, cap: -.5, penche: 0, pied: 0, teindre(hex) { teinter(coque, hex, .05); }, allumer() {} };
		},
		enceinte() {
			const f = une('enceinte', () => {
				const L = .46, R = .2, bout = (c) => [tour([...arc(R - .008, -.02, .012, -Q * .6, Q * .9, 6), ...arc(.146, .002, .014, Q * .8, 2 * Q, 6), [.132, -.03]], 56), tour([[0, .004], [.05, .012], [.095, .004], [.13, -.012]].reverse(), 48)].map((g) => g.rotateZ(c * -Q).translate(c * L, 0, 0));
				const [a, b] = [bout(-1), bout(1)];
				const pied = (x) => dalle(rond(.12, .05, .02, 6), .12, .012, 4).translate(x, -R + .004, .02);
				const barre = dalle(rond(.5, .07, .034, 8), .02, .008, 4).rotateX(-Q).translate(0, R - .002, 0);
				return { toile: tour([[R - .006, -L], [R, -L + .02], [R, L - .02], [R - .006, L]], 72).rotateZ(-Q), gomme: unir([a[0], b[0], pied(-.24), pied(.24), barre]), membrane: unir([a[1], b[1]]) };
			});
			const trame = une('trame', () => { const t = image(32, 32, (p) => { p.fillStyle = '#6a6a6a'; p.fillRect(0, 0, 32, 32); for (const [x, y] of [[0, 0], [16, 16]]) { const g = p.createLinearGradient(x, y, x, y + 16); g.addColorStop(0, '#aaa'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#999'); p.fillStyle = g; p.fillRect(x + 1, y + 1, 14, 14); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(64, 46); return t; });
			const toile = matiere({ roughness: .92, map: trame, bumpMap: trame, bumpScale: .6 }), gomme = matiere({ roughness: .7 }), membrane = matiere({ roughness: .4, metalness: .3 });
			return {
				tout: groupe(mesh(f.toile, toile), mesh(f.gomme, gomme), mesh(f.membrane, membrane)), l: .98, h: .42, p: .42, cap: -.42, penche: 0, pied: 0, incline: .1,
				teindre(hex) { teinter(toile, hex, .07); teinter(gomme, hex, 0); gomme.color.multiplyScalar(.55); teinter(membrane, hex, .1); }, allumer() {},
			};
		},
		ecouteurs() {
			const f = une('ecouteurs', () => {
				/* Le boîtier fermé : un galet, la fente de son couvercle, son témoin. Devant lui, les deux écouteurs. */
				const galet = dalle(rond(.6, .48, .17, 18), .25, .118, 12), ligne = rond(.6, .25, .118, 12).map((c) => [c.x, c.y]);
				const fente = balayage(ligne, rond(.006, .008, .0028, 3).map((c) => [c.x, c.y]), { ferme: true }).rotateX(Q).translate(0, .085, 0);
				const oreille = (c) => {
					const place = (g) => g.rotateY(c * .5).rotateZ(c * -.1).translate(c * .13 + .1, -.115, .3);
					const tige = Array.from({ length: 9 }, (_, i) => [0, .06 - i * .0205]);
					return {
						blanc: [place(tour([[0, -.062], ...arc(0, 0, .062, -Q * .9, Q, 16)], 32).scale(1, .92, 1.08).translate(0, .055, 0)), place(balayage(tige, rond(.034, .042, .016, 6).map((k) => [k.x, k.y])).translate(c * .03, 0, .012))],
						gomme: [place(tour([[.024, 0], [.024, .02], ...arc(.024, .038, .018, -Q, Q, 6), [.008, .05], [0, .046]], 28).rotateZ(c * Q * 1.05).rotateY(-c * .35).translate(c * -.046, .06, .03))],
						mat: [place(face(rond(.018, .05, .008, 6)).translate(c * .03, .02, .034))],
					};
				}, [g, d] = [oreille(-1), oreille(1)];
				return { coque: unir([galet, ...g.blanc, ...d.blanc]), creux: fente, gomme: unir([...g.gomme, ...d.gomme]), mat: unir([...g.mat, ...d.mat]), temoin: tour([[.008, 0], [.008, .002], [0, .002]], 14).rotateX(Q).translate(0, .0, .125) };
			});
			const coque = matiere({ roughness: .22 }), creux = matiere({ roughness: .8 }), gomme = matiere({ roughness: .8 });
			const dedans = groupe(mesh(f.coque, coque), mesh(f.creux, creux), mesh(f.gomme, gomme), mesh(f.mat, M.mat), mesh(f.temoin, une('temoin', () => new THREE.MeshBasicMaterial({ color: '#4fc07f' }))));
			dedans.position.z = -.1;
			return { tout: groupe(dedans), l: .6, h: .48, p: .5, cap: -.3, penche: 0, pied: 0, incline: .16, teindre(hex) { teinter(coque, hex, .3); teinter(creux, hex, 0); creux.color.multiplyScalar(.5); teinter(gomme, hex, 0); gomme.color.multiplyScalar(.74); }, allumer() {} };
		},
		chargeur() {
			const f = une('chargeur', () => {
				const broche = (x) => tour([[0, -.09], [.021, -.09], [.021, .06], ...arc(.0, .06, .021, 0, Q, 6)], 18).rotateX(-Q).translate(x, 0, -.4);
				return { /* Le chargeur Samsung 25 W, d'après ses vues officielles : plat, la prise au milieu de la face, un cou plus étroit, deux broches. */
				corps: unir([dalle(rond(.42, .243, .058, 12), .33, .016, 7), dalle(rond(.35, .2, .07, 12), .18, .016, 6).translate(0, 0, -.25)]), acier: unir([broche(-.075), broche(.075)]), prise: dalle(rond(.096, .034, .0165, 8), .006, .002, 2).translate(0, 0, .163), langue: dalle(rond(.066, .008, .0035, 4), .004, .001, 1).translate(0, 0, .1665) };
			});
			const corps = matiere({ roughness: .3 });
			const dedans = groupe(mesh(f.corps, corps), mesh(f.acier, M.acier), mesh(f.prise, M.mat), mesh(f.langue, M.acier));
			dedans.position.z = .12;
			return { tout: groupe(dedans), l: .42, h: .243, p: .6, cap: -.62, penche: 0, pied: 0, incline: .14, teindre(hex) { teinter(corps, hex, .45); }, allumer() {} };
		},
		coque() {
			const f = une('coque', () => {
				const L = .51, H = 1.02, dehors = rond(L, H, .09), dedans = rond(L - .03, H - .03, .076), trou = rond(.215, .225, .06).map((c) => ({ x: c.x + L / 2 - .128, y: c.y + H / 2 - .134 }));
				const tranche = dehors.map((c, i) => [c, dedans[i]]);
				/* Le bord : une section en U arrondi, glissée autour du téléphone absent. */
				const bord = balayage(rond(L - .022, H - .022, .08).map((c) => [c.x, c.y]), rond(.022, .085, .0105, 6).map((c) => [c.x, c.y]), { ferme: true });
				const lunette = balayage(trou.map((c) => [c.x, c.y]), rond(.016, .022, .0075, 5).map((c) => [c.x, c.y]), { ferme: true }).translate(0, 0, -.036);
				return { bord: unir([bord, lunette, V.percee(tranche.map(([c]) => ({ x: c.x * .965, y: c.y * .98 })), trou, .012).translate(0, 0, -.042)]) };
			});
			const gomme = matiere({ roughness: .66, side: THREE.DoubleSide }), dedans = groupe(mesh(f.bord, gomme));
			dedans.rotation.y = Math.PI;
			return { tout: groupe(dedans), l: .51, h: 1.02, p: .09, cap: .3, penche: .12, pied: .3, teindre(hex) { teinter(gomme, hex, .06); }, allumer() {} };
		},
		console() {
			const f = une('console', () => {
				/* La tour : un corps noir entre deux ailes blanches, un peu plus hautes que lui. */
				const aile = (c) => balayage(Array.from({ length: 25 }, (_, i) => { const t = i / 24, y = -.5 + t * 1.06; return [c * (.108 + .03 * t * t + .012 * Math.cos(t * 5)), y]; }), rond(.018, .52, .0085, 6).map((k) => [k.x, k.y]), { echelle: (t) => [1, .92 + .08 * Math.sin(t * Math.PI)] });
				const corps = dalle(rond(.19, .98, .03, 8), .47, .02, 5).translate(0, -.01, 0), pied = tour([[0, -.52], [.19, -.52], ...arc(.19, -.51, .01, -Q, Q, 5), [0, -.5]], 48);
				const fente = dalle(rond(.012, .34, .005, 4), .006, .002, 2).translate(.03, -.14, .235);
				/* La manette : sa silhouette, bombée, puis ses commandes. */
				const demi = [[0, .115], [.1, .118], [.19, .118], [.25, .09], [.29, .0], [.325, -.13], [.315, -.24], [.225, -.235], [.19, -.12], [.12, -.085], [0, -.085]];
				const tourne = [...demi, ...demi.slice(1, -1).reverse().map(([x, y]) => [-x, y])].reverse();
				const pose = (g) => g.rotateX(-.42).translate(.36, -.34, .3);
				const ronde = (x, y, r, e) => tour([[r, 0], ...arc(r - .006, e - .006, .006, 0, Q, 4), [0, e]], 28).rotateX(Q).translate(x, y, .043);
				const manche = (x) => tour([[.022, 0], [.022, .014], ...arc(.036, .024, .008, -Q, Q, 6), [.026, .028], [0, .025]], 32).rotateX(Q).translate(x, -.03, .046);
				return {
					blanc: unir([aile(-1), aile(1), pose(dalle(V.trait(tourne), .088, .03, 8))]), noir: unir([corps, pied]), fente,
					mat: unir([pose(unir([ronde(-.09, -.03, .05, .004), ronde(.09, -.03, .05, .004), manche(-.09), manche(.09)])), pose(unir([dalle(rond(.075, .026, .008, 4), .012, .004, 3), dalle(rond(.026, .075, .008, 4), .012, .004, 3)]).translate(-.195, .045, .05))]),
					gris: unir([...[[.195, .078], [.195, .012], [.162, .045], [.228, .045]].map(([x, y]) => pose(ronde(x, y, .015, .009))), pose(dalle(rond(.2, .085, .022, 6), .012, .004, 3).translate(0, .055, .048))]),
				};
			});
			const blanc = matiere({ roughness: .42 }), gris = matiere({ roughness: .45 });
			const dedans = groupe(mesh(f.blanc, blanc), mesh(f.noir, M.noir), mesh(f.fente, M.acier), mesh(f.mat, M.mat), mesh(f.gris, gris));
			dedans.position.set(-.18, -.02, -.1);
			return { tout: groupe(dedans), l: .95, h: 1.09, p: .75, cap: -.28, penche: 0, pied: 0, teindre(hex) { teinter(blanc, hex, .3); teinter(gris, hex, 0); gris.color.multiplyScalar(.86); }, allumer() {} };
		},
	};

	/* Les volumes faits pour leurs vues officielles : enceinte, ordinateur, câble (officiels.js). */
	const OFFICIELS = CabOfficiels({ V, M, une, matiere, mesh, groupe });
	const texture = async (adresse) => { const im = new Image(); im.src = adresse; await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = nettete; t.needsUpdate = true; return t; };

	/* Le présentoir : la photo détourée, debout, sur une planchette taillée à sa silhouette et qui ne la déborde pas. */
	/* Une photo de fabricant arrive sur un carré blanc : on l'enlève en partant des bords, tant que c'est blanc ; un blanc à l'intérieur de l'objet reste. */
	async function detourer(adresse) {
		const photo = new Image();
		photo.src = adresse;
		await photo.decode();
		const [l, h] = [photo.naturalWidth, photo.naturalHeight], c = Object.assign(document.createElement('canvas'), { width: l, height: h }), p = c.getContext('2d', { willReadFrequently: true });
		p.drawImage(photo, 0, 0);
		const px = p.getImageData(0, 0, l, h), d = px.data, clair = (n) => Math.min(d[n * 4], d[n * 4 + 1], d[n * 4 + 2]), file = [], vu = new Uint8Array(l * h);
		const voir = (n) => { if (!vu[n] && d[n * 4 + 3] > 250 && clair(n) > 247) { vu[n] = 1; file.push(n); } };
		for (let x = 0; x < l; x += 1) { voir(x); voir((h - 1) * l + x); }
		for (let y = 0; y < h; y += 1) { voir(y * l); voir(y * l + l - 1); }
		while (file.length) { const n = file.pop(), x = n % l; if (x) voir(n - 1); if (x < l - 1) voir(n + 1); if (n >= l) voir(n - l); if (n < (h - 1) * l) voir(n + l); }
		/* Au bord de l'objet, un point mêlé de blanc s'efface à proportion. */
		for (let n = 0; n < l * h; n += 1) if (vu[n]) d[n * 4 + 3] = 0; else if ((vu[n - 1] || vu[n + 1] || vu[n - l] || vu[n + l]) && clair(n) > 200) d[n * 4 + 3] = (255 - clair(n)) * 4.6;
		p.putImageData(px, 0, 0);
		return c;
	}
	async function presentoir({ image: adresse }) {
		const photo = await detourer(adresse);
		const N = 160, c = document.createElement('canvas'), p = c.getContext('2d', { willReadFrequently: true }), k = (N - 12) / Math.max(photo.width, photo.height), lp = photo.width * k, hp = photo.height * k;
		c.width = c.height = N;
		p.filter = 'blur(2px)';
		p.drawImage(photo, (N - lp) / 2, (N - hp) / 2, lp, hp);
		const alpha = p.getImageData(0, 0, N, N).data, plein = (x, y) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && alpha[(y * N + x) * 4 + 3] > 24;
		/* On longe le bord par les coins des cases, la matière à main droite ; la plus longue boucle est la silhouette. */
		const suite = new Map();
		for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (plein(x, y)) {
			const noter = (a, b, d, e) => suite.set(`${a},${b}`, [...(suite.get(`${a},${b}`) ?? []), [d, e]]);
			if (!plein(x, y - 1)) noter(x + 1, y, x, y); if (!plein(x - 1, y)) noter(x, y, x, y + 1); if (!plein(x, y + 1)) noter(x, y + 1, x + 1, y + 1); if (!plein(x + 1, y)) noter(x + 1, y + 1, x + 1, y);
		}
		let bord = [];
		while (suite.size) {
			const depart = suite.keys().next().value, boucle = [];
			let ici = depart;
			do { const vers = suite.get(ici), b = vers.pop(); if (!vers.length) suite.delete(ici); boucle.push(b); ici = b.join(); } while (ici !== depart && suite.has(ici));
			if (boucle.length > bord.length) bord = boucle;
		}
		const pas = Math.max(2, Math.round(bord.length / 84));
		let points = bord.filter((_, i) => i % pas === 0).map(([x, y]) => [x - N / 2, N / 2 - y]);
		/* Les marches de l'image s'adoucissent : chaque point se rapproche du milieu de ses voisins. */
		for (let i = 0; i < 3; i += 1) points = points.map((q, k) => [0, 1].map((j) => q[j] * .5 + (points.at(k - 1)[j] + points[(k + 1) % points.length][j]) * .25));
		const xs = points.map((q) => q[0]), ys = points.map((q) => q[1]), [g, d, b, h] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], E = Math.min(1.02 / (h - b), 1.1 / (d - g)), mx = (g + d) / 2, my = (b + h) / 2;
		const large = V.trait(points.map(([x, y]) => [(x - mx) * E, (y - my) * E]), 4).map((q) => ({ ...q, x: q.x - q.nx * .008, y: q.y - q.ny * .008 }));
		const carte = image(photo.width, photo.height, (t) => t.drawImage(photo, 0, 0)), feuille = new THREE.PlaneGeometry(lp * E, hp * E);
		const carton = matiere({ color: '#fbfbfb', roughness: .7 }), encre = matiere({ map: carte, transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
		const devant = mesh(feuille, encre, -mx * E, -my * E, .0155), derriere = mesh(feuille, encre, -mx * E, -my * E, -.0155);
		derriere.material = Object.assign(encre.clone(), { side: THREE.BackSide });
		return { tout: groupe(mesh(dalle(large, .03, .004, 3), carton), devant, derriere), l: (d - g) * E, h: (h - b) * E, p: .033, cap: 0, penche: .07, pied: Math.min(.46, (d - g) * E * .6), teindre() {}, allumer() {} };
	}

	/* Comment chaque forme se tient sur sa planche, et la place qu'elle prend : [largeur, hauteur] au plus. */
	const POSES = {
		telephone: { place: [.6, 1], ecart: { x: .19, z: .06 }, cap: 0, penche: .1, pied: .3 }, tablette: { place: [.9, 1.05], ecart: { x: .25, z: .06 }, cap: 0, penche: .1, pied: .46 }, coque: { place: [.6, 1], cap: .3, penche: .12, pied: .3 },
		ordinateur: { place: [1.36, 1], cap: -.16, penche: 0, pied: 0, recul: .64 }, console: { place: [1, 1.06], cap: -.5, penche: 0, pied: 0 }, montre: { place: [.6, .7], cap: -.42, penche: 0, pied: 0 },
		casque: { place: [.86, .84], cap: -.5, penche: 0, pied: 0 }, enceinte: { place: [.94, .5], cap: -.42, penche: 0, pied: 0, incline: .1 }, ecouteurs: { place: [.62, .5], cap: -.3, penche: 0, pied: 0, incline: .16 }, chargeur: { place: [.5, .42], cap: -.5, penche: 0, pied: 0, incline: .14 },
	};
	/* Un modèle déposé ou repris : à sa place, à sa taille. Sa matière « teinte » prend la couleur du produit, « bracelet » aussi, « ecran » reçoit notre fond d'écran. Un modèle qui a déjà son logo (matière « logo ») garde le sien. */
	async function repris({ forme, modele, marque }) {
		const { place, ...pose } = POSES[forme] ?? { place: [1, .95], cap: -.4, penche: 0, pied: 0 }, corps = await CabModele(modele);
		corps.updateMatrixWorld(true);
		const bas = new THREE.Vector3(1e9, 1e9, 1e9), haut = new THREE.Vector3(-1e9, -1e9, -1e9), coin = new THREE.Vector3(), matieres = new Set(), verres = {};
		corps.traverse((m) => {
			if (!m.isMesh) return;
			m.geometry.computeBoundingBox();
			const b = m.geometry.boundingBox;
			for (let i = 0; i < 8; i += 1) { coin.set(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z).applyMatrix4(m.matrixWorld); bas.min(coin); haut.max(coin); }
			if (m.material.name in DESSUS) m.material = verres[m.material.name] ??= vivant(new THREE.MeshBasicMaterial({ name: m.material.name, toneMapped: false }));
			matieres.add(m.material);
		});
		const taille = haut.clone().sub(bas), k = Math.min(place[0] / taille.x, place[1] / taille.y), milieu = haut.clone().add(bas).multiplyScalar(-.5 * k);
		corps.scale.multiplyScalar(k);
		corps.position.multiplyScalar(k).add(milieu);
		const tout = groupe(corps), jumeau = pose.ecart ? tout.clone(true) : null, dit = ECRANS[forme] ?? [540, 540, () => {}], de = (n) => [...matieres].filter((m) => m.name === n);
		const signe = pose.ecart && ![...matieres].some((m) => m.name.toLowerCase() === 'logo') ? logo(marque, forme, taille.x * k, taille.y * k, -taille.z * k / 2 - .002) : null;
		if (signe) { tout.add(signe.mesh()); jumeau.add(signe.mesh()); }
		return {
			...pose, tout, jumeau, fond: Object.keys(verres).length > 0, l: taille.x * k, h: taille.y * k, p: taille.z * k,
			teindre(hex) {
				signe?.teindre(hex);
				de('teinte').forEach((m) => teinter(m, hex, .05)); de('bracelet').forEach((m) => teinter(m, hex, .02));
				Object.values(verres).forEach((m) => { m.map = une(`repris-${forme}-${m.name}${hex}`, () => { const t = image(dit[0], dit[1], (p, l, h) => { voiles(p, l, h, hex); p.fillStyle = '#fff'; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; (DESSUS[m.name][forme] ?? dit[2])(p, l, h); }); t.flipY = false; return t; }); m.needsUpdate = true; });
			},
			allumer(v) { Object.values(verres).forEach((m) => m.color.setScalar(v)); },
		};
	}

	return {
		image, matiere, unir, une,
		/** L'heure, en secondes : les fonds d'écran ondulent. */
		onduler(t) { onde.temps.value = t % 1000; onde.force.value = 1; },
		async creer(o) {
			/* Un modèle illisible ne casse rien : notre objet dessiné reste. */
			const vues = Object.fromEntries((await Promise.all(Object.entries(o.vues ?? {}).map(async ([nom, adresse]) => [nom, await texture(adresse).catch(() => null)]))).filter(([, t]) => t));
			const fait = (o.modele && await repris(o).catch(() => null)) || OFFICIELS[o.forme]?.(vues) || (FORMES[o.forme] ? FORMES[o.forme]({ ...o, vues }) : await presentoir(o));
			fait.teindre(o.teinte);
			return { ...fait, nom: o.nom, marque: o.marque };
		},
	};
};
