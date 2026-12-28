/*
 * Un appareil dessiné par nous, où l'on navigue pour de vrai : l'écran d'accueil, l'application des réglages, puis chaque écran du chemin (Clément, 28/12/2026, 11 h 33). Un iPhone pousse ses écrans, un iPad garde ses réglages à gauche, un Android a ses groupes ronds.
 *   CabParcours.montreur(onglet, ecrans, dit)      onglet : contenu/parcours/aides.json ; ecrans : cab_parcours_ecrans() ; dit : appelé à chaque écran
 *     rend { racine, aller(n), jouer(), arreter() }      n : 0 l'accueil, 1 le premier écran…
 * Une ligne : « Général », ["Wi-Fi", "Maison"] avec sa valeur, ["Mode avion", false] avec son bouton à glisser, « - » un autre groupe, « =Votre nom » la carte du compte, « !Se déconnecter » en rouge.
 * Il joue le chemin tout seul, en boucle. Dès qu'on y touche, il s'arrête : la bonne ligne avance, le retour revient, les autres ne font rien.
 */
{
	const { creer, bouton } = CabParcours;
	const mot = (l) => [l].flat()[0].replace(/^[=!]/, '');
	/** La ligne d'un écran, par son nom : [nom, valeur]. */
	CabParcours.ligne = (e, nom) => [e.lignes.find((l) => mot(l) === nom)].flat();

	CabParcours.montreur = ({ sorte, app, ecrans }, { lignes: ICONES, accueil, dessins }, dit) => {
		const dessin = (n, classe) => creer('i', { className: classe, innerHTML: dessins[n] });
		const deux = sorte === 'ipad', bandes = [];
		let ici = 0, suite = 0;

		function ligne(l, e, avance) {
			const [brut, valeur] = [l].flat(), nom = mot(l), lui = nom === e.ici && avance, [icone, teinte] = (e === ecrans[0] && ICONES[nom]) || [];
			const r = lui ? bouton({ className: 'est-ici' }) : creer('div', {});
			if (brut[0] === '=') r.classList.add('est-compte');
			if (brut[0] === '!') r.classList.add('est-rouge');
			if (icone) { const i = dessin(icone, 'montreur__icone'); i.style.setProperty('--teinte', teinte); r.append(i); }
			r.append(brut[0] === '=' ? creer('span', {}, creer('strong', { textContent: nom }), creer('small', { textContent: 'Mon compte' })) : creer('span', { textContent: nom }));
			if (typeof valeur === 'boolean') r.append(creer('i', { className: `montreur__glisse${valeur ? ' est-oui' : ''}` }));
			else if (valeur) r.append(creer('b', { textContent: valeur }));
			if (typeof valeur !== 'boolean' && brut[0] !== '!' && (!valeur || e === ecrans[0]) && sorte !== 'android') r.append(dessin('chevron', 'montreur__suite'));
			if (lui) r.addEventListener('click', () => { arreter(); if (ici < ecrans.length) aller(ici + 1); });
			return creer('li', {}, r);
		}
		const groupes = (e, avance) => { const g = [[]]; e.lignes.forEach((l) => (l === '-' ? g.push([]) : g.at(-1).push(l))); return g.map((x) => creer('ul', {}, ...x.map((l) => ligne(l, e, avance)))); };
		const retour = (n) => { const b = bouton({ className: 'montreur__retour', ariaLabel: 'Retour' }, dessin('gauche', '')); b.addEventListener('click', () => { arreter(); aller(n - 1); }); return b; };
		const page = (e, n, avance = true) => creer('div', { className: 'montreur__page' }, creer('p', { className: 'montreur__titre' }, (n > 1 && !(deux && n < 3)) && retour(n), creer('span', { textContent: e.titre })), ...groupes(e, avance));

		/* L'accueil : quelques applications ; celle des réglages se touche. */
		const ouvrir = (nom, icone, teinte) => { const lui = !nom, b = lui ? bouton({ className: 'est-ici' }) : creer('div', {}), i = dessin(icone, ''); i.style.setProperty('--teinte', teinte); b.append(i, creer('span', { textContent: nom || (app.startsWith('le') ? 'Menu' : app) })); if (lui) b.addEventListener('click', () => { arreter(); aller(1); }); return b; };
		bandes.push(creer('div', { className: 'montreur__ecran montreur__accueil' }, creer('div', {}, ...accueil.map((a) => ouvrir(...a)))));
		ecrans.forEach((e, i) => {
			if (!deux) { bandes.push(creer('div', { className: 'montreur__ecran' }, page(e, i + 1))); return; }
			/* L'iPad : les réglages restent à gauche, la ligne ouverte y est allumée ; à droite, l'écran. */
			const cote = page(ecrans[0], 1, i === 0); if (i > 0) [...cote.querySelectorAll('li > *')].find((r) => r.textContent.startsWith(ecrans[0].ici))?.classList.add('est-ouverte');
			bandes.push(creer('div', { className: 'montreur__ecran montreur__ecran--deux' }, cote, i ? page(e, i + 1) : creer('div', { className: 'montreur__page' }, creer('p', { className: 'montreur__titre' }, creer('span', { textContent: 'Wi-Fi' })), creer('ul', {}, ligne(['Wi-Fi', true], e, false), ligne(['Maison', 'Connecté'], e, false)))));
		});
		const statut = creer('div', { className: 'montreur__statut', ariaHidden: 'true' }, dessin('reseau', ''), dessin('wifi', ''), dessin('batterie', ''));
		const racine = creer('div', { className: `montreur montreur--${sorte}`, role: 'group', ariaLabel: `${app} : essayez` }, creer('div', { className: 'montreur__verre' }, ...bandes, statut));

		function aller(n) {
			ici = n;
			bandes.forEach((b, i) => { b.classList.toggle('est-avant', i < n); b.classList.toggle('est-apres', i > n); b.classList.toggle('est-vu', i === n); b.inert = i !== n; });
			dit(n);
		}
		const arreter = () => { clearTimeout(suite); racine.classList.add('est-a-lui'); };
		const jouer = () => { clearTimeout(suite); suite = setTimeout(() => { if (!racine.isConnected) return; aller((ici + 1) % bandes.length); jouer(); }, ici === bandes.length - 1 ? 4200 : 2200); };
		return { racine, aller, jouer, arreter };
	};
}
