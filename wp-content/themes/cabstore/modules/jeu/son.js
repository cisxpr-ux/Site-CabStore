/*
 * Le son, fabriqué sur place (WebAudio), coupé tant qu'on ne l'allume pas : rien à télécharger.
 *   new CabJeuSon(temps)   temps : la durée d'un temps de la musique   .allumer(oui)   .jouer(nom)   .musique(oui)
 */
window.CabJeuSon = class {
	constructor(temps) { Object.assign(this, { temps, actif: false, joue: false, suite: 0, rang: 0 }); }
	allumer(oui) {
		this.actif = oui;
		if (oui && !this.air) { this.air = new AudioContext(); this.sortie = this.air.createGain(); this.sortie.gain.value = .5; this.sortie.connect(this.air.destination); const n = this.air.sampleRate * .2; this.souffle = this.air.createBuffer(1, n, this.air.sampleRate); const d = this.souffle.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1; }
		if (this.air) { if (oui) this.air.resume(); else this.air.suspend(); }
		this.musique(this.joue);
	}
	note(quand, hz, duree, forme, force, vers = hz) {
		const o = this.air.createOscillator(), v = this.air.createGain(); o.type = forme; o.frequency.setValueAtTime(hz, quand); o.frequency.exponentialRampToValueAtTime(vers, quand + duree);
		v.gain.setValueAtTime(0, quand); v.gain.linearRampToValueAtTime(force, quand + .006); v.gain.exponentialRampToValueAtTime(.001, quand + duree); o.connect(v).connect(this.sortie); o.start(quand); o.stop(quand + duree + .02);
	}
	bruit(quand, hz, duree, force) {
		const s = this.air.createBufferSource(), f = this.air.createBiquadFilter(), v = this.air.createGain(); s.buffer = this.souffle; f.type = 'bandpass'; f.frequency.value = hz;
		v.gain.setValueAtTime(force, quand); v.gain.exponentialRampToValueAtTime(.001, quand + duree); s.connect(f).connect(v).connect(this.sortie); s.start(quand, 0, duree);
	}
	jouer(nom) {
		if (!this.actif) return;
		const t = this.air.currentTime;
		if (nom === 'saut') this.note(t, 300, .16, 'triangle', .3, 620);
		if (nom === 'pose') this.bruit(t, 220, .08, .35);
		if (nom === 'ressort') { this.note(t, 180, .34, 'triangle', .36, 900); this.note(t + .05, 240, .3, 'sine', .2, 1200); }
		if (nom === 'bonus') { this.note(t, 988, .09, 'triangle', .2); this.note(t + .07, 1319, .16, 'triangle', .2); }
		if (nom === 'coeur' || nom === 'eclair' || nom === 'recul') [523, 659, 784, 1047].forEach((h, i) => this.note(t + i * .06, h, .18, 'triangle', .22));
		if (nom === 'choc' || nom === 'casse') { this.bruit(t, 420, .16, .8); this.note(t, 190, .22, 'triangle', .4, 70); }
		if (nom === 'prise') [392, 330, 262, 196].forEach((h, i) => this.note(t + i * .13, h, .22, 'triangle', .3));
	}
	/* Quatre mesures en boucle : la grosse caisse, la basse, une petite mélodie. Les notes se posent un peu d'avance, sur l'horloge du son. */
	musique(oui) {
		this.joue = oui; clearInterval(this.minuteur);
		if (!oui || !this.actif) return;
		this.suite = this.air.currentTime + .05; this.rang = 0;
		const BASSE = [110, 110, 131, 98], AIR = [440, 0, 523, 659, 0, 523, 587, 0, 440, 0, 523, 784, 0, 659, 587, 523];
		const poser = () => {
			while (this.suite < this.air.currentTime + .25) {
				const r = this.rang, q = this.suite, base = BASSE[Math.floor(r / 8) % 4];
				if (r % 2 === 0) this.note(q, 120, .13, 'sine', .42, 45); else this.bruit(q, 6000, .04, .1);
				this.note(q, r % 4 === 3 ? base * 1.5 : base, this.temps * .42, 'triangle', .2);
				if (AIR[r % 16]) this.note(q, AIR[r % 16], this.temps * .4, 'square', .035);
				this.suite += this.temps / 2; this.rang += 1;
			}
		};
		poser(); this.minuteur = setInterval(poser, 100);
	}
};
