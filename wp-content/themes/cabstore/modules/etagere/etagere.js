/*
 * L'étagère : l'écran sur son plateau, et OSC dedans. Ici se rencontrent les gestes (clavier, souris, doigt, manette) et ce qui se montre ; chaque pièce a son fichier (module.php en dit la liste).
 * Tout se charge à l'approche de l'écran ; avant, et sans WebGL, les rayons en HTML tiennent la place. Les modèles 3D viennent rayon par rayon, à mesure qu'on s'en approche.
 * Le cadre se voit toujours en entier : on n'entre plus dans l'écran, c'est l'objet qui le remplit. Le menu est là, ou à un geste : osc.js le garantit.
 * Flèches ou glisser : aller. Entrée ou toucher : ouvrir. Échap, toucher à côté : revenir. « Menu », ou M : le menu. Sortir de l'écran puis y revenir remet au menu, au même endroit.
 */
document.querySelectorAll('[data-etagere]').forEach((etagere) => {
	const boite = etagere.querySelector('.etagere__scene'), liste = etagere.querySelector('.etagere__liste'), poste = etagere.querySelector('.osc'), $ = (n) => poste.querySelector(`.osc__${n}`), lire = (n) => JSON.parse(etagere.dataset[n]);
	const eveil = $('eveil'), defile = $('defile'), fiche = $('objet'), couleurs = $('couleurs'), coeur = poste.querySelector('[data-coeur]'), voir = poste.querySelector('.bouton'), dit = poste.querySelector('output');
	const objets = [...etagere.querySelectorAll('[data-objet]')].map((a) => ({ ...JSON.parse(a.dataset.objet), vue: 0 })), rang = (test) => objets.findIndex(test);
	const reduit = matchMedia('(prefers-reduced-motion: reduce)'), DEBOUT = matchMedia('(max-width: 699px) and (orientation: portrait)'), REPOS = 45000, VIOLET = '#5b46d6';
	let osc = null, croix = null, scene = null, ecran = null, vagues = null, bruits = null, manette = null, ouverture = null;
	let visible = false, vu = false, image = 0, avant = 0, peint = 0, touche = 0, joue = false, coule = true, allure = 1, debut = 0, geste = null, glisse = false, couleur = VIOLET, attend = false, eclat = false;

	/* Les réglages, retenus dans ce navigateur ; sans mémoire, le temps de la visite. */
	const garde = (ou, cle) => ({ get lu() { try { return JSON.parse(window[ou].getItem(cle)); } catch { return null; } }, set lu(v) { try { window[ou].setItem(cle, JSON.stringify(v)); } catch { /* Navigation privée. */ } } });
	const memoire = garde('localStorage', 'cabOsc'), place = garde('sessionStorage', 'cabOscPlace'), choix = { teinte: 'rayon', mouvement: 'vivant', ...memoire.lu };
	const calme = () => reduit.matches || choix.mouvement === 'pose', pris = (l, id) => (l.id === 'son' ? (bruits.coupe ? 'non' : 'oui') : choix[l.id]) === id;

	async function monter() {
		for (const src of lire('pieces')) await CabApporter(src);
		const ouvrir = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, logos = lire('marques');
		const [chene, cou, ...signes] = await Promise.all([...lire('images'), ...Object.values(logos)].map(ouvrir));
		scene = CabScene(Object.fromEntries(Object.keys(logos).map((n, i) => [n, signes[i]])));
		if (!scene) { renoncer(); return; }
		bruits = CabBruits();
		ecran = CabEcran(scene.rendu, scene.lumiere, { chene, cou });
		vagues = CabVagues();
		const pile = Object.assign(document.createElement('div'), { className: 'osc__croisees' });
		poste.prepend(...[vagues?.toile, scene.toile, pile].filter(Boolean));
		croix = CabCroix(pile);
		osc = CabOsc(lire('croix').map((c) => ({ ...c, lignes: c.lignes.map((l) => ({ ...l, feuilles: l.objets?.map((objet) => ({ objet })) ?? l.choix?.map((o) => ({ ...o, choix: o.id })) })) })), { changer: suivre, partir: (lien) => { bruits.jouer('entrer'); location.href = lien; }, regler });
		osc.rendre(place.lu);
		if (!calme()) { ouverture = CabEveil(eveil, { nom: etagere.dataset.nom, decor: etagere.dataset.decor, ouvre: () => { vagues?.lever(1); osc.eveiller(); } }); await ouverture?.charge; }
		manette = CabManette({ aller: (dx, dy) => { if (osc.etat === 'objet' && dy) approcher(dy < 0); else aller(dx, dy); }, entrer: () => (osc.etat === 'objet' ? voir.click() : agir('entrer')), revenir: () => agir('revenir'), menu: () => agir('menu'), suivant: (pas) => { if (osc.etat === 'objet') aller(pas, 0); else if (osc.etat === 'liste') aller(0, pas); }, pres: () => { if (osc.etat === 'objet') approcher(); }, tourner: scene.pousser, branchee: (oui, sorte) => { const neuve = oui && $('manette').hidden; $('manette').hidden = !oui; poste.classList.toggle('a-une-manette', oui); touches(oui ? sorte : 'clavier'); if (neuve) annoncer(); reveiller(); } });
		touches('clavier');
		scene.toile.addEventListener('webglcontextlost', demonter);
		boite.prepend(ecran.toile);
		poste.hidden = false; liste.hidden = true;
		etagere.classList.add('est-vivante');
		apaiser(); reduit.addEventListener('change', apaiser);
		mesurer(); new ResizeObserver(mesurer).observe(boite);
		garnir();
		suivre({ avant: 'eveil', etat: osc.etat, dx: 0, dy: 0 });
		vagues?.teindre(CabVagues.heure(couleur, heure()), true); vagues?.lever(0); vagues?.vivre(0);
		setInterval(dater, 20000); dater();
		reveiller();
	}
	/* La carte graphique a lâché : les rayons en HTML reprennent la place. */
	function demonter() { cancelAnimationFrame(image); scene = null; poste.hidden = true; liste.hidden = false; ecran.toile.remove(); etagere.classList.remove('est-vivante'); renoncer(); }
	/* Pas de 3D ici : les rayons en HTML se montrent (module.php les cache tant que l'écran peut venir). */
	function renoncer() { etagere.classList.remove('va-vivre'); }

	function mesurer() {
		const l = boite.clientWidth, h = boite.clientHeight;
		if (!scene || !l || !h) return;
		const d = ecran.cadrer(l, h, DEBOUT.matches, parseFloat(getComputedStyle(boite).getPropertyValue('--marge')) * .7);
		poste.style.cssText = `left: ${d.x}px; top: ${d.y}px; width: ${d.l}px; height: ${d.h}px`;
		poste.classList.toggle('est-debout', d.h > d.l);
		croix.cadrer(d.l, d.h); scene.cadrer(d.l, d.h); caler(); reveiller();
	}
	const heure = () => { const t = new Date(); return t.getHours() + t.getMinutes() / 60; };
	function dater() {
		const t = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), e = poste.querySelector('time');
		if (e.textContent !== t) { e.textContent = t; teindre(); }
	}
	/* La teinte : celle qu'on a réglée, ou celle du rayon ; dans les deux cas, à la lumière de l'heure. Au réglage, on la voit avant de la prendre. */
	function teindre() {
		const l = osc?.ligne, essai = osc?.etat === 'liste' && l.id === 'teinte' ? osc.feuille.id : choix.teinte;
		const fixe = lire('croix').find((c) => c.id === 'reglages')?.lignes.find((x) => x.id === 'teinte').choix.find((x) => x.id === essai)?.teinte;
		couleur = fixe ?? l?.couleur ?? VIOLET;
		vagues?.teindre(CabVagues.heure(couleur, heure())); coule = Boolean(vagues); reveiller();
	}
	function apaiser() { const c = calme(); croix.calme = c; scene.calme = c; etagere.toggleAttribute('data-calme', c); reveiller(); }
	function regler(ligne, { choix: id }) {
		if (ligne.id === 'son') bruits.coupe = id === 'non'; else { choix[ligne.id] = id; memoire.lu = choix; }
		bruits.jouer('choisir'); apaiser(); suivre({ avant: 'liste', etat: 'liste', dx: 0, dy: 0 });
	}

	/* --- Ce qu'on garde : les favoris et les derniers vus. Un produit hors des rayons de l'écran se demande à la boutique. --- */
	async function garnir() {
		/* En main, un favori qu'on rend ne nous échappe pas : sa ligne attend qu'on le repose. */
		if (osc.etat === 'objet' && osc.cat.id === 'gardes') { attend = true; return; }
		attend = false;
		const ids = CabFavoris.ids, noms = CabVus.noms, manque = { ids: ids.filter((id) => !objets.some((o) => o.id === id)), noms: noms.filter((n) => !objets.some((o) => o.slug === n)) };
		if (manque.ids.length || manque.noms.length) {
			const a = etagere.dataset.adresse, neufs = await fetch(`${a}${a.includes('?') ? '&' : '?'}ids=${manque.ids.join(',')}&noms=${manque.noms.join(',')}`).then((r) => (r.ok ? r.json() : [])).catch(() => []);
			for (const o of neufs) if (!objets.some((x) => x.id === o.id)) objets.push({ ...o, vue: 0 });
		}
		const de = { favoris: ids.map((id) => rang((o) => o.id === id)), vus: noms.map((n) => rang((o) => o.slug === n)) };
		osc.remplacer('gardes', lire('croix').find((c) => c.id === 'gardes').lignes.map((l) => ({ ...l, feuilles: de[l.id].filter((i) => i >= 0).map((objet) => ({ objet })) })));
	}
	document.addEventListener('cab:favoris', () => { if (scene) garnir(); });
	document.addEventListener('close', () => { if (scene) garnir(); }, true);

	/* --- Montrer --- */
	const objetsDe = (l) => (l.feuilles?.[0]?.objet === undefined ? [] : l.feuilles.map((f) => f.objet));
	const telephones = () => objets.map((o, i) => [o, i]).filter(([o], n, t) => o.forme === 'telephone' && t.findIndex(([x]) => x.forme === 'telephone' && x.marque === o.marque) === n).map(([, i]) => i);
	/* L'atelier se montre avec de vrais appareils : l'un ouvert, l'autre de dos, un autre de face, trois au choix. */
	const ATELIER = { ouvert: () => ['cote', ['eclate'], { tour: -.86, pique: .3 }, 1], referme: () => ['cote', ['eclate'], { tour: -.6, pique: .16 }, .3], seul: () => ['cote', [rang((o) => o.forme === 'telephone')], { tour: 2.62, pique: .08 }], face: () => ['cote', [rang((o) => o.forme === 'telephone')], { tour: -.5, pique: .08 }], rang: () => ['rang', telephones(), {}] };
	function vueDe(l, etat) {
		if (l.montre) { const v = ATELIER[l.montre](); return v[1].length && v[1][0] !== -1 ? v : [null, []]; }
		const o = objetsDe(l), n = osc.rangDe(l);
		return o.length ? [{ menu: 'rang', eveil: 'rang', liste: 'cote', objet: 'face' }[etat], etat === 'liste' || etat === 'objet' ? [o[n]] : [...o.slice(n), ...o.slice(0, n)]] : [null, []];
	}
	function suivre({ avant: d, etat, dx, dy }) {
		const { cat, ligne } = osc, cats = osc.cats, sens = [dx, dy];
		/* Un réglage dit sa réponse. Un rayon ne compte pas ses appareils : on y entre, et on les voit. */
		const mot = (l) => l.choix?.find((o) => pris(l, o.id))?.nom ?? '';
		croix.poser(0, { cle: cats.map((c) => c.id).join(), rang: cats.indexOf(cat), cases: cats }, { cle: `${cat.id}:${cat.lignes.map((l) => l.id).join()}`, rang: cat.lignes.indexOf(ligne), cases: cat.lignes.map((l) => ({ nom: l.nom, icone: l.icone, mot: mot(l), entre: true })) }, sens);
		if (ligne.feuilles) croix.poser(1, { cle: `${cat.id}:${osc.voisines.map((l) => l.id).join()}`, rang: osc.voisines.indexOf(ligne), cases: osc.voisines }, { cle: `${cat.id}/${ligne.id}:${objetsDe(ligne).join()}`, rang: osc.rang, cases: ligne.feuilles.map((f) => (f.choix ? { nom: f.nom, icone: f.icone, teinte: f.teinte, pris: pris(ligne, f.choix) } : { nom: objets[f.objet].nom, photo: objets[f.objet].vignette })) }, sens);
		if (d !== etat || etat === 'eveil') croix.montrer({ menu: 0, liste: 1 }[etat] ?? -1);
		const [vue, cles, pose, ouvre] = vueDe(ligne, etat);
		scene.montrer(vue, cles, dx || dy ? sens : null, pose);
		if (ouvre !== undefined) scene.ouvrir(ouvre);
		apporter(vue === 'rang' ? cles.slice(0, 4) : cles);
		poste.dataset.etat = etat;
		fiche.hidden = etat !== 'objet';
		if (etat === 'objet') { if (d !== 'objet' || dx) decrire(osc.feuille.objet); approcher(false); }
		else if (attend) { garnir(); return; }
		$('menu').hidden = etat === 'menu' || etat === 'eveil';
		$('son').toggleAttribute('data-muet', bruits.coupe);
		dit.textContent = etat === 'menu' ? `${cat.nom}. ${ligne.nom}. ${mot(ligne) ?? ''}` : etat === 'liste' ? `${ligne.nom}. ${osc.feuille.nom ?? objets[osc.feuille.objet].nom}` : '';
		/* Ce qui disparaît sous le clavier rend la main à l'écran. */
		if (poste.contains(document.activeElement) && document.activeElement !== poste && !document.activeElement.checkVisibility({ visibilityProperty: true })) poste.focus({ preventScroll: true });
		teindre(); caler();
		if (etat !== 'eveil') place.lu = osc.garder();
	}
	/* Les touches qui servent ici, dessinées comme elles sont sous la main. */
	const TOUCHES = { clavier: ['<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M16 9v3.500H8.500m2-2-2 2 2 2"/>', '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M16 12H8.500m2.500-2.500L8.500 12l2.500 2.500"/>'], croix: ['<circle cx="12" cy="12" r="10"/><path d="m8.500 8.500 7 7m0-7-7 7"/>', '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4.500"/>'], A: '<circle cx="12" cy="12" r="10"/><path d="m8.500 16 3.500-8.500L15.500 16m-6-2.500h5"/>', B: '<circle cx="12" cy="12" r="10"/><path d="M9.500 7.500h3a2.100 2.100 0 0 1 0 4.200h-3zm0 4.200h3.500a2.200 2.200 0 0 1 0 4.300H9.500z"/>' };
	TOUCHES.lettres = [TOUCHES.A, TOUCHES.B]; TOUCHES.inverse = [TOUCHES.B, TOUCHES.A];
	function touches(sorte) {
		const une = (geste, mot, trait) => { const s = document.createElement('span'); s.dataset.touche = geste; s.innerHTML = `<svg class="dessin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round">${trait}</svg>`; s.append(mot); return s; };
		$('touches').replaceChildren(une('revenir', 'Retour', TOUCHES[sorte][1]), une('entrer', 'Entrer', TOUCHES[sorte][0]));
	}
	function annoncer() {
		const a = $('avis');
		a.hidden = false; bruits.jouer('choisir'); dit.textContent = 'Manette connectée';
		a.animate(calme() ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, translate: '24px 0' }, { opacity: 1, translate: '0 0', offset: .09 }, { opacity: 1, translate: '0 0', offset: .93 }, { opacity: 0, translate: '0 0' }], { duration: 3600, easing: 'ease-out' }).finished.then(() => { a.hidden = true; }, () => {});
	}
	/* Un modèle après l'autre : ce qu'on regarde d'abord, puis les voisins, une fois qu'on a touché l'écran. */
	let file = [], charge = false;
	async function apporter(cles) {
		const { cat, ligne, etat } = osc, n = cat.lignes.indexOf(ligne), pres = etat === 'menu' ? [cat.lignes[n + 1], cat.lignes[n - 1]].filter(Boolean).flatMap((l) => vueDe(l, 'menu')[1].slice(0, 4)) : objetsDe(ligne);
		file = [...cles, ...(joue ? pres : [])];
		if (charge) return;
		charge = true;
		while (file.length && scene) { const c = file.shift(); await scene.charger(c, c === 'eclate' ? '#d2541f' : { ...objets[c], teinte: objets[c].offres[objets[c].vue].teinte }); reveiller(); await new Promise((f) => { setTimeout(f, 16); }); }
		charge = false;
	}
	/* La fiche courte : la marque, le nom, trois faits. Le prix, l'état et la capacité se lisent sur la vraie fiche. */
	function decrire(i) {
		const o = objets[i], feuilles = osc.ligne.feuilles;
		$('marque').textContent = o.marque; $('nom').textContent = o.nom;
		fiche.querySelector('dl').replaceChildren(...o.faits.map(([mot, valeur]) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('dt'), { textContent: mot }), Object.assign(document.createElement('dd'), { textContent: valeur })); return d; }));
		couleurs.replaceChildren(...(o.offres.length > 1 ? o.offres.map((k, n) => {
			const b = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: k.nom, ariaPressed: String(n === o.vue) });
			b.style.setProperty('--teinte-point', k.teinte);
			b.addEventListener('click', () => { if (o.vue === n) return; o.vue = n; bruits.jouer('appareil'); scene.colorer(i, k.teinte); [...couleurs.children].forEach((x, m) => x.setAttribute('aria-pressed', m === n)); viser(o); reveiller(); });
			return b;
		}) : []));
		coeur.dataset.coeur = o.id; CabFavoris.montrer(poste);
		/* Ce que l'aperçu reprend en attendant la fiche : le nom et la photo. */
		voir.querySelector('.cache').replaceChildren(Object.assign(document.createElement('h3'), { textContent: o.nom }), Object.assign(new Image(), { src: o.vignette, alt: '' }));
		viser(o);
		const [gauche, droite] = poste.querySelectorAll('.osc__fleche');
		gauche.hidden = !osc.rang; droite.hidden = osc.rang === feuilles.length - 1;
		if (!calme()) $('fiche').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
		dit.textContent = `${o.marque} ${o.nom}. ${o.faits.map((f) => f.join(' ')).join('. ')}`;
	}
	const viser = (o) => { voir.href = o.offres[o.vue].lien; };
	/* De près, l'objet a tout l'écran : les mots s'effacent, les gestes restent. */
	const dePres = () => { const oui = scene.pres > 1.2; $('pres').setAttribute('aria-pressed', oui); poste.classList.toggle('est-pres', oui); };
	function approcher(oui = scene.pres < 1.2) { scene.approcher(oui ? 1.75 : 1); dePres(); reveiller(); }

	/* --- Agir : chaque geste passe par ici, avec son bruit. --- */
	const toucher = () => { touche = performance.now(); joue = true; };
	function aller(dx, dy) {
		if (osc.etat === 'eveil') { demarrer(); return true; }
		toucher();
		const bouge = osc.aller(dx, dy);
		bruits.jouer(!bouge ? 'butee' : dx && osc.etat !== 'objet' ? 'rayon' : 'appareil');
		reveiller();
		return bouge;
	}
	function agir(quoi) {
		if (osc.etat === 'eveil') { demarrer(); return true; }
		toucher();
		const avantEtat = osc.etat, fait = osc[quoi]();
		if (osc.etat !== avantEtat) bruits.jouer(quoi === 'entrer' ? 'entrer' : 'sortir');
		reveiller();
		return fait;
	}
	/* Droit sur une case : celle du croisement s'ouvre, une autre y vient. Une réponse des réglages se prend du même geste. */
	function aLaCase(axe, n, ouvrir = true) {
		toucher();
		const { etat, cat } = osc, but = etat === 'menu' ? (axe === 'x' ? { cat: n } : { ligne: n }) : axe === 'x' ? { ligne: cat.lignes.indexOf(osc.voisines[n]) } : { feuille: n };
		const bouge = osc.viser(but);
		if (bouge) bruits.jouer(axe === 'x' ? 'rayon' : 'appareil');
		if (ouvrir && axe === 'y' && (!bouge || (etat === 'liste' && osc.feuille.choix))) agir('entrer');
		reveiller();
	}

	poste.addEventListener('click', (e) => {
		if (glisse) { e.preventDefault(); e.stopPropagation(); return; }
		const c = e.target.closest('.osc__case'), g = e.target.closest('[data-geste]')?.dataset.geste;
		if (c) { aLaCase(c.dataset.axe, Number(c.dataset.rang)); poste.focus({ preventScroll: true }); }
		else if (g === 'menu') agir('menu'); else if (g === 'pres') approcher(); else if (g) aller(g === 'apres' ? 1 : -1, 0);
	}, true);
	poste.addEventListener('keydown', (e) => {
		if (!scene || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
		const sens = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key], bouton = e.target !== poste && !e.target.closest('.osc__case');
		let fait = true;
		if (sens && osc.etat === 'objet' && sens[1]) approcher(sens[1] < 0);
		/* Au bout de la colonne du menu, une nouvelle pression revient à la page, qui défile ; tenue, la flèche s'arrête là. */
		else if (sens) fait = aller(...sens) || e.repeat || osc.etat !== 'menu';
		else if (['Enter', ' '].includes(e.key)) { if (bouton) return; if (osc.etat === 'objet') voir.click(); else agir('entrer'); }
		else if (['Escape', 'Backspace'].includes(e.key)) fait = agir('revenir');
		else if (['m', 'M', 'Home'].includes(e.key)) fait = agir('menu');
		else return;
		if (fait) e.preventDefault();
	});

	/* --- Glisser. De haut en bas au doigt, la page défile ; sur la colonne, c'est elle qui défile (osc__defile), puis la page une fois au bout. --- */
	const point = (e) => { const r = poste.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, doigts = new Map();
	const dansObjet = (p) => { const t = scene.tenu(); if (t) return p.x > t.x && p.x < t.x + t.l && p.y > t.y && p.y < t.y + t.h; return osc.etat === 'menu' && vueDe(osc.ligne, 'menu')[0] === 'rang' && (poste.classList.contains('est-debout') ? p.y > poste.clientHeight * .6 : p.x > poste.clientWidth * .5 && p.y > poste.clientHeight * .28); };
	poste.addEventListener('pointerdown', (e) => {
		glisse = false;
		if (!scene || e.button) return;
		const p = point(e);
		doigts.set(e.pointerId, p);
		if (doigts.size === 2 && osc.etat === 'objet') { const [a, b] = [...doigts.values()]; geste = { pince: Math.hypot(a.x - b.x, a.y - b.y), pres: scene.pres }; glisse = true; return; }
		if (geste || e.target.closest('.osc__menu, .osc__gestes, .osc__fleche')) return;
		geste = { id: e.pointerId, x: p.x, y: p.y, debut: p, sur: dansObjet(p), souris: e.pointerType === 'mouse', cible: e.target };
	});
	addEventListener('pointermove', (e) => {
		if (!scene || !doigts.has(e.pointerId)) return;
		const p = point(e);
		doigts.set(e.pointerId, p);
		if (geste?.pince) { if (doigts.size < 2) return; const [a, b] = [...doigts.values()]; scene.approcher(geste.pres * Math.hypot(a.x - b.x, a.y - b.y) / geste.pince); dePres(); reveiller(); return; }
		if (!geste || e.pointerId !== geste.id || osc.etat === 'eveil') return;
		if (!geste.mode) {
			const x = Math.abs(p.x - geste.debut.x), y = Math.abs(p.y - geste.debut.y);
			if (Math.max(x, y) < 6) return;
			glisse = true;
			geste.mode = geste.sur && osc.etat !== 'menu' ? 'tourne' : osc.etat === 'objet' ? 'passe' : x > y ? 'x' : geste.souris ? 'y' : 'page';
			if (geste.mode !== 'page') poste.setPointerCapture(geste.id);
		}
		const dx = p.x - geste.x, dy = p.y - geste.y;
		geste.x = p.x; geste.y = p.y; toucher();
		if (geste.mode === 'tourne') scene.tourner(dx, dy);
		else if (geste.mode === 'x' || geste.mode === 'y') { const n = croix.glisser(geste.mode, geste.mode === 'x' ? dx : dy); if (n !== geste.rang) { if (geste.rang !== undefined || n !== rangSur(geste.mode)) aLaCase(geste.mode, n, false); geste.rang = n; } }
		reveiller();
	});
	const rangSur = (axe) => (osc.etat === 'menu' ? (axe === 'x' ? osc.cats.indexOf(osc.cat) : osc.cat.lignes.indexOf(osc.ligne)) : axe === 'x' ? osc.voisines.indexOf(osc.ligne) : osc.rang);
	function finir(e) {
		doigts.delete(e.pointerId);
		if (geste?.pince) { if (!doigts.size) geste = null; return; }
		if (!geste || e.pointerId !== geste.id) return;
		const { mode, sur, debut, x, y, cible } = geste;
		geste = null;
		if (!scene) return;
		if (mode === 'tourne') scene.lacher();
		else if (mode === 'x' || mode === 'y') { const n = croix.elan(mode); croix.lacher(mode, n); if (n !== rangSur(mode)) aLaCase(mode, n, false); caler(); }
		else if (mode === 'passe' && Math.abs(x - debut.x) > 40) aller(x < debut.x ? 1 : -1, 0);
		else if (!mode && e.type === 'pointerup' && !cible.closest('button, a')) taper({ x, y }, sur);
		reveiller();
	}
	addEventListener('pointerup', finir);
	addEventListener('pointercancel', finir);
	/* Un toucher : l'objet s'ouvre, ou se regarde de près ; à côté, on revient d'un cran. */
	function taper(p, sur) {
		if (osc.etat === 'eveil') { demarrer(); return; }
		if (sur) { if (osc.etat === 'objet') approcher(); else agir('entrer'); return; }
		const c = croix.toucher(p.x, p.y);
		if (c) aLaCase(c.axe, c.rang); else if (osc.etat !== 'menu') agir('revenir');
	}
	/* La colonne, au doigt : un vrai défilement du navigateur, avec son élan et ses crans. Quand elle est au bout, la page prend la suite. */
	function caler() {
		const n = osc.etat === 'menu' ? osc.cat.lignes.length : osc.etat === 'liste' ? osc.ligne.feuilles.length : 0;
		defile.hidden = n < 2;
		defile.style.setProperty('--rang', `${croix.rang}px`); defile.style.setProperty('--n', n - 1);
		const y = Math.round(rangSur('y') * croix.rang);
		if (n > 1 && !defile.touche && Math.abs(defile.scrollTop - y) > 1) { defile.vise = y; defile.scrollTop = y; }
	}
	let pause = 0;
	defile.addEventListener('scroll', () => {
		if (!scene || (defile.vise !== undefined && Math.abs(defile.scrollTop - defile.vise) < 2)) { defile.vise = undefined; return; }
		defile.touche = true; toucher();
		const y = defile.scrollTop / croix.rang, n = Math.round(y);
		croix.caler(y);
		if (n !== rangSur('y')) { aLaCase('y', n, false); croix.caler(y); }
		clearTimeout(pause); pause = setTimeout(() => { defile.touche = false; croix.lacher('y', rangSur('y')); caler(); reveiller(); }, 140);
		reveiller();
	}, { passive: true });

	/* --- Le temps : une image seulement quand quelque chose bouge, et rien hors de l'écran. --- */
	const doux = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
	/* Le démarrage. À chaque arrivée, même en revenant d'une fiche, l'écran montre sa matière en lettres et attend qu'on le touche, puis joue son ouverture (eveil.js) ; un autre geste la passe (Clément, 29/12/2026, 20 h 29 : « on doit avoir le fond ASCII directement »). Le menu se rouvre là où on l'avait laissé. */
	function eveiller(t) {
		if (!ouverture) { const s = (t - debut) / 1000; vagues?.lever(doux(s / .7 * 1.15 - .12)); if (s >= .7) eveilFini(); return; }
		if (ouverture.parti && !eclat && t - debut > ouverture.eclat * 1000) { eclat = true; bruits.jouer('signe'); }
		if (!ouverture.montrer(t)) eveilFini();
	}
	function demarrer() {
		if (!ouverture || ouverture.parti || calme()) { eveilFini(); return; }
		ouverture.partir(); debut = performance.now(); bruits.jouer('allumer'); reveiller();
	}
	function eveilFini() {
		vagues?.lever(1); if (ouverture) { ouverture.finir(); ouverture = null; } else eveil.remove(); osc.eveiller(); reveiller();
	}
	function battre(t) {
		image = 0;
		if (!scene || !visible) return;
		const dt = Math.min(.05, (t - avant) / 1000);
		avant = t;
		if (ouverture || osc.etat === 'eveil') { debut ||= t; if (calme()) eveilFini(); else eveiller(t); }
		if (manette.la && vu) manette.lire(t, dt);
		const croise = croix.vivre(dt), bouge = scene.vivre(dt) || croise;
		/* Le fond ondule trente fois par seconde. Personne ne touche à rien : il ralentit, puis tout dort. */
		const vif = !calme() && t - touche < REPOS;
		allure += ((vif ? 1 : 0) - allure) * Math.min(1, dt * 1.2);
		if (vagues && t - peint > 30) { coule = vagues.vivre(calme() ? 1 : Math.min(.1, (t - peint) / 1000), calme() ? 0 : allure); peint = t; }
		if (bouge || vif || coule || (allure > .02 && !calme()) || ouverture || osc.etat === 'eveil' || manette.la) image = requestAnimationFrame(battre);
	}
	/* La manette vient en dernier : avant elle, l'écran se monte encore, et rien ne bat. */
	function reveiller() { if (!image && visible && scene && manette) { avant = performance.now() - 16; image = requestAnimationFrame(battre); } }

	new IntersectionObserver(([v]) => {
		visible = v.isIntersecting; vu = v.intersectionRatio > .45;
		/* Sorti de l'écran : on le retrouvera au menu, au même endroit. */
		if (!visible && scene && osc.etat !== 'eveil') osc.menu();
		if (vu) touche = performance.now();
		reveiller();
	}, { threshold: [0, .46] }).observe(boite);
	new IntersectionObserver(([v], moi) => {
		if (!v.isIntersecting) return;
		moi.disconnect();
		const pret = () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 200)))(() => monter().catch((e) => { console.warn('OSC', e); renoncer(); }), { timeout: 1500 });
		if (document.readyState === 'complete') pret(); else addEventListener('load', pret, { once: true });
	}, { rootMargin: '2000px 0px' }).observe(etagere);
	/* Pour les essais : les pièces, et l'horloge à la main. */
	etagere.essai = { get osc() { return osc; }, get scene() { return scene; }, get croix() { return croix; }, get vagues() { return vagues; }, get dort() { return !image; }, avancer(s) { for (let t = 0; t < s; t += 1 / 60) { croix.vivre(1 / 60); scene.vivre(1 / 60); } } };
});
