/* Nos outils : un espace, un outil ouvert à la fois. Une réponse touchée, et tout suit : le détail, le prix, l'image, et l'adresse du bouton, qui emporte ce qu'on a déjà dit. */
const DONNEES = JSON.parse(document.getElementById('modeles').dataset.donnees);
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const versParcours = (outil, reponses) => {
	const adresse = new URL(DONNEES.pages[outil]);
	Object.entries(reponses).forEach(([cle, valeur]) => { if (valeur) adresse.searchParams.set(cle, valeur); });
	return adresse;
};

/* Un prix qui change compte jusqu'au nouveau ; sans prix connu, un mot le remplace. */
function afficher(lieu, prix, mot) {
	cancelAnimationFrame(lieu.image);
	lieu.classList.toggle('est-mot', !prix);
	if (!prix) { lieu.textContent = mot; lieu.prix = 0; return; }
	const depart = lieu.prix || prix, debut = performance.now();
	lieu.prix = prix;
	const compter = (t) => {
		const p = calme.matches ? 1 : Math.min(1, Math.max(0, t - debut) / 350);
		lieu.textContent = `${Math.round(depart + (prix - depart) * (1 - (1 - p) ** 3))} €`;
		if (p < 1) lieu.image = requestAnimationFrame(compter);
	};
	compter(debut);
}

/* Les touches d'une question. Rend de quoi lire et poser la réponse. */
function touches(groupe, changer) {
	const plusieurs = 'plusieurs' in groupe.dataset;
	const lues = () => [...groupe.querySelectorAll('[aria-pressed=true]')].map((b) => b.dataset.valeur);
	const poser = (valeurs) => groupe.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', valeurs.includes(b.dataset.valeur)));
	groupe.addEventListener('click', (e) => {
		const bouton = e.target.closest('button');
		if (!bouton) return;
		if (plusieurs) bouton.setAttribute('aria-pressed', bouton.getAttribute('aria-pressed') !== 'true');
		else poser([bouton.dataset.valeur]);
		changer();
	});
	return { groupe, lues, poser };
}

/* La colonne de droite : l'appareil, puis une ligne par chose qui compte. */
const dire = (carte, appareil, lignes) => {
	const zone = carte.querySelector('.outil__resultat');
	zone.querySelector('[data-image]').src = appareil.image;
	zone.querySelector('[data-marque]').textContent = appareil.marque;
	zone.querySelector('[data-nom]').textContent = appareil.nom;
	zone.querySelector('[data-lignes]').replaceChildren(...lignes.map(([quoi, combien]) => {
		const ligne = document.createElement('div');
		ligne.append(Object.assign(document.createElement('dt'), { textContent: quoi }), Object.assign(document.createElement('dd'), { textContent: combien }));
		return ligne;
	}));
};

/* Reprise et Devis : un modèle, des réponses, un prix. */
const poserModele = {};
function chiffrer(carte, outil) {
	const modeles = DONNEES[outil];
	const champ = carte.querySelector('.outil__modele');
	const prix = carte.querySelector('[data-prix]');
	const groupes = Object.fromEntries([...carte.querySelectorAll('.outil__touches')].map((g) => [g.dataset.cle, touches(g, () => calculer())]));
	const mot = (cle) => groupes[cle].groupe.querySelector('[aria-pressed=true]')?.textContent.trim() ?? '';
	const cinq = (n) => Math.floor(n / 5) * 5;
	let rang = 0;

	/* Le meilleur prix, puis ce que chaque défaut retire : la somme des lignes fait le total. */
	function reprendre(m) {
		const [capacite] = groupes.capacite.lues(), base = m.prix[capacite?.toLowerCase()] ?? 0, marche = groupes.marche.lues()[0] === '1';
		let reste = base;
		const lignes = [[capacite ? `Meilleur prix, ${capacite}` : 'Meilleur prix', base ? `${base} €` : 'À estimer']];
		for (const [cle, quoi] of [['ecran', 'Écran'], ['dos', 'Dos']]) {
			const apres = cinq(reste * (groupes[cle].lues()[0] ?? 1));
			lignes.push([`${quoi} : ${mot(cle).toLowerCase()}`, reste === apres ? 'Rien à retirer' : `− ${reste - apres} €`]);
			reste = apres;
		}
		if (!marche) lignes.push(['Une panne', 'À étudier']);
		return { lignes, total: marche ? reste : 0, sans: marche ? 'À estimer' : 'À étudier', deja: { capacite } };
	}
	function reparer(m) {
		const pannes = groupes.pannes.lues(), montants = pannes.map((p) => m.prix[p.toLowerCase()]);
		return { lignes: pannes.map((p, n) => [p, montants[n] ? `${montants[n]} €` : 'Sur devis']), total: montants.every(Boolean) ? montants.reduce((s, n) => s + n, 0) : 0, sans: pannes.length ? 'Sur devis' : '—', deja: { reparations: pannes.join(',') } };
	}
	function calculer() {
		const m = modeles[rang], r = outil === 'reprise' ? reprendre(m) : reparer(m);
		dire(carte, m, r.lignes);
		afficher(prix, r.total, r.sans);
		carte.querySelector('[data-suite]').href = versParcours(outil, { appareil: m.appareil, marque: m.marque, modele: m.nom, ...r.deja });
	}
	function montrer(n) {
		rang = n;
		const m = modeles[rang];
		champ.querySelector('[data-nom]').textContent = m.nom;
		champ.querySelector('[data-image]').src = m.image;
		if (outil === 'reprise') {
			const { groupe, lues, poser } = groupes.capacite, avant = lues()[0];
			const capacites = Object.keys(m.prix).map((c) => c.replace(' go', ' Go').replace(' to', ' To'));
			groupe.replaceChildren(...capacites.map((c) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: c }); b.dataset.valeur = c; return b; }));
			poser([capacites.includes(avant) ? avant : capacites[0]]);
		}
		calculer();
	}
	/* La liste rend le modèle choisi à l'outil ; un modèle sans tarif ici continue dans le parcours. */
	(poserModele[outil] ??= []).push((nom) => { const n = modeles.findIndex((m) => m.nom === nom); if (n >= 0) montrer(n); return n >= 0; });
	/* L'outil s'ouvre déjà rempli : un appareil intact, une panne d'écran. */
	if (outil === 'reprise') ['ecran', 'dos', 'marche'].forEach((cle) => groupes[cle].poser(['1'])); else groupes.pannes.poser(['Écran']);
	montrer(0);
}

/* Le conseil : les téléphones qui tiennent dans le budget pour cet usage, le meilleur d'abord. */
function guider(carte) {
	const { telephones } = DONNEES;
	const liste = carte.querySelector('[data-telephones]');
	const budget = carte.querySelector('input');
	const usage = touches(carte.querySelector('.outil__touches'), () => chercher());
	let vus = [];
	function montrer(t) {
		liste.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', vus[n] === t));
		dire(carte, t, []);
		const mots = document.createElement('div');
		mots.innerHTML = `<dt>Version</dt><dd>${t.mots}</dd>`;
		carte.querySelector('[data-lignes]').replaceChildren(mots);
		afficher(carte.querySelector('[data-prix]'), t.prix);
		carte.querySelector('[data-suite]').href = t.lien;
	}
	function chercher() {
		const [voulu] = usage.lues();
		const pour = telephones.filter((t) => !voulu || t.usages.includes(voulu));
		const bons = pour.filter((t) => t.prix <= budget.value).reverse();
		carte.querySelector('[data-budget]').textContent = `${budget.value} €`;
		budget.style.setProperty('--plein', `${(budget.value - budget.min) / (budget.max - budget.min || 1) * 100}%`);
		/* Rien à ce prix : le moins cher pour cet usage. */
		const suite = (bons.length ? bons : [pour[0] ?? telephones[0]]).slice(0, 3);
		if (suite.length === vus.length && suite.every((t, n) => t === vus[n])) return;
		vus = suite;
		liste.replaceChildren(...vus.map((t) => {
			const b = Object.assign(document.createElement('button'), { type: 'button' });
			b.append(Object.assign(new Image(), { src: t.image, alt: '' }), Object.assign(document.createElement('strong'), { textContent: t.nom }));
			b.insertAdjacentHTML('beforeend', t.etiquette);
			b.addEventListener('click', () => montrer(t));
			return b;
		}));
		montrer(vus[0]);
	}
	budget.min = Math.ceil(telephones[0].prix / 10) * 10;
	budget.max = Math.ceil(telephones.at(-1).prix / 10) * 10;
	budget.value = budget.max;
	budget.addEventListener('input', chercher);
	usage.poser(['photo']);
	chercher();
}

document.querySelectorAll('.outils').forEach((espace) => {
	const onglets = [...espace.querySelectorAll('[role=tab]')];
	const ouvrir = (choisi) => onglets.forEach((o) => {
		const ici = o === choisi;
		o.setAttribute('aria-selected', ici);
		o.tabIndex = ici ? 0 : -1;
		document.getElementById(o.getAttribute('aria-controls')).classList.toggle('est-ouvert', ici);
	});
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
	espace.querySelectorAll('.outil').forEach((carte) => {
		const { outil } = carte.dataset;
		if (DONNEES[outil]?.length) chiffrer(carte, outil);
		if (outil === 'trouver' && DONNEES.telephones.length) guider(carte);
	});
});

/* Le tiroir des modèles : tout est là dès l'ouverture, le champ ne fait que trier. */
(() => {
	const tiroir = document.getElementById('modeles');
	const { modeles, tarifs } = DONNEES;
	const champ = tiroir.querySelector('input');
	const corps = tiroir.querySelector('[data-liste]');
	const DIRE = { reprise: [(n) => `Jusqu'à ${n} €`, () => 'À estimer'], reparation: [() => 'Voir les prix', () => 'Sur devis'] };
	const creer = (balise, reglages, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants); return e; };
	const ligne = (outil, nom, choix = {}) => {
		const prix = tarifs[outil][nom.toLowerCase()];
		return creer('a', { className: 'modele-ligne', href: versParcours(outil, choix) }, creer('strong', { textContent: nom }), creer('span', { className: prix ? (outil === 'reprise' ? 'est-prix' : '') : 'doux petit', textContent: DIRE[outil][prix ? 0 : 1](prix) }));
	};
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
	document.addEventListener('click', (e) => {
		const bouton = e.target.closest('[data-modeles]');
		if (!bouton) return;
		const outil = bouton.dataset.modeles;
		ouvert = outil;
		autre = creer('div', { className: 'colle' }, ligne(outil, 'Un autre appareil'));
		corps.replaceChildren(...Object.entries(modeles).flatMap(([appareil, marques]) => Object.entries(marques).filter(([, liste]) => liste.length).map(([marque, liste]) => {
			const groupe = creer('section', {}, creer('h3', { className: 'apercu__titre', textContent: `${marque} · ${appareil}` }), creer('div', { className: 'colle' }, ...liste.map((modele) => ligne(outil, modele, { appareil, marque, modele }))));
			groupe.dataset.marque = `${marque} ${appareil}`;
			return groupe;
		})), autre);
		champ.value = '';
		trier();
		tiroir.showModal();
		corps.scrollTop = 0;
	});
	corps.addEventListener('click', (e) => {
		const nom = e.target.closest('section .modele-ligne')?.firstChild.textContent;
		if (!nom || !poserModele[ouvert]?.map((poser) => poser(nom)).some(Boolean)) return;
		e.preventDefault();
		tiroir.close();
	});
	champ.addEventListener('input', () => { trier(); corps.scrollTop = 0; });
	champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') corps.querySelector('section:not([hidden]) a:not([hidden])')?.click(); });
})();
