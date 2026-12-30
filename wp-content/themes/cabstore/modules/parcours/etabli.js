/**
 * L'établi : l'appareil de la personne, posé à gauche de la question, et qui change à chaque réponse. Un téléphone est en 3D : il prend sa couleur, se retourne quand on parle de son dos, se casse quand on le dit cassé, s'ouvre quand on parle de ses pièces. Tout autre appareil est en photo.
 * Et dans l'autre sens : casser l'écran sur le téléphone, ou toucher une pièce, coche la réponse à droite.
 *   const e = CabParcours.etabli({ couleurs, etapes, teintes, icones, toucher })     toucher( nom du choix ) : comme un doigt sur la réponse
 *   e.boite                                                                     l'élément à poser dans la page
 *   e.poser({ etape, reponses, image, choix })                                  à chaque étape et à chaque réponse
 * Ce qu'une étape montre s'écrit dans contenu/parcours : « etabli » (ecran, dos ou ouvert), et « sort » sur un choix, la pièce qui sort du rang.
 * Les deux scènes sont celles de nos outils (extension/scene/reprise.js, reparation.js) : même téléphone, mêmes gestes.
 */
CabParcours.etabli = ({ couleurs, etapes, teintes, icones, toucher }) => {
	const { creer, bouton, dessin } = CabParcours, D = window.KoMoteur?.donnees, large = matchMedia('(min-width: 861px)');
	const titre = creer('h3'), detail = creer('p'), aide = creer('p', { className: 'etabli__aide' }), photo = creer('div', { className: 'etabli__photo' });
	const retourner = bouton({ hidden: true, innerHTML: `<i>${icones.retourner}</i>` }, creer('span', { textContent: 'Voir l\'autre côté' }));
	retourner.setAttribute('data-retourner', '');
	const scene = creer('div', { className: 'ko__scene' }, creer('div', { className: 'ko__mots' }, titre, detail, aide), photo);
	const boite = creer('aside', { className: 'etabli ko est-3d', ariaLabel: 'Votre appareil' }, scene);
	boite.style.setProperty('--ko-vif', couleurs[0]);
	boite.style.setProperty('--ko-fond', couleurs[1]);
	const FACES = Object.fromEntries(['ecran', 'dos'].map((f) => [f, etapes.find((e) => e.etabli === f && e.photos)])), etat = (face, r) => Math.max(0, FACES[face]?.choix.findIndex((c) => c.nom === r[FACES[face].id]) ?? 0);
	let ici = {}, vues = {}, modele = null, couleur = '';

	/* Une vue : le téléphone fermé, ou ouvert. Elle naît la première fois qu'on en a besoin, et parle à sa scène comme le fait l'outil (extension/ko.js). */
	function vue(sorte) {
		if (vues[sorte]) return vues[sorte];
		const suivis = [], ouvert = sorte === 'ouvert', racine = creer('div', { className: 'etabli__vue' }, creer('div', { className: 'ko__plateau' }));
		if (ouvert) {
			racine.insertAdjacentHTML('beforeend', '<svg class="ko__fils" aria-hidden="true"></svg>');
			if (large.matches) racine.append(creer('div', { className: 'ko__pieces', role: 'group', ariaLabel: 'Les pièces' }, ...Object.entries(D.pieces).map(([cle, mot]) => { const b = bouton({ textContent: mot, ariaPressed: 'false' }); b.dataset.piece = cle; b.addEventListener('click', () => o.basculer(cle)); return b; })));
		} else racine.append(creer('div', { className: 'ko__gestes' }, retourner));
		const o = {
			/* Le nom en haut, le geste en bas : l'appareil se tient entre les deux (Clément, 30/12/2026, 0 h 53). */
			mots: !ouvert, racine, doigt: matchMedia('(pointer: coarse)').matches, choix: {}, sur: (f) => suivis.push(f),
			get modele() { return modele; },
			/* On n'abîme que ce dont on parle. */
			permis: (face) => ici.etape === FACES[face],
			changer(quoi) {
				o.pose({ ...o.choix, ...quoi }, 'verre');
				for (const face of ['ecran', 'dos']) if (face in quoi) toucher(FACES[face].choix[quoi[face]].nom);
			},
			basculer(piece) {
				const siens = ici.choix.filter((c) => c.sort === piece), pris = siens.filter((c) => dites().includes(c.nom));
				(pris.length ? pris : siens.slice(0, 1)).forEach((c) => toucher(c.nom));
			},
			pose(choix, qui = '') { const avant = o.choix; o.choix = choix; suivis.forEach((f) => f(choix, avant, qui)); },
		};
		vues[sorte] = { o, racine, async lever() {
			if (this.levee) return;
			this.levee = true;
			try { await KoMoteur(); (ouvert ? KoSceneReparation : KoSceneReprise)(o); racine.classList.add('est-prete'); retourner.hidden = false; this.tourner(); } catch (rate) { console.warn('Établi : sans 3D.', rate); }
		}, tourner() { if (!ouvert) o.scene?.tourner(ici.etape.etabli === 'dos'); } };
		photo.after(racine);
		return vues[sorte];
	}
	const dites = () => [ici.reponses[ici.etape.cle ?? ici.etape.id] ?? []].flat();

	function poser({ etape, reponses, image, choix = [] }) {
		const autre = ici.etape !== etape, connu = reponses.Appareil === 'Smartphone' && D?.modeles.find((m) => m.nom === reponses['Modèle']);
		ici = { etape, reponses, choix };
		titre.textContent = [reponses['Modèle'], reponses.Genre, reponses.Marque, reponses.Appareil].find((x) => x && !/^(Je ne|Autre)/.test(x)) ?? 'Votre appareil';
		detail.textContent = [reponses.Capacité, reponses.Couleur].filter((x) => x && !/^(Je ne|Autre|Une autre)/.test(x)).join(', ');
		boite.classList.toggle('est-connu', Boolean(connu));
		photo.hidden = Boolean(connu);
		if (!connu) { photo.replaceChildren(...[image].filter(Boolean)); aide.textContent = ''; Object.values(vues).forEach((v) => { v.racine.hidden = true; }); return; }
		if (modele?.nom !== connu.nom || couleur !== reponses.Couleur) { couleur = reponses.Couleur; const teinte = teintes[couleur]; modele = { ...connu, allure: teinte ? { ...connu.allure, teinte } : connu.allure }; }
		const sorte = etape.etabli === 'ouvert' ? 'ouvert' : 'ferme', v = vue(sorte);
		Object.entries(vues).forEach(([s, w]) => { w.racine.hidden = s !== sorte; });
		aide.textContent = Object.values(FACES).includes(etape) ? 'Touchez pour casser.' : sorte === 'ouvert' && choix.some((c) => c.sort) ? 'Touchez une pièce.' : '';
		aide.hidden = !aide.textContent;
		const sorties = [...new Set([...choix.filter((c) => dites().includes(c.nom)).map((c) => c.sort), etape.sort].filter(Boolean))];
		v.o.pose(sorte === 'ouvert' ? { modele, pieces: sorties, essais: {} } : { modele, ecran: etat('ecran', reponses), dos: etat('dos', reponses), marche: reponses['Démarrage'] !== 'Non' });
		v.racine.querySelectorAll('[data-piece]').forEach((b) => { b.disabled = !choix.some((c) => c.sort === b.dataset.piece); b.ariaPressed = String(sorties.includes(b.dataset.piece)); });
		v.lever();
		if (autre) v.tourner();
	}
	return { boite, poser };
};
