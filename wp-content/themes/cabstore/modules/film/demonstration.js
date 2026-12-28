/*
 * Le film, vu sur l'appareil : la pièce « film » d'un parcours (CabParcours.pieces, modules/parcours/commun.js). À gauche, l'appareil qu'on tourne ; à droite, les films.
 * Ce qu'on voit est ce que le film fait vraiment, calculé d'après l'angle : une fenêtre se reflète et glisse quand l'appareil tourne, sans jamais quitter la surface ; le mat la disperse ; l'anti-espion laisse passer la lumière jusqu'à 12 degrés, plus rien à 34.
 * Chaque film a sa surface, qu'on reconnaît du premier coup (11 h 53) : le transparent renvoie la fenêtre, nette, et garde le contraste ; le mat n'a qu'une lueur large, un voile et un grain fin. Le même carré de matière est sur sa carte, à la teinte de l'appareil.
 * L'avant est dessiné aux vraies proportions du modèle (contenu/dos.json) ; le dos est sa vraie photo. demonstration.css pose les couches, d'après --a (l'angle), --noir, --ou (le reflet) et data-film.
 */
(() => {
	const { creer, bouton, doux, calme, euros } = CabParcours;
	const FACE = -12, COTE = 42, BORD = 58, FORMES = { Tablette: { l: .75, coin: .045, haut: 'rien' }, Montre: { l: .84, coin: .24, haut: 'rien' }, Ordinateur: { l: 1.52, coin: .03, haut: 'rien' } };
	const borner = (x, a, b) => Math.min(b, Math.max(a, x));
	const doucement = (x) => x * x * (3 - 2 * x);

	/* Ce que la lumière fait sur la surface : l'ombre du studio, la fenêtre qui s'y reflète, la lueur que le mat disperse, son grain. */
	const surface = () => ['ombre', 'reflet', 'lueur', 'grain'].map((n) => creer('i', { className: `tel__${n}` }));

	/* L'avant : la tranche en feuilles empilées, la vitre, ce qu'elle affiche, et ce que le film y change. */
	function avant({ appareil, modele, donnees }) {
		const f = { l: .485, coin: .07, teinte: '', haut: 'trou', ...(FORMES[appareil] ?? donnees.avants[modele]) }, e = donnees.ecran;
		const affiche = creer('div', { className: 'tel__affiche' }, creer('img', { src: donnees.fond, alt: '', width: 1080, height: 720 }), ...e.messages.map(([qui, quoi]) => creer('div', {}, creer('b', { textContent: qui }), creer('span', { textContent: quoi }))));
		const ecran = creer('div', { className: 'tel__ecran' }, affiche, creer('i', { className: 'tel__jaune' }), creer('i', { className: 'tel__noir' }), creer('i', { className: 'tel__haut' }), ...surface());
		const tel = creer('div', { className: `tel tel--${f.haut}${f.l > 1 ? ' tel--couche' : ''}` }, ...Array.from({ length: 7 }, (_, n) => { const t = creer('i', { className: 'tel__tranche' }); t.style.setProperty('--n', n); return t; }), creer('div', { className: 'tel__vitre' }, ecran), creer('i', { className: 'tel__feuille' }));
		tel.style.setProperty('--l', f.l);
		tel.style.setProperty('--coin', f.coin);
		if (f.teinte) tel.style.setProperty('--teinte', f.teinte);
		return tel;
	}
	/* Le dos : la photo du modèle, son épaisseur, puis les mêmes effets, découpés à sa forme. Sans photo, un dos sans détail. */
	/* Ce que le film du dos laisse libre : le plateau des objectifs, ou chaque objectif. En parts de la photo, carrée : l'appareil en prend 300 sur 320 (assets/images/modeles). */
	function trou({ l = .5, yeux = [], eclair, plateau }) {
		const X = (x) => (.5 + (x - l / 2) * .9375).toFixed(4), Y = (y) => (.03125 + y * .9375).toFixed(4), R = (r) => (r * .9375).toFixed(4);
		const formes = plateau && plateau[0] > .001 ? `<rect x="${X(plateau[0])}" y="${Y(plateau[1])}" width="${R(plateau[2] - plateau[0])}" height="${R(plateau[3] - plateau[1])}" rx="${R(plateau[4] ?? .02)}"/>` : [...yeux, ...(eclair ? [[...eclair, .014]] : [])].map(([x, y, r]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${R(r + .008)}"/>`).join('');
		return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1">${formes}</svg>`)}")`;
	}
	function arriere({ photo, modele, donnees }) {
		const tel = creer('div', { className: `tel tel--dos${photo ? '' : ' tel--nu'}` });
		if (photo) { tel.style.setProperty('--photo', `url("${photo}")`); tel.style.setProperty('--trou', trou(donnees.avants[modele] ?? {})); }
		tel.append(...Array.from({ length: 6 }, (_, n) => { const t = creer('i', { className: 'tel__epaisseur' }); t.style.setProperty('--n', n); return t; }), creer('i', { className: 'tel__photo' }), creer('div', { className: 'tel__decoupe' }, creer('i', { className: 'tel__couleur' }), ...surface()), creer('i', { className: 'tel__feuille' }));
		return tel;
	}

	CabParcours.pieces.film = (p) => {
		const tel = p.face === 'Dos' ? arriere(p) : avant(p);
		const tour = creer('div', { className: 'film__tour', tabIndex: 0, role: 'slider', ariaLabel: 'Tourner l\'appareil', ariaValueMin: -BORD, ariaValueMax: BORD }, tel);
		const film = () => (avec.checked ? p.choix.find((c) => c.nom === p.prise)?.film ?? '' : '');
		let angle = FACE, cible = FACE, image = 0, retour = 0;

		function peindre() {
			const biais = Math.abs(angle);
			tel.style.setProperty('--a', angle);
			tel.style.setProperty('--ou', `${28 - angle * .95}%`);
			tel.style.setProperty('--noir', film() === 'anti-espion' ? .16 + .83 * doucement(borner((biais - 12) / 22, 0, 1)) : 0);
			tour.ariaValueNow = Math.round(angle);
			tour.ariaValueText = biais < 20 ? 'De face' : `De côté, ${Math.round(biais)} degrés`;
			[...vues.children].forEach((b, i) => { b.ariaPressed = String(i === Number(biais >= 20)); });
			vues.style.setProperty('--rang', Number(biais >= 20));
		}
		function vivre() {
			image = 0;
			angle += (cible - angle) * .12;
			if (Math.abs(cible - angle) < .15) angle = cible; else if (tel.isConnected) image = requestAnimationFrame(vivre);
			peindre();
		}
		function aller(vers) { cible = borner(vers, -BORD, BORD); if (calme()) { angle = cible; peindre(); } else image ||= requestAnimationFrame(vivre); }
		const arreter = () => clearTimeout(retour);

		/* Tourner au doigt, à la souris, aux flèches. */
		tour.addEventListener('pointerdown', (ev) => {
			arreter();
			const x = ev.clientX, depart = angle;
			tour.setPointerCapture(ev.pointerId);
			tour.onpointermove = (m) => aller(depart + (m.clientX - x) * .35);
			tour.onpointerup = tour.onpointercancel = () => { tour.onpointermove = null; };
		});
		tour.addEventListener('keydown', (ev) => {
			const pas = { ArrowLeft: -6, ArrowDown: -6, ArrowRight: 6, ArrowUp: 6 }[ev.key];
			if (pas === undefined && !['Home', 'End'].includes(ev.key)) return;
			ev.preventDefault(); arreter();
			aller(ev.key === 'Home' ? -BORD : ev.key === 'End' ? BORD : cible + pas);
		});
		const vues = creer('div', { className: 'rail film__vues', role: 'group', ariaLabel: 'Regarder' }, ...[['De face', FACE], ['De côté', COTE]].map(([mot, a]) => { const b = bouton({ textContent: mot }); b.addEventListener('click', () => { arreter(); aller(a); }); return b; }));
		vues.style.setProperty('--nombre', 2);
		const avec = creer('input', { type: 'checkbox', className: 'interrupteur', checked: true });
		avec.setAttribute('role', 'switch');
		const avecFilm = creer('label', { className: 'film__avec' }, creer('span', { textContent: 'Avec le film' }), avec);
		avec.addEventListener('change', () => montrer(false));

		/* Le film se pose ; l'anti-espion se montre en tournant une fois l'appareil, puis en revenant. */
		function montrer(tourne) {
			tel.dataset.film = film();
			avecFilm.hidden = !p.prise;
			arreter();
			if (tourne && film() === 'anti-espion' && !calme()) { aller(COTE); retour = setTimeout(() => aller(FACE), 1900); }
			peindre();
		}
		const touches = p.choix.map((c) => {
			const prix = p.chiffre && p.prixDe(c);
			const b = bouton({ className: 'parcours__bouton film__carte', role: 'radio', ariaChecked: String(c.nom === p.prise) },
				creer('span', { className: `film__matiere tel tel--${p.face === 'Dos' ? 'dos' : 'face'}` }, creer('i', { className: 'tel__jaune' }), creer('i', { className: 'tel__couleur' }), creer('i', { className: 'tel__noir' }), ...surface()),
				creer('span', { className: 'parcours__nom' }, creer('strong', { textContent: c.nom }), doux(c.texte)),
				creer('span', { className: 'film__bout' }, c.eteint && creer('span', { className: 'film__eteint', textContent: 'Éteint' }), prix ? creer('span', { className: 'parcours__prix', textContent: euros(prix) }) : doux('Sur devis')));
			Object.assign(b.firstChild.dataset, { film: c.film }); b.firstChild.style.setProperty('--teinte', p.donnees.avants[p.modele]?.teinte || '#8f93a3'); b.firstChild.style.setProperty('--fond', `url("${p.donnees.fond}")`);
			b.addEventListener('click', () => {
				p.prise = c.nom;
				p.prendre(c);
				touches.forEach((t) => { t.ariaChecked = String(t === b); });
				avec.checked = true;
				montrer(true);
			});
			return b;
		});
		montrer(false);
		return [creer('div', { className: 'film' },
			creer('div', { className: 'film__scene' }, tour, creer('div', { className: 'film__gestes' }, vues, avecFilm)),
			creer('div', { className: 'film__choix reperes', role: 'radiogroup', ariaLabel: p.face === 'Dos' ? 'Quel film au dos ?' : 'Quel film sur l\'écran ?' }, ...touches), creer('p', { className: 'doux petit', textContent: p.donnees.illustration }))];
	};
})();
