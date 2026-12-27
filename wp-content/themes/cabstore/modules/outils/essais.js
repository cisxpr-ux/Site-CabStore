/*
 * ORYOS au travail : l'appareil se teste pour de vrai, dans la page, sans rien installer. CabEssais(fini) ouvre l'écran ; fini({ pannes, bons, faits }) rend ce qui ne va pas, dans les mots de nos réparations.
 * Un essai à la fois, un seul geste. Ce que l'appareil sait vérifier seul passe seul (la dalle, le micro, le mouvement, la charge) ; le reste se demande. On peut toujours passer.
 * Rien n'est enregistré, rien ne part : le son et l'image du test s'effacent aussitôt.
 */
window.CabEssais = (signe, fini) => {
	const doigt = matchMedia('(pointer: coarse)').matches, faire = (nom, reglages = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), reglages); e.append(...dedans); return e; };
	const demander = (video) => navigator.mediaDevices.getUserMedia(video ? { video: { facingMode: 'environment' } } : { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
	/* Chaque essai : jouer(scene, dire) remplit la scène et rend de quoi tout arrêter ; dire(vrai) : il a passé seul ; oui, non : les deux réponses, et celle qui veut dire « bon ». */
	const ESSAIS = [
		{ nom: 'Tactile', panne: 'Écran', la: () => doigt, seul: true, jouer(scene, dire) {
			const dalle = faire('div', { className: 'essais__dalle' }, ...Array.from({ length: 72 }, () => document.createElement('i'))), mot = faire('span', { textContent: 'Peignez tout l\'écran du doigt' }), bloque = faire('button', { type: 'button', className: 'bouton', textContent: 'Une zone ne répond pas', hidden: true });
			dalle.append(mot, bloque);
			let reste = 72;
			dalle.addEventListener('pointermove', (e) => { for (const p of e.getCoalescedEvents?.() ?? [e]) { const c = document.elementsFromPoint(p.clientX, p.clientY).find((x) => x.parentNode === dalle && x.tagName === 'I'); if (c && !c.className) { c.className = 'est-peinte'; mot.hidden = true; reste -= 1; if (!reste) dire(true); } } });
			bloque.addEventListener('click', () => dire(false));
			const attente = setTimeout(() => { bloque.hidden = false; }, 9000);
			scene.append(dalle);
			return () => clearTimeout(attente);
		} },
		{ nom: 'Affichage', panne: 'Écran', titre: 'Une tache, une ligne ?', aide: 'Regardez bien chaque couleur.', oui: 'Oui, une', non: 'Rien', bon: 'non', la: () => true, jouer(scene, dire, montrer) {
			const teintes = ['#ff0000', '#00ff00', '#0000ff', '#ffffff', '#000000'], plein = faire('button', { type: 'button', className: 'essais__couleur', ariaLabel: 'Couleur suivante' });
			let n = 0;
			const poser = () => { if (n === teintes.length) { plein.remove(); montrer(); return; } plein.style.setProperty('--c', teintes[n]); n += 1; };
			plein.addEventListener('click', poser);
			poser();
			scene.append(plein);
			const suite = setInterval(poser, 1600);
			return () => clearInterval(suite);
		} },
		{ nom: 'Haut-parleur', panne: 'Haut-parleur ou micro', titre: 'Vous entendez ?', aide: 'Montez le volume.', oui: 'Oui', non: 'Non', bon: 'oui', la: () => 'AudioContext' in window, jouer(scene, dire, montrer) {
			const son = new AudioContext();
			scene.append(faire('div', { className: 'essais__rond est-sonore' }));
			const jouer = () => [261.600, 329.600, 392, 523.300].forEach((f, n) => { const o = son.createOscillator(), g = son.createGain(), t = son.currentTime + n * .22; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(son.destination); o.start(t); o.stop(t + .55); });
			jouer();
			const encore = setInterval(jouer, 1700);
			montrer();
			return () => { clearInterval(encore); son.close(); };
		} },
		{ nom: 'Micro', panne: 'Haut-parleur ou micro', titre: 'Dites quelque chose', aide: 'Le rond doit grandir.', la: () => Boolean(navigator.mediaDevices?.getUserMedia), seul: true, async jouer(scene, dire) {
			const rond = faire('div', { className: 'essais__rond' });
			scene.append(rond);
			const flux = await demander(false), son = new AudioContext(), oreille = son.createAnalyser(), ondes = new Float32Array(1024);
			son.createMediaStreamSource(flux).connect(oreille);
			let entendu = 0, image = 0;
			const ecouter = () => { oreille.getFloatTimeDomainData(ondes); const force = Math.min(1, Math.sqrt(ondes.reduce((s, v) => s + v * v, 0) / ondes.length) * 9); rond.style.setProperty('--force', force.toFixed(3)); if (force > .22) entendu += 1; if (entendu > 24) { dire(true); return; } image = requestAnimationFrame(ecouter); };
			ecouter();
			return () => { cancelAnimationFrame(image); flux.getTracks().forEach((p) => p.stop()); son.close(); };
		} },
		{ nom: 'Appareil photo', panne: 'Appareil photo', titre: 'L\'image est nette ?', aide: 'Visez un objet, de près puis de loin.', oui: 'Oui', non: 'Non', bon: 'oui', la: () => Boolean(navigator.mediaDevices?.getUserMedia), async jouer(scene, dire, montrer) {
			const film = faire('video', { muted: true, playsInline: true, autoplay: true });
			scene.append(faire('div', { className: 'essais__rond' }, film));
			const flux = await demander(true);
			film.srcObject = flux;
			montrer();
			return () => flux.getTracks().forEach((p) => p.stop());
		} },
		{ nom: 'Vibreur', titre: 'Vous sentez la vibration ?', oui: 'Oui', non: 'Non', bon: 'oui', la: () => doigt && 'vibrate' in navigator, jouer(scene, dire, montrer) {
			scene.append(faire('div', { className: 'essais__rond est-sonore' }));
			const battre = () => navigator.vibrate([220, 120, 220]);
			battre();
			const encore = setInterval(battre, 1600);
			montrer();
			return () => { clearInterval(encore); navigator.vibrate(0); };
		} },
		{ nom: 'Clavier', panne: 'Clavier', titre: 'Touchez dix lettres', la: () => !doigt, seul: true, jouer(scene, dire) {
			const compte = faire('b', { textContent: '10' }), rond = faire('div', { className: 'essais__rond' }, compte), vues = new Set();
			scene.append(rond);
			const frapper = (e) => { if (!/^Key/.test(e.code)) return; e.preventDefault(); vues.add(e.code); compte.textContent = Math.max(0, 10 - vues.size); rond.style.setProperty('--force', Math.min(1, vues.size / 10)); if (vues.size >= 10) dire(true); };
			addEventListener('keydown', frapper);
			return () => removeEventListener('keydown', frapper);
		} },
		{ nom: 'Charge', panne: 'Connecteur de charge', titre: 'Branchez le chargeur', la: () => 'getBattery' in navigator, seul: true, async jouer(scene, dire) {
			const niveau = faire('b'), rond = faire('div', { className: 'essais__rond' }, niveau);
			scene.append(rond);
			const pile = await navigator.getBattery();
			niveau.textContent = `${Math.round(pile.level * 100)} %`;
			rond.style.setProperty('--force', pile.level);
			const voir = () => { if (pile.charging) dire(true); };
			pile.addEventListener('chargingchange', voir);
			const deja = setTimeout(voir, 900);
			return () => { clearTimeout(deja); pile.removeEventListener('chargingchange', voir); };
		} },
	].filter((e) => e.la());

	const fil = faire('div', { className: 'essais__fil' }, ...ESSAIS.map(() => document.createElement('i'))), scene = faire('div', { className: 'essais__scene' }), gestes = faire('div', { className: 'essais__gestes' }), croix = faire('button', { type: 'button', className: 'croix', ariaLabel: 'Fermer' });
	croix.innerHTML = '<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
	const haut = faire('div', { className: 'essais__haut' }, signe.cloneNode(true), faire('strong', { textContent: 'ORYOS' }), fil, croix), ecran = faire('dialog', { className: 'essais', ariaLabel: 'Tester l\'appareil' }, haut, scene, gestes), bilan = [];
	let arreter = null, tour = 0;
	const bouton = (mot, clic, doux) => { const b = faire('button', { type: 'button', className: `bouton${doux ? ' bouton--doux' : ''}`, textContent: mot }); b.addEventListener('click', clic); return b; };
	const finir = () => { tour += 1; arreter?.(); arreter = null; };
	const reponse = (n, vrai) => { finir(); bilan[n] = vrai; fil.children[n].className = vrai === true ? 'est-bon' : vrai === false ? 'est-mauvais' : ''; jouer(n + 1); };

	async function jouer(n) {
		if (n === ESSAIS.length) { conclure(); return; }
		const e = ESSAIS[n], moi = tour;
		fil.children[n].className = 'est-ici';
		scene.replaceChildren();
		const passer = bouton('Passer', () => reponse(n, null), true);
		gestes.replaceChildren(passer);
		const titrer = () => { if (e.titre) scene.append(faire('h2', { textContent: e.titre })); if (e.aide) scene.append(faire('p', { textContent: e.aide })); };
		/* Une fois l'essai joué, ses deux réponses : celle qui veut dire « tout va bien » est toujours à droite, la plus visible. */
		const montrer = () => { if (moi !== tour) return; titrer(); const mal = 'oui' === e.bon ? e.non : e.oui, bien = 'oui' === e.bon ? e.oui : e.non; gestes.replaceChildren(bouton(mal, () => reponse(n, false), true), bouton(bien, () => reponse(n, true))); };
		if (e.seul) queueMicrotask(titrer);
		try {
			const fin = await e.jouer(scene, (vrai) => { if (moi === tour) reponse(n, vrai); }, montrer);
			if (moi === tour) arreter = fin; else fin?.();
		} catch { if (moi === tour) reponse(n, null); }
	}
	function conclure() {
		const faits = bilan.filter((v) => v !== null).length, bons = bilan.filter(Boolean).length, pannes = [...new Set(ESSAIS.filter((e, n) => bilan[n] === false && e.panne).map((e) => e.panne))];
		scene.replaceChildren(faire('h2', { textContent: !faits ? 'Rien n\'a été testé.' : pannes.length ? 'On a trouvé.' : 'Tout ce qui a été testé va bien.' }), faire('dl', { className: 'essais__bilan' }, ...ESSAIS.map((e, n) => faire('div', {}, faire('dt', { textContent: e.nom }), faire('dd', { className: bilan[n] === true ? 'est-bon' : bilan[n] === false ? 'est-mauvais' : '', textContent: bilan[n] === true ? 'Bon' : bilan[n] === false ? 'À réparer' : 'Passé' })))));
		gestes.replaceChildren(bouton('Recommencer', () => { bilan.length = 0; [...fil.children].forEach((i) => { i.className = ''; }); jouer(0); }, true), bouton(pannes.length ? 'Voir le prix' : 'Voir ce qu\'il vaut', () => { ecran.close(); fini({ pannes, bons, faits }); }));
	}
	croix.addEventListener('click', () => ecran.close());
	ecran.addEventListener('close', () => { finir(); ecran.remove(); });
	/* Tout s'arrête si l'on quitte la page. */
	document.addEventListener('visibilitychange', () => { if (document.hidden && ecran.open) ecran.close(); }, { once: true });
	scene.append(faire('h2', { textContent: `${ESSAIS.length} essais, une minute` }), faire('p', { textContent: 'Rien ne quitte votre appareil.' }));
	gestes.append(bouton('Commencer', () => jouer(0)));
	document.body.append(ecran);
	ecran.showModal();
};
