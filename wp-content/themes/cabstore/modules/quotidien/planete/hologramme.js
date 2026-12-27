/*
 * Le logo de SEA, ses deux vagues, en hologramme au-dessus du jardin de sable (Clément, 27/12/2026, 8 h 19 : « juste le SVG vague, ce sera mieux »). C'est l'hologramme des Études, la même matière (cahier/papier.js), la même façon de naître (8 h 11).
 * Le faisceau part du projecteur et trace deux bandes de papier à plat ; leurs faces se remplissent de lumière ; elles se lèvent, et ce sont les vagues (vague.js), qui continuent d'onduler.
 *   const o = CabHologramme({ planete, camera, matiere, place, sol })   place : le jardin ; sol : la hauteur du sable
 *   o.former()               les deux vagues se forment : à l'ouverture des Jeux · o.disperser() : la partie commence, il n'en reste que le trait
 *   o.ou() · o.lieu          où se pose la lettre qui arrive ; le milieu du logo
 *   o.recevoir()             une lettre est là : la première lève une vague, la deuxième l'autre ; à la troisième, la matière monte dans la lumière : c'est le logo, en vrai
 *   o.vivre(dt, temps, cube)  cube : sa place ; l'hologramme s'efface quand il se met entre l'œil et lui · o.signe : le logo est formé
 */
window.CabHologramme = ({ planete, camera, matiere, place, sol, calme = false }) => {
	const V = THREE.Vector3, PI = Math.PI, borner = (x) => Math.min(1, Math.max(0, x)), fondu = (k) => k * k * (3 - 2 * k), melange = (a, b, k) => a + (b - a) * k;
	const LARGE = .44, HAUT = LARGE * (CabVague.ecart + CabVague.trait + .12), BASE = sol + .1, TRACE = 1.1, PLIE = 1.5, FIN = TRACE + .3 + PLIE, haut = place.clone().normalize(), Y = new V(0, 1, 0), CLAIR = { encre: 1, haut, fin: 8 };
	const lumiere = CabPapier(new THREE.Texture());

	/* --- Un mât, debout sur le jardin ; le logo regarde toujours l'œil, même de très haut. --- */
	const mat = new THREE.Group(), nom = new THREE.Group(), MILIEU = BASE - sol + HAUT / 2;
	mat.position.copy(haut).multiplyScalar(1 + sol); mat.quaternion.setFromUnitVectors(Y, haut); nom.position.y = MILIEU; mat.add(nom); planete.add(mat);
	const ondes = [.5, -.5].map((y) => {
		const p = CabVague(), o = lumiere.fantome(p, CLAIR), g = new THREE.Group();
		g.add(o); g.position.y = y * CabVague.ecart * LARGE; o.scale.setScalar(LARGE); nom.add(g);
		return { p, o, g, u: o.u, t: 0, la: true, force: 0, plein: 0 };
	});

	/* --- Le projecteur : une pierre d'encre posée dans le sable, son œil ; le rond et le faisceau des Études. --- */
	const { moule } = CabEncre, socle = moule(), rond = (y, r, y2, r2, t, n = 28) => { for (let i = 0; i < n; i += 1) { const [a, b] = [i / n * 2 * PI, (i + 1) / n * 2 * PI], q = (w, r, y) => [Math.cos(w) * r, y, Math.sin(w) * r]; socle.quad(q(a, r, y), q(a, r2, y2), q(b, r2, y2), q(b, r, y), t); } };
	rond(-.02, .05, .01, .045, '#26221f'); rond(.01, .045, .0125, .04, '#4a433d'); rond(.0125, .04, .0126, .026, '#26221f'); rond(.0126, .026, .009, .023, '#171310');
	const pierre = new THREE.Mesh(socle.fondre(), matiere({ grain: .3 })); pierre.castShadow = pierre.receiveShadow = true;
	const oeil = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .002, 28), new THREE.MeshBasicMaterial({ color: '#7fb2ff', toneMapped: false })); oeil.position.y = .0095;
	const cercle = lumiere.rond(.17, CLAIR), faisceau = lumiere.faisceau(CLAIR); cercle.position.y = .004;
	mat.add(pierre, oeil, cercle); planete.add(faisceau);

	/* --- Le logo en vraie matière : ses deux traits ronds, d'une encre violette. Il n'existe qu'en dessous de la ligne qui monte. --- */
	const signe = (() => {
		const m = moule(), r = CabVague.trait / 2, P = CabVague.ligne.map(([x, y]) => [x, y, y * .9]);
		/* Leurs bouts sont ronds. */
		const bout = (a, b) => { const v = a.map((c, i) => c - b[i]), l = Math.hypot(...v); return [.35, .7, .92, 1].map((s) => [a.map((c, i) => c + v[i] / l * r * s), r * Math.sqrt(1 - s * s) + 1e-4]); }, av = bout(P[0], P[1]).reverse(), ap = bout(P[P.length - 1], P[P.length - 2]);
		for (const y of [.5, -.5]) m.tube([...av.map((q) => q[0]), ...P, ...ap.map((q) => q[0])].map(([a, b, c]) => [a, b + y * CabVague.ecart, c]), [...av.map((q) => q[1]), ...P.map(() => r), ...ap.map((q) => q[1])], '#4b22a8', 28);
		const encre = matiere({ grain: .08, clair: .3, franc: true }), faire = encre.onBeforeCompile, seuil = { value: -9 };
		encre.onBeforeCompile = (s) => { faire(s); Object.assign(s.uniforms, { cabSeuil: seuil, cabHaut: { value: haut } }); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vHolo;\nvoid main() {').replace('#include <fog_vertex>', '#include <fog_vertex>\nvHolo = (modelMatrix * vec4(transformed, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vHolo; uniform float cabSeuil; uniform vec3 cabHaut;\nvoid main() {\nfloat cabReste = cabSeuil - dot(vHolo, cabHaut); if (cabReste < 0.) discard;').replace('#include <opaque_fragment>', 'outgoingLight += vec3(.5, .8, 1.) * (1. - smoothstep(0., .006, cabReste));\n#include <opaque_fragment>'); };
		encre.customProgramCacheKey = () => 'encre-signe';
		const g = m.fondre(); g.computeVertexNormals();
		const o = new THREE.Mesh(g, encre); o.scale.setScalar(LARGE); o.visible = false; o.frustumCulled = false; nom.add(o);
		return { o, seuil };
	})();

	const vu = new V(), a = new V(), b = new V(), z = new V(), y = new V(), x = new V(), g = new V(), d = new V(), Q = new THREE.Object3D(), M = Q.matrix;
	let recues = 0, final = -1, pose = false, voir = 1, large = HAUT * .5, centre = 0;
	const ou = () => (ondes[recues]?.g ?? nom).getWorldPosition(new V());
	/* Les deux, l'une après l'autre : ce que l'on voit en ouvrant les Jeux. */
	function former() { ondes.forEach((o, i) => { o.la = true; o.t = calme ? FIN : -i * .35; o.force = 0; }); }
	function disperser() { ondes.forEach((o, i) => { o.la = i < recues; }); }
	function recevoir() { const o = ondes[recues]; recues += 1; if (o) { o.la = true; o.t = calme ? FIN : 0; } if (recues === 3) final = 0; }
	function vivre(dt, temps, cube) {
		lumiere.commun.temps.value = temps % 997;
		mat.worldToLocal(vu.setFromMatrixPosition(camera.matrixWorld));
		z.copy(vu).addScaledVector(Y, -MILIEU).normalize();
		/* Son haut : celui du mât ; vu d'en haut, celui de l'écran. De loin il grandit, se tient au-dessus de son projecteur et plus haut que les arbres. */
		const loin = vu.length(), colle = 1 - fondu(borner((loin - .5) / .3)), dessus = fondu(borner((z.y - .72) / .2)) * fondu(borner(loin - 1.5));
		y.setFromMatrixColumn(camera.matrixWorld, 1).applyQuaternion(mat.quaternion.clone().invert()).multiplyScalar(Math.max(0, z.y) ** 2 * 1.5).addScaledVector(Y, 1 - Math.max(0, z.y)); y.addScaledVector(z, -y.dot(z)).normalize(); x.copy(y).cross(z);
		Q.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); if (!calme) Q.rotateY(.42 * Math.sin(temps * .7));
		nom.scale.setScalar(1 + .4 * fondu(borner((loin - 2) / 3)));
		nom.position.set(0, MILIEU + .3 * dessus + (calme ? 0 : .006 * Math.sin(temps * 1.5)), 0).addScaledVector(y, .38 * dessus);
		if (pose) nom.quaternion.slerp(Q.quaternion, 1 - Math.exp(-dt * 6)); else nom.quaternion.copy(Q.quaternion); pose = true;
		/* Entre l'œil et le cube, ou trop près de l'œil, il laisse voir. */
		mat.getWorldPosition(a).addScaledVector(haut, .2); vu.setFromMatrixPosition(camera.matrixWorld); b.copy(cube).sub(vu);
		const l2 = b.length(), t2 = borner(a.clone().sub(vu).dot(b) / (l2 * l2)), gene = t2 < .96 ? 1 - fondu(borner((a.distanceTo(vu.addScaledVector(b, t2)) - .1) / .22)) : 0;
		voir += (1 - Math.max(.82 * gene, colle) - voir) * (1 - Math.exp(-dt * 6));

		/* La troisième lettre : la matière monte dans la lumière. */
		if (final >= 0 && final < 99) final += dt;
		const monte = borner((final - .5) / 1.4), nait = final > .5;
		nom.updateWorldMatrix(true, true); nom.getWorldPosition(g);
		const milieu = g.dot(haut), e = nom.scale.x, ligne = melange(milieu - HAUT * .7 * e, milieu + HAUT * .7 * e, monte);
		let ecrit = 0, balai = 0, bas = 9, sommet = -9;
		ondes.forEach((o, i) => {
			o.t += dt;
			const u = o.u, trace = borner(o.t / TRACE), leve = borner((o.t - TRACE - .3) / PLIE), plein = borner((o.t - TRACE * .7) / .7), y = o.g.position.y;
			/* Celle qui manque n'est que son trait ; elle attend, déjà levée. */
			o.plein += ((o.la ? plein : 0) - o.plein) * (o.la ? 1 : 1 - Math.exp(-dt * 4)); o.force += ((o.la ? 1 : .62) - o.force) * (1 - Math.exp(-dt * 8));
			/* Elle se lève d'un élan, dépasse un peu, et se pose. */
			const k = o.la ? (leve < 1 ? 1 - (1 - fondu(leve)) * Math.cos(leve * PI * 1.5) ** 2 * (1 - leve * .2) : 1) : 1;
			o.p.plier(k, calme ? 0 : temps * 1.7 + i * .9); o.o.suivre();
			u.trace.value = o.la ? trace : 1; u.plein.value = o.plein; u.force.value = o.force * voir;
			u.hauteurs.value.set(milieu - HAUT * .6 * e, milieu + HAUT * .6 * e); u.balai.value = o.la && trace === 1 ? (leve < 1 ? (o.t * .7) % 1.3 - .1 : (temps * .32) % 1.6 - .1) : -1;
			u.dessus.value = nait ? ligne : -99;
			o.g.visible = u.force.value > .01 && monte < 1;
			if (o.la && o.t < FIN && o.t > 0) { ecrit = 1; balai = Math.max(balai, o.t); bas = Math.min(bas, y); sommet = Math.max(sommet, y); }
		});
		signe.o.visible = nait; signe.seuil.value = monte < 1 ? ligne : 99;
		/* Le faisceau écrit le trait, puis il s'amincit et veille. */
		const lie = nait && monte < 1, course = lie ? monte * 2 - 1 : ecrit ? (balai < TRACE ? Math.cos(balai / TRACE * PI) : Math.sin(temps * 2.2) * .8) : ((temps * .32) % 1.6 - .1) * 2 - 1, vise = ecrit ? (bas + sommet) / 2 : 0, demi = ecrit ? (sommet - bas) / 2 + .05 : HAUT * .5;
		/* Il monte et descend sur la bande qui se forme, ou sur tout le logo ; il glisse de l'un à l'autre. */
		centre += (vise - centre) * (1 - Math.exp(-dt * 7)); large += (demi - large) * (1 - Math.exp(-dt * 7));
		oeil.getWorldPosition(a); d.copy(x).applyQuaternion(mat.quaternion); g.addScaledVector(haut, (centre + course * large) * e);
		faisceau.viser(a.toArray(), g.clone().addScaledVector(d, -LARGE * .52 * e).toArray(), g.clone().addScaledVector(d, LARGE * .52 * e).toArray());
		const force = ecrit || lie ? 1 : .34; faisceau.u.force.value += (force * voir * (1 - .8 * dessus) - faisceau.u.force.value) * (1 - Math.exp(-dt * 5)); cercle.u.force.value += (force * .7 + .3 - cercle.u.force.value) * (1 - Math.exp(-dt * 5));
	}
	former();
	return { ou, lieu: haut.clone().multiplyScalar(1 + BASE + HAUT / 2), former, disperser, recevoir, vivre, duree: FIN, get signe() { return final > 2.2; }, get recues() { return recues; } };
};
