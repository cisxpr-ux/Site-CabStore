/**
 * L'offre : la somme, ce qu'elle suppose, ce qu'elle deviendra si l'on attend, tout ce qui a été dit, et les questions qu'on se pose.
 *   CabParcours.offre(p)      p : { nom, parcours, etapes (celles de cet appareil), teinte, dites, estimer, image, tarif, coef, icones, dessinPanne, vosReponses, aider, jusqu_au }
 * Rien n'est inventé : « si vous attendez » lit les tarifs de David pour les mêmes modèles, un an et deux ans plus vieux ; sans eux, la courbe ne paraît pas.
 */
{
	const { creer, dessin, bouton, doux, phrases } = CabParcours, INCERTAIN = 'Je ne sais pas';
	const carte = (titre, classe, ...corps) => creer('section', { className: `parcours__carte ${classe}` }, titre && creer('h3', { className: 'titre-3', textContent: titre }), ...corps);
	const euros = (n) => creer('span', { className: 'parcours__prix', textContent: CabParcours.euros(n) });

	/** « iPhone 15 » puis « iPhone 14 » puis « iPhone 13 » : leurs prix d'aujourd'hui, dans le même état. */
	function avenir({ dites, tarif, coef }) {
		const modele = dites.Modèle ?? '', nombre = modele.match(/\d+/);
		if (!nombre) return null;
		const points = [0, 1, 2].map((n) => { const m = modele.replace(nombre[0], String(nombre[0] - n)); return { modele: m, prix: Math.floor(((tarif(m, dites.Capacité) ?? 0) * coef()) / 5) * 5 }; });
		return points.every((x) => x.prix) && points[0].prix > points[1].prix && points[1].prix > points[2].prix ? points : null;
	}
	function courbe(points) {
		const haut = points[0].prix, X = [8, 150, 292], Y = points.map((x) => 14 + (1 - x.prix / haut) * 150), trait = `M${X[0]} ${Y[0]}C${X[0] + 60} ${Y[0]} ${X[1] - 60} ${Y[1]} ${X[1]} ${Y[1]}S${X[2] - 60} ${Y[2]} ${X[2]} ${Y[2]}`;
		return creer('div', { className: 'avenir' },
			dessin(`<svg viewBox="0 0 300 ${Math.ceil(Y[2]) + 14}" aria-hidden="true"><path class="avenir__trait" pathLength="1" d="${trait}"/>${X.map((x, i) => `<circle style="--n:${i}" cx="${x}" cy="${Y[i]}" r="5"/>`).join('')}</svg>`, 'avenir__courbe'),
			creer('dl', {}, ...points.map((x, i) => creer('div', {}, creer('dt', { textContent: ['Aujourd\'hui', 'Dans un an', 'Dans deux ans'][i] }), creer('dd', {}, euros(x.prix))))));
	}

	CabParcours.offre = (p) => {
		const { nom, parcours, dites } = p, { total, lignes } = p.estimer(), reprise = nom === 'reprise';
		const appareil = dites.Modèle && !/^Je ne/.test(dites.Modèle) ? dites.Modèle : dites.Genre ?? dites.Appareil, details = [dites.Genre && dites.Genre !== appareil ? dites.Marque : '', dites.Capacité, dites.Couleur].filter((x) => x && x !== INCERTAIN && x !== 'Autre couleur').join(', ');
		/* La photo est celle du modèle, pas toujours dans sa couleur : la pastille dit la vraie. */
		const pastille = p.teinte && creer('i');
		if (pastille) pastille.style.background = p.teinte;
		const tete = creer('div', { className: 'offre__tete' }, creer('div', {}, creer('h2', { className: 'titre-2', textContent: appareil }), details && creer('p', { className: 'doux offre__details' }, pastille, details)), p.image);
		const somme = creer('strong', { className: `parcours__somme${total ? ' parcours__prix' : ''}`, textContent: total ? CabParcours.euros(total) : 'Sur devis' });
		const dessous = creer('p', { className: 'doux' }, ...phrases(total ? parcours.note : parcours.sans_tarif), total > 0 && reprise && p.jusqu_au && creer('span', { className: 'phrase', textContent: `Valable jusqu'au ${p.jusqu_au}.` }));

		/* La réparation se lit comme un ticket : une ligne par geste, puis le total. La reprise, comme un prix. */
		const principale = reprise
			? carte('', 'offre__somme', tete, creer('div', {}, creer('p', { className: 'doux', textContent: parcours.tarif }), somme, dessous))
			: carte('', 'offre__somme offre__ticket', tete, lignes.length > 0 && creer('ul', {}, ...lignes.map(([r, prix]) => creer('li', {}, dessin(p.dessinPanne(r), 'parcours__dessin'), creer('span', { textContent: r }), prix ? euros(prix) : creer('span', { className: 'doux', textContent: 'Sur devis' })))), creer('div', { className: 'offre__total' }, creer('p', { className: 'doux', textContent: parcours.tarif }), somme, dessous));

		const points = reprise && total ? avenir(p) : null;
		const flous = reprise ? p.etapes.filter((e) => [dites[e.cle ?? e.id] ?? []].flat().includes(INCERTAIN)).map((e) => e.court ?? e.id) : [];
		const compte = dites.Compte && dites.Compte !== 'Retiré';
		/* Comment être payé : les seuls moyens que David a allumés (modules/rachat). Au-delà de la limite de la loi, pas d'espèces. Un choix unique ne se demande pas, il se lit. */
		const moyens = reprise ? parcours.moyens.liste.filter((m) => m.cle !== 'especes' || total <= parcours.moyens.especes) : [];
		if (dites.Paiement && !moyens.some((m) => m.nom === dites.Paiement)) p.choisir('Paiement', '');
		const payer = moyens.length > 0 && (() => {
			const lignes = moyens.map((m) => creer(moyens.length > 1 ? 'button' : 'div', { className: 'offre__moyen', ...(moyens.length > 1 && { type: 'button', role: 'radio', ariaChecked: String(dites.Paiement === m.nom) }) }, creer('span', {}, creer('strong', { textContent: m.bonus ? `${m.nom} + ${m.bonus} %` : m.nom }), doux(m.dit)), total > 0 && m.bonus > 0 && euros(Math.round(total * (1 + m.bonus / 100))), dessin(m.dessin, 'parcours__dessin')));
			if (moyens.length > 1) lignes.forEach((l, i) => l.addEventListener('click', () => { p.choisir('Paiement', moyens[i].nom); lignes.forEach((x) => { x.ariaChecked = String(x === l); }); }));
			const liste = creer('div', { className: 'offre__moyens reperes', ...(moyens.length > 1 && { role: 'radiogroup', ariaLabel: 'Comment être payé' }) }, ...lignes);
			return carte('Comment être payé ?', 'offre__payer', liste);
		})();
		const cotes = [
			payer,
			points && carte('Et si vous attendez ?', 'offre__avenir', courbe(points), creer('p', { className: 'doux petit' }, ...phrases(`Nos prix du jour pour l'${points[1].modele} et l'${points[2].modele}.`.replace(/l'(?![AEIOUi])/g, 'le ')))),
			(flous.length > 0 || compte) && carte('À voir ensemble', 'offre__voir', creer('ul', {}, ...flous.filter((x) => x !== 'Compte').map((x) => creer('li', {}, creer('span', { textContent: x }), doux('On vérifie avec vous.'))), compte && creer('li', {}, creer('span', { textContent: 'Votre compte' }), doux(dites.Compte === 'Pas encore' ? 'À retirer avant de venir.' : 'On le retire avec vous.'))), compte && (() => { const b = bouton({ className: 'bouton bouton--doux', textContent: 'Voir comment' }); b.addEventListener('click', () => p.aider('compte')); return b; })()),
			parcours.confiance && carte('', 'offre__confiance', ...parcours.confiance.map((c) => creer('div', {}, dessin(p.icones[c.icone], 'offre__signe'), creer('strong', { textContent: c.nom }), creer('span', { className: 'doux', textContent: c.dit })))),
		].filter(Boolean);
		return creer('div', { className: `offre${cotes.length ? '' : ' offre--seule'}` }, principale, cotes.length > 0 && creer('div', { className: 'offre__cote' }, ...cotes),
			(() => { const d = p.vosReponses(), n = d.children.length; d.style.setProperty('--nombre', n % 5 === 0 ? 5 : n % 4 === 0 ? 4 : n % 3 === 0 ? 3 : 5); return carte('Vos réponses', 'offre__dit', d); })(),
			parcours.questions && creer('section', { className: 'offre__questions' }, creer('h3', { className: 'titre-3', textContent: 'Bon à savoir' }), creer('div', {}, ...parcours.questions.map((x) => creer('details', { className: 'depliant' }, creer('summary', {}, x.q, dessin(p.icones.bas, 'depliant__fleche')), creer('div', { className: 'depliant__corps' }, ...phrases(x.r)))))));
	};
}
