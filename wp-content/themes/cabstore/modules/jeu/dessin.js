/*
 * Ce qui se voit autour des WoKps : la MEG Zone. Le mur bleu, l'étoile, deux rangs de palmiers, le sable au loin, puis le béton et son bord en vague. Chaque plan défile à sa vitesse.
 *   new CabJeuDecor(images, objets)   images : par nom ; objets : { pieces } de objets.json
 *   .fond(g, vue, x)   .avant(g, vue, x)   derrière puis devant les objets ; vue : { l, h, sol } en unités du jeu ; x : le chemin fait par la caméra
 *   .sol(x)   la hauteur du béton à cet endroit   .piece(g, nom, x, y, l, h, angle)   un objet, posé par le milieu de son bas
 */
window.CabJeuDecor = class {
	constructor(images, objets) {
		Object.assign(this, { images, objets: objets.pieces, motifs: {} });
		/* Plus un plan est loin, plus il prend la couleur du mur, une fois pour toutes : la course se lit devant : l'air qui les sépare. */
		this.loin = Object.fromEntries(['palmier-court', 'palmier-long'].map((n) => [n, this.teinter(images[n], .58)]));
		this.pres = Object.fromEntries(['palmier-court', 'palmier-long'].map((n) => [n, this.teinter(images[n], .24)]));
		this.sable = this.teinter(images.beton, .72);
	}
	teinter(im, force) {
		const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
		g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = force; g.fillStyle = g.createPattern(this.images['mur-bleu'], 'repeat'); g.fillRect(0, 0, c.width, c.height); return c;
	}
	motif(g, nom, im) { return this.motifs[nom] ??= g.createPattern(im, 'repeat'); }
	sol(x) { return Math.sin(x / 118) * 7 + Math.sin(x / 301 + 1) * 5; }
	pente(x) { return Math.atan(Math.cos(x / 118) * 7 / 118 + Math.cos(x / 301 + 1) * 5 / 301); }
	/* Des silhouettes à intervalles réguliers, jamais deux qui se touchent. */
	rang(g, vue, x, { pas, decale = 0, dessin }) {
		for (let i = Math.floor((x - 260 - decale) / pas); i * pas + decale < x + vue.l + 260; i += 1) dessin(i, i * pas + decale - x);
	}
	/* Elle déborde de l'écran : la secousse d'un choc ne montre jamais son bord. */
	vague(g, vue, x, haut, onde, motif, echelle = 1) {
		g.save(); g.beginPath(); g.moveTo(-20, vue.h + 20);
		for (let i = -20; i <= vue.l + 20; i += 10) g.lineTo(i, haut - onde(i + x));
		g.lineTo(vue.l + 20, vue.h + 20); g.closePath(); g.clip();
		const k = (x / echelle) % motif.taille; g.scale(echelle, echelle); g.translate(-k, 0); g.fillStyle = motif.trame; g.fillRect(k - 40, 0, vue.l / echelle + 80, vue.h / echelle + 40); g.restore();
	}
	/* pose : à l'accueil, un seul palmier, entre deux WoKps, et l'étoile à sa place : { palmier, etoile, nuages } en unités ; sinon tout défile. */
	fond(g, vue, x, pose = null) {
		const { images } = this, mur = this.motif(g, 'mur', images['mur-bleu']), loin = (x * .08) % 512;
		g.save(); g.translate(-loin, 0); g.fillStyle = mur; g.fillRect(loin, 0, vue.l, vue.sol + 40); g.restore();
		const palmier = (px, bas, nom, h, im = images[nom]) => { const l = im.width * h / im.height; g.drawImage(im, px - l / 2, bas - h, l, h); }, etoile = (px, py) => g.drawImage(images.etoile, px - 62, py, 124, 83);
		if (pose) { etoile(...pose.etoile); for (const [n, px, py] of pose.nuages) this.nuage(g, n, px, py); }
		else {
			this.rang(g, vue, x * .1, { pas: 1500, decale: vue.l * .72, dessin: (i, px) => etoile(px, vue.sol * .16) });
			this.rang(g, vue, x * .14, { pas: 470, decale: vue.l * .72 + 340, dessin: (i, px) => this.nuage(g, i, px, vue.sol * (.3 + .07 * (((i % 2) + 2) % 2))) });
			this.rang(g, vue, x * .22, { pas: 430, decale: 120, dessin: (i, px) => { const nom = i % 2 ? 'palmier-long' : 'palmier-court'; palmier(px, vue.sol - 44, nom, i % 2 ? 236 : 176, this.loin[nom]); } });
		}
		this.vague(g, vue, x * .3, vue.sol - 46, (a) => Math.sin(a / 160) * 13, { trame: this.motif(g, 'sable', this.sable), taille: 640 }, .8);
		if (pose?.palmier) palmier(pose.palmier, vue.sol + 14, 'palmier-long', 380);
		if (!pose) this.rang(g, vue, x * .55, { pas: 1180, decale: -40, dessin: (i, px) => palmier(px, vue.sol + 14, i % 2 ? 'palmier-long' : 'palmier-court', i % 2 ? 400 : 300, this.pres[i % 2 ? 'palmier-long' : 'palmier-court']) });
	}
	nuage(g, i, x, y) { const nom = `nuage-${(((i % 3) + 3) % 3) + 1}`, [, , l, h] = this.objets[nom]; this.piece(g, nom, x, y, 128, 128 * h / l); }
	avant(g, vue, x) { this.vague(g, vue, x, vue.sol, (a) => this.sol(a), { trame: this.motif(g, 'beton', this.images.beton), taille: 640 }, 1); }
	piece(g, nom, x, y, l, h, angle = 0) {
		const [sx, sy, sl, sh] = this.objets[nom];
		g.save(); g.translate(x, y); g.rotate(angle); g.drawImage(this.images.objets, sx, sy, sl, sh, -l / 2, -h, l, h); g.restore();
	}
	/* Une corde, du haut de l'écran (ou de « de ») jusqu'à y ; une planche en a deux. */
	corde(g, x, y, de = -20) {
		const im = this.images.corde, l = 9, h = im.height * l / im.width;
		for (let bas = y; bas > de; bas -= h) { const reste = Math.min(h, bas - de), part = reste / h * im.height; g.drawImage(im, 0, im.height - part, im.width, part, x - l / 2, bas - reste, l, reste + .5); }
	}
	cordes(g, x, y, ecart) { this.corde(g, x - ecart, y); this.corde(g, x + ecart, y); }
};
