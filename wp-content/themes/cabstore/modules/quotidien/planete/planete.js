/*
 * La planète d'encre des Jeux : une terre de papier dont on fait tout le tour, et un casse-tête 3 × 3 qui y vit (Clément, 26/12/2026, 20 h 59 ; 27/12/2026, 1 h 58 : « qu'il devienne un vrai personnage »). L'esprit est celui de la planète d'Orbit ; chaque pièce est modelée ici, en code, sans fichier ni image.
 *   const s = await CabPlanete({ calme, question });   null sans WebGL ; calme : ni plongée, ni vent, ni feuilles ; question : l'image posée sur le tambour
 *   s.toile ; s.cadrer(l, h)           à poser dans la page, à sa taille
 *   s.tourner(dx, dy) ; s.lacher()     en pixels : de loin, elle suit le doigt et garde son élan ; de près, on tourne autour du cube
 *   s.lancer() ; s.ranger()            le cube s'assemble et la caméra descend ; tout revient au départ, ce qu'on a trouvé reste
 *   s.piloter(x, y)                    son cap, vu de l'écran : x vers la droite, y vers l'avant ; 0, 0 : il s'arrête
 *   s.sauter() · s.saluer()            il saute ; il est content
 *   s.vivre(dt, dessiner)              un pas de temps, dessiné · s.finesse(k) : la part des pixels dessinés, de 0,5 à 1
 *   s.signaler = (quoi, detail) => …   'ne' : il est entier ; 'touche' : il retombe ; 'mot' : ce que SEA écrit
 * Le monde ne bouge pas : la caméra va à lui. Le papier, le soleil, les oiseaux et les feuilles du ciel sont accrochés à elle, la lumière la suit : il fait jour partout où il va.
 * La première image est aussi celle du panneau (assets/images/usages/grande-jeux.webp, refaite par outils/jeux/planete.mjs) : la changer ici, c'est la refaire.
 */
window.CabPlanete = async ({ calme = false, question = '' } = {}) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const { PAPIER, hasard, moule, matiere } = CabEncre, { JARDIN, LIEUX, terre, hauteur } = CabRelief, V = THREE.Vector3, PI = Math.PI;
	/* Laisser respirer la page entre deux morceaux de la construction. */
	const souffler = () => new Promise((f) => { setTimeout(f); });
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl });
	rendu.shadowMap.enabled = true;
	rendu.shadowMap.type = THREE.PCFShadowMap;
	/* De loin : toute la terre. De près : au-dessus du cube et derrière lui, l'horizon courbe devant. */
	const LOIN = { champ: 26, z: 7.2, y: .16, pres: 6.7, perdu: 8.2, ombre: 1.6, soleil: [1.34, .82, -9.2], disque: .86 }, PRES = { champ: 37, haut: .82, recul: .68, pres: 1.25, perdu: 2.35, ombre: .8, soleil: [.62, 1.34, -9.2], disque: 1.5 };
	const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(LOIN.champ, 1, .1, 20), commun = matiere.commun;
	scene.add(camera);
	const lampe = new THREE.DirectionalLight('#fffaf0', 2.35), jour = new THREE.HemisphereLight('#ffffff', '#b9b0a2', 1);
	lampe.castShadow = true;
	Object.assign(lampe.shadow.camera, { near: 1, far: 9 });
	lampe.shadow.mapSize.set(1536, 1536);
	Object.assign(lampe.shadow, { bias: -.0008, normalBias: .008, radius: 3 });
	scene.add(lampe, lampe.target, jour);

	/* --- Le papier et le soleil, peints une fois. --- */
	const peindre = (l, h, faire) => { const c = document.createElement('canvas'); c.width = l; c.height = h; faire(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
	const h = hasard(5);
	const papier = peindre(1024, 640, (p, l, H) => {
		p.fillStyle = PAPIER; p.fillRect(0, 0, l, H);
		for (let i = 0; i < 90; i += 1) { const x = h() * l, y = h() * H, r = 60 + h() * 170, g = p.createRadialGradient(x, y, 0, x, y, r), a = .05 + h() * .06, t = h() < .5 ? '255 252 243' : '205 184 150'; g.addColorStop(0, `rgb(${t} / ${a})`); g.addColorStop(1, `rgb(${t} / 0)`); p.fillStyle = g; p.fillRect(x - r, y - r, 2 * r, 2 * r); }
		/* Les fibres du mûrier. */
		for (let i = 0; i < 520; i += 1) { const x = h() * l, y = h() * H, a = h() * 6.3, d = 14 + h() * 60; p.strokeStyle = h() < .6 ? `rgb(255 253 246 / ${.12 + h() * .3})` : `rgb(150 122 84 / ${.05 + h() * .13})`; p.lineWidth = .4 + h() * 1; p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + Math.cos(a) * d * .5 + h() * 18 - 9, y + Math.sin(a) * d * .5 + h() * 18 - 9, x + Math.cos(a) * d, y + Math.sin(a) * d); p.stroke(); }
	});
	const soleil = peindre(512, 512, (p, l) => {
		p.fillStyle = '#d5321b'; p.beginPath(); p.arc(l / 2, l / 2, l / 2 - 4, 0, 7); p.fill();
		p.globalCompositeOperation = 'destination-out';
		/* L'encre s'épuise vers le bas, par passages du rouleau. */
		const g = p.createLinearGradient(0, l * .45, 0, l); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, 'rgb(0 0 0 / .62)'); p.fillStyle = g; p.fillRect(0, 0, l, l);
		for (let i = 0; i < 46; i += 1) { const y = l * (.42 + h() * .5), x = h() * l, e = 40 + h() * 170, b = 2 + h() * 8, r = p.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgb(0 0 0 / ${.1 + h() * .25})`); r.addColorStop(1, 'rgb(0 0 0 / 0)'); p.save(); p.translate(x, y); p.scale(e, b); p.fillStyle = r; p.fillRect(-1, -1, 2, 2); p.restore(); }
		for (let i = 0; i < 2600; i += 1) { p.fillStyle = `rgb(0 0 0 / ${h() * .22})`; p.fillRect(h() * l, h() * l, 1.6, 1.6); }
	});
	const plan = (map, l, H, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(l, H), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); o.position.z = z; camera.add(o); return o; };
	const fond = plan(papier, 1.6, 1, -13.2), astre = plan(soleil, 1, 1, -9.2);
	fond.renderOrder = -2; astre.renderOrder = -1;
	await souffler();

	/* --- La terre, son eau, et ce qu'elle porte. --- */
	const terreSeule = new THREE.Group(), tas = [];
	scene.add(terreSeule);
	/* Une matière d'encre dont on change la couleur avant que la lumière ne la prenne. */
	const tisser = (m, nom, avant, apres = '') => { const faire = m.onBeforeCompile; m.onBeforeCompile = (s) => { faire(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>${avant}`).replace('float eau =', `${apres}\n float eau =`); }; m.customProgramCacheKey = () => `encre-${nom}`; return m; };
	const J = LIEUX.jardin.toArray().map((v) => v.toFixed(4)).join(',');
	/* Le sable du jardin : le râteau y a tracé ses cercles. */
	const sol = tisser(matiere({ grain: .34, trait: .5 }), 'sol', '', `
		float a = distance(normalize(vLieu), vec3(${J})), sable = 1. - smoothstep(${(JARDIN - .035).toFixed(3)}, ${(JARDIN - .01).toFixed(3)}, a);
		recu = mix(recu, recu * .62 + .36 + .1 * sin(a * 300.), sable);`);
	/* L'eau : un lavis d'indigo, des filets de papier qui suivent le courant, l'écume au bord. vColor : l'arc, l'écart au milieu, et si c'est l'étang. */
	const onde = tisser(matiere({ grain: .1, clair: .5 }), 'onde', `
		float etang = vColor.b, bord = abs(vColor.g), s = vColor.r, t = cabTemps;
		float fil = cabB(vec3(s * 13. - t * .9, vColor.g * 5. + sin(s * 22. - t) * .3, t * .15)), trait = smoothstep(.61, .67, fil) * (1. - smoothstep(.7, .95, bord));
		float cercle = smoothstep(.86, .97, sin(s * 210. - t * 1.3 + cabB(vLieu * 9.) * 5.) * .5 + .5) * smoothstep(.35, .62, cabB(vLieu * 22. + t * .1));
		float lavis = cabB(vLieu * 16.) * .5 + cabB(vLieu * 40.) * .2;
		diffuseColor.rgb = mix(vec3(.16, .27, .5), vec3(.42, .56, .72), lavis);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .92, .85), max(mix(trait, cercle, etang) * .9, (1. - etang) * smoothstep(.62, .78, bord + (cabB(vLieu * 60. + vec3(t * .4)) - .5) * .3) * .75));`);
	const pousser = terre(6); let sorti = pousser.next();
	while (!sorti.done) { await souffler(); sorti = pousser.next(); }
	const globe = new THREE.Mesh(sorti.value, sol), eau = new THREE.Mesh(CabDecor.onde().fondre(), onde);
	globe.receiveShadow = eau.receiveShadow = true;
	terreSeule.add(globe, eau);
	await souffler();
	for (const _ of CabDecor.planter(terreSeule, tas)) await souffler();
	commun.cabJardin.value.copy(LIEUX.jardin); commun.cabCode.value = 0;
	const COTE = .09, cube = CabCube(COTE), marche = CabMarche(cube, COTE);
	scene.add(marche.socle);
	marche.sage = calme;
	const lieux = CabLieux({ planete: terreSeule, marche, cube, camera, calme, question, dire: (mot) => s.signaler?.('mot', mot) });
	await souffler();

	/* --- Les feuilles au vent et les oiseaux, dans le ciel de la caméra. --- */
	const feuille = moule();
	CabDecor.feuille(feuille, new THREE.Object3D().matrix, '#d9341d');
	const FEUILLES = 14, vol = new THREE.InstancedMesh(feuille.fondre(), new THREE.MeshBasicMaterial({ color: '#d9341d', side: THREE.DoubleSide, toneMapped: false }), FEUILLES), pose = new THREE.Object3D();
	const chutes = Array.from({ length: FEUILLES }, () => ({ x: h() * 2 - 1, y: h(), z: .4 + h() * .8, v: .028 + h() * .03, t: .012 + h() * .013, s: h() * 6 }));
	vol.frustumCulled = false; camera.add(vol);
	const oiseaux = Array.from({ length: 7 }, () => {
		const o = new THREE.Group(), ailes = [-1, 1].map((c) => { const m = moule(); m.tri([.02, 0, 0], [-.035, 0, 0], [-.012, .012, c * .07], '#1d1a19').tri([.012, .006, c * .04], [-.022, .008, c * .055], [-.05, -.004, c * .15], '#1d1a19'); const a = new THREE.Mesh(m.fondre(), new THREE.MeshBasicMaterial({ color: '#1d1a19', side: THREE.DoubleSide })); o.add(a); return a; });
		o.scale.setScalar(.42 + h() * .34); camera.add(o);
		return { o, ailes, x: (h() - .5) * .62, y: (h() - .5) * .42, p: h() * 6 };
	});

	/* --- Ce qui bouge. --- */
	const neuf = () => new THREE.Object3D().quaternion, X = new V(1, 0, 0), Y = new V(0, 1, 0), pas = neuf(), droit = neuf(), oeil = neuf(), M = new THREE.Object3D().matrix;
	const melange = (a, b, k) => a + (b - a) * k, lisse = (k) => k * k * k * (k * (6 * k - 15) + 10), vers = (k, dt) => 1 - Math.exp(-dt * k);
	let temps = 0, tenue = false, repos = 9, la = false, ne = false, naissance = 0, plongee = 0, envie = false, bourrasque = 0, part = 1, rayon = 200, retour = 1, vague = 0, ratio = 1, taille = { l: 1, h: 1 }, tri = 9;
	const elan = { x: 0, y: 0 }, manette = { x: 0, y: 0 };
	/* Le regard : p, au-dessus de quoi elle se tient ; f, son avant, couché sur la boule ; l, d'où vient le jour. Tous glissent avec elle sans jamais pivoter d'eux-mêmes. */
	const regard = { p: new V(), f: new V(), l: new V(), sol: 1, air: 0 }, D = { p: new V(), q: neuf() }, L = { p: new V(), q: neuf() }, droite = new V(), vise = new V(), cap = new V(), triage = new V();
	const coucher = (v, p) => v.addScaledVector(p, -v.dot(p)).normalize();
	function partir() {
		marche.poser(LIEUX.naissance, coucher(new V(-.35, 1, 0), LIEUX.naissance));
		regard.p.copy(marche.p); regard.f.copy(coucher(new V(-.12, 1, 0), marche.p)); regard.l.copy(coucher(new V(-.8, .45, 0), marche.p)); regard.sol = marche.sol; regard.air = 0;
	}
	partir(); cube.melanger(8); cube.naitre(0);
	/* De loin, le doigt tourne la terre ; de près, il tourne autour du cube. */
	const pivoter = (x, y) => { oeil.multiply(pas.setFromAxisAngle(Y, -x)).multiply(pas.setFromAxisAngle(X, -y)).normalize(); };
	const orbiter = (x) => { regard.f.applyAxisAngle(regard.p, -x); };
	function tourner(dx, dy) { tenue = true; repos = 0; const x = dx / rayon, y = dy / rayon; if (la) { orbiter(x * 1.4); elan.x = elan.x * .6 + x * 24; elan.y = 0; return; } pivoter(x, y); elan.x = elan.x * .6 + x * 24; elan.y = elan.y * .6 + y * 24; }
	function lancer() { if (la) return; la = true; lieux.holo.disperser(); ne = false; naissance = calme ? 1 : 0; if (calme) { plongee = 1; cube.naitre(1); } elan.x = elan.y = 0; }
	function ranger() { la = ne = envie = tenue = false; naissance = plongee = 0; manette.x = manette.y = elan.x = elan.y = 0; repos = 9; oeil.identity(); cube.naitre(0); partir(); lieux.holo.former(); vivre(0); }
	const piloter = (x, y) => { manette.x = x; manette.y = y; };
	function sauter() { if (la) envie = true; }
	function cadrer(l, H) {
		taille = { l, h: H }; ratio = l / H;
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * part);
		rendu.setSize(l, H, false);
		{ const k = Math.min(devicePixelRatio, 2) * part; commun.cabCase.value.set(7.6 * k, 12 * k); }
		camera.aspect = ratio;
		rayon = H / 3.32;
	}
	/* La place de la caméra, de loin puis de près ; entre les deux, elle plonge en suivant la boule. */
	function placer(dt) {
		const k = lisse(plongee);
		L.p.set(0, LOIN.y, LOIN.z).applyQuaternion(oeil); L.q.copy(oeil);
		/* Sur un petit écran, elle s'approche. */
		const pres = (taille.h < 330 ? .84 : 1) * (1 - .3 * vague), u = regard.p, recul = (1 + regard.air * .55) * pres;
		D.p.copy(u).multiplyScalar(regard.sol + PRES.haut * recul).addScaledVector(regard.f, -PRES.recul * recul);
		/* Jamais dans une montagne. */
		const dir = D.p.clone().normalize(), bas = 1 + hauteur(dir) + .3; if (D.p.length() < bas) D.p.setLength(bas);
		vise.copy(u).multiplyScalar(regard.sol + .02 + regard.air * .5).addScaledVector(regard.f, .15);
		D.q.setFromRotationMatrix(M.lookAt(D.p, vise, u));
		if (!k) { camera.position.copy(L.p); camera.quaternion.copy(L.q); }
		else if (k === 1) { camera.position.copy(D.p); camera.quaternion.copy(D.q); }
		else { const a = L.p.length(), b = D.p.length(); camera.position.copy(L.p).normalize().lerp(D.p.clone().normalize(), k).normalize().multiplyScalar(1 + (a - 1) * ((b - 1) / (a - 1)) ** k); camera.quaternion.copy(L.q).slerp(D.q, k); }
		const champ = melange(LOIN.champ, PRES.champ, k), haut = 2 * Math.tan(champ * PI / 360) * 13.2;
		camera.fov = champ; camera.updateProjectionMatrix();
		fond.scale.setScalar(Math.max(ratio / 1.6, 1) * haut * 1.01);
		astre.position.set(...LOIN.soleil.map((v, i) => melange(v, PRES.soleil[i], k))); astre.scale.setScalar(melange(LOIN.disque, PRES.disque, k));
		commun.cabPres.value = melange(LOIN.pres, PRES.pres * recul, k); commun.cabLoin.value = melange(LOIN.perdu, PRES.perdu * recul, k);
		/* Le jour vient de la gauche, un peu derrière nous ; ses ombres se resserrent autour du cube. */
		const ou = lampe.target.position.set(0, 0, 0).lerp(marche.socle.position, k), loin = triage.set(-2.6, 3.24, 4).applyQuaternion(oeil).normalize(), proche = vise.copy(u).multiplyScalar(.82).addScaledVector(regard.l, .62).normalize();
		lampe.position.copy(ou).addScaledVector(loin.lerp(proche, k).normalize(), 5);
		jour.position.copy(droite.set(0, 1, 0).applyQuaternion(oeil).lerp(u, k));
		commun.cabVoir.value = la ? k : 0;
		const w = melange(LOIN.ombre, PRES.ombre, k), c = lampe.shadow.camera;
		if (c.right !== w) { Object.assign(c, { left: -w, right: w, top: w, bottom: -w }); c.updateProjectionMatrix(); }
		/* Ne garder que la face qu'on voit : l'autre moitié du monde n'est pas dessinée. */
		if ((tri += dt) > .15 || k < 1) { tri = 0; triage.copy(camera.position).normalize(); const seuil = melange(-.25, .28, k); for (const t of tas) t?.trier(triage, seuil); }
	}
	function vivre(dt, dessiner = true) {
		temps += dt; repos += dt;
		commun.cabTemps.value = calme ? 0 : temps;
		if (!tenue) {
			const f = Math.exp(-dt * 1.9);
			if (la) orbiter(elan.x * dt); else pivoter(elan.x * dt, elan.y * dt);
			elan.x *= f; elan.y *= f;
			if (!la && repos > 5) oeil.slerp(droit, vers(1.1 * Math.min(1, (repos - 5) / 3), dt));
		}
		if (la) {
			plongee = Math.min(1, plongee + dt / 2.3);
			if (naissance < 1) { naissance = Math.min(1, naissance + (plongee > .3 ? dt / 1.5 : 0)); cube.naitre(naissance); if (naissance > .1) bourrasque = Math.max(bourrasque, .6); }
			if (!ne && naissance === 1 && plongee > .93) { ne = true; marche.saluer(); s.signaler?.('ne'); }
			/* Son cap, vu de l'écran. De côté, la caméra tourne doucement avec lui. */
			const force = Math.hypot(manette.x, manette.y);
			droite.copy(regard.f).cross(regard.p);
			cap.set(0, 0, 0).addScaledVector(regard.f, manette.y).addScaledVector(droite, manette.x);
			const quoi = ne ? marche.avancer(dt, force > .2 && !lieux.visite ? coucher(cap, marche.p).clone() : null, envie) : '';
			envie = false;
			if (force > .2 && ne && !lieux.visite) { orbiter(manette.x * (manette.y < -.3 ? .3 : .62) * dt * marche.elan); }
			if (quoi === 'part') { if (!cube.occupe && cube.mele) cube.resoudre(); bourrasque = Math.max(bourrasque, .6); }
			if (quoi === 'touche') { bourrasque = 1; s.signaler?.('touche'); if (!cube.occupe && cube.mele < 5) { const [a, b] = marche.ciel(); cube.tourner((a + 1) % 3, b, 1, true); } }
			if (quoi === 'reve' && !cube.occupe) { const [axe, sens] = marche.ciel(); if (cube.mele < 12) cube.tourner(axe, sens, cube.hasard() < .5 ? -1 : 1); }
			if (quoi) lieux.arrive(quoi);
			cube.vivre(dt);
		}
		/* Elle le suit avec un temps de retard, par-dessus ses pas ; un lieu qui s'éveille l'attire un instant. */
		const visite = lieux.visite; retour = visite ? 0 : Math.min(1, retour + dt * .8); regard.p.lerp(visite?.p ?? marche.p, vers(visite ? 3 : 2.6 + 3.4 * retour, dt)).normalize(); regard.sol += ((visite ? 1.03 : marche.sol) - regard.sol) * vers(5, dt); const air = visite ? .3 : marche.air; regard.air += (air - regard.air) * vers(air > regard.air && !visite ? 7 : 3.5, dt);
		coucher(regard.f, regard.p); coucher(regard.l, regard.p);
		const voir = visite?.cap ?? lieux.cadrer; if (voir) { const v = coucher(voir.clone(), regard.p), a = Math.atan2(-v.dot(droite.copy(regard.f).cross(regard.p)), v.dot(regard.f)); regard.f.applyAxisAngle(regard.p, a * vers(2.6, dt)); }
		/* Ce qu'on regarde, et devant quoi rien ne reste : le cube, ou l'hologramme pendant une visite. */
		commun.cabCube.value.copy(la ? (visite ? lieux.holo.lieu : marche.socle.position) : Y).multiplyScalar(la ? 1 : 9);
		/* Il devient la vague : elle s'approche pour le voir. */
		vague += ((marche.onde > 0 ? 1 : 0) - vague) * vers(2.4, dt);
		placer(dt);
		camera.updateMatrixWorld();
		lieux.vivre(dt, calme ? 0 : temps, ne);
		bourrasque *= Math.exp(-dt * .6);

		/* Quelques feuilles traversent le ciel en tombant, chacune son chemin. */
		const k = lisse(plongee), large = 1.66 * ratio;
		vol.visible = !calme;
		chutes.forEach((c, i) => {
			const y = (c.y + temps * c.v) % 1;
			pose.position.set((c.x * .95 + .3 * (y - .5)) * large + Math.sin(temps * .7 + c.s) * .05, 1.59 - 3.4 * y, c.z - LOIN.z).multiplyScalar(melange(1, .8, k));
			pose.rotation.set(temps * .9 + c.s, c.s + temps * .5, temps * .7);
			pose.scale.setScalar(c.t * melange(1, 1.3, k)); pose.updateMatrix(); vol.setMatrixAt(i, pose.matrix);
		});
		vol.instanceMatrix.needsUpdate = true;
		/* Les oiseaux tournent devant le soleil ; un saut les disperse. */
		oiseaux.forEach(({ o, ailes, x, y, p }, i) => {
			const a = temps * .16 + p, loin = (1 + .7 * bourrasque) * melange(1, 1.5, k), z = 8.4 / 9.2;
			o.position.set(astre.position.x * z + (x + Math.cos(a) * .12) * loin, astre.position.y * z + (y + .02 + Math.sin(a * 1.3) * .06) * loin + .1 * bourrasque, -8.4);
			o.rotation.set(.55, .5 + .3 * Math.sin(a), .1);
			const bat = Math.sin(temps * (7 + i * .4) + p) * (.35 + .3 * Math.max(bourrasque, Math.sin(temps * .4 + p)));
			ailes[0].rotation.x = bat; ailes[1].rotation.x = -bat;
		});
		if (dessiner) rendu.render(scene, camera);
	}
	const s = {
		toile, cadrer, tourner, lacher: () => { tenue = false; }, retenir: () => { elan.x = elan.y = 0; }, lancer, ranger, piloter, sauter, saluer: () => { if (ne) { marche.danser(); cube.couronne(marche.ciel()); } }, vivre, signaler: null,
		get la() { return la; }, get ne() { return ne; }, cube, marche, lieux, camera, regard, finesse: (k) => { part = k; cadrer(taille.l, taille.h); }, get part() { return part; }, rendu,
	};
	cadrer(2, 2); vivre(0, false);
	await lieux.pret;
	await rendu.compileAsync(scene, camera);
	return s;
};
