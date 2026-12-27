/* Nos applications : un bureau, une fenêtre ouverte à la fois. Une réponse touchée, et tout suit : le détail, le prix, l'image, et l'adresse du bouton, qui emporte ce qu'on a déjà dit. */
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

/* Un conseil, et l'outil qu'il ouvre ; sans rien de sûr à dire, il se tait. */
const conseiller = (carte, mots, aller) => {
	const bouton = carte.querySelector('[data-conseil]');
	bouton.hidden = !mots;
	bouton.firstChild.textContent = mots ?? '';
	bouton.onclick = aller ?? null;
};
/* La part du cadran, de 0 à 100. */
const remplir = (carte, part) => carte.style.setProperty('--part', Math.max(0, Math.min(100, Math.round(part))));
/* Ce que les outils savent l'un de l'autre : les tarifs d'un modèle chez le voisin, ouvrir le voisin sur ce modèle, et la reprise qu'on vient d'estimer. */
const tarifsDe = (outil, nom) => DONNEES[outil].find((m) => m.nom === nom)?.prix ?? {};
const ouvrirOutil = (carte, outil, nom, pannes) => {
	const espace = carte.closest('.bureau');
	espace.querySelector(`[role=tab][aria-controls="outil-${outil}"]`).click();
	espace.querySelector(`[data-outil=${outil}]`).dispatchEvent(new CustomEvent('cab:reprendre', { detail: { nom, pannes } }));
};
const cinq = (n) => Math.floor(n / 5) * 5;
let estimee = null;

/* KOTA et ORYOS : un modèle, des réponses, un prix. */
const poserModele = {};
function chiffrer(carte, outil) {
	const modeles = DONNEES[outil];
	const champ = carte.querySelector('.outil__modele');
	const prix = carte.querySelector('[data-prix]');
	const groupes = Object.fromEntries([...carte.querySelectorAll('.outil__touches')].map((g) => [g.dataset.cle, touches(g, () => calculer())]));
	const mot = (cle) => groupes[cle].groupe.querySelector('[aria-pressed=true]')?.textContent.trim() ?? '';
	let rang = 0, touche = false, sante = 0;
	/* L'estimation ne sert aux autres outils que si c'est bien l'appareil de la personne : elle a touché quelque chose. */
	carte.addEventListener('click', () => { touche = true; }, true);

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
		/* Réparer d'abord ? Le prix qu'il aurait, réparé, moins la réparation : seulement si les deux sont connus et qu'on y gagne. */
		const reparations = tarifsDe('reparation', m.nom), abimes = [['ecran', 'Écran'], ['dos', 'Vitre arrière']].filter(([cle, panne]) => Number(groupes[cle].lues()[0]) < 1 && reparations[panne.toLowerCase()]);
		const neuf = abimes.reduce((n, [cle]) => n / groupes[cle].lues()[0], base * groupes.ecran.lues()[0] * groupes.dos.lues()[0]), gain = marche && abimes.length ? cinq(neuf) - reste - abimes.reduce((t, [, panne]) => t + reparations[panne.toLowerCase()], 0) : 0;
		conseiller(carte, gain > 0 ? `Réparé d'abord : ${gain} € de plus` : null, () => ouvrirOutil(carte, 'reparation', m.nom, abimes.map(([, panne]) => panne)));
		return { lignes, total: marche ? reste : 0, sans: marche ? 'À estimer' : 'À étudier', deja: { capacite }, part: marche && base ? reste / base * 100 : 0 };
	}
	function reparer(m) {
		const pannes = groupes.pannes.lues(), montants = pannes.map((p) => m.prix[p.toLowerCase()]);
		/* Ce qu'il vaut une fois réparé : de quoi décider. */
		const vaut = Math.max(0, ...Object.values(tarifsDe('reprise', m.nom)));
		conseiller(carte, vaut ? `Réparé, repris jusqu'à ${vaut} €` : null, () => ouvrirOutil(carte, 'reprise', m.nom));
		return { lignes: pannes.map((p, n) => [p, montants[n] ? `${montants[n]} €` : 'Sur devis']), total: montants.every(Boolean) ? montants.reduce((s, n) => s + n, 0) : 0, sans: pannes.length ? 'Sur devis' : '—', deja: { reparations: pannes.join(',') }, part: sante };
	}
	function calculer() {
		const m = modeles[rang], r = outil === 'reprise' ? reprendre(m) : reparer(m);
		dire(carte, m, r.lignes);
		remplir(carte, r.part);
		afficher(prix, r.total, r.sans);
		if (outil === 'reprise' && touche) { estimee = r.total ? { nom: m.nom, total: r.total } : null; dispatchEvent(new Event('cab:estimee')); }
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
	carte.addEventListener('cab:reprendre', ({ detail: { nom, pannes } }) => {
		touche = true;
		if (pannes) groupes.pannes.poser(pannes);
		const n = modeles.findIndex((m) => m.nom === nom);
		if (n >= 0) montrer(n);
	});
	/* KOTA reconnaît le téléphone qu'on a en main : sûr, il le prend ; plusieurs possibles, il ouvre la liste sur eux. */
	const bureau = carte.closest('.bureau'), doigt = matchMedia('(pointer: coarse)').matches;
	const reconnu = carte.querySelector('[data-reconnaitre]');
	if (reconnu && doigt && /iPhone|Android/.test(navigator.userAgent)) CabApporter(bureau.dataset.reconnaitre).then(() => CabReconnaitre()).then((noms) => {
		if (!noms.length) return;
		reconnu.hidden = false;
		reconnu.addEventListener('click', () => { if (noms.length > 1 || !poserModele.reprise.map((poser) => poser(noms[0])).some(Boolean)) { champ.click(); dispatchEvent(new CustomEvent('cab:modeles', { detail: noms })); } });
	});
	/* ORYOS teste l'appareil : ce qui ne va pas se coche, et le prix suit ; tout va bien : KOTA dit ce qu'il vaut. */
	const essayer = carte.querySelector('[data-essayer]');
	if (essayer) {
		essayer.querySelector('strong').textContent = doigt ? 'Tester ce téléphone' : 'Tester cet ordinateur';
		essayer.hidden = false;
		essayer.addEventListener('click', async () => {
			await CabApporter(bureau.dataset.essais);
			CabEssais(essayer.querySelector('.icone-appli'), ({ pannes, bons, faits }) => {
				sante = faits ? bons / faits * 100 : 0;
				if (!pannes.length) { calculer(); bureau.querySelector('[aria-controls=outil-reprise]')?.click(); return; }
				groupes.pannes.poser(pannes);
				calculer();
			});
		});
	}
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
	let vus = [], montre = null;
	addEventListener('cab:estimee', () => { if (montre) montrer(montre); });
	function montrer(t) {
		montre = t;
		liste.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', vus[n] === t));
		dire(carte, t, []);
		const mots = document.createElement('div');
		mots.innerHTML = `<dt>Version</dt><dd>${t.mots}</dd>`;
		carte.querySelector('[data-lignes]').replaceChildren(mots);
		/* La reprise estimée dans KOTA se déduit ; sinon, on propose de l'estimer. */
		if (estimee) for (const [quoi, combien] of [['Son prix', `${t.prix} €`], [`Votre ${estimee.nom}, repris`, `− ${estimee.total} €`]]) {
			const ligne = document.createElement('div');
			ligne.append(Object.assign(document.createElement('dt'), { textContent: quoi }), Object.assign(document.createElement('dd'), { textContent: combien }));
			carte.querySelector('[data-lignes]').append(ligne);
		}
		remplir(carte, estimee ? estimee.total / t.prix * 100 : 0);
		const reste = estimee ? Math.max(0, t.prix - estimee.total) : t.prix;
		carte.querySelector('.outil__prix > span').textContent = estimee ? 'Reste à payer' : 'Notre conseil';
		afficher(carte.querySelector('[data-prix]'), reste, '0 €');
		conseiller(carte, estimee || !DONNEES.reprise.length ? null : 'Déduire mon ancien appareil', () => carte.closest('.bureau').querySelector('[role=tab][aria-controls="outil-reprise"]').click());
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

document.querySelectorAll('.bureau').forEach((bureau) => {
	const onglets = [...bureau.querySelectorAll('[role=tab]')], heure = bureau.querySelector('.bureau__heure');
	const ouvrir = (choisi) => {
		bureau.classList.remove('est-vide');
		onglets.forEach((o) => {
			const ici = o === choisi, fenetre = document.getElementById(o.getAttribute('aria-controls'));
			o.setAttribute('aria-selected', ici);
			o.tabIndex = ici ? 0 : -1;
			fenetre.classList.toggle('est-ouvert', ici);
			if (ici) ['--appli', '--appli-fonce'].forEach((c) => bureau.style.setProperty(c, fenetre.style.getPropertyValue(c)));
		});
	};
	const sauter = (o) => { const icone = o.querySelector('.icone-appli'); icone.classList.remove('saute'); void icone.getBoundingClientRect(); icone.classList.add('saute'); };
	/* Tout fermer : il reste le bureau et l'heure. */
	const fermer = () => {
		if (document.fullscreenElement) document.exitFullscreen();
		const d = new Date();
		heure.children[0].textContent = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
		heure.children[1].textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
		bureau.classList.add('est-vide');
		onglets.find((o) => o.tabIndex === 0).focus({ preventScroll: true });
	};
	bureau.addEventListener('click', (e) => {
		if (e.target.closest('[data-fermer], [data-reduire]')) fermer();
		if (e.target.closest('[data-agrandir]')) (document.fullscreenElement ? document.exitFullscreen() : bureau.requestFullscreen?.())?.catch(() => {});
	});
	onglets.forEach((o, n) => {
		o.addEventListener('click', () => { sauter(o); ouvrir(o); });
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
	/* VIGI passe le code à la page du suivi par la mémoire de l'onglet, jamais par l'adresse. */
	bureau.querySelector('[data-suivre]')?.addEventListener('submit', (e) => {
		e.preventDefault();
		const { code, contact } = e.target.elements;
		try { sessionStorage.setItem('cab-suivi', JSON.stringify({ code: code.value, contact: contact.value })); } catch { /* navigation privée : la page redemandera */ }
		location.assign(e.target.action);
	});
	bureau.querySelectorAll('.outil').forEach((carte) => {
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
	/* Les seuls modèles possibles : ceux que KOTA a reconnus. Écrire dans le champ rend toute la liste. */
	addEventListener('cab:modeles', ({ detail: noms }) => {
		corps.querySelectorAll('section').forEach((groupe) => {
			const lignes = [...groupe.querySelectorAll('a')];
			lignes.forEach((l) => { l.hidden = !noms.includes(l.firstChild.textContent); });
			groupe.hidden = lignes.every((l) => l.hidden);
		});
		autre.hidden = false;
	});
	champ.addEventListener('input', () => { trier(); corps.scrollTop = 0; });
	champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') corps.querySelector('section:not([hidden]) a:not([hidden])')?.click(); });
})();
