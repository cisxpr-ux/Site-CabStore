/* window.CabEmballer({ image, rayon }) : joue l'emballage et rend une promesse, tenue quand la boîte est au panier.
   image : l'<img> d'où part le produit. rayon : son grand rayon (data-carton), qui choisit la matière du carton ; inconnu, il est en kraft. CabEmballer.preparer(rayon) charge d'avance le moteur 3D et cette matière.
   Une toile en volume couvre la page (carton.js) ; un pixel de la scène est un pixel de l'écran : le produit part donc de sa photo, et la boîte arrive pile sur le panier. Une seule horloge : à chaque instant, dessiner(t) pose tout. Rien ne bloque la page : un geste met fin au jeu. */
(() => {
	const emballage = document.getElementById('emballage'), calme = matchMedia('(prefers-reduced-motion: reduce)');
	const { cartons, nu, moteur, nom } = JSON.parse(emballage.dataset.carton), VUE = [.56, -.44], OEIL = 1500, FIN = 2620;
	const borne = (x) => Math.min(1, Math.max(0, x)), entre = (t, a, b) => borne((t - a) / (b - a)), mele = (a, b, k) => a + (b - a) * k;
	const doux = (k) => k * k * k * (k * (k * 6 - 15) + 10), pose = (k) => 1 - (1 - k) ** 4, part = (k) => k * k * (1.7 * k - .7) * .35 + k * k * k * .65;
	let jeu = null, vu = false, scene = null;

	/* Le moteur et les images, chargés une fois ; un fichier déjà là (la fiche a son téléphone 3D) ne revient pas. */
	const pretes = new Map();
	const charger = (adresse) => pretes.get(adresse) ?? pretes.set(adresse, (async () => { const i = Object.assign(new Image(), { src: adresse }); await i.decode(); return i; })().catch(() => { pretes.delete(adresse); return null; })).get(adresse);
	const ecrire = (adresse) => new Promise((oui, non) => { document.head.append(Object.assign(document.createElement('script'), { src: adresse, onload: oui, onerror: non })); });
	let machine = null;
	const allumer = () => (machine ??= (async () => { if (!window.THREE) await ecrire(moteur.trois); if (!window.CabVolumes) await ecrire(moteur.volumes); if (!window.CabCarton) await ecrire(moteur.carton); return true; })().catch(() => { machine = null; return false; }));
	const preparer = (rayon) => Promise.all([allumer(), ...[...nu, cartons[rayon]].filter(Boolean).map(charger)]);
	/* « S'accorde bien avec » : tout part dès que le doigt touche la carte. */
	document.addEventListener('pointerdown', (e) => { const choisi = e.target.closest?.('.accord[data-carton]'); if (choisi && !calme.matches) preparer(choisi.dataset.carton); });

	/* La bande : du kraft plus clair, le nom de la boutique imprimé au milieu, à l'encre violette. */
	async function imprimer(kraft, forme) {
		const c = Object.assign(document.createElement('canvas'), { width: 512, height: Math.round(512 * forme) }), p = c.getContext('2d'), encre = getComputedStyle(emballage).color;
		await document.fonts.load('64px Pacifico', nom).catch(() => {});
		for (let y = 0; y < c.height; y += 355) p.drawImage(kraft, 0, y, 512, 355);
		p.fillStyle = 'rgb(255 255 255 / .34)'; p.fillRect(0, 0, 512, c.height);
		p.font = '72px Pacifico, cursive'; p.textBaseline = 'middle';
		const l = p.measureText(nom).width, x = (512 - l - 76) / 2, y = c.height / 2;
		p.fillStyle = encre; p.beginPath(); const d = x + 56, h = y - 28, b = y + 28; p.moveTo(x + 14, h); p.lineTo(d - 18, h); p.arc(d, h, 18, Math.PI, Math.PI / 2, true); p.arcTo(d, b, x, b, 14); p.arcTo(x, b, x, h, 14); p.arcTo(x, h, d, h, 14); p.fill();
		p.fillText(nom, x + 76, y + 2);
		return c;
	}

	function monter() {
		const toile = document.createElement('canvas'), rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
		toile.setAttribute('aria-hidden', 'true'); emballage.replaceChildren(toile);
		rendu.setClearColor(0, 0); rendu.toneMapping = THREE.NeutralToneMapping; rendu.toneMappingExposure = 1.08;
		const s = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 60, 4000); camera.position.z = OEIL;
		/* La lampe est en haut à gauche, devant nous ; le ciel remplit, un contre-jour violet dessine les arêtes. */
		const lampe = new THREE.DirectionalLight('#fff6ea', 2.3), contre = new THREE.DirectionalLight('#cbbcff', .7);
		lampe.position.set(-5, 8, 7); contre.position.set(7, 2, -3);
		s.add(new THREE.HemisphereLight('#ffffff', '#c9bfb2', 1.5), lampe, contre);
		return { toile, rendu, scene: s, camera };
	}

	window.CabEmballer = async ({ image, rayon = '' }) => {
		if (calme.matches || !emballage.showPopover || !image?.src || jeu) return;
		const r = image.getBoundingClientRect(), copie = Object.assign(new Image(), { src: image.currentSrc || image.src });
		jeu = {};
		/* Tout est là depuis l'ouverture de la fiche ; sur un réseau lent, on n'attend pas plus d'une seconde : le panier s'ouvre sans la boîte. */
		const la = await Promise.race([Promise.all([preparer(rayon), copie.decode().then(() => true, () => false)]), new Promise((suite) => { setTimeout(suite, 1000); })]);
		if (!la?.[0][0] || !la[1] || !la[0][1] || !la[0][2]) { jeu = null; return; }
		try { scene ??= monter(); } catch { jeu = null; return; }
		const { toile, rendu, camera } = scene, W = innerWidth, Z = innerHeight, petit = W <= 640 ? .74 : 1, milieu = -Z * .04;
		rendu.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); rendu.setSize(W, Z, false);
		Object.assign(camera, { aspect: W / Z, fov: Math.atan(Z / 2 / OEIL) * 360 / Math.PI }); camera.updateProjectionMatrix();

		/* --- La boîte, à la matière du rayon. --- */
		const teinte = getComputedStyle(document.documentElement).getPropertyValue(`--rayon-${rayon}`).trim() || '#c79a63', soie = new THREE.Color(teinte).lerp(new THREE.Color('#ffffff'), .8);
		const c = CabCarton({ s: petit, teinte: soie }), axe = new THREE.Group(), tout = new THREE.Group();
		c.habiller({ kraft: la[0][1], tranche: la[0][2], matiere: la[0][3], marque: await imprimer(la[0][1], c.demi * 2 / c.larg) });
		c.tout.position.y = c.H / 2; axe.add(c.tout); tout.add(axe); scene.scene.add(tout);

		/* --- L'objet : sa photo, qui quitte la page à sa taille et se couche au fond. --- */
		const forme = (copie.naturalWidth || 1) / (copie.naturalHeight || 1), oh = Math.min(c.P * .8, c.L * .8 / forme), carte = new THREE.Texture(copie); carte.colorSpace = THREE.SRGBColorSpace; carte.anisotropy = 8; carte.needsUpdate = true;
		const objet = new THREE.Mesh(new THREE.PlaneGeometry(oh * forme, oh), new THREE.MeshBasicMaterial({ map: carte, transparent: true, toneMapped: false, alphaTest: .02 }));
		const fond = new THREE.Group(); fond.position.y = -c.H + c.P * .03 + 6; fond.rotation.x = -Math.PI / 2; c.tout.add(fond); scene.scene.add(objet);
		const depart = { x: r.left + r.width / 2 - W / 2, y: Z / 2 - r.top - r.height / 2, k: Math.max(.3, Math.min(3, Math.min(r.height / oh, r.width / (oh * forme)) || 1)) }, couche = objet.quaternion.clone(), droit = objet.quaternion.clone(), but = objet.position.clone(), taille = objet.position.clone();

		/* --- Le panier : là où la boîte entre. --- */
		const panier = [...document.querySelectorAll('.barre__bouton:has(.barre__compteur)')].find((b) => !b.closest('dialog') && b.offsetWidth), pb = panier?.getBoundingClientRect(), bas = pb && pb.bottom > 0 && pb.top < Z;
		const [bx, by] = bas ? [pb.left + pb.width / 2 - W / 2, Z / 2 - pb.top - pb.height / 2] : [W / 2, Z / 2];
		let avale = false;

		function dessiner(t) {
			/* La boîte arrive, sa cloche levée derrière elle. */
			const n = pose(entre(t, 0, 560)), vol = entre(t, 2120, FIN), f = doux(vol);
			axe.rotation.set(VUE[0] + (1 - n) * .16, VUE[1] - (1 - n) * .35 + f * 2.1, 0);
			tout.scale.setScalar(mele(.84, 1, n) * mele(1, .07, part(vol) * .4 + f * .6));
			tout.position.set(mele(0, bx, f), mele(milieu, by, f) + Math.sin(vol * Math.PI) * 60 * (1 - f), 0);
			const leve = pose(entre(t, 60, 620)), ferme = doux(entre(t, 1330, 1860)), o = leve * (1 - ferme);
			/* Elle descend d'aplomb sur la fin, et l'air la retient : comme une boîte de téléphone neuf. */
			c.couvercle.position.set(0, o * 176 * petit + Math.sin(ferme * Math.PI) * 26 * petit, -Math.min(1, o * 1.25) * 172 * petit);
			c.couvercle.rotation.x = -Math.min(1, o * 1.3) * .95;
			/* L'objet. */
			const k = entre(t, 40, 960), monte = doux(entre(k, 0, .5)), descend = doux(entre(k, .42, 1));
			tout.updateMatrixWorld(true); fond.getWorldPosition(but); fond.getWorldQuaternion(couche); fond.getWorldScale(taille);
			if (k < 1) {
				objet.position.set(mele(mele(depart.x, 0, monte), but.x, descend), mele(mele(depart.y, milieu + c.H * 1.9, monte), but.y, descend), mele(mele(0, 150, monte), but.z, descend));
				objet.quaternion.copy(droit).slerp(couche, descend); objet.scale.setScalar(mele(mele(depart.k, 1, monte), taille.x, descend));
			} else { objet.position.copy(but); objet.quaternion.copy(couche); objet.scale.copy(taille); }
			objet.visible = ferme < 1;
			/* Les feuilles, une à une : le milieu touche d'abord. */
			c.feuilles.forEach(({ mesh, courber }, i) => {
				const q = entre(t, 700 + i * 150, 1260 + i * 150), chute = pose(q), cote = [-1, 1, -.4][i];
				mesh.visible = q > 0 && ferme < 1; if (!mesh.visible) return;
				mesh.position.set(cote * (1 - chute) * c.L * .22, mele(c.H * 1.5, -c.H * (.36 - i * .05), chute), -(1 - chute) * c.P * .2);
				mesh.rotation.set((1 - chute) * .3, [-.03, .03, 0][i] + cote * (1 - chute) * .2, cote * (1 - chute) * .22); courber(1 - doux(entre(q, .15, 1)));
			});
			c.fermer(doux(entre(t, 1840, 2060)));
			/* Partie, elle découvre la page ; arrivée, le panier l'avale. */
			emballage.classList.toggle('est-la', t < 2120);
			toile.style.opacity = Math.min(entre(t, 0, 120), 1 - entre(t, FIN - 60, FIN));
			if (vol > .86 && !avale) { avale = true; panier?.animate([{ scale: 1 }, { scale: 1.34, offset: .35 }, { scale: .92, offset: .7 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); }
			rendu.render(scene.scene, camera);
		}

		emballage.showPopover();
		const allure = vu ? 1.3 : 1; vu = true;
		await new Promise((finir) => {
			let avant = performance.now(), t = 0;
			const gestes = ['pointerdown', 'keydown', 'wheel'], fin = () => { cancelAnimationFrame(jeu.image); gestes.forEach((g) => window.removeEventListener(g, fin)); finir(); };
			const battre = (m) => { t += Math.min(50, m - avant) * allure; avant = m; if (t >= FIN) { fin(); return; } dessiner(t); jeu.image = requestAnimationFrame(battre); };
			gestes.forEach((g) => window.addEventListener(g, fin, { once: true, passive: true }));
			/* Pour l'essai (banc) : l'horloge arrêtée à cet instant ; rend à combien de pixels du panier est la boîte, et si l'objet est dedans. */
			jeu.figer = (x) => { cancelAnimationFrame(jeu.image); dessiner(x); const o = c.tout.worldToLocal(objet.position.clone()); return { panier: Math.hypot(tout.position.x - bx, tout.position.y - by), dedans: Math.abs(o.x) + oh * forme / 2 < c.L / 2 && Math.abs(o.z) + oh / 2 < c.P / 2 && o.y < 0 && o.y > -c.H }; };
			dessiner(0); jeu.image = requestAnimationFrame(battre);
		});
		emballage.classList.remove('est-la'); emballage.hidePopover();
		scene.scene.remove(tout, objet);
		[tout, objet].forEach((g) => g.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); m.material.map?.dispose(); m.material.bumpMap?.dispose(); m.material.dispose(); }));
		jeu = null;
	};
	window.CabEmballer.preparer = (rayon) => (calme.matches ? Promise.resolve() : preparer(rayon));
	window.CabEmballer.figer = (t) => jeu?.figer?.(t);
})();
