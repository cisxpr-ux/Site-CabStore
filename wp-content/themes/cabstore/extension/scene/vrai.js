/*
 * Un vrai modèle (.glb) à la place de notre téléphone, avec les mêmes prises que lui (telephone.js) : il se casse, se raye, s'éteint et se teinte pareil.
 *   const o = await KoVrai(adresse, { teinte })
 * Compris : une matière « teinte » (la coque), une matière dont le nom commence par « ecran ». Debout, l'écran vers +z ; il est ramené à une hauteur de 1.
 */
window.KoVrai = async (adresse, { teinte = '#3d4f8f', signe = null } = {}) => {
	const { rond, face } = CabVolumes, objet = await CabModele(adresse), tout = new THREE.Group(), v = new THREE.Vector3(), bas = [9, 9, 9], haut = [-9, -9, -9], pieces = [];
	objet.updateMatrixWorld(true); objet.traverse((m) => { if (m.isMesh) pieces.push(m); });
	const lire = (m, f) => { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += 1) f(v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld), i); };
	for (const m of pieces) lire(m, (q) => [q.x, q.y, q.z].forEach((n, k) => { bas[k] = Math.min(bas[k], n); haut[k] = Math.max(haut[k], n); }));
	const k = 1 / (haut[1] - bas[1]), au = [0, 1, 2].map((i) => -(bas[i] + haut[i]) / 2 * k), l = (haut[0] - bas[0]) * k, h = 1;
	objet.scale.multiplyScalar(k); objet.position.multiplyScalar(k).add(new THREE.Vector3(...au)); tout.add(objet); tout.updateMatrixWorld(true);
	const LE = l - .012, HE = h - .012, ecran = new THREE.MeshBasicMaterial({ toneMapped: false }), cadre = [9, 9, -9, -9]; let avant = 0, arriere = 0, coque = null;
	/* L'image se pose à plat sur toute la façade : l'écran en montre sa part, et une fissure passe sans se couper de l'écran au bord. */
	for (const m of pieces) {
		if (m.material.name.startsWith('ecran')) { const uv = new Float32Array(m.geometry.attributes.position.count * 2); lire(m, (q, i) => { uv[i * 2] = q.x / LE + .5; uv[i * 2 + 1] = q.y / HE + .5; cadre[0] = Math.min(cadre[0], uv[i * 2]); cadre[1] = Math.min(cadre[1], 1 - uv[i * 2 + 1]); cadre[2] = Math.max(cadre[2], uv[i * 2]); cadre[3] = Math.max(cadre[3], 1 - uv[i * 2 + 1]); avant = Math.max(avant, q.z); }); const plat = new THREE.PlaneGeometry().attributes.uv; m.geometry.setAttribute('uv', new (Object.getPrototypeOf(plat.constructor))(uv, 2)); m.material = ecran; }
		/* Le dos : le plus loin derrière, sous le bloc photo ; une grande plaque n'a de points qu'à ses bords. */
		if (m.material.name === 'teinte') { coque = m.material; lire(m, (q) => { if (q.y < .1) arriere = Math.min(arriere, q.z); }); }
	}
	const verre = (o) => new THREE.MeshStandardMaterial({ color: '#000000', roughness: .06, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o }), vitre = verre({ envMapIntensity: .42, roughness: .14 }), dos = verre({ envMapIntensity: .22, roughness: .2, emissive: '#a9b6c9' }), forme = face(rond(LE, HE, .074, 18));
	const devant = new THREE.Mesh(forme, vitre), derriere = new THREE.Mesh(forme.clone().rotateY(Math.PI), dos); devant.position.z = avant + .0012; derriere.position.z = arriere - .0008; tout.add(devant, derriere);
	/* Vue de derrière, la feuille est retournée : son image aussi, pour que le doigt et la casse soient au même endroit. */
	const u = derriere.geometry.attributes.uv; for (let i = 0; i < u.count; i += 1) u.setXY(i, derriere.geometry.attributes.position.getX(i) / LE + .5, u.getY(i));
	if (signe) {
		const [part, y] = signe.place, large = part * l, t = new THREE.Texture(signe.image), encre = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .2, metalness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
		t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; CabSigne.encre(encre, teinte);
		const m = new THREE.Mesh(new THREE.PlaneGeometry(large, large * signe.image.height / signe.image.width).rotateY(Math.PI), encre); m.position.set(0, y, arriere - .0012); tout.add(m);
	}
	if (coque) { coque.metalness = .35; coque.roughness = .3; coque.color.set(teinte); }
	return {
		tout, l, h, LE, HE, avant, arriere, ecran, cadre: [cadre[0], cadre[1], cadre[2] - cadre[0], cadre[3] - cadre[1]],
		habiller({ face: f, dos: d }) { ecran.map = f.image; vitre.normalMap = f.pentes; dos.normalMap = d.pentes; dos.emissiveMap = d.traits; for (const m of [ecran, vitre, dos]) m.needsUpdate = true; },
	};
};
