/*
 * Une seule matière pour toutes les cartes, deux nombres par carte : sa teinte, et où elle en est entre le verre (0) et le métal brossé (1). Le métal descend dans la carte, du haut vers le bas.
 *   CabCarte.lumiere(rendu)                    le studio qui se reflète dedans : trois panneaux clairs, du noir entre eux
 *   CabCarte.matiere(teinte, photo, studio)    uniforms : metal, estompe
 *   CabCarte.photo(image)                      la photo du bouton, en texture : posée sur le métal, elle s'éteint avec lui
 */
window.CabCarte = (() => {
	const T = THREE;
	const lumiere = (rendu) => {
		const studio = new T.Scene(), panneau = (x, y, z, l, h, force) => {
			const m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(force, force, force), side: T.DoubleSide }));
			m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
		};
		studio.background = new T.Color(.24, .24, .25);
		panneau(0, 7, 5, 11, 3.2, 5); panneau(-8, 1, 4, 2.4, 9, 2.6); panneau(8, 2, 3, 1.6, 9, 3.4); panneau(1.5, -5, 7, 9, 1.4, 1.1); panneau(-2, 2, 10, 2.2, 5, 1.5);
		const fabrique = new T.PMREMGenerator(rendu), image = fabrique.fromScene(studio, .035).texture;
		fabrique.dispose();
		studio.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
		return image;
	};
	const photo = async (image) => {
		const seule = new Image(); seule.src = image.currentSrc || image.src; await seule.decode();
		const t = new T.Texture(seule); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
		return t;
	};
	const BRUIT = `
		float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x), mix(hasard(i + vec2(0, 1)), hasard(i + 1.), f.x), f.y); }`;
	const matiere = (teinte, image, studio) => {
		const m = new T.MeshStandardMaterial({ color: teinte, metalness: 1, roughness: .3, envMapIntensity: 1.25, envMap: studio, transparent: true });
		const u = m.userData.nombres = { metal: { value: 0 }, estompe: { value: 1 }, photo: { value: image }, porte: { value: image ? 1 : 0 } };
		m.customProgramCacheKey = () => 'cab-carte';
		m.onBeforeCompile = (s) => {
			Object.assign(s.uniforms, u);
			s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLieu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLieu = position;');
			s.fragmentShader = s.fragmentShader
				.replace('#include <common>', `#include <common>\nvarying vec3 vLieu; uniform float metal, estompe, porte; uniform sampler2D photo; float fait; vec4 vue; ${BRUIT}`)
				/* Où en est ce point : un front souple, un peu irrégulier, qui descend. La photo tient toute la face. */
				.replace('#include <color_fragment>', `#include <color_fragment>
					fait = smoothstep(0., .55, metal * 1.75 - (.5 - vLieu.y / 1.6) * 1.05 - .12 * bruit(vLieu.xy * vec2(3., 2.)));
					vec2 lieu = vLieu.xy / vec2(1., 1.6) + .5;
					vue = porte * step(0., vLieu.z) * texture2D(photo, clamp(lieu, 0., 1.));
					float brosse = bruit(vec2(vLieu.x * 5., vLieu.y * 210.)) * .6 + bruit(vec2(vLieu.x * 11., vLieu.y * 430.)) * .4;
					vec3 verre = vec3(.52, .60, .56);
					diffuseColor.rgb = mix(verre, diffuseColor.rgb * (.86 + .22 * brosse), fait);`)
				.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.12, .27 + .16 * brosse, fait);')
				.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fait;')
				/* Le brossé, et un bombé que l'œil ne voit pas : c'est lui qui fait glisser les reflets d'un bout à l'autre de la carte. */
				.replace('#include <normal_fragment_maps>', `
					normal = normalize(normal + fait * vec3(vLieu.x * .34, vLieu.y * .52 + (brosse - .5) * .07, 0.));`)
				/* Le verre : pâle de face, sombre sur la tranche et de biais. La photo garde ses vraies couleurs, hors des reflets ; dans le verre, il n'en reste qu'un voile. */
				.replace('#include <opaque_fragment>', `
					float biais = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.2);
					vec3 pale = mix(verre * 1.12, vec3(.17, .22, .2), clamp(biais * 1.1, 0., 1.)) + outgoingLight * .1;
					outgoingLight = mix(pale, outgoingLight, fait);
					diffuseColor.a = mix(clamp(.46 + biais * .54, 0., 1.), 1., fait) * estompe;
					float gris = dot(vue.rgb, vec3(.3, .59, .11)), la = vue.a * mix(.62, 1., fait);
					outgoingLight = mix(outgoingLight, mix(vec3(gris) * .8 + .12, vue.rgb, fait), la);
					diffuseColor.a = max(diffuseColor.a, la * estompe);
					#include <opaque_fragment>`);
		};
		return m;
	};
	return { lumiere, photo, matiere };
})();
