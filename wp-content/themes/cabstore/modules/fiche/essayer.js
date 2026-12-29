/*
 * Essayer un contrôle soi-même, dans l'écran du téléphone 3D (Clément, 29/12/2026, 1 h 53 : « l'immersion, elle est directement dans le téléphone »). Le téléphone se met droit, de face ; ses écrans sont de vrais boutons, posés pile sur le verre.
 *   const e = CabEssai(scene, { marque, haut })      haut : ce qui perce l'écran, 'ilot', 'encoche' ou 'trou'
 *   e.jouer('tactile' | 'code' | 'compte')           commence ; e.quitter() rend le téléphone
 *   e.placer([x, y, l, h], pose)                     où est l'écran dans la scène ; pose : il ne bouge plus
 *   e.surPrise = () => …                             le client y a touché ; e.surJeu = (nom) => … : un essai en a ouvert un autre
 * Les écrans Android viennent des captures de Clément. Le compte est inventé, rien n'est demandé, rien n'est gardé. Un anneau montre où toucher ; la légende, au-dessus, dit l'étape.
 */
window.CabEssai = (scene, { marque = '', haut = 'trou' } = {}) => {
	const pomme = marque === 'Apple', NOM = 'Cab te montre', ADRESSE = 'cab@exemple.fr';
	const creer = (balise, classe = '', ...dedans) => { const e = document.createElement(balise); if (classe) e.className = classe; if (balise === 'button') e.type = 'button'; e.append(...dedans); return e; };
	const dessin = (traits) => { const i = document.createElement('i'); i.setAttribute('aria-hidden', 'true'); i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${traits}</svg>`; return i; };
	const D = {
		retour: '<path d="M15 5l-7 7 7 7"/>', suite: '<path d="M9.500 6.500L15 12l-5.500 5.500"/>', plus: '<path d="M12 5.500v13M5.500 12h13"/>', croix: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', coche: '<path d="M6 12.500l4 4 8-9"/>', effacer: '<path d="M9 6h10v12H9l-5-6zM12.500 10l4 4M16.500 10l-4 4"/>',
		gerer: '<circle cx="9.500" cy="8" r="3.200"/><path d="M3.500 18.500c.500-3.200 2.800-5 6-5 .800 0 1.500.100 2.200.300"/><circle cx="17" cy="16.500" r="2.200"/><path d="M17 12.600v1.200M17 19.200v1.200M13.600 14.600l1 .600M19.400 17.800l1 .600M20.400 14.600l-1 .600M14.600 17.800l-1 .600"/>',
		personne: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 19c.700-3.800 3.300-6 7-6s6.300 2.200 7 6"/>', cle: '<circle cx="8" cy="14.500" r="3.500"/><path d="M10.600 12l7-7M15 7.600l2.600 2.600"/>', nuage: '<path d="M7.500 18a4 4 0 0 1-.400-8 5 5 0 0 1 9.600 1.100A3.500 3.500 0 0 1 16.500 18z"/>',
		taches: '<path d="M7 6v12M12 6v12M17 6v12"/>', maison: '<rect x="6" y="6" width="12" height="12" rx="4"/>',
	};
	const ecran = creer('div', `essai essai--${haut} ${pomme ? 'est-pomme' : 'est-robot'}`), vue = creer('div', 'essai__vue'), dit = creer('p', 'essai__dit'), encore = creer('button', 'essai__encore', dessin('<path d="M5 9a7.500 7.500 0 1 1-.700 5M5 4.500V9h4.500"/>'));
	dit.setAttribute('role', 'status'); encore.setAttribute('aria-label', 'Recommencer'); ecran.append(vue); if (!pomme) ecran.append(barre()); scene.append(dit, ecran, encore); ecran.inert = true; encore.hidden = dit.hidden = true;
	let joue = '', pose = false;
	const api = { surPrise: () => {}, surJeu: () => {} };
	function barre() { const b = creer('div', 'essai__barre', dessin(D.taches), dessin(D.maison), dessin(D.retour)); b.setAttribute('aria-hidden', 'true'); return b; }
	/** La légende : le rang de l'étape, puis le geste, sur une ligne. */
	const dire = (geste, rang = '') => { dit.replaceChildren(...(rang ? [creer('span', '', rang)] : []), creer('strong', '', geste)); };
	const montrer = (contenu, sens = '') => { contenu.classList.add('essai__page'); if (sens) contenu.dataset.sens = sens; const garde = vue.contains(document.activeElement); vue.replaceChildren(contenu); if (garde) contenu.querySelector('.est-cible, button')?.focus({ preventScroll: true }); };
	/** Un bouton de l'écran ; cible : c'est là qu'on touche. Ailleurs, la cible se rappelle. */
	const touche = (classe, faire, ...dedans) => { const b = creer('button', classe, ...dedans); b.addEventListener('click', faire ?? rappeler); return b; };
	const rappeler = () => { const c = vue.querySelector('.est-cible'); if (c) { c.classList.remove('se-rappelle'); void c.offsetWidth; c.classList.add('se-rappelle'); } };
	const deux = (a, b) => creer('span', 'essai__deux', creer('strong', '', a), creer('small', '', b));

	/* === Le tactile : on peint tout l'écran du doigt. === */
	function tactile() {
		const L = 6, H = 12, grille = creer('div', 'essai__grille'); let reste = L * H, tenu = false;
		grille.setAttribute('aria-hidden', 'true');
		for (let i = 0; i < L * H; i += 1) grille.append(creer('i'));
		const peindre = (e) => {
			const c = document.elementFromPoint(e.clientX, e.clientY); if (c?.parentElement !== grille || c.classList.contains('est-peint')) return;
			c.classList.add('est-peint'); reste -= 1;
			if (!reste) { dire('Tout l\'écran répond'); grille.classList.add('est-fini'); } else if (reste < L * H - 3) dire(`Encore ${reste} ${reste > 1 ? 'cases' : 'case'}`);
		};
		grille.addEventListener('pointerdown', (e) => { tenu = true; e.target.releasePointerCapture?.(e.pointerId); peindre(e); });
		grille.addEventListener('pointermove', (e) => { if (tenu || e.pointerType === 'mouse') peindre(e); });
		for (const fin of ['pointerup', 'pointercancel', 'pointerleave']) grille.addEventListener(fin, () => { tenu = false; });
		montrer(grille); dire('Passez le doigt partout');
	}

	/* === Le code : 1 2 3 4 l'ouvre, un autre le secoue. === */
	const BON = '1234', LETTRES = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'];
	function code() {
		let saisi = '';
		const points = creer('div', 'essai__points', ...Array.from(BON, () => creer('i'))), clavier = creer('div', 'essai__clavier'), page = creer('div', 'essai__code', creer('strong', 'essai__titre', pomme ? 'Saisissez le code' : 'Entrez le code'), points, clavier);
		points.setAttribute('aria-hidden', 'true');
		const lire = () => [...points.children].forEach((p, i) => p.classList.toggle('est-plein', i < saisi.length));
		const taper = (n) => {
			if (saisi.length === BON.length) return; saisi += n; lire(); if (saisi.length < BON.length) return;
			if (saisi === BON) { setTimeout(ouvert, 260); return; }
			points.classList.add('est-faux'); dire('Ce n\'est pas le bon : 1 2 3 4'); setTimeout(() => { points.classList.remove('est-faux'); saisi = ''; lire(); }, 520);
		};
		for (let n = 1; n <= 9; n += 1) clavier.append(touche('essai__chiffre', () => taper(String(n)), creer('b', '', String(n)), creer('small', '', LETTRES[n - 1])));
		const efface = touche('essai__chiffre essai__chiffre--nu', () => { if (saisi.length < BON.length) { saisi = saisi.slice(0, -1); lire(); } }, dessin(D.effacer)); efface.setAttribute('aria-label', 'Effacer');
		clavier.append(creer('span'), touche('essai__chiffre', () => taper('0'), creer('b', '', '0')), efface);
		page.addEventListener('keydown', (e) => { if (/^\d$/.test(e.key)) taper(e.key); if (e.key === 'Backspace') efface.click(); });
		montrer(page); dire('Tapez le code 1 2 3 4');
	}
	const fini = (titre, phrase, bouton, faire) => creer('div', 'essai__fini', creer('span', 'essai__rond', dessin(D.coche)), creer('strong', 'essai__titre', titre), creer('small', '', phrase), touche('essai__bouton', faire, bouton));
	function ouvert() { montrer(fini('Déverrouillé', 'Le code fonctionne.', 'Voir le compte', () => { joue = 'compte'; compte(); api.surJeu(joue); })); dire('Le code fonctionne'); }

	/* === Retirer son compte avant de vendre : trois gestes. === */
	const ligne = (icone, texte, faire = null, cible = false, ...bout) => touche(`essai__ligne${cible ? ' est-cible' : ''}`, faire, dessin(D[icone]), typeof texte === 'string' ? creer('span', '', texte) : texte, ...bout);
	const tete = (titre, faire) => { const r = touche('essai__retour', faire, dessin(D.retour)); r.setAttribute('aria-label', 'Retour'); return creer('header', 'essai__tete', r, creer('strong', '', titre)); };
	const portrait = () => { const p = creer('span', 'essai__portrait', 'C'); p.setAttribute('aria-hidden', 'true'); return p; };
	const confirmer = (page, titre, phrase, oui, faire) => { const boite = creer('div', 'essai__question', creer('strong', '', titre), creer('small', '', phrase), creer('div', 'essai__choix', touche('', () => { boite.remove(); page.classList.remove('est-voile'); compte(); }, 'Annuler'), touche('est-cible est-grave', faire, oui))); page.querySelectorAll('.est-cible').forEach((c) => c.classList.remove('est-cible')); page.classList.add('est-voile'); page.append(boite); if (vue.contains(document.activeElement)) boite.querySelector('.est-cible').focus({ preventScroll: true }); dire(`Touchez « ${oui} »`, '3 sur 3'); };
	const parti = () => { montrer(fini('Aucun compte', 'Le prochain part de zéro.', 'Recommencer', () => compte()), 'avance'); dire('Fait, aucun compte ne reste'); };
	const compte = (sens = '') => (pomme ? comptePomme : compteRobot)(typeof sens === 'string' ? sens : '');

	function compteRobot(sens) {
		montrer(creer('div', 'essai__liste', creer('div', 'essai__carte essai__carte--soi', portrait(), deux(NOM, ADRESSE)), creer('div', 'essai__carte', ligne('plus', 'Ajouter un compte'), ligne('gerer', 'Gérer les comptes', () => { page(); }, true))), sens);
		dire('Touchez « Gérer les comptes »', '1 sur 3');
		function page() {
			const p = creer('div', 'essai__liste', tete('Google', () => compteRobot('recule')), creer('div', 'essai__soi', portrait(), deux(ADRESSE, 'Google')), creer('div', 'essai__carte', touche('essai__ligne essai__ligne--nue', null, deux('Synchronisation', 'Activée')), touche('essai__ligne essai__ligne--nue', null, deux('Compte Google', 'Sécurité, informations'))));
			p.append(touche('essai__bouton est-cible', () => confirmer(p, 'Supprimer le compte ?', 'Vos données restent en ligne.', 'Supprimer', parti), 'Supprimer le compte')); montrer(p, 'avance'); dire('Touchez « Supprimer le compte »', '2 sur 3');
		}
	}
	function comptePomme(sens) {
		montrer(creer('div', 'essai__liste', creer('strong', 'essai__grand', 'Réglages'), creer('div', 'essai__carte', touche('essai__ligne essai__ligne--soi est-cible', () => { page(); }, portrait(), deux(NOM, 'Compte Apple'), dessin(D.suite))), creer('div', 'essai__carte', ligne('nuage', 'iCloud', null, false, dessin(D.suite)), ligne('cle', 'Mots de passe', null, false, dessin(D.suite)))), sens);
		dire('Touchez votre nom', '1 sur 3');
		function page() {
			const p = creer('div', 'essai__liste', tete('Compte Apple', () => comptePomme('recule')), creer('div', 'essai__soi essai__soi--droit', portrait(), deux(NOM, ADRESSE)), creer('div', 'essai__carte', ligne('personne', 'Informations', null, false, dessin(D.suite)), ligne('nuage', 'iCloud', null, false, dessin(D.suite))));
			p.append(creer('div', 'essai__carte', touche('essai__ligne essai__ligne--seule est-cible est-grave', () => confirmer(p, 'Se déconnecter ?', 'Mot de passe demandé.', 'Déconnecter', parti), 'Se déconnecter'))); montrer(p, 'avance'); dire('Touchez « Se déconnecter »', '2 sur 3');
		}
	}

	const JEUX = { tactile, code, compte };
	/* Un appui dans l'écran : c'est le client qui mène, plus la visite. */
	ecran.addEventListener('pointerdown', (e) => { e.stopPropagation(); api.surPrise(); }); ecran.addEventListener('click', () => api.surPrise());
	encore.addEventListener('click', () => { api.surPrise(); JEUX[joue]?.(); });
	const voir = () => { const la = Boolean(joue) && pose; ecran.classList.toggle('est-la', la); ecran.inert = !la; dit.hidden = encore.hidden = !joue; };
	return Object.assign(api, {
		jouer(nom) { if (joue !== nom) { joue = nom; JEUX[nom](); } voir(); }, reprendre(nom) { joue = nom; JEUX[nom](); voir(); }, quitter() { joue = ''; voir(); },
		placer([x, y, l, h], fixe) { if (pose !== fixe) { pose = fixe; voir(); } if (fixe) Object.assign(ecran.style, { left: `${x}px`, top: `${y}px`, width: `${l}px`, height: `${h}px` }); },
	});
};
