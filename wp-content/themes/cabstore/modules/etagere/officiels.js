/*
 * Les volumes habillés des photos officielles (outils/habiller.py les met à plat) : l'enceinte, l'ordinateur, le câble.
 *   const f = CabOfficiels(outils);   outils : ceux d'objets.js
 *   f.enceinte({ tour, bout })        rend un objet de l'étagère, ou rien si ses vues manquent : notre dessin prend alors sa place
 */
window.CabOfficiels = ({ V, M, une, matiere, mesh, groupe, }) => {
	const { rond, dalle, face, tour, arc, unir } = V, Q = Math.PI / 2;
	const fixe = { teindre() {}, allumer() {} };

	/* Un fil : un rond glissé le long d'un chemin dans l'espace, qui reste à peu près dans le plan xy. */
	function fil(points, r, cotes = 10) {
		const p = [], n = [], uv = [], index = [];
		points.forEach((c, k) => {
			const a = points[Math.max(0, k - 1)], b = points[Math.min(points.length - 1, k + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / long, ty = (b[1] - a[1]) / long;
			for (let i = 0; i <= cotes; i += 1) { const g = i / cotes * 4 * Q, u = Math.cos(g), v = Math.sin(g); p.push(c[0] + ty * u * r, c[1] - tx * u * r, c[2] + v * r); n.push(ty * u, -tx * u, v); uv.push(k / points.length, i / cotes); }
		});
		for (let k = 0; k < points.length - 1; k += 1) for (let i = 0; i < cotes; i += 1) { const a = k * (cotes + 1) + i, b = a + cotes + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
		return V.volume(p, n, uv, index);
	}

	return {
		/* JBL Flip 6 : 178 x 68 x 72 mm. Une toile déroulée sur un cylindre, deux embouts de gomme aux bords ondulés, une membrane au fond de chacun. */
		enceinte({ tour: toile, bout }) {
			if (!toile || !bout) return null;
			const f = une('enceinte-officielle', () => {
				const R = .172, L = .478, F = L - .4 * R;
				const corps = tour([[R * .985, -F], [R, -F + .012], [R, 0], [R, F - .012], [R * .985, F]], 96), uv = corps.attributes.uv, y = corps.attributes.position;
				/* L'image : sa largeur le long du corps, sa hauteur autour, la face au milieu. */
				for (let i = 0; i < uv.count; i += 1) uv.setXY(i, y.getY(i) / (2 * F) + .5, uv.getX(i) + .25);
				const embout = (c) => {
					const g = tour([[R * .97, -.4 * R], [R * .995, -.38 * R], [R * .985, -.27 * R], [R * .945, -.14 * R], ...arc(R * .8, -.09 * R, R * .1, .5, Q, 6), ...arc(R * .76, -.07 * R, R * .08, Q, 2 * Q, 6), [R * .66, -.3 * R], [R * .3, -.31 * R]], 96), s = g.attributes.position;
					for (let i = 0; i < s.count; i += 1) { const k = Math.max(0, 1 + s.getY(i) / (.3 * R)); s.setY(i, s.getY(i) - Math.cos(4 * Math.atan2(s.getZ(i), s.getX(i))) * .045 * R * k); }
					return g.rotateZ(c * -Q).translate(c * L, 0, 0);
				};
				const fond = (c) => face(rond(1.16 * R, 1.16 * R, .58 * R, 16)).rotateY(c * Q).translate(c * (L - .22 * R), 0, 0), bord = (c) => tour([[.6 * R, -.1 * R], [.6 * R, .004], [.57 * R, .008]], 64).rotateZ(c * -Q).translate(c * (L - .235 * R), 0, 0);
				return { corps: corps.rotateZ(-Q), gomme: unir([embout(-1), embout(1), bord(-1), bord(1)]), fonds: unir([fond(-1), fond(1)]) };
			});
			toile.wrapT = THREE.RepeatWrapping;
			return { ...fixe, tout: groupe(mesh(f.corps, matiere({ map: toile, roughness: .82 })), mesh(f.gomme, matiere({ color: '#2c506b', roughness: .62 })), mesh(f.fonds, matiere({ map: bout, roughness: .5 }))), l: .97, h: .36, p: .36, cap: -.42, penche: 0, pied: 0, incline: .1 };
		},

		/* ThinkPad T14 : 317,7 x 226,9 x 17,9 mm. Le clavier et l'écran sont les siens, son nom au dos du capot. */
		ordinateur({ clavier, ecran, nom }) {
			if (!clavier || !ecran) return null;
			const L = 1.344, P = .96, H = .915, E = .056, C = .024, BAS = -.5;
			const f = une('ordinateur-officiel', () => {
				const bas = rond(L, P, .022, 6), haut = rond(L, H, .022, 6), dedans = rond(L - .008, P - .008, .02, 6);
				const patin = (x, z) => dalle(rond(.2, .03, .012, 5), .012, .004, 3).rotateX(Q).translate(x, -E / 2 - .003, z);
				return {
					socle: unir([dalle(bas, E, .012).rotateX(-Q), patin(-.45, .38), patin(.45, .38), patin(0, -.38)]), dessus: face(dedans).rotateX(-Q).translate(0, E / 2 + .0006, 0),
					capot: dalle(haut, C, .008), vitre: face(rond(L - .006, H - .006, .02, 6)).translate(0, 0, C / 2 + .0006),
					charnieres: unir([-.52, .4].map((x) => tour([[0, -.045], [.013, -.045], [.013, .045], [0, .045]], 20).rotateZ(Q).translate(x, 0, 0))),
				};
			});
			const coque = matiere({ color: '#26272a', roughness: .58, metalness: .15 }), verre = new THREE.MeshBasicMaterial({ map: ecran, toneMapped: false });
			const socle = groupe(mesh(f.socle, coque), mesh(f.dessus, matiere({ map: clavier, roughness: .62 }))), capot = groupe(mesh(f.capot, coque, 0, H / 2), mesh(f.vitre, verre, 0, H / 2), mesh(f.vitre, M.vitre, 0, H / 2, .0008));
			if (nom) { const l = .17; capot.add(mesh(new THREE.PlaneGeometry(l, l * nom.image.height / nom.image.width).rotateY(Math.PI), matiere({ map: nom, transparent: true, roughness: .4, depthWrite: false }), L / 2 - .13, H - .12, -C / 2 - .001)); }
			socle.position.set(0, BAS + E / 2 + .009, .06);
			capot.position.set(0, BAS + E * .62, .06 - P / 2 + .008); capot.rotation.x = -.2;
			const gonds = mesh(f.charnieres, M.acier, 0, BAS + E + .004, .06 - P / 2 + .03);
			return { ...fixe, tout: groupe(socle, capot, gonds), l: L, h: 1.04, p: 1.2, cap: -.16, penche: 0, pied: 0, recul: .64, assise: .5, allumer(k) { verre.color.setScalar(k); } };
		},

		/* Câble USB-C Samsung : son dessin officiel, un tour et demi, les deux prises vers le haut. Ses proportions sont relevées sur la photo ; aucune image. */
		cable() {
			const f = une('cable', () => {
				const R = .268, bas = -.215, r = .0095, haut = .33, points = [], tours = 72;
				for (let i = 0; i <= 12; i += 1) points.push([-R, haut + (bas - haut) * i / 12, 0]);
				for (let i = 1; i < tours; i += 1) { const a = 2 * Q + i / tours * 6 * Q; points.push([Math.cos(a) * R, bas + Math.sin(a) * R, 0]); }
				for (let i = 0; i <= 12; i += 1) points.push([R, bas + (haut - bas) * i / 12, 0]);
				/* Il passe derrière lui-même : la profondeur monte d'un fil entier, sans à-coup. */
				points.forEach((p, i) => { const t = Math.min(1, Math.max(0, (i / (points.length - 1) - .3) / .4)); p[2] = (t * t * (3 - 2 * t) - .5) * r * 2.3; });
				const prise = (x, z) => ({
					blanc: [dalle(rond(.07, .1, .012, 6), .032, .009, 5).translate(x, haut + .098, z), tour([[.0095, 0], [.014, .004], ...Array.from({ length: 6 }, (_, i) => [[.0145, .008 + i * .009], [.012, .0125 + i * .009]]).flat(), [.016, .062]], 24).translate(x, haut - .012, z)],
					acier: dalle(rond(.044, .046, .003, 3), .0145, .0068, 5).translate(x, haut + .166, z), creux: dalle(rond(.036, .002, .0009, 2), .0085, .0008, 1).translate(x, haut + .1885, z),
				});
				const [a, b] = [prise(-R, points[0][2]), prise(R, points.at(-1)[2])];
				return { blanc: unir([fil(points, r), ...a.blanc, ...b.blanc]), acier: unir([a.acier, b.acier]), creux: unir([a.creux, b.creux]) };
			}), blanc = matiere({ color: '#f1f1f2', roughness: .42 });
			return { ...fixe, tout: groupe(mesh(f.blanc, blanc), mesh(f.acier, M.acier), mesh(f.creux, M.mat)), l: .62, h: 1.02, p: .05, cap: .22, penche: .1, pied: .3 };
		},
	};
};
