/*
 * Le squelette commun à tous les WoKps : mêmes os, mêmes poses ; seules les pièces changent (assets/images/jeu/<nom>.webp et .json, faits par outils/jeu/decouper.py).
 *   new CabJeuPantin(fiche, image)   fiche : { pieces, taille, repos, buste, tete, bras-…, jambe-…, ordre, allure }
 *   .aller(pose, duree)   passe en douceur à « attente », « course », « saut », « chute », « choc », « calin », « pendu »
 *   .avancer(dt, { dx, vy })   le temps passe ; dx : le chemin fait, qui règle la foulée ; vy : la vitesse verticale, qui balance la tête et les oreilles
 *   .elan   la hauteur de ses bonds, de 0 à 1 : celui qu'on joue reste près du sol, là où l'on se cogne vraiment
 *   .taper(force)   s'écrase (positif) ou s'étire (négatif), puis revient : réception, impulsion
 *   .dessiner(g, x, y, taille, tourne, seulement)   pieds posés en (x, y) ; taille : l’échelle des pièces ; seulement(nom) : ne garder que certaines pièces
 *
 * Un membre est une seule image droite, pliée en tranches le long de l'os : le tissu se courbe, une articulation ne montre jamais de trou.
 * Angles en degrés : 0 pend vers le bas, positif vers l'avant (la droite). Le genou plie vers l'arrière, la pointe du pied monte. Tous dans le repère du sol, jamais relatifs au parent.
 */
(() => {
	const RAD = Math.PI / 180;
	/* Une pose, dans cet ordre : hauteur, buste, tête ; bras avant et arrière (épaule, coude) ; jambes avant et arrière (hanche, genou, pied) ; oreilles. */
	const CLES = ['y', 'buste', 'tete', 'ba', 'ca', 'br', 'cr', 'ja', 'ga', 'pa', 'jr', 'gr', 'pr', 'oreille'];
	const vers = (o) => CLES.map((c) => o[c] ?? 0);
	/* Une clé par moment du cycle, lue en boucle par une courbe qui passe par toutes (Catmull-Rom). */
	const boucle = (cles, t) => {
		const n = cles.length, f = ((t % 1) + 1) % 1 * n, i = Math.floor(f), u = f - i;
		const [a, b, c, d] = [cles[(i + n - 1) % n], cles[i], cles[(i + 1) % n], cles[(i + 2) % n]];
		return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
	};
	/* La foulée d'une jambe, huit moments : contact, amorti, appui, poussée, envol, talon aux fesses, genou devant, jambe tendue. */
	const HANCHE = [46, 26, -4, -36, -56, -34, 26, 60], GENOU = [10, 34, 26, 12, 34, 104, 104, 40], PIED = [12, 12, 6, -4, -46, -40, -8, 14];
	const BRAS = [-58, -44, -10, 30, 58, 46, 12, -30], COUDE = [46, 60, 84, 100, 104, 96, 70, 50];
	const ENVOL = [4, 0, 6, 20];
	/* Le bond de MV Leon, huit moments : il atterrit, s'écrase, pousse, puis vole, bras devant. */
	const BOND = {
		y: [0, 0, 6, 74, 112, 104, 62, 14], buste: [22, 34, 46, 62, 70, 70, 58, 34], tete: [2, 8, -4, -8, -4, 0, 4, 4],
		ba: [48, 6, 40, 84, 92, 94, 86, 70], ca: [22, 26, 12, 4, 2, 4, 10, 18], br: [66, 20, 58, 100, 108, 110, 100, 84], cr: [20, 26, 12, 4, 2, 4, 10, 18],
		ja: [44, 30, -26, -62, -72, -66, -10, 40], ga: [16, 62, 20, 10, 18, 34, 60, 34], pa: [6, 24, -20, -34, -36, -20, 0, 8],
		jr: [30, 14, -40, -78, -88, -82, -34, 22], gr: [20, 60, 20, 6, 10, 26, 60, 38], pr: [2, 34, -22, -34, -36, -24, 0, 6],
		oreille: [18, 30, 6, -26, -30, -22, -6, 8],
	};
	const POSES = {
		attente(t) {
			const s = Math.sin(t * 2.1), l = Math.sin(t * .9);
			return vers({ buste: l * 1.6, tete: l * 3.4 + s * .8, ba: 14 + s * 3, ca: 16 + s * 4, br: -14 - s * 3, cr: 14, ja: 9, pa: -9, jr: -7, pr: 7, oreille: s * 3 });
		},
		/* Domi montre toujours quelque chose du doigt. */
		pointe(t) { const v = POSES.attente(t), s = Math.sin(t * 1.3); v[3] = 88 + s * 3; v[4] = 0; v[2] -= 4; return v; },
		course(t, p) {
			const jambe = (q) => [boucle(HANCHE, q), boucle(GENOU, q), boucle(PIED, q)], bras = (q) => [boucle(BRAS, q), boucle(COUDE, q)];
			return [boucle(ENVOL, p * 2), 13 + 3 * Math.sin(p * 4 * Math.PI), -3 + 2.6 * Math.sin(p * 4 * Math.PI + .9), ...bras(p), ...bras(p + .5), ...jambe(p), ...jambe(p + .5), 6 * Math.sin(p * 4 * Math.PI)];
		},
		bond: (t, p) => CLES.map((c) => boucle(BOND[c], p)),
		saut: () => vers({ buste: 6, tete: -13, ba: 82, ca: 30, br: -96, cr: 18, ja: 66, ga: 92, pa: -6, jr: -44, gr: 30, pr: -44, oreille: 22 }),
		chute: () => vers({ buste: 10, tete: 7, ba: 98, ca: 14, br: -128, cr: 16, ja: 40, ga: 22, pa: 10, jr: -20, gr: 44, pr: -18, oreille: -24 }),
		plane: () => vers({ buste: 64, tete: 0, ba: 90, ca: 4, br: 106, cr: 4, ja: -66, ga: 14, pa: -34, jr: -84, gr: 8, pr: -34, oreille: -28 }),
		choc: (t) => vers({ y: 6, buste: -24, tete: -20 + Math.sin(t * 34) * 4, ba: 86 + Math.sin(t * 26) * 14, ca: 26, br: -122 + Math.sin(t * 29) * 14, cr: -20, ja: 72, ga: 18, pa: 24, jr: 34, gr: 30, pr: 26, oreille: 26 }),
		calin: (t) => vers({ buste: 16 + Math.sin(t * 5) * 1.6, tete: 6 + Math.sin(t * 5) * 3, ba: 84 + Math.sin(t * 5) * 3, ca: 14, br: 96, cr: 10, ja: 8, ga: 6, pa: -2, jr: -14, gr: 8, pr: 22, oreille: Math.sin(t * 5) * 6 }),
		serre: (t) => vers({ buste: -4 + Math.sin(t * 5) * 1.6, tete: -9 + Math.sin(t * 5) * 3, ba: 60 + Math.sin(t * 22) * 9, ca: 40, br: -40 - Math.sin(t * 22) * 9, cr: 10, ja: 14, pa: -14, jr: -6, pr: 6 }),
		/* Kord, chez lui : la tête en bas, les bras et les jambes qui pendent. */
		pendu(t) { const s = Math.sin(t * 1.5); return vers({ buste: 180 + s * 2, tete: 180 + s * 4, ba: 14 + s * 6, ca: 10, br: -14 + s * 6, cr: -10, ja: 74 + s * 4, ga: 62, pa: -10, jr: -74 + s * 4, gr: -62, pr: 10, oreille: s * 6 }); },
	};

	/* Les tranches d'un membre : raides hors des plis, fines dedans. part : ce que chaque pli a déjà tourné, de 0 à 1. */
	function trancher({ plis, etire = 1 }, haut) {
		const bornes = [], N = 9, [[genou, large], [pied, court]] = plis;
		const couper = (a, b, n, p1, p2) => { for (let i = 0; i < n; i += 1) bornes.push({ de: a + (b - a) * i / n, a: a + (b - a) * (i + 1) / n, p1: p1((i + .5) / n), p2: p2((i + .5) / n), etire: a < pied ? etire : 1, fine: n > 1 }); };
		const doux = (u) => u * u * (3 - 2 * u), zero = () => 0, un = () => 1;
		couper(0, genou - large, 1, zero, zero);
		couper(genou - large, genou + large, N, doux, zero);
		if (pied - court > genou + large) couper(genou + large, pied - court, 1, un, zero);
		couper(Math.max(pied - court, genou + large), pied + court, 5, un, doux);
		couper(pied + court, haut, 1, un, un);
		return bornes;
	}

	window.CabJeuPantin = class {
		constructor(fiche, image) {
			Object.assign(this, { fiche, image, temps: Math.random() * 9, phase: 0, pose: 'attente', visage: 'tete', elan: 1, ecrase: 0, ecraseV: 0, retard: 0, retardV: 0, melange: 1, duree: .1 });
			this.tranches = Object.fromEntries(['bras-avant', 'bras-arriere', 'jambe-avant', 'jambe-arriere'].map((n) => [n, trancher(fiche[n], fiche.pieces[n][3])]));
			this.depart = null; this.vue = this.lire();
		}
		lire() { return POSES[{ course: this.fiche.allure, attente: this.fiche.repos }[this.pose] ?? this.pose](this.temps, this.phase); }
		aller(pose, duree = .09) {
			if (pose === this.pose) return;
			this.depart = this.vue; this.melange = 0; this.duree = duree; this.pose = pose; this.temps = pose === 'choc' ? 0 : this.temps;
		}
		taper(force) { this.ecraseV += force; }
		avancer(dt, { dx = 0, vy = 0 } = {}) {
			this.temps += dt; this.phase += dx;
			/* Deux ressorts : l'écrasement du corps, et la tête qui suit en retard. */
			this.ecraseV += (-this.ecrase * 520 - this.ecraseV * 22) * dt; this.ecrase += this.ecraseV * dt;
			this.retardV += ((vy * .012 - this.retard) * 260 - this.retardV * 17) * dt; this.retard += this.retardV * dt;
			this.melange = Math.min(1, this.melange + dt / this.duree);
			const but = this.lire(), k = this.melange * this.melange * (3 - 2 * this.melange);
			this.vue = k < 1 ? but.map((v, i) => this.depart[i] + (v - this.depart[i]) * k) : but;
		}
		/* Un point d'une pièce qui tourne autour de son pivot. */
		static tourner([x, y], [px, py], a) { const c = Math.cos(a), s = Math.sin(a); return [(x - px) * c - (y - py) * s, (x - px) * s + (y - py) * c]; }
		/* Le chemin d'un membre : la place de chaque tranche. Rend aussi le point le plus bas du pied. */
		chemin(nom, x, y, a, pli1, pli2) {
			const { pivot } = this.fiche[nom], [, , large, haut] = this.fiche.pieces[nom], places = [];
			let bas = -1e9, avant = a;
			for (const t of this.tranches[nom]) {
				const angle = a + pli1 * t.p1 + pli2 * t.p2, dirX = Math.sin(angle), dirY = Math.cos(angle);
				const de = Math.max(t.de, pivot[1]), long = Math.max(0, t.a - de) * t.etire, recul = (de - t.de) * t.etire;
				places.push({ t, angle, x: x - dirX * recul, y: y - dirY * recul, saut: Math.abs(angle - avant) });
				x += dirX * long; y += dirY * long; avant = angle;
				if (t.a === haut) for (const bord of [-pivot[0] * .8, large - pivot[0] - large * .1]) bas = Math.max(bas, y - Math.sin(angle) * bord);
			}
			return { places, bas };
		}
		dessiner(g, x, y, taille, tourne = 0, seulement = null) {
			const f = this.fiche; taille *= f.taille ?? 1;
			const [haut, buste, tete, ba, ca, br, cr, ja, ga, pa, jr, gr, pr, oreille] = this.vue;
			const B = f.buste, inclin = buste * RAD, place = (nom) => this.constructor.tourner(B[nom], B.bassin, inclin);
			const sur = {
				'bras-avant': this.chemin('bras-avant', ...place('epaule-avant'), ba * RAD, ca * RAD, 0), 'bras-arriere': this.chemin('bras-arriere', ...place('epaule-arriere'), br * RAD, cr * RAD, 0),
				'jambe-avant': this.chemin('jambe-avant', ...place('hanche-avant'), ja * RAD, -ga * RAD, pa * RAD), 'jambe-arriere': this.chemin('jambe-arriere', ...place('hanche-arriere'), jr * RAD, -gr * RAD, pr * RAD),
			};
			/* Le pied le plus bas touche le sol ; pendu, c'est le bassin qui tient. */
			const sol = this.pose === 'pendu' ? 0 : Math.max(sur['jambe-avant'].bas, sur['jambe-arriere'].bas), e = Math.max(-.3, Math.min(.34, this.ecrase));
			g.save(); g.translate(x, y); g.rotate(tourne); g.scale(taille * (1 + e * .55), taille * (1 - e)); g.translate(0, -sol - haut * this.elan);
			const cou = place('cou'), T = f.tete, penche = tete * RAD + this.retard * RAD * .5;
			const piece = (nom, [px, py], a, pivot) => { const [sx, sy, l, h] = f.pieces[nom]; g.save(); g.translate(px, py); g.rotate(a); g.drawImage(this.image, sx, sy, l, h, -pivot[0], -pivot[1], l, h); g.restore(); };
			for (const nom of f.ordre) {
				if (seulement && !seulement(nom)) continue;
				if (nom === 'buste') piece('buste', [0, 0], inclin, B.bassin);
				else if (nom === 'tete') piece(this.visage in f.pieces ? this.visage : 'tete', cou, penche, T[this.visage] ?? T.pivot);
				else if (nom.startsWith('oreille') || nom === 'aile') {
					const o = f[nom], sens = nom.endsWith('avant') ? 1 : .8;
					if (o.sur === 'buste') { const [ox, oy] = this.constructor.tourner(o.place, B.bassin, inclin); piece(nom, [ox, oy], inclin + (o.angle + oreille * 1.4 - this.retard) * RAD, o.pivot); }
					else { const [ox, oy] = this.constructor.tourner(o.place, T.pivot, penche); piece(nom, [cou[0] + ox, cou[1] + oy], penche + (o.angle - (oreille + this.retard * 1.6) * sens) * RAD, o.pivot); }
				} else {
					const [sx, sy, l, h] = f.pieces[nom], { pivot, fut: [gauche, droite] } = f[nom];
					for (const { t, angle, x: px, y: py, saut } of sur[nom].places) {
						/* Chaque tranche mord sur ses voisines, d'autant plus que le pli est fort ; le pied ou la main, seul, prend toute la largeur de l'image. */
						const pied = t.a === h, bord = pied ? 0 : gauche, large = pied ? l : droite - gauche, mord = .8 + (t.fine ? large * .5 * saut : 0), de = Math.max(0, t.de - mord), a = Math.min(h, t.a + mord);
						g.save(); g.translate(px, py); g.rotate(-angle);
						g.drawImage(this.image, sx + bord, sy + de, large, a - de, bord - pivot[0], (de - t.de) * t.etire, large, (a - de) * t.etire);
						g.restore();
					}
				}
			}
			g.restore();
		}
	};
})();
