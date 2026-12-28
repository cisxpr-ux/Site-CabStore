/**
 * Trouver la panne de sa console : la console, son modèle, puis ce qu'on voit. La liste et le dessin disent la même chose : toucher un signe allume sa pièce, toucher une pièce choisit son signe.
 * En bas, sur une ligne : la panne probable, quoi essayer, le prix de David ou « Sur devis », et la demande déjà remplie. L'adresse garde le choix (« #ps5/image ») : on y revient, on la partage.
 */
document.querySelectorAll('[data-consoles]').forEach((page) => {
	const D = JSON.parse(page.dataset.consoles);
	const creer = (balise, reglages = {}, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants.filter(Boolean)); return e; };
	const bouton = (reglages, clic, ...enfants) => { const b = creer('button', { type: 'button', ...reglages }, ...enfants); b.addEventListener('click', clic); return b; };
	const doux = (texte) => creer('span', { className: 'doux petit', textContent: texte });
	const svg = (boite, dedans) => `<svg viewBox="${boite}" aria-hidden="true">${dedans}</svg>`;
	let famille = D.familles[0], modele = null, signe = null, cote = 0;

	const choix = page.querySelector('.consoles__choix');
	const cases = creer('div', { className: 'consoles__cases reperes', role: 'group', ariaLabel: 'Votre console' }, ...D.familles.map((f) => {
		const [vue] = D.vues[f.dessin];
		return bouton({ className: 'consoles__case' }, () => prendre(f), creer('span', { innerHTML: svg(vue.cadre, vue.svg) }), creer('strong', { textContent: f.nom }));
	}));
	const modeles = creer('div', { className: 'consoles__modeles reperes', role: 'group', ariaLabel: 'Votre modèle' });
	const scene = creer('div', { className: 'consoles__scene' }), cotes = creer('div', { className: 'rail consoles__cotes', role: 'group', ariaLabel: 'Quel côté ?' });
	const signes = creer('div', { className: 'consoles__signes reperes', role: 'group', ariaLabel: D.signes_titre });
	const verdict = creer('div', { className: 'consoles__verdict', role: 'status' });
	choix.replaceChildren(cases, creer('div', { className: 'consoles__outil' },
		creer('div', { className: 'consoles__objet' }, modeles, scene, cotes),
		creer('div', { className: 'consoles__voir' }, creer('h2', { className: 'titre-3', textContent: D.signes_titre }), signes), verdict),
		creer('a', { className: 'lien', href: `${D.reparation}?appareil=Console`, innerHTML: D.icones.chevron }));
	choix.lastChild.prepend(D.autre);

	const vues = () => D.vues[famille.dessins?.[modele.nom] ?? famille.dessin];
	const possibles = () => D.signes[famille.signes].filter((s) => !s.sauf?.includes(modele.nom));
	const tarif = (s) => D.tarifs[`${modele.nom}|${D.colonnes[s.reparation] ?? s.reparation}`.toLowerCase()];

	/* D'office, le modèle de base (« PlayStation 5 »), le plus répandu ; sinon le premier. */
	function prendre(f, m = f.modeles.find((x) => f.debut.includes(x.nom)) ?? f.modeles[0], s = null) {
		famille = f; modele = m ?? { nom: f.nom, marque: f.marque }; cote = 0;
		signe = s && possibles().find((x) => x.cle === s) || null;
		dessiner();
	}
	/* Changer de modèle garde le signe, s'il existe aussi sur celui-là. */
	const changer = (m) => { modele = m; signe = signe && possibles().find((x) => x.cle === signe.cle) || null; dessiner(); };
	function voir(s) {
		signe = s;
		allumer();
		conclure();
		/* Au téléphone, le résultat est sous la liste : il vient à l'écran, sans la quitter. */
		verdict.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
	}

	function dessiner() {
		[...cases.children].forEach((c, i) => { c.ariaPressed = String(D.familles[i] === famille); });
		modeles.replaceChildren(...famille.modeles.map((m) => { const b = bouton({ textContent: m.nom }, () => changer(m)); b.ariaPressed = String(m === modele); return b; }));
		modeles.hidden = famille.modeles.length < 2;
		scene.replaceChildren(...vues().map((v) => creer('figure', { className: 'consoles__vue', ariaLabel: v.nom },
			creer('span', { innerHTML: svg(`0 0 ${v.large} 300`, v.svg + v.puces.map(([zone, , bord, y, px, py]) => `<path class="consoles__fil" data-fil="${zone}" d="M${bord === 'g' ? 44 : v.large - 44} ${y}L${px} ${py}"/><circle class="consoles__point" data-fil="${zone}" cx="${px}" cy="${py}" r="4"/>`).join('')) }),
			...v.puces.map(([zone, mot, bord, y]) => { const p = bouton({ className: `consoles__puce est-${bord}`, textContent: mot }, () => { const s = signe?.zone === zone ? signe : possibles().find((x) => x.zone === zone); if (s) voir(s); }); p.dataset.zone = zone; p.style.top = `${y / 3}%`; return p; }))));
		scene.style.setProperty('--large', vues()[0].large);
		scene.classList.toggle('est-seule', vues().length < 2);
		cotes.replaceChildren(...vues().map((v, i) => bouton({ textContent: v.nom }, () => tourner(i))));
		cotes.style.setProperty('--nombre', vues().length);
		cotes.hidden = vues().length < 2;
		signes.replaceChildren(...possibles().map((s) => bouton({ className: 'consoles__signe', textContent: s.nom }, () => voir(s))));
		allumer();
		conclure();
	}
	/* Au téléphone, un côté à la fois : celui de la pièce touchée. */
	function tourner(n) {
		cote = n;
		[...scene.children].forEach((v, i) => { v.classList.toggle('est-la', i === n); });
		[...cotes.children].forEach((b, i) => { b.ariaPressed = String(i === n); });
		cotes.style.setProperty('--rang', n);
	}
	function allumer() {
		const zone = signe?.zone;
		scene.querySelectorAll('[data-zone], [data-fil]').forEach((e) => { const oui = Boolean(zone) && (e.dataset.zone ?? e.dataset.fil) === zone; e.classList.toggle('est-allumee', oui); /* Une pièce que ce modèle n'a pas perd sa puce et son fil ; ce qu'on montre à travers la coque s'en va aussi. */
			const sans = !possibles().some((s) => s.zone === (e.dataset.zone ?? e.dataset.fil));
			if (e.tagName === 'BUTTON') { e.ariaPressed = String(oui); e.hidden = sans; } else if (e.dataset.fil || e.dataset.zone === 'batterie') e.style.display = sans ? 'none' : ''; });
		[...signes.children].forEach((b, i) => { b.ariaPressed = String(possibles()[i] === signe); });
		const la = vues().findIndex((v) => v.puces.some(([z]) => z === zone));
		tourner(zone && !vues()[cote].puces.some(([z]) => z === zone) ? la : cote);
		/* Une ancre qui n'est pas à nous (« #test ») reste, tant qu'on n'a rien touché. */
		if (!signe && famille === D.familles[0] && location.hash && !D.familles.some((f) => location.hash.slice(1).split('/')[0] === f.cle)) return;
		history.replaceState(history.state, '', signe || famille !== D.familles[0] ? `#${famille.cle}${signe ? `/${signe.cle}` : ''}` : location.pathname + location.search);
	}
	const fait = (titre, texte) => creer('div', { className: 'consoles__fait' }, doux(titre), creer('p', { textContent: texte }));
	function conclure() {
		verdict.classList.toggle('est-vide', !signe);
		if (!signe) { verdict.replaceChildren(creer('div', { className: 'consoles__panne' }, creer('div', {}, creer('strong', { textContent: D.attente.titre }), doux(D.attente.dit)))); return; }
		const s = signe, prix = tarif(s), adresse = new URL(D.reparation);
		Object.entries({ appareil: famille.type, marque: modele.marque, modele: modele.nom, reparations: s.reparation }).forEach(([cle, valeur]) => valeur && adresse.searchParams.set(cle, valeur));
		const guide = D.guides[s.guide] && (!s.guide.startsWith('ps5') || famille.cle === 'ps5') && creer('a', { className: 'lien', href: D.guides[s.guide], innerHTML: D.icones.chevron });
		if (guide) guide.prepend(D.guide);
		const tester = s.tester && window.CabTestManette && bouton({ className: 'lien', innerHTML: D.icones.chevron }, essayer);
		if (tester) tester.prepend('Tester ma manette');
		verdict.replaceChildren(
			creer('div', { className: 'consoles__panne' }, creer('span', { className: 'consoles__dessin', innerHTML: D.pannes[s.reparation] }), creer('div', {}, s.panne && doux(D.probable), creer('strong', { textContent: s.panne ?? D.ensemble }), doux(D.confirme))),
			creer('div', { className: 'consoles__faits' }, fait(D.essai, s.essai), s.aussi && fait(D.aussi, s.aussi)),
			creer('div', { className: 'consoles__suite' }, creer('div', { className: 'consoles__prix' }, doux(D.prix), prix ? creer('strong', { className: 'prix-etiquette', textContent: `${prix.toLocaleString('fr-FR')} €` }) : creer('strong', { textContent: 'Sur devis' })), creer('a', { className: 'bouton', href: adresse, textContent: D.bouton }), tester || guide));
	}

	/* Le test de manette mène à la panne qu'il a trouvée, sur la manette qu'il a reconnue. */
	const manette = D.familles.find((f) => f.type === 'Manette');
	function essayer() {
		CabTestManette({ vues: D.vues, marques: D.marques, croix: D.icones.fermer, connue: famille === manette ? modele.nom : '', fini(trouve, nom) {
			if (!trouve) return;
			prendre(manette, manette.modeles.find((m) => m.nom === nom) ?? (famille === manette ? modele : undefined), trouve);
			page.scrollIntoView();
		} });
	}
	const lancer = document.querySelector('[data-tester]');
	if (lancer && window.CabTestManette) { lancer.hidden = false; lancer.addEventListener('click', essayer); }

	const lire = () => { const [f, s] = location.hash.slice(1).split('/'); return [D.familles.find((x) => x.cle === f), s]; };
	const [depart, vu] = lire();
	prendre(depart ?? famille, undefined, vu);
	addEventListener('hashchange', () => { const [f, s] = lire(); if (f) prendre(f, undefined, s); });
});
