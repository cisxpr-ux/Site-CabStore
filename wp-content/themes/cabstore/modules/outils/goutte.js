/* La goutte d'eau, d'après la sonde de SEA (outils/sites/pieces/sonde) : des formes qui s'attirent, puis une peau qui ondule. Deux usages, des tracés SVG, aucune image.
   CabGoutte.rail(rail)                 la pastille d'un choix : elle s'étire, se détache, rejoint le mot voisin ; rend aller(n, vite)
   CabGoutte.verser(p, depart, l, h)    une couleur qui remplit une carte, de p = 0 (rien) à 1 (toute la carte), depuis le point de départ */
window.CabGoutte = (() => {
	const borne = (x) => Math.max(0, Math.min(1, x));
	const doux = (t) => t * t * (3 - 2 * t);
	const lien = (points) => {
		const milieu = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
		return `M${milieu(points.at(-1), points[0])}${points.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${milieu(p, points[(i + 1) % points.length])}`).join('')}Z`;
	};

	/* Quatre gouttes se suivent, la première monte vers le milieu de la carte, puis toutes gonflent. Un point du contour par direction. */
	function verser(p, depart, l, h) {
		const TOUR = 72, bout = Math.hypot(l, h) * 1.6, gonfle = 16 + 22 * doux(borne(p / .35)) + bout * borne((p - .22) / .78) ** 2.1;
		const but = { x: l / 2 + (depart.x - l / 2) * .25, y: h * .56 };
		const gouttes = [0, 1, 2, 3].map((k) => {
			const t = doux(borne((p * 1.9 - k * .15) / .95));
			return { x: depart.x + (but.x - depart.x) * t, y: depart.y + (but.y - depart.y) * t, r: gonfle * (1 - k * .17) };
		});
		const [tete] = gouttes, points = [];
		for (let i = 0; i < TOUR; i++) {
			const a = i / TOUR * 2 * Math.PI, cx = Math.cos(a), cy = Math.sin(a);
			const plein = (d) => gouttes.reduce((s, g) => s + g.r * g.r / ((tete.x + cx * d - g.x) ** 2 + (tete.y + cy * d - g.y) ** 2 + 1), 0) > 2.2;
			let d = 4;
			while (d < 1600 && plein(d)) d += 14;
			for (let pas = 7; pas > .4; pas /= 2) d += plein(d) ? pas : -pas;
			const peau = 1 + (.05 * Math.sin(3 * a + p * 9) + .035 * Math.sin(5 * a - p * 13)) * (1 - p * .5);
			points.push([tete.x + cx * d * peau, tete.y + cy * d * peau]);
		}
		return lien(points);
	}

	/* La pastille : un corps par mot, qui gonfle ou se vide, et une goutte qui voyage. Tout est symétrique autour du milieu du rail :
	   sa hauteur se cherche colonne par colonne. Les mots clairs sont dans la couche découpée : une lettre change de couleur là où la goutte passe. */
	function rail(boite) {
		const couche = boite.querySelector('.outils__goutte'), mots = [...boite.querySelectorAll('button')];
		const pleins = mots.map(() => ({ x: 0, v: 0 })), goutte = { x: 0, v: 0 };
		let choisi = 0, image = 0, avant = 0, places = [], haut = 0, large = 0, coin = 6;
		const fusion = (a, b, k) => { const t = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - t * t * k / 4; };
		const boiteRonde = (x, y, cx, l, h, r) => { const dx = Math.abs(x - cx) - l + r, dy = Math.abs(y) - h + r; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r; };

		function mesurer() {
			large = couche.clientWidth; haut = couche.clientHeight;
			coin = parseFloat(getComputedStyle(couche).borderTopLeftRadius);
			places = mots.map((m) => ({ x: m.offsetLeft - couche.offsetLeft + m.offsetWidth / 2, l: m.offsetWidth / 2 }));
			if (!large) return;
			if (!image) { goutte.x = places[choisi].x; tracer(); }
		}
		function tracer() {
			const h = haut / 2, course = Math.abs(goutte.v), bouge = borne(Math.abs(goutte.x - places[choisi].x) / 30 + course / 300);
			const corps = pleins.map((p, i) => ({ p: Math.max(0, p.x), ...places[i] })).filter((c) => c.p > .05);
			const champ = (x, y) => {
				let d = 1e3;
				for (const c of corps) {
					/* Plein, il a l'arrondi du rail ; en se vidant, il devient rond. */
					const demi = Math.min(h, h * (.2 + .8 * Math.sqrt(c.p))), l = Math.max(demi, c.l * c.p);
					d = fusion(d, boiteRonde(x, y, c.x, l, demi, coin + (demi - coin) * borne((1 - c.p) * 5)), .01 + 26 * bouge);
				}
				if (bouge > .01) { const long = Math.min(26, course * .022), r = h * .66 - long * .16; d = fusion(d, boiteRonde(x, y, goutte.x, r + long, r, r), .01 + 26 * bouge); }
				return d;
			};
			const PAS = 1.5;
			let trace = '', dessus = [];
			const fermer = () => { if (dessus.length > 1) trace += `M${dessus.map(([x, y]) => `${x.toFixed(1)} ${(h - y).toFixed(2)}`).join('L')}L${dessus.reverse().map(([x, y]) => `${x.toFixed(1)} ${(h + y).toFixed(2)}`).join('L')}Z`; dessus = []; };
			for (let x = 0; x <= large + .1; x += PAS) {
				if (champ(x, 0) > 0) { fermer(); continue; }
				let bas = 0, max = h;
				if (champ(x, h) <= 0) bas = h; else for (let i = 0; i < 9; i++) { const m = (bas + max) / 2; if (champ(x, m) <= 0) bas = m; else max = m; }
				dessus.push([x, bas]);
			}
			fermer();
			couche.style.clipPath = trace ? `path("${trace}")` : 'inset(50%)';
		}
		/* Posée, la pastille est un rectangle exact, aux bords nets. */
		function poser() {
			pleins.forEach((p, i) => { p.x = i === choisi ? 1 : 0; p.v = 0; });
			goutte.v = 0;
			if (!large) return;
			goutte.x = places[choisi].x;
			const { x, l } = places[choisi];
			couche.style.clipPath = `inset(0 ${large - x - l}px 0 ${x - l}px round ${coin}px)`;
		}
		function tourner(maintenant) {
			const dt = avant ? Math.min(.04, (maintenant - avant) / 1000) : .008;
			avant = maintenant;
			const but = places[choisi].x;
			let calme = true;
			const ressort = (r, vers, raideur, frein) => {
				for (let t = dt; t > 0; t -= 1 / 240) { const p = Math.min(t, 1 / 240); r.v += (raideur * (vers - r.x) - frein * r.v) * p; r.x += r.v * p; }
				if (Math.abs(vers - r.x) > .004 || Math.abs(r.v) > .05) calme = false;
			};
			ressort(goutte, but, 120, 18);
			/* Le mot visé attend la goutte ; celui qu'on quitte se vide dès qu'elle part. */
			pleins.forEach((p, i) => ressort(p, i === choisi && Math.abs(goutte.x - but) < 26 ? 1 : 0, i === choisi ? 190 : 170, i === choisi ? 19 : 26));
			if (calme) { image = avant = 0; poser(); return; }
			tracer();
			image = requestAnimationFrame(tourner);
		}
		pleins[0].x = 1;
		new ResizeObserver(() => { mesurer(); if (!image) poser(); }).observe(couche);
		return (n, vite) => {
			choisi = n;
			if (vite || !large) { cancelAnimationFrame(image); image = avant = 0; poser(); } else if (!image) image = requestAnimationFrame(tourner);
		};
	}
	return { verser, rail };
})();
