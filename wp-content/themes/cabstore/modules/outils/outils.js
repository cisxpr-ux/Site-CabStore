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
			if (ici) ['--appli', '--appli-fonce'].forEach((c) => bureau.style.setProperty(c, fenetre.style.getPropertyValue(c)));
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

/* Le tiroir des modèles : tout est là dès l'ouverture, le champ ne fait que trier. */
(() => {
	const tiroir = document.getElementById('modeles');
	const { modeles, tarifs, photos, signes } = DONNEES;
	const champ = tiroir.querySelector('input');
	const corps = tiroir.querySelector('[data-liste]');
	const DIRE = { reprise: [(n) => `Jusqu'à ${n} €`, () => 'À estimer'], reparation: [() => 'Voir les prix', () => 'Sur devis'] };
	const creer = (balise, reglages, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants); return e; };
	const ligne = (outil, nom, choix = {}) => {
		const prix = tarifs[outil][nom.toLowerCase()];
		return creer('a', { className: 'modele-ligne', href: versParcours(outil, choix) }, creer('strong', { textContent: nom }), ...(photos[nom] ? [creer('img', { src: photos[nom], width: 40, height: 40, alt: '', loading: 'lazy' })] : []), creer('span', { className: prix ? (outil === 'reprise' ? 'est-prix' : '') : 'doux petit', textContent: DIRE[outil][prix ? 0 : 1](prix) }));
	};
	const signe = (marque) => { if (!signes[marque] || signes[marque][1] > 3) return ''; const i = creer('i', { className: 'signe-marque' }); i.style.setProperty('--signe', `url("${signes[marque][0]}")`); return i; };
	let autre, ouvert;

	function trier() {
		const mots = champ.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
		let reste = 0;
		corps.querySelectorAll('section').forEach((groupe) => {
			const lignes = [...groupe.querySelectorAll('a')];
			lignes.forEach((l) => { l.hidden = !mots.every((m) => `${groupe.dataset.marque} ${l.firstChild.textContent}`.toLowerCase().includes(m)); });
			const vues = lignes.filter((l) => !l.hidden).length;
			groupe.hidden = !vues;
			reste += vues;
		});
		autre.hidden = reste > 0;
	}
	function montrerListe(outil) {
		ouvert = outil;
		autre = creer('div', { className: 'colle' }, ligne(outil, 'Un autre appareil'));
		corps.replaceChildren(...Object.entries(modeles).flatMap(([appareil, marques]) => Object.entries(marques).filter(([, liste]) => liste.length).map(([marque, liste]) => {
			const groupe = creer('section', {}, creer('h3', { className: 'apercu__titre' }, signe(marque), `${marque}, ${appareil}`), creer('div', { className: 'colle' }, ...liste.map((modele) => ligne(outil, modele, { appareil, marque, modele }))));
			groupe.dataset.marque = `${marque} ${appareil}`;
			return groupe;
		})), autre);
		champ.value = '';
		trier();
		tiroir.showModal();
		corps.scrollTop = 0;
	}
	document.addEventListener('click', (e) => { const bouton = e.target.closest('[data-modeles]'); if (bouton) montrerListe(bouton.dataset.modeles); });
	/* Reprise et Réparation montrent cette liste-ci à la place de la leur. Reconnu, mais plusieurs possibles : ceux-là seuls ; écrire dans le champ rend toute la liste. */
	addEventListener('ko:liste', (e) => {
		e.preventDefault(); montrerListe(e.detail.outil);
		if (e.detail.seuls) corps.querySelectorAll('section').forEach((groupe) => { const lignes = [...groupe.querySelectorAll('a')]; lignes.forEach((l) => { l.hidden = !e.detail.seuls.includes(l.firstChild.textContent); }); groupe.hidden = lignes.every((l) => l.hidden); });
	});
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
	champ.addEventListener('input', () => { trier(); corps.scrollTop = 0; });
	champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') corps.querySelector('section:not([hidden]) a:not([hidden])')?.click(); });
})();
