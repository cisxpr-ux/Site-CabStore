/**
 * Les aides en image. Un appareil dessiné par nous rejoue le chemin, écran après écran : la bonne ligne s'allume, on la touche, l'écran suivant glisse. À côté, les mêmes gestes en mots.
 *   CabParcours.aide(fiche, { appareil, marque }, icones)      fiche : contenu/parcours/aides.json
 *   CabParcours.comparer({ etape, choix, images, depart, croix, prendre })      les états d'un écran ou d'un dos, de près, à la même place
 */
{
	const { creer, bouton, phrases, calme, fenetre } = CabParcours;

	/** L'appareil qui montre. Rend { racine, aller(n), jouer(), arreter() } ; dit : appelé à chaque écran. */
	function montreur({ ecrans, large }, dit) {
		const bande = creer('div', { className: 'montreur__bande' }, ...ecrans.map((e) => creer('div', { className: 'montreur__ecran' }, creer('p', { textContent: e.titre }), creer('ul', {}, ...e.lignes.map((l, i) => {
			const [nom, valeur] = [l].flat();
			return creer('li', { className: i === e.ici ? 'est-ici' : '' }, creer('span', { textContent: nom }), valeur ? creer('b', { textContent: valeur }) : creer('i'));
		})))));
		const racine = creer('div', { className: `montreur${large ? ' montreur--large' : ''}`, ariaHidden: 'true' }, creer('div', {}, bande));
		let ici = 0, suite = 0;
		const aller = (n) => {
			ici = n;
			bande.style.translate = `${-100 * n}% 0`;
			[...bande.children].forEach((e, i) => { e.classList.remove('est-vu'); if (i === n) { void e.offsetWidth; e.classList.add('est-vu'); } });
			dit(n);
		};
		const arreter = () => clearTimeout(suite);
		const jouer = () => { arreter(); suite = setTimeout(() => { if (!racine.isConnected) return; aller((ici + 1) % ecrans.length); jouer(); }, ici === ecrans.length - 1 ? 4200 : 2200); };
		return { racine, aller, jouer, arreter };
	}

	CabParcours.aide = (fiche, { appareil, marque }, { fermer: croix, bas }) => {
		const possibles = fiche.onglets.filter((o) => o.pour.includes(appareil)), autres = possibles.length ? possibles : fiche.onglets;
		const premier = autres.find((o) => Boolean(o.apple) === (marque === 'Apple')) ?? autres[0];
		const scene = creer('div', { className: 'aide__scene' });
		const onglets = creer('div', { className: 'aide__onglets reperes', role: 'group', ariaLabel: 'Quel appareil ?', hidden: autres.length < 2 }, ...autres.map((o) => { const b = bouton({ textContent: o.nom }); b.addEventListener('click', () => poser(o)); return b; }));
		function poser(o) {
			[...onglets.children].forEach((b, i) => { b.ariaPressed = String(autres[i] === o); });
			const gestes = o.ecrans.map((e, n) => { const [nom, valeur] = [e.lignes[e.ici]].flat(); return n === 0 ? [`Ouvrez ${e.titre}`, `Touchez « ${nom} ».`] : valeur ? [`Lisez « ${nom} »`, `Ici : ${valeur}.`] : [`Touchez « ${nom} »`, `Dans ${e.titre}.`]; });
			const liste = creer('ol', { className: 'aide__gestes' }, ...gestes.map(([haut, bas], n) => { const b = bouton({}, creer('strong', { textContent: haut }), creer('span', { className: 'doux', textContent: bas })); b.addEventListener('click', () => { m.arreter(); m.aller(n); }); return creer('li', {}, b); }));
			const m = montreur(o, (n) => [...liste.children].forEach((l, i) => l.firstChild.toggleAttribute('aria-current', i === n)));
			scene.replaceChildren(m.racine, liste);
			m.aller(calme() ? o.ecrans.length - 1 : 0);
			if (!calme()) m.jouer();
		}
		const f = fenetre(fiche.titre, croix, onglets, scene, fiche.note && creer('p', { className: 'aide__note' }, ...phrases(fiche.note)), fiche.sinon && creer('details', { className: 'depliant' }, creer('summary', {}, fiche.sinon.titre, CabParcours.dessin(bas, 'depliant__fleche')), creer('div', { className: 'depliant__corps' }, ...phrases(fiche.sinon.dit))));
		poser(premier);
		return f;
	};

	/** Les cercles qui montrent un défaut, en pour cent de la photo. */
	CabParcours.cercles = (defauts) => {
		const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		s.setAttribute('viewBox', '0 0 400 300');
		s.setAttribute('class', 'cercles');
		s.setAttribute('aria-hidden', 'true');
		defauts.forEach(([x, y, l, h], i) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse'); Object.entries({ cx: x * 4, cy: y * 3, rx: l * 2, ry: h * 1.5, pathLength: 1 }).forEach(([c, v]) => e.setAttribute(c, v)); e.style.setProperty('--n', i); s.append(e); });
		return s;
	};

	CabParcours.comparer = ({ etape, choix, images, depart, croix, prendre }) => {
		const photo = creer('div', { className: 'loupe__vue' }), dit = creer('div', { className: 'loupe__dit' });
		const calques = choix.map((c) => creer('img', { src: images[c.image], width: 1200, height: 900, alt: c.nom }));
		photo.append(...calques);
		photo.style.setProperty('--x', `${etape.loupe[0]}%`);
		photo.style.setProperty('--y', `${etape.loupe[1]}%`);
		const pres = bouton({ className: 'loupe__pres', ariaPressed: 'true', textContent: 'De près' }), loin = bouton({ className: 'loupe__pres', ariaPressed: 'false', textContent: 'En entier' });
		const zoomer = (oui) => { photo.classList.toggle('est-loin', !oui); pres.ariaPressed = String(oui); loin.ariaPressed = String(!oui); };
		pres.addEventListener('click', () => zoomer(true)); loin.addEventListener('click', () => zoomer(false));
		const rang = creer('div', { className: 'loupe__etats reperes', role: 'group', ariaLabel: 'État' }, ...choix.map((c) => { const b = bouton({ textContent: c.nom }); b.addEventListener('click', () => montrer(c)); return b; }));
		const valider = bouton({ className: 'bouton', textContent: 'C\'est le mien' });
		let ici = depart;
		function montrer(c) {
			ici = c;
			calques.forEach((i, n) => i.classList.toggle('est-vu', choix[n] === c));
			[...rang.children].forEach((b, n) => { b.ariaPressed = String(choix[n] === c); });
			dit.replaceChildren(creer('strong', { textContent: c.nom }), creer('span', { className: 'doux', textContent: c.texte }));
		}
		const f = fenetre('Comparer de près', croix, photo, creer('div', { className: 'loupe__zoom reperes', role: 'group', ariaLabel: 'Taille' }, pres, loin), rang, creer('div', { className: 'loupe__pied' }, dit, valider));
		f.classList.add('fenetre--loupe');
		valider.addEventListener('click', () => { f.close(); prendre(ici); });
		montrer(depart);
	};
}
