/*
 * La feuille des Études : on y dessine, au doigt, à la souris ou au stylet. La gomme frotte vraiment ; un simple appui, et elle suit elle-même chaque trait pour l'effacer (gomme.js).
 * Le coin corné plie la feuille : tiré ou touché, elle devient un origami, dessins compris, chaque fois un autre (vol.js, origamis.js). On le lance d'un geste ; il revient et se déplie.
 * À côté, l'ordinateur : on le touche, il s'ouvre (scene.js, poste.js). SEA y écrit une commande, la touche Entrée fait naître l'origami en lumière, et le toucher le pose en papier sur la table.
 * L'encre est posée en « multiply » sur la feuille de la photo : l'ombre de la fenêtre passe dessus. Sans WebGL : la feuille et la gomme. En mouvement réduit, l'ordinateur s'ouvre d'un coup, déjà posé, et la feuille ne se plie pas.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.cahier = async (zone) => {
	const vue = zone.querySelector('.cahier__feuille'), gomme = zone.querySelector('.cahier__gomme'), pc = zone.querySelector('.cahier__pc'), poste = zone.querySelector('.cahier__poste'), cahier = zone.querySelector('.cahier'), coin = zone.querySelector('.cahier__coin'), prise3d = zone.querySelector('.cahier__avion'), calme = matchMedia('(prefers-reduced-motion: reduce)'), p = vue.getContext('2d');
	/* encre : ce qui est sec, et que la gomme enlève ; par-dessus, à chaque image, ce qui est en train de s'écrire. */
	const encre = document.createElement('canvas'), e = encre.getContext('2d'), fraiche = document.createElement('canvas'), n = fraiche.getContext('2d');
	let gommage = false, L = 0, H = 0, U = 1, fin = 1, cases = [1, 1], angle = 0, vit = false, image = 0, trait = null, montre = 0, avion = null, scene = null, traits = [], neufs = [], peluches = [], enTrain = null;
	const enCours = new Set();
	zone.hidden = false;
	const style = getComputedStyle(vue), teinte = (n) => { const i = document.createElement('i'); i.style.color = `var(${n})`; zone.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, BLEU = teinte('--encre-bleue');

	function mesurer() {
		if (!vue.clientWidth || (vue.clientWidth === L && vue.clientHeight === H)) return;
		const large = L, avant = encre.width ? Object.assign(document.createElement('canvas'), { width: encre.width, height: encre.height }) : null;
		avant?.getContext('2d').drawImage(encre, 0, 0);
		[L, H] = [vue.clientWidth, vue.clientHeight];
		fin = Math.min(2, devicePixelRatio);
		cases = style.getPropertyValue('--cases').trim().split(' ').map(Number);
		angle = parseFloat(style.rotate) * Math.PI / 180 || 0;
		U = L / cases[0];
		for (const c of [vue, encre, fraiche]) { c.width = L * fin; c.height = H * fin; }
		for (const c of [p, e, n]) c.setTransform(fin, 0, 0, fin, 0, 0);
		if (avant) { const k = Math.min(L / avant.width, H / avant.height); e.drawImage(avant, (L - avant.width * k) / 2, (H - avant.height * k) / 2, avant.width * k, avant.height * k); }
		/* Les traits gardent leurs points : la gomme les suivra encore. */
		if (large) traits = traits.map((q) => q.map(([x, y]) => [x * L / large, y * L / large]));
		dessiner();
		cadrer();
	}
	const versFeuille = ([x, y]) => [L / 2 + x * U, H / 2 - y * U];
	/* Le doigt dans la feuille, penchée comme elle. */
	const lieu = (ev) => { const r = vue.getBoundingClientRect(), x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2, c = Math.cos(angle), s = Math.sin(angle); return [L / 2 + x * c + y * s, H / 2 - x * s + y * c]; };

	/* Un trait de stylo : souple entre ses points, un peu plus fin quand la main va vite. */
	function tracer(c, points, couleur = BLEU) {
		c.strokeStyle = c.fillStyle = couleur; c.lineCap = c.lineJoin = 'round';
		const gros = Math.max(1.9, U * .085);
		if (points.length < 3) { const [x, y] = points[0]; c.beginPath(); c.arc(x, y, gros * .7, 0, 7); c.fill(); return; }
		let l = gros, [ax, ay] = points[0];
		for (let i = 1; i < points.length; i += 1) {
			const [x, y] = points[i - 1], [nx, ny] = points[i], mx = (x + nx) / 2, my = (y + ny) / 2;
			l += (gros * (1.12 - Math.min(.45, Math.hypot(nx - x, ny - y) / U * .5)) - l) * .25;
			c.lineWidth = l; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(x, y, mx, my); c.stroke();
			[ax, ay] = [mx, my];
		}
	}
	function dessiner() {
		p.clearRect(0, 0, L, H);
		p.drawImage(encre, 0, 0, L, H);
		if (gommage) p.drawImage(fraiche, 0, 0, L, H);
		pelucher();
		if (trait) tracer(p, trait.points);
		for (const a of enCours) a.dessin(p, a.k);
	}
	/* Les peluches : de petits rouleaux gris qui sautent de côté, roulent, puis s'en vont. */
	function pelucher() {
		p.lineCap = 'round';
		for (const m of peluches) { p.save(); p.translate(m.x, m.y); p.rotate(m.a); p.globalAlpha = Math.min(1, (1 - m.age / m.vie) * 2.5); p.strokeStyle = m.teinte; p.lineWidth = m.gros; p.beginPath(); p.arc(0, m.long, m.long, -Math.PI / 2 - m.tour, -Math.PI / 2 + m.tour); p.stroke(); p.restore(); }
	}
	function semer(x, y, cap) { const c = cap + (Math.random() < .5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - .5)), v = 30 + Math.random() * 90, g = gomme.offsetHeight / 40; peluches.push({ x, y, vx: Math.cos(c) * v, vy: Math.sin(c) * v, a: Math.random() * 7, va: (Math.random() - .5) * 16, age: 0, vie: .7 + Math.random() * .7, gros: (1.6 + Math.random() * 1.5) * g, long: (2.4 + Math.random() * 3) * g, tour: .5 + Math.random() * .6, teinte: Math.random() < .5 ? '#a9adbd' : '#8a93b4' }); }
	function rouler(dt) { for (const m of peluches) { m.age += dt; const f = Math.exp(-dt * 5); m.vx *= f; m.vy = m.vy * f + (m.age > m.vie * .6 ? 260 * dt : 0); m.va *= f; m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.va * dt; } peluches = peluches.filter((m) => m.age < m.vie); }
	/* Une chose qui dure : dessin(contexte, k), k de 0 à 1, puis elle sèche. */
	function jouer(duree, dessin, seche) { return new Promise((fini) => { const a = { duree: calme.matches ? 0 : duree, dessin, k: 0, t: 0, finir() { enCours.delete(a); if (seche) dessin(e, 1); fini(); } }; enCours.add(a); reveiller(); }); }
	let avant = 0;
	function battre(t) {
		image = 0;
		const dt = Math.min(50, t - avant); avant = t;
		for (const a of [...enCours]) { a.t += dt; a.k = a.duree ? Math.min(1, a.t / a.duree) : 1; if (a.k === 1) a.finir(); }
		rouler(dt / 1000);
		dessiner();
		const d = scene ? scene.vivre(dt / 1000) : {};
		if (scene) suivre(d);
		if (vit && (enCours.size || peluches.length || d.bouge)) image = requestAnimationFrame(battre);
	}
	function reveiller() { if (vit && !image) { avant = performance.now() - 16; image = requestAnimationFrame(battre); } }
	const tenir = (k) => k * k * (3 - 2 * k);

	/* La main qui montre s'arrête là où elle en est, son trait fini. */
	function achever() { if (montre !== 1) return; montre = 3; for (const a of [...enCours]) { a.k = 1; a.finir(); } if (enTrain) traits.push(enTrain); enTrain = null; }
	/* À la première ouverture, une main montre : un petit avion et la boucle qu'il fait. */
	async function montrer() {
		if (montre) return;
		montre = 1;
		const g = Math.min(cases[0] / 12, cases[1] / 8), tremble = (i) => Math.sin(i * 1.3) * .03 + Math.sin(i * .5) * .04, ligne = (...pts) => pts.slice(1).flatMap((q, i) => Array.from({ length: 9 }, (_, k) => [0, 1].map((c) => pts[i][c] + (q[c] - pts[i][c]) * k / 8)));
		const boucle = Array.from({ length: 70 }, (_, i) => { const k = i / 69, a = Math.min(1, Math.max(0, (k - .3) / .45)) * 2 * Math.PI; return [-4.4 + 4.6 * k + 1.25 * Math.sin(a), -2.1 + 1.6 * k + 1.15 * (1 - Math.cos(a))]; });
		const montres = [...Array.from({ length: 10 }, (_, i) => boucle.slice(i * 7, i * 7 + 5)), ligne([.9, -.1], [4.2, 2.3], [2.3, -.9], [1.75, .1], [.9, -.1]), ligne([4.2, 2.3], [1.75, .1], [1.8, -1.15], [2.15, -.55])];
		for (const m of montres) {
			const pts = m.map(([x, y], i) => versFeuille([x * g + tremble(i), y * g + tremble(i + 4)]));
			enTrain = pts;
			await jouer(m.length < 9 ? 70 : 520, (c, k) => tracer(c, pts.slice(0, Math.max(1, Math.round(tenir(k) * pts.length)))), true);
			if (montre !== 1) return;
			traits.push(pts); enTrain = null;
		}
		montre = 3;
	}

	vue.addEventListener('pointerdown', (ev) => {
		if (ev.button || trait) return;
		ev.preventDefault();
		/* La main qui montrait s'efface devant la vraie. */
		if (montre === 1 || montre === 3) { montre = 2; enCours.clear(); traits = []; e.clearRect(0, 0, L, H); }
		vue.setPointerCapture(ev.pointerId);
		trait = { id: ev.pointerId, points: [lieu(ev)] };
		dessiner();
	});
	vue.addEventListener('pointermove', (ev) => {
		if (trait?.id !== ev.pointerId) return;
		for (const c of ev.getCoalescedEvents?.() ?? [ev]) { const q = lieu(c), [x, y] = trait.points.at(-1); if (Math.hypot(q[0] - x, q[1] - y) > 1.5) trait.points.push(q); }
		dessiner();
	});
	/* Ce qu'on dessine pendant que la gomme travaille lui échappe : il attend à part. */
	const lever = (ev) => { if (trait?.id !== ev.pointerId) return; tracer(gommage ? n : e, trait.points); (gommage ? neufs : traits).push(trait.points); trait = null; dessiner(); };
	for (const quoi of ['pointerup', 'pointercancel']) vue.addEventListener(quoi, lever);

	/* La gomme, tenue : ce qu'elle couvre s'en va, en deux passages comme une vraie. */
	let prise = null, frottee = false, place = [0, 0];
	const bouger = (x, y) => { place = [x, y]; gomme.style.translate = x || y ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : ''; };
	/* Son milieu, dans la feuille. */
	const dessous = () => { const r = gomme.getBoundingClientRect(); return lieu({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); };
	const segment = (a, b) => { const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); return Array.from({ length: m + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]); };
	function frotter(a, b, force = .7) {
		e.save(); e.globalCompositeOperation = 'destination-out'; e.globalAlpha = force; e.lineCap = 'round'; e.lineWidth = gomme.offsetHeight * .92;
		e.beginPath(); e.moveTo(...a); e.lineTo(b[0] + .01, b[1]); e.stroke(); e.restore();
	}
	const rentrer = () => { const { translate, rotate } = gomme.style; bouger(0, 0); gomme.style.rotate = ''; if (translate && !calme.matches) gomme.animate({ translate: [translate, '0px 0px'], ...(rotate && { rotate: [rotate, getComputedStyle(gomme).rotate] }) }, { duration: 450, easing: 'cubic-bezier(.23, 1, .32, 1)' }); };
	gomme.addEventListener('dragstart', (ev) => ev.preventDefault());
	gomme.addEventListener('pointerdown', (ev) => { if (ev.button || gommage) return; gomme.setPointerCapture(ev.pointerId); frottee = false; prise = { id: ev.pointerId, x: ev.clientX - place[0], y: ev.clientY - place[1], la: dessous(), passe: [] }; });
	gomme.addEventListener('pointermove', (ev) => {
		if (prise?.id !== ev.pointerId) return;
		const x = ev.clientX - prise.x, y = ev.clientY - prise.y;
		if (!frottee && Math.hypot(x - place[0], y - place[1]) < 5) return;
		frottee = true;
		bouger(x, y);
		const la = dessous();
		frotter(prise.la, la);
		prise.passe.push(...segment(prise.la, la));
		if (Math.random() < .3 && la[0] > 0 && la[0] < L && la[1] > 0 && la[1] < H) semer(...la, Math.atan2(la[1] - prise.la[1], la[0] - prise.la[0]));
		prise.la = la;
		dessiner(); reveiller();
	});
	const reposer = (ev) => { if (prise?.id !== ev.pointerId) return; if (frottee) { traits = CabGomme.enlever(traits.map((q) => q.flatMap((a, i) => (i ? segment(q[i - 1], a).slice(1) : [a]))), prise.passe, gomme.offsetHeight * .4); rentrer(); } prise = null; };
	for (const quoi of ['pointerup', 'pointercancel']) gomme.addEventListener(quoi, reposer);
	/* Touchée, elle suit les traits elle-même. Sa pointe, le bout blanc, est ce qui frotte ; son corps traîne derrière, dans le sens du geste. */
	async function gommer() {
		achever();
		const G = gomme.offsetWidth, h = gomme.offsetHeight, POINTE = G * .3, repos = parseFloat(getComputedStyle(gomme).rotate) * Math.PI / 180 || 0, f = cahier.getBoundingClientRect(), milieu = [gomme.offsetLeft + G / 2, gomme.offsetTop + h / 2], c = Math.cos(angle), s = Math.sin(angle);
		/* De la feuille, penchée, au panneau, et retour. */
		const dehors = ([x, y]) => { const u = x - L / 2, v = y - H / 2; return [vue.offsetLeft + L / 2 + u * c - v * s, vue.offsetTop + H / 2 + u * s + v * c]; }, dedans = lieu({ clientX: f.left + milieu[0] - Math.cos(repos) * POINTE, clientY: f.top + milieu[1] - Math.sin(repos) * POINTE });
		const chemin = CabGomme(traits, dedans, h);
		if (!chemin) return;
		if (calme.matches) { e.clearRect(0, 0, L, H); traits = []; dessiner(); return; }
		gommage = true; n.clearRect(0, 0, L, H); neufs = [];
		let avant = 0, la = null, propre = 0, cap = repos, seme = 0;
		await jouer(chemin.duree * 1000, (_, k) => {
			/* Plusieurs pas par image : la ligne effacée est celle qu'elle a vraiment suivie. */
			const fin = k * chemin.duree, pas = Math.max(1, Math.ceil((fin - avant) / .006));
			let q = null;
			for (let i = 1; i <= pas; i += 1) {
				q = chemin.a(avant + (fin - avant) * i / pas);
				if (!q.pose) { la = null; continue; }
				const ici = [q.x, q.y];
				if (la) { frotter(la, ici, .5); seme += Math.hypot(ici[0] - la[0], ici[1] - la[1]); if (seme > h * 1.5) { seme = 0; semer(...ici, q.cap); } }
				la = ici;
			}
			/* Ce qu'elle a repassé est propre. */
			for (const bout = Math.floor(q.passe); propre < bout; propre += 1) if (!chemin.ruptures.some((r) => r.apres === propre)) frotter(chemin.points[propre], chemin.points[propre + 1] ?? chemin.points[propre], 1);
			const vise = q.cap + angle + Math.PI, dt = fin - avant; cap += Math.atan2(Math.sin(vise - cap), Math.cos(vise - cap)) * Math.min(1, dt * 11); avant = fin;
			const [x, y] = dehors([q.x, q.y]), haut = q.haut * h * .35;
			bouger(x + Math.cos(cap) * POINTE - milieu[0], y + Math.sin(cap) * POINTE - haut - milieu[1]); gomme.style.rotate = `${(cap * 180 / Math.PI).toFixed(1)}deg`;
		}, false);
		e.clearRect(0, 0, L, H); e.drawImage(fraiche, 0, 0, L, H); traits = neufs; gommage = false;
		dessiner(); rentrer(); reveiller();
	}
	gomme.addEventListener('click', (ev) => { if (cahier.classList.contains('est-envolee') || gommage) return; if (frottee && ev.detail) { frottee = false; return; } gommer(); });

	/* --- En 3D. --- */
	/* La feuille, la photo et la gomme, en pixels dans le panneau : ce que la 3D recouvre. */
	function cadrer() {
		if (!scene || !L) return;
		const c = { x: cahier.offsetLeft, y: cahier.offsetTop, l: cahier.offsetWidth, h: cahier.offsetHeight }, dans = (el) => ({ x: c.x + el.offsetLeft, y: c.y + el.offsetTop, l: el.offsetWidth, h: el.offsetHeight });
		scene.cadrer(zone.offsetWidth, zone.offsetHeight, { ...dans(vue), angle, coin: parseFloat(style.getPropertyValue('--coin')) * U }, c, { ...dans(gomme), angle: parseFloat(getComputedStyle(gomme).rotate) * Math.PI / 180 || 0 });
		scene.redessiner(); reveiller();
	}
	const { pieces, images } = JSON.parse(zone.dataset.trois), { invite } = zone.dataset, repos = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
	let appele = null, clavier = false;
	const appeler = () => { appele ??= (async () => {
		for (const src of pieces) await CabApporter(src);
		const s = await CabEtude(images);
		if (!s) return;
		scene = s; cahier.after(s.toile); s.toile.className = 'cahier__vol'; cadrer();
		s.toile.addEventListener('webglcontextlost', () => { scene = avion = null; s.toile.remove(); cahier.classList.remove('est-pliable', 'est-envolee', 'est-ouverte'); prise3d.hidden = poste.hidden = pc.hidden = true; });
		if (!calme.matches) {
			avion = s.vol;
			/* La table nue doit être là avant que la feuille la quitte. */
			await cahier.querySelector('.cahier__table img').decode();
			cahier.classList.add('est-pliable');
		}
		await new Promise(repos);
		await s.preparer(); cadrer();
		pc.hidden = false; inviter();
	})().catch((err) => { console.warn(err); }); };
	const poserEn = (el, [x, y], l, h = l) => { el.style.cssText = `width: ${l.toFixed(0)}px; height: ${h.toFixed(0)}px; transform: translate(${(x - l / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px)`; };
	function suivre({ vole, pleine }) {
		cahier.classList.toggle('est-envolee', !!vole);
		cahier.classList.toggle('est-ouverte', !!pleine);
		if (pleine) suivrePoste(); else if (!poste.hidden) refermer();
		if (!avion) return;
		const attend = avion.etat === 'attend' || avion.etat === 'tenu';
		if (attend) { const { x, y, z, taille } = avion.lieu(), k = scene.toile.offsetWidth / zone.offsetWidth; poserEn(prise3d, [zone.offsetWidth / 2 + x * k, zone.offsetHeight / 2 - y * k - z * .02], Math.max(44, taille)); }
		if (prise3d.hidden === attend) { prise3d.hidden = !attend; if (attend && clavier) prise3d.focus({ preventScroll: true }); }
		if (!vole && clavier && avion.etat === 'plat') { clavier = false; coin.focus({ preventScroll: true }); }
	}
	/* L'avion d'abord, puis un autre à chaque fois. */
	const SUITE = ['avion', 'grue', 'bateau', 'papillon', 'etoile', 'baleine'];
	let tourne = 0;
	function decoller() { if (!avion || avion.etat !== 'plat' || gommage || scene.poste?.vers || cahier.classList.contains('est-ouverte')) return false; achever(); trait = null; avion.prendre(encre, SUITE[tourne % SUITE.length]); tourne += 1; reveiller(); return true; }

	/* --- L'ordinateur. --- */
	const [touche, haut, bas, liste, fantome, fermer, ancre] = ['entree', 'haut', 'bas', 'liste', 'fantome', 'fermer', 'ancre'].map((c) => poste.querySelector(`.poste__${c}`)), dire = (detail) => dispatchEvent(new CustomEvent('cab:poste', { detail })), avancer = () => { if (calme.matches) { scene.poste.sauter(); for (let i = 0; i < 60; i += 1) scene.vivre(.2); suivre(scene.vivre(.01)); } reveiller(); };
	/* auClavier : ouvert au clavier, le focus suit les gestes du poste, puis revient à l'ordinateur. */
	let entree = false, auClavier = false;
	function inviter() { if (vit && scene?.poste && !scene.poste.vers) dire({ hote: zone, mot: scene.poste.papiers.size ? '' : invite }); }
	function ouvrir(ev) {
		if (!scene?.poste || scene.poste.vers || gommage || (avion && avion.etat !== 'plat')) return;
		achever();
		trait = null; auClavier = ev.detail === 0 && document.activeElement === pc; entree = false; scene.poste.trajet = calme.matches ? 0 : .75;
		scene.ouvrir(encre); avancer();
	}
	/* Fermé : la photo reprend sa place, la main retrouve la feuille. */
	function refermer() { poste.hidden = true; if (auClavier) pc.focus({ preventScroll: true }); auClavier = false; }
	function clore() { if (!scene?.poste?.vers) return; scene.fermer(); fermer.hidden = touche.hidden = haut.hidden = bas.hidden = liste.hidden = fantome.hidden = true; inviter(); avancer(); }
	function suivrePoste() {
		const o = scene.poste, r = o.reperes, pret = o.vers && o.ouvert > .9;
		if (!o.vers) return;
		if (poste.hidden) { poste.hidden = false; fermer.hidden = false; if (auClavier) fermer.focus({ preventScroll: true }); }
		if (touche.hidden === pret) { touche.hidden = !pret; if (pret && auClavier) touche.focus({ preventScroll: true }); }
		if (pret) { const [x, y] = scene.projeter(r.cle), e = o.petit ? 48 : Math.max(48, zone.offsetWidth * .06); poserEn(touche, o.petit ? [x, y] : [x + e * .25, y - e * .25], e); }
		/* Choisir : les deux flèches du clavier (sur l'écran, au téléphone), et la liste. */
		const choix = pret && o.choix, large = zone.offsetWidth * (o.petit ? .1 : .045);
		if (haut.hidden === choix) { haut.hidden = bas.hidden = !choix; liste.hidden = !choix || o.petit; }
		if (choix) {
			const [h, b] = [scene.projeter(r.haut), scene.projeter(r.bas)], e = Math.max(large, Math.abs(b[1] - h[1])), m = (h[1] + b[1]) / 2, gauche = o.petit ? 0 : large * .42;
			/* La flèche et Entrée sont voisines : leurs places se tournent le dos, elles ne se recouvrent jamais. */
			poserEn(haut, [h[0] - gauche, m - Math.max(e, 40) / 2], Math.max(large, 44), Math.max(e, 40)); poserEn(bas, [b[0] - gauche, m + Math.max(e, 40) / 2], Math.max(large, 44), Math.max(e, 40));
			if (!o.petit) { const [[x, y], [x2, y2]] = r.liste.map((q) => scene.projeter(q)); poserEn(liste, [(x + x2) / 2, (y + y2) / 2], x2 - x, y2 - y); }
		}
		const la = pret && o.etat === 'tourne';
		/* Tant que rien n'est posé, un curseur vient montrer qu'il se touche. */
		fantome.classList.toggle('est-montre', la && o.t > 1.2 && !o.papiers.size);
		if (fantome.hidden === la) fantome.hidden = !la;
		if (la) poserEn(fantome, scene.projeter(r.holo), zone.offsetWidth * .23);
		if (pret && o.etat !== 'ferme' && !entree) { entree = true; poserEn(ancre, scene.projeter(r.sea), zone.offsetWidth * (o.petit ? .1 : .065)); dire({ hote: ancre, dedans: true }); }
	}
	const presser = () => { if (!scene?.poste?.vers) return; scene.poste.entree(); avancer(); };
	pc.addEventListener('click', ouvrir);
	zone.addEventListener('cab:toucher', ouvrir);
	touche.addEventListener('pointerdown', (ev) => { if (!ev.button) presser(); });
	touche.addEventListener('click', (ev) => { if (!ev.detail) presser(); });
	const choisir = (quoi, rangee) => { if (!scene?.poste?.vers) return; scene.poste.choisir(quoi, rangee); avancer(); };
	haut.addEventListener('click', () => choisir(-1)); bas.addEventListener('click', () => choisir(1));
	liste.addEventListener('click', (ev) => { const c = liste.getBoundingClientRect(); choisir(Math.min(scene.poste.combien - 1, Math.max(0, Math.floor((ev.clientY - c.top) / c.height * scene.poste.combien))), true); });
	fantome.addEventListener('click', () => { scene.poste.toucher(); avancer(); });
	fermer.addEventListener('click', clore);
	/* La vraie touche Entrée, les flèches, et Échap ; sauf quand on est en train d'agir ailleurs dans la page. */
	document.addEventListener('keydown', (ev) => {
		if (!vit || !scene?.poste?.vers || ev.repeat || ev.defaultPrevented || document.querySelector('dialog[open]')) return;
		const la = document.activeElement;
		if (la !== document.body && !zone.closest('.quotidien__panneau').contains(la)) return;
		if (ev.key === 'Escape') { ev.preventDefault(); clore(); }
		else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); choisir(ev.key === 'ArrowUp' ? -1 : 1); }
		else if (ev.key === 'Enter' && ![touche, haut, bas, fantome, fermer].includes(la)) { ev.preventDefault(); presser(); }
	});

	/* Le coin : on le tire et la feuille commence à se plier ; un quart du chemin, ou un simple appui, et elle finit seule. */
	let tire = null;
	coin.addEventListener('dragstart', (ev) => ev.preventDefault());
	coin.addEventListener('pointerdown', (ev) => { if (ev.button || !decoller()) return; coin.setPointerCapture(ev.pointerId); tire = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, loin: 0 }; });
	coin.addEventListener('pointermove', (ev) => { if (tire?.id !== ev.pointerId) return; tire.loin = Math.hypot(ev.clientX - tire.x, ev.clientY - tire.y); avion?.tirer(tire.loin / Math.max(L, H) * .6); });
	const lacherCoin = (ev) => { if (tire?.id !== ev.pointerId) return; const { loin } = tire; tire = null; avion?.lacher(ev.type === 'pointerup' && (loin < 6 || loin > Math.max(L, H) * .2)); };
	for (const quoi of ['pointerup', 'pointercancel']) coin.addEventListener(quoi, lacherCoin);
	coin.addEventListener('click', (ev) => { if (ev.detail || !decoller()) return; clavier = true; avion.lacher(true); });
	/* L'origami : pris, il suit le doigt ; lâché, il part avec la vitesse des derniers instants. Un appui, ou Entrée, le lance quand même. */
	let main = null;
	const ou = (ev) => { const r = zone.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
	prise3d.addEventListener('pointerdown', (ev) => { if (ev.button) return; ev.preventDefault(); prise3d.setPointerCapture(ev.pointerId); main = { id: ev.pointerId, loin: 0, traces: [[...ou(ev), ev.timeStamp]] }; });
	prise3d.addEventListener('pointermove', (ev) => {
		if (main?.id !== ev.pointerId) return;
		const [x, y] = ou(ev), der = main.traces.at(-1);
		main.loin += Math.hypot(x - der[0], y - der[1]);
		main.traces.push([x, y, ev.timeStamp]);
		if (main.loin > 5) avion.tenir(x, y);
	});
	const jeter = (ev) => {
		if (main?.id !== ev.pointerId) return;
		const { loin, traces } = main, vifs = traces.filter((q) => ev.timeStamp - q[2] < 110), a = vifs[0], b = vifs.at(-1);
		main = null;
		if (loin < 6) { if (ev.type === 'pointerup') lancer(.85); return; }
		const d = Math.max(16, (b?.[2] ?? 0) - (a?.[2] ?? 0)) / 1000;
		avion.lancer(...(a && ev.type === 'pointerup' ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [0, 0]));
	};
	for (const quoi of ['pointerup', 'pointercancel']) prise3d.addEventListener(quoi, jeter);
	const lancer = (force) => { const v = zone.offsetWidth * (.3 + 1.5 * force); avion.lancer(v * .92, -v * .38); };
	prise3d.addEventListener('click', (ev) => { if (!ev.detail) { clavier = true; lancer(.85); } });

	mesurer();
	new ResizeObserver(mesurer).observe(vue);
	const ouvert = () => Promise.allSettled(zone.closest('.quotidien__usages').getAnimations({ subtree: true }).filter((a) => a.transitionProperty === 'flex-grow').map((a) => a.finished));
	return {
		/* Étudier : la leçon se plie et s'envole ; l'ordinateur ouvert, c'est sa touche Entrée. */
		agir() { if (scene?.poste?.vers) presser(); else if (decoller()) avion.lacher(true); },
		vivre(oui) {
			const change = vit !== oui; vit = oui;
			if (oui) { mesurer(); appeler(); reveiller(); if (change) { entree = false; ouvert().then(inviter); } setTimeout(() => { if (vit) montrer(); }, 700); }
			else if (change) dire();
		},
	};
};
