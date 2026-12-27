/*
 * Le téléphone Android (Clément, 27/12/2026, d'après ses trois captures) : le numéro de la boutique se tape tout seul, le bouton vert appelle, le rouge raccroche.
 * Le numéro de la boutique, appelé pour de vrai (Clément, 27/12/2026, 13 h 48). Sur un ordinateur : l'appel se joue à l'écran et propose WhatsApp. Sur un Android : WhatsApp s'ouvre ; s'il n'y est pas, rien ne se passe, et le téléphone appelle. Sur un iPhone, qui afficherait une erreur sans WhatsApp : l'appel, et WhatsApp à côté.
 * data-etat : repos (le clavier), sonne, ligne (le temps passe), fini ; data-clavier-ouvert : le clavier pendant l'appel. « Ajouter » met l'appel en attente et rend le clavier ; la bande verte y ramène.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.appel = async (zone) => {
	const tel = zone.querySelector('.appel'), { nom: NOM, numero: NUMERO } = tel.dataset, CHIFFRES = 10, SONNE = 2400;
	const composer = tel.querySelector('.appel__composer'), ligne = tel.querySelector('.appel__ligne'), heure = tel.querySelector('time'), tapes = tel.querySelector('.appel__tapes'), fiche = tel.querySelector('.appel__fiche'), qui = tel.querySelector('[data-qui]'), ou = tel.querySelector('[data-ou]'), whatsapp = tel.querySelector('[data-whatsapp]');
	const geste = (cle) => tel.querySelector(`[data-geste=${cle}]`), touche = (signe) => composer.querySelector(`[data-touche="${signe}"]`), calme = matchMedia('(prefers-reduced-motion: reduce)'), mobile = matchMedia('(pointer: coarse) and (max-device-width: 600px)');
	const clavier = geste('clavier'), reprendre = geste('reprendre'), attente = geste('attente'), prises = [...tel.querySelectorAll('[aria-pressed]')];
	const espacer = (n) => n.replace(/..(?=.)/g, '$& '), poser = (b, oui) => b.setAttribute('aria-pressed', oui);
	/* seul : le numéro se tape encore tout seul ; le premier geste du visiteur l'arrête. debut : quand l'appel a été pris ; appele : le numéro en ligne. */
	let saisi = '', seul = true, vu = false, suite = 0, horloge = 0, duree = 0, appele = '', chrono = 0;

	function ecrire(chiffres) {
		saisi = chiffres.slice(0, CHIFFRES);
		tel.querySelector('[data-numero-ecrit]').textContent = espacer(saisi);
		const connue = saisi.length > 1 && NUMERO.startsWith(saisi);
		fiche.classList.toggle('est-connue', connue); fiche.tabIndex = connue ? 0 : -1;
		geste('effacer').style.opacity = saisi ? '' : 0;
	}
	const allumer = (bouton) => { if (!calme.matches) bouton.animate({ backgroundColor: ['rgb(0 0 0 / .14)', 'rgb(0 0 0 / 0)'] }, { duration: 380, easing: 'ease-out' }); };
	const donnerHeure = () => { heure.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
	const dire = (mot) => tel.querySelectorAll('[data-temps]').forEach((e) => { e.textContent = mot; });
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
	/* L'écran change : l'appel s'ouvre en rond depuis le bouton vert, et s'y referme. Au clavier, le focus suit, jamais perdu. */
	function montrer(appel) {
		if (ligne.hidden !== appel) return;
		const ici = tel.contains(document.activeElement), bord = ['circle(0% at 50% 82%)', 'circle(125% at 50% 82%)'];
		const finir = () => { ligne.hidden = !appel; composer.hidden = appel; };
		ligne.hidden = composer.hidden = false;
		if (ici) geste(appel ? 'raccrocher' : 'appeler').focus({ preventScroll: true });
		if (calme.matches) { finir(); return; }
		ligne.getAnimations().forEach((a) => a.cancel());
		ligne.animate({ clipPath: appel ? bord : bord.toReversed() }, { duration: appel ? 520 : 380, easing: 'cubic-bezier(.3, .7, .2, 1)' }).finished.then(finir, () => {});
	}
	function passer(etat) {
		tel.dataset.etat = etat;
		['attente', 'muet', 'ajouter'].forEach((cle) => { geste(cle).disabled = etat !== 'ligne'; });
	}
	const enAttente = () => attente.getAttribute('aria-pressed') === 'true';
	function compter() {
		if (tel.dataset.etat === 'sonne') passer('ligne');
		if (!enAttente()) duree += 1;
		dire(enAttente() ? 'En attente' : [duree / 60, duree % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'));
		chrono = setTimeout(compter, 1000);
	}
	function appeler() {
		if (tel.dataset.etat === 'fini') return;
		if (tel.dataset.etat !== 'repos') { revenir(); return; }
		clearTimeout(suite);
		if (seul || !saisi) ecrire(NUMERO);
		seul = false; appele = saisi; duree = 0;
		const boutique = appele === NUMERO;
		qui.textContent = boutique ? NOM : espacer(appele); ou.textContent = boutique ? espacer(NUMERO) : 'France';
		dire('Appel en cours');
		passer('sonne');
		montrer(true);
		if (whatsapp) whatsapp.hidden = !boutique;
		if (boutique && mobile.matches) {
			const telephoner = () => { location.href = `tel:+33${NUMERO.slice(1)}`; };
			if (whatsapp && /Android/.test(navigator.userAgent)) { location.href = `whatsapp://send?phone=${whatsapp.dataset.whatsapp}`; setTimeout(() => { if (!document.hidden && document.hasFocus()) telephoner(); }, 1400); } else telephoner();
		}
		chrono = setTimeout(compter, SONNE);
	}
	/* Un second appel : le premier attend, le clavier revient sous la bande verte. */
	function ajouter() { poser(attente, true); dire('En attente'); reprendre.hidden = false; ouvrirClavier(false); ecrire(''); tel.dataset.etat = 'ligne'; montrer(false); }
	function revenir() { poser(attente, false); reprendre.hidden = true; montrer(true); }
	function reposer() {
		clearTimeout(chrono);
		ouvrirClavier(false);
		prises.forEach((b) => poser(b, false));
		reprendre.hidden = true;
		passer('repos');
		ecrire(appele || saisi);
		montrer(false);
	}
	function raccrocher() { clearTimeout(chrono); ouvrirClavier(false); passer('fini'); dire('Appel terminé'); chrono = setTimeout(reposer, calme.matches ? 0 : 900); }

	tel.addEventListener('click', (e) => {
		const b = e.target.closest('button');
		if (!b) return;
		const signe = b.dataset.touche, cle = b.dataset.geste;
		if (signe) {
			allumer(b);
			if (ligne.contains(b)) { tapes.textContent = (tapes.textContent + signe).slice(-CHIFFRES); return; }
			reprendreLaMain();
			ecrire(saisi + signe);
			return;
		}
		if (cle === 'effacer') { reprendreLaMain(); ecrire(saisi.slice(0, -1)); }
		else if (cle === 'fiche') { reprendreLaMain(); ecrire(NUMERO); }
		else if (cle === 'appeler') appeler();
		else if (cle === 'raccrocher') raccrocher();
		else if (cle === 'reprendre') revenir();
		else if (cle === 'ajouter') ajouter();
		else if (cle === 'clavier') ouvrirClavier(!tel.hasAttribute('data-clavier-ouvert'));
		else { poser(b, b.getAttribute('aria-pressed') !== 'true'); if (b === attente) { clearTimeout(chrono); duree -= enAttente() ? 0 : 1; compter(); } }
	});
	/* Rester appuyé sur l'effaceur vide tout ; les chiffres du clavier de l'ordinateur composent aussi. */
	let long = 0;
	geste('effacer').addEventListener('pointerdown', () => { long = setTimeout(() => { reprendreLaMain(); ecrire(''); }, 550); });
	for (const quoi of ['pointerup', 'pointerleave', 'pointercancel']) geste('effacer').addEventListener(quoi, () => clearTimeout(long));
	tel.addEventListener('keydown', (e) => {
		if (/^[\d*#]$/.test(e.key)) (composer.hidden ? ligne : composer).querySelector(`[data-touche="${e.key}"]`).click();
		else if (e.key === 'Backspace' && !composer.hidden) geste('effacer').click();
	});
	/* La charge de l'appareil du visiteur, quand son navigateur la donne. */
	navigator.getBattery?.().then((pile) => {
		const lire = () => { tel.querySelector('[data-charge]').textContent = `${Math.round(pile.level * 100)} %`; tel.style.setProperty('--charge', pile.level); };
		lire(); pile.addEventListener('levelchange', lire);
	}).catch(() => {});
	ecrire(''); passer('repos'); donnerHeure();
	return {
		vivre(oui) {
			if (oui === vu) return;
			vu = oui;
			clearTimeout(suite); clearInterval(horloge);
			if (oui) { donnerHeure(); horloge = setInterval(donnerHeure, 10000); if (seul) taperSeul(); } else if (tel.dataset.etat !== 'repos') reposer();
		},
		agir: appeler,
	};
};
