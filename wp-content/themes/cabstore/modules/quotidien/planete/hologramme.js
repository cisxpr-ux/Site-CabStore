/*
 * SEA en hologramme, au-dessus du jardin de sable : trois lettres de code debout dans le faisceau d'un projecteur (Clément, 27/12/2026, 6 h 57 : « en hologramme au-dessus, en ASCII, avec l'animation OSP »).
 * L'effet est celui de l'héroïne d'OSP (SEA, modules/vue/jeu/code.js) : des caractères qui coulent en colonnes, une barre de lumière qui balaie, un sursaut quand quelque chose arrive. Ici sur du papier clair : un corps de nuit, le code en clair dessus.
 *   const o = CabHologramme({ planete, camera, matiere, place, sol })   place : le jardin ; sol : la hauteur du sable
 *   o.ou(i) · o.lieu         où la lettre i se pose, pour celle qui arrive ; son milieu
 *   o.recevoir(i)            la lettre i est là : de fantôme, elle prend corps ; à la troisième, les lettres se fondent et deviennent le signe de SEA
 *   o.vivre(dt, temps, cube)  cube : sa place ; l'hologramme s'efface quand il se met entre l'œil et lui · o.signe : le signe est formé
 */
window.CabHologramme = ({ planete, camera, matiere, place, sol, calme = false }) => {
	const V = THREE.Vector3, PI = Math.PI, borner = (x) => Math.min(1, Math.max(0, x)), fondu = (k) => k * k * (3 - 2 * k);
	const HAUT = .235, BASE = sol + .09, ECART = .185;

	/* --- La forme des lettres, peinte une fois, au trait rond du signe de SEA (cadre de 16). --- */
	const peindre = (l, h, faire) => { const c = document.createElement('canvas'); c.width = l; c.height = h; const p = c.getContext('2d'); p.fillStyle = '#000'; p.fillRect(0, 0, l, h); p.fillStyle = p.strokeStyle = '#fff'; faire(p); const t = new THREE.CanvasTexture(c); t.flipY = false; return t; };
	const SIGNE = (p) => { p.moveTo(11.2, 4.32); p.bezierCurveTo(9.92, 2.08, 4.8, 2.08, 4.8, 5.28); p.bezierCurveTo(4.8, 8.32, 11.2, 7.68, 11.2, 10.88); p.bezierCurveTo(11.2, 14.08, 5.76, 14.08, 4.64, 11.52); };
	const FORMES = [SIGNE, (p) => { p.moveTo(11, 2.9); p.lineTo(5, 2.9); p.lineTo(5, 13.1); p.lineTo(11, 13.1); p.moveTo(5, 8); p.lineTo(10, 8); }, (p) => { p.moveTo(4.2, 13.3); p.lineTo(8, 2.8); p.lineTo(11.8, 13.3); p.moveTo(5.7, 9.9); p.lineTo(10.3, 9.9); }];
	/* Deux fois : franche, puis floue ; le flou donne le bord, là où la lettre s'allume. */
	const formes = peindre(1536, 1024, (p) => { for (const y of [0, 1]) FORMES.forEach((f, i) => { p.save(); p.beginPath(); p.rect(i * 512, y * 512, 512, 512); p.clip(); p.translate(i * 512, y * 512); p.scale(32, 32); Object.assign(p, { lineWidth: 3, lineCap: 'round', lineJoin: 'round', filter: y ? 'blur(16px)' : 'none' }); p.beginPath(); f(p); p.stroke(); p.restore(); }); });
	const U = { lettres: { value: CabEncre.planche }, formes: { value: formes }, temps: { value: 0 }, saute: { value: 0 }, voir: { value: 1 } };

	/* Une matière à elle : i, sa lettre ; corps, de fantôme à pleine ; plein, le code se referme en signe ; fond, le rang de la couche. */
	function code(i, fond) {
		const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), u = { corps: { value: 0 }, plein: { value: 0 } };
		m.onBeforeCompile = (s) => {
			Object.assign(s.uniforms, U, u);
			s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vPlan;\nvoid main() {\nvPlan = vec2(uv.x, 1. - uv.y);');
			s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vPlan; uniform sampler2D lettres, formes; uniform float temps, saute, corps, plein, voir;
				float tirage(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float forme(vec2 p, float flou) { p = clamp(p, .004, .996); return texture2D(formes, (vec2(${i}., flou) + p) / vec2(3., 2.)).r; }
				void main() {`).replace('#include <opaque_fragment>', `
				vec2 p = vPlan;
				/* Un sursaut : des rangées se décalent. */
				float rang0 = floor(p.y * 22.), crise = step(.93 - .5 * saute, tirage(vec2(rang0, floor(temps * 9.)))) * (.35 + saute);
				p.x += crise * (tirage(vec2(rang0, floor(temps * 17.))) - .5) * .16 * (1. - plein);
				float franc = forme(p, 0.), bord = franc * (1. - smoothstep(.55, .98, forme(p, 1.)));
				vec2 q = p * vec2(27., 19.), k = floor(q), f = q - k, centre = (k + .5) / vec2(27., 19.);
				float dedans = smoothstep(.35, .6, forme(centre, 0.)), col = tirage(vec2(k.x, ${i + 3}.)), va = temps * (.9 + 1.6 * col) + col * 17.;
				float file = fract((k.y - va * 4.) / (8. + 8. * tirage(vec2(k.x, 3.)))), eclat = exp(-(1. - file) * 3.);
				float n = floor(tirage(k + floor(temps * (1.2 + 5. * tirage(k + 7.) + saute * 14.)) * .37) * 16.), rang = floor(clamp(1.2 + 1.6 * tirage(k + 31.) + eclat * 1.3, 0., 3.99));
				float encre = textureLod(lettres, (vec2(n, rang) + vec2((f.x - .5) * .8 + .5, f.y)) / vec2(16., 4.), max(0., log2(64. * max(length(dFdx(vPlan * vec2(27., 19.))), length(dFdy(vPlan * vec2(27., 19.))))))).r * dedans;
				float barre = exp(-pow((fract(temps * .21) * 1.9 - .4 - p.y) * 11., 2.)), ligne = .9 + .1 * sin(p.y * 420.);
				vec3 nuit = vec3(.02, .006, .07), violet = vec3(.36, .15, 1.), vif = vec3(.5, .95, 1.);
				vec3 ton = mix(violet * 1.12, vif, max(smoothstep(.35, 1., eclat), barre * .9));
				float la = mix(.0, .93, corps), a = franc * la;
				vec3 c = mix(nuit + violet * .1 * barre, ton, max(encre, bord * .85));
				/* Pas encore trouvée : quelques caractères et son bord, à l'encre violette, sur l'air. */
				float fantome = max(encre * .95, bord * .8) * (1. - corps) * step(.14, tirage(k + floor(temps * 3.)));
				c = mix(c, vec3(.14, .03, .52), 1. - corps); a = max(a, max(fantome, franc * .2 * (1. - corps)));
				/* Formé, le signe est plein ; le code n'y passe plus qu'avec la barre. */
				c = mix(c, mix(vec3(.028, .008, .095), ton, max(encre * barre * .9, bord * .4)), plein);
				a *= ${fond ? `.34 * (1. - .12 * ${fond}.) * corps` : '1.'} * voir * ligne;
				if (a < .01) discard;
				outgoingLight = c; diffuseColor.a = a;
				#include <opaque_fragment>`);
		};
		m.customProgramCacheKey = () => `holo-${i}-${fond}`;
		return Object.assign(m, { u });
	}

	/* --- Tout tient dans un mât, debout sur le jardin. Le faisceau tourne autour de lui ; les lettres, elles, regardent toujours l'œil, même de très haut. --- */
	const mat = new THREE.Group(), haut = place.clone().normalize(), Y = new V(0, 1, 0);
	mat.position.copy(haut).multiplyScalar(1 + sol); mat.quaternion.setFromUnitVectors(Y, haut); planete.add(mat);
	const tourne = new THREE.Group(), nom = new THREE.Group(), MILIEU = BASE - sol + HAUT / 2; nom.position.y = MILIEU; mat.add(tourne, nom);
	const COUCHES = calme ? 2 : 4, plan = new THREE.PlaneGeometry(HAUT, HAUT);
	const signes = [0, 1, 2].map((i) => {
		const g = new THREE.Group(), couches = Array.from({ length: COUCHES }, (_, k) => { const o = new THREE.Mesh(plan, code(i, k)); o.position.z = -k * .0075; o.renderOrder = 10 - k; g.add(o); return o; });
		g.position.x = (i - 1) * ECART; nom.add(g);
		return { g, couches, corps: 0, vers: 0, regler(corps, plein) { for (const o of couches) { o.material.u.corps.value = corps; o.material.u.plein.value = plein; } } };
	});

	/* --- Le projecteur : une pierre d'encre posée dans le sable, son œil violet, et son faisceau. --- */
	const { moule } = CabEncre, socle = moule(), rond = (y, r, y2, r2, t, n = 28) => { for (let i = 0; i < n; i += 1) { const [a, b] = [i / n * 2 * PI, (i + 1) / n * 2 * PI], q = (w, r, y) => [Math.cos(w) * r, y, Math.sin(w) * r]; socle.quad(q(a, r, y), q(a, r2, y2), q(b, r2, y2), q(b, r, y), t); } };
	rond(-.02, .062, .01, .056, '#26221f'); rond(.01, .056, .0125, .05, '#4a433d'); rond(.0125, .05, .0126, .034, '#26221f'); rond(.0126, .034, .009, .03, '#171310');
	const pierre = new THREE.Mesh(socle.fondre(), matiere({ grain: .3 })); pierre.castShadow = pierre.receiveShadow = true; mat.add(pierre);
	const oeil = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .002, 28), new THREE.MeshBasicMaterial({ color: '#8f5bff', toneMapped: false })); oeil.position.y = .0095; mat.add(oeil);
	const rayon = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), force = { value: .5 };
	rayon.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, U, { force });
		s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vPlan;\nvoid main() {\nvPlan = uv;');
		s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vPlan; uniform float temps, voir, force, saute;\nvoid main() {').replace('#include <opaque_fragment>', `
			float x = abs(vPlan.x - .5) * 2., h = vPlan.y, large = mix(.1, 1., h), cote = 1. - smoothstep(large * .35, large, x), filet = .5 + .5 * sin((vPlan.x - .5) / large * 46. + sin(temps * .7) * 3.);
			outgoingLight = mix(vec3(.45, .24, 1.), vec3(.3, .75, .95), filet * .4);
			diffuseColor.a = cote * pow(1. - h, .7) * (.2 + .26 * filet) * (.86 + .14 * sin(h * 60. - temps * 5.)) * (force + saute * .5) * voir;
			#include <opaque_fragment>`);
	};
	const faisceau = new THREE.Mesh(new THREE.PlaneGeometry(.62, .3), rayon); faisceau.position.y = .16; faisceau.renderOrder = 5; tourne.add(faisceau);

	const vu = new V(), a = new V(), b = new V(), z = new V(), y = new V(), x = new V(), Q = new THREE.Object3D(), M = Q.matrix;
	let recues = 0, sursaut = 0, final = -1, pose = false;
	const ou = (i) => signes[i].g.getWorldPosition(new V());
	function recevoir(i) { if (!signes[i].vers) recues += 1; signes[i].vers = 1; sursaut = 1; if (recues === 3) final = 0; }
	function vivre(dt, temps, cube) {
		U.temps.value = temps % 997; sursaut *= Math.exp(-dt * 2.6); U.saute.value = sursaut > .02 ? sursaut : 0;
		/* Il fait face, puis se balance un peu : ses couches se décalent, on voit qu'il a une épaisseur. */
		mat.worldToLocal(vu.setFromMatrixPosition(camera.matrixWorld));
		tourne.rotation.y = Math.atan2(vu.x, vu.z);
		/* De loin, il grandit : on le lit déjà sur la planète entière. */
		nom.scale.setScalar(1 + .4 * fondu(borner((vu.length() - 2) / 3)));
		z.copy(vu).addScaledVector(Y, -MILIEU).normalize();
		/* Son haut : celui du mât ; vu d'en haut, celui de l'écran. */
		y.setFromMatrixColumn(camera.matrixWorld, 1).applyQuaternion(mat.quaternion.clone().invert()).multiplyScalar(Math.max(0, z.y) ** 2 * 1.5).addScaledVector(Y, 1 - Math.max(0, z.y)); y.addScaledVector(z, -y.dot(z)).normalize(); x.copy(y).cross(z);
		Q.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); if (!calme) Q.rotateY(.26 * Math.sin(temps * .8));
		/* Vu d'en haut, il se tient au-dessus de son projecteur, pas sur lui, et plus haut que les arbres. */
		const dessus = fondu(borner((z.y - .72) / .2)) * fondu(borner(vu.length() - 1.5));
		nom.position.set(0, MILIEU + .3 * dessus, 0).addScaledVector(y, .38 * dessus);
		if (pose) nom.quaternion.slerp(Q.quaternion, 1 - Math.exp(-dt * 6)); else nom.quaternion.copy(Q.quaternion); pose = true;
		/* Entre l'œil et le cube, ou trop près de l'œil, il laisse voir. */
		const colle = 1 - fondu(borner((vu.length() - .5) / .3));
		mat.getWorldPosition(a).addScaledVector(haut, .2); vu.setFromMatrixPosition(camera.matrixWorld); b.copy(cube).sub(vu);
		const l = b.length(), t = borner(a.clone().sub(vu).dot(b) / (l * l)), gene = t < .96 ? 1 - fondu(borner((a.distanceTo(vu.addScaledVector(b, t)) - .1) / .22)) : 0;
		U.voir.value += (1 - Math.max(.82 * gene, colle) - U.voir.value) * (1 - Math.exp(-dt * 6));
		force.value += ((.36 + .2 * recues) - force.value) * (1 - Math.exp(-dt * 3));
		if (final >= 0 && final < 9) final += dt;
		/* Les trois réunies : elles tiennent un instant, le E et le A rentrent dans le S, qui grandit et devient le signe. */
		const k = fondu(borner((final - 1.1) / .9)), plein = fondu(borner((final - 1.9) / .8)), elan = Math.sin(PI * borner((final - 1.9) / .7));
		if (final > 1.6 && final - dt <= 1.6) sursaut = 1;
		signes.forEach((s, i) => {
			s.corps += (s.vers - s.corps) * (1 - Math.exp(-dt * 5));
			const reste = i ? 1 - k : 1;
			s.regler(s.corps * reste, i ? 0 : plein); s.g.visible = reste > .01;
			s.g.position.x = (i - 1) * ECART * (1 - k); s.g.position.y = (calme ? 0 : .006 * Math.sin(temps * 1.6 + i)) + (i ? 0 : .02 * k);
			s.g.scale.setScalar(i ? 1 - .5 * k : 1 + .26 * k + .14 * elan);
		});
	}
	return { ou, lieu: haut.clone().multiplyScalar(1 + BASE + HAUT / 2), recevoir, vivre, sursauter: () => { sursaut = 1; }, get signe() { return final > 2.7; }, get recues() { return recues; } };
};
