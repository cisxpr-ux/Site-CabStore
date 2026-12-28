/**
 * Le test d'une manette, dans le navigateur, sans rien installer. CabTestManette({ vues, marques, croix, connue, fini }) ouvre l'écran, au dessin des essais du téléphone (extension/essais.js, ko.css) ; fini( signe, modèle ) rend la panne trouvée (« stick », « bouton », « gachette ») et la manette reconnue.
 * Dans l'ordre : le repos (la dérive), la course des sticks, chaque bouton, les gâchettes, la vibration. Un essai à la fois ; ce qui se mesure passe seul, et l'on peut toujours passer.
 * Rien n'est enregistré, rien ne part. Ce que le navigateur ne donne pas se dit « Pas mesurable ici », jamais « Bon ».
 */
window.CabTestManette = ({ vues, marques, croix, connue = '', fini }) => {
	const faire = (nom, reglages = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), reglages); e.append(...dedans.filter(Boolean)); return e; };
	/* Nos repères, pas une norme : au repos, moins de 5 % d'écart se tait ; à 12 %, on parle de dérive ; entre les deux, à surveiller. */
	const LEGER = .05, FORT = .12, COURSE = .85, REPOS = 3000;
	const ESSAIS = [['Repos', 'stick'], ['Course', 'stick'], ['Boutons', 'bouton'], ['Gâchettes', 'gachette'], ['Vibration']];
	const bilan = ESSAIS.map(() => null);
	let numero = -1, arreter = null, tour = 0, dernier = null;
	const lue = () => { try { return navigator.getGamepads?.()[numero] ?? null; } catch { return null; } };
	const bouton = (mot, clic, doux) => { const b = faire('button', { type: 'button', className: `ko__bouton${doux ? ' ko__bouton--doux' : ''}`, textContent: mot }); b.addEventListener('click', clic); return b; };
	const fil = faire('div', { className: 'essais__fil' }, ...ESSAIS.map(() => document.createElement('i'))), scene = faire('div', { className: 'essais__scene' }), gestes = faire('div', { className: 'essais__gestes' }), fermer = faire('button', { type: 'button', className: 'essais__croix', ariaLabel: 'Fermer', innerHTML: croix });
	const ecran = faire('dialog', { className: 'essais essais--manette', ariaLabel: 'Tester la manette' }, faire('div', { className: 'essais__haut' }, faire('strong', { textContent: 'Tester la manette' }), fil, fermer), scene, gestes);
	/* La boucle : une lecture par image, tant que l'essai dure. */
	const suivre = (lire) => { let image = requestAnimationFrame(function battre(t) { const m = lue(); if (m) { dernier = m; lire(m, t); } image = requestAnimationFrame(battre); }); return () => cancelAnimationFrame(image); };
	const finir = () => { tour += 1; arreter?.(); arreter = null; };
	const titre = (mot, aide) => [faire('h2', { textContent: mot }), aide && faire('p', { textContent: aide })].filter(Boolean);

	/** Qui est-ce ? Le nom que donne le navigateur contient la marque, ou son numéro (054c Sony, 045e Microsoft, 057e Nintendo). */
	function reconnaitre(id) {
		const n = id.toLowerCase();
		if (/057e|nintendo|joy-con|pro controller/.test(n)) return { marque: 'nintendo', dessin: 'manette-xbox', modele: /joy-con/.test(n) ? 'Joy-Con' : 'Manette Switch Pro' };
		if (/045e|xbox|xinput/.test(n)) return { marque: 'xbox', dessin: 'manette-xbox', modele: /^Manette Xbox/.test(connue) ? connue : 'Manette Xbox Series' };
		if (/054c|sony|dualsense|dualshock/.test(n)) return { marque: 'sony', dessin: 'manette-sony', modele: /0ce6|dualsense/.test(n) ? 'DualSense' : /05c4|09cc|dualshock/.test(n) ? 'DualShock 4' : 'DualSense' };
		return { marque: /Xbox/.test(connue) ? 'xbox' : /Joy|Switch/.test(connue) ? 'nintendo' : 'sony', dessin: /Xbox|Joy|Switch/.test(connue) ? 'manette-xbox' : 'manette-sony', modele: connue };
	}
	let qui = reconnaitre('');
	const standard = () => dernier?.mapping === 'standard';
	const nomDe = (n) => (standard() && marques[qui.marque][n]) || (n === 16 ? 'Bouton central' : n === 17 ? 'Pavé tactile' : `Bouton ${n + 1}`);
	/* La manette dessinée, qui suit la vraie. */
	const dessin = () => { const [v] = vues[qui.dessin]; return faire('div', { className: 'essais__manette', innerHTML: `<svg viewBox="${v.cadre}" aria-hidden="true">${v.svg}</svg>` }); };
	function bouger(ou, m) {
		ou.querySelectorAll('[data-stick]').forEach((s) => { const n = Number(s.dataset.stick); s.style.transform = `translate(${(m.axes[n * 2] ?? 0) * 9}px, ${(m.axes[n * 2 + 1] ?? 0) * 9}px)`; });
		ou.querySelectorAll('[data-bouton]').forEach((b) => b.classList.toggle('est-appuye', Boolean(m.buttons[b.dataset.bouton]?.pressed)));
	}
	const sticks = (m) => Array.from({ length: Math.min(2, Math.floor(m.axes.length / 2)) }, (_, n) => [m.axes[n * 2], m.axes[n * 2 + 1]]);
	const NOMS = ['Gauche', 'Droit'];
	const cadran = (n) => faire('figure', { className: 'essais__cadran' }, faire('div', {}, faire('i')), faire('figcaption', {}, faire('span', { textContent: NOMS[n] }), faire('b', { textContent: '0 %' })));
	const viser = (c, [x, y], part) => { c.querySelector('i').style.translate = `${x * 50}cqw ${y * 50}cqw`; c.querySelector('b').textContent = `${Math.round(part * 100)} %`; };

	/* ——— Les cinq essais : jouer(dire) remplit la scène, rend de quoi arrêter ; dire({ etat, mot }) : « bon », « moyen », « mauvais » ou « rien » (pas mesurable). ——— */
	const JEUX = [
		(dire) => {
			const m = lue(), cadrans = sticks(m).map((_, n) => cadran(n)), reste = faire('p');
			if (!cadrans.length) { dire({ etat: 'rien', mot: 'Aucun stick' }); return null; }
			scene.append(...titre('Posez-la, sans la toucher'), faire('div', { className: 'essais__cadrans' }, ...cadrans), reste);
			let debut = 0, sommes = cadrans.map(() => 0), lectures = 0;
			return suivre((x, t) => {
				/* Un stick poussé à fond n'est pas une dérive : on a encore les mains dessus, le compte repart. */
				if (sticks(x).some(([a, b]) => Math.hypot(a, b) > .6) || x.buttons.some((b) => b.pressed)) { debut = 0; reste.textContent = 'Lâchez tout.'; return; }
				if (!debut) { debut = t; sommes = cadrans.map(() => 0); lectures = 0; }
				lectures += 1;
				sticks(x).forEach(([a, b], n) => { sommes[n] += Math.hypot(a, b); viser(cadrans[n], [a, b], sommes[n] / lectures); });
				reste.textContent = `Encore ${Math.max(1, Math.ceil((REPOS - t + debut) / 1000))} s`;
				if (t - debut < REPOS) return;
				const ecarts = sommes.map((s) => s / lectures), pire = Math.max(...ecarts), n = ecarts.indexOf(pire);
				dire(pire < LEGER ? { etat: 'bon', mot: 'Stable' } : { etat: pire < FORT ? 'moyen' : 'mauvais', mot: `${NOMS[n]}, ${Math.round(pire * 100)} %` });
			});
		},
		(dire) => {
			const cadrans = sticks(lue()).map((_, n) => cadran(n)), faits = cadrans.map(() => new Set());
			if (!cadrans.length) { dire({ etat: 'rien', mot: 'Aucun stick' }); return null; }
			scene.append(...titre('Faites le tour des deux sticks', 'À fond, tout autour.'), faire('div', { className: 'essais__cadrans' }, ...cadrans));
			/* Huit directions, à fond : chaque quartier atteint se remplit. */
			const juger = () => { const manque = faits.map((f) => 8 - f.size), n = manque.indexOf(Math.max(...manque)); return Math.max(...manque) ? { etat: 'mauvais', mot: `${NOMS[n]}, course courte` } : { etat: 'bon', mot: 'Complète' }; };
			gestes.append(bouton('Il ne va pas plus loin', () => dire(juger())));
			return suivre((x) => {
				sticks(x).forEach(([a, b], n) => {
					const force = Math.hypot(a, b);
					viser(cadrans[n], [a, b], Math.min(1, force));
					if (force < COURSE) return;
					faits[n].add((Math.round(Math.atan2(b, a) / (Math.PI / 4)) + 8) % 8);
					cadrans[n].style.setProperty('--tour', `conic-gradient(from 67.5deg, ${Array.from({ length: 8 }, (_, i) => `${faits[n].has(i) ? 'var(--ko-bon)' : '#3a3a44'} ${i * 45 + 3}deg ${i * 45 + 42}deg, transparent ${i * 45 + 42}deg ${i * 45 + 48}deg`).join(', ')})`);
				});
				if (faits.every((f) => f.size === 8)) dire(juger());
			});
		},
		(dire) => {
			const m = lue(), dessinee = standard() ? dessin() : null, reste = faire('p');
			/* Le pavé et le bouton central ne remontent pas partout : on ne les réclame pas. */
			const attendus = m.buttons.map((_, n) => n).filter((n) => !standard() || (n < 16 && !(n === 6 || n === 7))), vus = new Set();
			const pastilles = dessinee ? null : faire('div', { className: 'essais__touches' }, ...attendus.map((n) => faire('i', { textContent: n + 1 })));
			scene.append(...titre('Appuyez sur chaque bouton', 'Les deux sticks s\'enfoncent aussi.'), dessinee ?? pastilles, reste);
			const manque = () => attendus.filter((n) => !vus.has(n));
			gestes.append(bouton('Les autres ne répondent pas', () => { const n = manque(); dire({ etat: 'mauvais', mot: n.length > 2 ? `${n.length} sans réponse` : n.map(nomDe).join(', ') }); }));
			return suivre((x) => {
				if (dessinee) bouger(dessinee, x);
				x.buttons.forEach((b, n) => { if (b.pressed) vus.add(n); });
				(dessinee ?? pastilles).querySelectorAll(dessinee ? '[data-bouton]' : 'i').forEach((e, i) => e.classList.toggle('est-vu', vus.has(dessinee ? Number(e.dataset.bouton) : attendus[i])));
				const n = manque();
				reste.textContent = n.length > 3 ? `Encore ${n.length}` : `Encore : ${n.map(nomDe).join(', ')}`;
				if (!n.length) dire({ etat: 'bon', mot: 'Tous répondent' });
			});
		},
		(dire) => {
			if (!standard() || !lue().buttons[7]) { dire({ etat: 'rien', mot: 'Pas mesurable ici' }); return null; }
			const jauge = (n) => faire('figure', { className: 'essais__jauge' }, faire('div', {}, faire('i')), faire('figcaption', {}, faire('span', { textContent: nomDe(n) }), faire('b', { textContent: '0 %' })));
			const deux = [jauge(6), jauge(7)], haut = [0, 0], milieu = [false, false];
			scene.append(...titre('Enfoncez les deux gâchettes', 'Doucement, jusqu\'au bout.'), faire('div', { className: 'essais__cadrans' }, ...deux));
			const juger = () => { const n = haut[0] <= haut[1] ? 0 : 1; if (haut[n] < .95) return { etat: 'mauvais', mot: `${nomDe(6 + n)}, ${Math.round(haut[n] * 100)} %` }; return { etat: 'bon', mot: milieu.some(Boolean) ? 'Course complète' : 'Tout ou rien' }; };
			gestes.append(bouton('Elle ne va pas plus loin', () => dire(juger())));
			let depuis = 0;
			return suivre((x, t) => {
				[6, 7].forEach((b, n) => { const v = x.buttons[b].value; haut[n] = Math.max(haut[n], v); if (v > .1 && v < .9) milieu[n] = true; deux[n].style.setProperty('--part', v); deux[n].querySelector('b').textContent = `${Math.round(v * 100)} %`; });
				if (Math.min(...haut) >= .95) { depuis ||= t; if (t - depuis > 500) dire(juger()); }
			});
		},
		(dire) => {
			const moteur = lue().vibrationActuator;
			if (!moteur?.playEffect) { dire({ etat: 'rien', mot: 'Pas mesurable ici' }); return null; }
			scene.append(faire('div', { className: 'essais__rond est-sonore' }), ...titre('Vous la sentez vibrer ?'));
			const battre = () => moteur.playEffect('dual-rumble', { duration: 500, strongMagnitude: .9, weakMagnitude: .9 }).catch(() => {});
			battre();
			const encore = setInterval(battre, 1500);
			gestes.replaceChildren(bouton('Non', () => dire({ etat: 'mauvais', mot: 'Rien senti' }), true), bouton('Oui', () => dire({ etat: 'bon', mot: 'Sentie' })));
			return () => { clearInterval(encore); moteur.reset?.().catch?.(() => {}); };
		},
	];

	function jouer(n) {
		finir();
		if (n === ESSAIS.length) { conclure(); return; }
		if (!lue()) { attendre(n); return; }
		dernier = lue();
		const moi = tour;
		const dire = (r) => { if (moi !== tour) return; bilan[n] = r; fil.children[n].className = { bon: 'est-bon', mauvais: 'est-mauvais', moyen: 'est-moyen' }[r.etat] ?? ''; jouer(n + 1); };
		fil.children[n].className = 'est-ici';
		scene.replaceChildren();
		gestes.replaceChildren(bouton('Passer', () => { bilan[n] = null; fil.children[n].className = ''; jouer(n + 1); }, true));
		const fin = JEUX[n](dire);
		if (moi === tour) arreter = fin; else fin?.();
	}

	/* Un navigateur ne montre une manette qu'après un appui dessus. Débranchée en route, on l'attend au même essai. */
	function attendre(n) {
		finir();
		if (!('getGamepads' in navigator)) { scene.replaceChildren(...titre('Pas possible ici', 'Ce navigateur ne lit pas les manettes.')); gestes.replaceChildren(bouton('Fermer', () => ecran.close())); return; }
		scene.replaceChildren(dessin(), ...titre(n ? 'Elle s\'est débranchée' : 'Branchez votre manette', 'Par câble ou Bluetooth, puis appuyez sur un bouton.'));
		gestes.replaceChildren(bouton('Fermer', () => ecran.close(), true));
		const chercher = setInterval(() => { let m = null; try { m = [...navigator.getGamepads()].find((x) => x?.connected); } catch { /* cadre interdit : on attend */ } if (!m) return; numero = m.index; dernier = m; qui = reconnaitre(m.id); jouer(n); }, 150);
		arreter = () => clearInterval(chercher);
	}

	function conclure() {
		const mal = ESSAIS.find(([, signe], n) => signe && bilan[n]?.etat === 'mauvais') ?? ESSAIS.find(([, signe], n) => signe && bilan[n]?.etat === 'moyen');
		const sur = bilan.some((b) => b?.etat === 'mauvais'), faits = bilan.filter((b) => b && b.etat !== 'rien').length;
		scene.replaceChildren(...titre(!faits ? 'Rien n\'a été mesuré.' : sur ? 'Quelque chose ne va pas.' : mal ? 'À surveiller.' : 'Tout répond bien.', mal?.[1] === 'stick' && !sur ? 'Un léger écart au repos.' : bilan[0]?.etat === 'bon' ? 'Certains navigateurs cachent un petit écart.' : ''),
			faire('dl', { className: 'essais__bilan' }, ...ESSAIS.map(([nom], n) => faire('div', {}, faire('dt', { textContent: nom }), faire('dd', { className: { bon: 'est-bon', mauvais: 'est-mauvais', moyen: 'est-moyen' }[bilan[n]?.etat] ?? '', textContent: bilan[n]?.mot ?? 'Passé' })))));
		gestes.replaceChildren(bouton('Recommencer', () => { bilan.fill(null); [...fil.children].forEach((i) => { i.className = ''; }); jouer(0); }, true), bouton(mal ? 'Voir la panne' : 'Terminer', () => { ecran.close(); fini(mal?.[1] ?? '', qui.modele); }));
	}

	fermer.addEventListener('click', () => ecran.close());
	ecran.addEventListener('close', () => { finir(); ecran.remove(); });
	document.body.append(ecran);
	ecran.showModal();
	attendre(0);
};
