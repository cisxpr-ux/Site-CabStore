/*
 * Ce que l'ordinateur du héros affiche, peint dans une toile : la vague violette de la maison qui coule, et le nom d'un rayon en géant.
 * Un autre rayon arrive : la vague monte, recouvre tout, et les lettres du nouveau nom se lèvent. Avant de sortir, l'objet grandit derrière la vitre.
 *   const e = CabEcran(objets, lieu);   objets : { nom, image } ; lieu : l'élément où lire les couleurs et la police
 *   e.montrer(n, t)                     le rayon n ; -1 : la vague seule
 *   e.sortir(n, k)                      l'objet n grandit dans l'écran, de 0 à 1 ; à 1 il fait e.PART de la hauteur
 *   e.peindre(t)                        t en secondes ; e.toile, à poser en texture
 */
window.CabEcran = (objets, lieu) => {
	const L = 1024, H = 665, PART = .62, PASSE = .95;
	const toile = Object.assign(document.createElement('canvas'), { width: L, height: H });
	const g = toile.getContext('2d');
	/* Un élément neuf à chaque couleur : aucune transition ne la fausse. */
	const lire = (nom) => { const e = document.createElement('i'); e.style.color = `var(${nom})`; lieu.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
	const [violet, clair, blanc, encre, moyen] = ['--violet', '--violet-doux', '--carte', '--texte', '--sceau-b'].map(lire);
	const police = getComputedStyle(lieu).getPropertyValue('--titre');
	/* fond, première vague, seconde vague, lettres */
	const TONS = [[blanc, clair, violet, encre], [violet, moyen, clair, blanc], [clair, blanc, violet, encre]];
	const borner = (v) => Math.min(1, Math.max(0, v));
	const sortie = (k) => 1 - (1 - k) ** 4;
	let page = { n: -1, ton: TONS[2], debut: -9 }, dessous = null, compte = 2, objet = null;

	/* Le bord d'une vague : deux ondulations qui ne vont pas à la même vitesse, jamais deux fois pareilles. */
	const bord = (y, creux, t, sens) => {
		g.beginPath();
		g.moveTo(0, H);
		for (let x = 0; x <= L; x += 16) g.lineTo(x, y + creux * (Math.sin(x / 150 * sens + t * 1.5) * .62 + Math.sin(x / 83 - t * 1.05 * sens) * .38));
		g.lineTo(L, H);
		g.closePath();
	};
	const corps = new Map();
	function taille(nom) {
		if (!corps.has(nom)) { g.font = `500 200px ${police}`; corps.set(nom, Math.min(250, 200 * L * .86 / (g.measureText(nom).width * .97))); }
		return corps.get(nom);
	}
	function dessiner({ n, ton, debut }, t) {
		const [fond, une, deux, lettres] = ton;
		g.fillStyle = fond;
		g.fillRect(0, 0, L, H);
		g.fillStyle = une; bord(H * .66, 40, t, 1); g.fill();
		g.fillStyle = deux; bord(H * .84, 30, t + 2, -1); g.fill();
		const nom = objets[n]?.nom;
		if (!nom) return;
		const c = taille(nom);
		g.font = `500 ${c}px ${police}`;
		g.letterSpacing = `${-c * .04}px`;
		g.fillStyle = lettres;
		g.textBaseline = 'alphabetic';
		const depart = (L - g.measureText(nom).width) / 2;
		const y = H * .43 + c * .34;
		/* La place d'une lettre se lit sur le mot : les paires restent serrées comme la police les veut. */
		const places = [...nom].map((l, i, tout) => g.measureText(tout.slice(0, i + 1).join('')).width - g.measureText(l).width);
		[...nom].forEach((l, i) => {
			const k = sortie(borner((t - debut - .3 - i * .035) / .7));
			g.save();
			g.beginPath(); g.rect(0, y - c * .95, L, c * 1.22); g.clip();
			g.fillText(l, depart + places[i], y + (1 - k) * c * 1.25);
			g.restore();
		});
		g.letterSpacing = '0px';
	}
	return {
		toile, PART,
		montrer(n, t) { if (n === page.n) return; compte += 1; dessous = page; page = { n, ton: TONS[compte % TONS.length], debut: t }; },
		sortir(n, k) { objet = k > 0 && k < 1 ? { image: objets[n].image, k } : null; },
		peindre(t) {
			const passe = borner((t - page.debut) / PASSE);
			if (passe < 1 && dessous) {
				dessiner(dessous, t);
				g.save();
				const k = passe * passe * (3 - 2 * passe);
				bord(H * 1.12 - H * 1.28 * k, 60 * Math.sin(Math.PI * passe) + 8, t * 2, 1); g.clip();
				dessiner(page, t);
				g.restore();
			} else dessiner(page, t);
			if (objet?.image?.naturalWidth) {
				const h = H * PART * (.12 + .88 * objet.k ** 2);
				g.globalAlpha = borner(objet.k * 5);
				g.drawImage(objet.image, (L - h) / 2, (H - h) / 2, h, h);
				g.globalAlpha = 1;
			}
		},
	};
};
