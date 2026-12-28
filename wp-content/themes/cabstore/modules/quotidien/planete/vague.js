/*
 * Une vague du logo de SEA (le symbole « vagues », deux fois la même, l'une sous l'autre) : son tracé exact, qui ondule.
 *   CabVague.point(k, phase)      un point de la vague, k de 0 à 1 sur sa longueur : [x, y, z], puis son angle ; elle est large de 1, son milieu à l'origine
 *   CabVague.trait · .ecart       l'épaisseur du trait et la distance d'une vague à l'autre, à la même échelle
 */
window.CabVague = (() => {
	/* Le tracé du logo, dans son cadre de 16 : 1,35 de trait, 4,6 d'une vague à l'autre. */
	const C = [[1.5, 6.2], [2.8, 6.2, 3.4, 4.5, 4.75, 4.5], [6.1, 4.5, 6.7, 6.2, 8, 6.2], [9.3, 6.2, 9.9, 4.5, 11.25, 4.5], [12.6, 4.5, 13.2, 6.2, 14.5, 6.2]], E = 13 + 1.35, PAS = 9;
	const ligne = []; let [x, y] = C[0];
	for (const [a, b, c, d, e, f] of C.slice(1)) { for (let i = ligne.length ? 1 : 0; i <= PAS; i += 1) { const t = i / PAS, q = 1 - t; ligne.push([(q ** 3 * x + 3 * q * q * t * a + 3 * q * t * t * c + t ** 3 * e - 8) / E, (5.35 - (q ** 3 * y + 3 * q * q * t * b + 3 * q * t * t * d + t ** 3 * f)) / E]); } [x, y] = [e, f]; }
	const N = ligne.length - 1, R = 1.35 / E / 2, arcs = [0]; for (let i = 1; i <= N; i += 1) arcs.push(arcs[i - 1] + Math.hypot(ligne[i][0] - ligne[i - 1][0], ligne[i][1] - ligne[i - 1][1]));
	const L = arcs[N];
	/* Un point du tracé, à la distance s de son début. Le relief : une crête vient vers nous, un creux s'éloigne. */
	function place(s, phase) {
		const u = Math.min(L, Math.max(0, s)); let i = 1; while (i < N && arcs[i] < u) i += 1;
		const t = (u - arcs[i - 1]) / (arcs[i] - arcs[i - 1]), [a, b] = [ligne[i - 1], ligne[i]], g = [ligne[Math.max(0, i - 2)], ligne[Math.min(N, i + 1)]], px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
		let dx = (b[0] - a[0]) + (g[1][0] - g[0][0]) * .5, dy = (b[1] - a[1]) + (g[1][1] - g[0][1]) * .5; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
		return [px + dx * (s - u), py + dy * (s - u) + Math.sin(px * 11 - phase) * .012, py * .9];
	}
	const point = (k, phase) => { const s = k * L, b = place(s - .01, phase), c = place(s + .01, phase); return [...place(s, phase), Math.atan2(c[1] - b[1], c[0] - b[0])]; };
	return { point, trait: R * 2, ecart: 4.6 / E };
})();
