/*
 * Notre téléphone : dessiné pièce par pièce, dehors comme dedans. Seul, il ne ressemble à aucune marque ; avec « dos », il prend le dos exact d'un modèle, et « signe », le signe de sa marque.
 *   const o = KoTelephone({ teinte, yeux, haut, finesse })     yeux : 1, 2 ou 3 objectifs ; dessin : 'bloc', 'colonne' ou 'barre', ce qui les porte au dos ; haut : 'ilot', 'encoche' ou 'trou'
 *     dos : { l, coin, yeux : [[x, y, r]], eclair : [x, y], plateau : [x, y, x, y, r, 'noir' ou une teinte], pilule, panneau, signe }, vu de derrière, depuis l'angle en haut à gauche, en parts de la hauteur (contenu/dos.json) ; signe : { image, place }
 *   o.tout                      le groupe ; un téléphone haut de 1, le milieu à l'origine, l'écran vers +z
 *   o.pieces                    par nom : ecran, photo, batterie, carte, son, charge, chassis, dos, dans l'ordre du démontage. Chacune : { groupe, ouvre, appui, zones, dx, dy } ; ouvre : où elle va, en z, quand tout s'écarte ; appui : le coin où son trait se pose
 *   o.ouvrir(k)                 de 0, refermé, à 1 : les étages s'écartent, chacun à son tour
 *   o.ecran, o.vitre, o.vitreDos   les matières que la casse change (verre.js) ; o.teindre(couleur)
 */
window.KoTelephone = ({ teinte = '#3d4f8f', yeux = 2, haut = 'ilot', dessin = 'bloc', finesse = 1, dos: releve = null, signe = null } = {}) => {
	/* « large » : la vraie largeur du modèle, sa fiche officielle en millimètres. Le relevé vient d'une photo, un peu trop large : tout ce qu'il place se resserre d'autant. */
	const etroit = (d) => { const k = d.large / d.l, x = (q) => q && [q[0] * k, q[1], q[2], ...q.slice(3)], zone = (q) => q && [q[0] * k, q[1], q[2] * k, ...q.slice(3)]; return { ...d, l: d.large, yeux: d.yeux.map(x), eclair: [d.eclair[0] * k, d.eclair[1]], plateau: zone(d.plateau), pilule: zone(d.pilule) }; };
	const D = releve?.large ? etroit(releve) : releve;
	const { rond, dalle, face, tour, balayage, unir, percee } = CabVolumes, Q = Math.PI / 2, L = D?.l ?? .486, H = 1, E = .05, R = D?.coin ?? .08, coin = (d) => Math.max(.004, R - d);
	/* Le métal d'un téléphone clair est argenté, jamais blanc pur : sa tranche se détache de sa vitre et du fond. */
	const metal = (c) => { const t = new THREE.Color(c), s = {}; t.getHSL(s); return s.l > .7 ? t.setHSL(s.h, s.s * .7, .64 - (s.l - .7) * .2) : t; };
	const std = (o) => new THREE.MeshStandardMaterial(o);
	/* --- Les dessins : circuit imprimé, étiquettes, gravures. --- */
	const toile = (l, h, dessin) => { const c = Object.assign(document.createElement('canvas'), { width: Math.round(l * finesse), height: Math.round(h * finesse) }), p = c.getContext('2d'); p.scale(finesse, finesse); dessin(p, l, h); return c; };
	const texture = (c, couleur = true) => { const t = new THREE.CanvasTexture(c); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
	const suite = (g) => () => (g = (g * 16807) % 2147483647) / 2147483647;
	/* Un circuit : des pistes à angle droit et à 45°, des pastilles, des composants minuscules, un marquage. */
	const circuit = (l, h, graine) => toile(l, h, (p) => {
		const r = suite(graine); p.fillStyle = '#0c2233'; p.fillRect(0, 0, l, h);
		p.lineCap = 'round'; p.lineJoin = 'round';
		for (let i = 0; i < l * h / 900; i += 1) { let [x, y] = [r() * l, r() * h], a = Math.floor(r() * 4) * Q; p.strokeStyle = `rgb(${40 + r() * 30} ${92 + r() * 40} ${128 + r() * 40} / ${.35 + r() * .4})`; p.lineWidth = r() < .15 ? 3 : 1.2; p.beginPath(); p.moveTo(x, y); for (let k = 0; k < 3; k += 1) { const d = 12 + r() * 60; x += Math.cos(a) * d; y += Math.sin(a) * d; p.lineTo(x, y); a += (r() < .5 ? -1 : 1) * Q / 2; } p.stroke(); p.fillStyle = '#d9ae5c'; p.beginPath(); p.arc(x, y, 2, 0, 7); p.fill(); }
		for (let i = 0; i < l * h / 700; i += 1) { const x = r() * l, y = r() * h, v = r() < .5, a = 5 + r() * 5, b = 3; p.fillStyle = '#c9ccd3'; p.fillRect(x, y, v ? a : b, v ? b : a); p.fillStyle = r() < .6 ? '#5b4636' : '#20242b'; if (v) p.fillRect(x + 1.5, y, a - 3, b); else p.fillRect(x, y + 1.5, b, a - 3); }
	});
	const gravure = (l, h, fond, encre, mots) => toile(l, h, (p) => { p.fillStyle = fond; p.fillRect(0, 0, l, h); p.fillStyle = encre; p.textAlign = 'center'; mots.forEach(([m, y, t]) => { p.font = `600 ${t}px ui-monospace, Menlo, Consolas, monospace`; p.fillText(m, l / 2, y); }); p.beginPath(); p.arc(l * .12, l * .12, l * .035, 0, 7); p.fill(); });
	const pile = toile(420, 900, (p, l, h) => {
		p.fillStyle = '#101216'; p.fillRect(0, 0, l, h); p.fillStyle = '#e9ebef'; p.textAlign = 'left';
		p.font = '600 58px "Funnel Display", system-ui, sans-serif'; p.fillText('Li-ion', 44, 112); p.font = '500 25px "Funnel Display", system-ui, sans-serif'; p.fillStyle = '#9aa0ab'; p.fillText('3,85 V', 44, 156);
		p.fillStyle = '#5d636e'; const r = suite(9); for (let y = 640; y < 730; y += 18) p.fillRect(44, y, 150 + r() * 170, 5);
		let x = 44; while (x < 300) { const w = 2 + r() * 6; p.fillStyle = '#e9ebef'; p.fillRect(x, 760, w, 74); x += w + 2 + r() * 5; }
		p.strokeStyle = '#e9ebef'; p.lineWidth = 6; p.lineJoin = 'round'; p.strokeRect(330, 768, 40, 58);
	});

	/* --- Les matières. --- */
	const M = {
		coque: std({ color: metal(teinte), roughness: .46, metalness: .85, envMapIntensity: .62 }), bouton: std({ color: metal(teinte), roughness: .26, metalness: .95 }), dos: std({ color: teinte, roughness: .2, metalness: .1 }), bloc: std({ color: teinte, roughness: .12, metalness: .15 }),
		antenne: std({ color: '#b9bec9', roughness: .6 }), noir: std({ color: '#06070a', roughness: .22, metalness: .2, envMapIntensity: .6 }), mat: std({ color: '#15171c', roughness: .72 }), creux: std({ color: '#020203', roughness: .9 }),
		acier: std({ color: '#cfd3da', roughness: .26, metalness: 1 }), tole: std({ color: '#aeb3bd', roughness: .42, metalness: .95 }), or: std({ color: '#e7b85a', roughness: .28, metalness: 1 }), cuivre: std({ color: '#e08a55', roughness: .3, metalness: 1 }),
		nappe: std({ color: '#1b1a1f', roughness: .5, metalness: .2 }), orange: std({ color: '#c8632a', roughness: .45, metalness: .3 }), carte: std({ map: texture(circuit(320, 900, 7)), roughness: .5, metalness: .25 }), carte2: std({ map: texture(circuit(560, 420, 23)), roughness: .5, metalness: .25 }),
		pile: std({ map: texture(pile), roughness: .46, metalness: .25 }), puceA: std({ map: texture(gravure(256, 256, '#14161b', '#8d94a2', [['K17', 150, 62], ['2026', 196, 26]])), roughness: .42, metalness: .3 }), puceB: std({ map: texture(gravure(256, 256, '#1b1e25', '#7b818d', [['NAND', 138, 40], ['256', 190, 40]])), roughness: .5, metalness: .2 }),
		lentille: std({ color: '#05060d', roughness: .05, metalness: .2, envMapIntensity: .7 }), traite: std({ color: '#0f0c2c', roughness: .3, metalness: .7, envMapIntensity: .55 }), eclair: std({ color: '#fff1cf', roughness: .35, emissive: '#5a4a22' }),
	};
	/* Le verre ne fait qu'ajouter ses reflets : ce qui est derrière reste net, et chaque éclat prend la lumière à sa façon. */
	const verre = (o = {}) => std({ color: '#000000', roughness: .06, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o });
	const vitre = verre({ envMapIntensity: .42, roughness: .14 }), vitreDos = verre({ envMapIntensity: .3, roughness: .2 });
	const ecran = new THREE.MeshBasicMaterial({ toneMapped: false });

	/* --- Poser, réunir. --- */
	const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
	const plaque = (l, h, r, e, b = .003, pas = 3) => dalle(rond(l, h, r, 10), e, Math.min(b, e / 2), pas), en = (g, x, y, z = 0) => g.translate(x, y, z);
	const rondelle = (r, e, x, y, z = 0) => en(tour([[0, -e / 2], [r * .92, -e / 2], [r, -e / 2 + r * .08], [r, e / 2 - r * .08], [r * .92, e / 2], [0, e / 2]], 22).rotateX(Q), x, y, z);
	/* Une nappe : un ruban souple qui court à plat. */
	const nappe = (points, l = .026) => balayage(CabVolumes.trait ? lisse(points) : points, [[-l / 2, -.0011], [l / 2, -.0011], [l / 2, .0011], [-l / 2, .0011]]);
	function lisse(P, pas = 8) { const n = []; for (let i = 0; i < P.length - 1; i += 1) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < pas; k += 1) { const t = k / pas; n.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } n.push(P[P.length - 1]); return n; }
	const vis = (liste, z = 0, r = .0085) => [mesh(unir(liste.map(([x, y]) => rondelle(r, .006, x, y, z))), M.acier), mesh(unir(liste.map(([x, y]) => en(plaque(r * .9, r * .24, .0004, .0062, .0003, 1), x, y, z + .0004))), M.creux), mesh(unir(liste.map(([x, y]) => en(plaque(r * .24, r * .9, .0004, .0062, .0003, 1), x, y, z + .0004))), M.creux)];
	const connecteur = (x, y, l = .05, h = .016, z = .006) => [mesh(plaque(l, h, .003, .007, .001), M.mat, x, y, z), mesh(unir(Array.from({ length: Math.round(l / .0062) }, (_, i) => en(plaque(.0026, h * .82, .0005, .008, .0004, 1), x - l / 2 + .004 + i * .0062, y, z))), M.or)];

	/* === L'écran : la vitre bombée au bord, la dalle, sa tôle, sa nappe. === */
	const LE = L - .0066, HE = H - .0066, RE = coin(.0033), ecranG = [];
	/* La vitre va jusqu'au bord : il ne reste du métal que son arête, comme sur le vrai. */
	const BORD = haut === 'encoche' ? .0165 : .0105, plate = face(rond(LE - 2 * BORD, HE - 2 * BORD, coin(.0033 + BORD), 24)), dalleE = mesh(plate, ecran, 0, 0, .0052), HAUT = HE / 2 - BORD;
	/* L'image se pose à plat sur toute la façade : l'écran en montre sa part, une fissure passe de l'un à l'autre. */
	{ const q = plate.attributes.position, u = plate.attributes.uv; for (let i = 0; i < q.count; i += 1) u.setXY(i, q.getX(i) / LE + .5, q.getY(i) / HE + .5); }
	ecranG.push(mesh(plaque(LE, HE, RE, .009, .003, 5), M.noir), dalleE, mesh(plaque(LE - .03, HE - .03, coin(.023), .003, .001), M.tole, 0, 0, -.0062), mesh(plaque(LE, HE, RE, .0025, .0012, 4), vitre, 0, 0, .0068));
	/* Son dos, qu'on voit quand il se lève : une feuille de cuivre, l'écouteur, la nappe qui part vers la carte. */
	ecranG.push(mesh(plaque(LE - .09, .52, .012, .0012, .0004), M.cuivre, 0, .02, -.0084), mesh(plaque(.15, .03, .012, .01, .003), M.tole, 0, HE / 2 - .045, -.011), mesh(en(nappe([[.02, -.2], [.05, -.26], [.12, -.29], [.17, -.36]], .05), 0, 0, -.0092), M.orange), ...connecteur(.17, -.37, .06, .02, -.011));
	const encre = () => new THREE.MeshBasicMaterial({ color: '#050608', toneMapped: false }), oeilAvant = (x, y, r) => mesh(rondelle(r, .001, x, y, .0062), M.lentille);
	if (haut === 'ilot') ecranG.push(mesh(face(rond(.138, .0405, .0202, 14)), encre(), 0, HAUT - .034, .0056), oeilAvant(.044, HAUT - .034, .0088));
	if (haut === 'trou') ecranG.push(mesh(rondelle(.0125, .001, 0, HAUT - .026, .0054), M.creux), oeilAvant(0, HAUT - .026, .0072));
	/* L'encoche : 26,8 mm de large et 5,6 de haut sur un téléphone de 146,7 ; l'écouteur est au-dessus, dans le bord. */
	if (haut === 'encoche') ecranG.push(mesh(face(rond(.183, .042, [.003, .003, .0165, .0165], 12)), encre(), 0, HAUT - .0185, .0056), mesh(plaque(.052, .0052, .0026, .001, .0003), M.mat, 0, HE / 2 - BORD * .55, .0052), oeilAvant(-.056, HAUT - .017, .0072));

	/* === Le châssis : l'anneau de métal, ses lignes d'antenne, ses touches, ses trous, la tôle du milieu. === */
	const chassis = [], ARETE = .0034, arc = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Q; return [ARETE * (1 - Math.cos(a)), ARETE * (1 - Math.sin(a))]; }), PROFIL = [...arc.map(([d, z]) => [d, -E / 2 + z]), [.013, -E / 2], [.013, E / 2], ...arc.map(([d, z]) => [d, E / 2 - z]).reverse()];
	/* Une bande arrondie qui suit un contour, entier ou un morceau ; sortie : de combien elle dépasse. */
	const bande = (contour, ferme, sortie = 0) => {
		const N = contour.length, K = PROFIL.length, p = [], n = [], uv = [], ix = [];
		PROFIL.forEach(([d, z], j) => { const a = PROFIL[(j + K - 1) % K], b = PROFIL[(j + 1) % K], nd = b[1] - a[1], nz = b[0] - a[0], g = Math.hypot(nd, nz); contour.forEach((c, i) => { p.push(c.x - c.nx * (d - sortie), c.y - c.ny * (d - sortie), z + Math.sign(z) * sortie); n.push(c.nx * nd / g, c.ny * nd / g, nz / g); uv.push(i / N, j / K); }); });
		for (let j = 0; j < K; j += 1) for (let i = 0; i < (ferme ? N : N - 1); i += 1) { const a = j * N + i, b = j * N + (i + 1) % N, c = ((j + 1) % K) * N + i, d = ((j + 1) % K) * N + (i + 1) % N; ix.push(a, b, c, b, d, c); }
		return CabVolumes.volume(p, n, uv, ix);
	};
	/* Les lignes d'antenne : un morceau de la même bande, à fleur du métal. */
	const antenne = (x, y, nx, ny) => bande([-1, 1].map((s) => ({ x: x - s * ny * .0024, y: y + s * nx * .0024, nx, ny })), false, .0002);
	chassis.push(mesh(bande(rond(L, H, R, 40), true), M.coque), mesh(unir([antenne(L / 2, H / 2 - .115, 1, 0), antenne(-L / 2, H / 2 - .115, -1, 0), antenne(L / 2, .115 - H / 2, 1, 0), antenne(-L / 2, .115 - H / 2, -1, 0), antenne(.14, H / 2, 0, 1), antenne(-.14, -H / 2, 0, -1)]), M.antenne));
	const touche = (cote, y, l) => en(plaque(.0065, l, .0032, .02, .003, 4), cote * (L / 2 - .0008), y); chassis.push(mesh(unir([touche(1, .17, .12), touche(-1, .265, .042), touche(-1, .17, .075), touche(-1, .078, .075)]), M.bouton));
	/* Le bas : la prise, deux vis, les trous du haut-parleur et du micro. */
	const trous = [...[-.155, -.137, -.119, -.101, -.083].map((x) => [x, .0042]), ...[.083, .101, .119, .137, .155].map((x) => [x, .0042])]; chassis.push(mesh(unir(trous.map(([x, r]) => en(tour([[0, -.003], [r, -.003], [r, .003], [0, .003]], 20), x, -H / 2 + .0028, 0))), M.creux), mesh(en(plaque(.052, .017, .0084, .006, .001).rotateX(Q), 0, -H / 2 + .0028, 0), M.creux), mesh(en(plaque(.034, .0036, .0015, .007, .0006).rotateX(Q), 0, -H / 2 + .0032, 0), M.or), mesh(unir([-.046, .046].map((x) => en(tour([[0, -.003], [.005, -.003], [.005, .003], [0, .003]], 20), x, -H / 2 + .0028, 0))), M.acier));
	/* La tôle du milieu, ajourée, qui porte tout. */
	const creuse = percee(rond(L - .028, H - .028, coin(.014), 12), rond(.232, .48, .02, 6).map((c) => ({ ...c, x: c.x + .085, y: c.y - .118 })), .0022); chassis.push(mesh(creuse, M.tole, 0, 0, .008), ...vis([[-.2, .44], [.2, .44], [-.2, -.44], [.2, -.44], [-.205, .1], [-.205, -.2], [.205, .24]], .012));

	/* === La batterie. === */
	const batterie = [mesh(plaque(.222, .47, .02, .026, .006, 5), M.pile), mesh(plaque(.226, .02, .004, .02, .004), M.mat, 0, .235, 0), mesh(unir([-.06, 0, .06].map((x) => en(plaque(.032, .03, .003, .0012, .0004), x, -.247))), M.antenne), mesh(nappe([[-.06, .24], [-.062, .262], [-.09, .282], [-.13, .284]], .034), M.orange), ...connecteur(-.148, .284, .046, .016, .009)];

	/* === La carte : en équerre, ses blindages, ses puces. === */
	const carte = [mesh(plaque(.132, .74, .012, .006, .001), M.carte), mesh(plaque(.262, .086, .01, .006, .001), M.carte2, .189, .178),
		mesh(plaque(.112, .112, .006, .012, .002), M.puceA, -.002, .19, .009), mesh(plaque(.098, .13, .005, .01, .0016), M.puceB, 0, .046, .008),
		mesh(unir([en(plaque(.112, .1, .008, .013, .003), 0, .314), en(plaque(.108, .16, .008, .013, .003), 0, -.112), en(plaque(.12, .06, .007, .013, .003), .16, .184), en(plaque(.046, .046, .006, .011, .002), .262, .186)]), M.tole, 0, 0, .009),
		mesh(unir([[-.03, -.232, .032, .032], [.03, -.236, .04, .024], [-.028, -.284, .036, .05], [.034, -.29, .03, .044], [.302, .196, .02, .03], [.302, .158, .018, .022]].map(([x, y, l, h]) => en(plaque(l, h, .002, .008, .001), x, y))), M.mat, 0, 0, .007),
		...connecteur(.0, -.336, .07, .018), ...vis([[-.052, .355], [.054, .355], [-.052, -.355], [.054, -.355], [.082, .214], [.082, .142]], .006, .0075)];
	/* Les bords des blindages : une petite marche, comme emboutie. */
	carte.push(mesh(unir([en(plaque(.094, .082, .006, .002, .0008), 0, .314), en(plaque(.09, .142, .006, .002, .0008), 0, -.112), en(plaque(.102, .042, .006, .002, .0008), .16, .184)]), M.acier, 0, 0, .0162));

	/* === L'appareil photo : les objectifs, leur berceau, la nappe. === */
	const LD = L - .0066, HD = H - .0066, photo = [];
	/* Un point relevé au dos, dans notre repère : le dos se lit retourné. Sans relevé, une allure. Les petits ronds (sous .03) ne sont pas des objectifs, mais des capteurs. */
	const la = ([x, y, r]) => [L / 2 - x, H / 2 - y, r], bords = (c) => [Math.min(...c), Math.max(...c)], vrais = D?.yeux.map(la), gros = vrais?.filter((q) => q[2] >= .03);
	const milieu = (() => { if (!gros) return null; const [a, b] = bords(gros.map((q) => q[0])), [c, d] = bords(gros.map((q) => q[1])); return [(a + b) / 2, (c + d) / 2, 0, 0]; })();
	const [bx, by, bl, bh] = milieu ?? { bloc: yeux === 1 ? [.155, .4, .13, .13] : [.113, .355, .216, .23], colonne: [.168, .335, .1, .11 * yeux], barre: [0, .33, LD, .11] }[dessin];
	const PLACES = gros?.map(([x, y]) => [x - bx, y - by]) ?? { bloc: { 1: [[0, 0]], 2: [[.045, .052], [-.045, -.052]], 3: [[.05, .055], [.05, -.055], [-.052, 0]] }[yeux], colonne: Array.from({ length: yeux }, (_, i) => [0, ((yeux - 1) / 2 - i) * .108]), barre: Array.from({ length: yeux }, (_, i) => [.13 - i * .1, 0]) }[dessin];
	/* Une lentille : un profil bombé, du bord au centre, pour que sa face regarde dehors. */
	const bombe = (r, bas, creux, pas = 7) => Array.from({ length: pas + 1 }, (_, i) => { const a = (1 - i / pas) * Q; return [Math.sin(a) * r, bas + Math.cos(a) * creux]; }), verreObjectif = verre({ envMapIntensity: .3, roughness: .04 });
	const objectif = (x, y, z, sens, r = .042) => {
		const c = (g) => en(sens < 0 ? g.rotateX(-Q) : g.rotateX(Q), x, y, z);
		return [mesh(c(tour([[0, -.012], [r, -.012], [r, .006], [r * .96, .0095], [r * .86, .0095], [r * .82, .006], [r * .82, .002], [0, .002]], 44)), M.acier), mesh(c(tour([[r * .1, .0022], [r * .8, .0022], [r * .8, .004], [r * .55, .0036], [r * .52, .0024]], 44)), M.noir), mesh(c(tour(bombe(r * .5, .0024, .007), 36)), M.traite), mesh(c(tour(bombe(r * .22, .0082, .003), 28)), M.lentille), mesh(c(tour(bombe(r * .8, .0066, .0045), 44)), verreObjectif)];
	};
	const pl = .1 + 2 * Math.max(...PLACES.map((q) => Math.abs(q[0]))), ph = .1 + 2 * Math.max(...PLACES.map((q) => Math.abs(q[1])));
	photo.push(mesh(plaque(pl, ph, .016, .02, .004), M.mat), mesh(plaque(pl + .008, ph + .008, .018, .004, .001), M.tole, 0, 0, .012), ...vis([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([u, v]) => [u * (pl / 2 - .012), v * (ph / 2 - .012)]), .014, .007), ...PLACES.flatMap(([x, y]) => objectif(x, y, -.012, -1, .038)), mesh(nappe([[-pl / 2 + .01, .02], [-pl / 2 - .02, .03], [-pl / 2 - .05, .02], [-pl / 2 - .07, .024]], .036), M.orange), ...connecteur(-pl / 2 - .08, .024, .044), ...PLACES.map(([x, y]) => mesh(plaque(.066, .066, .012, .006, .002), M.puceB, x, y, .015)));

	/* === Le son : le haut-parleur du bas, le moteur de vibration. === */
	const son = [mesh(plaque(.168, .082, .012, .022, .005, 4), M.mat), mesh(plaque(.13, .05, .01, .003, .001), M.tole, 0, .004, .012), mesh(unir(Array.from({ length: 24 }, (_, i) => rondelle(.0026, .003, -.052 + (i % 8) * .0148, -.008 + Math.floor(i / 8) * .012, .0126))), M.creux), ...vis([[-.072, .03], [.072, .03], [-.072, -.03]], .012, .007)];
	/* === La prise de charge : son bloc, sa nappe, le micro. === */
	const charge = [mesh(plaque(.066, .058, .008, .02, .003), M.acier), mesh(en(plaque(.05, .016, .008, .012, .001).rotateX(Q), 0, -.026, 0), M.creux), mesh(nappe([[-.02, .02], [-.06, .034], [-.1, .02], [-.14, .03]], .03), M.orange), mesh(nappe([[.0, .026], [.02, .06], [.0, .1], [-.02, .14]], .034), M.orange), mesh(plaque(.1, .05, .008, .018, .004), M.tole, .1, .008, 0), ...vis([[.066, .024], [.134, .024], [-.026, .02]], .01, .0065), ...connecteur(-.022, .148, .044)];

	/* === Le dos : la vitre, le bloc des objectifs, l'éclair, et derrière, la bobine de la charge sans fil. === */
	const dos = [];
	dos.push(mesh(plaque(LD, HD, RE, .008, .003, 5), M.dos), mesh(plaque(LD, HD, RE, .0025, .0012, 4), vitreDos, 0, 0, -.0045));
	const eclair = (x, y, z) => mesh(en(tour([[0, 0], [.016, 0], [.0155, .002], [0, .0032]], 28).rotateX(-Q), x, y, z), M.eclair);
	if (D) {
		/* Une plaque du relevé : ses deux coins, son arrondi. */
		const zone = ([x, y, x2, y2, r], m, e, z) => { const l = Math.min(LD, x2 - x), h = y2 - y; return mesh(plaque(l, h, Math.min(r, l / 2 - .001, h / 2 - .001), e, Math.min(.0055, e / 2.2), 6), m, x2 - x > LD ? 0 : L / 2 - (x + x2) / 2, H / 2 - (y + y2) / 2, z); };
		const p = D.plateau, saut = p ? .007 : 0, dessus = -.0075 - saut, sorte = p?.[5];
		if (p) dos.push(zone(p, sorte === 'noir' ? M.noir : sorte ? std({ color: sorte, roughness: .28, metalness: .75 }) : M.bloc, .016, -.0068));
		if (D.panneau) dos.push(zone([.024, D.panneau, L - .024, .976, .05], std({ color: new THREE.Color(teinte).lerp(new THREE.Color('#ffffff'), .16), roughness: .42, metalness: .05 }), .0022, -.0062));
		if (D.pilule) dos.push(zone(D.pilule, M.noir, .006, dessus - .001));
		for (const [x, y, r] of vrais) dos.push(...(r >= .03 ? objectif(x, y, dessus - (D.pilule ? .003 : 0), -1, r) : [mesh(rondelle(r, .003, x, y, dessus - .0008), M.noir)]));
		const [ex, ey] = la(D.eclair), dedans = p && D.eclair[0] > p[0] && D.eclair[0] < p[2] && D.eclair[1] > p[1] && D.eclair[1] < p[3]; dos.push(eclair(ex, ey, dedans ? dessus : -.0056));
	} else {
		dos.push(...(dessin === 'colonne' ? [] : [mesh(plaque(bl, bh, dessin === 'barre' ? .012 : .062, .012, .0055, 6), M.bloc, bx, by, -.008)]), ...PLACES.flatMap(([x, y]) => objectif(bx + x, by + y, -.0135, -1, .044)));
		const [fx, fy] = { 1: [-.09, 0], 2: [-.05, .056], 3: [-.052, .066] }[yeux]; if (dessin === 'bloc') dos.push(eclair(bx + fx, by + fy, -.0136), mesh(en(tour([[0, 0], [.0036, 0], [.0036, .001], [0, .001]], 12).rotateX(-Q), bx + fx, by + fy - .032, -.0138), M.creux));
	}
	if (signe?.place) {
		const [part, y] = signe.place, l = part * L, t = new THREE.Texture(signe.image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
		M.signe = std({ map: t, transparent: true, roughness: .2, metalness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); CabSigne.encre(M.signe, teinte);
		dos.push(mesh(new THREE.PlaneGeometry(l, l * signe.image.height / signe.image.width).rotateY(Math.PI), M.signe, 0, (D?.signe ?? y) * H, D?.panneau ? -.0078 : -.0062));
	}
	/* La bobine : des tours de fil de cuivre ; autour, ses aimants. */
	const fil = []; for (let i = 0; i < 9; i += 1) { const r = .062 + i * .0094; for (let k = 0; k <= 6; k += 1) { const a = k / 6 * Math.PI; fil.push([r - Math.cos(a) * .0043, Math.sin(a) * .0024]); } }
	dos.push(mesh(plaque(LD - .05, .56, .02, .0016, .0005), M.mat, 0, -.06, .005), mesh(en(tour(fil, 90).rotateX(Q), 0, -.05, .006), M.cuivre), mesh(unir(Array.from({ length: 18 }, (_, i) => en(plaque(.044, .012, .002, .0036, .001, 2).rotateZ(i / 18 * 4 * Q + Q), Math.cos(i / 18 * 4 * Q) * .162, -.05 + Math.sin(i / 18 * 4 * Q) * .162, .0074))), M.acier), mesh(nappe([[.0, -.2], [.03, -.25], [.1, -.27], [.16, -.31]], .022), M.orange));

	/* --- Où chaque pièce vit, refermée ; et où elle va. --- */
	const tout = new THREE.Group(), pieces = {}, ajouter = (nom, liste, [x, y, z], ouvre, appui = [0, 0]) => { const groupe = new THREE.Group(); groupe.add(...liste); groupe.position.set(x, y, z); groupe.userData = { nom }; tout.add(groupe); pieces[nom] = { groupe, x, y, z, ouvre, appui, avance: 0, dx: 0, dy: 0 }; };
	/* Une pièce par étage, dans l'ordre où l'on démonte. L'appui de chacune est un coin que rien ne cache, à tous les angles où le téléphone tourne ; de haut en bas, les appuis gardent toujours cet ordre-là. */
	ajouter('ecran', ecranG, [0, 0, .0205], .95, [LE / 2 - .02, .02 - HE / 2]);
	ajouter('photo', photo, [bx, by, -.0035], .36, [pl / 2 - .02, ph > .3 ? -.08 : .02 - ph / 2]);
	ajouter('batterie', batterie, [.085, -.118, .0], .42, [.1, -.23]);
	ajouter('carte', carte, [-.147, .02, .001], .26, [.055, -.36]);
	ajouter('son', son, [-.12, -.405, .001], .18, [.075, -.035]);
	ajouter('charge', charge, [.02, -.438, .001], .09, [.14, -.02]);
	ajouter('chassis', chassis, [0, 0, 0], 0, [L / 2, .2]);
	ajouter('dos', dos, [0, 0, -.0205], -.42, [LD / 2 - .02, .02 - HD / 2]);
	/* Où le doigt la touche : des rectangles [x, y, large, haut], dans son repère. */
	const ZONES = { ecran: [[0, 0, LE, HE]], batterie: [[0, 0, .24, .5]], carte: [[0, 0, .15, .76], [.189, .178, .27, .1]], son: [[0, 0, .19, .11]], charge: [[.04, .02, .24, .12]], photo: [[0, 0, pl + .03, ph + .03]], chassis: [], dos: [[0, 0, LD, HD]] };
	for (const n in pieces) pieces[n].zones = ZONES[n];
	const doux = (t) => t * t * t * (t * (6 * t - 15) + 10), borner = (t) => Math.min(1, Math.max(0, t));
	return {
		tout, pieces, ecran, vitre, vitreDos, l: L, h: H, avant: E / 2, arriere: -E / 2, LE, HE, cadre: [BORD / LE, BORD / HE, 1 - 2 * BORD / LE, 1 - 2 * BORD / HE],
		habiller({ face: f, dos: d }) { ecran.map = f.image; vitre.normalMap = f.pentes; M.dos.normalMap = d.pentes; M.dos.emissiveMap = d.traits; M.dos.emissive.set('#a9b6c9'); },
		/* L'appui d'une pièce, dehors. */
		appui(nom, v) { const p = pieces[nom]; return tout.localToWorld(v.set(p.groupe.position.x + p.appui[0], p.groupe.position.y + p.appui[1], p.groupe.position.z)); },
		ouvrir(k) { for (const p of Object.values(pieces)) { const loin = Math.abs(p.ouvre), t = doux(borner(k * 1.4 - (.86 - loin) * .4)); p.groupe.position.set(p.x + p.dx, p.y + p.dy, p.z + p.ouvre * t + p.avance); } },
		teindre(c) { for (const m of ['coque', 'bouton']) M[m].color.copy(metal(c)); for (const m of ['dos', 'bloc']) M[m].color.set(c); if (M.signe) CabSigne.encre(M.signe, c); },
		matieres: M,
	};
};

/** Le signe d'une marque, chargé une fois : KoSigne(adresse, marque) rend { image, place }, ou rien. */
window.KoSigne = (() => {
	const lus = new Map();
	return (adresse, marque) => { const place = adresse && CabSigne.place(marque, 'telephone'); if (!place) return null; if (!lus.has(adresse)) lus.set(adresse, (async () => { const i = new Image(); i.src = adresse; await i.decode(); return i; })()); return lus.get(adresse).then((image) => ({ image, place }), () => null); };
})();
