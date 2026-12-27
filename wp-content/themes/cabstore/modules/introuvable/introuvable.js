/*
 * SEA en mode 404. Une seule matière, les lettres de code du site (modules/heros/glyphes.js), et une seule horloge, t, en secondes :
 * la sphère arrive du coin où vit le compagnon, tourne comme une roue de chargement, se brouille, éclate, et ses lettres écrivent le 404, de gauche à droite.
 * Ensuite il ondule. Le doigt ou la souris repoussent les lettres comme une matière aimantée : chacune a sa vitesse et son ressort, et revient.
 * L'horloge s'arrête hors de l'écran et onglet caché. Mouvement réduit : le 404 déjà écrit, une image. Sans WebGL : le 404 en texte (introuvable.css).
 */
document.querySelectorAll('[data-introuvable]').forEach((scene) => {
	const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, toile = scene.querySelector('canvas'), code = scene.querySelector('.introuvable__code');
	/* Les moments de la scène. */
	const ARRIVE = .3, CHARGE = 1.3, BROUILLE = 2.3, ECLAT = 2.8, ECRIT = 3.15, FIN = 5.4;

	/* ——— La ligne du terminal : « cab: », l'attente, puis le verdict et l'adresse demandée ——— */
	const ligne = scene.querySelector('.introuvable__ligne'), [mot, adresse] = ligne.children, verdict = mot.textContent;
	function demandee() {
		const brut = location.href.split(/[?#]/)[0].replace(scene.dataset.introuvable, '');
		let lu = brut;
		try { lu = decodeURI(brut); } catch { /* une adresse mal écrite se montre telle quelle */ }
		lu = lu.replace(/\p{C}/gu, '');
		/* Trop longue, elle s'arrête à son dernier mot entier. */
		const regle = document.createElement('canvas').getContext('2d'), s = getComputedStyle(ligne);
		regle.font = `${s.fontSize} ${s.fontFamily}`;
		const place = Math.floor(ligne.clientWidth / regle.measureText('0').width) - verdict.length - 1;
		if (lu.length <= place) return lu;
		const court = lu.slice(0, place), fin = Math.max(court.lastIndexOf('/'), court.lastIndexOf('-'));
		return fin > 4 ? court.slice(0, fin) : court;
	}
	const but = demandee(), DEBUT = verdict.indexOf(' ') + 1;
	function ecrire(n) {
		mot.textContent = verdict.slice(0, n);
		adresse.textContent = but.slice(0, Math.max(0, n - verdict.length));
	}
	/* Combien de signes sont écrits à l'instant t. */
	const frappe = (t) => Math.min(verdict.length + but.length, t < ECLAT ? Math.min(DEBUT, Math.max(0, Math.floor((t - .5) * 14))) : DEBUT + Math.floor((t - ECLAT) * 30));

	/* ——— Les lettres ——— */
	const l = window.CabGlyphes?.(toile, `
		attribute vec2 but, sort, ecart; attribute vec3 boule, encre;
		uniform vec2 taille, foyer; uniform float t, tour, rayon, taillee, brouille, charge, ppp, corps;
		float alea(float n) { return fract(sin(n) * 43758.5453); }
		void main() {
			float h = sort.y, h2 = alea(h * 91.7), h3 = alea(h * 37.1 + 2.);
			/* La sphère, penchée. */
			vec3 b = tourne(boule, tour);
			b.xy = mat2(.94, .34, -.34, .94) * b.xy;
			vec2 p = foyer + vec2(b.x, -b.y) * rayon;
			/* Brouillée : des tranches glissent d'un coup, comme une image mal reçue. */
			float tic = floor(t * 18.), tranche = floor(b.y * 6. + tic * .37), coup = alea(tranche * 7.3 + tic * 13.1), casse = brouille * step(.45, coup);
			p.x += (coup - .72) * casse * rayon * 3.4;
			p += (vec2(h2, h3) - .5) * brouille * brouille * rayon * .4;
			/* L'éclat : chacune file droit devant elle, vite puis de moins en moins. Celles de devant viennent vers nous. */
			float elan = 1. - exp(-max(t - ${ECLAT.toFixed(2)}, 0.) * 4.4);
			vec2 sens = normalize(vec2(b.x, -b.y) + (vec2(h2, h3) - .5) * .9);
			p += sens * elan * (.12 + h3 * .8) * length(taille) * .5;
			/* Sa place dans le 404, qui ondule ; ecart : ce que le doigt lui a fait. */
			float houle = sin(but.x * .007 + but.y * .005 - t * 1.1) * .6 + sin(but.y * .012 - but.x * .004 + t * .7) * .4;
			vec2 la = but + vec2(cos(but.y * .011 + t * .6) * 3., houle * 6.) + ecart, v = la - p;
			float k = clamp((t - ${ECRIT.toFixed(2)} - but.x / taille.x * .7 - h * .35) / 1.1, 0., 1.), pose = k * k * k * (k * (k * 6. - 15.) + 10.);
			p = mix(p, la, pose) + vec2(-v.y, v.x) * sin(pose * 3.1416) * (h2 - .5) * .6;
			gl_Position = vec4(p.x / taille.x * 2. - 1., 1. - p.y / taille.y * 2., 0., 1.);
			float pousse = min(1., length(ecart) / 46.), sphere = corps * (.7 + .42 * b.z) * mix(.45, 1., rayon / taillee) * (1. + elan * max(b.z, 0.) * 1.9);
			gl_PointSize = ppp * mix(sphere, corps * (1. + pousse * .22), pose);
			/* Le 404 s'éclaircit et se remplit avec la houle ; bousculée, une lettre se remplit. */
			float plein = mix(.5 + h * .45, .6 + .34 * sin(but.x * .009 - but.y * .013 - t * 1.3) * .8 + (sort.x - .8) * .8 + pousse * .3, pose);
			float saut = step(.94, fract(h * 71. + floor(t * 1.2 + h * 5.) * .381)) * 3.;
			rang = clamp(floor(plein * RAMPE) + saut + casse * floor(h2 * 9.), 2., RAMPE - 1.);
			teinte = mix(encre, vec3(1.), casse * step(.6, h3));
			/* La roue : un arc plein court autour de la sphère, le reste pâlit. */
			float arc = .5 + .5 * cos(atan(b.y, b.x) + t * 8.), cote = length(b.xy), clair = mix(.3, 1., smoothstep(.35, .9, cote)) * (b.z < 0. ? .5 : 1.);
			voile = mix(mix(clair * mix(1., .34 + 1.1 * arc * arc, charge), 1., elan) * (1. - elan * .35), 1., pose);
			penche = mix(elan * (h - .5) * 9., pousse * (h - .5) * 2.4, pose);
		}`, ['taille', 'foyer', 't', 'tour', 'rayon', 'taillee', 'brouille', 'charge', 'ppp', 'corps'], [['but', 2], ['sort', 2], ['ecart', 2], ['boule', 3], ['encre', 3]]);
	scene.classList.add('est-prete');
	scene.classList.toggle('est-en-lettres', Boolean(l));

	const PAS = 12, borner = (v) => Math.min(1, Math.max(0, v)), doux = (k) => k * k * (3 - 2 * k), meler = (a, b, k) => a + (b - a) * k;
	/* Les couleurs du décor, éclaircies pour l'encre : violet, cyan, jaune, corail. */
	const COULEURS = [[.62, .38, 1], [.16, .84, .95], [1, .86, .22], [1, .47, .38]];
	let large = 0, haut = 0, milieu = [0, 0], donnees = null, vitesses = null, corps = 0, portee = 0, t = calme ? 60 : l ? 0 : ECLAT - .5, tour = 0, image = 0, avant = 0, peinte = 0, vue = false, bouge = false;

	/* Le 404 dessiné en petit, une case par lettre, puis relu. */
	async function lire() {
		await document.fonts.load('800 100px "Funnel Display"', '404').catch(() => {});
		[large, haut] = [scene.clientWidth, scene.clientHeight];
		const s = getComputedStyle(code), cadre = scene.getBoundingClientRect(), r = code.getBoundingClientRect(), etire = Number(s.getPropertyValue('--etire'));
		milieu = [r.left - cadre.left + r.width / 2, r.top - cadre.top + r.height / 2];
		/* Une case suit la taille du 404 : partout à peu près le même nombre de lettres. */
		const corpsCode = parseFloat(s.fontSize), cl = Math.max(4.3, corpsCode / 92), ch = cl * 1.38, colonnes = Math.ceil(large / cl), lignes = Math.ceil(haut / ch), ppp = Math.min(devicePixelRatio, 2);
		corps = ch * 1.3; portee = Math.max(74, corpsCode * .2);
		const masque = Object.assign(document.createElement('canvas'), { width: colonnes, height: lignes }), m = masque.getContext('2d', { willReadFrequently: true });
		m.setTransform(1 / cl, 0, 0, etire / ch, milieu[0] / cl, milieu[1] / ch);
		m.font = `800 ${s.fontSize} "Funnel Display", system-ui, sans-serif`;
		m.letterSpacing = s.letterSpacing;
		const mesure = m.measureText('404');
		m.fillText('404', (mesure.actualBoundingBoxLeft - mesure.actualBoundingBoxRight) / 2, (mesure.actualBoundingBoxAscent - mesure.actualBoundingBoxDescent) / 2);
		const px = m.getImageData(0, 0, colonnes, lignes).data, lettres = [];
		for (let k = 0; k < colonnes * lignes; k += 1) {
			const plein = px[k * 4 + 3] / 255;
			if (plein < .35) continue;
			const x = (k % colonnes + .5) * cl, y = (Math.floor(k / colonnes) + .5) * ch, h = (Math.imul(k ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296;
			/* Des coulées de couleur, dont les bords se mêlent. */
			const u = (x - milieu[0]) / r.width * 2, w = (y - milieu[1]) / r.height * 2, c = 42.1 + u * 2 + Math.sin(w * 1.9 + u * 2.4) * .6 + Math.sin(u * 5 - w * 1.6) * .3 + h * .24;
			lettres.push({ x, y, h, plein, encre: COULEURS[Math.floor(c) % 4] });
		}
		/* La sphère : le haut du 404 fait le haut, sa gauche la gauche. Les coulées restent des coulées. */
		const BANDE = 60, rangs = [...lettres].sort((a, b) => a.y - b.y), n = rangs.length;
		const points = rangs.map((_, i) => { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * q, y, Math.sin(a) * q]; });
		for (let i = 0; i < n; i += BANDE) { const ici = points.slice(i, i + BANDE).sort((a, b) => a[0] - b[0]); rangs.slice(i, i + BANDE).sort((a, b) => a.x - b.x).forEach((e, j) => { e.boule = ici[j]; }); }
		donnees = new Float32Array(lettres.flatMap((e) => [e.x, e.y, e.plein, e.h, 0, 0, ...e.boule, ...e.encre]));
		vitesses = new Float32Array(n * 2);
		toile.width = Math.round(large * ppp); toile.height = Math.round(haut * ppp);
		l.charger(donnees);
		l.g.uniform2f(l.u.taille, large, haut);
		l.g.uniform1f(l.u.ppp, ppp);
		l.g.uniform1f(l.u.corps, corps);
		peindre();
		reveiller();
	}

	function peindre() {
		const { g, u } = l, taillee = Math.min(large, haut) * (large < 861 ? .27 : .2), k = 1 - (1 - borner((t - ARRIVE) / 1)) ** 3, coin = [large - 44, haut - 44];
		/* Elle monte du coin par une courbe et grandit. */
		g.uniform2f(u.foyer, meler(coin[0], milieu[0], k), meler(coin[1], milieu[1], k) - Math.sin(k * Math.PI) * haut * .1);
		g.uniform1f(u.rayon, meler(t < ARRIVE ? 0 : 6, taillee, k) * (1 - doux(borner((t - BROUILLE) / (ECLAT - BROUILLE))) * .16));
		g.uniform1f(u.taillee, taillee);
		g.uniform1f(u.t, t);
		g.uniform1f(u.tour, tour);
		g.uniform1f(u.charge, doux(borner((t - CHARGE + .25) / .3)) * (1 - borner((t - BROUILLE) / .15)));
		g.uniform1f(u.brouille, t > ECLAT ? Math.max(0, 1 - (t - ECLAT) * 4) : borner((t - BROUILLE) / (ECLAT - BROUILLE)));
		l.dessiner();
	}

	/* ——— Le doigt ——— */
	const doigt = { x: 0, y: 0, vx: 0, vy: 0, la: 0, present: false };
	function pousser(dt) {
		doigt.la += ((doigt.present ? 1 : 0) - doigt.la) * Math.min(1, dt * 9);
		const R = portee, RAPPEL = 62, FREIN = 8.5, FORCE = R * .72 * RAPPEL * doigt.la;
		bouge = false;
		for (let i = 0, n = vitesses.length / 2; i < n; i += 1) {
			const o = i * PAS, dx = donnees[o] + donnees[o + 4] * .5 - doigt.x, dy = donnees[o + 1] + donnees[o + 5] * .5 - doigt.y, d = Math.hypot(dx, dy) || 1;
			let ax = -RAPPEL * donnees[o + 4], ay = -RAPPEL * donnees[o + 5];
			if (d < R && doigt.la > .01) {
				const f = (1 - d / R) ** .8, inegal = .75 + donnees[o + 3] * .5;
				/* Repoussée, et un peu entraînée par le geste. */
				ax += (dx / d * FORCE * inegal + doigt.vx * 5) * f; ay += (dy / d * FORCE * inegal + doigt.vy * 5) * f;
			}
			const vx = (vitesses[i * 2] + ax * dt) * Math.exp(-FREIN * dt), vy = (vitesses[i * 2 + 1] + ay * dt) * Math.exp(-FREIN * dt);
			vitesses[i * 2] = vx; vitesses[i * 2 + 1] = vy;
			donnees[o + 4] += vx * dt; donnees[o + 5] += vy * dt;
			if (!bouge && Math.abs(vx) + Math.abs(vy) + Math.abs(donnees[o + 4]) + Math.abs(donnees[o + 5]) > .4) bouge = true;
		}
		doigt.vx *= Math.exp(-14 * dt); doigt.vy *= Math.exp(-14 * dt);
		l.g.bufferSubData(l.g.ARRAY_BUFFER, 0, donnees);
	}
	function suivre(e) {
		const r = scene.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
		if (doigt.present) { doigt.vx = (doigt.vx + (x - doigt.x) * 30) * .5; doigt.vy = (doigt.vy + (y - doigt.y) * 30) * .5; }
		doigt.x = x; doigt.y = y; doigt.present = true;
	}
	const lacher = () => { doigt.present = false; };

	function battre(maintenant) {
		image = 0;
		const vif = t < FIN || doigt.present || bouge;
		/* Au repos, trente images par seconde suffisent à la houle. */
		if (vif || maintenant - peinte > 31) {
			const dt = Math.min(.05, (maintenant - peinte) / 1000);
			peinte = maintenant;
			t += dt;
			tour += dt * (t < CHARGE ? 5 : t < BROUILLE ? 2.2 + 3 * Math.sin((t - CHARGE) * 9) ** 2 : 1.2);
			if (t < FIN) { ligne.classList.add('est-frappe'); ecrire(frappe(t)); if (t < .5 || frappe(t) === DEBUT && t > 1) ligne.classList.remove('est-frappe'); } else ligne.classList.remove('est-frappe');
			if (l && donnees) { if (doigt.present || bouge) pousser(dt); peindre(); }
		}
		reveiller();
	}
	function reveiller() {
		if (image || !vue || calme || document.hidden || (!l && t >= FIN)) return;
		if (performance.now() - peinte > 200) peinte = performance.now() - 16;
		image = requestAnimationFrame(battre);
	}
	if (l) {
		new ResizeObserver(() => { if (scene.clientWidth !== large || scene.clientHeight !== haut) lire(); }).observe(scene);
		toile.addEventListener('webglcontextlost', () => { scene.classList.remove('est-en-lettres'); toile.hidden = true; });
		if (!calme) {
			scene.addEventListener('pointermove', suivre, { passive: true });
			scene.addEventListener('pointerdown', suivre, { passive: true });
			scene.addEventListener('pointerleave', lacher);
			scene.addEventListener('pointercancel', lacher);
			scene.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') lacher(); });
		}
	}
	ecrire(calme ? Infinity : 0);
	new IntersectionObserver(([e]) => { vue = e.isIntersecting; reveiller(); }).observe(scene);
	document.addEventListener('visibilitychange', reveiller);
});
