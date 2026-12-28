/* Le magasin : un jour, une heure ; la droite dit si c'est ouvert. Les horaires se lisent dans magasins.js (CabHoraires). Tout est à l'heure du magasin. */
document.querySelectorAll('[data-venir]').forEach((ici) => {
	const carte = ici.closest('.outil'), $ = (q) => carte.querySelector(q), heure = $('.lieu__moment input'), jours = $('[data-jours]'), H = CabHoraires, semaine = H.lire(ici.dataset.horairesLieu), dire = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
	const debut = H.maintenant(), sept = Array.from({ length: 7 }, (_, n) => new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + n));
	let jour = sept[0], raison = $('[data-raisons] [aria-pressed=true]');
	const plages = (d) => semaine[d.getDay()] ?? [], ouvert = (d, m) => plages(d).some(([a, b]) => m >= a && m < b), moment = () => new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), Math.floor(heure.value / 60), heure.value % 60);

	function montrer() {
		const m = +heure.value, la = plages(jour), oui = ouvert(jour, m), fete = CabFerie(jour), suite = la.find(([a]) => a > m), quand = moment();
		$('[data-jour-dit]').textContent = CabDate(jour, { weekday: 'long', day: 'numeric', month: 'long' }); $('[data-heure-dit]').textContent = dire(m);
		$('[data-etat]').textContent = fete ? 'Jour férié' : oui ? 'Ouvert' : 'Fermé';
		$('[data-etat-suite]').textContent = fete ? 'Appelez avant de venir.' : oui ? `Jusqu'à ${dire(la.find(([a, b]) => m >= a && m < b)[1])}` : suite ? `Ouvre à ${dire(suite[0])}` : la.length ? `A fermé à ${dire(la.at(-1)[1])}` : 'Toute la journée';
		carte.classList.toggle('est-ferme', !oui || fete);
		jours.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', sept[n] === jour));
		/* La piste : pleine aux heures d'ouverture. */
		const part = (v) => `${(v - heure.min) / (heure.max - heure.min) * 100}%`;
		heure.style.setProperty('--piste', `linear-gradient(90deg, var(--touche) 0 0${la.map(([a, b]) => `, var(--touche) ${part(a)}, var(--choix) ${part(a)} ${part(b)}, var(--touche) ${part(b)}`).join('')})`);
		heure.setAttribute('aria-valuetext', `${dire(m)}, ${oui ? 'ouvert' : 'fermé'}`);
		noter(quand);
	}
	/* Le rendez-vous à mettre dans son agenda : une demi-heure, à l'heure de Paris. */
	function noter(d) {
		const lien = $('[data-agenda]'); if (!lien) return;
		const deux = (n) => String(n).padStart(2, '0'), jma = (x) => `${x.getFullYear()}${deux(x.getMonth() + 1)}${deux(x.getDate())}T${deux(x.getHours())}${deux(x.getMinutes())}00`, nu = (t) => t.replace(/([,;\\])/g, '\\$1'), liste = JSON.parse(raison.dataset.apporter).map(([a, b]) => `${a} : ${b}`).join('\\n');
		const texte = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cab Store//FR', 'BEGIN:VEVENT', `UID:${jma(d)}-${raison.dataset.valeur}@cabstore`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Europe/Paris:${jma(d)}`, `DTEND;TZID=Europe/Paris:${jma(new Date(+d + 18e5))}`, `SUMMARY:${nu(`${ici.dataset.nom}, ${raison.textContent.trim().toLowerCase()}`)}`, `LOCATION:${nu(ici.dataset.adresse)}`, `DESCRIPTION:À apporter\\n${nu(liste).replace(/\\\\n/g, '\\n')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
		lien.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(texte)}`;
	}
	function apporter() {
		$('[data-apporter-liste]').replaceChildren(...JSON.parse(raison.dataset.apporter).map(([quoi, dit]) => { const l = document.createElement('div'); l.append(Object.assign(document.createElement('dt'), { textContent: quoi }), Object.assign(document.createElement('dd'), { textContent: dit })); return l; }));
	}
	$('[data-raisons]').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; raison = b; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); apporter(); if (heure) noter(moment()); });
	apporter();
	if (!heure) return;

	jours.append(...sept.map((d) => {
		const b = Object.assign(document.createElement('button'), { type: 'button', className: plages(d).length && !CabFerie(d) ? '' : 'est-ferme' });
		b.append(Object.assign(document.createElement('span'), { textContent: CabDate(d, { weekday: 'short' }).replace('.', '') }), Object.assign(document.createElement('strong'), { textContent: d.getDate() })); b.setAttribute('aria-label', CabDate(d, { weekday: 'long', day: 'numeric', month: 'long' }));
		b.addEventListener('click', () => { jour = d; if (!ouvert(d, +heure.value) && plages(d).length) heure.value = plages(d)[0][0] + 60; montrer(); });
		return b;
	}));
	/* On arrive sur maintenant si c'est ouvert, sinon une heure après la prochaine ouverture. */
	const tout = debut.getHours() * 60 + debut.getMinutes();
	if (ouvert(debut, tout) && !CabFerie(sept[0])) heure.value = tout;
	else { const d = sept.find((x, n) => !CabFerie(x) && plages(x).some(([a]) => n || a > tout)); if (d) { jour = d; heure.value = plages(d).find(([a]) => d !== sept[0] || a > tout)[0] + 60; } }
	heure.addEventListener('input', montrer); montrer();
});
