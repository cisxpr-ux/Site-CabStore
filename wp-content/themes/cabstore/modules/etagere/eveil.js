/*
 * L'ouverture d'OSC (Clément, 28/12/2026, 0 h 27 : « comme l'accueil du héros, dans l'écran, mais d'une autre répartition ; et quand on clique, ça forme OSC » ; 0 h 37 : « le play, tout simplement, à la place de Démarrer […] et quand OSC va disparaître, ça ramènera sur le menu, c'est tout »).
 *   const e = CabEveil(boite, { nom, decor, ouvre })     boite : la case de l'ouverture ; nom : OSC en image (assets/images/ecran/osc.webp) ; decor : celui du héros (assets/images/decor/haut.webp) ; ouvre() : le menu peut vivre, il paraît derrière. Null sans WebGL
 *   e.charge                                les deux images sont lues ; les lettres prennent leur place à la première image, quand la case se voit
 *   e.montrer(t) → vrai tant qu'elle dure   t : l'heure, en ms. Avant le départ, elle dure sans fin
 *   e.partir() ; e.parti                    on a touché l'écran. e.eclat : combien de secondes après, la lumière passe
 *   e.finir()                               tout est rendu, la carte graphique aussi
 * Au repos : la matière du héros, écrite en lettres, monte des bords et du bas de l'écran, et respire ; au milieu, un play tout rond. Touchée, elle se rassemble et écrit OSC ; une lumière passe, les lettres deviennent le ruban de satin de l'image ; il redevient lettres, qui filent vers nous, et le menu est là.
 * Les lettres viennent des images : leur couleur, leur épaisseur. La même planche que SEA (modules/heros/glyphes.js).
 */
window.CabEveil = (boite, { nom: adresse, decor: fond, ouvre = () => {} }) => {
	const TEMPS = { forme: 1.25, eclat: 1.25, passe: .85, defait: 2.7, part: 2.85, fin: 3.75 }, toile = document.createElement('canvas'), image = new Image(), decor = new Image(), play = Object.assign(document.createElement('i'), { className: 'osc__play' });
	const l = CabGlyphes(toile, `
		attribute vec2 place, repos, sort; attribute vec3 encre, teint; attribute float reste, pleine;
		uniform vec2 taille; uniform vec4 nom; uniform vec3 doigt; uniform float t, ne, forme, eclat, satin, part, ppp, corps, grain;
		float doux(float k) { k = clamp(k, 0., 1.); return k * k * (3. - 2. * k); }
		vec2 vire(vec2 v, float a) { float c = cos(a), n = sin(a); return vec2(c * v.x - n * v.y, n * v.x + c * v.y); }
		void main() {
			float hasard = sort.y, L = taille.x, H = taille.y;
			/* 1. Au repos : la houle du héros, deux vagues lentes qui se croisent ; elle naît du bas vers le haut. Le doigt l'écarte un peu. */
			float houle = sin(repos.x * .011 + repos.y * .006 - t * .9) * .6 + sin(repos.y * .014 - repos.x * .005 + t * .62) * .4, la = doux(ne * 1.6 - (1. - repos.y / H) * .4 - hasard * .2);
			vec2 p = repos + vec2(cos(repos.y * .012 + t * .5) * 3., houle * 5. + (1. - la) * 26.), fuit = p - doigt.xy; float pres = clamp(1. - length(fuit) / 46., 0., 1.);
			p += fuit / max(length(fuit), 1.) * pres * pres * 14. * doigt.z;
			/* 2. Chacune rejoint sa place dans le nom, par une courbe, les plus proches d'abord. Celles en trop s'effacent en route. */
			float k = doux((forme * 1.7 - clamp(length(repos - place) / length(taille), 0., 1.) * .5 - hasard * .2)), tour = (1. - k) * k * 5. * (hasard - .3);
			p = place + vire(p - place, tour) * (1. - k) + k * vec2(cos(place.y * .06 + t * 1.7), sin(place.x * .045 - t * 2.1)) * corps * .13;
			/* 3. La lumière, en biais : elle soulève les lettres et les blanchit ; derrière elle, elles sont devenues l'image. */
			float d = (place.x - nom.x + (place.y - nom.y) * .45) / nom.z - eclat, feu = exp(-d * d * 190.) * k;
			p.y -= feu * corps * 1.1;
			/* 4. Elles filent vers nous, du centre vers les bords. */
			float va = doux(part * 1.35 - hasard * .35); vec2 m = vec2(L, H) * .5;
			p = m + (p - m) * (1. + va * va * (2.2 + hasard * 3.4)); p.y += sin(p.x / L * 6. + t * 3.) * va * H * .05;
			gl_Position = vec4(p.x / L * 2. - 1., 1. - p.y / H * 2., 0., 1.);
			gl_PointSize = ppp * (mix(grain, corps * 1.02, k) + feu * corps * .55 + va * va * corps * 3.2);
			float bond = step(.94, fract(hasard * 71. + floor(t * 1.6 + hasard * 9.) * .381));
			rang = min(floor(clamp(mix(sort.x * (.86 + .2 * houle), pleine, k) + feu * .4, 0., .999) * RAMPE) + bond, RAMPE - 1.);
			teinte = mix(mix(teint, encre, k), vec3(1.), feu * .85);
			voile = la * mix(1., reste, doux(k * 1.6 - .4)) * mix(1., smoothstep(-.02, .1, d) + satin, k) * (1. - va * va);
			penche = tour * .8 + va * (hasard - .5) * 2.;
		}`, ['taille', 'nom', 'doigt', 't', 'ne', 'forme', 'eclat', 'satin', 'part', 'ppp', 'corps', 'grain'], [['place', 2], ['repos', 2], ['sort', 2], ['encre', 3], ['teint', 3], ['reste', 1], ['pleine', 1]]);
	if (!l) return null;
	const { g, u } = l, borner = (k) => Math.min(1, Math.max(0, k)), doux = (k) => { const b = borner(k); return b * b * (3 - 2 * b); }, entre = (s, a, b) => borner((s - a) / (b - a)), tirer = (k) => (Math.imul(k ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296;
	/* Le play : un triangle dont les trois coins sont bien ronds, autour de zéro. grand : la moitié de sa hauteur, à peu près. */
	const COINS = [[-.58, -.86], [.98, 0], [-.58, .86]], ROND = .62, chemin = (cx, cy, grand) => COINS.map((b, n) => {
		const [a, c] = [COINS[(n + 2) % 3], COINS[(n + 1) % 3]], vers = (q) => { const v = Math.hypot(q[0] - b[0], q[1] - b[1]); return [b[0] + (q[0] - b[0]) / v * ROND, b[1] + (q[1] - b[1]) / v * ROND]; }, px = ([x, y]) => `${(cx + x * grand).toFixed(2)} ${(cy + y * grand).toFixed(2)}`;
		return `${n ? 'L' : 'M'}${px(vers(a))}Q${px(b)} ${px(vers(c))}`;
	}).join('') + 'Z';
	let large = 0, haut = 0, nom = [], debut = 0, depart = 0, petit = 0, ouvert = false;
	const doigt = CabDoigt(() => toile.getBoundingClientRect());
	/* Une image réduite à une case par lettre, puis relue. */
	const relire = (l, h, poser) => { const m = Object.assign(document.createElement('canvas'), { width: l, height: h }).getContext('2d', { willReadFrequently: true }); m.imageSmoothingQuality = 'high'; poser(m); return m.getImageData(0, 0, l, h).data; };
	/* Des lettres vers des places, sans que tout se croise : le haut va en haut, la gauche à gauche. */
	const RANGS = 24, ranger = (qui, ou) => { const tri = [...ou].sort((a, b) => a.y - b.y), eux = [...qui].sort((a, b) => a.y - b.y), n = eux.length; for (let r = 0; r < RANGS; r += 1) { const v = tri.slice(Math.round(r / RANGS * tri.length), Math.round((r + 1) / RANGS * tri.length)).sort((a, b) => a.x - b.x), e = eux.slice(Math.round(r / RANGS * n), Math.round((r + 1) / RANGS * n)).sort((a, b) => a.x - b.x); e.forEach((x, i) => { const k = (i + .5) / e.length * v.length, c = v[Math.min(v.length - 1, Math.floor(k))]; x.va = c; x.garde = !c.pris; c.pris = true; }); } };
	function placer() {
		large = boite.clientWidth; haut = boite.clientHeight;
		const debout = haut > large, w = Math.min(large * (debout ? .8 : .56), 760), h = w * image.naturalHeight / image.naturalWidth, x = (large - w) / 2, y = (haut - h) / 2, ppp = Math.min(devicePixelRatio, 2);
		nom = [x, y, w, h]; petit = Math.min(large, haut) * (debout ? .13 : .1); image.style.cssText = `left: ${x}px; top: ${y}px; width: ${w}px`;
		/* Le nom : la clarté dit l'épaisseur du signe, la couleur celle de l'encre. Les creux restent d'un violet sombre, pour qu'il se lise d'un bloc. */
		const cl = Math.max(2.7, w / 132), ch = cl * 1.36, nc = Math.floor(w / cl), nl = Math.floor(h / ch), px = relire(nc, nl, (m) => m.drawImage(image, 0, 0, nc, nl)), places = [];
		for (let k = 0; k < nc * nl; k += 1) if (px[k * 4 + 3] >= 110) { const c = [0, 1, 2].map((i) => px[k * 4 + i] / 255), clair = c[0] * .3 + c[1] * .59 + c[2] * .11, vif = Math.min(1.35, 1 / Math.max(...c, .01)); places.push({ x: x + (k % nc + .5) * cl, y: y + (Math.floor(k / nc) + .5) * ch, encre: c.map((v, i) => Math.max([.3, .1, .58][i], v * vif)), pleine: Math.min(1, .2 + clair ** .7 * .95) }); }
		/* Le repos : le décor du héros, posé à l'envers : il monte du bas et des côtés, le milieu reste libre. Debout, il tient aussi le haut. Le blanc du papier devient le noir de l'écran. */
		const gl = debout ? 3.6 : 4.6, gh = gl * 1.42, lc = Math.ceil(large / gl), ll = Math.ceil(haut / gh), dh = large * decor.naturalHeight / decor.naturalWidth, grand = debout ? dh * 1.15 : Math.min(dh, haut * 1.02), dx = relire(lc, ll, (m) => {
			m.fillStyle = '#ffffff'; m.fillRect(0, 0, lc, ll); m.setTransform(lc / large, 0, 0, -ll / haut, 0, ll); m.drawImage(decor, 0, 0, large, grand);
			if (debout) { m.setTransform(-lc / large, 0, 0, ll / haut, lc, 0); m.globalCompositeOperation = 'multiply'; m.drawImage(decor, 0, 0, large, grand * .8); }
		}), lettres = [];
		for (let k = 0; k < lc * ll; k += 1) { const c = [0, 1, 2].map((i) => dx[k * 4 + i]), matiere = (255 - Math.min(...c)) / 255; if (matiere < .09) continue; const vif = Math.min(1.5, 235 / Math.max(...c, 1)); lettres.push({ x: (k % lc + .5) * gl, y: (Math.floor(k / lc) + .5) * gh, teint: c.map((v) => Math.min(1, (255 - (255 - v) * Math.min(1.7, .8 / matiere)) / 255 * vif)).map((v) => Math.max(0, v)), plein: Math.min(1, Math.max(.05, matiere * 1.15)), hasard: tirer(k) }); }
		/* Moins de lettres au repos que de places dans le nom : quelques-unes se dédoublent, l'une sur l'autre. */
		for (let k = 0; lettres.length < places.length * 1.04; k += 7) lettres.push({ ...lettres[k % lettres.length], hasard: tirer(k + 99991) });
		ranger(lettres, places);
		toile.width = Math.round(large * ppp); toile.height = Math.round(haut * ppp);
		l.charger(lettres.flatMap((e) => { const o = e.va; return [o.x, o.y, e.x, e.y, e.plein, e.hasard, ...o.encre, ...e.teint, e.garde ? 1 : 0, o.pleine]; }));
		g.uniform2f(u.taille, large, haut); g.uniform4f(u.nom, ...nom); g.uniform1f(u.ppp, ppp); g.uniform1f(u.corps, ch * 1.3); g.uniform1f(u.grain, gh * 1.3);
	}
	const moi = {
		eclat: TEMPS.eclat, get parti() { return depart > 0; },
		partir() { depart ||= performance.now(); },
		montrer(t) {
			if (boite.clientWidth !== large || boite.clientHeight !== haut) placer();
			debut ||= t;
			const s = depart ? Math.max(0, (t - depart) / 1000) : 0, eclat = -.3 + 1.8 * entre(s, TEMPS.eclat, TEMPS.eclat + TEMPS.passe), defait = doux(entre(s, TEMPS.defait, TEMPS.part + .1)), part = entre(s, TEMPS.part, TEMPS.fin), ou = (n) => `${((eclat - n) * 100).toFixed(1)}%`;
			doigt.suivre(); g.uniform3f(u.doigt, doigt.x, doigt.y, depart ? 0 : doigt.k);
			for (const [n, v] of Object.entries({ t: (t - debut) / 1000, ne: entre(t - debut, 0, 1500), forme: s / TEMPS.forme, eclat, satin: defait, part })) g.uniform1f(u[n], v);
			l.dessiner();
			image.style.maskImage = `linear-gradient(105deg, #000 ${ou(.1)}, transparent ${ou(0)})`; image.style.opacity = 1 - defait; image.style.scale = 1 + .02 * Math.sin(Math.PI * entre(s, TEMPS.eclat, TEMPS.defait));
			/* Le play respire ; touché, il se gonfle et disparaît, comme dans un dessin animé. */
			const vit = 1 + .05 * Math.sin((t - debut) / 420), la = doux(entre(t - debut, 700, 1200)), grand = depart ? (s < .12 ? 1 + s * 2.2 : 1.26 * (1 - doux((s - .12) / .16))) : vit * (.6 + .4 * la);
			play.style.clipPath = `path("${chemin(large / 2, haut / 2, petit * Math.max(.001, grand))}")`; play.style.opacity = la;
			/* Le noir s'en va avec les lettres : le menu est derrière. */
			if (part) { if (!ouvert) { ouvert = true; ouvre(); } boite.style.backgroundColor = `rgb(8 7 13 / ${(1 - doux(part * 1.25)).toFixed(3)})`; }
			return s < TEMPS.fin;
		},
		finir() { g.getExtension('WEBGL_lose_context')?.loseContext(); boite.remove(); },
	};
	image.alt = decor.alt = ''; image.src = adresse; decor.src = fond;
	moi.charge = Promise.all([image.decode(), decor.decode()]).then(() => boite.prepend(toile, image, play));
	return moi;
};
