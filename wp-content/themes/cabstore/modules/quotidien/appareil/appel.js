/*
 * Le téléphone simple (Clément, 27/12/2026, d'après ses trois captures) : le numéro de la boutique se tape tout seul, le bouton vert appelle, le rouge raccroche. Rien n'appelle pour de vrai.
 * data-etat : repos (le clavier), sonne (« Appel… »), ligne (le temps passe) ; data-clavier-ouvert : le clavier pendant l'appel.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.appel = async (zone) => {
	const tel = zone.querySelector('.appel'), NUMERO = tel.dataset.numero.slice(0, 10), CHIFFRES = 10, SONNE = 2400;
	const composer = tel.querySelector('.appel__composer'), ligne = tel.querySelector('.appel__ligne'), heure = tel.querySelector('time'), temps = tel.querySelector('[role=timer]'), tapes = tel.querySelector('.appel__tapes');
	const geste = (cle) => tel.querySelector(`[data-geste=${cle}]`), touche = (signe) => composer.querySelector(`[data-touche="${signe}"]`), calme = matchMedia('(prefers-reduced-motion: reduce)');
	const clavier = geste('clavier'), prises = [...tel.querySelectorAll('[aria-pressed]')];
	/* seul : le numéro se tape encore tout seul ; le premier geste du visiteur l'arrête. */
	let saisi = '', seul = true, vu = false, suite = 0, horloge = 0;

	const ecrire = (chiffres) => { saisi = chiffres.slice(0, CHIFFRES); tel.querySelectorAll('[data-numero-ecrit]').forEach((e) => { e.textContent = saisi.replace(/..(?=.)/g, '$& '); }); };
	const allumer = (bouton) => { if (!calme.matches) bouton.animate({ backgroundColor: ['rgb(0 0 0 / .14)', 'rgb(0 0 0 / 0)'] }, { duration: 380, easing: 'ease-out' }); };
	const donnerHeure = () => { heure.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
	function taperSeul() {
		if (calme.matches) ecrire(NUMERO);
		if (saisi.length >= NUMERO.length) { seul = false; return; }
		allumer(touche(NUMERO[saisi.length]));
		ecrire(NUMERO.slice(0, saisi.length + 1));
		suite = setTimeout(taperSeul, 190);
	}
	const reprendreLaMain = () => { if (seul) { seul = false; clearTimeout(suite); } };

	function ouvrirClavier(oui) {
		tel.toggleAttribute('data-clavier-ouvert', oui);
		clavier.setAttribute('aria-expanded', oui);
		clavier.setAttribute('aria-label', oui ? 'Masquer le clavier' : 'Clavier');
		clavier.lastElementChild.textContent = oui ? 'Masquer' : 'Clavier';
		tapes.textContent = '';
	}
	/* L'écran change : au clavier, le focus suit sur le bouton rond, jamais perdu. */
	function passer(etat) {
		const ici = tel.contains(document.activeElement), repos = etat === 'repos', change = ligne.hidden !== repos;
		tel.dataset.etat = etat;
		composer.hidden = !repos; ligne.hidden = repos;
		['attente', 'muet'].forEach((cle) => { geste(cle).disabled = etat !== 'ligne'; });
		if (change && ici) geste(repos ? 'appeler' : 'raccrocher').focus({ preventScroll: true });
	}
	function compter(s) {
		if (s === 1) passer('ligne');
		temps.textContent = [s / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');
		suite = setTimeout(compter, 1000, s + 1);
	}
	function appeler() {
		if (tel.dataset.etat !== 'repos') return;
		clearTimeout(suite);
		if (seul || !saisi) ecrire(NUMERO);
		seul = false;
		temps.textContent = 'Appel…';
		passer('sonne');
		suite = setTimeout(compter, SONNE, 1);
	}
	function raccrocher() {
		clearTimeout(suite);
		ouvrirClavier(false);
		prises.forEach((b) => b.setAttribute('aria-pressed', false));
		passer('repos');
	}

	tel.addEventListener('click', (e) => {
		const b = e.target.closest('button');
		if (!b) return;
		const signe = b.dataset.touche, cle = b.dataset.geste;
		if (signe) {
			allumer(b);
			if (ligne.contains(b)) { tapes.textContent = (tapes.textContent + signe).slice(-CHIFFRES); return; }
			reprendreLaMain();
			ecrire(saisi + signe);
		} else if (cle === 'effacer') { reprendreLaMain(); ecrire(saisi.slice(0, -1)); }
		else if (cle === 'appeler') appeler();
		else if (cle === 'raccrocher') raccrocher();
		else if (cle === 'clavier') ouvrirClavier(!tel.hasAttribute('data-clavier-ouvert'));
		else b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
	});
	donnerHeure();
	return {
		vivre(oui) {
			if (oui === vu) return;
			vu = oui;
			clearTimeout(suite); clearInterval(horloge);
			if (oui) { donnerHeure(); horloge = setInterval(donnerHeure, 10000); if (seul) taperSeul(); } else if (tel.dataset.etat !== 'repos') raccrocher();
		},
		agir: appeler,
	};
};
