/*
 * Le carton, en vrai volume (three.js) : une boîte cloche aux angles arrondis, comme celle d'un téléphone. Une unité = un pixel de la page, l'origine au milieu du dessus du fond.
 *   const c = CabCarton({ s, teinte })      s : son échelle
 *     c.tout       le groupe à poser dans la scène       c.couvercle   celui du dessus, à lever et à poser (sa place fermée : y = 0)
 *     c.bande      0 à 1 : la bande de kraft qui le ferme, du dessus vers les deux bords
 *     c.feuilles   [{ mesh, courber(k) }]                c.habiller({ kraft, tranche, matiere, marque })   ses images
 * L'image d'un rayon habille les six faces d'un seul dessin (outils/cartons.py, 1020 x 320) : le dessus et le dessous côte à côte, le tour dessous. Dedans, le kraft ; sur la coupe, l'onde du carton.
 */
window.CabCarton = ({ s = 1, teinte = '#ffffff' } = {}) => {
	const { volume, rond } = CabVolumes, L = 300 * s, H = 104 * s, P = 208 * s, E = 4 * s, JEU = 1.6 * s, BORD = 46 * s, R = 9 * s, Q = Math.PI / 2;
	const M = (plus) => new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0, envMapIntensity: 0, ...plus });
	const dehors = M(), dedans = M(), coupe = M({ roughness: .95 }), dos = M(), papier = M({ color: teinte, side: THREE.DoubleSide, roughness: .7 }), bande = M({ roughness: .75 });

	/* Le tour d'une boîte, ouvert au coin arrière gauche : c'est là que l'image du tour commence et finit. Chaque point sait où il est sur l'image (u). */
	function tour(l, p, r) {
		const c = rond(l, p, r, 10), d = 15, suite = [...c.slice(d), ...c.slice(0, d + 1)];
		return suite.map(({ x, y, nx, ny }, i) => {
			const a = x / l + .5, b = .5 - y / p, bout = i < 4 ? 'gauche' : i > suite.length - 4 ? 'arriere' : Math.abs(nx) > Math.abs(ny) ? (nx < 0 ? 'gauche' : 'droite') : ny < 0 ? 'avant' : 'arriere';
			return { x, z: -y, nx, nz: -ny, u: { gauche: 2 + b * 208, avant: 210 + a * 300, droite: 510 + (1 - b) * 208, arriere: 718 + (1 - a) * 300 }[bout], a, b };
		});
	}
	/* Un profil tourné le long du tour : [retrait, hauteur, normale du tour, normale du haut, v de l'image]. */
	function gaine(t, profil, uv) {
		const p = [], n = [], uvs = [], index = [], N = t.length;
		profil.forEach(([d, y, k, h, v]) => t.forEach((c) => { p.push(c.x - c.nx * d, y, c.z - c.nz * d); n.push(c.nx * k, h, c.nz * k); uvs.push(...uv(c, v)); }));
		for (let j = 0; j < profil.length - 1; j += 1) for (let i = 0; i < N - 1; i += 1) { const a = j * N + i; index.push(a, a + 1, a + N, a + 1, a + 1 + N, a + N); }
		return volume(p, n, uvs, index);
	}
	/* Un fond plat, à la hauteur y, rentré de d. */
	function plat(t, d, y, haut, uv) {
		const pts = t.slice(0, -1).map((c) => [c.x - c.nx * d, c.z - c.nz * d, c]), index = [...new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)))).index.array];
		return volume(pts.flatMap(([x, z]) => [x, y, z]), pts.flatMap(() => [0, haut, 0]), pts.flatMap(([, , c]) => uv(c)), index);
	}
	const image = (x, y) => [x / 1020, 1 - y / 320], cote = (c, v) => image(c.u, v), kraft = (c, v) => [c.u / 300, v / 208], rogne = (v) => Math.max(.006, Math.min(.994, v));
	/* L'arrondi d'une arête, de son rayon b : du plat (0) au tour (1). */
	const arete = (b, y, sens, v) => Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Q; return [b * (1 - Math.sin(a)), y - sens * b * (1 - Math.cos(a)), Math.sin(a), sens * Math.cos(a), v + sens * b / s * (1 - Math.cos(a)) * .6]; });

	const tout = new THREE.Group(), couvercle = new THREE.Group(), poser = (g, m, ou = tout) => { const x = new THREE.Mesh(g, m); ou.add(x); return x; };
	/* Le bas : dessous, tour, lèvre, dedans. De y = -H à 0. */
	{
		const t = tour(L, P, R), b = 5 * s, l = E / 2;
		poser(plat(t, b, -H, -1, (c) => image(306 + rogne(c.a) * 300, 2 + rogne(c.b) * 208)), dehors);
		poser(gaine(t, [...arete(b, -H, -1, 318), [0, -l, 1, 0, 219]], cote), dehors);
		poser(gaine(t, Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [l * (1 - Math.cos(a)), -l + l * Math.sin(a), Math.cos(a), Math.sin(a), i / 6]; }), (c, v) => [c.u / 22, v]), coupe);
		poser(gaine(t, [[E, -l, -1, 0, 0], [E, -H + E, -1, 0, 104]], kraft), dedans);
		poser(plat(t, E, -H + E, 1, (c) => [c.a, c.b * .7]), dos);
	}
	/* La cloche : un peu plus large, elle coiffe la boîte. Son dessus dépasse d'une épaisseur. */
	{
		const t = tour(L + 2 * (E + JEU), P + 2 * (E + JEU), R + 3 * s), b = 6 * s, haut = E + JEU, l = E / 2, bas = haut - BORD;
		poser(plat(t, b, haut, 1, (c) => image(2 + rogne(c.a) * 300, 2 + rogne(c.b) * 208)), dehors, couvercle);
		poser(gaine(t, [...arete(b, haut, 1, 215), [0, bas + l, 1, 0, 215 + BORD / s]], cote), dehors, couvercle);
		poser(gaine(t, Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [l * (1 - Math.cos(a)), bas + l - l * Math.sin(a), Math.cos(a), -Math.sin(a), i / 6]; }), (c, v) => [c.u / 22, v]), coupe, couvercle);
		poser(gaine(t, [[E, bas + l, -1, 0, 0], [E, haut - E, -1, 0, BORD / s]], kraft), dedans, couvercle);
		poser(plat(t, E, haut - E, -1, (c) => [c.a, c.b * .7]), dos, couvercle);
	}
	tout.add(couvercle);

	/* La bande : du milieu du dessus vers l'avant et vers l'arrière, en suivant l'arrondi. */
	const larg = 76 * s, loin = P / 2 + E + JEU + .7 * s, sommet = E + JEU + .7 * s, rb = 6.7 * s, chemin = [];
	for (let i = 0; i <= 6; i += 1) chemin.push([i / 6 * (loin - rb), sommet, 0, 1]);
	for (let i = 1; i <= 8; i += 1) { const a = i / 8 * Q; chemin.push([loin - rb + rb * Math.sin(a), sommet - rb + rb * Math.cos(a), Math.sin(a), Math.cos(a)]); }
	for (let i = 1; i <= 10; i += 1) chemin.push([loin, sommet - rb - i / 10 * (H + sommet - rb - 10 * s), 1, 0]);
	const longs = [0]; for (let i = 1; i < chemin.length; i += 1) longs.push(longs[i - 1] + Math.hypot(chemin[i][0] - chemin[i - 1][0], chemin[i][1] - chemin[i - 1][1]));
	const demi = longs.at(-1), rubans = [1, -1].map((sens) => {
		const p = [], n = [], uv = [], index = [];
		chemin.forEach(([z, y, nz, ny], i) => { for (const c of [-1, 1]) { p.push(c * larg / 2, y, sens * z); n.push(0, ny, sens * nz); uv.push(c / 2 + .5, .5 - sens * longs[i] / demi / 2); } if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
		return poser(volume(p, n, uv, index), bande);
	});
	const fermer = (k) => rubans.forEach((r) => { r.visible = k > 0; r.geometry.setDrawRange(0, Math.round(k * (chemin.length - 1)) * 6); });
	fermer(0);

	/* Une feuille de soie : ses bords traînent quand elle tombe, puis s'aplatissent ; elle garde ses froissures. */
	const feuilles = [0, 1, 2].map((rang) => {
		const l = L * .93, p = P * .92, g = new THREE.PlaneGeometry(l, p, 26, 16).rotateX(-Q), pos = g.attributes.position, plis = [], m = new THREE.Mesh(g, papier);
		for (let i = 0; i < pos.count; i += 1) { const x = pos.getX(i), z = pos.getZ(i); plis.push((Math.sin(x * .061 / s + rang * 2.1 + z * .021 / s) * Math.sin(z * .078 / s + rang * 1.7) + Math.sin(x * .13 / s - z * .11 / s + rang) * .45) * 1.5 * s); }
		const courber = (k) => { for (let i = 0; i < pos.count; i += 1) { const a = pos.getX(i) / l * 2, b = pos.getZ(i) / p * 2; pos.setY(i, plis[i] * (1 + k * 1.4) + k * s * (34 * a * a + 14 * b * b + 9 * Math.sin(a * 4 + rang * 2))); } pos.needsUpdate = true; g.computeVertexNormals(); };
		courber(0); m.visible = false; tout.add(m);
		return { mesh: m, courber };
	});

	/* Ses images, déjà chargées. */
	const texture = (i, repete) => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
	function habiller({ kraft: k, tranche, matiere, marque }) {
		const grain = texture(k, true); grain.colorSpace = '';
		dedans.map = dos.map = texture(k, true); coupe.map = texture(tranche, true); bande.map = texture(marque);
		if (matiere) dehors.map = texture(matiere); else { dehors.map = texture(k, true); dehors.map.repeat.set(1020 / 300, 320 / 208); }
		for (const m of [dedans, dos, dehors]) { m.bumpMap = grain; m.bumpScale = .7; }
		[dehors, dedans, coupe, dos, bande].forEach((m) => { m.needsUpdate = true; });
	}
	return { tout, couvercle, feuilles, fermer, habiller, L, H, P, E, demi, larg };
};
