/*
 * La partie : ce qui relie la course (course.js), les pantins, le décor, le son, la fiche et les boutons de la fenêtre.
 *   CabJeuPartie(fenetre, donnees, images, objets, pantins, apporter)   pantins : les WoKps déjà chargés ; apporter(cle) : va chercher les pièces d'un autre ; rend { ouvrir(cle), arreter() } ; cle : le WoKp avec qui partir tout de suite, sinon l'accueil
 * Trois moments : « accueil », les WoKps vivent et leur fiche s'ouvre ; « course » ; « pris », où le même geste relance. Une unité du jeu = 1/140 de la hauteur de Rush.
 */
window.CabJeuPartie = (fenetre, { wokps, textes: t, adresse }, images, objets, pantins, apporter) => {
	const TAILLE = .265, poursuivant = (cle) => (cle === 'mvleon' ? 'rush' : 'mvleon'), Course = window.CabJeuCourse, PAS = Course.dt, ECARTS = [34, 104, 158, 214];
	const calme = matchMedia('(prefers-reduced-motion: reduce)'), $ = (nom) => fenetre.querySelector(`[data-jeu-${nom}]`);
	const toile = $('toile'), g = toile.getContext('2d'), decor = new window.CabJeuDecor(images, objets), son = new window.CabJeuSon(window.CabJeuNiveau.temps);
	const vue = { l: 900, h: 560, sol: 430, k: 1, debout: false };
	const pantin = (cle) => new window.CabJeuPantin(pantins[cle].fiche, pantins[cle].image);
	let moment = '', course, heros, chasseur, qui = 'rush', trace = [], ecart = 300, reste = 0, avant = 0, tour = 0, secousse = 0, eclats = [], fini = 0, pause = false, places = [], lent = 0, finesse = 2, montre = '';

	/* Le meilleur score reste sur l'appareil ; sans mémoire permise, il vit le temps de la page. */
	const CLE = 'cab-jeu-record'; let record = 0;
	try { record = Number(localStorage.getItem(CLE)) || 0; } catch { /* mémoire refusée */ }
	const garder = (m) => { if (m <= record) return false; record = m; try { localStorage.setItem(CLE, m); } catch { /* mémoire refusée */ } return true; };
	const nombre = (n) => n.toLocaleString('fr-FR');

	function mesurer() {
		const l = toile.clientWidth, h = toile.clientHeight; if (!l || !h) return;
		const net = Math.min(devicePixelRatio || 1, finesse), k = Math.min(h / 560, l / 600);
		Object.assign(vue, { k, l: l / k, h: h / k, debout: l / h < 1.05 }); vue.sol = vue.h - (vue.debout ? vue.h * .3 : 150); fenetre.style.setProperty('--sol', `${vue.sol * k}px`);
		toile.width = Math.round(l * net); toile.height = Math.round(h * net); vue.net = k * net; vue.x = Math.min(330, vue.l * .4);
		if (moment === 'accueil') installer();
		peindre();
	}

	/* L'accueil : chacun sa place, personne ne se touche. Debout, deux planches suspendues, l'une sous l'autre ; couché, tout le monde sur le sable, Kord à sa corde. */
	function installer() {
		const L = vue.l, S = vue.sol, plan = vue.debout
			? { riese: [L * .27, S - 545, 158], domi: [L * .57, S - 545, 150], purple: [L * .3, S - 285, 190], kord: [L * .86, S - 225, 188], mvleon: [L * .27, S, 0], rush: [L * .68, S, 0] }
			: { purple: [L * .115, S, 164], riese: [L * .3, S, 142], mvleon: [L * .435, S, 0], rush: [L * .6, S, 0], domi: [L * .735, S, 150], kord: [L * .885, S - 112, 178] };
		const noms = $('noms'); noms.replaceChildren();
		places = wokps.map((w) => {
			const [x, y, grand] = plan[w.cle], vieux = places.find((p) => p.w === w), p = vieux ?? { w, corps: w.photo ? null : pantin(w.cle), saut: 0, sautV: 0, temps: Math.random() * 6 };
			const im = images[w.cle], h = p.corps ? 138 : w.cle === 'purple' ? grand * im.height / im.width : grand, l = p.corps ? 96 : im.width * h / im.height;
			Object.assign(p, { x, y: y - (y === S ? decor.sol(x) : 0), h, l, sur: y !== S && w.cle !== 'kord' });
			const b = document.createElement('button'), nom = document.createElement('span'); b.type = 'button'; nom.textContent = w.secret ? t.inconnu : w.nom; b.className = w.cle === 'kord' ? 'jeu__wokp jeu__wokp--air' : 'jeu__wokp'; b.append(nom);
			b.setAttribute('aria-label', t.ouvrir.replace('%s', w.secret ? t.mystere : w.nom));
			Object.assign(b.style, { left: `${(x - l / 2) * vue.k}px`, top: `${(p.y - h) * vue.k}px`, width: `${l * vue.k}px`, height: `${h * vue.k}px` });
			b.addEventListener('click', () => { p.sautV = calme.matches ? 0 : 430; p.corps?.taper(-2); son.jouer('saut'); ficher(p); });
			noms.append(b); return p;
		});
	}
	function ficher({ w }) {
		let image = `${adresse}/${w.photo}.webp`;
		if (!w.photo) {
			image = document.createElement('canvas'); image.width = 640; image.height = 680; const c = image.getContext('2d'), p = pantin(w.cle);
			p.pose = w.cle === 'domi' ? 'attente' : 'course'; p.phase = w.cle === 'rush' ? .96 : .5; p.vue = p.lire(); p.dessiner(c, w.cle === 'rush' ? 330 : 280, w.cle === 'mvleon' ? 560 : 630, 1.12);
		}
		window.CabJeuFiche(fenetre, w, t, { image, jouer: () => apporter(w.cle).then(() => partir(w.cle), () => {}) });
		apporter(w.cle).catch(() => {});
	}
	function aller(nom) {
		moment = nom; fenetre.dataset.moment = nom; pause = false; $('mot').textContent = ''; $('suite').textContent = '';
		$('accueil').inert = nom !== 'accueil'; $('retour').hidden = nom === 'accueil';
	}
	function accueillir() { aller('accueil'); son.musique(false); $('record').textContent = record ? t.record.replace('%s', nombre(record)) : ''; mesurer(); }

	function partir(cle = qui) {
		qui = cle; course = new Course(1 + Math.floor(Math.random() * 1e6)); heros = pantin(qui); chasseur = pantin(poursuivant(qui));
		heros.pose = chasseur.pose = 'course'; heros.vue = heros.lire(); chasseur.vue = chasseur.lire(); chasseur.visage = qui === 'mvleon' ? 'tete' : 'tete-choc'; heros.elan = .25;
		trace = []; ecart = vue.x + 120; reste = 0; eclats = []; fini = 0; secousse = 0; montre = '';
		aller('course'); $('suite').textContent = t.aide; son.musique(true); $('boutons').textContent = 0; toile.focus({ preventScroll: true });
	}
	function pauser(oui) { if (moment !== 'course' || pause === oui) return; pause = oui; course.relacher(); son.musique(!oui); $('mot').textContent = oui ? t.pause : ''; $('suite').textContent = oui ? t.reprendre : ''; }

	function appuyer() {
		if (moment === 'course') { if (pause) pauser(false); else course.appuyer(); }
		else if (moment === 'pris' && fini > .5) partir();
	}
	const relacher = () => course?.relacher();

	/* Une pièce cognée s'envole en tournant ; au choc, un peu de bourre s'échappe de la peluche. */
	function eclater(p, pousse, bourre) {
		eclats.push({ type: p.type, x: p.x, y: p.y + p.h / 2, l: p.l, h: p.h, vx: course.v * pousse, vy: 760, a: 0, va: 7, t: 0 });
		if (bourre) for (let i = 0; i < 4; i += 1) eclats.push({ type: 'bourre', x: course.x, y: course.y + 70, l: 30 - i * 3, h: 20 - i * 2, vx: course.v * (.2 + i * .4), vy: 420 + ((i * 7) % 5) * 90, a: i, va: 4 - i * 2.4, t: 0 });
	}
	function ecouter() {
		for (const { quoi, piece } of course.signaux.splice(0)) {
			son.jouer(quoi);
			if (quoi === 'saut') { heros.taper(-3.4); $('suite').textContent = ''; }
			if (quoi === 'ressort') { heros.taper(-5); piece.tape = tour; }
			if (quoi === 'pose') heros.taper(4.6);
			if (quoi === 'bonus') eclats.push({ type: piece.type, x: piece.x, y: piece.y, l: piece.l, h: piece.h, vx: course.v, vy: 300, a: 0, va: 0, t: .3, pris: true });
			if (quoi === 'choc') { heros.taper(5); secousse = calme.matches ? 0 : 1; if (piece.genre === 'bloc') eclater(piece, 1.5, true); }
			if (quoi === 'casse') eclater(piece, 1.9);
			if (quoi === 'prise') { fini = PAS; son.musique(false); $('suite').textContent = ''; }
			if (['bonus', 'coeur', 'choc', 'recul'].includes(quoi)) $('boutons').textContent = course.boutons;
		}
	}
	const hauteur = (x) => { let i = trace.length - 1; while (i > 0 && trace[i][0] > x) i -= 1; return i > 0 ? trace[i][1] : 0; };

	function avancer(dt) {
		tour += dt; secousse = Math.max(0, secousse - dt * 2.6);
		if (moment === 'accueil') {
			if (calme.matches) return;
			for (const p of places) { p.temps += dt; p.sautV -= 1900 * dt; p.saut = Math.max(0, p.saut + p.sautV * dt); if (!p.saut) p.sautV = Math.max(0, p.sautV); p.corps?.aller(p.saut > 4 ? 'saut' : 'attente', .12); p.corps?.avancer(dt); }
			return;
		}
		if (pause) return;
		const xAvant = course.x, yAvant = course.y;
		if (!fini) {
			reste += dt;
			while (reste >= PAS) { reste -= PAS; course.pas(); trace.push([course.x, course.y]); if (trace.length > 260) trace.splice(0, 60); ecouter(); if (fini) break; }
		}
		const dx = course.x - xAvant;
		if (moment === 'course' && !fini) {
			heros.visage = course.choc > 0 ? 'tete-choc' : 'tete';
			heros.aller(course.choc > .12 ? 'choc' : course.auSol ? 'course' : course.vy > -80 ? 'saut' : 'chute', course.auSol ? .07 : .1);
			heros.avancer(dt, { dx: dx / (pantins[qui].fiche.foulee * 230), vy: course.auSol ? 0 : (course.y - yAvant) / Math.max(dt, .001) });
			ecart += (ECARTS[course.recul] - ecart) * Math.min(1, dt * (course.recul < 3 ? 3.4 : 1.4));
			const cx = course.x - ecart, haut = hauteur(cx), base = haut;
			chasseur.haut = (chasseur.haut ?? 0) + (base - (chasseur.haut ?? 0)) * Math.min(1, dt * 18);
			chasseur.aller(chasseur.haut > 12 && pantins[poursuivant(qui)].fiche.allure === 'bond' ? 'plane' : chasseur.haut > 12 ? 'saut' : 'course', .12);
			chasseur.avancer(dt, { dx: dx / (pantins[poursuivant(qui)].fiche.foulee * 230) });
			const m = t.metres.replace('%s', nombre(course.metres)); if (m !== montre) $('metres').textContent = montre = m;
		} else if (fini) {
			/* Attrapé : il lui tombe dessus, et c'est un câlin. */
			fini += dt; ecart += (62 - ecart) * Math.min(1, dt * 9); course.y = Math.max(0, course.y - 700 * dt); chasseur.haut = Math.max(0, (chasseur.haut ?? 0) - 700 * dt);
			heros.visage = 'tete-choc'; chasseur.visage = 'tete-choc'; heros.aller('serre', .16); chasseur.aller('calin', .16); heros.avancer(calme.matches ? 0 : dt); chasseur.avancer(calme.matches ? 0 : dt);
			if (moment === 'course' && fini > .35) { const neuf = garder(course.metres); aller('pris'); $('mot').textContent = neuf ? t.nouveau : t.pris; $('suite').textContent = t.repartir; }
		}
		for (const e of eclats) { e.t += dt; e.vy -= (e.pris ? 0 : 2300) * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.a += e.va * dt; }
		eclats = eclats.filter((e) => (e.pris ? e.t < .62 : e.t < 1.5));
	}

	function peindre() {
		g.setTransform(vue.net, 0, 0, vue.net, 0, 0);
		if (moment === 'accueil') {
			decor.fond(g, vue, 0, { etoile: vue.debout ? [vue.l * .42, vue.sol - 840] : [vue.l * .16, vue.sol - 260], palmier: !vue.debout && vue.l * .52, nuages: vue.debout ? [] : [[0, vue.l * .3, vue.sol - 236], [2, vue.l * .71, vue.sol - 290]] }); decor.avant(g, vue, 0);
			for (const p of places.filter((q) => q.sur && q.w.cle !== 'domi')) { const seule = p.w.cle === 'purple', x = seule ? p.x : vue.l * .42; if (!seule) decor.cordes(g, x, p.y + 10, 200); else for (const c of [-118, 118]) decor.corde(g, x + c, p.y + 10, p.y - 212); decor.piece(g, 'planche', x, p.y + 50, seule ? 330 : 470, 52); }
			for (const p of places) {
				if (p.corps) { p.corps.dessiner(g, p.x, p.y - p.saut, TAILLE); continue; }
				const im = images[p.w.cle], s = calme.matches ? 0 : Math.sin(p.temps * (p.w.cle === 'purple' ? 1.3 : 2));
				g.save();
				if (p.w.cle === 'kord') { g.translate(p.x - p.l * .03, -40); g.rotate((calme.matches ? 0 : Math.sin(p.temps * 1.1)) * (vue.debout ? .014 : .035) + p.saut * .0012); const bas = p.y - p.h + 44; decor.corde(g, 0, bas + 6); g.drawImage(im, -p.l * .47, bas - 4, p.l, p.h); }
				else { g.translate(p.x, p.y - p.saut + 2); g.scale(1 - s * .008, 1 + s * .016); g.drawImage(im, -p.l / 2, -p.h, p.l, p.h); }
				g.restore();
			}
			return;
		}
		if (!course) return;
		const f = fini || pause ? 0 : reste, x = course.x + f * course.v, cam = x - vue.x, y = Math.max(0, course.y + (course.auSol ? 0 : course.vy * f)), S = vue.sol;
		const tremble = secousse * secousse * 9; decor.fond(g, vue, cam);
		g.save(); g.translate(Math.sin(tour * 71) * tremble, Math.cos(tour * 57) * tremble);
		const { liste } = course.niveau;
		for (let i = Math.max(0, course.premier - 6); i < liste.length; i += 1) {
			const p = liste[i], px = p.x - cam; if (px - p.l / 2 > vue.l + 40) break;
			if (px + p.l / 2 < -40 || (course.touches.has(p.id) && p.genre !== 'ressort')) continue;
			/* Une caisse longue reste droite, son dessus pile à la hauteur où l'on court ; son bas s'enfonce dans la vague. */
			if (p.genre === 'caisse') { decor.piece(g, p.type, px, S + 14, p.l, p.h + 14); continue; }
			const flotte = p.genre === 'bonus' ? Math.sin(tour * 3.4 + p.x * .02) * 5 : 0, h0 = p.genre === 'planche' || p.genre === 'bonus' ? 0 : decor.sol(p.x), py = S - h0 - p.y - flotte + (p.genre === 'bonus' || p.genre === 'planche' ? 0 : 4);
			if (p.genre === 'planche') decor.cordes(g, px, py - p.h + 6, p.l * .39);
			/* Le coussin s'écrase sous le poids, puis se regonfle. */
			const mou = p.tape ? 1 - .5 * Math.exp(-(tour - p.tape) * 7) * Math.cos((tour - p.tape) * 22) : 1;
			decor.piece(g, p.type, px, py, p.l, p.h * mou, p.genre === 'bonus' ? Math.sin(tour * 2.2 + p.x) * .12 : p.genre === 'planche' ? 0 : -decor.pente(p.x));
		}
		decor.avant(g, vue, cam);
		for (const e of eclats) if (!e.pris) decor.piece(g, e.type, e.x - cam, S - e.y + e.h / 2, e.l, e.h, e.a);
		const pied = (wx, haut) => S - haut - decor.sol(wx) * Math.max(0, 1 - haut / 60);
		const cx = x - ecart, bras = (n) => n === 'bras-avant';
		chasseur.dessiner(g, cx - cam, pied(cx, chasseur.haut ?? 0), TAILLE, 0, fini ? (n) => !bras(n) : null);
		/* Protégé après un choc : il clignote. */
		g.globalAlpha = course.sauf > 0 && course.choc <= 0 && !fini && !course.eclair && Math.floor(tour * 14) % 2 ? .55 : 1;
		if (course.eclair > 0) for (let i = 2; i > 0; i -= 1) { g.globalAlpha = .4 - i * .12; heros.dessiner(g, x - cam - i * 34, pied(x, y), TAILLE); g.globalAlpha = 1; }
		heros.dessiner(g, x - cam, pied(x, y), TAILLE); g.globalAlpha = 1;
		if (fini) chasseur.dessiner(g, cx - cam, pied(cx, chasseur.haut ?? 0), TAILLE, 0, bras);
		for (const e of eclats) if (e.pris) { g.globalAlpha = Math.max(0, 1 - (e.t - .3) / .32); decor.piece(g, e.type, e.x - cam, S - e.y, e.l, e.h); g.globalAlpha = 1; }
		g.restore();
	}

	let boucle = 0;
	const image = (quand) => { const dt = Math.max(0, Math.min(.05, (quand - avant) / 1000)); avant = quand;
		/* Un appareil qui peine reçoit une image moins fine, plutôt qu'une course saccadée. */
		lent = Math.max(0, lent + (dt > .024 ? 1 : -1)); if (lent > 60 && finesse > 1) { finesse = Math.max(1, Math.min(finesse, devicePixelRatio || 1) * .75); lent = 0; mesurer(); }
		avancer(dt); peindre(); boucle = requestAnimationFrame(image); };
	/* Un seul geste, partout : la toile au doigt et à la souris ; espace, haut ou entrée au clavier. */
	toile.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button) return; toile.focus({ preventScroll: true }); appuyer(); });
	for (const nom of ['pointerup', 'pointercancel']) window.addEventListener(nom, relacher);
	toile.addEventListener('contextmenu', (e) => e.preventDefault());
	fenetre.addEventListener('keydown', (e) => {
		if (!['Space', 'ArrowUp', 'Enter'].includes(e.code) || moment === 'accueil' || e.target.closest('button')) return;
		e.preventDefault(); if (!e.repeat) appuyer();
	});
	fenetre.addEventListener('keyup', (e) => { if (['Space', 'ArrowUp', 'Enter'].includes(e.code)) relacher(); });
	document.addEventListener('visibilitychange', () => { if (document.hidden) pauser(true); });
	$('jouer').addEventListener('click', () => partir('rush'));
	$('retour').addEventListener('click', accueillir);
	$('son').addEventListener('click', (e) => { const b = e.currentTarget, oui = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', oui); son.allumer(oui); if (moment !== 'accueil') toile.focus({ preventScroll: true }); });
	new ResizeObserver(mesurer).observe(toile);

	return {
		ouvrir(cle) { cancelAnimationFrame(boucle); avant = performance.now(); accueillir(); if (cle && wokps.some((w) => w.cle === cle)) apporter(cle).then(() => partir(cle), () => {}); boucle = requestAnimationFrame(image); },
		arreter() { cancelAnimationFrame(boucle); son.musique(false); if (son.actif) { son.allumer(false); $('son').setAttribute('aria-pressed', false); } },
		/* Pour les essais : où en est la partie. */
		get etat() { return { moment, course, vue }; },
	};
};
