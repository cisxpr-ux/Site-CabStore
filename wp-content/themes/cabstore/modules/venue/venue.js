/**
 * Choisir quand venir : maintenant si le magasin est ouvert, sinon un jour, puis une heure, d'après ses horaires. L'heure est toujours celle du magasin.
 *   CabVenue({ horaires, quand, change, rappel, depart })     rend l'élément ; change(valeur, mots) : « maintenant », « 2026-12-28T10:30 », « rappel » ou vide
 */
window.CabVenue = ({ horaires, quand = '', change = () => {}, rappel = false, depart = '' }) => {
	const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'], PAS = 30, minutes = (h) => +h.split(':')[0] * 60 + +h.split(':')[1];
	const creer = (balise, reglages = {}, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants.filter(Boolean)); return e; };
	const semaine = Object.fromEntries(horaires.split('\n').map((l) => [l.split(':')[0].trim().toLowerCase(), [...l.matchAll(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g)].map((p) => [minutes(p[1]), minutes(p[2])])]));
	const dire = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`, deux = (n) => String(n).padStart(2, '0');
	/* L'heure qu'il est à Paris, lue comme une date ordinaire. */
	const ici = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })), la = ici.getHours() * 60 + ici.getMinutes();
	const jours = [];
	for (let n = 0; n < 15 && jours.length < 6; n += 1) {
		const date = new Date(ici.getFullYear(), ici.getMonth(), ici.getDate() + n), heures = [];
		for (const [ouvre, ferme] of semaine[JOURS[date.getDay()].toLowerCase()] ?? []) for (let m = ouvre; m <= ferme - PAS; m += PAS) if (n || m >= la + PAS) heures.push(m);
		if (heures.length) jours.push({ date, heures, cle: `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`, nom: n === 0 ? 'Aujourd\'hui' : n === 1 ? 'Demain' : JOURS[date.getDay()] });
	}
	const plage = (semaine[JOURS[ici.getDay()].toLowerCase()] ?? []).find(([o, f]) => la >= o && la < f - 10);
	let mode = quand === 'maintenant' || quand === 'rappel' ? quand : quand ? 'jour' : depart, jour = jours.find((j) => quand.startsWith(j.cle)) ?? null, heure = jour ? minutes(quand.slice(11)) : null;

	const bouton = (haut, bas, clic, plus = {}) => { const b = creer('button', { type: 'button', ...plus }, creer('strong', { textContent: haut }), bas && creer('span', { textContent: bas })); b.addEventListener('click', clic); return b; };
	const annoncer = () => {
		if (mode === 'maintenant') change('maintenant', 'Maintenant');
		else if (mode === 'rappel') change('rappel', 'Rappelez-moi');
		else if (jour && heure !== null) change(`${jour.cle}T${deux(Math.floor(heure / 60))}:${deux(heure % 60)}`, `${CabDate(jour.date, { weekday: 'long', day: 'numeric', month: 'long' })} à ${dire(heure)}`);
		else change('', '');
	};
	const modes = creer('div', { className: 'venue__modes reperes', role: 'group', ariaLabel: 'Comment' }), file = creer('div', { className: 'venue__jours reperes', role: 'group', ariaLabel: 'Jour' }), grille = creer('div', { className: 'venue__heures' });
	const choisir = (m) => () => { mode = m; if (m !== 'jour') { jour = null; heure = null; } dessiner(); annoncer(); };
	function dessiner() {
		const suivant = jours[0];
		modes.replaceChildren(...[
			bouton('Je viens maintenant', plage ? `Ouvert jusqu'à ${dire(plage[1])}` : suivant && `Fermé, ouvre ${suivant.nom.replace(/^Demain/, 'demain')} à ${dire(suivant.heures[0])}`, choisir('maintenant'), { disabled: !plage }),
			bouton('Je choisis une heure', 'On vous attend.', choisir('jour')),
			rappel && bouton('Rappelez-moi', 'On fixe l\'heure ensemble.', choisir('rappel')),
		].filter(Boolean));
		[...modes.children].forEach((b, i) => { b.ariaPressed = String(['maintenant', 'jour', 'rappel'][i] === mode); });
		file.hidden = grille.hidden = mode !== 'jour';
		if (mode !== 'jour') return;
		file.replaceChildren(...jours.map((j) => bouton(j.nom, CabDate(j.date, { day: 'numeric', month: 'short' }), () => { jour = j; heure = null; dessiner(); annoncer(); }, { ariaPressed: String(j === jour) })));
		const partie = (titre, heures) => {
			if (!heures.length) return null;
			const rang = creer('div', { className: 'reperes' }, ...heures.map((m) => bouton(dire(m), '', () => { heure = m; dessiner(); annoncer(); }, { ariaPressed: String(m === heure) })));
			return creer('div', {}, creer('p', { textContent: titre }), rang);
		};
		grille.replaceChildren(...(jour ? [partie('Matin', jour.heures.filter((m) => m < 720)), partie('Après-midi', jour.heures.filter((m) => m >= 720))].filter(Boolean) : []));
	}
	dessiner();
	return creer('div', { className: 'venue' }, modes, file, grille);
};
