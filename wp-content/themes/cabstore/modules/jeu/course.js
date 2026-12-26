/*
 * La course, sans image ni son : un pas de 1/60 s, toujours le même, donc la même partie sur tous les écrans. outils/jeu/prouver.mjs la joue seule.
 *   new CabJeuCourse(graine)   .appuyer()   .relacher()   .pas()   puis lire x, y, vy, auSol, metres, boutons, recul (0 à 3), finie
 *   .signaux   ce qui vient d'arriver, à vider à chaque image : saut, ressort, pose, choc, casse, bonus, coeur, eclair, recul, prise
 * Tolérances : on peut sauter un dixième de seconde après le bord, et un appui juste avant de toucher le sol est gardé. Les boîtes qui cognent sont plus petites que les images.
 */
(() => {
	const DT = 1 / 60, G = 3000, ELAN = 850, G_TENU = 1450, TENU = .26, RESSORT = 1260, BORD = .11, MEMOIRE = .14, DEMI = 20, HAUT = 96;
	const Niveau = window.CabJeuNiveau;

	window.CabJeuCourse = class {
		static dt = DT;
		constructor(graine) {
			this.niveau = new Niveau(graine);
			Object.assign(this, { t: 0, x: 0, y: 0, vy: 0, auSol: true, porte: null, bord: 0, memoire: 0, tenu: false, elan: 0, boutons: 0, recul: 3, serie: 0, allure: 1, sauf: 0, eclair: 0, choc: 0, finie: false, touches: new Set(), signaux: [], premier: 0 });
		}
		get v() { return Niveau.vitesse(this.x) * this.allure * (this.eclair > 0 ? 1.45 : 1); }
		get metres() { return Math.floor(this.x / 50); }
		dire(quoi, piece) { this.signaux.push({ quoi, piece, x: this.x, y: this.y }); }
		appuyer() { this.memoire = MEMOIRE; this.tenu = true; }
		relacher() { this.tenu = false; }
		sauter() { this.vy = ELAN; this.auSol = false; this.porte = null; this.elan = TENU; this.bord = 0; this.memoire = 0; this.dire('saut'); }
		pas() {
			if (this.finie) return;
			this.t += DT;
			for (const k of ['memoire', 'bord', 'sauf', 'choc']) this[k] = Math.max(0, this[k] - DT);
			if (this.eclair > 0) { this.eclair -= DT; if (this.eclair <= 0) { this.eclair = 0; this.sauf = Math.max(this.sauf, .7); } }
			this.allure = Math.min(1, this.allure + DT * .85);
			const avant = this.x; this.x += this.v * DT;
			const pieces = this.niveau.jusque(this.x + 2600);
			while (this.premier < pieces.length && pieces[this.premier].x < this.x - 500) this.premier += 1;

			if (this.memoire > 0 && (this.auSol || this.bord > 0) && this.choc < .3) this.sauter();
			if (!this.auSol) {
				const leger = this.tenu && this.elan > 0 && this.vy > 0; this.elan -= DT;
				this.vy -= (leger ? G_TENU : G) * DT;
			}
			const yAvant = this.y; this.y += this.vy * DT;

			/* Ce qui porte : la plus haute surface sous les pieds. */
			let sol = 0, porte = null;
			for (let i = this.premier; i < pieces.length; i += 1) {
				const p = pieces[i]; if (p.x - p.l / 2 > this.x + 60) break;
				if (this.touches.has(p.id) || (p.genre !== 'caisse' && p.genre !== 'planche') || Math.abs(p.x - this.x) > p.l / 2 + DEMI * .7) continue;
				const dessus = p.y + p.h; if (yAvant >= dessus - 16 && dessus > sol) { sol = dessus; porte = p; }
			}
			if (this.vy <= 0 && this.y <= sol) {
				this.y = sol; if (!this.auSol) { this.dire('pose'); } this.auSol = true; this.vy = 0; this.porte = porte;
			} else if (this.auSol && this.y > sol) { this.auSol = false; this.porte = null; this.bord = BORD; this.elan = 0; }

			for (let i = this.premier; i < pieces.length; i += 1) {
				const p = pieces[i]; if (p.x - p.l / 2 > this.x + 80) break;
				if (this.touches.has(p.id)) continue;
				const large = p.genre === 'bonus' ? p.l / 2 + 26 : p.genre === 'bloc' ? p.l * .36 : p.l / 2 - 4;
				if (Math.abs(p.x - this.x) > large + (p.genre === 'bonus' ? 0 : DEMI)) continue;
				if (p.genre === 'bonus') { if (this.y < p.y + p.h + 14 && this.y + HAUT + 34 > p.y) this.prendre(p); }
				else if (p.genre === 'ressort') { if (this.y <= p.h + 4 && this.vy <= 0) { this.touches.add(p.id); this.y = p.h; this.vy = RESSORT; this.auSol = false; this.porte = null; this.elan = 0; this.memoire = 0; this.dire('ressort', p); } }
				else if (p.genre === 'bloc') { if (this.y < p.y + p.h * .82 && this.y + HAUT > p.y) this.cogner(p); }
				else if (p.genre === 'caisse' && this.y < p.y + p.h - 16 && avant < p.x - p.l / 2 + 40) this.cogner(p);
			}
		}
		prendre(p) {
			this.touches.add(p.id);
			if (p.type === 'eclair') { this.eclair = 2.1; this.dire('eclair', p); return; }
			if (p.type === 'coeur') { this.recul = Math.min(3, this.recul + 1); this.dire('coeur', p); return; }
			this.boutons += 1; this.serie += 1; this.dire('bonus', p);
			/* Dix-huit boutons d'affilée sans se cogner : il perd du terrain. */
			if (this.serie >= 18) { this.serie = 0; if (this.recul < 3) { this.recul += 1; this.dire('recul', p); } }
		}
		cogner(p) {
			if (this.eclair > 0 || this.sauf > 0) {
				if (p.genre === 'caisse') { if (this.y < p.h) { this.y = p.h; this.vy = 0; } return; }
				this.touches.add(p.id); this.dire('casse', p); return;
			}
			/* Une caisse ne vole pas : on rebondit dessus. */
			if (p.genre === 'caisse') { this.y = p.h; this.vy = 520; } else { this.touches.add(p.id); this.vy = 480; }
			this.auSol = false; this.porte = null; this.elan = 0; this.allure = .42; this.sauf = 1.25; this.choc = .55; this.serie = 0; this.memoire = 0;
			this.recul -= 1; this.dire('choc', p);
			if (this.recul <= 0) { this.finie = true; this.dire('prise', p); }
		}
	};
})();
