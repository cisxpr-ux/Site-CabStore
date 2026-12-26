/*
 * L'avion en papier des Études, en 3D au-dessus de la photo de la table : la feuille se plie, attend, s'envole, revient, se déplie.
 *   const a = await CabAvion({ page, jour });      les images de la feuille nue et du jour de la fenêtre ; null sans WebGL
 *   a.toile ; a.cadrer(l, h, feuille, cadre)       feuille : { x, y, l, h, angle, debout, coin }, à plat sur la table, en pixels ; cadre : { x, y, l, h }, la photo entière
 *   a.prendre(encre)                               la feuille quitte la photo avec ce qu'on y a dessiné ; a.tirer(k) : le pliage suit le doigt, de 0 à 1 ; a.lacher(oui) : il finit seul, ou se rouvre
 *   a.tenir(x, y) ; a.lancer(vx, vy)               le doigt le porte ; il part, en pixels par seconde
 *   a.vivre(dt)                                    un pas de temps, dessiné ; a.etat : plat, tire, plie, attend, tenu, vole, rentre, deplie ; a.lieu() : où il est, et sa taille
 * La caméra regarde la table d'aplomb : à plat, un point du papier est au pixel près celui de la photo. Le jour de la fenêtre glisse sur ses ailes, son ombre court sur la table.
 */
window.CabAvion = async ({ page, jour }) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const image = async (src) => { const i = new Image(); i.src = src; await i.decode(); const t = new THREE.Texture(i); t.anisotropy = 4; t.needsUpdate = true; return t; };
	const [papier, lumiere] = await Promise.all([image(page), image(jour)]);
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	/* Les couleurs passent telles quelles, comme dans la page : la feuille à plat est exactement celle de la photo. */
	rendu.outputColorSpace = 'srgb-linear';
	rendu.setClearColor(0, 0);
	const V = THREE.Vector3, Q = () => new THREE.Object3D().quaternion, PI = Math.PI, borner = (x, a, b) => Math.min(b, Math.max(a, x)), tour = (a) => Math.atan2(Math.sin(a), Math.cos(a)), X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
	const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 10), avion = new THREE.Group();
	scene.add(avion);
	const commun = { encre: { value: null }, jour: { value: lumiere }, cadre: { value: { x: 0, y: 0, z: 1, w: 1 } } };
	/* Le soleil vient d'en haut à droite : l'ombre part de l'autre côté, d'autant plus loin qu'il vole haut. */
	const SOLEIL = 'vec3(.42, .72, 1.)', TABLE = 'vec2 table(vec3 m) { return m.xy - vec2(.42, .72) * m.z; } float clarte(vec2 t) { vec2 u = (t - cadre.xy) / cadre.zw; return texture2D(jour, u).r; }';
	const matiere = new THREE.MeshBasicMaterial({ map: papier, side: THREE.DoubleSide, alphaTest: .5, toneMapped: false });
	matiere.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, commun);
		s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vSens;').replace('#include <project_vertex>', '#include <project_vertex>\nvMonde = (modelMatrix * vec4(position, 1.)).xyz; vSens = mat3(modelMatrix) * normal;');
		s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMonde, vSens; uniform sampler2D encre, jour; uniform vec4 cadre; ${TABLE}`).replace('#include <opaque_fragment>', `
			vec4 trait = texture2D(encre, vMapUv);
			vec3 teinte = outgoingLight, sens = normalize(vSens);
			/* Le dos : le quadrillage en transparence, l'encre à peine. */
			if (!gl_FrontFacing) { teinte = mix(teinte, vec3(.93, .915, .875), .6); trait.a *= .13; sens = -sens; }
			teinte *= mix(vec3(1.), trait.rgb, trait.a);
			float face = dot(sens, ${SOLEIL}) / length(sens);
			teinte *= face > 0. ? mix(.74, 1., min(face, 1.12)) : .74 + .1 * face;
			outgoingLight = teinte * mix(vec3(.5, .53, .56), vec3(1., .985, .94), clarte(table(vMonde)));
			#include <opaque_fragment>`);
	};
	/* L'ombre : la même forme, aplatie sur la table, en quelques passes un peu décalées qui s'adoucissent avec la hauteur. Chaque passe est à une profondeur à elle : elle ne se noircit jamais deux fois. */
	const PASSES = 8, ombres = Array.from({ length: PASSES }, (_, i) => {
		const m = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthFunc: 2, toneMapped: false }), a = i * 2.4, r = Math.sqrt((i + .5) / PASSES);
		m.onBeforeCompile = (s) => {
			Object.assign(s.uniforms, commun);
			s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol; uniform vec4 cadre; uniform sampler2D jour;\n' + TABLE).replace('#include <project_vertex>', `
				vec4 m = modelMatrix * vec4(position, 1.);
				vSol = table(m.xyz) + vec2(${(Math.cos(a) * r).toFixed(3)}, ${(Math.sin(a) * r).toFixed(3)}) * (1.5 + max(0., m.z) * .075);
				vec4 mvPosition = viewMatrix * vec4(vSol, 0., 1.);
				gl_Position = projectionMatrix * mvPosition; gl_Position.z = ${(.995 - i * .001).toFixed(4)} * gl_Position.w;`);
			s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSol; uniform vec4 cadre; uniform sampler2D jour;\n${TABLE}`).replace('#include <opaque_fragment>', 'outgoingLight = vec3(.02, .05, .035); diffuseColor.a = mix(.035, .125, clarte(vSol));\n#include <opaque_fragment>');
		};
		m.customProgramCacheKey = () => `ombre-${i}`;
		return m;
	});

	/* trois.js n'exporte pas ces classes : on les prend à ce qui en hérite. */
	const Geometrie = Object.getPrototypeOf(THREE.BoxGeometry), Nombres = Object.getPrototypeOf(new THREE.PlaneGeometry().attributes.position.constructor);
	let pli = null, forme = null, corps = [], feuille = null, L = 1, H = 1, long = 1, petit = 1, encre = null;
	let etat = 'plat', k = 0, t = 0, seul = 0, horloge = 0;
	const p = new V(), v = new V(), q = Q(), attente = { p: new V(), q: Q(), cap: 0 }, vol = { cap: 0, roulis: 0, tangage: 0, vire: 0, force: 0, sens: 1, boucle: 0, va: 0 }, doigt = new V(), depart = { p: new V(), v: new V(), q: Q() }, u = new V(), w = Q();

	function cadrer(l, h, f, c) {
		[L, H, feuille] = [l, h, f];
		rendu.setPixelRatio(Math.min(2, devicePixelRatio)); rendu.setSize(l, h, false);
		const loin = 2.3 * Math.max(h, l * .62);
		camera.position.z = loin; camera.near = loin * .1; camera.far = loin * 1.6; camera.aspect = l / h; camera.fov = 2 * Math.atan(h / 2 / loin) * 180 / PI; camera.updateProjectionMatrix();
		commun.cadre.value = { x: c.x - l / 2, y: h / 2 - c.y - c.h, z: c.l, w: c.h };
		long = f.debout ? f.h : f.l;
		const large = f.debout ? f.l : f.h;
		/* Le coin du bas à droite, dans le repère de l'avion : le nez est en haut de la feuille debout, à droite de la feuille couchée. */
		pli = CabPliage(long, large, [f.debout ? -long / 2 : long / 2, -large / 2, f.coin]);
		const g = new Geometrie(), uv = pli.lieux.slice();
		if (f.debout) for (let i = 0; i < uv.length; i += 2) [uv[i], uv[i + 1]] = [1 - uv[i + 1], uv[i]];
		g.setAttribute('position', new Nombres(pli.points, 3)); g.setAttribute('normal', new Nombres(pli.normales, 3)); g.setAttribute('uv', new Nombres(uv, 2));
		forme?.dispose(); forme = g;
		corps.forEach((m) => avion.remove(m));
		corps = [...ombres, matiere].map((m, i) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = i; avion.add(o); return o; });
		/* Plié, il doit pouvoir tourner dans le cadre : il rapetisse en se pliant. */
		petit = Math.min(1, .27 * l / long, .46 * h / long);
		attente.cap = (f.debout ? 38 : 24) * PI / 180;
		attente.p.set(f.debout ? f.x + f.l / 2 - l * .4 : 0, h / 2 - f.y - f.h / 2, 26);
		attente.q.setFromAxisAngle(Z, attente.cap);
		if (etat === 'attend') p.copy(attente.p);
	}
	const plat = () => (feuille.debout ? PI / 2 : 0) - feuille.angle;
	/* Où en est la feuille à k : elle se soulève, se penche vers nous pour montrer ses plis, puis se tourne et devient petite. */
	function poser(ou) {
		const e = pli.entre, leve = e(ou, 0, .22) * (1 - .72 * e(ou, .8, 1)), penche = e(ou, .06, .26) * (1 - e(ou, .8, 1));
		p.set(feuille.x + feuille.l / 2 - L / 2, H / 2 - feuille.y - feuille.h / 2, 0).lerp(attente.p, e(ou, .04, .6));
		p.z = e(ou, .97, 1) * attente.p.z + (1 - e(ou, .97, 1)) * leve * Math.min(L, H) * .3;
		q.setFromAxisAngle(Z, plat() + tour(attente.cap - plat()) * e(ou, .52, 1));
		q.premultiply(w.setFromAxisAngle(X, -.62 * penche)).premultiply(w.setFromAxisAngle(Y, .3 * penche * Math.sin(ou * 5)));
		avion.scale.setScalar(1 + (petit - 1) * e(ou, .2, 1));
	}
	function prendre(dessin) {
		encre?.dispose(); encre = new THREE.CanvasTexture(dessin); encre.anisotropy = 4; commun.encre.value = encre;
		etat = 'tire'; k = 0; seul = 0;
	}
	function tirer(a) { if (etat === 'tire') k = borner(a, 0, .34); }
	function lacher(oui) { if (etat === 'tire') { etat = oui ? 'plie' : 'deplie'; seul = 0; } }
	function tenir(x, y) { if (etat !== 'attend' && etat !== 'tenu') return; if (etat === 'attend') { v.set(0, 0, 0); vol.cap = attente.cap; } etat = 'tenu'; doigt.set(x - L / 2, H / 2 - y, 70); }
	function lancer(vx, vy) {
		if (etat !== 'attend' && etat !== 'tenu') return;
		const vite = Math.hypot(vx, vy);
		if (vite < L * .28) { etat = 'attend'; return; }
		Object.assign(vol, { cap: Math.atan2(-vy, vx), force: borner((vite - L * .28) / (L * 1.5), 0, 1), roulis: 0, tangage: 0, vire: 0, boucle: 0 });
		/* Il tournera du côté où il a le plus de place. */
		vol.sens = Math.sign(-p.x * -Math.sin(vol.cap) + -p.y * Math.cos(vol.cap)) || 1;
		etat = 'vole'; t = 0;
	}
	/* Le vol : droit devant, un looping si le geste est fort, un tour au-dessus de la table, puis le retour. */
	function voler(dt) {
		t += dt;
		const croisiere = L * .42, elan = L * (.55 + .5 * vol.force), va = croisiere + (elan - croisiere) * Math.exp(-t * .9), fort = vol.force > .5, BOUCLE = 1.15, retour = 1.5 + 1.3 * vol.force + (fort ? BOUCLE : 0);
		const reste = attente.p.distanceTo(u.set(p.x, p.y, attente.p.z));
		if (fort && t > .28 && vol.boucle < 1) {
			vol.boucle = Math.min(1, vol.boucle + dt / BOUCLE);
			const a = 2 * PI * vol.boucle; vol.tangage = a - .3 * Math.sin(a); vol.roulis *= Math.exp(-dt * 8); vol.vire = 0;
			const s = Math.min(va, H * 1.25);
			v.set(Math.cos(vol.cap) * Math.cos(vol.tangage) * s, Math.sin(vol.cap) * Math.cos(vol.tangage) * s, Math.sin(vol.tangage) * s);
			if (vol.boucle === 1) vol.tangage = 0;
		} else {
			const autour = Math.atan2(p.y / H, p.x / L) + vol.sens * .85, cible = t > retour ? attente.p : u.set(Math.cos(autour) * L * .3, Math.sin(autour) * H * .27, 0);
			/* Les premiers instants, il file ; il ne vire qu'ensuite, ou s'il va sortir. */
			const dehors = Math.abs(p.x + Math.cos(vol.cap) * va * .35) > L * .46 || Math.abs(p.y + Math.sin(vol.cap) * va * .35) > H * .45, veut = t < .3 && !dehors ? 0 : borner(tour(Math.atan2(cible.y - p.y, cible.x - p.x) - vol.cap) * 3, -4.2, 4.2);
			vol.vire += (veut - vol.vire) * Math.min(1, dt * 6); vol.cap += vol.vire * dt;
			vol.roulis += (borner(-vol.vire * .3, -1, 1) - vol.roulis) * Math.min(1, dt * 7);
			const haut = Math.min(L, H) * (.3 + .06 * Math.sin(t * 2.1)), monte = borner((haut - p.z) * 1.6, -L * .2, L * .3);
			vol.tangage += (Math.atan2(monte, va) - vol.tangage) * Math.min(1, dt * 7);
			v.set(Math.cos(vol.cap) * va, Math.sin(vol.cap) * va, monte);
			if (t > retour && (reste < long * petit * 1.5 || t > retour + 2.2)) { etat = 'rentre'; t = 0; depart.p.copy(p); depart.v.copy(v); depart.q.copy(q); }
		}
		p.addScaledVector(v, dt);
		p.z = Math.max(20, p.z);
		orienter();
	}
	const orienter = () => q.setFromAxisAngle(Z, vol.cap).multiply(w.setFromAxisAngle(Y, -vol.tangage)).multiply(w.setFromAxisAngle(X, vol.roulis));
	/* Il se pose : sa vitesse s'éteint le long d'une courbe, son nez reprend le cap de l'attente. */
	const POSE = 1.05;
	function rentrer(dt) {
		t += dt;
		const a = Math.min(1, t / POSE), b = a * a, c = b * a, arrive = L * .16;
		p.copy(depart.p).multiplyScalar(2 * c - 3 * b + 1).addScaledVector(depart.v, (c - 2 * b + a) * POSE).addScaledVector(attente.p, 3 * b - 2 * c).addScaledVector(u.set(Math.cos(attente.cap) * arrive, Math.sin(attente.cap) * arrive, 0), (c - b) * POSE);
		q.copy(depart.q).slerp(attente.q, a * a * (3 - 2 * a));
		if (a === 1) { etat = 'deplie'; k = 1; seul = -.35; }
	}
	function vivre(dt) {
		if (etat === 'plat') return false;
		horloge += dt;
		if (etat === 'plie') { seul += dt; k = Math.min(1, k + dt / 2.9); if (k === 1) { etat = 'attend'; t = 0; } }
		if (etat === 'deplie') { seul += dt; if (seul > 0) k = Math.max(0, k - dt / 1.9); }
		if (['tire', 'plie', 'deplie'].includes(etat)) poser(k);
		if (etat === 'attend') {
			/* Un courant d'air passe : il frémit, le nez se lève, puis se calme. */
			t += dt;
			const vent = Math.max(0, Math.sin(horloge * 1.3)) ** 3, f = Math.exp(-dt * 7);
			p.lerp(u.copy(attente.p).setZ(attente.p.z + 10 * vent), 1 - f);
			w.setFromAxisAngle(Y, -.05 - .16 * vent); const pose = Q().copy(attente.q).multiply(w).multiply(Q().setFromAxisAngle(X, .05 * Math.sin(horloge * 2.1) + .055 * vent * Math.sin(horloge * 31)));
			q.slerp(pose, t < .4 ? 1 - f : 1);
		}
		if (etat === 'tenu') {
			/* Il suit le doigt, le nez dans le sens du geste. */
			const avant = u.copy(p); p.lerp(doigt, 1 - Math.exp(-dt * 16)); v.copy(p).sub(avant).divideScalar(Math.max(dt, .004));
			const vite = Math.hypot(v.x, v.y);
			if (vite > L * .12) vol.cap += tour(Math.atan2(v.y, v.x) - vol.cap) * Math.min(1, dt * 9 * Math.min(1, vite / L));
			vol.tangage = .12; vol.roulis = 0; q.slerp(w.copy(Q().setFromAxisAngle(Z, vol.cap)).multiply(Q().setFromAxisAngle(Y, -.12)), Math.min(1, dt * 12)); t = 0;
		}
		if (etat === 'vole') voler(dt); else if (etat === 'rentre') rentrer(dt);
		pli.plier(pli.temps(k));
		forme.attributes.position.needsUpdate = forme.attributes.normal.needsUpdate = true;
		avion.position.copy(p); avion.quaternion.copy(q);
		if (etat === 'deplie' && k === 0) { etat = 'plat'; return false; }
		rendu.render(scene, camera);
		return true;
	}
	const lieu = () => { const f = camera.position.z / (camera.position.z - p.z); return { x: L / 2 + p.x * f, y: H / 2 - p.y * f, taille: long * petit * f }; };
	return { toile, cadrer, prendre, tirer, lacher, tenir, lancer, vivre, lieu, get etat() { return etat; }, get k() { return k; }, get vol() { return vol; } };
};
