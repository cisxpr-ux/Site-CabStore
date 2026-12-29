/* Nos outils : une fenêtre, un onglet ouvert à la fois. Chaque outil vit dans son fichier : reprise et réparation (extension/), conseil.js, lieu.js. Ici, les onglets et le tiroir des modèles. */
const DONNEES = JSON.parse(document.getElementById('modeles').dataset.donnees);
const versParcours = (outil, reponses) => {
	const adresse = new URL(DONNEES.pages[outil]);
	Object.entries(reponses).forEach(([cle, valeur]) => { if (valeur) adresse.searchParams.set(cle, valeur); });
	return adresse;
};

/* La reprise conseille la réparation, ou l'inverse : sa fenêtre s'ouvre. */
addEventListener('ko:conseil', ({ target, detail }) => target.closest('.bureau')?.querySelector(`[role=tab][aria-controls="outil-${detail.outil}"]`).click());

document.querySelectorAll('.bureau').forEach((bureau) => {
	const onglets = [...bureau.querySelectorAll('[role=tab]')];
	const ouvrir = (choisi) => {
		onglets.forEach((o) => {
			const ici = o === choisi, fenetre = document.getElementById(o.getAttribute('aria-controls'));
			o.setAttribute('aria-selected', ici);
			o.tabIndex = ici ? 0 : -1;
			fenetre.classList.toggle('est-ouvert', ici);
			if (ici) dispatchEvent(new Event('ko:montrer'));
			/* L'onglet pris a la couleur de son outil. */
			if (ici) bureau.style.setProperty('--appli', fenetre.style.getPropertyValue('--appli'));
		});
	};
	onglets.forEach((o, n) => {
		o.addEventListener('click', () => ouvrir(o));
		o.addEventListener('keydown', (e) => {
			const pas = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
			if (!pas) return;
			e.preventDefault();
			const suivant = onglets[(n + pas + onglets.length) % onglets.length];
			ouvrir(suivant);
			suivant.focus();
		});
	});
	ouvrir(onglets[0]);
});

/*
 * Le tiroir des modèles, en deux temps (Clément, 29/12/2026, 20 h 29 : « un truc plus propre, qui présente la marque ») : le mur des marques, chacune par son signe ; puis les appareils de celle qu'on touche, une famille à la fois.
 * Écrire dans le champ cherche partout, quelle que soit la marque ouverte. La flèche ramène au mur.
 */
(() => {
	const tiroir = document.getElementById('modeles');
	const { modeles, tarifs, photos, signes } = DONNEES;
	const champ = tiroir.querySelector('input'), retour = tiroir.querySelector('[data-retour]'), corps = tiroir.querySelector('[data-liste]');
	const FAMILLES = { Smartphone: 'Téléphones', Tablette: 'Tablettes', Ordinateur: 'Ordinateurs', Montre: 'Montres', Console: 'Consoles', Manette: 'Manettes' };
	const chevron = tiroir.querySelector('template').innerHTML;
	const creer = (balise, reglages, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants); return e; };
	/* Marque => ses familles, dans l'ordre de contenu/parcours/modeles.json. */
	const marques = new Map();
	Object.entries(modeles).forEach(([appareil, siennes]) => Object.entries(siennes).forEach(([marque, liste]) => { if (liste.length) marques.set(marque, { ...marques.get(marque), [appareil]: liste }); }));
	/* Le signe d'une marque ; plus de trois fois plus large que haut, c'est son nom écrit : il se suffit. Sans signe, son nom. */
	const nommer = (marque) => {
		const [src, ratio] = signes[marque] ?? [], mot = creer('span', { textContent: marque, className: ratio > 3 ? 'cache' : '' });
		if (!src) return [mot];
		const i = creer('i', { className: 'signe-marque' }); i.style.setProperty('--signe', `url("${src}")`); i.style.setProperty('--ratio', ratio);
		return [i, mot];
	};
	const ligne = (outil, nom, choix = {}) => {
		const prix = outil === 'reprise' && tarifs.reprise[nom.toLowerCase()];
		const l = creer('a', { className: 'modele-ligne', href: versParcours(outil, choix) }, creer('strong', { textContent: nom }), ...(photos[nom] ? [creer('img', { src: photos[nom], width: 40, height: 40, alt: '', loading: 'lazy' })] : []), ...(prix ? [creer('span', { className: 'est-prix', textContent: `Jusqu'à ${prix} €` })] : []));
		l.insertAdjacentHTML('beforeend', chevron);
		return l;
	};
	let ouvert, marque = '', famille = '', seuls = null, mur, tete, familles, groupes = [], autre;

	function montrer() {
		const mots = champ.value.trim().toLowerCase().split(/\s+/).filter(Boolean), cherche = mots.length > 0, liste = cherche || Boolean(marque || seuls);
		let reste = 0;
		groupes.forEach((g) => {
			g.lignes.forEach((l) => { l.hidden = cherche ? !mots.every((m) => `${g.marque} ${g.famille} ${l.firstChild.textContent}`.toLowerCase().includes(m)) : seuls ? !seuls.includes(l.firstChild.textContent) : g.marque !== marque || g.famille !== famille; });
			g.el.hidden = g.lignes.every((l) => l.hidden);
			reste += g.el.hidden ? 0 : 1;
		});
		mur.hidden = liste; retour.hidden = !liste;
		tete.hidden = familles.hidden = !marque || cherche || Boolean(seuls);
		familles.hidden ||= familles.childElementCount < 2;
		[...familles.children].forEach((b) => b.setAttribute('aria-pressed', b.value === famille));
		/* Au mur, « Une autre » a déjà sa case. */
		autre.hidden = !liste || (!marque && reste > 0);
		corps.scrollTop = 0;
	}
	function ouvrirMarque(m) {
		marque = m; [famille] = Object.keys(marques.get(m));
		tete.replaceChildren(...nommer(m));
		familles.replaceChildren(...Object.keys(marques.get(m)).map((f) => { const b = creer('button', { type: 'button', value: f, textContent: FAMILLES[f] ?? f }); b.addEventListener('click', () => { famille = f; montrer(); }); return b; }));
		montrer(); tete.focus({ preventScroll: true });
	}
	function montrerListe(outil, ceux = null) {
		ouvert = outil; seuls = ceux; marque = ''; champ.value = '';
		mur = creer('div', { className: 'marques' }, ...[...marques.keys()].map((m) => { const b = creer('button', { type: 'button', value: m }, ...nommer(m)); b.addEventListener('click', () => ouvrirMarque(m)); return b; }), creer('a', { href: versParcours(outil, {}) }, creer('span', { textContent: 'Une autre' })));
		tete = creer('h2', { className: 'marque-tete', tabIndex: -1 });
		familles = creer('div', { className: 'familles', role: 'group', ariaLabel: 'Le type d\'appareil' });
		groupes = [...marques].flatMap(([m, siennes]) => Object.entries(siennes).map(([f, noms]) => { const lignes = noms.map((modele) => ligne(outil, modele, { appareil: f, marque: m, modele })), el = creer('section', { className: 'colle', ariaLabel: `${m}, ${FAMILLES[f] ?? f}` }, ...lignes); return { marque: m, famille: f, lignes, el }; }));
		autre = creer('div', { className: 'colle modeles-autre' }, ligne(outil, 'Un autre appareil'));
		corps.replaceChildren(mur, tete, familles, ...groupes.map((g) => g.el), autre);
		montrer();
		tiroir.showModal();
	}
	retour.addEventListener('click', () => { champ.value = ''; marque = ''; seuls = null; montrer(); });
	document.addEventListener('click', (e) => { const bouton = e.target.closest('[data-modeles]'); if (bouton) montrerListe(bouton.dataset.modeles); });
	/* Vendre et Réparer montrent cette liste-ci à la place de la leur. Reconnu, mais plusieurs possibles : ceux-là seuls. */
	addEventListener('ko:liste', (e) => { e.preventDefault(); montrerListe(e.detail.outil, e.detail.seuls); });
	corps.addEventListener('click', (e) => {
		const nom = e.target.closest('section .modele-ligne')?.firstChild.textContent;
		if (!nom) return;
		/* L'outil prend le modèle s'il le connaît ; sinon, le lien mène au parcours. */
		const image = e.target.closest('.modele-ligne').querySelector('img');
		const choix = { modele: nom, prix: ouvert === 'reprise' ? tarifs.reprise[nom.toLowerCase()] : 0, photo: image?.src };
		/* L'ancien appareil (modules/ancien) passe d'abord : c'est lui qu'on a touché. */
		document.dispatchEvent(new CustomEvent('cab:modele', { detail: choix }));
		if (!choix.pris) document.querySelector(`[data-ko=${ouvert}]`)?.dispatchEvent(new CustomEvent('ko:poser', { detail: choix }));
		if (!choix.pris) return;
		e.preventDefault();
		tiroir.close();
	});
	champ.addEventListener('input', montrer);
	champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') corps.querySelector('section:not([hidden]) a:not([hidden])')?.click(); });
})();
