/**
 * Les aides en image. Un appareil (ecrans.js) rejoue le chemin, écran après écran ; on peut aussi y naviguer soi-même. À côté, les mêmes gestes en mots.
 *   CabParcours.aide(fiche, { appareil, marque }, icones, ecrans, question)      fiche : contenu/parcours/aides.json ; question : l'image du point d'interrogation
 *   CabParcours.comparer({ etape, choix, images, depart, croix, prendre })      les états d'un écran ou d'un dos, de près, à la même place
 */
{
	const { creer, bouton, phrases, calme, fenetre } = CabParcours;

	CabParcours.aide = (fiche, { appareil, marque }, { fermer: croix, bas }, ecrans, question) => {
		const possibles = fiche.onglets.filter((o) => o.pour.includes(appareil)), autres = possibles.length ? possibles : fiche.onglets;
		const premier = autres.find((o) => Boolean(o.apple) === (marque === 'Apple')) ?? autres[0];
		const scene = creer('div', { className: 'aide__scene' }), gestesDits = creer('div', {});
		const onglets = creer('div', { className: 'rail aide__onglets', role: 'group', ariaLabel: 'Quel appareil ?', hidden: autres.length < 2 }, ...autres.map((o) => { const b = bouton({ textContent: o.nom }); b.addEventListener('click', () => poser(o)); return b; }));
		function poser(o) {
			[...onglets.children].forEach((b, i) => { b.ariaPressed = String(autres[i] === o); });
			/* Les gestes : ouvrir l'application, puis une ligne par écran ; la dernière se lit, ou se touche. */
			const gestes = [[`Ouvrez ${o.app}`, o.sorte === 'mac' && o.app.startsWith('le') ? 'En haut à gauche de l\'écran.' : 'Depuis l\'écran d\'accueil.'], ...o.ecrans.map((e) => { const valeur = CabParcours.ligne(e, e.ici)[1]; return typeof valeur === 'string' && e === o.ecrans.at(-1) ? [`Lisez « ${e.ici} »`, `Ici : ${valeur}.`] : [`Touchez « ${e.ici} »`, `Dans ${e.titre}.`]; })];
			const liste = creer('ol', { className: 'aide__gestes' }, ...gestes.map(([haut, bas], n) => { const b = bouton({}, creer('strong', { textContent: haut }), creer('span', { className: 'doux', textContent: bas })); b.addEventListener('click', () => { m.arreter(); m.aller(n); }); return creer('li', {}, b); }));
			const m = CabParcours.montreur(o, ecrans, (n) => [...liste.children].forEach((l, i) => l.firstChild.toggleAttribute('aria-current', i === n)));
			scene.replaceChildren(m.racine); gestesDits.replaceChildren(liste);
			m.aller(calme() ? o.ecrans.length : 0);
			if (!calme()) m.jouer();
		}
		const sinon = fiche.sinon && creer('details', { className: 'depliant' }, creer('summary', {}, fiche.sinon.titre, CabParcours.dessin(bas, 'depliant__fleche')), creer('div', { className: 'depliant__corps' }, ...phrases(fiche.sinon.dit)));
		const f = fenetre(fiche.titre, croix, creer('div', { className: 'aide' }, scene, creer('div', { className: 'aide__mots' }, onglets, gestesDits, fiche.note && creer('p', { className: 'aide__note' }, ...phrases(fiche.note)), sinon)));
		f.querySelector('h2').classList.add('aide__titre');
		f.querySelector('h2').append(creer('img', { src: question, width: 24, height: 24, alt: '' }));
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
