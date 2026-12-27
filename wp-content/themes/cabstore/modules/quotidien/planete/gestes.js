/*
 * Les Jeux, dans l'ordre (Clément, 27/12/2026, 1 h 58) : la Terre ; SEA vient au coin et écrit la commande « rubix » ; à la dernière lettre le cube s'assemble ; le bouton rouge clignote ; on l'appuie, le cube saute ; alors la croix entre, et on joue.
 * etape : 'terre' · 'nait' · 'pret' (le bouton appelle) · 'saut' · 'joue'. Qui n'attend pas appuie plus tôt : tout s'enchaîne sans lui redemander.
 * En jeu : la croix, les flèches ou ZQSD conduisent ; le bouton rouge, un appui sur la planète, Espace ou Entrée font sauter ; glisser tourne autour du cube. Le clavier n'est pris que si l'on est dans le panneau : ailleurs, il fait défiler la page.
 * Une image seulement quand on la voit ; si l'appareil peine, elle se dessine un peu plus gros, puis retente une fois sa pleine finesse.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.planete = async (zone, { calme = false } = {}) => {
	const s = await CabPlanete({ calme, question: zone.dataset.question }), bouton = zone.querySelector('.planete');
	if (!s) return null;
	const panneau = zone.closest('.quotidien__panneau'), touche = panneau.firstElementChild, verbe = touche.querySelector('.usage span + span'), croix = zone.querySelector('.croix-jeu'), { commande, saute } = zone.dataset, joue = verbe.textContent;
	let vit = false, image = 0, avant = 0, lentes = 0, vives = 0, essais = 1, perdu = false, geste = null, glisse = false, etape = 'terre', presse = false, minuteur = 0, silence = 0, demo = 0;
	function mesurer() { if (bouton.clientWidth) { s.cadrer(bouton.clientWidth, bouton.clientHeight); s.vivre(0); } }
	bouton.append(s.toile);
	mesurer();
	zone.hidden = false;
	new ResizeObserver(mesurer).observe(bouton);
	function battre(t) {
		image = 0;
		if (!vit) return;
		const dt = t - avant;
		avant = t;
		s.vivre(Math.min(.05, dt / 1000));
		lentes = Math.max(0, lentes + (dt > 26 ? 1 : -.5));
		if (lentes > 14 && s.part > .5) { lentes = vives = 0; s.finesse(Math.max(.5, s.part - .17)); }
		vives = dt < 20 ? vives + 1 : 0;
		if (vives > 240 && s.part < 1 && essais) { essais -= 1; vives = 0; s.finesse(1); }
		image = requestAnimationFrame(battre);
	}
	/* Le moteur perdu (mémoire, veille), l'image de la planète reprend sa place. */
	s.toile.addEventListener('webglcontextlost', () => { perdu = true; vit = false; zone.hidden = true; poste(null); });

	/* --- SEA : elle vient au coin de l'hôte, écrit, se tait. --- */
	const poste = (mot, plus = {}) => { clearTimeout(silence); dispatchEvent(new CustomEvent('cab:poste', mot === null ? {} : { detail: { hote: zone, mot, ...plus } })); };
	const dire = (mot) => { poste(mot); silence = setTimeout(() => { if (vit) poste(''); }, 3200); };

	/* --- La mise en scène. --- */
	function lancer() { if (etape !== 'terre') return; etape = 'nait'; clearTimeout(minuteur); s.lancer(); }
	function jouer() {
		etape = 'joue'; croix.hidden = false; verbe.textContent = saute;
		if (panneau.contains(document.activeElement) || document.activeElement === document.body) bouton.focus({ preventScroll: true });
		/* La croix s'enfonce toute seule, une fois, de chaque côté : elle se touche. */
		if (!calme) [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 0]].forEach((v, i) => { setTimeout(() => { if (demo === i) { demo = i + 1; peser(...v); } }, 800 + i * 150); });
	}
	/* Le bouton rouge, à chaque étape. */
	function agir() {
		if (etape === 'joue') { s.sauter(); return; }
		if (etape === 'pret') { panneau.classList.remove('est-appelant'); etape = 'saut'; if (calme) jouer(); else s.sauter(); return; }
		presse = true; lancer();
	}
	s.signaler = (quoi, mot) => {
		if (quoi === 'ne') { poste(''); etape = 'pret'; if (presse || calme) agir(); else panneau.classList.add('est-appelant'); }
		if (quoi === 'touche' && etape === 'saut') jouer();
		if (quoi === 'mot') dire(mot);
	};
	zone.addEventListener('cab:ecrit', lancer);
	zone.addEventListener('cab:toucher', () => { if (etape === 'joue') s.saluer(); else agir(); });
	function ranger() {
		etape = 'terre'; presse = false; demo = 0; clearTimeout(minuteur); touches.clear(); pouce = [0, 0]; geste = null;
		panneau.classList.remove('est-appelant'); croix.hidden = true; verbe.textContent = joue; peser(0, 0); s.ranger();
	}

	/* --- Conduire. pouce : ce que veut la croix ; touches : le clavier. Les deux s'ajoutent. --- */
	const touches = new Set(), CODES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
	let pouce = [0, 0];
	const peser = (x, y) => { croix.style.setProperty('--x', Math.sign(Math.round(x * 2)) + 1); croix.style.setProperty('--y', 1 - Math.sign(Math.round(y * 2))); };
	function conduire() {
		demo = 9;
		let [x, y] = pouce; for (const c of touches) { x += CODES[c][0]; y += CODES[c][1]; }
		const d = Math.hypot(x, y) || 1; x /= d; y /= d;
		s.piloter(x, y); peser(x, y);
	}
	/* Le pouce glisse d'une branche à l'autre sans se lever ; entre deux branches, il va en diagonale. */
	const sentir = (e) => { const r = croix.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.top + r.height / 2 - e.clientY, a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4; pouce = Math.hypot(x, y) < r.width * .09 ? [0, 0] : [Math.cos(a), Math.sin(a)]; conduire(); };
	let doigt = null;
	croix.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); doigt = e.pointerId; croix.setPointerCapture(doigt); sentir(e); });
	croix.addEventListener('pointermove', (e) => { if (e.pointerId === doigt) sentir(e); });
	for (const quoi of ['pointerup', 'pointercancel', 'lostpointercapture']) croix.addEventListener(quoi, (e) => { if (e.pointerId !== doigt) return; doigt = null; pouce = [0, 0]; conduire(); });
	/* Au clavier ou à la voix, une branche est un bouton : un pas par appui. */
	croix.querySelectorAll('[data-va]').forEach((b) => b.addEventListener('click', (e) => { if (e.detail) return; pouce = b.dataset.va.split(' ').map(Number); conduire(); setTimeout(() => { pouce = [0, 0]; conduire(); }, 180); }));
	panneau.addEventListener('keydown', (e) => { if (!CODES[e.code] || etape !== 'joue' || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (!e.repeat) { touches.add(e.code); conduire(); } });
	addEventListener('keyup', (e) => { if (touches.delete(e.code)) conduire(); });
	const oublier = () => { if (touches.size) { touches.clear(); conduire(); } };
	panneau.addEventListener('focusout', oublier); addEventListener('blur', oublier);
	/* En jeu, le bouton rouge répond dès qu'il s'enfonce ; le clic qui suit est déjà servi. */
	let servi = false;
	touche.addEventListener('pointerdown', (e) => { servi = !e.button && etape === 'joue'; if (servi) s.sauter(); });

	/* --- La planète sous la main. --- */
	bouton.addEventListener('pointerdown', (e) => { if (e.button) return; geste = { id: e.pointerId, x: e.clientX, y: e.clientY, loin: 0, t: e.timeStamp }; glisse = false; s.retenir(); });
	bouton.addEventListener('pointermove', (e) => {
		if (geste?.id !== e.pointerId) return;
		const dx = e.clientX - geste.x, dy = e.clientY - geste.y;
		geste.loin += Math.hypot(dx, dy);
		/* Sous six pixels, c'est encore un appui. */
		if (!glisse && geste.loin > 6) { glisse = true; bouton.setPointerCapture(e.pointerId); }
		Object.assign(geste, { x: e.clientX, y: e.clientY, t: e.timeStamp });
		if (glisse) s.tourner(dx, dy);
	});
	const lacher = (e) => { if (geste?.id !== e.pointerId) return; if (e.timeStamp - geste.t > 90) s.retenir(); geste = null; s.lacher(); };
	for (const quoi of ['pointerup', 'pointercancel']) bouton.addEventListener(quoi, lacher);
	bouton.addEventListener('click', (e) => { if (glisse && e.detail) { glisse = false; return; } agir(); });

	/* SEA se pose quand le panneau a fini de s'ouvrir : avant, son coin bouge encore. */
	const ouvrir = () => Promise.allSettled(zone.closest('.quotidien__usages').getAnimations({ subtree: true }).filter((a) => a.transitionProperty === 'flex-grow').map((a) => a.finished));
	let postee = false, ferme = 0;
	function accueillir() {
		if (!vit) return;
		if (etape !== 'terre' || calme) { poste(''); return; }
		poste(commande, { commande: true });
		/* Si elle n'est pas là (pas encore descendue de l'ordinateur du haut), la commande part sans elle. */
		clearTimeout(minuteur); minuteur = setTimeout(() => { if (vit) lancer(); }, 5000);
	}
	return {
		agir() { if (servi) { servi = false; return; } agir(); },
		/* oui : on la voit ; ouvert : son panneau est le choisi. Hors de l'écran elle s'arrête où elle en est ; refermée, elle range tout. */
		vivre(oui, ouvert) {
			vit = oui && !perdu;
			clearTimeout(ferme);
			if (!ouvert && etape !== 'terre') ferme = setTimeout(ranger, 380);
			if (vit !== postee) { postee = vit; if (vit) ouvrir().then(accueillir); else { clearTimeout(minuteur); oublier(); poste(null); } }
			if (vit && !image) { avant = performance.now() - 16; lentes = 0; image = requestAnimationFrame(battre); }
		},
		s,
	};
};
