/*
 * La terre : une boule de rayon 1, son relief, et le chemin qui en fait le tour.
 * Le chemin est un grand cercle un peu penché sur l'axe z : ce qui y roule va toujours tout droit. t : la longitude autour de z ; u : l'écart à l'équateur. Trois ponts rouges enjambent trois ravins ; entre eux, un sentier.
 *   lieu(t, u, h) · repere(t, d, h)   un point à la hauteur h ; une matrice posée sur le chemin, d à côté : x avance, y vers le ciel
 *   route(t) · tablier(t) · pont(t)   où passe le chemin, sa hauteur, et de 0 à 1 si l'on est sur un pont
 *   sol(s) · cap                      le rayon du chemin après un arc s ; la matrice de son plan, x devant, y vers le ciel, au départ de l'arc
 *   hauteur(dir)                      le sol dans cette direction ; vide(dir) : l'écart au chemin, en radians
 */
window.CabRelief = (() => {
	const { fbm, crete, maille } = CabEncre, V = THREE.Vector3, PI = Math.PI;
	const borner = (x) => Math.min(1, Math.max(0, x)), doux = (a, b, x) => { const k = borner((x - a) / (b - a)); return k * k * (3 - 2 * k); };
	const PONTS = [[.15, .62], [2.3, .55], [4.3, .64]], LARGE = .172, JARDIN = .4;
	const PENCHE = .17, NOEUD = -1.1, route = (t) => Math.atan(Math.tan(PENCHE) * Math.sin(t - NOEUD));
	const pont = (t) => Math.max(...PONTS.map(([c, l]) => { const d = Math.abs(((t - c + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) / l; return d < 1 ? Math.cos(d * PI / 2) ** 2 : 0; }));
	const tablier = (t) => .055 + .075 * pont(t);
	const lieu = (t, u, h) => new V(Math.sin(t) * Math.cos(u), Math.cos(t) * Math.cos(u), Math.sin(u)).multiplyScalar(1 + h);
	function repere(t, d = 0, h = tablier(t)) {
		const o = new THREE.Object3D(), p = lieu(t, route(t), h), x = lieu(t + .01, route(t + .01), tablier(t + .01)).sub(lieu(t - .01, route(t - .01), tablier(t - .01))).normalize(), y = p.clone().normalize(), z = x.clone().cross(y).normalize();
		o.matrix.makeBasis(x, z.clone().cross(x), z).setPosition(p.addScaledVector(z, d));
		return o.matrix;
	}
	const depart = lieu(NOEUD, 0, 0), quart = lieu(NOEUD + PI / 2, PENCHE, 0), cap = new THREE.Object3D().matrix.makeBasis(quart, depart, quart.clone().cross(depart));
	const sol = (s) => 1 + tablier(Math.atan2(depart.x * Math.cos(s) + quart.x * Math.sin(s), depart.y * Math.cos(s) + quart.y * Math.sin(s)));
	const vide = (p) => Math.abs(Math.asin(p.z) - route(Math.atan2(p.x, p.y)));
	/* Le jardin de sable, au milieu de la face qu'on voit : plat, il laisse respirer le reste. */
	const jardin = (p) => Math.acos(Math.max(-1, Math.min(1, p.z)));
	function hauteur(p) {
		const t = Math.atan2(p.x, p.y), w = fbm(p.x * 2 + 9, p.y * 2, p.z * 2, 2) * .5, masse = doux(.44, .66, fbm(p.x * 1.7 + 3, p.y * 1.7 + 8, p.z * 1.7, 2));
		let h = .012 + .07 * fbm(p.x * 5, p.y * 5, p.z * 5, 3) + (.08 + .24 * masse) * crete(p.x * 2.6 + w, p.y * 2.6 + w, p.z * 2.6 + w, 5) ** 1.5;
		h = h * doux(JARDIN - .03, JARDIN + .2, jardin(p)) + .012 * (1 - doux(JARDIN - .03, JARDIN + .1, jardin(p)));
		const k = pont(t), bord = tablier(t) - .012 - .17 * doux(0, .35, k);
		return h + (bord + .02 * fbm(p.x * 9, p.y * 9, p.z * 9, 2) * k - h) * (1 - doux(LARGE + .01 + .05 * k, LARGE + .13 + .16 * k, vide(p)));
	}
	/* Une boule aux triangles égaux : l'icosaèdre, coupé n fois. */
	function boule(n) {
		const q = (1 + Math.sqrt(5)) / 2, p = [[-1, q, 0], [1, q, 0], [-1, -q, 0], [1, -q, 0], [0, -1, q], [0, 1, q], [0, -1, -q], [0, 1, -q], [q, 0, -1], [q, 0, 1], [-q, 0, -1], [-q, 0, 1]].map((a) => new V(...a).normalize());
		let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
		for (let i = 0; i < n; i += 1) {
			const vus = new Map(), g = [], milieu = (a, b) => { const c = a < b ? a * 1e6 + b : b * 1e6 + a; if (!vus.has(c)) { vus.set(c, p.length); p.push(p[a].clone().add(p[b]).normalize()); } return vus.get(c); };
			for (let k = 0; k < f.length; k += 3) { const [a, b, c] = [f[k], f[k + 1], f[k + 2]], d = milieu(a, b), e = milieu(b, c), h = milieu(c, a); g.push(a, d, h, b, e, d, c, h, e, d, e, h); }
			f = g;
		}
		return { p, f };
	}
	function terre(finesse) {
		const { p, f } = boule(finesse), pos = new Float32Array(p.length * 3), c = new Float32Array(p.length * 3), hauts = p.map(hauteur);
		p.forEach((d, i) => pos.set([d.x * (1 + hauts[i]), d.y * (1 + hauts[i]), d.z * (1 + hauts[i])], i * 3));
		const g = maille(pos, c, f), n = g.attributes.normal, teintes = g.attributes.color;
		/* La pente dit la teinte : à plat, le papier ; raide, la pierre. Dans le jardin, le râteau trace ses cercles autour des rochers. */
		p.forEach((d, i) => {
			const pente = 1 - (n.getX(i) * d.x + n.getY(i) * d.y + n.getZ(i) * d.z), roche = doux(.04, .34, pente), k = .97 - .52 * roche - .1 * doux(.12, .3, hauts[i]);
			teintes.setXYZ(i, k, k * .955, k * .87);
		});
		return g;
	}
	return { LARGE, JARDIN, sol, cap, route, tablier, pont, lieu, repere, vide, jardin, hauteur, terre, doux };
})();
