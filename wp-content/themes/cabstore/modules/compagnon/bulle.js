/*
 * La petite sphère de SEA, seule : le compagnon du site. La même matière que le héros (modules/heros/glyphes.js), la même sphère que celles qui portent les cartes (modules/heros/lettres.js).
 *   const bulle = CabBulle(toile) ; bulle.remplir(lettres)     huit nombres par lettre : sa place sur la sphère, sa couleur, sa densité, son hasard
 *   bulle.sea()                          la remplit de SEA : trois cents lettres, à ses couleurs
 *   bulle.peindre(cote, tour, lettre)     cote : sa taille à l'écran, en px, marge comprise ; tour : comment elle a tourné ; lettre : la taille d'une lettre, en px
 * Son milieu reste clair, ses bords sont denses. Sans WebGL : null.
 */
window.CabBulle = (toile) => {
	const l = CabGlyphes(toile, `
		attribute vec3 boule, encre; attribute vec2 sort;
		uniform float cote, tour, grain;
		const float MARGE = 10.;
		void main() {
			vec3 b = tourne(boule, tour);
			gl_Position = vec4(b.xy * (1. - 2. * MARGE / cote), 0., 1.);
			gl_PointSize = grain / cote * (.72 + .4 * b.z);
			float saut = step(.9, fract(sort.y * 71. + floor(tour * 1.4 + sort.y * 5.) * .381));
			rang = min(floor(sort.x * RAMPE) + saut, RAMPE - 1.);
			teinte = encre;
			voile = mix(.22, 1., smoothstep(.4, .85, length(b.xy))) * (b.z < 0. ? .45 : 1.);
			penche = 0.;
		}`, ['cote', 'tour', 'grain'], [['boule', 3], ['encre', 3], ['sort', 2]]);
	if (!l) return null;
	/* Les couleurs du décor, en coulées : SEA elle-même, partout la même. */
	const COULEURS = [[.43, .16, .66], [.15, .75, .82], [.98, .8, .1], [.95, .42, .3], [.55, .25, .8]], N = 300;
	return {
		sea() { this.remplir(Array.from({ length: N }, (_, n) => { const y = 1 - 2 * (n + .5) / N, r = Math.sqrt(1 - y * y), a = n * 2.399963, x = Math.cos(a) * r, z = Math.sin(a) * r, h = (Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296; return [x, y, z, ...COULEURS[Math.floor((y * 1.1 + Math.sin(x * 2.4 + z) * .5 + 2 + h * .25) * 1.6) % 5], .55 + h * .44, h]; }).flat()); },
		remplir(lettres) { l.charger(lettres); },
		peindre(cote, tour, lettre) {
			l.g.uniform1f(l.u.cote, cote);
			l.g.uniform1f(l.u.tour, tour);
			l.g.uniform1f(l.u.grain, lettre * toile.width);
			l.dessiner();
		},
	};
};
