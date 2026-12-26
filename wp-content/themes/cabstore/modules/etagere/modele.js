/*
 * Lit un modèle .glb et en fait un groupe three.js : const groupe = await CabModele(adresse).
 * Le cœur du format glTF 2.0 : maillages en triangles, nœuds, matières, images PNG, JPEG et WebP, sommets compressés (KHR_mesh_quantization).
 * Le reste (Draco, meshopt, KTX2) demanderait un décodeur : le fichier est refusé, et l'étagère garde son objet dessiné. module.php refuse les mêmes au dépôt.
 */
window.CabModele = async (adresse) => {
	const SUES = ['KHR_mesh_quantization', 'EXT_texture_webp', 'KHR_materials_unlit', 'KHR_materials_transmission', 'KHR_materials_clearcoat', 'KHR_materials_ior', 'KHR_materials_specular', 'KHR_materials_emissive_strength'];
	const TABLES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, TAILLES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
	const Geometrie = Object.getPrototypeOf(THREE.BoxGeometry), Nombres = Object.getPrototypeOf(new THREE.BoxGeometry().attributes.position.constructor);
	const reponse = await fetch(adresse);
	if (!reponse.ok) throw new Error(reponse.status);
	const octets = await reponse.arrayBuffer(), vue = new DataView(octets);
	if (vue.getUint32(0, true) !== 0x46546c67 || vue.getUint32(4, true) !== 2) throw new Error('glb');
	const long = vue.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(octets, 20, long))), corps = 28 + long;
	if (g.extensionsRequired?.some((e) => !SUES.includes(e))) throw new Error('extension');

	/* Les nombres d'un attribut, serrés : un pas entre deux sommets est retiré. */
	function lire(n) {
		const a = g.accessors[n], v = g.bufferViews[a.bufferView], T = TABLES[a.componentType], c = TAILLES[a.type], t = T.BYTES_PER_ELEMENT, debut = corps + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), pas = v.byteStride ?? c * t;
		if (pas === c * t && debut % t === 0) return new Nombres(new T(octets, debut, a.count * c), c, a.normalized ?? false);
		const serre = new T(a.count * c), brut = new Uint8Array(serre.buffer), source = new Uint8Array(octets);
		for (let i = 0; i < a.count; i += 1) brut.set(source.subarray(debut + i * pas, debut + i * pas + c * t), i * c * t);
		return new Nombres(serre, c, a.normalized ?? false);
	}
	const images = await Promise.all((g.images ?? []).map(async (i) => {
		const v = g.bufferViews[i.bufferView], lien = URL.createObjectURL(new Blob([new Uint8Array(octets, corps + (v.byteOffset ?? 0), v.byteLength)], { type: i.mimeType })), image = new Image();
		image.src = lien;
		await image.decode().finally(() => URL.revokeObjectURL(lien));
		return image;
	}));
	const image = (ref, couleurs) => {
		if (!ref) return null;
		const t = g.textures[ref.index], carte = new THREE.Texture(images[t.extensions?.EXT_texture_webp?.source ?? t.source]);
		carte.flipY = false; carte.wrapS = carte.wrapT = THREE.RepeatWrapping; carte.anisotropy = 4;
		if (couleurs) carte.colorSpace = THREE.SRGBColorSpace;
		carte.needsUpdate = true;
		return carte;
	};
	const matieres = [...(g.materials ?? []), {}].map((m) => {
		const p = m.pbrMetallicRoughness ?? {}, [r, v, b, a] = p.baseColorFactor ?? [1, 1, 1, 1], verre = m.extensions?.KHR_materials_transmission?.transmissionFactor > .5;
		const faite = new THREE.MeshStandardMaterial({
			name: m.name ?? '', roughness: p.roughnessFactor ?? 1, metalness: p.metallicFactor ?? 1, map: image(p.baseColorTexture, true), normalMap: image(m.normalTexture), emissiveMap: image(m.emissiveTexture, true), aoMap: image(m.occlusionTexture),
			side: m.doubleSided ? THREE.DoubleSide : 0, transparent: m.alphaMode === 'BLEND' || verre, opacity: verre ? .2 : a, alphaTest: m.alphaMode === 'MASK' ? m.alphaCutoff ?? .5 : 0,
		});
		faite.roughnessMap = faite.metalnessMap = image(p.metallicRoughnessTexture);
		faite.color.setRGB(r, v, b);
		faite.emissive.setRGB(...(m.emissiveFactor ?? [0, 0, 0]));
		return faite;
	});
	const NOMS = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'color' };
	const poser = (n) => {
		const d = g.nodes[n], o = new THREE.Group();
		if (d.matrix) o.applyMatrix4(o.matrix.clone().fromArray(d.matrix));
		if (d.translation) o.position.fromArray(d.translation);
		if (d.rotation) o.quaternion.fromArray(d.rotation);
		if (d.scale) o.scale.fromArray(d.scale);
		for (const p of d.mesh === undefined ? [] : g.meshes[d.mesh].primitives) {
			if ((p.mode ?? 4) !== 4) continue;
			const forme = new Geometrie();
			for (const nom in NOMS) if (nom in p.attributes) forme.setAttribute(NOMS[nom], lire(p.attributes[nom]));
			if (p.indices !== undefined) forme.setIndex(lire(p.indices));
			if (!forme.attributes.normal) forme.computeVertexNormals();
			o.add(new THREE.Mesh(forme, matieres[p.material ?? matieres.length - 1]));
		}
		d.children?.forEach((e) => o.add(poser(e)));
		return o;
	};
	const tout = new THREE.Group();
	g.scenes[g.scene ?? 0].nodes.forEach((n) => tout.add(poser(n)));
	return tout;
};
