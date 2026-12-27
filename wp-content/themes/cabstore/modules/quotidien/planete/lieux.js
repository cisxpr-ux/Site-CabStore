/*
 * Ce qu'il y a à trouver en se promenant, et ce qui se passe quand on y est. Rien ne se perd, rien ne se compte à l'écran : la planète garde la trace.
 *   - trois lettres, S, E et A, sur la colline, sur l'îlot, au-dessus du tambour : prises, elles volent jusqu'à l'hologramme du jardin (hologramme.js), et la caméra va les y voir arriver : la première lève une vague, la deuxième l'autre, la troisième en fait le vrai logo de SEA,
 *     et la planète entière s'écrit en caractères, un moment ; ensuite, une dalle au bord du sable la fait passer de l'encre au code ;
 *   - le tambour, qui lance très haut ; la borne d'arcade et le phare, qu'une dalle rouge allume ; les lanternes, qui prennent feu quand on les frôle ; les tas de feuilles, qu'on traverse ; le sable, qui garde les pas.
 *   const l = CabLieux({ planete, marche, cube, camera, dire })   dire(mot) : ce que SEA écrit ; question : l'image posée sur le tambour
 *   l.vivre(dt, temps, actif) · l.arrive(quoi)                    quoi : ce que rend marche.avancer · l.fete(p, n)   n feuilles s'envolent de p · l.cadrer : le cap que la caméra doit prendre, ou null · l.gloire : le nom entier est levé · l.visite : la place que la caméra va voir, ou null · l.pret : l'image du tambour est là · l.nom : les lettres trouvées
 */
window.CabLieux = ({ planete, marche, cube, camera, dire, question = '', calme = false }) => {
	const { moule, matiere, hasard } = CabEncre, { LIEUX, JARDIN, autour, vers, pays, hauteur, gener, jardin } = CabRelief, { feuille, lanternes, semer } = CabDecor;
	const V = THREE.Vector3, PI = Math.PI, Y = new V(0, 1, 0), M = new THREE.Object3D().matrix, h = hasard(12), ENCRE = '#26221f', ROUGE = '#cf2a17', CREME = '#efe6d6';
	const bois = matiere({ grain: .22 }), vif = matiere({ grain: .1, clair: .34, franc: true }), plat = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
	const fondu = (k) => k * k * (3 - 2 * k);
	const ajouter = (ou, m, matiere) => { const o = new THREE.Mesh(m.fondre?.() ?? m, matiere); o.castShadow = o.receiveShadow = true; ou.add(o); return o; };
	/* Debout à cette place, tourné vers une autre : y vers le ciel, z devant. */
	function debout(p, cible, haut = pays(p)) {
		const g = new THREE.Group(), z = cible.clone().addScaledVector(p, -cible.dot(p)).normalize();
		g.quaternion.setFromRotationMatrix(M.makeBasis(p.clone().cross(z), p, z)); g.position.copy(p).multiplyScalar(1 + haut);
		planete.add(g);
		return g;
	}
	const rond = (m, y, r, y2, r2, t, n = 12) => { for (let i = 0; i < n; i += 1) { const [a, b] = [i / n * 2 * PI, (i + 1) / n * 2 * PI], q = (w, q, y) => [Math.cos(w) * q, y, Math.sin(w) * q]; m.quad(q(a, r, y), q(a, r2, y2), q(b, r2, y2), q(b, r, y), t); } return m; };

	/* --- Les feuilles qu'on soulève : un seul tas, réutilisé. --- */
	const FEUILLES = 130, une = moule(), pose = new THREE.Object3D();
	feuille(une, M.identity(), '#d9341d');
	const vol = new THREE.InstancedMesh(une.fondre(), matiere({ grain: .1, double: true }), FEUILLES), brins = Array.from({ length: FEUILLES }, () => ({ p: new V(), v: new V(), t: 9, vie: 1, taille: 0, r: 0 }));
	vol.frustumCulled = false; planete.add(vol);
	let suivante = 0, volent = true;
	function fete(p, n, force = 1) {
		for (let i = 0; i < n; i += 1) {
			const b = brins[suivante = (suivante + 1) % FEUILLES], a = h() * 2 * PI, c = autour(p, .01, a).sub(p).normalize();
			b.p.copy(p).multiplyScalar(1 + hauteur(p) + .015).addScaledVector(c, h() * .05); b.v.copy(p).multiplyScalar((.25 + h() * .5) * force).addScaledVector(c, (.05 + h() * .3) * force);
			b.t = 0; b.vie = 1.5 + h() * 1.6; b.taille = .011 + h() * .01; b.r = h() * 6;
		}
		volent = true;
	}
	function souffler(dt) {
		if (!volent) return;
		volent = false;
		brins.forEach((b, i) => {
			b.t += dt;
			const k = b.t / b.vie;
			if (k < 1) {
				volent = true;
				const r = b.p.length(), bas = 1 + pays(b.p.clone().divideScalar(r)) + .008;
				/* Légères : l'air les retient, elles planent en se balançant. */
				b.v.addScaledVector(b.p, -.62 * dt / r).multiplyScalar(Math.exp(-dt * 1.5)); b.p.addScaledVector(b.v, dt);
				if (r < bas) { b.p.setLength(bas); b.v.multiplyScalar(.2); } else b.r += dt * 5;
			}
			pose.position.copy(b.p); pose.rotation.set(b.r, b.r * .6, b.r * 1.3); pose.scale.setScalar(k < 1 ? b.taille * Math.min(1, (1 - k) * 4) : 1e-5); pose.updateMatrix(); vol.setMatrixAt(i, pose.matrix);
		});
		vol.instanceMatrix.needsUpdate = true;
	}

	/* --- Les ronds d'encre d'un atterrissage, et les pas dans le sable. --- */
	const peindre = (l, H, faire) => { const c = document.createElement('canvas'); c.width = l; c.height = H; faire(c.getContext('2d'), l, H); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
	const cercle = peindre(128, 128, (p) => { for (let i = 0; i < 150; i += 1) { const a = i / 150 * 2 * PI + h() * .1, r = 52 + (h() - .5) * 11; p.strokeStyle = `rgb(60 52 46 / ${.15 + h() * .5})`; p.lineWidth = .6 + h() * 2; p.beginPath(); p.arc(64, 64, r, a, a + .12 + h() * .3); p.stroke(); } });
	const couche = (map, taille, n) => Array.from({ length: n }, () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), plat({ map, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.visible = false; planete.add(o); return o; });
	const ronds = couche(cercle, 1, 3).map((o) => ({ o, t: 9 })), coucher = (o, p, haut, tour = 0) => { o.quaternion.setFromUnitVectors(new V(0, 0, 1), p); o.rotateZ(tour); o.position.copy(p).multiplyScalar(1 + haut); };
	let rondSuivant = 0;
	function choc(p, r) { const c = ronds[rondSuivant = (rondSuivant + 1) % 3]; coucher(c.o, p, marche.sol - 1 + .004, h() * 6); c.t = 0; c.r = r; c.o.visible = true; }
	const PAS = 48, empreinte = new THREE.InstancedMesh(new THREE.PlaneGeometry(.076, .076), plat({ map: peindre(64, 64, (p) => { p.fillStyle = 'rgb(122 104 76 / .5)'; p.beginPath(); p.roundRect(3, 3, 58, 58, 12); p.fill(); p.fillStyle = 'rgb(122 104 76 / .34)'; for (const x of [8, 26, 44]) for (const y of [8, 26, 44]) { p.beginPath(); p.roundRect(x, y, 13, 13, 3); p.fill(); } }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), PAS);
	let traces = 0; empreinte.count = 0; empreinte.frustumCulled = false; planete.add(empreinte);
	function marquer(p, cap) { const z = cap.clone().cross(p), o = pose; o.quaternion.setFromRotationMatrix(M.makeBasis(cap.clone(), z.negate(), p)); o.position.copy(p).multiplyScalar(1 + pays(p) + .0035); o.scale.setScalar(1); o.updateMatrix(); empreinte.setMatrixAt(traces % PAS, o.matrix); traces += 1; empreinte.count = Math.min(PAS, traces); empreinte.instanceMatrix.needsUpdate = true; }

	/* --- Les trois lettres, en petits cubes, aux couleurs de SEA. --- */
	const DESSIN = { S: '01111 10000 10000 01110 00001 00001 11110', E: '11111 10000 10000 11110 10000 10000 11111', A: '01110 10001 10001 11111 10001 10001 10001' };
	const COULEURS = [[.36, .13, .62], [.1, .6, .72], [.96, .72, .06], [.93, .33, .2], [.5, .2, .78]];
	function lettre(nom, epais) {
		const m = moule(), c = .0125;
		DESSIN[nom].split(' ').forEach((rangee, y) => [...rangee].forEach((plein, x) => { if (plein === '1') m.pave(c * .9, c * .9, epais, (x - 2) * c, (3 - y) * c, 0, COULEURS[Math.floor(x * .8 + y * .55 + (x * 7 + y * 3) % 2 * .7) % 5]); }));
		return m;
	}
	const lettres = [['S', LIEUX.colline, .1], ['E', LIEUX.etang, .1], ['A', LIEUX.tambour, .57]].map(([nom, p, haut], i) => {
		const o = ajouter(planete, lettre(nom, .0125), vif), socle = haut < .2 ? debout(p, Y) : null;
		/* Sa pierre, basse et ronde. */
		if (socle) ajouter(socle, rond(rond(moule(), -.02, .05, .012, .044, '#8f887d'), .012, .044, .0121, .001, '#b8b1a4'), matiere({ grain: .6 }));
		return { nom, p, haut, o, prise: 0, t: 0, de: new V() };
	});
	const holo = CabHologramme({ planete, camera, matiere, place: LIEUX.jardin, sol: pays(LIEUX.jardin), calme }), loin = new V();
	/* La caméra va voir le jardin, d'où le cube vient, le temps qu'il s'y passe quelque chose. */
	let visite = null;
	const voirJardin = (temps) => { const J = LIEUX.jardin, v = marche.p.clone().addScaledVector(J, -marche.p.dot(J)).normalize(), p = J.clone().multiplyScalar(Math.cos(.36)).addScaledVector(v, Math.sin(.36)); visite = { p, cap: J.clone().sub(p), temps }; };
	function prendre(l) { l.prise = 1; l.t = 0; l.de.copy(l.o.position); fete(l.p, 14, .8); marche.danser(); voirJardin(2.1 + holo.duree + (lettres.every((x) => x.prise) ? 1.2 : .9)); dire(lettres.map((x) => (x.prise ? x.nom : '_')).join('')); }

	/* --- Le tambour : une caisse de laque, une peau crème, ses clous. --- */
	const PEAU = .05, tambour = debout(LIEUX.tambour, LIEUX.jardin);
	{ const m = moule(), n = 28, r = .098; rond(m, -.02, r * .92, .012, r * 1.06, '#a3210f', n); rond(m, .012, r * 1.06, .034, r * 1.04, '#bf2814', n); rond(m, .034, r * 1.04, PEAU - .002, r * .98, '#a3210f', n);
		for (const y of [.004, .04]) for (let i = 0; i < 26; i += 1) { const a = i / 26 * 2 * PI, q = r * 1.03; m.pave(.005, .005, .005, Math.cos(a) * q, y, Math.sin(a) * q, ENCRE); } ajouter(tambour, m, bois); }
	const peau = ajouter(tambour, new THREE.CylinderGeometry(.095, .095, .004, 40), matiere({ grain: .08, clair: .2 }));
	peau.geometry.setAttribute('color', new peau.geometry.attributes.position.constructor(new Float32Array(peau.geometry.attributes.position.count * 3).map((_, i) => [.93, .88, .78][i % 3]), 3));
	peau.position.y = PEAU;
	/* Sur la peau, un point d'interrogation de laque violette : que se passe-t-il si l'on saute dessus ? */
	const sceau = new THREE.Mesh(new THREE.PlaneGeometry(.15, .15), plat({ transparent: true, depthWrite: false })); sceau.visible = false;
	let pret = null;
	if (question) { const image = new Image(); image.src = question; pret = image.decode().then(() => { sceau.material.map = peindre(384, 384, (p) => p.drawImage(image, 0, 0, 384, 384)); sceau.material.needsUpdate = true; sceau.visible = true; }, () => {}); }
	sceau.rotation.x = -PI / 2; sceau.position.y = .0026; peau.add(sceau);
	CabRelief.porter({ p: LIEUX.tambour, r: .098, haut: PEAU + .002 }); for (const l of lettres) if (l.haut < .2) CabRelief.porter({ p: l.p, r: .05, haut: .0121 });
	marche.dalle(LIEUX.tambour, .115, PEAU); marche.dalle(LIEUX.etang, .1, 1e-4); gener({ p: LIEUX.tambour, r: .075, haut: .05 });
	let frappe = 9;

	/* --- La dalle rouge : le même bouton que celui des Jeux, posé dans l'herbe. --- */
	function dalle(p, faire) {
		const g = debout(p, Y), m = moule(), b = moule();
		rond(m, -.02, .062, .008, .059, ENCRE, 24); rond(m, .008, .059, .0085, .046, '#3a3531', 24); ajouter(g, m, bois);
		rond(b, 0, .045, .014, .044, '#b31f10', 24); rond(b, .014, .044, .017, .038, '#e23a22', 24); rond(b, .017, .038, .0172, .001, '#d9301b', 24);
		const o = ajouter(g, b, vif);
		marche.dalle(p, .072); CabRelief.porter({ p, r: .06, haut: .0085 });
		return { p, o, bas: 0, faire, dessus: false };
	}

	/* --- La borne d'arcade. Son écran est un vrai petit écran : 64 points sur 48. --- */
	const face = autour(LIEUX.arcade, .125, PI * 1.08), borne = debout(LIEUX.arcade, face);
	{
		const m = moule(), L = .07, PROFIL = [[-.06, -.02], [-.06, .29], [.04, .3], [.048, .252], [-.004, .236], [.024, .142], [.074, .122], [.07, .1], [.048, .09], [.044, -.02]];
		for (const c of [-1, 1]) for (const [x, sens] of [[L + .007, 1], [L, -1]]) PROFIL.forEach((a, i) => { const b = PROFIL[(i + 1) % PROFIL.length], q = [[c * x, .16, -.025], [c * x, a[1], a[0]], [c * x, b[1], b[0]]]; m.tri(...(c * sens > 0 ? [q[0], q[2], q[1]] : q), ROUGE); });
		PROFIL.forEach((a, i) => { const b = PROFIL[(i + 1) % PROFIL.length]; for (const [d, l, t] of [[0, L + .007, '#8d1a10'], [.005, L, ENCRE]]) { const s = (z) => z - Math.sign(z + .01) * d, [A, B] = [[s(a[0]), a[1] - d * .4], [s(b[0]), b[1] - d * .4]]; if (!d) for (const c of [-1, 1]) m.quad([c * L, A[1], A[0]], [c * l, A[1], A[0]], [c * l, B[1], B[0]], [c * L, B[1], B[0]], t); else m.quad([-l, A[1], A[0]], [-l, B[1], B[0]], [l, B[1], B[0]], [l, A[1], A[0]], t); } });
		/* Le manche, sa boule, et trois boutons. */
		m.tube([[-.034, .13, .044], [-.03, .158, .046]], .0032, '#8f887d', 6).tube([[-.03, .154, .046], [-.0296, .158, .046], [-.0293, .166, .046], [-.029, .171, .046]], [.003, .0088, .0088, .002], '#e23a22', 9);
		for (const [x, z, t] of [[.008, .05, '#e2a32c'], [.028, .044, '#f6eedd'], [.047, .038, '#27468f']]) m.tube([[x, .128, z], [x + .001, .1395, z + .003], [x + .0011, .14, z + .003]], [.0072, .0066, .001], t, 10);
		ajouter(borne, m, matiere({ grain: .2, clair: .1, double: true }));
	}
	gener({ p: LIEUX.arcade, r: .062, haut: .4 });
	const ecran = document.createElement('canvas'); ecran.width = 64; ecran.height = 48;
	const pixels = new THREE.CanvasTexture(ecran), e = ecran.getContext('2d'); pixels.magFilter = 1003; pixels.colorSpace = THREE.SRGBColorSpace;
	const vitre = new THREE.Mesh(new THREE.PlaneGeometry(.122, .09), plat({ map: pixels })); vitre.position.set(0, .189, .0165); vitre.rotation.x = -.29; borne.add(vitre);
	const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(.128, .034), plat({ color: '#6b635a', map: peindre(256, 68, (p) => { p.fillStyle = '#f6eedd'; p.fillRect(0, 0, 256, 68); p.fillStyle = '#cf2a17'; p.font = '600 50px "Funnel Display", sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('CAB', 128, 37); p.fillRect(16, 31, 42, 6); p.fillRect(198, 31, 42, 6); }) })); enseigne.position.set(0, .275, .0465); enseigne.rotation.x = -.165; borne.add(enseigne);
	let jeu = -1, allume = 0, image = -1;
	const JEUX = [
		/* Un cube court et saute par-dessus les pieux. */
		(n) => { e.fillStyle = '#17204a'; e.fillRect(0, 0, 64, 48); e.fillStyle = '#d5321b'; e.beginPath(); e.arc(46, 15, 8, 0, 7); e.fill(); e.fillStyle = '#17204a'; for (const y of [16, 19, 22]) e.fillRect(36, y, 20, 1); e.fillStyle = '#27468f'; for (let x = 0; x < 64; x += 1) e.fillRect(x, 33 - Math.round(4 * Math.abs(Math.sin((x + n * .4) * .09))), 1, 10); e.fillStyle = '#f6eedd'; e.fillRect(0, 41, 64, 7); e.fillStyle = '#2c7a5b'; for (let i = -1; i < 4; i += 1) { const x = ((i * 26 - n * 1.5) % 104 + 104) % 104 - 20; e.fillRect(Math.round(x), 35, 5, 6); } const saut = Math.max(0, Math.sin(((n * 1.5 + 5) % 26) / 26 * PI * 1.5 - .5)); const y = 34 - Math.round(12 * saut); for (const [a, b, t] of [[0, 0, '#d8331c'], [4, 0, '#e2a32c'], [0, 4, '#f6eedd'], [4, 4, '#e79a93']]) { e.fillStyle = t; e.fillRect(12 + a, y + b, 3, 3); } },
		/* Les briques tombent et s'emboîtent. */
		(n) => { e.fillStyle = '#1c1917'; e.fillRect(0, 0, 64, 48); const T = ['#d8331c', '#e2a32c', '#27468f', '#2c7a5b', '#e79a93', '#f6eedd'], t = Math.floor(n / 8), haut = (c) => 1 + ((c * 5 + Math.floor(t / 10)) % 4); for (let c = 0; c < 10; c += 1) for (let k = 0; k < haut(c); k += 1) { e.fillStyle = T[(c * 3 + k + Math.floor(t / 10)) % 6]; e.fillRect(7 + c * 5, 43 - k * 5, 4, 4); } const c = (Math.floor(t / 10) * 7) % 8, y = (t % 10) * 4 - 2; e.fillStyle = T[Math.floor(t / 10) % 6]; for (const [a, b] of [[0, 0], [1, 0], [2, 0], [1, 1]]) e.fillRect(7 + (c + a) * 5, y + b * 5, 4, 4); },
		/* SEA, deux yeux dans ses lettres, regarde qui joue. */
		(n) => { e.fillStyle = '#1c1917'; e.fillRect(0, 0, 64, 48); for (let i = 0; i < 230; i += 1) { const y = 1 - 2 * (i + .5) / 230, r = Math.sqrt(1 - y * y), a = i * 2.4 + n * .06, z = Math.sin(a) * r; if (z < 0) continue; e.fillStyle = `rgb(${COULEURS[Math.floor((y * 1.1 + Math.sin(a - n * .06) * .5 + 2) * 1.6) % 5].map((v) => Math.round((v * .8 + .2) * 255)).join(' ')})`; e.fillRect(Math.round(31 + Math.cos(a) * r * 19), Math.round(23 + y * 19), 1, 2); } e.fillStyle = '#ffffff'; const clin = n % 40 > 36, x = Math.round(2 * Math.sin(n * .09)); for (const c of [-6, 4]) e.fillRect(32 + c + x, clin ? 23 : 19, 3, clin ? 1 : 9); },
	];
	e.fillStyle = '#2a2622'; e.fillRect(0, 0, 64, 48); e.fillStyle = '#37322c'; e.fillRect(0, 0, 64, 1);
	function ecranner(temps, dt) {
		if (jeu < 0) return;
		allume += dt;
		const n = Math.floor(temps * 15); if (n === image) return; image = n;
		JEUX[jeu](n);
		/* L'écran s'allume par une ligne, qui s'ouvre. */
		if (allume < .5) { const k = Math.round(24 * fondu(Math.max(0, allume - .15) / .35)); e.fillStyle = '#0f0d0c'; e.fillRect(0, 0, 64, 24 - k); e.fillRect(0, 24 + k, 64, 24 - k); e.fillStyle = '#ffffff'; const l = Math.min(1, allume / .15) * 32; e.fillRect(32 - l, 23, l * 2, allume < .3 ? 2 : 0); }
		pixels.needsUpdate = true;
	}

	/* --- Le phare. --- */
	const devant = autour(LIEUX.phare, .15, PI * .42), phare = debout(LIEUX.phare, devant), rayon = new THREE.Group();
	{
		const m = moule(), n = 18; rond(m, -.04, .085, .015, .074, '#8f887d', n); rond(m, .015, .074, .0151, .05, '#b3aca0', n);
		for (let i = 0; i < 6; i += 1) { const r = (k) => .056 - .02 * k / 6; rond(m, .015 + i * .055, r(i), .015 + (i + 1) * .055, r(i + 1), i % 2 ? ROUGE : CREME, n); }
		rond(m, .345, .036, .352, .054, ENCRE, n); rond(m, .352, .054, .358, .054, ENCRE, n); rond(m, .358, .054, .3581, .02, '#3a3531', n);
		for (let i = 0; i < 12; i += 1) { const a = i / 12 * 2 * PI, b = (i + 1) / 12 * 2 * PI, q = (w, y) => [Math.cos(w) * .051, y, Math.sin(w) * .051]; m.tube([q(a, .356), q(a, .384)], .0017, ENCRE, 4).tube([q(a, .384), q(b, .384)], .0019, ENCRE, 4); }
		for (let i = 0; i < 8; i += 1) { const a = i / 8 * 2 * PI; m.tube([[Math.cos(a) * .031, .358, Math.sin(a) * .031], [Math.cos(a) * .031, .418, Math.sin(a) * .031]], .0021, ENCRE, 4); }
		rond(m, .416, .001, .4161, .042, ENCRE, n); rond(m, .4161, .042, .446, .012, ROUGE, n); rond(m, .446, .012, .46, .004, ENCRE, n); m.tube([[0, .45, 0], [0, .5, 0]], .002, ENCRE, 4);
		m.pave(.026, .046, .012, 0, .037, .053, ENCRE); m.pave(.032, .006, .016, 0, .062, .053, ROUGE); for (const y of [.15, .26]) m.pave(.011, .018, .01, 0, y, .049 - (y - .015) * .0606 * 1.02, ENCRE);
		ajouter(phare, m, bois);
	}
	gener({ p: LIEUX.phare, r: .082, haut: .6 });
	const lampe = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .05, 12), plat({ color: '#cfc5b1' })); lampe.position.y = .387; phare.add(lampe);
	const lueur = peindre(256, 128, (p, l, H) => { const x = p.createLinearGradient(0, 0, l, 0); x.addColorStop(0, 'rgb(255 178 40 / .85)'); x.addColorStop(.35, 'rgb(255 190 70 / .4)'); x.addColorStop(1, 'rgb(255 205 110 / 0)'); p.fillStyle = x; p.beginPath(); p.moveTo(0, H * .44); p.lineTo(l, 0); p.lineTo(l, H); p.lineTo(0, H * .56); p.fill(); });
	for (const c of [0, PI]) for (const x of [0, PI / 2]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .34), plat({ map: lueur, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.geometry.translate(.585, 0, 0); o.rotation.order = 'YXZ'; o.rotation.set(x, c, 0); rayon.add(o); }
	rayon.position.y = .387; rayon.visible = false; phare.add(rayon);
	let feu = 0;

	const dalles = [
		dalle(face, () => { jeu = (jeu + 1) % JEUX.length; allume = calme ? 1 : 0; image = -1; enseigne.material.color.set('#ffffff'); montrer(face, LIEUX.arcade, 2.4); }),
		dalle(devant, () => { feu = feu || 1e-3; lampe.material.color.set('#ffb52e'); rayon.visible = true; montrer(devant, LIEUX.phare, 2.6); }),
	];
	/* De l'encre au code : une dalle au bord du sable, loin de tout chemin. */
	let ecrit = false, reste = 0, dit = false;
	const ecrire = (oui, temps = 0) => { ecrit = oui; reste = temps; };
	{ const bord = Array.from({ length: 48 }, (_, i) => autour(LIEUX.jardin, JARDIN + .1, i / 24 * PI)).filter((q) => CabRelief.libre(q) && CabRelief.eau(q) > .06).sort((a, b) => CabRelief.chemin(b).d - CabRelief.chemin(a).d)[0]; if (bord) dalles.push(dalle(bord, () => ecrire(!ecrit))); }
	/* La caméra se met en face de ce qui vient de s'allumer, un instant : le cap qui va de la dalle au lieu. */
	let vue = null;
	const montrer = (de, a, temps) => { vue = { cap: a.clone().sub(de), temps }; };

	/* --- Les flammes des lanternes, et les tas de feuilles. --- */
	const flammes = new THREE.InstancedMesh(moule().pave(.021, .026, .021, 0, 0, 0, '#ffffff').fondre(), matiere({ grain: 0, clair: 1 }), lanternes.length), feux = lanternes.map(({ p }, i) => { const o = pose; o.quaternion.setFromUnitVectors(Y, p); o.position.copy(p).multiplyScalar(1 + hauteur(p) + .089); o.scale.setScalar(1); o.updateMatrix(); flammes.setMatrixAt(i, o.matrix); flammes.setColorAt(i, new THREE.Color('#cfc5b1')); return { p, m: o.matrix.clone(), t: -1 }; });
	flammes.frustumCulled = false; planete.add(flammes);
	const VIVE = new THREE.Color('#ff7b1c'), PALE = new THREE.Color('#fff1b8'), braise = new THREE.Color();
	const amas = moule(); for (let i = 0; i < 90; i += 1) { const a = h() * 2 * PI, r = Math.sqrt(h()) * .068; pose.position.set(Math.cos(a) * r, .03 * (1 - (r / .07) ** 2) * (.5 + h() * .6) + .003, Math.sin(a) * r); pose.rotation.set((h() - .5) * .9, h() * 6, (h() - .5) * .9); pose.scale.setScalar(.012 + h() * .007); pose.updateMatrix(); feuille(amas, pose.matrix, ['#cf2a17', '#e23a22', '#b3200f', '#ee5233', '#e2a32c'][Math.floor(h() * 5)]); }
	const tas = [[24, 27], [3, 44], [44, -8], [10, -52], [-46, 34], [20, 128], [-14, -104], [48, 172], [-52, 172], [-2, -172]].map(([a, b]) => ({ p: vers(a, b), la: 1 })).filter(({ p }) => CabRelief.libre(p)), amasses = semer(planete, amas, tas.map(({ p }) => ({ p, taille: 1, cap: h() * 6, sol: CabRelief.appui(p) })), matiere({ grain: .15, double: true }), false);
	const echelle = new V();
	/* Le bouton de l'hologramme : dès que le cube est dessus, il s'élève et devient la vague. Resté là sans qu'on le touche, il recommence. */
	marche.dalle(LIEUX.jardin, .072);
	let onde = false, attente = 0;
	const surHolo = () => p.distanceTo(LIEUX.jardin) < .02, elever = () => { if (visite) return; marche.devenir(holo.haut - .045); if (marche.etat !== 'onde') return; onde = true; holo.ranger(cube.blocs, cube.corps); fete(LIEUX.jardin, 6, .6); };
	function onduler(dt, temps, actif) {
		attente = actif && marche.etat !== 'onde' && surHolo() ? attente + dt : 0;
		if (attente > 1.6 && !cube.occupe) elever();
		if (!onde) return;
		const k = calme && marche.onde > 0 ? 1 : marche.onde;
		holo.charger(marche.etat === 'onde' ? 1 : 0);
		cube.deplier(k, holo.places(cube.corps, temps, .09));
		if (marche.etat !== 'onde') { onde = false; cube.deplier(0); holo.charger(0); }
	}

	const p = marche.p;
	/* Ce que rend un pas : c'est là, et seulement là, que les choses arrivent. */
	function arrive(quoi) {
		if (quoi === 'touche') { choc(p, .3); fete(p, 5, .5); }
		if (quoi === 'touche' && p.distanceTo(LIEUX.tambour) < .03) { frappe = 0; marche.bondir({ loin: .3, haut: .62, temps: 1.65 }); fete(p, 10, .9); }
		if ((quoi === 'pose' || quoi === 'touche') && jardin(p) < JARDIN - .03) marquer(p, marche.cap);
		if (quoi === 'pose' || quoi === 'touche') for (const d of dalles) { const la = d.p.distanceTo(p) < .02; if (la && !d.dessus) { d.faire(); fete(d.p, 8, .7); } d.dessus = la; }
		if ((quoi === 'pose' || quoi === 'touche') && surHolo() && !onde) elever();
	}
	function vivre(dt, temps, actif) {
		souffler(dt);
		for (const c of ronds) if (c.t < 1) { c.t += dt / .55; const k = 1 - (1 - Math.min(1, c.t)) ** 3; c.o.scale.setScalar(.06 + c.r * k); c.o.material.opacity = .8 * (1 - k); if (c.t >= 1) c.o.visible = false; }
		/* Les lettres tournent sur elles-mêmes ; prise, une lettre vole jusqu'à SEA, au coin de l'écran. */
		lettres.forEach((l, i) => {
			if (!l.prise) {
				l.o.position.copy(l.p).multiplyScalar(1 + pays(l.p) + l.haut + .008 * Math.sin(temps * 1.8 + i)); l.o.quaternion.setFromUnitVectors(Y, l.p); l.o.rotateY(temps * 1.1 + i); l.o.scale.setScalar(1.15);
				/* Au sol, il suffit de passer dessous ; la troisième est trop haute pour qui ne vient pas du tambour. */
				if (actif && (l.haut > .2 ? marche.air > .42 && l.p.distanceTo(marche.p) < .2 : l.p.distanceTo(marche.p) < .085)) prendre(l);
				return;
			}
			if (l.t >= 1) return;
			l.t = Math.min(1, l.t + dt / 2.1);
			const k = fondu(l.t);
			loin.copy(holo.ou());
			/* Par-dessus l'horizon : elle suit la boule, un peu plus haut au milieu, et ralentit en arrivant. */
			const de = l.de.length(), a = loin.length(); l.o.position.copy(l.de).lerp(loin, k).setLength(de + (a - de) * k + .24 * Math.sin(k * PI));
			l.o.rotateY(dt * 13 * (1 - k)); l.o.scale.setScalar(1.15 * (1 + .9 * Math.sin(k * PI)) * (1 - .3 * k));
			if (l.t === 1) { l.o.visible = false; holo.recevoir(); for (let n = 0; n < 3; n += 1) fete(autour(LIEUX.jardin, .1, n * 2.1), lettres.every((x) => x.prise) ? 16 : 5, .9); if (lettres.every((x) => x.prise)) { marche.danser(); cube.couronne(marche.ciel(), 8); } }
		});
		holo.vivre(dt, temps, marche.socle.position);
		onduler(dt, temps, actif);
		/* Le signe formé, le code part du jardin et couvre toute la planète, puis se retire. La dalle le rappelle. */
		if (holo.signe && !dit) { dit = true; ecrire(true, 6.5); voirJardin(2.2); }
		if (reste > 0 && (reste -= dt) <= 0) ecrit = false;
		const front = CabEncre.matiere.commun.cabCode, but = ecrit ? 3.3 : 0;
		if (front.value !== but) front.value = calme ? but : but > front.value ? Math.min(but, front.value + dt * 1.15) : Math.max(but, front.value - dt * 1.7);
		if (visite && (visite.temps -= dt) < 0) visite = null;
		/* La peau du tambour vibre. */
		if (frappe < 1.2) { frappe += dt; const a = Math.exp(-frappe * 5) * Math.cos(frappe * 46); peau.position.y = PEAU - .02 * a; tambour.scale.set(1 + .05 * a, 1 - .08 * a, 1 + .05 * a); }
		for (const d of dalles) { d.bas += ((d.dessus ? 1 : 0) - d.bas) * (1 - Math.exp(-dt * 14)); d.o.position.y = .002 - .011 * d.bas; }
		ecranner(temps, dt);
		if (feu) { feu = Math.min(1, feu + dt / 1.2); rayon.rotation.y = temps * .8; rayon.scale.setScalar(fondu(feu)); }
		let change = false;
		feux.forEach((f, i) => {
			if (f.t < 0 && actif && f.p.distanceTo(p) < .17) f.t = 0;
			if (f.t < 0) return;
			f.t += dt; change = true;
			const k = Math.min(1, f.t / .4); pose.matrix.copy(f.m).scale(echelle.setScalar(1 + .7 * Math.sin(k * PI))); flammes.setMatrixAt(i, pose.matrix); flammes.setColorAt(i, braise.copy(VIVE).lerp(PALE, .5 * (1 - k) + .16 + .13 * Math.sin(temps * 9 + i * 2)));
		});
		if (change) { flammes.instanceColor.needsUpdate = true; flammes.instanceMatrix.needsUpdate = true; }
		/* Un tas traversé s'envole ; on parti, il se refait. */
		let refait = false;
		tas.forEach((t, i) => {
			const d = t.p.distanceTo(p);
			if (t.la === 1 && actif && d < .075 && marche.air < .05) { t.la = 0; fete(t.p, 34, 1.1); refait = true; }
			else if (t.la < 1 && d > .8) { t.la = Math.min(1, t.la + dt * .7); refait = true; }
			if (refait) amasses.tas.setMatrixAt(i, pose.matrix.copy(amasses.poses[i].m).scale(echelle.setScalar(Math.max(1e-3, t.la))));
		});
		if (refait) amasses.tas.instanceMatrix.needsUpdate = true;
		if (vue && (vue.temps -= dt) < 0) vue = null;
	}
	return { vivre, arrive, fete, get cadrer() { return vue?.cap ?? null; }, get gloire() { return holo.recues === 3 && !holo.signe; }, get visite() { return visite; }, pret, holo, ecrire, get nom() { return lettres.filter((l) => l.prise).map((l) => l.nom).join(''); } };
};
