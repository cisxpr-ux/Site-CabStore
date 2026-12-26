/*
 * Une feuille qui se plie en avion, comme en vrai : un papier rigide, coupé le long de ses plis, chaque morceau tourné autour d'eux.
 *   const p = CabPliage(long, large, coin);   long : du bas de la feuille au nez ; coin : [x, y, taille], le coin corné
 *   p.plier(etat)   { corne, ailes, bords, moitie, vol } : le coin (1 : ouvert), puis les quatre plis, en radians ; écrit p.points et p.normales
 *   p.lieux         la place de chaque point sur la feuille à plat, de 0 à 1 ; p.temps(k) : l'état du pliage à k, de 0 (la feuille) à 1 (l'avion)
 * Tous les plis partent du nez : une feuille à plat se découpe donc en rayons. x va vers le nez, y vers l'aile gauche, z vers nous. Les deux premiers plis passent derrière : le dessin reste sur les ailes.
 */
window.CabPliage = (long, large, coin) => {
	const D = Math.PI / 180, QUILLE = 8.5, RAYONS = [0, QUILLE, 22.5, 45 - QUILLE, 45, 45 + QUILLE, 67.5, 90 - QUILLE, 90].map((a) => a * D), NEZ = long / 2, FIN = Math.max(long, large) * .0016;
	/* Couper un morceau par une droite : on garde ce qui est du bon côté. */
	const couper = (poly, cote) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], u = cote(a), v = cote(b), r = []; if (u >= -1e-9) r.push(a); if ((u > 1e-9 && v < -1e-9) || (u < -1e-9 && v > 1e-9)) { const k = u / (u - v); r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } return r; });
	const [cx, cy, ct] = coin, sx = Math.sign(cx), sy = Math.sign(cy), corne = (p) => ct - (Math.abs(p[0] - cx) + Math.abs(p[1] - cy));
	const morceaux = [];
	for (const s of [-1, 1]) for (let k = 0; k < 8; k += 1) {
		/* Du bon côté d'un rayon : le signe de l'écart entre deux angles. */
		const cote = (a, sens) => (p) => sens * ((p[1] * s) * Math.cos(a) - (NEZ - p[0]) * Math.sin(a)), demi = [[NEZ, 0], [NEZ, s * large / 2], [-NEZ, s * large / 2], [-NEZ, 0]];
		const rayon = couper(couper(demi, cote(RAYONS[k], 1)), cote(RAYONS[k + 1], -1));
		for (const plie of [false, true]) { const p = couper(rayon, (q) => (plie ? 1 : -1) * corne(q)); if (p.length > 2) morceaux.push({ s, k, plie, p }); }
	}
	/* Des triangles, tous tournés vers nous à plat. */
	const sommets = morceaux.flatMap(({ s, k, plie, p }) => p.slice(2).flatMap((c, i) => { const t = [p[0], p[i + 1], c], aire = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]); return Math.abs(aire) < 1e-6 ? [] : (aire > 0 ? t : [t[0], t[2], t[1]]).map((q) => ({ s, k, plie, q })); }));
	const points = new Float32Array(sommets.length * 3), normales = new Float32Array(sommets.length * 3), lieux = new Float32Array(sommets.flatMap(({ q }) => [q[0] / long + .5, q[1] / large + .5]));
	/* Tourner autour d'un rayon : ce qui est au-delà passe derrière la feuille. */
	function tourner(p, s, a, angle) {
		const ux = -Math.cos(a), uy = s * Math.sin(a), nx = Math.sin(a), ny = s * Math.cos(a), x = p[0] - NEZ, l = x * ux + p[1] * uy, h = x * nx + p[1] * ny, c = Math.cos(angle), i = Math.sin(angle), h2 = h * c + p[2] * i;
		p[2] = p[2] * c - h * i; p[0] = NEZ + l * ux + h2 * nx; p[1] = l * uy + h2 * ny;
	}
	const R2 = Math.SQRT1_2, p = [0, 0, 0];
	function plier({ corne: ouvert, ailes, bords, moitie, vol }) {
		sommets.forEach(({ s, k, plie, q }, n) => {
			p[0] = q[0]; p[1] = q[1]; p[2] = 0;
			if (plie && ouvert < 1) { const h = corne(q) * R2, a = (1 - ouvert) * 174 * D, r = h - h * Math.cos(a); p[0] -= sx * r * R2; p[1] -= sy * r * R2; p[2] = h * Math.sin(a) + FIN * (1 - ouvert); }
			if (k > 3) { tourner(p, s, 45 * D, ailes); p[2] -= FIN * ailes / Math.PI; }
			if (k > 1 && k < 6) { tourner(p, s, 22.5 * D, bords); p[2] -= 3 * FIN * bords / Math.PI; }
			if (k === 1 || k === 2 || k === 5 || k === 6) tourner(p, s, QUILLE * D, vol);
			tourner(p, s, 0, -moitie);
			points.set(p, n * 3);
		});
		for (let i = 0; i < points.length; i += 9) {
			const a = points[i + 3] - points[i], b = points[i + 4] - points[i + 1], c = points[i + 5] - points[i + 2], d = points[i + 6] - points[i], e = points[i + 7] - points[i + 1], f = points[i + 8] - points[i + 2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, l = Math.hypot(x, y, z) || 1;
			for (let j = 0; j < 9; j += 3) { normales[i + j] = x / l; normales[i + j + 1] = y / l; normales[i + j + 2] = z / l; }
		}
	}
	/* Pli après pli : chacun commence quand le précédent est presque marqué. */
	const entre = (k, a, b) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
	const temps = (k) => { const moitie = 86 * D * entre(k, .57, .77); return { corne: entre(k, 0, .1), ailes: Math.PI * entre(k, .08, .34), bords: Math.PI * entre(k, .33, .58), moitie, vol: (moitie - 9 * D) * entre(k, .75, .96) }; };
	return { points, normales, lieux, plier, temps, entre, nombre: sommets.length };
};
