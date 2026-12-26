/*
 * Les gestes de l'étagère. La 3D (ecran.js) se charge à l'approche de l'écran ; tant qu'elle n'est pas là, et sans WebGL, l'étagère en HTML tient la place.
 * Ses vrais liens restent : chacun se pose sur son objet, pour le doigt, la souris et le clavier. Glisser de côté, ou les flèches du clavier, passe d'un rayon à l'autre ;
 * un objet touché vient à nous, avec son prix, son état et l'achat : glisser dessus le tourne, le tirer vers le bas ou toucher à côté le repose, glisser à côté passe au suivant.
 */
document.querySelectorAll('[data-etagere]').forEach((etagere) => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const boite = etagere.querySelector('.etagere__scene'), ecran = etagere.querySelector('.etagere__ecran'), rayons = etagere.querySelector('.etagere__rayons'), demarrage = etagere.querySelector('.etagere__demarrage'), prise = etagere.querySelector('.etagere__prise'), croix = etagere.querySelector('.etagere__croix'), poignee = etagere.querySelector('.etagere__poignee'), indice = etagere.querySelector('.etagere__indice');
	const [nom, etat, prix, couleurs] = ['nom', 'etat', 'prix', 'couleurs'].map((n) => prise.querySelector(`.etagere__${n}`)), achat = prise.querySelector('form'), [champs, capsule] = achat.children, [acheter, voir] = capsule.children, dedans = voir.querySelector('.cache');
	const planches = [...etagere.querySelectorAll('.etagere__planche')].map((p) => [...p.querySelectorAll('a')]);
	const liens = planches.flat(), objets = liens.map((a) => { const o = JSON.parse(a.dataset.objet); return { ...o, teinte: o.offres[0].teinte, vue: 0 }; });
	let vagues = null, allume = false, onde = 0, vitrine = null, visible = false, image = 0, avant = 0, geste = null, glisse = false, lentes = 0, reprise = 1;

	/* Une pièce après l'autre : chacune se sert de la précédente. Celles du héros ne se chargent pas deux fois. */
	async function apporter() { for (const src of JSON.parse(etagere.dataset.pieces)) await CabApporter(src); }
	async function monter() {
		await apporter();
		await Promise.all([document.fonts.load('50px "Permanent Marker"')]);
		const ton = (n) => { const e = document.createElement('i'); e.style.color = `var(${n})`; etagere.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
		const ouvrir = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, logos = JSON.parse(etagere.dataset.marques);
		const [chene, cou, ...signes] = await Promise.all([...JSON.parse(etagere.dataset.images), ...Object.values(logos)].map(ouvrir)), marques = Object.fromEntries(Object.keys(logos).map((nom, n) => [nom, signes[n]]));
		const scene = await CabEcran(planches.map((p) => p.map((a) => objets[liens.indexOf(a)])), { serre: boite.clientWidth < 700, chene, cou, marques, fond: ton('--fond'), encre: ton('--texte') });
		if (!scene) return;
		liens.forEach((a, i) => etiqueter(scene, i));
		boite.prepend(scene.toile);
		vitrine = scene;
		vagues = CabVagues(rayons.firstElementChild.dataset.couleur);
		if (vagues) boite.prepend(vagues.toile);
		ecran.hidden = false;
		mesurer();
		new ResizeObserver(mesurer).observe(boite);
		scene.toile.addEventListener('webglcontextlost', () => { fermer(false); vitrine = null; etagere.classList.remove('est-vivante'); ecran.hidden = true; vagues?.toile.remove(); vagues = null; });
		scene.vivre(.001);
		suivre();
		etagere.classList.add('est-vivante');
		marquer();
		reveiller();
		onduler();
		demarrer();
	}
	/* L'écran s'allume une fois, quand on le voit : le programme se lance, compte ses appareils, puis le menu. Un toucher passe la suite. */
	function demarrer() {
		if (allume || !vitrine || !visible || boite.getBoundingClientRect().top > innerHeight * .55) return;
		allume = true;
		[...demarrage.children].forEach((p, i) => p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: 350 + i * 480, fill: 'both' }));
		const fin = demarrage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 2300, fill: 'forwards' });
		demarrage.addEventListener('pointerdown', () => fin.finish(), { once: true });
		fin.finished.then(() => demarrage.remove());
	}
	addEventListener('scroll', demarrer, { passive: true });
	/* Le fond ondule tant qu'on le voit, trente fois par seconde ; il s'arrête derrière un objet pris. */
	function onduler(t = 0) {
		cancelAnimationFrame(onde);
		if (!vagues || !visible || vitrine?.pris >= 0) return;
		if (t - (onduler.avant ?? 0) > 30) { onduler.avant = t; vagues.vivre(t / 1000); }
		onde = requestAnimationFrame(onduler);
	}
	/* La carte posée à côté de l'objet : sa marque, son nom, son prix. */
	const etiqueter = (scene, i) => scene.etiqueter(i, liens[i].querySelector('.prix-etiquette').textContent.trim());
	function mesurer() {
		if (!vitrine || !boite.clientWidth) return;
		vitrine.cadrer(boite.clientWidth, boite.clientHeight, Math.min(boite.clientWidth - 2 * parseFloat(getComputedStyle(boite).getPropertyValue('--marge')), 1160));
		const { x, y, l, h } = vitrine.dalle, lieu = (m) => `left: ${x - m}px; top: ${y - m}px; width: ${l + 2 * m}px; height: ${h + 2 * m}px`;
		ecran.style.cssText = lieu(0);
		/* Le fond passe un peu sous le cadre : aucun jour entre les deux. */
		if (vagues) vagues.toile.style.cssText = lieu(2);
		aligner();
		marquer();
		reveiller();
	}

	/* La croix se tient sur l'axe du panier de la barre, où qu'il soit. */
	const panier = [...document.querySelectorAll('.barre__compteur')].map((c) => c.parentElement).find((b) => !b.closest('dialog'))?.querySelector('.icone');
	function aligner() { const r = panier?.getBoundingClientRect(); if (r?.width) croix.style.left = `${r.left + r.width / 2 - boite.getBoundingClientRect().left - croix.offsetWidth / 2}px`; }

	/* Une image seulement quand quelque chose bouge, et rien hors de l'écran. */
	function battre(maintenant) {
		image = 0;
		if (!vitrine || !visible) return;
		const dt = maintenant - avant, bouge = vitrine.vivre(Math.min(.05, dt / 1000));
		avant = maintenant;
		/* L'appareil peine : la scène se dessine plus gros pendant le mouvement, et reprend toute sa netteté à l'arrêt. */
		lentes = Math.max(0, lentes + (dt > 26 ? 1 : -.5));
		if (lentes > 8 && vitrine.finesseVue > .5) { lentes = 0; vitrine.finesse(Math.max(.5, vitrine.finesseVue - .2)); }
		if (!bouge) {
			if (vitrine.finesseVue < 1) { const k = vitrine.finesseVue; vitrine.finesse(1); vitrine.montrer(); vitrine.vivre(0, false); reprise = k; }
			return;
		}
		suivre();
		image = requestAnimationFrame(battre);
	}
	function reveiller() { if (!image && visible && vitrine) { if (reprise < 1) { vitrine.finesse(reprise); reprise = 1; } avant = performance.now() - 16; image = requestAnimationFrame(battre); } }
	/* Chaque lien suit son objet. */
	function suivre() {
		liens.forEach((a, i) => {
			const { x, y, l, h } = i === vitrine.pris ? vitrine.tenu() : vitrine.place(i);
			if (i === vitrine.pris) poignee.style.cssText = `transform: translate(${x.toFixed(1)}px, ${y.toFixed(1)}px); width: ${l.toFixed(1)}px; height: ${h.toFixed(1)}px`;
			a.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
			a.style.width = `${l.toFixed(1)}px`;
			a.style.height = `${h.toFixed(1)}px`;
		});
	}

	/* Le rayon qu'on regarde : le menu glisse jusqu'à lui, le fond prend sa couleur. */
	function marquer() {
		rayons.style.setProperty('--choisi', vitrine.choisie);
		[...rayons.children].forEach((b, i) => { if (b.dataset.planche) b.setAttribute('aria-pressed', i === vitrine.choisie); });
		vagues?.teindre(rayons.children[vitrine.choisie].dataset.couleur);
		const ici = new Date();
		ecran.querySelector('time').textContent = `${ici.toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' })}  ${ici.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
	}
	function changer(p) { if (p < 0 || p >= vitrine.pages) return; vitrine.regarder(p); marquer(); reveiller(); }
	const offre = (o) => o.offres[o.vue];
	/* Ce qu'on lit et ce qu'on achète : la version de la couleur montrée. */
	function chiffrer(i) {
		const o = objets[i], c = offre(o);
		etat.innerHTML = c.etat;
		prix.innerHTML = c.etiquette + c.neuf;
		voir.href = c.lien;
		champs.replaceChildren(...Object.entries(c.champs).map(([name, value]) => Object.assign(document.createElement('input'), { type: 'hidden', name, value })));
		acheter.disabled = !champs.children.length;
		achat.dataset.offre = JSON.stringify({ nom: nom.textContent });
		achat.produit = liens[i];
		[...couleurs.children].forEach((b, n) => b.setAttribute('aria-pressed', n === o.vue));
	}
	function dire(i) {
		const o = objets[i], a = liens[i];
		nom.textContent = a.querySelector('h3').textContent;
		/* Ce que l'aperçu reprend en attendant la fiche : le nom et la photo. */
		dedans.replaceChildren(Object.assign(document.createElement('h3'), { textContent: nom.textContent }), a.querySelector('.etagere__photo').firstElementChild.cloneNode(true));
		couleurs.replaceChildren(...(o.offres.length > 1 ? o.offres.map((k, n) => {
			const b = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: k.nom });
			b.style.setProperty('--teinte-point', k.teinte);
			b.addEventListener('click', () => { if (o.vue === n) return; o.vue = n; colorer(i); });
			return b;
		}) : []));
		chiffrer(i);
		prise.setAttribute('aria-label', nom.textContent);
	}
	/* La couleur touchée passe à l'objet, à son prix, à son étiquette dans l'écran et à son lien. */
	function colorer(i) {
		const c = offre(objets[i]);
		vitrine.colorer(i, c.teinte);
		liens[i].querySelector('.prix-grade').outerHTML = c.etiquette;
		liens[i].href = c.lien;
		etiqueter(vitrine, i);
		chiffrer(i);
		reveiller();
	}
	function ouvrir(i) {
		vitrine.prendre(i);
		dire(i);
		prise.hidden = croix.hidden = poignee.hidden = false;
		/* La première fois seulement, on dit comment le reposer. */
		if (!sessionStorage.cabEtagere) { indice.hidden = false; sessionStorage.cabEtagere = 1; }
		aligner();
		etagere.classList.add('est-prise');
		liens.forEach((a) => { a.tabIndex = -1; });
		if (!prise.contains(document.activeElement)) prise.focus({ preventScroll: true });
		marquer();
		reveiller();
	}
	function fermer(rendre = true) {
		if (!vitrine || vitrine.pris < 0) return;
		const i = vitrine.pris;
		vitrine.poser();
		prise.hidden = croix.hidden = poignee.hidden = indice.hidden = true;
		etagere.classList.remove('est-prise');
		liens.forEach((a) => { a.removeAttribute('tabindex'); });
		if (rendre) liens[i].focus({ preventScroll: true });
		reveiller();
		onduler();
	}
	const passer = (pas) => ouvrir((vitrine.pris + pas + objets.length) % objets.length);

	rayons.addEventListener('click', (e) => {
		const b = e.target.closest('[data-planche]');
		if (b) changer(Number(b.dataset.planche));
	});
	prise.addEventListener('click', (e) => { const b = e.target.closest('[data-pas]'); if (b) passer(Number(b.dataset.pas)); });
	croix.addEventListener('click', () => fermer());
	liens.forEach((a, i) => {
		a.addEventListener('click', (e) => {
			if (!vitrine || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			e.preventDefault();
			if (!glisse) ouvrir(i);
		});
		/* Au clavier, la page de l'objet visé vient. */
		a.addEventListener('focus', () => { if (vitrine && a.matches(':focus-visible')) { vitrine.amener(i); marquer(); reveiller(); } });
	});
	etagere.addEventListener('keydown', (e) => {
		if (!vitrine || document.querySelector('dialog[open]')) return;
		const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
		if (vitrine.pris < 0) { if (pas) { e.preventDefault(); changer(vitrine.choisie + pas); if (rayons.contains(document.activeElement)) rayons.children[vitrine.choisie].focus({ preventScroll: true }); } return; }
		if (e.key === 'Escape') fermer();
		else if (pas) passer(pas);
		else return;
		e.preventDefault();
	});

	/* Un seul doigt mène le geste ; de haut en bas, la page défile comme partout. */
	const point = (e) => { const r = boite.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
	boite.addEventListener('pointerdown', (e) => {
		glisse = false;
		if (!vitrine || geste || e.button || e.target.closest('.etagere__prise button, .etagere__prise a, .croix')) return;
		const p = point(e), t = vitrine.pris >= 0 ? vitrine.tenu() : null;
		geste = { id: e.pointerId, x: p.x, y: p.y, debut: p, dessus: Boolean(t && p.x > t.x && p.x < t.x + t.l && p.y > t.y && p.y < t.y + t.h), pris: Boolean(t), panneau: prise.contains(e.target) };
	});
	addEventListener('pointermove', (e) => {
		if (!vitrine) return;
		if (!geste) {
			if (e.pointerType !== 'mouse' || !visible) return;
			const p = point(e);
			if (p.x < 0 || p.y < 0 || p.x > boite.clientWidth || p.y > boite.clientHeight) return;
			vitrine.viser(p.x / boite.clientWidth * 2 - 1, p.y / boite.clientHeight * 2 - 1);
			reveiller();
			return;
		}
		if (e.pointerId !== geste.id) return;
		const p = point(e);
		if (!glisse) {
			if (Math.abs(p.x - geste.debut.x) < 6 && (!geste.dessus || Math.abs(p.y - geste.debut.y) < 6)) return;
			glisse = true;
			boite.setPointerCapture(geste.id);
			/* L'objet part droit vers le bas : on le repose ; sinon, on le tourne. */
			geste.tire = geste.dessus && p.y - geste.debut.y > Math.abs(p.x - geste.debut.x) * 1.4;
			geste.x = p.x; geste.y = p.y;
		}
		if (geste.tire) vitrine.tirer(p.y - geste.y);
		else if (geste.dessus) vitrine.tourner(p.x - geste.x, p.y - geste.y);
		else if (!geste.pris) {
			vitrine.glisser(p.x - geste.x);
			if (e.pointerType !== 'mouse') vitrine.viser((p.x - geste.debut.x) / boite.clientWidth * -.8, 0);
		}
		geste.x = p.x; geste.y = p.y;
		reveiller();
	});
	const finir = (e) => {
		if (!geste || e.pointerId !== geste.id) return;
		const { pris, dessus, panneau, debut, x } = geste;
		geste = null;
		if (!vitrine) return;
		if (vitrine.lacher() && e.type === 'pointerup') { fermer(); return; }
		if (e.pointerType !== 'mouse') vitrine.viser(0, 0);
		if (pris && !dessus && e.type === 'pointerup') {
			if (glisse && Math.abs(x - debut.x) > 40) passer(x < debut.x ? 1 : -1);
			else if (!glisse && !panneau) fermer();
		}
		marquer();
		reveiller();
	};
	addEventListener('pointerup', finir);
	addEventListener('pointercancel', finir);

	new IntersectionObserver(([vu]) => { visible = vu.isIntersecting; reveiller(); onduler(); demarrer(); }).observe(boite);
	new IntersectionObserver(([vu], moi) => {
		if (!vu.isIntersecting) return;
		moi.disconnect();
		const pret = () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 200)))(() => monter().catch(() => {}), { timeout: 1500 });
		if (document.readyState === 'complete') pret(); else addEventListener('load', pret, { once: true });
	}, { rootMargin: '700px 0px' }).observe(etagere);
	/* Pour les essais : la scène, sans attendre l'horloge de la page. */
	etagere.essai = { get vitrine() { return vitrine; }, suivre };
});
