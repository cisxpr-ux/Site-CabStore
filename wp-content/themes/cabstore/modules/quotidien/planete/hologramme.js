/*
 * Le bouton de l'hologramme : son projecteur attend, vide, et son rond respire. La vague n'est nulle part tant que le cube n'est pas dessus (Clément, 28/12/2026, 11 h 19) : il y monte, s'élève dans le faisceau, et ses vingt-six petits cubes sont les deux vagues de SEA, treize chacune (o.places, lieux.js ; 27/12/2026, 15 h 41 : « c'est le cube qui devient la vague »).
 *   const o = CabHologramme({ planete, camera, matiere, place, sol })   place : le jardin ; sol : la hauteur du sable
 *   o.places(corps, temps)   où vont les petits cubes, dans le repère de corps · o.ranger(blocs, corps) : qui va où, au plus près · o.haut : de combien le cube s'élève · o.charger(k) : la lumière qui le porte
 *   o.ou() · o.lieu          où se pose la lettre qui arrive ; le milieu du logo
 *   o.recevoir()             une lettre est là : le projecteur s'éclaire un instant
 *   o.vivre(dt, temps, cube)  cube : sa place ; la lumière s'efface quand elle se met entre l'œil et lui · o.signe : les trois lettres sont là et le cube est monté dessus
 */
window.CabHologramme = ({ planete, camera, matiere, place, sol, calme = false }) => {
	const V = THREE.Vector3, PI = Math.PI, borner = (x) => Math.min(1, Math.max(0, x)), fondu = (k) => k * k * (3 - 2 * k);
	const LARGE = .25, HAUT = LARGE * (CabVague.ecart + CabVague.trait + .12), BASE = sol + .1, haut = place.clone().normalize(), Y = new V(0, 1, 0), CLAIR = { encre: 1, haut, fin: 8 };
	const lumiere = CabPapier(new THREE.Texture());

	/* --- Un mât, debout sur le jardin ; le logo regarde toujours l'œil, même de très haut. --- */
	const mat = new THREE.Group(), nom = new THREE.Group(), MILIEU = BASE - sol + HAUT / 2;
	mat.position.copy(haut).multiplyScalar(1 + sol); mat.quaternion.setFromUnitVectors(Y, haut); nom.position.y = MILIEU; mat.add(nom); planete.add(mat);

	/* --- Le projecteur : une pierre d'encre posée dans le sable, son œil ; le rond et le faisceau des Études. --- */
	const { moule } = CabEncre, socle = moule(), rond = (y, r, y2, r2, t, n = 28) => { for (let i = 0; i < n; i += 1) { const [a, b] = [i / n * 2 * PI, (i + 1) / n * 2 * PI], q = (w, r, y) => [Math.cos(w) * r, y, Math.sin(w) * r]; socle.quad(q(a, r, y), q(a, r2, y2), q(b, r2, y2), q(b, r, y), t); } };
	rond(-.02, .05, .01, .045, '#26221f'); rond(.01, .045, .0125, .04, '#4a433d'); rond(.0125, .04, .0126, .026, '#26221f'); rond(.0126, .026, .009, .023, '#171310');
	const pierre = new THREE.Mesh(socle.fondre(), matiere({ grain: .3 })); pierre.castShadow = pierre.receiveShadow = true;
	const oeil = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .002, 28), new THREE.MeshBasicMaterial({ color: '#7fb2ff', toneMapped: false })); oeil.position.y = .0095;
	const cercle = lumiere.rond(.17, CLAIR), faisceau = lumiere.faisceau(CLAIR); cercle.position.y = .004;
	mat.add(pierre, oeil, cercle); planete.add(faisceau);

	/* porte : le cube est dans le faisceau ; eveil : une lettre vient d'arriver. */
	let eveil = 0, porte = 0, tenu = 0, recues = 0, pose = false, voir = 1;
	const vu = new V(), a = new V(), b = new V(), z = new V(), y = new V(), x = new V(), g = new V(), d = new V(), Q = new THREE.Object3D(), M = Q.matrix;
	const ou = () => nom.getWorldPosition(new V());
	function recevoir() { recues += 1; eveil = 1.4; }
	function vivre(dt, temps, cube) {
		lumiere.commun.temps.value = temps % 997;
		eveil -= dt; tenu = porte ? tenu + dt : 0;
		mat.worldToLocal(vu.setFromMatrixPosition(camera.matrixWorld));
		z.copy(vu).addScaledVector(Y, -MILIEU).normalize();
		/* Son haut : celui du mât ; vu d'en haut, celui de l'écran. De loin il grandit, se tient au-dessus de son projecteur et plus haut que les arbres. */
		const loin = vu.length(), colle = 1 - fondu(borner((loin - .5) / .3)), dessus = fondu(borner((z.y - .72) / .2)) * fondu(borner(loin - 1.5));
		y.setFromMatrixColumn(camera.matrixWorld, 1).applyQuaternion(mat.quaternion.clone().invert()).multiplyScalar(Math.max(0, z.y) ** 2 * 1.5).addScaledVector(Y, 1 - Math.max(0, z.y)); y.addScaledVector(z, -y.dot(z)).normalize(); x.copy(y).cross(z);
		Q.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); if (!calme) Q.rotateY(.42 * Math.sin(temps * .7));
		nom.scale.setScalar(1 + .5 * fondu(borner((loin - 2) / 3)));
		nom.position.set(0, MILIEU + .3 * dessus + (calme ? 0 : .006 * Math.sin(temps * 1.5)), 0).addScaledVector(y, .38 * dessus);
		if (pose) nom.quaternion.slerp(Q.quaternion, 1 - Math.exp(-dt * 6)); else nom.quaternion.copy(Q.quaternion); pose = true;
		/* Entre l'œil et le cube, ou trop près de l'œil, il laisse voir. */
		mat.getWorldPosition(a).addScaledVector(haut, .2); vu.setFromMatrixPosition(camera.matrixWorld); b.copy(cube).sub(vu);
		const l2 = b.length(), t2 = borner(a.clone().sub(vu).dot(b) / (l2 * l2)), gene = t2 < .96 ? 1 - fondu(borner((a.distanceTo(vu.addScaledVector(b, t2)) - .1) / .22)) : 0;
		voir += (1 - Math.max(.82 * gene, colle) - voir) * (1 - Math.exp(-dt * 6));

		/* Le faisceau balaie toute la hauteur du logo. */
		nom.updateWorldMatrix(true, true); nom.getWorldPosition(g); const e = nom.scale.x, course = ((temps * .32) % 1.6 - .1) * 2 - 1;
		oeil.getWorldPosition(a); d.copy(x).applyQuaternion(mat.quaternion); g.addScaledVector(haut, course * HAUT * .5 * e);
		faisceau.viser(a.toArray(), g.clone().addScaledVector(d, -LARGE * .52 * e).toArray(), g.clone().addScaledVector(d, LARGE * .52 * e).toArray());
		const force = Math.max(porte, eveil > 0 ? .7 : 0); faisceau.u.force.value += (force * voir * (1 - .8 * dessus) - faisceau.u.force.value) * (1 - Math.exp(-dt * 5)); /* Le rond du bouton, lui, respire toujours : il appelle. */
		const appel = calme ? .6 : .55 + .2 * Math.sin(temps * 2.4); cercle.u.force.value += (Math.max(force, appel) - cercle.u.force.value) * (1 - Math.exp(-dt * 5));
	}
	/* Treize petits cubes par vague, posés sur son tracé, tournés avec elle. Le premier rang va à la vague du haut, le reste à celle du bas ; dans chacune, de gauche à droite : personne ne se croise. */
	const RANG = 13, GRAIN = LARGE * CabVague.trait * .97, places = Array.from({ length: RANG * 2 }, () => ({ p: new V(), q: new THREE.Object3D().quaternion, e: 1 })), ordre = places.map((_, i) => i), inverse = new THREE.Object3D().quaternion, coin = new V(), faces = places.map(() => new THREE.Object3D().quaternion), DEVANT = new V(0, 0, 1);
	function ranger(blocs, corps) {
		blocs.forEach((b, i) => faces[i].setFromUnitVectors(b.face, DEVANT));
		nom.updateWorldMatrix(true, false); corps.updateWorldMatrix(true, false);
		const ou = blocs.map((b, i) => ({ i, ...nom.worldToLocal(corps.localToWorld(coin.copy(b.position))) })).sort((p, q) => q.y - p.y);
		[ou.slice(0, RANG), ou.slice(RANG)].forEach((ligne, w) => ligne.sort((p, q) => p.x - q.x).forEach((b, k) => { ordre[b.i] = w * RANG + k; }));
	}
	function situer(corps, temps, cote) {
		corps.updateWorldMatrix(true, false); corps.getWorldQuaternion(inverse).invert();
		ordre.forEach((o, i) => {
			const w = Math.floor(o / RANG), [px, py, pz, angle] = CabVague.point((o % RANG) / (RANG - 1), calme ? 0 : temps * 2.6 + w * .9), t = places[i];
			corps.worldToLocal(nom.localToWorld(t.p.set(px * LARGE, (py + (.5 - w) * CabVague.ecart) * LARGE, pz * LARGE)));
			t.q.copy(inverse).multiply(nom.quaternion.clone().premultiply(mat.quaternion)).multiply(Q.quaternion.setFromAxisAngle(DEVANT, angle)).multiply(faces[i]); t.e = GRAIN / (cote / 3);
		});
		return places;
	}
	/* Sur le bouton : la même pierre, son œil, un rond ; le cube y monte. */
	CabRelief.porter({ p: haut, r: .05, haut: .0126 });
	return { ranger, places: situer, haut: MILIEU - .0126, charger: (k) => { porte = k; }, ou, lieu: haut.clone().multiplyScalar(1 + BASE + HAUT / 2), recevoir, vivre, get signe() { return recues === 3 && tenu > 1.2; } };
};
