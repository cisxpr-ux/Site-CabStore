/*
 * La fiche d'un WoKp, comme dans la MEG Zone : une feuille de cahier qui s'arrache de bas en haut ; la photo, le nom et le numéro à la machine, la description au stylo. Un WoKp secret garde son nom sous le blanco.
 *   CabJeuFiche(lieu, wokp, textes, { image, jouer })   l'ouvre dans « lieu » ; image : l'adresse de sa photo, ou un canvas ; jouer : appelé par le bouton « Jouer avec … », s'il est jouable
 * C'est un popover : Échap ou un appui à côté la referment, le jeu reste dessous.
 */
window.CabJeuFiche = (lieu, w, t, { image, jouer }) => {
	const faire = (nom, classe, texte = '') => { const e = document.createElement(nom); e.className = classe; e.textContent = texte; return e; };
	const ligne = (mot, valeur, classe = '') => { const d = faire('div', `cab-fiche__ligne ${classe}`), v = document.createElement('dd'); v.append(valeur); d.append(faire('dt', '', mot), v); return d; };
	/* Les dents de la déchirure : la même ligne sert au papier et à sa bande de fibres. */
	const dents = Array.from({ length: 61 }, (_, i) => [i / .6, 9 + Math.sin(i * 1.7) * 3 + Math.sin(i * .63 + 1) * 5]);
	const nom = w.secret ? t.mystere : w.nom;
	const fiche = faire('div', 'cab-fiche'), feuille = faire('div', 'cab-fiche__feuille'), dechirure = faire('span', 'cab-fiche__dechirure'), fermer = faire('button', 'cab-fiche__fermer'), texte = faire('dl', 'cab-fiche__texte');
	fiche.popover = 'auto'; fiche.setAttribute('role', 'dialog'); fiche.setAttribute('aria-label', `${nom} ${w.numero}`);
	fiche.style.setProperty('--dents', `polygon(${dents.map(([x, y]) => `${x}% calc(var(--dechire) + ${y.toFixed(1)}px)`).join(',')},100% 200%,0 200%)`);
	fiche.style.setProperty('--fibres', `polygon(${dents.map(([x, y]) => `${x}% ${y.toFixed(1)}px`).join(',')},${[...dents].reverse().map(([x, y], i) => `${x}% ${(y + 11 + Math.sin(i * 2.3) * 4).toFixed(1)}px`).join(',')})`);
	fermer.type = 'button'; fermer.setAttribute('aria-label', t.fermer_fiche);
	fermer.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path pathLength="1" d="M3.9 2.5C6.6 6.9 13.4 12.1 16.3 17.9"/><path pathLength="1" d="M17.4 3.8C12.8 6.6 8.9 13.2 2.8 16.1"/></svg>';
	fermer.addEventListener('click', () => fiche.hidePopover());
	let photo = image; if (typeof image === 'string') { photo = new Image(); photo.src = image; photo.alt = ''; } photo.className = 'cab-fiche__photo';
	texte.append(ligne(t.nom, w.secret ? faire('span', 'cab-fiche__blanco', t.inconnu) : w.nom), ligne(t.numero, w.numero), ligne(t.description, w.description.join(' '), 'cab-fiche__ligne--description'));
	if (w.secret) texte.firstChild.lastChild.append(faire('span', 'cab-fiche__note', t.cache));
	const droite = faire('div', 'cab-fiche__droite'); droite.append(texte);
	if (jouer) { const b = faire('button', 'bouton', w.secret ? t.jouer_mystere : t.jouer_avec.replace('%s', nom)); b.type = 'button'; b.addEventListener('click', () => { fiche.hidePopover(); jouer(); }); droite.append(b); }
	feuille.append(dechirure, fermer, photo, droite); fiche.append(feuille); lieu.append(fiche);
	fiche.addEventListener('toggle', (e) => { if (e.newState === 'closed') setTimeout(() => fiche.remove(), 400); });
	fiche.showPopover();
	return fiche;
};
