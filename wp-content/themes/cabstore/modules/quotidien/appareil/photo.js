/*
 * L'iPhone qui photographie (Clément, 27/12/2026, 1 h 58 : « un vrai iPhone, des trucs de qualité »). Il vise la vraie falaise : elle bouge un peu avec le pointeur ou l'inclinaison ; on zoome au doigt, à la molette ou en glissant sur les zooms ; on fait le point ; on déclenche, et la photo file dans la vignette.
 * Une vue : zoom (0,5 à 5), le point visé (0 à 1 dans l'image). Une photo garde sa vue et se dessine sur une toile ; une vidéo garde le chemin de ses vues et le rejoue.
 * La molette ne zoome qu'après un appui dans le cadre, et rend la page au geste suivant une fois au bout ; le pincement du pavé tactile zoome toujours.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.photo = async (zone) => {
	const viseur = zone.querySelector('.viseur'), un = (s) => viseur.querySelector(s), tous = (s) => [...viseur.querySelectorAll(s)], calme = matchMedia('(prefers-reduced-motion: reduce)');
	const cadre = un('.viseur__cadre'), vue = un('.viseur__vue'), large = un('.viseur__large'), tele = un('.viseur__tele'), flou = un('.viseur__flou'), voile = un('.viseur__voile'), avant = un('.viseur__avant'), carre = un('.viseur__point'), eclair = un('.viseur__eclair'), duree = un('.viseur__duree'), vignette = un('.viseur__derniere'), pellicule = un('.pellicule'), grande = un('.pellicule__grande'), bande = un('.pellicule__bande');
	const zooms = tous('[data-zoom]'), modes = tous('[data-mode]'), geste = (n) => un(`[data-geste=${n}]`), borner = (x, a, b) => Math.min(b, Math.max(a, x)), MIN = .5, MAX = 5, LIMITE = 15;
	/* L'image de près : la même falaise autour du phare, plus fine (outils/appareils/refaire.py) ; sa place dans la grande, en parts. */
	const L = 1536, H = 1024, PRES = { x: 250 / L, y: 290 / H, l: 520 / L, h: 390 / H }, AVANT = { l: 1000, h: 667 }, PHARE = [.3125, .43], VUE = [.44, .52];
	let zoom = 1, vers = 1, mode = 'photo', image = 0, vit = false, t0 = 0, touche = false, montree = 0, film = null, retour = false, pris = 0;
	const vise = { x: 0, y: 0 }, cible = { x: 0, y: 0 }, photos = [];

	/* --- La vue --- */
	/* Grossir : doux, pour que cinq fois reste net. */
	const grossir = (z) => (z / MIN) ** .62;
	/* Une vue devient une place : l'échelle de l'image et son coin, dans un cadre de l × h. */
	function placer(v, l, h) {
		const [iL, iH] = v.avant ? [AVANT.l, AVANT.h] : [L, H], e = Math.max(l / iL, h / iH) * (v.avant ? 1.06 : grossir(v.zoom) * 1.03);
		return { e, x: borner(l / 2 - v.u * iL * e, l - iL * e, 0), y: borner(h / 2 - v.v * iH * e, h - iH * e, 0) };
	}
	function voir() {
		const k = borner(Math.log(zoom / 1) / Math.log(MAX), 0, 1), p = 1 / grossir(zoom);
		return { avant: retour, zoom, u: (retour ? .5 : VUE[0] + (PHARE[0] - VUE[0]) * k) + vise.x * .09 * p, v: (retour ? .5 : VUE[1] + (PHARE[1] - VUE[1]) * k) + vise.y * .07 * p };
	}
	function peindre(v) {
		const l = cadre.clientWidth, h = cadre.clientHeight, { e, x, y } = placer(v, l, h), poser = (i, px, py, sx = e) => { i.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px) scale(${sx.toFixed(5)}, ${e.toFixed(5)})`; };
		if (v.avant) { poser(avant, x + AVANT.l * e, y, -e); return; }
		poser(large, x, y); poser(flou, x, y); poser(tele, x + PRES.x * L * e, y + PRES.y * H * e);
		/* Le téléobjectif prend le relais dès qu'il couvre tout le cadre. */
		const couvre = x + PRES.x * L * e <= 0 && y + PRES.y * H * e <= 0 && x + (PRES.x + PRES.l) * L * e >= l && y + (PRES.y + PRES.h) * H * e >= h;
		tele.style.opacity = couvre && tele.naturalWidth ? 1 : 0;
	}
	function battre(t) {
		image = 0;
		const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t;
		/* La main respire à peine ; le pointeur et l'inclinaison déplacent la visée. */
		const s = t / 1000, rx = calme.matches ? 0 : Math.sin(s * .5) * .1 + Math.sin(s * 1.13) * .05, ry = calme.matches ? 0 : Math.sin(s * .61 + 1) * .1, k = calme.matches ? 1 : 1 - Math.exp(-dt * 5);
		vise.x += (cible.x + rx - vise.x) * k; vise.y += (cible.y + ry - vise.y) * k;
		const z = calme.matches ? 1 : 1 - Math.exp(-dt * 11);
		zoom = Math.abs(vers - zoom) < .001 ? vers : zoom * (vers / zoom) ** z;
		if (film) filmer(t);
		if (pellicule.hidden) { peindre(voir()); dire(); }
		else rejouer(t);
		if (vit && !calme.matches) image = requestAnimationFrame(battre);
	}
	const bouger = () => { if (!image && (vit || calme.matches)) image = requestAnimationFrame(battre); };
	new ResizeObserver(() => { peindre(voir()); }).observe(cadre);

	/* --- Le zoom --- */
	const ecrire = (z) => String(Math.round(z * 10) / 10).replace('.', ',');
	function dire() {
		const actif = zooms.findLast((b) => zoom >= Number(b.dataset.zoom) - .02) ?? zooms[0];
		zooms.forEach((b) => { const oui = b === actif, mot = oui ? `${ecrire(zoom)}${ecrire(zoom).length > 2 ? '' : '×'}` : ecrire(Number(b.dataset.zoom)); if (b.textContent !== mot) b.textContent = mot; if ((b.getAttribute('aria-pressed') === 'true') !== oui) b.setAttribute('aria-pressed', oui); });
	}
	/* L'image de près ne se charge que si l'on s'approche. */
	const zoomer = (z, net) => { vers = borner(z, MIN, MAX); if (net) zoom = vers; if (vers > 1.5 && !tele.src) tele.src = tele.dataset.src; bouger(); };
	let glisse = null, glissa = false;
	const zoneZooms = un('.viseur__zooms');
	zoneZooms.addEventListener('pointerdown', (e) => { if (e.button) return; glisse = { id: e.pointerId, x: e.clientX, y: e.clientY, z: vers, debout: zoneZooms.offsetHeight > zoneZooms.offsetWidth }; glissa = false; });
	zoneZooms.addEventListener('pointermove', (e) => {
		if (glisse?.id !== e.pointerId) return;
		const d = glisse.debout ? glisse.y - e.clientY : e.clientX - glisse.x;
		if (!glissa && Math.abs(d) < 6) return;
		if (!glissa) { glissa = true; zoneZooms.setPointerCapture(e.pointerId); }
		zoomer(glisse.z * 2 ** (d / 42), true);
	});
	for (const quoi of ['pointerup', 'pointercancel']) zoneZooms.addEventListener(quoi, () => { glisse = null; });
	zooms.forEach((b) => b.addEventListener('click', (e) => { if (glissa && e.detail) { glissa = false; return; } zoomer(Number(b.dataset.zoom)); }));
	zoneZooms.addEventListener('keydown', (e) => { const s = { ArrowUp: 1.12, ArrowRight: 1.12, ArrowDown: 1 / 1.12, ArrowLeft: 1 / 1.12 }[e.key]; if (s) { e.preventDefault(); zoomer(vers * s); } });
	let roule = -1e4;
	cadre.addEventListener('wheel', (e) => {
		const z = borner(vers * Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022)), MIN, MAX);
		if (retour || !(e.ctrlKey || touche)) return;
		/* Au bout de la course, l'élan en cours s'arrête là ; un nouveau geste fait défiler la page. */
		if (!e.ctrlKey && z === vers && e.timeStamp - roule > 350) return;
		roule = e.timeStamp;
		e.preventDefault(); zoomer(z);
	}, { passive: false });

	/* --- Les doigts dans le cadre : deux pincent, un seul de côté change de mode, un appui fait le point --- */
	const doigts = new Map(); let pince = 0, depart = null, bouge = false;
	const ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
	const bandeau = un('.viseur__modes');
	/* Glisser sur les modes, comme dans le cadre, passe au suivant ; un bouton pris au clavier ne fait pas défiler la bande. */
	bandeau.addEventListener('pointerdown', (e) => { depart = [e.clientX, e.clientY]; doigts.set(e.pointerId, depart); });
	bandeau.addEventListener('scroll', () => { bandeau.scrollLeft = bandeau.scrollTop = 0; });
	cadre.addEventListener('pointerdown', (e) => { touche = true; bouge = false; doigts.set(e.pointerId, [e.clientX, e.clientY]); depart = doigts.size === 1 ? [e.clientX, e.clientY] : null; if (doigts.size === 2) pince = ecart() / vers; });
	cadre.addEventListener('pointermove', (e) => {
		if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY]);
		if (doigts.size === 2) { bouge = true; zoomer(ecart() / pince, true); }
	});
	const lever = (e) => {
		if (doigts.delete(e.pointerId) && depart && e.type === 'pointerup' && e.pointerType === 'touch' && !zoneZooms.contains(e.target)) { const d = e.clientX - depart[0]; if (Math.abs(d) > 36) { bouge = true; regler(modes[borner(modes.findIndex((m) => m.dataset.mode === mode) - Math.sign(d), 0, 2)].dataset.mode); } }
	};
	for (const quoi of ['pointerup', 'pointercancel']) addEventListener(quoi, lever);
	cadre.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') touche = false; });
	/* Le pointeur, partout dans le panneau, déplace la visée ; l'inclinaison aussi, là où elle se donne sans demander. */
	const panneau = zone.closest('.quotidien__panneau');
	panneau.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || calme.matches) return; const r = panneau.getBoundingClientRect(); cible.x = ((e.clientX - r.left) / r.width - .5) * 2; cible.y = ((e.clientY - r.top) / r.height - .5) * 2; });
	panneau.addEventListener('pointerleave', () => { cible.x = cible.y = 0; });
	if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) { let zero = null; addEventListener('deviceorientation', (e) => { if (!vit || e.gamma === null || calme.matches) return; zero ??= [e.gamma, e.beta]; cible.x = borner((e.gamma - zero[0]) / 18, -1, 1); cible.y = borner((e.beta - zero[1]) / 18, -1, 1); }); }
	/* La mise au point : le petit cadre se pose, l'image se trouble un instant puis s'éclaire juste. offsetX suit la perspective de l'écran. */
	cadre.addEventListener('click', (e) => {
		if (bouge || e.target.closest('button')) { bouge = false; return; }
		const { offsetX: x, offsetY: y } = e;
		carre.style.left = `${borner(x, 34, cadre.clientWidth - 34)}px`; carre.style.top = `${borner(y, 34, cadre.clientHeight - 34)}px`;
		fondre(x / cadre.clientWidth, y / cadre.clientHeight);
		carre.getAnimations().forEach((a) => a.cancel());
		carre.animate([{ opacity: 1, scale: calme.matches ? 1 : 1.5 }, { opacity: 1, scale: 1, offset: .12, easing: 'linear' }, { opacity: .5, offset: .2 }, { opacity: 1, offset: .28 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 1900, easing: 'cubic-bezier(.2, .8, .3, 1)' });
		if (!calme.matches) vue.animate([{ filter: 'blur(0) brightness(1)' }, { filter: 'blur(2.5px) brightness(.97)', offset: .3 }, { filter: `blur(0) brightness(${(1.1 - y / cadre.clientHeight * .16).toFixed(3)})`, offset: .7 }, { filter: 'blur(0) brightness(1)' }], { duration: 1500, easing: 'ease-in-out' });
	});
	/* Ce qui reste net en mode portrait : un ovale autour du point. */
	let fondu = [];
	function fondre(x, y) { fondu = [x, y]; voile.style.maskImage = `radial-gradient(34% 40% at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, transparent 40%, #000 100%)`; }
	fondre(.42, .46);

	/* --- Les modes --- */
	function regler(m) { if (film) return; mode = m; viseur.dataset.mode = m; bandeau.style.setProperty('--rang', modes.findIndex((b) => b.dataset.mode === m)); modes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m)); geste('declic').setAttribute('aria-label', m === 'video' ? 'Filmer' : 'Prendre la photo'); }
	modes.forEach((b) => b.addEventListener('click', () => regler(b.dataset.mode)));

	/* --- Prendre --- */
	/* Une vue sur une toile, telle que le cadre la montre. */
	function tirer(p, toile, v = p.vue) {
		const c = toile.getContext('2d'), l = toile.width, h = toile.height, { e, x, y } = placer(v, l, h);
		c.imageSmoothingQuality = 'high';
		if (v.avant) { c.save(); c.translate(l, 0); c.scale(-1, 1); c.drawImage(avant, l - x - AVANT.l * e, y, AVANT.l * e, AVANT.h * e); c.restore(); return toile; }
		c.drawImage(large, x, y, L * e, H * e);
		if (tele.complete && tele.naturalWidth) c.drawImage(tele, x + PRES.x * L * e, y + PRES.y * H * e, PRES.l * L * e, PRES.h * H * e);
		if (p.fondu && flou.naturalWidth) {
			const f = Object.assign(document.createElement('canvas'), { width: l, height: h }), g = f.getContext('2d'); g.drawImage(flou, x, y, L * e, H * e); g.globalCompositeOperation = 'destination-in'; g.translate(p.fondu[0] * l, p.fondu[1] * h); g.scale(l * .34, h * .4);
			const r = g.createRadialGradient(0, 0, .4, 0, 0, 1); r.addColorStop(0, 'transparent'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(-9, -9, 18, 18); c.drawImage(f, 0, 0);
		}
		return toile;
	}
	const toile = (p, l) => { const debout = p.forme < 1; return tirer(p, Object.assign(document.createElement('canvas'), { width: debout ? Math.round(l * .75) : l, height: debout ? l : Math.round(l * .75) })); };
	const creer = (plus = {}) => ({ vue: voir(), forme: cadre.clientWidth / cadre.clientHeight, quand: new Date(), fondu: mode === 'portrait' && !retour ? fondu : null, ...plus });
	function ranger(p) { photos.unshift(p); photos.length = Math.min(photos.length, 12); montree = 0; vignette.replaceChildren(toile(p, 160)); }
	/* L'obturateur, puis la photo rétrécit jusqu'à sa vignette. La place se lit dans l'écran, pas dans la page : la perspective la suit. */
	const lieu = (e) => { let x = 0, y = 0; for (let n = e; n && n !== viseur; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, l: e.offsetWidth, h: e.offsetHeight }; };
	function envoyer(p) {
		if (calme.matches) { ranger(p); return; }
		const file = document.createElement('div'), a = lieu(cadre), b = lieu(vignette);
		file.className = 'viseur__file'; file.append(toile(p, 640)); Object.assign(file.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${a.l}px`, height: `${a.h}px` });
		viseur.append(file);
		file.animate([{ transform: 'none', borderRadius: '0', opacity: 1 }, { transform: 'scale(.94)', borderRadius: '10px', opacity: 1, offset: .25 }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(${b.l / a.l}, ${b.h / a.h})`, borderRadius: '40px', opacity: 1 }], { duration: 620, delay: 90, easing: 'cubic-bezier(.45, 0, .15, 1)', fill: 'backwards' }).finished.then(() => { file.remove(); ranger(p); vignette.animate({ scale: [1.12, 1] }, { duration: 260, easing: 'ease-out' }); });
	}
	function declencher() {
		if (!pellicule.hidden) { fermer(); return; }
		if (mode === 'video') { film ? couper() : lancer(); return; }
		const t = performance.now();
		if (t - pris < 260 || !large.naturalWidth) return;
		pris = t;
		const flash = geste('flash').getAttribute('aria-pressed') === 'true';
		envoyer(creer());
		if (calme.matches) return;
		eclair.style.background = flash ? '#ffffff' : '#000000';
		eclair.animate({ opacity: flash ? [0, 1, .5, 0] : [0, 1, 1, 0] }, { duration: flash ? 420 : 170, easing: 'ease-out' });
	}
	const minuter = (s) => `00:${String(Math.floor(s)).padStart(2, '0')}`;
	function lancer() { film = { chemin: [], debut: performance.now(), p: creer({ film: true }) }; viseur.classList.add('est-filme'); duree.hidden = false; duree.textContent = minuter(0); geste('declic').setAttribute('aria-label', 'Arrêter'); bouger(); if (calme.matches) film.chemin.push([0, voir()]); }
	function filmer(t) { const s = (t - film.debut) / 1000; film.chemin.push([Math.max(0, s), voir()]); const mot = minuter(s); if (duree.textContent !== mot) duree.textContent = mot; if (s >= LIMITE) couper(); }
	function couper() { const { p, chemin } = film; film = null; viseur.classList.remove('est-filme'); duree.hidden = true; geste('declic').setAttribute('aria-label', 'Filmer'); if (chemin.length) envoyer({ ...p, vue: chemin[0][1], chemin }); }

	/* --- La pellicule --- */
	function montrer(n, sens = 0) {
		montree = borner(n, 0, photos.length - 1);
		const p = photos[montree], t = toile(p, 960);
		p.debut = 0;
		if (sens && !calme.matches) { const vieille = grande.lastElementChild; t.animate({ translate: [`${sens * 100}% 0`, '0 0'] }, { duration: 340, easing: 'cubic-bezier(.3, .7, .2, 1)' }); vieille?.animate({ translate: ['0 0', `${sens * -100}% 0`] }, { duration: 340, easing: 'cubic-bezier(.3, .7, .2, 1)' }).finished.then(() => vieille.remove(), () => {}); grande.append(t); }
		else grande.replaceChildren(t);
		un('.pellicule__haut span').textContent = p.quand.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
		bande.replaceChildren(...photos.map((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.append(toile(q, 80)); b.setAttribute('aria-label', `Photo ${i + 1}`); if (i === montree) b.setAttribute('aria-current', 'true'); b.addEventListener('click', () => montrer(i, Math.sign(i - montree))); return b; }));
		geste('garder').hidden = !!p.chemin; geste('effacer').disabled = false;
	}
	/* Une vidéo se rejoue en boucle : on relit le chemin de la visée. */
	function rejouer(t) {
		const p = photos[montree], toile_ = grande.lastElementChild;
		if (!p?.chemin || !toile_) return;
		p.debut ||= t;
		const fin = p.chemin.at(-1)[0] || 1, s = ((t - p.debut) / 1000) % fin, pas = p.chemin.find(([q]) => q >= s) ?? p.chemin[0];
		tirer(p, toile_, pas[1]);
	}
	/* Elle s'ouvre depuis la vignette, et s'y range. */
	function deplier(oui) {
		if (calme.matches) return Promise.resolve();
		const b = lieu(vignette), petit = { transform: `translate(${b.x}px, ${b.y}px) scale(${b.l / viseur.clientWidth}, ${b.h / viseur.clientHeight})`, borderRadius: '60px', opacity: .2 }, plein = { transform: 'none', borderRadius: '0', opacity: 1 };
		return pellicule.animate(oui ? [petit, { opacity: 1, offset: .3 }, plein] : [plein, { opacity: 1, offset: .6 }, petit], { duration: oui ? 420 : 320, easing: 'cubic-bezier(.3, .7, .15, 1)' }).finished;
	}
	function ouvrir() { if (!photos.length || film) return; pellicule.hidden = false; montrer(0); deplier(true); geste('fermer').focus({ preventScroll: true }); bouger(); }
	function fermer() { deplier(false).then(() => { pellicule.hidden = true; vignette.focus({ preventScroll: true }); bouger(); }); }
	function effacer() { if (photos.length < 2) { photos.length = 0; vignette.replaceChildren(); fermer(); return; } const n = montree; photos.splice(n, 1); vignette.replaceChildren(toile(photos[0], 160)); montrer(Math.min(n, photos.length - 1), n < photos.length ? 1 : -1); }
	let tire = null;
	grande.addEventListener('pointerdown', (e) => { tire = e.clientX; });
	grande.addEventListener('pointerup', (e) => { const d = e.clientX - (tire ?? e.clientX); tire = null; if (Math.abs(d) > 30 && photos[montree - Math.sign(d)]) montrer(montree - Math.sign(d), -Math.sign(d)); });
	pellicule.addEventListener('keydown', (e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s && photos[montree + s]) { e.preventDefault(); montrer(montree + s, s); } else if (e.key === 'Escape') fermer(); });
	geste('garder').addEventListener('click', (e) => { e.currentTarget.href = toile(photos[montree], 1600).toDataURL('image/jpeg', .9); });

	function retourner() {
		const finir = () => { retour = !retour; viseur.classList.toggle('est-retourne', retour); vers = zoom = 1; peindre(voir()); };
		if (calme.matches) { finir(); return; }
		vue.animate([{ transform: 'none', filter: 'blur(0)' }, { transform: 'perspective(900px) rotateY(90deg)', filter: 'blur(6px)' }], { duration: 210, easing: 'ease-in' }).finished.then(() => { finir(); vue.animate([{ transform: 'perspective(900px) rotateY(-90deg)', filter: 'blur(6px)' }, { transform: 'none', filter: 'blur(0)' }], { duration: 320, easing: 'cubic-bezier(.2, .8, .3, 1)' }); });
	}
	const FAIRE = { declic: declencher, ouvrir, fermer, effacer, retourner };
	viseur.addEventListener('click', (e) => { const b = e.target.closest('[data-geste]'); if (!b) return; if (FAIRE[b.dataset.geste]) FAIRE[b.dataset.geste](); else if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });

	/* Une première photo attend dans la vignette : la falaise en grand-angle. */
	await Promise.all([large, flou].map((i) => i.decode().catch(() => {})));
	if (large.naturalWidth && cadre.clientWidth) { zoom = MIN; ranger(creer()); zoom = 1; }
	peindre(voir()); dire();
	return {
		vivre(oui) { vit = oui; if (oui) bouger(); else { cancelAnimationFrame(image); image = 0; if (film) couper(); } },
		agir: declencher,
	};
};
