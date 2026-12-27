/*
 * Le chemin d'une vraie gomme : elle va au trait le plus proche, le suit d'un bout à l'autre en petits allers-retours, puis passe au suivant par le plus court.
 *   const c = CabGomme(traits, depart, large)      traits : des suites de points, en pixels ; depart : où elle est ; large : sa largeur, ce qu'elle efface d'un passage ; null s'il n'y a rien à gommer
 *   c.duree                                        en secondes, quatre au plus : un long dessin la fait aller plus vite, jamais sauter un trait
 *   c.a(t) → { x, y, cap, pose, passe }            sa pointe et son cap à cet instant ; pose : 0 levée, 1 sur la feuille ; passe : où elle en est sur ce qu'elle a fini d'effacer
 *   c.points ; c.ruptures                          la ligne qu'elle nettoie, et les endroits où elle se lève
 *   CabGomme.enlever(traits, points, rayon)        ce qui reste des traits, une fois enlevé ce qui est à moins de rayon de ces points
 */
window.CabGomme = (traits, depart, large) => {
	const PAS = 3, loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), melange = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], tour = (a) => Math.atan2(Math.sin(a), Math.cos(a));
	const DUREE = 3.9, LEVER = .13;
	/* Des points réguliers : le chemin se parcourt alors au pas. */
	const semer = (q) => { const r = [q[0]]; let reste = PAS; for (let i = 1; i < q.length; i += 1) { let a = q[i - 1]; const b = q[i]; let d = loin(a, b); while (d >= reste) { a = melange(a, b, reste / d); r.push(a); d = loin(a, b); reste = PAS; } reste -= d; } if (q.length > 1) r.push(q.at(-1)); return r; };
	let reste = traits.map(semer), ici = depart;
	const suite = [];
	while (reste.length) {
		/* Le plus proche, par un de ses bouts ; une boucle fermée se prend où l'on arrive. */
		let mieux = null;
		reste.forEach((q, i) => {
			if (q.length > 8 && loin(q[0], q.at(-1)) < large * .5) { let n = 0; q.forEach((x, j) => { if (loin(x, ici) < loin(q[n], ici)) n = j; }); const d = loin(q[n], ici); if (!mieux || d < mieux.d) mieux = { d, i, q: [...q.slice(n), ...q.slice(0, n + 1)] }; return; }
			for (const s of [q, [...q].reverse()]) { const d = loin(s[0], ici); if (!mieux || d < mieux.d) mieux = { d, i, q: s }; }
		});
		reste.splice(mieux.i, 1);
		suite.push(mieux.q); ici = mieux.q.at(-1);
		/* Ce qu'elle couvre en passant n'est plus à faire. */
		reste = CabGomme.enlever(reste, mieux.q, large * .36);
	}
	if (!suite.length) return null;
	/* Chaque pas a son poids : une courbe se prend plus lentement qu'une ligne droite. */
	const points = [], poids = [0], ruptures = [];
	let voyage = 0;
	suite.forEach((q, i) => {
		const d = i ? loin(points.at(-1), q[0]) : 0;
		if (i && d > large * .6) { ruptures.push({ apres: points.length - 1, d }); voyage += LEVER + d / 2200; }
		const base = points.length;
		q.forEach((x, j) => {
			const a = q[Math.max(0, j - 4)], b = q[Math.min(q.length - 1, j + 4)], vire = j && j < q.length - 1 ? Math.abs(tour(Math.atan2(b[1] - x[1], b[0] - x[0]) - Math.atan2(x[1] - a[1], x[0] - a[0]))) : 0;
			points.push(x); if (base + j) poids.push(poids.at(-1) + (j ? loin(x, q[j - 1]) : ruptures.at(-1)?.apres === base - 1 ? 0 : d) * (1 + 1.5 * Math.min(1, vire)));
		});
	});
	const total = poids.at(-1), POSER = .42, FIN = .12, libre = DUREE - POSER - FIN, serre = Math.min(1, libre * .45 / Math.max(voyage, .001)), frotte = Math.min(libre - voyage * serre, .3 + total / 430);
	const temps = [{ de: 0, a: 0, t: POSER }];
	let t = POSER, w = 0;
	for (const r of [...ruptures, { apres: points.length - 1, d: 0 }]) { const v = poids[r.apres], d = total ? frotte * (v - w) / total : frotte; temps.push({ sur: [w, v], t, d }); t += d; w = v; if (r.d) { const l = (LEVER + r.d / 2200) * serre; temps.push({ saut: r.apres, t, d: l }); t += l; } }
	const duree = t + FIN, bras = large * .62;
	const rang = (v) => { let a = 0, b = poids.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (poids[m] <= v) a = m; else b = m; } return { i: a, k: poids[b] > poids[a] ? Math.min(1, (v - poids[a]) / (poids[b] - poids[a])) : 0 }; };
	const sur = (i) => { const n = Math.max(0, Math.min(points.length - 1, i)), a = Math.floor(n), b = Math.min(points.length - 1, a + 1); return melange(points[a], points[b], n - a); };
	const cap = (i, bas, haut) => { const a = sur(Math.max(bas, i - 5)), b = sur(Math.min(haut, i + 5)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
	return {
		duree, points, ruptures,
		a(quand) {
			if (quand < POSER) { const k = quand / POSER, d = k * k * (3 - 2 * k), [x, y] = melange(depart, points[0], d); return { x, y, cap: cap(0, 0, 9), pose: k > .96 ? 1 : 0, haut: Math.sin(Math.PI * k), passe: -1 }; }
			const m = temps.findLast((q) => q.t <= quand && !('de' in q)) ?? temps[1];
			if ('saut' in m) { const k = Math.min(1, (quand - m.t) / m.d), d = k * k * (3 - 2 * k), [x, y] = melange(points[m.saut], points[m.saut + 1], d); return { x, y, cap: cap(m.saut + 1, m.saut + 1, m.saut + 9), pose: 0, haut: Math.sin(Math.PI * k), passe: m.saut }; }
			const k = m.d ? Math.min(1, (quand - m.t) / m.d) : 1, { i, k: f } = rang(m.sur[0] + (m.sur[1] - m.sur[0]) * k), bas = rang(m.sur[0]).i, debut = bas && ruptures.some((r) => r.apres === bas) ? bas + 1 : bas, fin = rang(m.sur[1]).i + 1;
			/* L'aller-retour : elle devance, revient sur ce qu'elle vient de faire, et tremble un peu de côté. */
			const phase = quand * 2 * Math.PI * 6.8, ample = Math.max(0, Math.min(1, (quand - m.t) / .1, (m.t + m.d - quand) / .08)), la = Math.max(debut, Math.min(fin, i + f + Math.sin(phase) * ample * bras / PAS)), c = cap(i + f, debut, fin), [x, y] = sur(la), cote = Math.cos(phase * .5) * large * .1;
			return { x: x - Math.sin(c) * cote, y: y + Math.cos(c) * cote, cap: c, pose: 1, haut: 0, passe: k === 1 ? fin : Math.max(debut, i + f - bras / PAS) };
		},
	};
};
CabGomme.enlever = (traits, points, rayon) => {
	const C = Math.max(4, rayon), cases = new Map();
	for (const [x, y] of points) { const c = `${Math.floor(x / C)},${Math.floor(y / C)}`; (cases.get(c) ?? cases.set(c, []).get(c)).push([x, y]); }
	const pris = ([x, y]) => { const a = Math.floor(x / C), b = Math.floor(y / C); for (let i = -1; i < 2; i += 1) for (let j = -1; j < 2; j += 1) if (cases.get(`${a + i},${b + j}`)?.some((q) => Math.hypot(q[0] - x, q[1] - y) < rayon)) return true; return false; };
	return traits.flatMap((q) => { const r = [[]]; for (const x of q) { if (!pris(x)) r.at(-1).push(x); else if (r.at(-1).length) r.push([]); } return r.filter((x) => x.length); });
};
