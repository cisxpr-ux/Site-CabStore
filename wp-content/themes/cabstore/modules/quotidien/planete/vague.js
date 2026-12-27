/*
 * Une vague du logo de SEA (le symbole « vagues », deux fois la même, l'une sous l'autre), en bande de papier : à plat, une bande droite ; levée, la vague, exacte. Le même langage que pliage.js (cahier), pour que la même lumière la trace et la forme.
 *   const p = CabVague()      large de 1, son milieu à l'origine : { plier(k, phase), points, normales, papier, bords, bords2, plis, nombre } ; k : de la bande à la vague ; phase : une fois levée, elle continue d'onduler
 *   CabVague.point(k, phase)  un point de la vague levée, k de 0 à 1 sur sa longueur : [x, y, z], puis son angle
 *   CabVague.ligne · .trait · .ecart      le tracé, son épaisseur et la distance d'une vague à l'autre, à la même échelle
 */
window.CabVague = (() => {
	/* Le tracé du logo, dans son cadre de 16 : 1,35 de trait, 4,6 d'une vague à l'autre. */
	const C = [[1.5, 6.2], [2.8, 6.2, 3.4, 4.5, 4.75, 4.5], [6.1, 4.5, 6.7, 6.2, 8, 6.2], [9.3, 6.2, 9.9, 4.5, 11.25, 4.5], [12.6, 4.5, 13.2, 6.2, 14.5, 6.2]], E = 13 + 1.35, PAS = 9;
	const ligne = []; let [x, y] = C[0];
	for (const [a, b, c, d, e, f] of C.slice(1)) { for (let i = ligne.length ? 1 : 0; i <= PAS; i += 1) { const t = i / PAS, q = 1 - t; ligne.push([(q ** 3 * x + 3 * q * q * t * a + 3 * q * t * t * c + t ** 3 * e - 8) / E, (5.35 - (q ** 3 * y + 3 * q * q * t * b + 3 * q * t * t * d + t ** 3 * f)) / E]); } [x, y] = [e, f]; }
	const N = ligne.length - 1, R = 1.35 / E / 2, BOUT = 6, arcs = [0]; for (let i = 1; i <= N; i += 1) arcs.push(arcs[i - 1] + Math.hypot(ligne[i][0] - ligne[i - 1][0], ligne[i][1] - ligne[i - 1][1]));
	const L = arcs[N];
	/* Un point de la bande : s, où l'on est sur sa longueur ; h, à côté de son milieu. */
	function place(s, h, k, phase) {
		const u = Math.min(L, Math.max(0, s)); let i = 1; while (i < N && arcs[i] < u) i += 1;
		const t = (u - arcs[i - 1]) / (arcs[i] - arcs[i - 1]), [a, b] = [ligne[i - 1], ligne[i]], g = [ligne[Math.max(0, i - 2)], ligne[Math.min(N, i + 1)]], px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
		let dx = (b[0] - a[0]) + (g[1][0] - g[0][0]) * .5, dy = (b[1] - a[1]) + (g[1][1] - g[0][1]) * .5; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
		const o = s - u, vx = px + dx * o - dy * h, vy = py + dy * o + dx * h, plat = s - L / 2, vit = Math.sin(px * 11 - phase) * .012 * k;
		/* Le relief : une crête vient vers nous, un creux s'éloigne ; chaque pan prend sa lumière. En se levant, elle passe par-dessus sa place, puis s'y pose. */
		return [plat + (vx - plat) * k, h + (vy - h) * k + vit, (py * .9 + h * .5) * k + .16 * Math.sin(k * Math.PI) * Math.sin(s / L * Math.PI * 4)];
	}
	const CabVague = () => {
		/* Les pans de la bande, puis ses deux bouts ronds. Un pli tous les quarts d'onde ; les autres coupes ne se voient pas. */
		const pans = []; for (let i = 0; i < N; i += 1) pans.push({ q: [[arcs[i], -R], [arcs[i + 1], -R], [arcs[i + 1], R], [arcs[i], R]], vus: [true, i + 1 < N && !((i + 1) % PAS), true, i > 0 && !(i % PAS)] });
		for (const [s, c] of [[0, -1], [L, 1]]) for (let i = 0; i < BOUT; i += 1) { const p = (j) => { const w = (j / BOUT - .5) * Math.PI; return [s + c * Math.cos(w) * R, Math.sin(w) * R]; }; pans.push({ q: [[s, 0], p(i), p(i + 1), p(i + 1)], vus: [false, true, false, false] }); }
		const T = pans.length * 6, points = new Float32Array(T * 3), normales = new Float32Array(T * 3), papier = new Float32Array(T * 2), bords = new Float32Array(T * 4), bords2 = new Float32Array(T * 4).fill(9), ORDRE = [0, 1, 2, 0, 2, 3], plis = [];
		pans.forEach(({ q, vus }, i) => {
			ORDRE.forEach((n, m) => { const o = i * 6 + m, a = q[n]; papier.set([a[0] - L / 2, a[1]], o * 2); for (let e = 0; e < 4; e += 1) { const [u, v] = [q[e], q[(e + 1) % 4]]; bords[o * 4 + e] = vus[e] ? Math.abs((v[0] - u[0]) * (a[1] - u[1]) - (v[1] - u[1]) * (a[0] - u[0])) / Math.hypot(v[0] - u[0], v[1] - u[1]) : 9; } });
			vus.forEach((vu, e) => { if (vu) { const [u, v] = [q[e], q[(e + 1) % 4]]; plis.push([u[0] - L / 2, u[1], v[0] - L / 2, v[1], e !== 1 && e !== 3 || i >= N]); } });
		});
		function plier(k, phase = 0) {
			const moins = (a, b) => a.map((v, j) => v - b[j]);
			pans.forEach(({ q }, i) => {
				const v = q.map(([s, h]) => place(s, h, k, phase)), a = moins(v[1], v[0]), b = moins(v[2], v[0]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1;
				ORDRE.forEach((s, m) => { points.set(v[s], (i * 6 + m) * 3); normales.set(n.map((c) => c / l), (i * 6 + m) * 3); });
			});
			return p;
		}
		const p = { points, normales, papier, bords, bords2, plis, nombre: T, plier };
		return plier(1);
	};
	const point = (k, phase) => { const s = k * L, a = place(s, 0, 1, phase), b = place(s - .01, 0, 1, phase), c = place(s + .01, 0, 1, phase); return [...a, Math.atan2(c[1] - b[1], c[0] - b[0])]; };
	return Object.assign(CabVague, { point, ligne, trait: R * 2, ecart: 4.6 / E });
})();
