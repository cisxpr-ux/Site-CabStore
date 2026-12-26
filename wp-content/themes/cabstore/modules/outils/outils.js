/* Nos outils : le logiciel de chaque carte. Une réponse touchée, et tout suit : le prix, l'image, et l'adresse du bouton, qui emporte ce qu'on a déjà dit. */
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

/* Reprise et Devis : un modèle, des réponses, un prix. */
const poserModele = {};
function chiffrer(carte, outil) {
	const modeles = DONNEES[outil];
	const image = carte.querySelector('[data-image]');
	const prix = carte.querySelector('[data-prix]');
	const groupes = Object.fromEntries([...carte.querySelectorAll('.outil__touches')].map((g) => [g.dataset.cle, touches(g, () => calculer())]));
	let rang = 0;

	function calculer() {
		const m = modeles[rang];
		const deja = { appareil: m.appareil, marque: m.marque, modele: m.nom };
		if (outil === 'reprise') {
			const [capacite] = groupes.capacite.lues(), [coef = 1] = groupes.ecran.lues();
			const base = m.prix[capacite?.toLowerCase()];
			afficher(prix, base ? Math.floor(base * coef / 5) * 5 : 0, 'À estimer');
			deja.capacite = capacite;
		} else {
			const pannes = groupes.pannes.lues(), montants = pannes.map((p) => m.prix[p.toLowerCase()]);
			afficher(prix, montants.every(Boolean) ? montants.reduce((s, n) => s + n, 0) : 0, pannes.length ? 'Sur devis' : '—');
			deja.reparations = pannes.join(',');
		}
		carte.querySelector('[data-suite]').href = versParcours(outil, deja);
	}
	function montrer(n) {
		rang = n;
		const m = modeles[rang];
		carte.querySelector('[data-nom]').textContent = m.nom;
		image.src = m.image;
		if (outil === 'reprise') {
			const { groupe, lues, poser } = groupes.capacite, avant = lues()[0];
			const capacites = Object.keys(m.prix).map((c) => c.replace(' go', ' Go').replace(' to', ' To'));
			groupe.replaceChildren(...capacites.map((c) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: c }); b.dataset.valeur = c; return b; }));
			poser([capacites.includes(avant) ? avant : capacites[0]]);
		}
		calculer();
	}
	/* La liste rend le modèle choisi à la carte ; un modèle sans tarif ici continue dans le parcours. */
	(poserModele[outil] ??= []).push((nom) => { const n = modeles.findIndex((m) => m.nom === nom); if (n >= 0) montrer(n); return n >= 0; });
	/* La première carte s'ouvre déjà remplie : un écran intact, une panne d'écran. */
	if (outil === 'reprise') groupes.ecran.poser(['1']); else groupes.pannes.poser(['Écran']);
	montrer(0);
}

/* Le guide : le meilleur téléphone qui tient dans le budget, pour cet usage. */
function guider(carte) {
	const { telephones } = DONNEES;
	const trouve = carte.querySelector('[data-trouve]');
	const budget = carte.querySelector('input');
	const usage = touches(carte.querySelector('.outil__touches'), () => chercher());
	let vu = null;
	function chercher() {
		const [voulu] = usage.lues();
		const bons = telephones.filter((t) => t.prix <= budget.value && (!voulu || t.usages.includes(voulu)));
		const t = bons.at(-1) ?? telephones.filter((x) => !voulu || x.usages.includes(voulu))[0] ?? telephones[0];
		carte.querySelector('[data-budget]').textContent = `${budget.value} €`;
		budget.style.setProperty('--plein', `${(budget.value - budget.min) / (budget.max - budget.min || 1) * 100}%`);
		if (t === vu) return;
		vu = t;
		trouve.href = t.lien;
		trouve.querySelector('[data-image]').src = t.image;
		trouve.querySelector('[data-nom]').textContent = t.nom;
		trouve.querySelector('[data-mots]').textContent = t.mots;
		carte.querySelector('[data-prix]').textContent = `${t.prix} €`;
	}
	budget.min = Math.ceil(telephones[0].prix / 10) * 10;
	budget.max = Math.ceil(telephones.at(-1).prix / 10) * 10;
	budget.value = (Number(budget.min) + Number(budget.max)) / 2;
	budget.addEventListener('input', chercher);
	usage.poser(['photo']);
	chercher();
}

document.querySelectorAll('.outil').forEach((carte) => {
	const { outil } = carte.dataset;
	if (DONNEES[outil]?.length) chiffrer(carte, outil);
	if (outil === 'trouver') { if (DONNEES.telephones.length) guider(carte); else carte.remove(); }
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
