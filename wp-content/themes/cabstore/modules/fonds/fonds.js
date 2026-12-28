/*
 * Les fonds d'écran animés des photos d'appareils (module.php). La photo reste ce qu'elle est : une toile se pose sur son écran et y fait onduler ses propres pixels, de haut en bas seulement ;
 * rien ne déborde donc sur les bords, et l'onde s'éteint en haut et en bas, sous l'encoche et sur la barre.
 * Un seul moteur (WebGL) pour toute la page, 30 images par seconde, et seulement pour les écrans qui se voient et mesurent au moins LARGE pixels. Rien ne bouge sans WebGL, ni pour qui refuse les animations.
 */
(() => {
	const ou = window.CabFonds || {}, calme = matchMedia('(prefers-reduced-motion: reduce)'), LARGE = 24, suivis = new Map();
	if (calme.matches || !Object.keys(ou).length) return;
	/* « iphone-13-bleu-1-300x300.webp » : la photo « iphone-13-bleu », sa taille et son rang en moins. */
	const nommer = (adresse) => { let n = decodeURIComponent(adresse.split(/[?#]/)[0].split('/').pop()).replace(/\.\w+$/, '').replace(/-(\d+x\d+|scaled)$/, ''); for (let i = 0; i < 3 && n; i += 1) { if (ou[n]) return n; n = n.replace(/-\d+$/, ''); } return ou[n] ? n : null; };

	/* --- Le moteur : une toile cachée, qui rend chaque écran à sa taille. --- */
	let gl = null, toile = null, lieux = null, perdu = false;
	const SOMMET = 'attribute vec2 p; varying vec2 v; void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
	const FRAGMENT = `precision mediump float; varying vec2 v; uniform sampler2D photo; uniform float t, g, forme, debut;
		void main() {
			float libre = smoothstep(debut, debut + .17, v.y) * (1. - smoothstep(.8, .955, v.y)), x = v.x * forme;
			float onde = sin(x * 5.2 + t * .9 + g) * .5 + sin(x * 2.4 - t * .62 + v.y * 5. + g * 1.7) * .8 + sin(x * 8.1 + t * 1.3 - v.y * 9.) * .22;
			vec4 c = texture2D(photo, vec2(v.x, v.y + onde * .034 * libre));
			/* Une lumière lente suit la crête. */
			float reflet = smoothstep(.55, 1.5, onde) * libre * .1;
			gl_FragColor = vec4(c.rgb + (1. - c.rgb) * reflet * c.a, c.a);
		}`;
	function allumer() {
		toile = document.createElement('canvas');
		gl = toile.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false, depth: false });
		if (!gl) return false;
		const piece = (sorte, code) => { const s = gl.createShader(sorte); gl.shaderSource(s, code); gl.compileShader(s); return s; }, prog = gl.createProgram();
		gl.attachShader(prog, piece(gl.VERTEX_SHADER, SOMMET)); gl.attachShader(prog, piece(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
		gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
		lieux = Object.fromEntries(['t', 'g', 'forme', 'debut'].map((n) => [n, gl.getUniformLocation(prog, n)]));
		toile.addEventListener('webglcontextlost', () => { perdu = true; suivis.forEach(retirer); });
		return true;
	}
	const retirer = (s) => { s.toile?.remove(); if (s.matiere && !perdu) gl.deleteTexture(s.matiere); s.toile = s.matiere = null; };

	/* --- Un écran : sa place dans la page, et ses pixels à la bonne taille. --- */
	function poser(s) {
		const { photo } = s, nom = photo.naturalWidth && nommer(photo.currentSrc || photo.src), l = photo.offsetWidth, h = photo.offsetHeight;
		if (perdu || !nom || !l || !h) { retirer(s); return; }
		const style = getComputedStyle(photo), [gauche, haut] = [parseFloat(style.paddingLeft) || 0, parseFloat(style.paddingTop) || 0], L = l - gauche - (parseFloat(style.paddingRight) || 0), H = h - haut - (parseFloat(style.paddingBottom) || 0);
		const k = style.objectFit === 'cover' ? Math.max(L / photo.naturalWidth, H / photo.naturalHeight) : Math.min(L / photo.naturalWidth, H / photo.naturalHeight), [px, py] = style.objectPosition.split(' ').map((n) => parseFloat(n) / 100);
		const pl = photo.naturalWidth * k, ph = photo.naturalHeight * k, [ex, ey, el, eh, debut = .07] = ou[nom], net = Math.min(2, devicePixelRatio || 1);
		if (el * pl < LARGE) { retirer(s); return; }
		const parent = photo.parentElement; if (getComputedStyle(parent).position === 'static') parent.classList.add('a-fond');
		const x = photo.offsetLeft + gauche + (L - pl) * px, y = photo.offsetTop + haut + (H - ph) * py, W = Math.max(2, Math.round(el * pl * net)), Z = Math.max(2, Math.round(eh * ph * net));
		if (!s.toile) { s.toile = document.createElement('canvas'); s.toile.className = 'fond-anime'; s.toile.setAttribute('aria-hidden', 'true'); s.c = s.toile.getContext('2d'); s.matiere = gl.createTexture(); }
		if (s.toile.previousSibling !== photo) photo.after(s.toile);
		s.toile.width = W; s.toile.height = Z;
		Object.assign(s.toile.style, { left: `${x + ex * pl}px`, top: `${y + ey * ph}px`, width: `${el * pl}px`, height: `${eh * ph}px` });
		s.c.imageSmoothingQuality = 'high'; s.c.drawImage(photo, -ex * W / el, -ey * Z / eh, W / el, Z / eh);
		gl.bindTexture(gl.TEXTURE_2D, s.matiere); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.toile);
		for (const [quoi, valeur] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, quoi, valeur);
		s.forme = Math.min(1.6, W / Z * 2); s.debut = debut;
		reveiller();
	}

	/* --- L'horloge. --- */
	let image = 0, avant = 0;
	function peindre(s, t) {
		const { width: W, height: Z } = s.toile;
		/* La toile cachée ne fait que grandir : la changer de taille à chaque écran coûterait plus que les peindre. */
		if (toile.width < W || toile.height < Z) { toile.width = Math.max(toile.width, W); toile.height = Math.max(toile.height, Z); }
		gl.viewport(0, toile.height - Z, W, Z); gl.bindTexture(gl.TEXTURE_2D, s.matiere);
		gl.uniform1f(lieux.t, t); gl.uniform1f(lieux.g, s.rang); gl.uniform1f(lieux.forme, s.forme); gl.uniform1f(lieux.debut, s.debut); gl.drawArrays(gl.TRIANGLES, 0, 3);
		s.c.clearRect(0, 0, W, Z); s.c.drawImage(toile, 0, 0, W, Z, 0, 0, W, Z);
	}
	function battre(maintenant) {
		image = 0; if (perdu) return;
		const vus = [...suivis.values()].filter((s) => s.visible && s.toile); if (!vus.length) return;
		image = requestAnimationFrame(battre);
		if (maintenant - avant < 32) return;
		avant = maintenant;
		/* La photo passe ou s'efface : sa toile la suit. */
		vus.forEach((s) => { const o = getComputedStyle(s.photo).opacity; if (o !== s.opacite) s.toile.style.opacity = s.opacite = o; if (o > 0) peindre(s, maintenant / 1000); });
	}
	const reveiller = () => { image ||= requestAnimationFrame(battre); };

	/* --- Les photos : celles de la page, puis celles qui arrivent (un rayon qui se charge, une fiche ouverte par-dessus). --- */
	const mesure = new ResizeObserver((l) => l.forEach(({ target }) => { const s = suivis.get(target); if (s?.vu) poser(s); }));
	const regard = new IntersectionObserver((l) => l.forEach(({ target, isIntersecting }) => { const s = suivis.get(target); if (!s) return; s.visible = isIntersecting; if (isIntersecting && !s.vu) { s.vu = true; poser(s); } if (isIntersecting) reveiller(); }), { rootMargin: '80px' });
	let rang = 0;
	function suivre(photo) {
		if (suivis.has(photo) || !nommer(photo.currentSrc || photo.src || '')) return;
		if (!gl && !allumer()) { gl = null; return; }
		suivis.set(photo, { photo, rang: (rang += 1) * 1.3 });
		photo.addEventListener('load', () => { const s = suivis.get(photo); if (s?.vu) poser(s); });
		mesure.observe(photo); regard.observe(photo);
	}
	const chercher = (zone) => { if (zone.matches?.('img')) suivre(zone); zone.querySelectorAll?.('img').forEach(suivre); };
	chercher(document);
	document.addEventListener('load', (e) => { if (e.target.matches?.('img')) suivre(e.target); }, true);
	new MutationObserver((l) => {
		l.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && !n.classList.contains('fond-anime')) chercher(n); }));
		suivis.forEach((s, photo) => { if (photo.isConnected) return; retirer(s); mesure.unobserve(photo); regard.unobserve(photo); suivis.delete(photo); });
	}).observe(document.body, { childList: true, subtree: true });
})();
