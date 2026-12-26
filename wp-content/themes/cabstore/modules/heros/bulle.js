/*
 * La bulle de code : le décor du héros, entré dans l'ordinateur, y devient une sphère de lettres (Clément, 26/12/2026, 21 h 05 : « c'est lui qui se déplace »).
 *   const bulle = CabBulle(toile) ; bulle.remplir(lettres)     les lettres du décor qui la forment, avec leur couleur (lettres.js)
 *   bulle.peindre(l, h, m, tour)     l, h : sa taille à l'écran, en px, marge comprise ; m : de 0, une sphère, à 1, le cadre d'une carte ; tour : comment elle a tourné ; lettre : la taille d'une lettre
 * La même, en petit, est le compagnon du site (modules/compagnon).
 * Son milieu reste clair, pour voir ce qu'elle porte ; ses bords sont denses. Sans WebGL : null, et heros.js s'en passe.
 */
window.CabBulle = (toile) => {
	const l = CabGlyphes(toile, `
		attribute vec3 boule, encre; attribute vec2 sort;
		uniform vec2 taille; uniform float m, tour, grain;
		const float MARGE = 10.;
		void main() {
			vec3 b = tourne(boule, tour);
			vec2 demi = taille * .5 - MARGE;
			/* Le cadre : chaque lettre file tout droit vers le bord, de là où elle est. */
			vec2 bord = b.xy / max(.02, max(abs(b.x), abs(b.y)));
			gl_Position = vec4(mix(b.xy, bord, m) * demi / (taille * .5), 0., 1.);
			float cote = length(b.xy), relief = .72 + .4 * b.z;
			gl_PointSize = grain / taille.x * mix(relief, .62, m);
			float saut = step(.9, fract(sort.y * 71. + floor(tour * 1.4 + sort.y * 5.) * .381));
			rang = min(floor(sort.x * RAMPE) + saut, RAMPE - 1.);
			teinte = encre;
			voile = mix(mix(.22, 1., smoothstep(.4, .85, cote)) * (b.z < 0. ? .45 : 1.), 1., m);
			penche = 0.;
		}`, ['taille', 'm', 'tour', 'grain'], [['boule', 3], ['encre', 3], ['sort', 2]]);
	if (!l) return null;
	return {
		remplir(lettres) { l.charger(lettres); },
		peindre(large, haut, m, tour, lettre = CabBulle.LETTRE) {
			l.g.uniform2f(l.u.taille, large, haut);
			l.g.uniform1f(l.u.m, m);
			l.g.uniform1f(l.u.tour, tour);
			/* Une lettre garde sa taille à l'écran, quelle que soit celle de la bulle. */
			l.g.uniform1f(l.u.grain, lettre * toile.width);
			l.dessiner();
		},
	};
};
/* Au téléphone la bulle est petite : des lettres plus fines, pour voir ce qu'elle porte. */
CabBulle.LETTRE = matchMedia('(max-width: 860px)').matches ? 6.5 : 11;
