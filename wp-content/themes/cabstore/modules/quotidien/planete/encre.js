/*
 * De quoi peindre la planète à l'encre : un hasard qui se répète, un bruit, des volumes en couleurs, et une matière qui change la lumière en lavis.
 *   hasard(graine)            une suite de nombres de 0 à 1, toujours la même
 *   fbm(x, y, z, n) · crete()  un bruit doux, en n couches ; le même, plié en arêtes de montagne
 *   moule()                   un volume qu'on construit face par face : .tri(a, b, c, teinte), .quad(…), .tube(points, rayons, teinte), .joindre(moule, matrice), .fondre()
 *   maille(p, c, index)       un volume lissé, ses points partagés
 *   matiere(options)          { grain, trait, clair, double, vent, blocs, franc } : la force du pinceau, celle des veines de la roche, un peu de jour en plus, les deux côtés ; vent : l'herbe ploie, et s'écarte du cube ;
 *                             blocs : des matrices, une par morceau (attribut « bloc »), pour bouger plusieurs pièces en un seul dessin ; franc : ne s'efface jamais, même devant le cube
 *   matiere.commun            ce que toutes partagent : la distance où le papier reprend le dessus, le temps, la place du cube ; cabCode : jusqu'à quel angle du jardin la planète s'écrit en caractères (0 : nulle part)
 *   planche                   64 caractères, rangés du moins au plus d'encre, seize par rang
 */
window.CabEncre = (() => {
	/* trois.js n'exporte pas ces classes : on les prend à ce qui en hérite. */
	const Geometrie = Object.getPrototypeOf(THREE.BoxGeometry), Nombres = new THREE.PlaneGeometry().attributes.position.constructor;
	const PAPIER = '#efe5d2';
	const hasard = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const tirer = hasard(7), TABLE = Float32Array.from({ length: 4096 }, tirer);
	const coin = (x, y, z) => TABLE[(Math.imul(x, 73) + Math.imul(y, 1571) + Math.imul(z, 2917)) & 4095];
	function bruit(x, y, z) {
		const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
		const rang = (b, c) => { const a = coin(i, b, c); return a + (coin(i + 1, b, c) - a) * u; }, nappe = (c) => { const a = rang(j, c); return a + (rang(j + 1, c) - a) * v; };
		const a = nappe(k);
		return a + (nappe(k + 1) - a) * w;
	}
	const couches = (plier) => (x, y, z, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i += 1) { s += a * plier(bruit(x, y, z)); t += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.1; z = z * 2.03 + 7.7; } return s / t; };
	const fbm = couches((b) => b), crete = couches((b) => (1 - Math.abs(2 * b - 1)) ** 2);

	const rvb = new Map(), teinte = (t) => { if (typeof t !== 'string') return t; if (!rvb.has(t)) rvb.set(t, new THREE.Color(t).toArray()); return rvb.get(t); };
	function maille(p, c, index) {
		const g = new Geometrie();
		g.setAttribute('position', new Nombres(p, 3));
		g.setAttribute('color', new Nombres(c, 3));
		if (index) g.setIndex(index);
		g.computeVertexNormals();
		return g;
	}
	function moule() {
		const p = [], c = [], m = { p, c };
		m.tri = (a, b, d, t) => { p.push(...a, ...b, ...d); const k = teinte(t); c.push(...k, ...k, ...k); return m; };
		m.quad = (a, b, d, e, t) => m.tri(a, b, d, t).tri(a, d, e, t);
		/* Un tube à cotes pans autour d'une ligne de points ; il se tord sans se pincer. */
		m.tube = (points, rayons, t, pans = 5) => {
			const V = THREE.Vector3, P = points.map((q) => new V(...q)), cote = new V();
			const anneaux = P.map((q, i) => {
				const sens = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
				if (!i) cote.set(...(Math.abs(sens.x) < .8 ? [1, 0, 0] : [0, 0, 1]));
				cote.addScaledVector(sens, -cote.dot(sens)).normalize();
				const autre = sens.clone().cross(cote), r = Array.isArray(rayons) ? rayons[i] : rayons;
				return Array.from({ length: pans }, (_, k) => { const a = k / pans * 2 * Math.PI; return q.clone().addScaledVector(cote, Math.cos(a) * r).addScaledVector(autre, Math.sin(a) * r).toArray(); });
			});
			for (let i = 1; i < anneaux.length; i += 1) for (let k = 0; k < pans; k += 1) { const n = (k + 1) % pans; m.quad(anneaux[i - 1][k], anneaux[i - 1][n], anneaux[i][n], anneaux[i][k], t); }
			return m;
		};
		m.pave = (l, h, e, x, y, z, t) => {
			const s = (a, b, d) => [x + a * l / 2, y + b * h / 2, z + d * e / 2];
			for (const [u, v, w] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) for (const k of [-1, 1]) {
				const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => s(...[0, 1, 2].map((i) => u[i] * a * k + v[i] * b + w[i] * k)));
				m.quad(...q, t);
			}
			return m;
		};
		m.joindre = (autre, matrice) => { const v = new THREE.Vector3(); for (let i = 0; i < autre.p.length; i += 3) p.push(...v.fromArray(autre.p, i).applyMatrix4(matrice).toArray()); for (const k of autre.c) c.push(k); return m; };
		m.fondre = () => maille(p, c);
		return m;
	}

	const GLSL = `
		varying vec3 vLieu;
		float cabH(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
		float cabB(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
			return mix(mix(mix(cabH(i), cabH(i + vec3(1, 0, 0)), f.x), mix(cabH(i + vec3(0, 1, 0)), cabH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(cabH(i + vec3(0, 0, 1)), cabH(i + vec3(1, 0, 1)), f.x), mix(cabH(i + vec3(0, 1, 1)), cabH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
	`;
	/* Les caractères de l'hologramme et de la planète écrite, comme ceux d'OSP. */
	const planche = (() => {
		const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = 1024; c.height = 256; p.fillStyle = '#000'; p.fillRect(0, 0, 1024, 256);
		Object.assign(p, { fillStyle: '#fff', font: '700 54px ui-monospace, Menlo, Consolas, monospace', textAlign: 'center', textBaseline: 'middle' });
		['.:-,\'`;_~^"|/\\!i', '+=*<>()[]{}?7rcz', '01354aensxACFJLT', '#@%&$8BMWNQRHKXG'].forEach((r, j) => [...r].forEach((l, i) => p.fillText(l, (i + .5) * 64, (j + .54) * 64)));
		return Object.assign(new THREE.CanvasTexture(c), { flipY: false });
	})();
	/* La lumière reçue décide de l'eau du pinceau : le clair laisse le papier, l'ombre boit l'encre, et entre les deux le poil sec accroche. Le lointain retourne au papier. */
	function matiere({ grain = .35, trait = 0, clair = 0, double = false, vent = false, blocs = null, franc = false } = {}) {
		const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: double ? THREE.DoubleSide : 0 });
		m.onBeforeCompile = (s) => {
			if (blocs) {
				s.uniforms.cabBlocs = { value: blocs };
				s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float bloc; uniform mat4 cabBlocs[${blocs.length}];`)
					.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mat3(cabBlocs[int(bloc + .5)]) * objectNormal;')
					.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (cabBlocs[int(bloc + .5)] * vec4(transformed, 1.)).xyz;');
			}
			/* Le pied du brin ne bouge pas ; sa pointe suit le vent, et le cube qui passe la couche. */
			if (vent) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float cabTemps; uniform vec3 cabCube;').replace('#include <project_vertex>', `
				vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
				vec3 pied = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz, fuite = pied - cabCube;
				float pousse = 1. - smoothstep(.03, .11, length(fuite)), h2 = transformed.y * transformed.y * length(instanceMatrix[1].xyz);
				mvPosition.xyz += h2 * (normalize(cross(pied, vec3(.3, 1., .2))) * .16 * sin(cabTemps * 1.7 + pied.x * 9. + pied.z * 7.) + normalize(fuite + 1e-4) * pousse * .9);
				mvPosition = modelViewMatrix * mvPosition;
				gl_Position = projectionMatrix * mvPosition;`);
			s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLieu;').replace('#include <fog_vertex>', `#include <fog_vertex>
				vLieu = position;
				#ifdef USE_INSTANCING
				vLieu = (instanceMatrix * vec4(position, 1.)).xyz;
				#endif`);
			/* Ce qui passe entre l'œil et le cube s'efface en pointillé : on ne le perd jamais de vue. */
			if (!franc) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
				if (cabVoir > 0.) { vec3 v = cabCube - cameraPosition, w = vLieu - cameraPosition; float t = dot(w, v) / dot(v, v), d = length(w - v * t);
					if (t > 0. && t < .9 && d < .16 * cabVoir && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) > smoothstep(.05, .16, d)) discard; }`);
			s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${GLSL}`).replace('#include <opaque_fragment>', `
				float recu = dot(outgoingLight, vec3(.33)) / max(.04, dot(diffuseColor.rgb, vec3(.33)));
				float poil = cabB(vLieu * 46.) * .55 + cabB(vLieu * 120.) * .45;
				${trait ? `vec3 cap = normalize(vLieu);
				float haut = length(vLieu), veine = cabB(cap * 7. + 3.) * 3. + cabB(cap * 21.) * 1.1;
				/* Des traits au pinceau, couchés le long des pentes, qui se rompent où l'encre manque. */
				float filet = abs(fract(haut * 64. + veine * .8) - .5) * 2.;
				float sec = smoothstep(.0, .42, filet) * .75 + .25 * poil + smoothstep(.42, .6, cabB(cap * 24. + 9.)) * .8;
				recu += (min(sec, 1.) - .62) * ${trait.toFixed(2)};` : ''}
				float eau = smoothstep(.1, 1.02, recu + ${clair.toFixed(2)} + (poil - .5) * ${grain.toFixed(2)});
				vec3 peint = mix(diffuseColor.rgb * vec3(.2, .185, .18), diffuseColor.rgb, eau);
				float loin = smoothstep(cabPres, cabLoin, vViewPosition.z) * .8;
				outgoingLight = mix(peint, cabPapier, loin);
				/* La planète en caractères : l'ombre prend les plus chargés, le papier reste blanc ; chaque signe garde la couleur de ce qu'il dessine. */
				${franc || blocs ? '' : `if (cabCode > 0.) {
					float loinJ = acos(clamp(dot(normalize(vLieu), cabJardin), -1., 1.)), ecrit = smoothstep(cabCode, cabCode - .05, loinJ), front = smoothstep(.2, 0., abs(loinJ - cabCode));
					vec2 g = gl_FragCoord.xy / cabCase, k = floor(g), f = g - k;
					float sombre = clamp(1.1 - dot(outgoingLight, vec3(.38)), 0., 1.), rang = floor(min(3.99, sombre * 5.2)), n = floor(cabH(vec3(k, floor(cabTemps * (.5 + 3. * front) + cabH(vec3(k, 3.)) * 9.))) * 16.);
					float signe = textureLod(cabLettres, (vec2(n, rang) + vec2(f.x * .84 + .08, 1. - f.y)) / vec2(16., 4.), 2.4).r * step(.09, sombre);
					vec3 encre = mix(mix(outgoingLight * outgoingLight * .6, outgoingLight * .85, smoothstep(.06, .3, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) - min(outgoingLight.r, min(outgoingLight.g, outgoingLight.b)))), vec3(.42, .16, .95), front * .85);
					outgoingLight = mix(outgoingLight, mix(cabPapier, encre, min(1., signe * 1.9)), ecrit);
				}`}
				#include <opaque_fragment>`).replace('void main() {', `uniform float cabPres, cabLoin, cabVoir, cabCode, cabTemps; uniform vec2 cabCase; uniform vec3 cabPapier, cabCube, cabJardin; uniform sampler2D cabLettres;\nvoid main() {`);
			Object.assign(s.uniforms, matiere.commun);
		};
		m.customProgramCacheKey = () => `encre-${grain}-${trait}-${clair}-${vent}-${blocs?.length ?? 0}-${franc}`;
		return m;
	}
	matiere.commun = { cabPres: { value: 0 }, cabLoin: { value: 1 }, cabPapier: { value: new THREE.Color(PAPIER) }, cabTemps: { value: 0 }, cabVoir: { value: 0 }, cabCode: { value: 0 }, cabCase: { value: new THREE.Vector2(7, 11) }, cabJardin: { value: new THREE.Vector3(0, 0, 1) }, cabLettres: { value: planche }, cabCube: { value: new THREE.Vector3(0, 9, 0) } };
	return { PAPIER, hasard, fbm, crete, moule, maille, matiere, planche };
})();
