/*
 * Les origamis des Études, en données : ce que pliage.js sait faire, dans l'ordre où une main le ferait. Un de plus : une ligne de plus.
 *   papier : la feuille de couleur, un carré de côté 2 (droit, ou posé sur la pointe) ; tourne : de combien le carré droit a tourné pour devenir celui-là, en degrés
 *   etapes : { temps (secondes), vue ([x, y, z] en degrés, comment on le tourne pendant ce pli), gestes }
 *   recto, verso : les deux couleurs du papier ; avant : vers où il regarde, une fois plié, en degrés dans son dessin ; cap : vers où il regarde quand il attend sur la table (0 : la droite)
 *   debout : il tient sur ses pieds, sinon il est couché ; ailes : son dernier pli bat, de cette part
 */
window.CabPosture = (modele) => {
	/* Du dessin à la table : l'avant vers x, le dessus vers z. */
	const V = THREE.Vector3, q = () => new THREE.Object3D().quaternion, Z = new V(0, 0, 1), a = q().setFromAxisAngle(Z, -modele.avant * Math.PI / 180);
	return modele.debout ? a.premultiply(q().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2 * Math.sign(Math.cos(modele.avant * Math.PI / 180)))) : a;
};
window.CabOrigamis = (() => {
	const R2 = Math.SQRT2, R = Math.SQRT1_2, DROIT = [[-1, -1], [1, -1], [1, 1], [-1, 1]], POINTE = [[0, -R2], [R2, 0], [0, R2], [-R2, 0]];
	/* Un pli et son reflet : à gauche, puis à droite. */
	const pli = (a, b, plus) => ({ fait: 'pli', ligne: [a, b], ...plus }), paire = (a, b, plus) => [pli(a, b, plus), pli([-b[0], b[1]], [-a[0], a[1]], plus)];
	const NEZ = 7 / 6, rayon = (deg) => [-2 * Math.sin(deg * Math.PI / 180), NEZ - 2 * Math.cos(deg * Math.PI / 180)];
	const CH = [[1 - R2, 1 - R2], [R2 - 1, 1 - R2]], FINE = [-Math.sin(Math.PI / 16), -R2 + Math.cos(Math.PI / 16)];
	return {
		avion: {
			mot: 'avion', papier: [[-1, -NEZ], [1, -NEZ], [1, NEZ], [-1, NEZ]], tourne: 0, recto: '#f4f1e8', verso: '#e9e4d6', cap: 38, avant: 90,
			etapes: [
				{ temps: .85, gestes: paire(rayon(45), [0, NEZ], { vers: -1 }) },
				{ temps: .85, gestes: paire(rayon(22.5), [0, NEZ], { vers: -1 }) },
				{ temps: .7, gestes: paire([0, -NEZ], [0, NEZ], { angle: 86 }) },
				{ temps: .7, gestes: paire(rayon(8.5), [0, NEZ], { angle: 77, vers: -1 }) },
			],
		},
		grue: {
			mot: 'grue', papier: POINTE, tourne: 45, recto: '#8f56e6', verso: '#f1ecfb', debout: true, cap: 158, avant: 180, ailes: .4,
			etapes: [
				{ temps: 1.1, gestes: [{ fait: 'base' }] },
				{ temps: .8, gestes: [{ fait: 'petale', pointe: [0, -R2], charniere: CH, cote: 1, nomme: 'aile' }] },
				{ temps: .8, vue: [0, 180, 0], gestes: [{ fait: 'petale', pointe: [0, -R2], charniere: CH, cote: -1, nomme: 'aile' }] },
				{ temps: .6, vue: [0, 180, 0], gestes: paire([0, -R2], FINE, { vers: -1, quoi: { cote: -1 } }) },
				{ temps: .6, vue: [0, 0, 0], gestes: paire([0, -R2], FINE, { quoi: { cote: 1 } }) },
				{ temps: .8, gestes: [{ fait: 'rentre', pivot: [0, -.52], dos: [0, -1], angle: -72, quoi: { noms: ['gauche'] }, nomme: 'cou' }, { fait: 'rentre', pivot: [0, -.52], dos: [0, -1], angle: 68, quoi: { noms: ['droite'] }, nomme: 'queue' }] },
				{ temps: .45, gestes: [{ fait: 'rentre', pivot: [-.52 * .7, -.52 + .7 * .86], dos: [Math.cos(126 * Math.PI / 180), Math.sin(126 * Math.PI / 180)], angle: 47, quoi: { noms: ['cou'] }, nomme: 'tete' }] },
				{ temps: .8, vue: [0, -28, 0], gestes: [pli([-1, -.05], [1, -.05], { angle: 84, quoi: { cote: 1, noms: ['aile'] } }), pli([-1, -.05], [1, -.05], { angle: 84, vers: -1, quoi: { cote: -1, noms: ['aile'] } })] },
			],
		},
		bateau: {
			mot: 'bateau', papier: POINTE, tourne: 45, recto: '#3f7df2', verso: '#f6f4ee', cap: 6, avant: 180,
			etapes: [
				{ temps: .7, gestes: [pli([1, -R], [-1, -R], { vers: -1 }), pli([-1, R], [1, R], { vers: -1 })] },
				{ temps: 1.1, vue: [0, 0, 180], gestes: [{ fait: 'base' }] },
				{ temps: .55, gestes: [pli([0, -.73], [-1, -.73], { quoi: { noms: ['gauche'] }, nomme: 'voile', dessus: true })] },
				{ temps: .55, gestes: [pli([-1, -.575], [0, -.575], { quoi: { noms: ['voile'] } })] },
				{ temps: .6, gestes: [pli([-1, -.34], [1, -.34], { vers: -1 })] },
			],
		},
		etoile: {
			mot: 'étoile', papier: DROIT, tourne: 0, recto: '#f5b81c', verso: '#fbe9b4', cap: 20, avant: 0,
			etapes: [{ temps: 2.6, vue: [0, 0, 45], gestes: [{ fait: 'etoile', angle: 34 }] }],
		},
		baleine: {
			mot: 'baleine', papier: POINTE, tourne: 45, recto: '#1b9aa8', verso: '#e6f4f3', cap: 174, avant: 180,
			etapes: [
				{ temps: .8, gestes: [pli([R2 - Math.cos(Math.PI / 8), Math.sin(Math.PI / 8)], [R2, 0], { vers: -1 }), pli([R2, 0], [R2 - Math.cos(Math.PI / 8), -Math.sin(Math.PI / 8)], { vers: -1 })] },
				{ temps: .5, gestes: [pli([-.92, -1], [-.92, 1], { vers: -1 })] },
				{ temps: .8, gestes: [pli([1, 0], [-1, 0], { vers: -1, milieu: true })] },
				{ temps: .5, gestes: [pli([-.92, .47], [-.1, .7], { vers: -1 })] },
				{ temps: .7, gestes: [{ fait: 'rentre', pivot: [.8, 0], dos: [1, 0], angle: 50, nomme: 'queue' }] },
			],
		},
		papillon: {
			mot: 'papillon', papier: DROIT, tourne: 0, recto: '#ef5b2f', verso: '#ffd9c4', cap: 74, avant: -90, ailes: .9,
			etapes: [
				{ temps: 1.1, vue: [0, 0, 180], gestes: [{ fait: 'base' }] },
				{ temps: .8, gestes: paire([0, -1], [-Math.cos(.61), -1 + Math.sin(.61)], { quoi: { cote: 1 } }) },
				{ temps: .7, gestes: paire([0, -1], [0, 0], { angle: 24 }) },
			],
		},
	};
})();
