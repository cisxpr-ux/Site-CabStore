/*
 * Le parcours : des motifs écrits au rythme de la musique, posés l'un après l'autre. Il ne dépend que de sa graine, jamais du joueur ; outils/jeu/prouver.mjs le joue et prouve qu'il se franchit.
 *   new CabJeuNiveau(graine)   .jusque(x)   écrit la suite et rend toutes les pièces posées jusque-là
 *   Une pièce : { type, genre, x, y, l, h }   x : son milieu ; y : son bas au-dessus du sol. genre : « bloc » cogne ; « caisse » cogne de côté et porte dessus ; « planche » porte seulement ; « ressort » relance ; « bonus » s'attrape.
 * Tout se compte en temps de la musique : chaque obstacle se pose là où l'on saute pile sur le temps, à la vitesse de cet endroit.
 */
(() => {
	const TEMPS = 60 / 132;
	/* La vitesse, selon le chemin fait : elle monte vite, puis de moins en moins. */
	const vitesse = (x) => 395 + 300 * (1 - Math.exp(-x / 24000));
	/* genre, largeur et hauteur à l'écran, en unités du jeu ; Rush en fait 140 de haut. */
	const PIECES = {
		cones: ['bloc', 82, 75], carton: ['bloc', 80, 78], boites: ['bloc', 92, 74], chargeur: ['bloc', 52, 85], coque: ['bloc', 60, 100], telephone: ['bloc', 61, 99],
		'longue-boite': ['caisse', 340, 70], planche: ['planche', 330, 52], cactus: ['bloc', 76, 90], coussin: ['ressort', 124, 46],
		bouton: ['bonus', 44, 42], 'bouton-jaune': ['bonus', 44, 44], coeur: ['bonus', 54, 50], eclair: ['bonus', 40, 60],
	};
	/* Un motif : sa difficulté, sa durée en temps, et ses pièces [temps du saut, type, hauteur, décalage en unités]. Un « ~ » devant le temps : la pièce est posée pile là, sans l'élan du saut. */
	const MOTIFS = {
		souffle: [0, 2, [['~.5', 'bouton', 30], ['~1.1', 'bouton', 30], ['~1.7', 'bouton', 30]]],
		cone: [0, 3, [[0, 'cones', 0], [0, 'bouton-jaune', 128]]],
		carton: [0, 3, [[0, 'carton', 0], [0, 'bouton', 132]]],
		boites: [0, 3, [[0, 'boites', 0]]],
		chargeur: [0, 3, [[0, 'chargeur', 0], [0, 'bouton', 140]]],
		cactus: [0, 3, [[0, 'cactus', 0], [0, 'bouton-jaune', 146]]],
		coque: [1, 3, [[0, 'coque', 0], [0, 'bouton-jaune', 165]]],
		telephone: [1, 3, [[0, 'telephone', 0], [0, 'bouton', 165]]],
		duo: [1, 5, [[0, 'cones', 0], [2, 'carton', 0], [0, 'bouton', 130], [2, 'bouton', 130]]],
		tour: [1, 5, [[0, 'boites', 0], [2, 'chargeur', 0], [2, 'bouton-jaune', 145]]],
		caisse: [0, 5, [[.35, 'longue-boite', 0, 130], [.35, 'bouton', 100, 60], [.35, 'bouton', 100, 130], [.35, 'bouton', 100, 200]]],
		caisseCone: [2, 6, [[.35, 'longue-boite', 0, 130], [.35, 'bouton', 100, 110], [3.4, 'cones', 0], [3.4, 'bouton-jaune', 140]]],
		pont: [1, 5, [[0, 'planche', 74, 150], [0, 'cones', 0, 110], [0, 'cones', 0, 200], [0, 'bouton', 158, 90], [0, 'bouton', 158, 160], [0, 'bouton', 158, 230]]],
		ponts: [2, 8, [[0, 'planche', 74, 150], [0, 'cones', 0, 110], [0, 'cones', 0, 200], [0, 'bouton', 158, 160], [3, 'cones', 0], [5, 'planche', 74, 150], [5, 'carton', 0, 150], [5, 'bouton-jaune', 158, 160]]],
		ressort: [1, 6, [['~1', 'coussin', 0], ['~1', 'bouton', 190, 20], ['~1', 'bouton-jaune', 262, 110], ['~1', 'bouton', 230, 200], ['~1', 'carton', 0, 145], ['~1', 'boites', 78, 145], [4.2, 'cones', 0]]],
		trio: [2, 7, [[0, 'cones', 0], [2, 'boites', 0], [4, 'chargeur', 0], [0, 'bouton', 130], [2, 'bouton', 130], [4, 'bouton', 140]]],
		mur: [2, 5, [[0, 'cones', 0, -4], [0, 'coque', 0, 72], [0, 'bouton-jaune', 176, 40]]],
		coeur: [1, 3, [[0, 'carton', 0], [0, 'coeur', 158]]],
		eclair: [1, 6, [[0, 'cones', 0], [0, 'eclair', 140], [2, 'carton', 0], [3, 'boites', 0], [4, 'coque', 0]]],
	};
	/* Le début est écrit : on apprend un geste à la fois. Ensuite, un tirage qui monte en difficulté, avec un souffle de temps en temps. */
	const DEBUT = ['souffle', 'cone', 'carton', 'souffle', 'boites', 'caisse', 'cactus', 'chargeur', 'pont', 'coque', 'souffle', 'duo', 'ressort', 'coeur', 'caisse', 'telephone', 'eclair', 'tour', 'pont'];

	window.CabJeuNiveau = class {
		static temps = TEMPS;
		static vitesse = vitesse;
		static pieces = PIECES;
		constructor(graine = 1) { this.etat = graine >>> 0 || 1; this.x = 900; this.rang = 0; this.avant = ''; this.liste = []; }
		hasard() { this.etat = (this.etat + 0x6D2B79F5) >>> 0; let t = this.etat; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
		choisir() {
			if (this.rang < DEBUT.length) return DEBUT[this.rang];
			const n = this.rang - DEBUT.length;
			if (n % 7 === 6) return 'souffle';
			if (n % 19 === 9) return 'coeur';
			if (n % 23 === 15) return 'eclair';
			const permis = Object.keys(MOTIFS).filter((m) => m !== this.avant && !['souffle', 'coeur', 'eclair'].includes(m) && MOTIFS[m][0] >= (n > 22 ? 1 : 0) && MOTIFS[m][0] <= (n > 6 ? 2 : 1));
			return permis[Math.floor(this.hasard() * permis.length)];
		}
		jusque(x) {
			while (this.x < x) {
				const nom = this.choisir(), [, duree, pieces] = MOTIFS[nom], v = vitesse(this.x);
				for (const [quand, type, y, decale = 0] of pieces) {
					const pile = String(quand).startsWith('~'), [genre, l, h] = PIECES[type];
					this.liste.push({ type, genre, y, l, h, x: this.x + Number(String(quand).replace('~', '')) * TEMPS * v + (pile ? 0 : v * .27) + decale, id: this.liste.length, motif: nom });
				}
				this.x += duree * TEMPS * v; this.avant = nom; this.rang += 1;
			}
			return this.liste;
		}
	};
})();
