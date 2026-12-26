/*
 * Une carte de papier qui se plie en petite boule, et se déplie (Clément, 00 h 07 : « en mode origami, comme des petites boules »).
 *   const pli = CabPli(toile, couleur) ; pli.tailler(l, h)   la place de la carte ouverte, en px ; couleur : le dos du papier, la teinte du rayon
 *   pli.dessiner(coins, k, boule, tour)   coins : ses quatre coins depuis son milieu, en px, dans le sens de l'horloge ; k : de 0, à plat, à 1, une boule ; boule : son rayon ; tour : comment elle a roulé
 * Le papier est blanc devant, à la couleur du rayon derrière : ses bords viennent vers nous et se referment sur l'objet. À plat, c'est exactement la carte du site.
 */
window.CabPli = (toile, couleur) => {
	const N = 6, MARGE = 6, g = toile.getContext('2d'), points = [], faces = [];
	const net = Math.min(devicePixelRatio, 2), doux = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
	/* La couleur en trois nombres : la toile sait lire toutes les écritures. */
	g.fillStyle = couleur; g.fillRect(0, 0, 1, 1);
	const dos = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
	for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) {
		let u = i / N * 2 - 1, v = j / N * 2 - 1;
		/* Les coins sont arrondis comme ceux d'une carte. */
		if (Math.abs(u) === 1 && Math.abs(v) === 1) { u *= .985; v *= .985; }
		const r = Math.max(Math.abs(u), Math.abs(v)), angle = Math.abs(u) > Math.abs(v) ? Math.PI / 4 * v / u + (u < 0 ? Math.PI : 0) : v ? Math.PI / 2 - Math.PI / 4 * u / v + (v < 0 ? Math.PI : 0) : 0;
		points.push({ u, v, r, dx: Math.cos(angle), dy: Math.sin(angle), saillant: (i + j) % 2 });
	}
	/* Un pli sur deux va dans l'autre sens : des losanges, comme un papier plié. */
	for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
		const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
		faces.push(...((i + j) % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]));
	}
	const teinter = (rvb, force) => `rgb(${rvb.map((v) => Math.round(Math.min(255, v * force))).join()})`;
	return {
		tailler(l, h) {
			toile.style.width = `${l + 2 * MARGE}px`; toile.style.height = `${h + 2 * MARGE}px`;
			toile.style.margin = `${-h / 2 - MARGE}px 0 0 ${-l / 2 - MARGE}px`;
			toile.width = Math.round((l + 2 * MARGE) * net); toile.height = Math.round((h + 2 * MARGE) * net);
		},
		dessiner([a, b, c, d], k, boule, tour) {
			g.setTransform(net, 0, 0, net, toile.width / 2, toile.height / 2);
			g.clearRect(-toile.width, -toile.height, 2 * toile.width, 2 * toile.height);
			/* À plat : la carte telle quelle, ses coins ronds. */
			if (k <= 0) {
				const rond = Math.hypot(b.x - a.x, b.y - a.y) * .078;
				g.beginPath(); g.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
				[[b, c], [c, d], [d, a], [a, b]].forEach(([p, q]) => g.arcTo(p.x, p.y, q.x, q.y, rond));
				g.closePath(); g.fillStyle = '#ffffff'; g.fill();
				return;
			}
			const courbe = Math.PI * k, plat = 1 - doux(k * 2.2), plisse = Math.sin(Math.PI * k), roule = doux((k - .55) / .45) * tour;
			const demi = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(d.x - a.x, d.y - a.y)) / 4, r = demi + (Math.PI * boule - demi) * doux(k), fond = r / Math.PI * k, loin = 7 * demi;
			const [ca, sa, cb, sb] = [Math.cos(roule), Math.sin(roule), Math.cos(roule * .6), Math.sin(roule * .6)];
			const vus = points.map((p) => {
				const g1 = (1 - p.u) * (1 - p.v) / 4, g2 = (1 + p.u) * (1 - p.v) / 4, g3 = (1 + p.u) * (1 + p.v) / 4, g4 = (1 - p.u) * (1 + p.v) / 4;
				const bosse = 1 + (p.saillant ? .15 : -.1) * plisse + (p.saillant ? .05 : -.04) * k, large = r * Math.sin(courbe * p.r) / courbe * bosse;
				const x = plat * (g1 * a.x + g2 * b.x + g3 * c.x + g4 * d.x) + (1 - plat) * p.dx * large, y = plat * (g1 * a.y + g2 * b.y + g3 * c.y + g4 * d.y) + (1 - plat) * p.dy * large;
				const z = r * (1 - Math.cos(courbe * p.r)) / courbe * bosse - fond + (p.saillant ? .1 : -.1) * plisse * demi;
				const x1 = x * ca + z * sa, z1 = z * ca - x * sa, y1 = y * cb - z1 * sb, z2 = z1 * cb + y * sb, pres = 1 + z2 / loin * (1 - plat);
				return [x1 * pres, y1 * pres, z2];
			});
			const cote = faces.map(([i, j, l]) => [vus[i], vus[j], vus[l]]).sort((e, f) => e[0][2] + e[1][2] + e[2][2] - f[0][2] - f[1][2] - f[2][2]);
			g.lineWidth = .8; g.lineJoin = 'round';
			for (const [p, q, s] of cote) {
				const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
				let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
				const devant = nz > 0, long = Math.hypot(nx, ny, nz) * (devant ? 1 : -1) || 1;
				/* La lumière vient d'en haut à gauche : à plat, le blanc reste blanc. */
				const jour = (-.38 * nx - .55 * ny + .75 * nz) / long;
				g.fillStyle = g.strokeStyle = devant ? teinter([255, 255, 255], 1 - .3 * Math.min(1, Math.abs(jour - .75) * (plat < 1 ? 1 : 0))) : teinter(dos, .7 + .5 * jour);
				g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(s[0], s[1]); g.closePath(); g.fill(); g.stroke();
			}
		},
	};
};
