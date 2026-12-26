/*
 * La feuille des Études : on y dessine, au doigt, à la souris ou au stylet ; la gomme frotte vraiment, et un simple appui la passe sur toute la feuille.
 * Son coin corné la plie : tirée ou touchée, elle devient un avion en papier, avec le dessin sur ses ailes (avion.js, chargé à l'ouverture du panneau). On le lance d'un geste ; il revient, se déplie, et la feuille est là, dessin compris.
 * L'encre est posée en « multiply » sur la feuille de la photo : l'ombre de la fenêtre passe dessus. En mouvement réduit ou sans WebGL, pas de coin : la feuille et la gomme.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.cahier = async (zone) => {
	const vue = zone.querySelector('.cahier__feuille'), gomme = zone.querySelector('.cahier__gomme'), cahier = zone.querySelector('.cahier'), coin = zone.querySelector('.cahier__coin'), prise3d = zone.querySelector('.cahier__avion'), etroit = matchMedia('(max-width: 860px)'), calme = matchMedia('(prefers-reduced-motion: reduce)'), p = vue.getContext('2d');
	/* encre : ce qui est sec, et que la gomme enlève ; par-dessus, à chaque image, ce qui est en train de s'écrire. */
	const encre = document.createElement('canvas'), e = encre.getContext('2d');
	let L = 0, H = 0, U = 1, fin = 1, cases = [1, 1], angle = 0, vit = false, image = 0, trait = null, montre = 0, avion = null;
	const enCours = new Set();
	zone.hidden = false;
	const style = getComputedStyle(vue), teinte = (n) => { const i = document.createElement('i'); i.style.color = `var(${n})`; zone.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, BLEU = teinte('--encre-bleue');

	function mesurer() {
		if (!vue.clientWidth || (vue.clientWidth === L && vue.clientHeight === H)) return;
		const avant = encre.width ? Object.assign(document.createElement('canvas'), { width: encre.width, height: encre.height }) : null;
		avant?.getContext('2d').drawImage(encre, 0, 0);
		[L, H] = [vue.clientWidth, vue.clientHeight];
		fin = Math.min(2, devicePixelRatio);
		cases = style.getPropertyValue('--cases').trim().split(' ').map(Number);
		angle = parseFloat(style.rotate) * Math.PI / 180 || 0;
		U = L / cases[0];
		for (const c of [vue, encre]) { c.width = L * fin; c.height = H * fin; }
		for (const c of [p, e]) c.setTransform(fin, 0, 0, fin, 0, 0);
		/* La feuille du téléphone est couchée, l'autre debout : le dessin garde ses proportions. */
		if (avant) { const k = Math.min(L / avant.width, H / avant.height); e.drawImage(avant, (L - avant.width * k) / 2, (H - avant.height * k) / 2, avant.width * k, avant.height * k); }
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
		if (trait) tracer(p, trait.points);
		for (const a of enCours) a.dessin(p, a.k);
	}
	/* Une chose qui dure : dessin(contexte, k), k de 0 à 1, puis elle sèche. */
	function jouer(duree, dessin, seche) { return new Promise((fini) => { const a = { duree: calme.matches ? 0 : duree, dessin, k: 0, t: 0, finir() { enCours.delete(a); if (seche) dessin(e, 1); fini(); } }; enCours.add(a); reveiller(); }); }
	let avant = 0;
	function battre(t) {
		image = 0;
		const dt = Math.min(50, t - avant); avant = t;
		for (const a of [...enCours]) { a.t += dt; a.k = a.duree ? Math.min(1, a.t / a.duree) : 1; if (a.k === 1) a.finir(); }
		dessiner();
		const vole = avion?.vivre(dt / 1000);
		if (avion) suivre(vole);
		if (vit && (enCours.size || vole)) image = requestAnimationFrame(battre);
	}
	function reveiller() { if (vit && !image) { avant = performance.now() - 16; image = requestAnimationFrame(battre); } }
	const tenir = (k) => k * k * (3 - 2 * k);

	/* À la première ouverture, une main montre : un petit avion et la boucle qu'il fait. */
	async function montrer() {
		if (montre) return;
		montre = 1;
		const g = Math.min(cases[0] / 12, cases[1] / 8), tremble = (i) => Math.sin(i * 1.3) * .03 + Math.sin(i * .5) * .04, ligne = (...pts) => pts.slice(1).flatMap((q, i) => Array.from({ length: 9 }, (_, k) => [0, 1].map((c) => pts[i][c] + (q[c] - pts[i][c]) * k / 8)));
		const boucle = Array.from({ length: 70 }, (_, i) => { const k = i / 69, a = Math.min(1, Math.max(0, (k - .3) / .45)) * 2 * Math.PI; return [-4.4 + 4.6 * k + 1.25 * Math.sin(a), -2.1 + 1.6 * k + 1.15 * (1 - Math.cos(a))]; });
		const traits = [...Array.from({ length: 10 }, (_, i) => boucle.slice(i * 7, i * 7 + 5)), ligne([.9, -.1], [4.2, 2.3], [2.3, -.9], [1.75, .1], [.9, -.1]), ligne([4.2, 2.3], [1.75, .1], [1.8, -1.15], [2.15, -.55])];
		for (const m of traits) {
			const pts = m.map(([x, y], i) => versFeuille([x * g + tremble(i), y * g + tremble(i + 4)]));
			await jouer(m.length < 9 ? 70 : 520, (c, k) => tracer(c, pts.slice(0, Math.max(1, Math.round(tenir(k) * pts.length)))), true);
			if (montre !== 1) return;
		}
		montre = 3;
	}

	vue.addEventListener('pointerdown', (ev) => {
		if (ev.button || trait) return;
		ev.preventDefault();
		/* La main qui montrait s'efface devant la vraie. */
		if (montre === 1 || montre === 3) { montre = 2; enCours.clear(); e.clearRect(0, 0, L, H); }
		vue.setPointerCapture(ev.pointerId);
		trait = { id: ev.pointerId, points: [lieu(ev)] };
		dessiner();
	});
	vue.addEventListener('pointermove', (ev) => {
		if (trait?.id !== ev.pointerId) return;
		for (const c of ev.getCoalescedEvents?.() ?? [ev]) { const q = lieu(c), [x, y] = trait.points.at(-1); if (Math.hypot(q[0] - x, q[1] - y) > 1.5) trait.points.push(q); }
		dessiner();
	});
	const lever = (ev) => { if (trait?.id !== ev.pointerId) return; tracer(e, trait.points); trait = null; dessiner(); };
	for (const quoi of ['pointerup', 'pointercancel']) vue.addEventListener(quoi, lever);

	/* La gomme : ce qu'elle couvre s'en va, en deux passages comme une vraie. */
	let prise = null, frottee = false, place = [0, 0];
	const bouger = (x, y) => { place = [x, y]; gomme.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : ''; };
	/* Son milieu, dans la feuille. */
	const dessous = () => { const r = gomme.getBoundingClientRect(); return lieu({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); };
	function frotter(a, b, force = .7) {
		e.save(); e.globalCompositeOperation = 'destination-out'; e.globalAlpha = force; e.lineCap = 'round'; e.lineWidth = gomme.offsetHeight * .95;
		e.beginPath(); e.moveTo(...a); e.lineTo(b[0] + .01, b[1]); e.stroke(); e.restore();
	}
	const rentrer = () => { const de = gomme.style.transform; bouger(0, 0); if (de && !calme.matches) gomme.animate({ transform: [de, 'none'] }, { duration: 450, easing: 'cubic-bezier(.23, 1, .32, 1)' }); };
	gomme.addEventListener('dragstart', (ev) => ev.preventDefault());
	gomme.addEventListener('pointerdown', (ev) => { if (ev.button) return; gomme.setPointerCapture(ev.pointerId); frottee = false; prise = { id: ev.pointerId, x: ev.clientX - place[0], y: ev.clientY - place[1], loin: 0, la: dessous() }; });
	gomme.addEventListener('pointermove', (ev) => {
		if (prise?.id !== ev.pointerId) return;
		const x = ev.clientX - prise.x, y = ev.clientY - prise.y;
		if (!frottee && Math.hypot(x - place[0], y - place[1]) < 5) return;
		frottee = true;
		bouger(x, y);
		const la = dessous();
		frotter(prise.la, la);
		prise.la = la;
		dessiner();
	});
	const reposer = (ev) => { if (prise?.id !== ev.pointerId) return; prise = null; if (frottee) rentrer(); };
	for (const quoi of ['pointerup', 'pointercancel']) gomme.addEventListener(quoi, reposer);
	let passe = false;
	gomme.addEventListener('click', async (ev) => {
		if (cahier.classList.contains('est-envolee')) return;
		if (frottee && ev.detail) { frottee = false; return; }
		if (passe) return;
		if (calme.matches) { e.clearRect(0, 0, L, H); dessiner(); return; }
		passe = true;
		const r = gomme.getBoundingClientRect(), f = vue.getBoundingClientRect(), dx = f.left - r.left - r.width / 2, dy = f.top - r.top - r.height / 2, rangs = Math.ceil(H / gomme.offsetHeight);
		let la = dessous();
		await jouer(650 + rangs * 90, (_, k) => {
			/* Un aller-retour par bande, de bas en haut, sans lever la gomme. */
			const t = tenir(k) * rangs, n = Math.min(rangs - 1, Math.floor(t)), u = t - n, x = n % 2 ? 1 - u : u, y = 1 - (n + .5 + (u - .5) * .4) / rangs, vers = [dx + f.width * (.04 + .92 * x), dy + f.height * y];
			const debut = Math.min(1, k * 12);
			bouger(vers[0] * debut, vers[1] * debut);
			const ici = dessous();
			frotter(la, ici, 1); la = ici;
		}, false);
		e.clearRect(0, 0, L, H); dessiner();
		rentrer();
		passe = false;
	});

	/* --- L'avion. --- */
	/* La feuille et la photo, en pixels dans le panneau : ce que la 3D recouvre. */
	function cadrer() {
		if (!avion || !L) return;
		const c = { x: cahier.offsetLeft, y: cahier.offsetTop, l: cahier.offsetWidth, h: cahier.offsetHeight };
		avion.cadrer(zone.offsetWidth, zone.offsetHeight, { x: c.x + vue.offsetLeft, y: c.y + vue.offsetTop, l: L, h: H, angle, debout: H > L, coin: parseFloat(style.getPropertyValue('--coin')) * U }, c);
	}
	const { pieces, images } = JSON.parse(zone.dataset.avion);
	let appele = null, clavier = false;
	const appeler = () => { if (!calme.matches) appele ??= (async () => {
		for (const src of pieces) await CabApporter(src);
		const a = await CabAvion(images[etroit.matches ? 'telephone' : 'ordinateur']);
		if (!a) return;
		avion = a; cahier.after(a.toile); a.toile.className = 'cahier__vol'; cadrer();
		a.toile.addEventListener('webglcontextlost', () => { avion = null; a.toile.remove(); cahier.classList.remove('est-pliable', 'est-envolee'); prise3d.hidden = true; });
		/* La table nue doit être là avant que la feuille la quitte. */
		await cahier.querySelector('.cahier__table img').decode();
		cahier.classList.add('est-pliable');
	})().catch(() => {}); };
	/* Une feuille debout et une feuille couchée n'ont pas les mêmes images : on recommence quand l'écran change de forme. */
	etroit.addEventListener('change', () => { if (!appele) return; avion?.toile.remove(); avion = appele = null; cahier.classList.remove('est-pliable', 'est-envolee'); prise3d.hidden = true; if (vit) appeler(); });
	function suivre(vole) {
		cahier.classList.toggle('est-envolee', vole);
		avion.toile.hidden = !vole;
		const attend = avion.etat === 'attend' || avion.etat === 'tenu';
		if (attend) { const { x, y, taille } = avion.lieu(); prise3d.style.cssText = `width: ${taille.toFixed(0)}px; transform: translate(${(x - taille / 2).toFixed(1)}px, ${(y - taille / 2).toFixed(1)}px)`; }
		if (prise3d.hidden === attend) { prise3d.hidden = !attend; if (attend && clavier) prise3d.focus({ preventScroll: true }); }
		if (!vole && clavier) { clavier = false; coin.focus({ preventScroll: true }); }
	}
	function decoller() { if (!avion || avion.etat !== 'plat' || passe) return false; if (montre === 1) { montre = 2; for (const a of [...enCours]) { a.k = 1; a.finir(); } } trait = null; avion.prendre(encre); reveiller(); return true; }
	/* Le coin : on le tire et la feuille commence à se plier ; un quart du chemin, ou un simple appui, et elle finit seule. */
	let tire = null;
	coin.addEventListener('dragstart', (ev) => ev.preventDefault());
	coin.addEventListener('pointerdown', (ev) => { if (ev.button || !decoller()) return; coin.setPointerCapture(ev.pointerId); tire = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, loin: 0 }; });
	coin.addEventListener('pointermove', (ev) => { if (tire?.id !== ev.pointerId) return; tire.loin = Math.hypot(ev.clientX - tire.x, ev.clientY - tire.y); avion?.tirer(tire.loin / Math.max(L, H) * .6); });
	const lacherCoin = (ev) => { if (tire?.id !== ev.pointerId) return; const { loin } = tire; tire = null; avion?.lacher(ev.type === 'pointerup' && (loin < 6 || loin > Math.max(L, H) * .2)); };
	for (const quoi of ['pointerup', 'pointercancel']) coin.addEventListener(quoi, lacherCoin);
	coin.addEventListener('click', (ev) => { if (ev.detail || !decoller()) return; clavier = true; avion.lacher(true); });
	/* L'avion : pris, il suit le doigt ; lâché, il part avec la vitesse des derniers instants. Un appui, ou Entrée, le lance quand même. */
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

	/* Le bureau autour de la feuille s'anime d'abord ; la main qui dessine vient après. */
	const bureau = etroit.matches || calme.matches ? null : CabBureau(zone.querySelector('.bureau'));
	mesurer();
	new ResizeObserver(mesurer).observe(vue);
	return (oui) => { vit = oui; bureau?.vivre(oui); if (oui) { mesurer(); appeler(); reveiller(); setTimeout(async () => { await bureau?.jouer(); if (vit) montrer(); }, bureau ? 0 : 600); } };
};
