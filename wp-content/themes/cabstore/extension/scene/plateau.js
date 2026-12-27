/*
 * Le plateau : une toile 3D dans une boîte de la page. Il ne dessine que si quelque chose bouge et si on le voit.
 *   const p = KoPlateau(boite, { teinte, champ });    null sans WebGL
 *   p.vivre = (dt) => bouge                      ce que la scène fait à chaque image
 *   p.cadrer = (l, h) => …                       à chaque nouvelle taille
 *   p.reveiller()                                quelque chose a changé
 *   p.rayon(e, objet)                            le doigt, dans le repère de l'objet : { o, d }
 *   p.pixel(v)                                   un point de la scène, en pixels de la boîte
 *   KoPlateau.ressort(x, raideur, frein)         { x, vers, pas(dt) → bouge }
 */
window.KoPlateau = (boite, { teinte, champ = 24, distance = 3 } = {}) => {
	const toile = Object.assign(document.createElement('canvas'), { className: 'ko__toile' }), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true, antialias: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(champ, 1, .1, 30), calme = matchMedia('(prefers-reduced-motion: reduce)');
	rendu.setClearColor(0, 0); camera.position.z = distance; KoStudio(rendu, scene, teinte); boite.prepend(toile);
	let l = 1, h = 1, vu = false, image = 0, avant = 0, fin = 1, lentes = 0;
	const p = {
		toile, scene, camera, rendu, vivre: () => false, cadrer: () => {}, get l() { return l; }, get h() { return h; }, get calme() { return calme.matches; }, get vu() { return vu; }, surVue: () => {},
		reveiller() { if (vu && !image) { avant = performance.now(); image = requestAnimationFrame(tour); } },
		rayon(e, objet) {
			const b = toile.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2;
			objet.updateWorldMatrix(true, false); camera.updateMatrixWorld();
			const inverse = objet.matrixWorld.clone().invert(), o = new THREE.Vector3(0, 0, 0).applyMatrix4(camera.matrixWorld), vise = new THREE.Vector3(x, y, .5).unproject(camera);
			o.applyMatrix4(inverse); vise.applyMatrix4(inverse); return { o, d: vise.sub(o).normalize() };
		},
		pixel(v) { v.project(camera); return [(v.x + 1) / 2 * l, (1 - v.y) / 2 * h]; },
	};
	const dessiner = () => rendu.render(scene, camera);
	function tour(t) {
		image = 0; const dt = Math.min(.05, Math.max(0, (t - avant) / 1000)); lentes = t - avant > 40 ? lentes + 1 : Math.max(0, lentes - .5); avant = t;
		/* Une machine qui peine dessine un peu plus gros. */
		if (lentes > 14 && fin > .75) { fin = Math.max(.75, fin - .25); lentes = 0; tailler(); }
		const bouge = p.vivre(dt); dessiner(); if (bouge && vu) image = requestAnimationFrame(tour);
	}
	const tailler = () => { rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * fin); rendu.setSize(l, h, false); };
	new ResizeObserver(() => { const [a, b] = [boite.clientWidth, boite.clientHeight]; if (!a || !b || (a === l && b === h)) return; l = a; h = b; camera.aspect = l / h; tailler(); p.cadrer(l, h); camera.updateProjectionMatrix(); p.vivre(0); dessiner(); p.reveiller(); }).observe(boite);
	/* Après ce tour : la scène a eu le temps de dire ce qu'elle fait quand on la voit. */
	queueMicrotask(() => KoVue(boite, (v) => { vu = v; if (vu) p.reveiller(); p.surVue(vu); }, { threshold: .25 }));
	return p;
};
KoPlateau.ressort = (x, raideur = 90, frein = 1) => ({ x, v: 0, vers: x, pas(dt, calme) {
	if (calme) { const b = this.x !== this.vers; this.x = this.vers; this.v = 0; return b; }
	if (this.x === this.vers && !this.v) return false;
	const f = 2 * Math.sqrt(raideur) * frein;
	for (let t = dt; t > 0; t -= 1 / 240) { const s = Math.min(t, 1 / 240); this.v += (raideur * (this.vers - this.x) - f * this.v) * s; this.x += this.v * s; }
	if (Math.abs(this.vers - this.x) < .0004 && Math.abs(this.v) < .004) { this.x = this.vers; this.v = 0; }
	return true;
} });
