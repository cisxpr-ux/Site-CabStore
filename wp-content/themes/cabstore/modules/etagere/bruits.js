/*
 * Les bruits du menu : fabriqués par nous, note par note, dans l'esprit des vieilles consoles de salon (Clément, 26/12/2026, 22 h 18). Aucun son d'une marque.
 *   const b = CabBruits();   b.jouer('rayon' | 'appareil' | 'entrer' | 'sortir' | 'butee' | 'choisir' | 'allumer' | 'signe')   rien tant que le visiteur n'a rien touché : le navigateur l'interdit
 *   b.coupe                  vrai : muet ; retenu d'une visite à l'autre
 */
window.CabBruits = () => {
	let audio = null, sortie = null, coupe = false;
	try { coupe = localStorage.cabBruits === 'non'; } catch { /* sans mémoire : on entend */ }
	function ouvrir() {
		if (audio) return;
		audio = new AudioContext();
		sortie = audio.createGain(); sortie.gain.value = .5;
		/* Une petite salle : un écho court et sourd, qui donne de l'air aux notes. */
		const echo = audio.createDelay(.5), retour = audio.createGain(), sourd = audio.createBiquadFilter(), part = audio.createGain();
		echo.delayTime.value = .11; retour.gain.value = .32; sourd.type = 'lowpass'; sourd.frequency.value = 2100; part.gain.value = .3;
		sortie.connect(audio.destination); sortie.connect(echo); echo.connect(sourd); sourd.connect(retour); retour.connect(echo); sourd.connect(part); part.connect(audio.destination);
	}
	/* Une note : sa hauteur (et celle où elle glisse), son début, sa durée, sa force ; attaque : le temps qu'elle met à venir. */
	function note(f, { vers = f, a = 0, duree = .1, force = .2, attaque = .003, forme = 'sine' } = {}) {
		const t = audio.currentTime + a, o = audio.createOscillator(), g = audio.createGain();
		o.type = forme; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(vers, t + duree);
		g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(force, t + attaque); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
		o.connect(g).connect(sortie); o.start(t); o.stop(t + duree + .02);
	}
	/* Le « t » d'un tic : un souffle de quelques millièmes de seconde. */
	function souffle(f, duree, force) {
		const n = Math.ceil(audio.sampleRate * duree), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0), s = audio.createBufferSource(), q = audio.createBiquadFilter(), g = audio.createGain();
		for (let i = 0; i < n; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
		q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.4; g.gain.value = force;
		s.buffer = b; s.connect(q).connect(g).connect(sortie); s.start();
	}
	const BRUITS = {
		rayon() { souffle(3200, .018, .34); note(988, { vers: 1175, duree: .085, force: .13 }); note(1976, { duree: .05, force: .035 }); },
		appareil() { souffle(4300, .012, .24); note(1319, { duree: .055, force: .085 }); },
		entrer() { souffle(2400, .03, .2); [392, 587, 880, 1175].forEach((f, i) => note(f, { a: i * .05, duree: .75 - i * .06, force: .085, attaque: .02 })); note(98, { vers: 196, duree: .6, force: .12, attaque: .05 }); },
		sortir() { souffle(1800, .03, .16); [880, 587, 392].forEach((f, i) => note(f, { a: i * .055, duree: .42, force: .075, attaque: .012 })); },
		/* Au bout d'un axe : un coup sourd, sans note. */
		butee() { note(110, { vers: 82, duree: .09, force: .11, attaque: .002 }); },
		choisir() { souffle(3600, .014, .2); note(880, { duree: .12, force: .08 }); note(1319, { a: .07, duree: .3, force: .075, attaque: .006 }); },
		/* L'ouverture : un accord qui se lève sous la vague ; puis, quand la lumière passe sur le nom, trois notes claires, la dernière tenue. */
		allumer() { [73, 110, 147, 220, 294, 440].forEach((f, i) => note(f, { a: i * .22, duree: 4.4 - i * .3, force: .055, attaque: 1.3 })); note(73, { a: .8, vers: 147, duree: 1.7, force: .07, attaque: 1.4 }); },
		signe() { souffle(5200, .05, .1); [587, 880, 1319].forEach((f, i) => note(f, { a: i * .15, duree: i === 2 ? 2.4 : .9, force: .075, attaque: .01 })); note(147, { a: .3, duree: 2.2, force: .1, attaque: .05 }); },
	};
	return {
		get coupe() { return coupe; },
		set coupe(v) { coupe = v; try { localStorage.cabBruits = v ? 'non' : 'oui'; } catch { /* pour cette visite seulement */ } },
		jouer(nom) {
			if (coupe || !navigator.userActivation?.hasBeenActive) return;
			ouvrir();
			if (audio.state === 'suspended') audio.resume();
			BRUITS[nom]();
		},
	};
};
