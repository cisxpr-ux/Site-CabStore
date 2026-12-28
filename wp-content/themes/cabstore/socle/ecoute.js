/*
 * Le micro, si le navigateur sait écouter ; sinon window.CabEcoute n'existe pas, et personne n'en montre un. Le navigateur peut envoyer la voix à son éditeur : on ne l'allume qu'au doigt.
 *   CabEcoute(saisie, bouton, { fini, mot })   on parle, les mots s'écrivent dans la saisie, à la suite de ceux qui y sont, et la saisie prévient (« input ») à chaque mot.
 *   fini(texte) quand la voix s'arrête ; mot(phrase) si elle ne marche pas. Toucher encore le bouton l'arrête.
 */
(() => {
	const Ecoute = window.SpeechRecognition ?? window.webkitSpeechRecognition;
	if (!Ecoute) return;
	const REFUS = { 'not-allowed': 'Le micro est fermé pour ce site.', 'service-not-allowed': 'Le micro ne marche pas ici. Prenez celui du clavier.', network: 'Pas de connexion. Écrivez, ou réessayez.' };
	window.CabEcoute = (saisie, bouton, { fini = () => {}, mot = () => {} } = {}) => {
		if (bouton.ecoute) { bouton.ecoute.stop(); return; }
		const e = bouton.ecoute = new Ecoute(), avant = saisie.value.trim();
		e.lang = 'fr-FR'; e.interimResults = true;
		bouton.setAttribute('aria-pressed', true);
		let dit = '';
		e.onresult = (x) => { dit = [...x.results].map((r) => r[0].transcript).join(''); saisie.value = [avant, dit].filter(Boolean).join(' '); saisie.dispatchEvent(new Event('input')); };
		e.onerror = (x) => { if (x.error !== 'aborted') mot(REFUS[x.error] ?? 'Je n\'ai pas entendu. Réessayez, ou écrivez.'); };
		e.onend = () => { bouton.ecoute = null; bouton.setAttribute('aria-pressed', false); if (dit) fini(saisie.value); };
		e.start();
	};
})();
