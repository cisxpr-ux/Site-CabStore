/*
 * Les gestes de l'étagère. La 3D (scene.js) se charge à l'approche de l'écran ; tant qu'elle n'est pas là, et sans WebGL, l'étagère en HTML tient la place.
 * Ses vrais liens restent : chacun se pose sur son objet, pour le doigt, la souris et le clavier. Glisser de côté fait défiler l'armoire ;
 * un objet touché vient à nous, avec son prix, son état et l'achat : glisser dessus le tourne, le tirer vers le bas ou toucher à côté le repose, glisser à côté passe au suivant.
 */
document.querySelectorAll('[data-etagere]').forEach((etagere) => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const boite = etagere.querySelector('.etagere__scene'), rayons = etagere.querySelector('.etagere__rayons'), prise = etagere.querySelector('.etagere__prise'), croix = etagere.querySelector('.etagere__croix'), poignee = etagere.querySelector('.etagere__poignee'), indice = etagere.querySelector('.etagere__indice');
	const [nom, etat, prix, couleurs] = ['nom', 'etat', 'prix', 'couleurs'].map((n) => prise.querySelector(`.etagere__${n}`)), achat = prise.querySelector('form'), [champs, capsule] = achat.children, [acheter, voir] = capsule.children, dedans = voir.querySelector('.cache');
	const planches = [...etagere.querySelectorAll('.etagere__planche')].map((p) => [...p.querySelectorAll('a')]);
	const liens = planches.flat(), objets = liens.map((a) => { const o = JSON.parse(a.dataset.objet); return { ...o, teinte: o.offres[0].teinte, vue: 0 }; });
	let meuble = null, visible = false, image = 0, avant = 0, geste = null, glisse = false, lentes = 0, reprise = 1;

	/* Une pièce après l'autre : chacune se sert de la précédente. Celles du héros ne se chargent pas deux fois. */
	async function apporter() { for (const src of JSON.parse(etagere.dataset.pieces)) await CabApporter(src); }
	async function monter() {
		await apporter();
		await Promise.all([document.fonts.load('50px "Permanent Marker"')]);
		const ton = (n) => { const e = document.createElement('i'); e.style.color = `var(${n})`; etagere.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
		const [chene, tasseaux] = await Promise.all(JSON.parse(etagere.dataset.bois).map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }));
		const scene = await CabMeuble(planches.map((p) => p.map((a) => objets[liens.indexOf(a)])), { serre: boite.clientWidth < 700, chene, tasseaux, fond: ton('--fond'), encre: ton('--texte') });
		if (!scene) return;
		liens.forEach((a, i) => etiqueter(scene, i));
		boite.prepend(scene.toile);
		meuble = scene;
		rayons.hidden = false;
		mesurer();
		new ResizeObserver(mesurer).observe(boite);
		scene.toile.addEventListener('webglcontextlost', () => { fermer(false); meuble = null; etagere.classList.remove('est-vivante'); rayons.hidden = true; });
		scene.vivre(.001);
		suivre();
		etagere.classList.add('est-vivante');
		marquer();
		reveiller();
	}
	/* La carte posée à côté de l'objet : sa marque, son nom, son prix, l'image de son grade. */
	async function etiqueter(scene, i) {
		const prix = liens[i].querySelector('.prix-grade'), grade = prix.querySelector('img'), image = grade && Object.assign(new Image(), { src: grade.src });
		await image?.decode();
		scene.etiqueter(i, prix.querySelector('.prix-etiquette').textContent.trim(), image);
	}
	function mesurer() {
		if (!meuble || !boite.clientWidth) return;
		meuble.cadrer(boite.clientWidth, boite.clientHeight, rayons.clientWidth - 2 * parseFloat(getComputedStyle(rayons).paddingLeft));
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
		if (!meuble || !visible) return;
		const dt = maintenant - avant, bouge = meuble.vivre(Math.min(.05, dt / 1000));
		avant = maintenant;
		/* L'appareil peine : la scène se dessine plus gros pendant le mouvement, et reprend toute sa netteté à l'arrêt. */
		lentes = Math.max(0, lentes + (dt > 26 ? 1 : -.5));
		if (lentes > 8 && meuble.finesseVue > .5) { lentes = 0; meuble.finesse(Math.max(.5, meuble.finesseVue - .2)); }
		if (!bouge) {
			if (meuble.finesseVue < 1) { const k = meuble.finesseVue; meuble.finesse(1); meuble.montrer(); meuble.vivre(0, false); reprise = k; }
			return;
		}
		suivre();
		image = requestAnimationFrame(battre);
	}
	function reveiller() { if (!image && visible && meuble) { if (reprise < 1) { meuble.finesse(reprise); reprise = 1; } avant = performance.now() - 16; image = requestAnimationFrame(battre); } }
	/* Chaque lien suit son objet. */
	function suivre() {
		liens.forEach((a, i) => {
			const { x, y, l, h } = i === meuble.pris ? meuble.tenu() : meuble.place(i);
			if (i === meuble.pris) poignee.style.cssText = `transform: translate(${x.toFixed(1)}px, ${y.toFixed(1)}px); width: ${l.toFixed(1)}px; height: ${h.toFixed(1)}px`;
			a.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
			a.style.width = `${l.toFixed(1)}px`;
			a.style.height = `${h.toFixed(1)}px`;
		});
	}

	/* Le rayon devant lequel on est ; son mot vient au milieu de la ligne. */
	function marquer() {
		[...rayons.children].forEach((b) => {
			const ici = Number(b.dataset.planche) === meuble.choisie;
			b.setAttribute('aria-pressed', ici);
			if (ici) rayons.scrollTo({ left: b.offsetLeft - (rayons.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
		});
	}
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
	/* La couleur touchée passe à l'objet, à son prix, à son étiquette sur la planche et à son lien. */
	function colorer(i) {
		const c = offre(objets[i]);
		meuble.colorer(i, c.teinte);
		liens[i].querySelector('.prix-grade').outerHTML = c.etiquette;
		liens[i].href = c.lien;
		etiqueter(meuble, i);
		chiffrer(i);
		reveiller();
	}
	function ouvrir(i) {
		meuble.prendre(i);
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
		if (!meuble || meuble.pris < 0) return;
		const i = meuble.pris;
		meuble.poser();
		prise.hidden = croix.hidden = poignee.hidden = indice.hidden = true;
		etagere.classList.remove('est-prise');
		liens.forEach((a) => { a.removeAttribute('tabindex'); });
		if (rendre) liens[i].focus({ preventScroll: true });
		reveiller();
	}
	const passer = (pas) => ouvrir((meuble.pris + pas + objets.length) % objets.length);

	rayons.addEventListener('click', (e) => {
		const b = e.target.closest('button');
		if (!b) return;
		fermer(false);
		meuble.regarder(Number(b.dataset.planche));
		marquer();
		reveiller();
	});
	prise.addEventListener('click', (e) => { const b = e.target.closest('[data-pas]'); if (b) passer(Number(b.dataset.pas)); });
	croix.addEventListener('click', () => fermer());
	liens.forEach((a, i) => {
		a.addEventListener('click', (e) => {
			if (!meuble || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			e.preventDefault();
			if (!glisse) ouvrir(i);
		});
		/* Au clavier, la caméra va à l'objet visé. */
		a.addEventListener('focus', () => { if (meuble && a.matches(':focus-visible')) { meuble.amener(i); marquer(); reveiller(); } });
	});
	etagere.addEventListener('keydown', (e) => {
		if (!meuble || meuble.pris < 0 || document.querySelector('dialog[open]')) return;
		if (e.key === 'Escape') fermer();
		else if (e.key === 'ArrowRight') passer(1);
		else if (e.key === 'ArrowLeft') passer(-1);
		else return;
		e.preventDefault();
	});

	/* Un seul doigt mène le geste ; de haut en bas, la page défile comme partout. */
	const point = (e) => { const r = boite.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
	boite.addEventListener('pointerdown', (e) => {
		glisse = false;
		if (!meuble || geste || e.button || e.target.closest('.etagere__prise button, .etagere__prise a, .croix')) return;
		const p = point(e), t = meuble.pris >= 0 ? meuble.tenu() : null;
		geste = { id: e.pointerId, x: p.x, y: p.y, debut: p, dessus: Boolean(t && p.x > t.x && p.x < t.x + t.l && p.y > t.y && p.y < t.y + t.h), pris: Boolean(t), panneau: prise.contains(e.target) };
	});
	addEventListener('pointermove', (e) => {
		if (!meuble) return;
		if (!geste) {
			if (e.pointerType !== 'mouse' || !visible) return;
			const p = point(e);
			if (p.x < 0 || p.y < 0 || p.x > boite.clientWidth || p.y > boite.clientHeight) return;
			meuble.viser(p.x / boite.clientWidth * 2 - 1, p.y / boite.clientHeight * 2 - 1);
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
		if (geste.tire) meuble.tirer(p.y - geste.y);
		else if (geste.dessus) meuble.tourner(p.x - geste.x, p.y - geste.y);
		else if (!geste.pris) {
			meuble.glisser(p.x - geste.x);
			if (e.pointerType !== 'mouse') meuble.viser((p.x - geste.debut.x) / boite.clientWidth * -.8, 0);
		}
		geste.x = p.x; geste.y = p.y;
		reveiller();
	});
	const finir = (e) => {
		if (!geste || e.pointerId !== geste.id) return;
		const { pris, dessus, panneau, debut, x } = geste;
		geste = null;
		if (!meuble) return;
		if (meuble.lacher() && e.type === 'pointerup') { fermer(); return; }
		if (e.pointerType !== 'mouse') meuble.viser(0, 0);
		if (pris && !dessus && e.type === 'pointerup') {
			if (glisse && Math.abs(x - debut.x) > 40) passer(x < debut.x ? 1 : -1);
			else if (!glisse && !panneau) fermer();
		}
		reveiller();
	};
	addEventListener('pointerup', finir);
	addEventListener('pointercancel', finir);

	new IntersectionObserver(([vu]) => { visible = vu.isIntersecting; reveiller(); }).observe(boite);
	new IntersectionObserver(([vu], moi) => {
		if (!vu.isIntersecting) return;
		moi.disconnect();
		const pret = () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 200)))(() => monter().catch(() => {}), { timeout: 1500 });
		if (document.readyState === 'complete') pret(); else addEventListener('load', pret, { once: true });
	}, { rootMargin: '700px 0px' }).observe(etagere);
	/* Pour les essais : la scène, sans attendre l'horloge de la page. */
	etagere.essai = { get meuble() { return meuble; }, suivre };
});
