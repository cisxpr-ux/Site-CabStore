/**
 * Joue un parcours : une question à la fois, en grand. En haut, où l'on en est. La caisse, collée au bas de l'écran, rappelle l'appareil, ouvre les réponses (chacune se reprend d'un toucher), et porte le prix et les deux gestes.
 * À la fin : l'offre (offre.js), quand venir (modules/venue), puis le formulaire ; ou le rayon filtré. Les aides en image : aide.js.
 * Chaque étape est un cran de l'historique : le retour du navigateur et le rechargement ne perdent aucune réponse. Une réponse vit sous « cle », sinon sous « id ».
 */
{
const { creer, dessin, bouton, doux, calme, phrases, fenetre, euros } = CabParcours;
const simple = (mot) => mot.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const serre = (mot) => simple(mot).replace(/\s+/g, '');

document.querySelectorAll('[data-parcours]').forEach((page) => {
	const { nom, route, parcours, modeles, tarifs, magasins, horaires, rayon, confidentialite, icones, autre, silhouette, appareils, vrais, signes, etats, pannes, objets, teintes, jeton, client, suivi, aides, ecrans, question: point, jusqu_au, couleurs, film } = JSON.parse(page.dataset.parcours);
	const scene = page.querySelector('.parcours__scene');
	const AUTRE = 'Autre marque', INCONNU = 'Je ne trouve pas', NSP = 'Je ne sais pas';
	/* « depart » : ce qui n'est pas une question, parce qu'une seule réponse existe. */
	const depart = () => ({ ...parcours.depart });
	let reponses = depart();
	let etape = parcours.etapes[0];

	const icone = (n) => dessin(icones[n], 'parcours__icone');
	const visibles = () => parcours.etapes.filter((e) => {
		if (e.venue && !horaires) return false;
		if (e.selon && !Object.entries(e.selon).every(([q, bonnes]) => bonnes.includes(reponses[q]))) return false;
		if (e.si) return reponses.Appareil ? e.si.includes(reponses.Appareil) : !e.si.includes('Autre');
		return reponses.Appareil !== 'Autre' || e.source === 'types' || e.offre || e.venue || e.formulaire;
	});
	const listes = {
		/* Quand certaines familles sont éteintes, celui qui tient la boutique les voit toutes, et lesquelles (modules/film). */
		types: () => { const noms = Object.keys(modeles).filter((n) => !parcours.sans?.includes(n)), eteints = noms.filter((n) => parcours.eteints?.includes(n)); return noms.map((n) => ({ nom: n, eteint: eteints.includes(n), texte: eteints.length ? 'Allumé' : '' })); },
		marques: () => [...Object.keys(modeles[reponses.Appareil] ?? {}), AUTRE],
		modeles: () => modeles[reponses.Appareil]?.[reponses.Marque] ?? [],
	};
	/* Dès qu'un choix dit pour quels appareils il est (« Console », ou « Console/Nintendo » pour une seule marque), les autres sont ceux d'un téléphone, d'une tablette ou d'une montre. */
	const PORTES = ['Smartphone', 'Tablette', 'Montre'];
	const choixDe = (e) => {
		const choix = (e.source ? listes[e.source]() : e.choix).map((c) => (typeof c === 'string' ? { nom: c } : c));
		const convient = choix.some((c) => c.pour) && reponses.Appareil ? choix.filter((c) => (c.pour ?? PORTES).some((p) => p === reponses.Appareil || p === `${reponses.Appareil}/${reponses.Marque}`)) : choix;
		/* Avec des dessins, « Aucun » et « Je ne sais pas » ferment la grille. */
		return e.dessins ? [...convient.filter((c) => !c.seul), ...convient.filter((c) => c.seul)] : convient;
	};
	const cle = (e) => e.cle ?? e.id, titreDe = (e) => e.court ?? e.id, seDemande = (e) => !e.offre && !e.formulaire;
	const dites = (e) => [reponses[cle(e)] ?? []].flat();
	const pris = (e, c) => dites(e).includes(c.nom);
	const tarif = (...cles) => tarifs[cles.filter(Boolean).join('|').toLowerCase()];

	/* L'image de l'appareil : celle de sa marque, dans la couleur dite si on l'a, sinon dans la première. */
	const FAMILLES = { Smartphone: { Apple: 'iphone-13', Samsung: 'galaxy-s23', Google: 'pixel-8', '': 'iphone-13', autre: 'xiaomi-13' }, Tablette: { Apple: 'ipad-air-m1', '': 'ipad-air-m1', autre: 'galaxy-tab-s8' }, Ordinateur: { Apple: 'macbook-pro-16', '': 'macbook-pro-16', autre: 'thinkpad-t14' }, Montre: { Apple: 'apple-watch-se-2', '': 'apple-watch-se-2', autre: 'galaxy-watch-5' }, Console: { Microsoft: 'xbox-series-x', Nintendo: 'nintendo-switch', autre: 'playstation-5' } };
	const PREMIERES = { 'iphone-13': 'bleu' };
	function image(appareil, marque = '', couleur = '') {
		const famille = FAMILLES[appareil]?.[marque] ?? FAMILLES[appareil]?.autre;
		if (!famille) return null;
		const adresse = appareils[`${famille}-${simple(couleur)}`] ?? appareils[`${famille}-${PREMIERES[famille]}`] ?? Object.entries(appareils).find(([n]) => n.startsWith(`${famille}-`))?.[1];
		return adresse ? creer('span', { className: 'parcours__appareil' }, creer('img', { src: adresse, width: 400, height: 400, alt: '' })) : null;
	}
	/* Le modèle lui-même, vu de dos, dès qu'on l'a en photo (contenu/parcours/photos.json) ; sinon l'appareil de sa marque. */
	const photo = (modele) => (vrais[modele] ? creer('span', { className: 'parcours__appareil' }, creer('img', { src: vrais[modele], width: 320, height: 320, alt: '', loading: 'lazy' })) : null);
	const imageDite = () => (reponses.Appareil === 'Smartphone' && teintes[reponses.Couleur] ? couleur(reponses.Couleur) : reponses.Genre ? dessin(objets[reponses.Genre], 'parcours__appareil') : photo(reponses['Modèle']) ?? image(reponses.Appareil, reponses.Marque, reponses.Couleur) ?? (objets[reponses.Appareil] ? dessin(objets[reponses.Appareil], 'parcours__appareil') : null));

	/* La génération d'un modèle, lue dans son nom : « iPhone 13 Pro » est un iPhone 13, « Galaxy A55 » un Galaxy A. */
	function generation(modele) {
		if (/^Galaxy [AZ]/.test(modele)) return modele.slice(0, 8);
		if (/^iPhone X/.test(modele)) return 'iPhone X';
		if (/^Galaxy (Tab|Watch)/.test(modele)) return modele.match(/^Galaxy (?:Tab|Watch)/)[0];
		return modele.match(/^(?:iPhone|Galaxy|Pixel|Xiaomi|Redmi Note|Redmi) (?:SE|S?\d+)|^iPad(?: Pro| Air| mini)?|^MacBook (?:Air|Pro)|^Apple Watch (?:Ultra|Series|SE)|^PlayStation \d|^Xbox (?:Series|One)/)?.[0] ?? '';
	}
	/* Une longue liste se trie d'un toucher, comme le bandeau de produits d'Apple (Clément, 28/12/2026, 14 h 46 : « au lieu de mettre 50 modèles en capsule, tu mets les images du produit avec les bons logos ») :
	   la marque d'abord, qui montre tout ; puis une case par série, la photo de son modèle le plus récent et son nom. Celles qui n'ont pas de série restent sous la marque. */
	function generations(boutons) {
		const noms = [...new Set(boutons.map((b) => generation(b.dataset.modele)).filter(Boolean))];
		if (boutons.length < 12 || noms.length < 3) return null;
		const signe = nommer(reponses.Marque)[0], premier = (g) => { const siens = boutons.map((b) => b.dataset.modele).filter((m) => generation(m) === g); return photo(siens.find((m) => vrais[m])) ?? dessin(silhouette, 'parcours__appareil'); };
		const cases = ['', ...noms].map((g) => bouton({ ariaPressed: String(!g) }, g ? premier(g) : creer('span', { className: 'parcours__appareil' }, signe), creer('span', { textContent: g || 'Tous' })));
		cases.forEach((c, i) => c.addEventListener('click', () => {
			cases.forEach((x) => { x.ariaPressed = String(x === c); });
			boutons.forEach((b) => { b.hidden = i > 0 && generation(b.dataset.modele) !== noms[i - 1]; });
			document.querySelectorAll('.parcours__serie').forEach((g) => { g.hidden = [...g.querySelectorAll('.parcours__bouton')].every((b) => b.hidden); });
			c.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
		}));
		return creer('div', { className: 'parcours__generations reperes', role: 'group', ariaLabel: 'Série' }, ...cases);
	}

	/* La suite : la première question sans réponse. Une réponse reprise ramène donc là où on en était. */
	function suivre() {
		const suite = visibles();
		const cible = suite.slice(suite.indexOf(etape) + 1).find((e) => !seDemande(e) || !dites(e).length);
		if (cible) { aller(cible); return; }
		noter();
		const adresse = new URL(rayon);
		suite.forEach((e) => Object.entries(choixDe(e).find((c) => pris(e, c))?.vers ?? {}).forEach(([cle, valeur]) => adresse.searchParams.set(cle, valeur)));
		location.href = adresse;
	}
	function revenir() {
		const suite = visibles();
		aller(suite[suite.indexOf(etape) - 1]);
	}
	const noter = (cran) => history[cran ? 'pushState' : 'replaceState']({ parcours: nom, etape: etape.id, reponses }, '');
	function aller(cible) {
		noter();
		etape = cible;
		noter(true);
		dessiner(true);
	}
	/* Un autre appareil remet tout à zéro ; une autre marque, seulement le modèle. */
	function repondre(e, valeur) {
		if (reponses[cle(e)] !== valeur && e.source === 'types') reponses = depart();
		if (reponses[cle(e)] !== valeur && e.source === 'marques') delete reponses['Modèle'];
		reponses[cle(e)] = valeur;
		/* Une question qui ne se pose plus oublie sa réponse. */
		parcours.etapes.filter((x) => x.selon && !visibles().includes(x)).forEach((x) => { delete reponses[cle(x)]; });
	}

	/* Touché, le champ souffle un exemple, lettre par lettre, l'efface, puis reste vide : à vous d'écrire. La première frappe l'arrête. */
	function souffler(champ, exemple) {
		const repos = champ.placeholder;
		let suite;
		const ecrire = (n, pas) => {
			champ.placeholder = exemple.slice(0, n) || ' ';
			if (n === exemple.length && pas > 0) suite = setTimeout(ecrire, 1100, n - 1, -1);
			else if (n > 0 || pas > 0) suite = setTimeout(ecrire, pas > 0 ? 75 : 35, n + pas, pas);
		};
		champ.addEventListener('focus', () => { if (champ.value) return; if (calme()) champ.placeholder = ' '; else ecrire(0, 1); });
		champ.addEventListener('input', () => { clearTimeout(suite); champ.placeholder = ' '; });
		champ.addEventListener('blur', () => { clearTimeout(suite); champ.placeholder = repos; });
	}

	/* Taper son modèle : la liste se réduit à ce qu'on écrit. Ce qui n'y est pas se garde tel quel, sauf dès l'entrée (vue), où l'on ne saurait pas de quel appareil on parle. */
	function chercheur(noms, choisir, liste, vue = null) {
		const marque = serre(reponses.Marque ?? '');
		const champ = creer('input', { className: 'saisie', type: 'search', maxLength: 60, autocomplete: 'off', minLength: 2, placeholder: 'Votre modèle', ariaLabel: 'Votre modèle' });
		if (noms.length) souffler(champ, noms[0]);
		const trouves = creer('div', { className: 'parcours__choix parcours__choix--modeles colle reperes', hidden: true });
		const form = creer('form', { className: 'parcours__chercher' }, icone('recherche'), champ);
		const chercher = () => {
			const mots = serre(champ.value), mot = champ.value.trim();
			/* Le nom exact d'abord : « iPhone 13 », avant « iPhone 13 Pro ». */
			const vus = (mots ? noms.filter((m) => `${serre(m)} ${marque}${serre(m)}`.includes(mots)) : []).sort((a, b) => (serre(b) === mots) - (serre(a) === mots)).slice(0, vue ? 8 : undefined);
			trouves.replaceChildren(...vus.map((m) => touche(m, { suite: vue ? vue(m) : photo(m) ?? image(reponses.Appareil, reponses.Marque), clic: () => choisir(m) })), ...(mots && !vus.length && vue ? [creer('p', { className: 'doux', textContent: 'Pas dans notre liste. Choisissez votre appareil dessous.' })] : mots && !vus.length ? [touche(`Continuer avec « ${mot} »`, { suite: icone('chevron'), clic: () => choisir(mot) })] : []));
			trouves.hidden = !mots;
			liste.forEach((a) => { a.hidden = Boolean(mots) && !(vue && !vus.length); });
		};
		champ.addEventListener('input', chercher);
		form.addEventListener('submit', (ev) => { ev.preventDefault(); trouves.querySelector('button')?.click(); });
		return [form, trouves];
	}
	/* Une marque porte son signe devant son nom ; un signe qui est déjà son nom écrit le remplace. */
	const nommer = (nom) => { if (!signes[nom]) return [nom]; const [image, ratio] = signes[nom], i = creer('i', { className: 'signe-marque' }); i.style.setProperty('--signe', `url("${image}")`); i.style.setProperty('--ratio', ratio); return [i, creer('span', { className: ratio > 3 ? 'cache' : '', textContent: nom })]; };
	function touche(titre, { sous, suite, clic, role, classe = '' }) {
		const b = bouton({ className: `parcours__bouton ${classe}` }, creer('span', { className: 'parcours__nom' }, creer('strong', {}, ...nommer(titre)), sous), suite);
		if (role) b.setAttribute('role', role);
		b.addEventListener('click', clic);
		return b;
	}

	/* L'établi (etabli.js) montre l'appareil à côté de la question. « gestes » : les réponses affichées, pour qu'il les touche. */
	let gestes = new Map();
	const etabli = couleurs ? CabParcours.etabli({ couleurs, etapes: parcours.etapes, teintes, icones, toucher: (n) => gestes.get(n)?.click() }) : null;
	const montrer = () => etabli?.poser({ etape, reponses, image: imageDite(), choix: etape.choix ? choixDe(etape) : [] });

	/* Une seule réponse : on avance au toucher, sauf devant des photos, qui se comparent. */
	function question(e) {
		const choix = choixDe(e);
		const attend = e.plusieurs || e.photos;
		const forme = e.photos ? 'photos' : e.dessins ? 'pannes' : e.objets ? 'types' : e.id === 'Couleur' ? 'vrais' : e.source ?? 'reponses';
		/* Les modèles se montrent en photo quand on a celle du premier et de la moitié des autres : une page ne s'ouvre jamais sur des dos vides. Sinon la liste reste une liste. */
		const enPhotos = e.source === 'modeles' && vrais[choix[0]?.nom] && choix.filter((c) => vrais[c.nom]).length * 2 > choix.length;
		const suiteDe = (c) => {
			if (e.source === 'types') return image(c.nom) ?? (objets[c.nom] ? dessin(objets[c.nom], 'parcours__objet') : null);
			/* Une marque se reconnaît au dos de son dernier modèle photographié. */
			if (e.source === 'marques') return photo((modeles[reponses.Appareil]?.[c.nom] ?? []).find((m) => vrais[m]));
			if (enPhotos) return photo(c.nom) ?? dessin(silhouette, 'parcours__appareil');
			if (e.photos) return creer('span', { className: 'parcours__photo' }, creer('img', { src: etats[c.image], width: 1200, height: 900, alt: '' }), c.defauts?.length && CabParcours.cercles(c.defauts));
			if (e.objets && objets[c.nom]) return dessin(objets[c.nom], 'parcours__objet');
			if (e.dessins) return pannes[c.nom] && dessin(pannes[c.nom], 'parcours__dessin');
			if (e.id === 'Couleur') return couleur(c.nom);
			return null;
		};
		const sousDe = (c) => {
			if (e.tarifs) { const prix = tarif(reponses['Modèle'], c.tarif ?? c.nom); return prix ? creer('span', { className: 'parcours__prix', textContent: euros(prix) }) : doux('Sur devis'); }
			return c.eteint ? doux('Éteint') : c.texte && doux(c.texte);
		};
		const boutons = choix.map((c) => touche(c.nom, {
			sous: sousDe(c), suite: suiteDe(c), role: e.plusieurs ? 'checkbox' : 'radio',
			clic: () => {
				if (e.plusieurs) {
					const avant = dites(e), seuls = choix.filter((x) => x.seul).map((x) => x.nom);
					reponses[cle(e)] = avant.includes(c.nom) ? avant.filter((x) => x !== c.nom) : c.seul ? [c.nom] : [...avant.filter((x) => !seuls.includes(x)), c.nom];
				} else repondre(e, c.nom);
				if (!attend) { suivre(); return; }
				regler();
				noter();
				caisse();
			},
		}));
		gestes = new Map(boutons.map((b, i) => [choix[i].nom, b]));
		const regler = () => boutons.forEach((b, i) => b.setAttribute('aria-checked', pris(e, choix[i])));
		if (e.source === 'modeles') boutons.forEach((b, i) => { b.dataset.modele = choix[i].nom; });
		regler();
		const rang = (classes, liste) => {
			const g = creer('div', { className: `parcours__choix reperes ${classes}` }, ...liste);
			const n = liste.length + (e.source === 'types' && parcours.autre ? 1 : 0);
			g.style.setProperty('--nombre', n <= 5 ? n : e.dessins ? (n % 5 ? 4 : 5) : e.source === 'marques' ? 3 : forme === 'types' ? n : n % 4 === 0 ? 4 : 3);
			return g;
		};
		/* Les pannes : les courantes d'abord, en grand ; les autres ensuite ; « Aucun » et « Je ne sais pas » ferment. */
		const seuls = boutons.filter((b, i) => e.dessins && choix[i].seul);
		const courants = boutons.filter((b, i) => choix[i].courante);
		const autres = boutons.filter((b) => !seuls.includes(b) && !courants.includes(b));
		const titre = (mot) => creer('h3', { className: 'titre-3', textContent: mot });
		/* Les marques : celles qu'on sait montrer d'abord, en photo ; les autres dessous, par leur nom. */
		const montrees = e.source === 'marques' ? boutons.filter((b) => b.querySelector('img')) : [];
		const grille = montrees.length > 1 ? creer('div', { className: 'parcours__rangs' }, rang('parcours__choix--vrais', montrees), rang('parcours__choix--marques', boutons.filter((b) => !montrees.includes(b))))
			: seuls.length || courants.length
			? creer('div', { className: 'parcours__rangs' }, ...(courants.length ? [titre('Les plus courantes'), rang('parcours__choix--pannes parcours__choix--courantes', courants), titre('Les autres')] : []), rang('parcours__choix--pannes', autres), seuls.length && rang('parcours__choix--reponses', seuls))
			: enPhotos ? series(boutons, rang)
			: e.photos ? aLaLoupe(e, choix, boutons, regler)
			: rang( `parcours__choix--${forme}${e.source === 'modeles' ? ' colle' : ''}`, boutons);
		Object.assign(grille, { role: e.plusieurs ? 'group' : 'radiogroup', ariaLabel: e.question || parcours.titre });
		if (e.source === 'types' && parcours.autre) grille.append(touche(parcours.autre.titre, { suite: dessin(autre, 'parcours__appareil'), clic: () => { reponses = { Appareil: 'Autre' }; suivre(); } }));
		if (e.source === 'types') return entrer(grille);
		if (e.source !== 'modeles') return [grille];
		const tri = generations(boutons);
		const perdu = bouton({ className: 'parcours__bouton parcours__perdu' }, creer('span', { className: 'parcours__nom' }, creer('strong', { textContent: 'Je ne le trouve pas' }), doux('On le trouve avec vous.')), icone('chevron'));
		perdu.addEventListener('click', () => { repondre(e, INCONNU); suivre(); });
		const [champ, trouves] = chercheur(choix.map((c) => c.nom), (m) => { repondre(e, m); suivre(); }, [grille, tri].filter(Boolean));
		return [creer('div', { className: 'parcours__filtre' }, champ, tri), trouves, choix.length && grille, perdu];
	}
	/* L'entrée : écrire son modèle saute l'appareil et la marque (vu chez WeFix) ; et, là où David a mis ses prix, ce que valent les plus récents, avant toute question (vu chez Apple). Toucher une ligne y mène, déjà répondu. */
	function entrer(grille) {
		const par = new Map(listes.types().filter((t) => !t.eteint).flatMap(({ nom: a }) => Object.entries(modeles[a]).flatMap(([marque, l]) => l.map((m) => [m, [a, marque]]))));
		const prendre = (m) => { reponses = depart(); [par.get(m)[0], par.get(m)[1], m].forEach((v, i) => repondre(parcours.etapes.find((x) => x.source === ['types', 'marques', 'modeles'][i]), v)); suivre(); };
		const vue = (m) => photo(m) ?? image(...par.get(m));
		const meilleur = (m) => Math.max(0, ...Object.entries(tarifs).filter(([k]) => k.startsWith(`${m.toLowerCase()}|`)).map(([, v]) => v));
		const valent = nom === 'reprise' ? [...par.keys()].filter((m) => meilleur(m)).slice(0, 4) : [];
		const lignes = valent.length > 1 && creer('section', { className: 'parcours__valeurs' }, creer('h2', { className: 'titre-2', textContent: 'Ce que ça vaut' }), creer('div', {}, ...valent.map((m) => { const b = bouton({}, vue(m), creer('span', {}, creer('strong', { textContent: m }), doux('Jusqu\'à')), creer('b', { className: 'prix-etiquette', textContent: euros(meilleur(m)) })); b.addEventListener('click', () => prendre(m)); return b; })));
		const [champ, trouves] = chercheur([...par.keys()], prendre, [grille, lignes].filter(Boolean), vue);
		return [champ, trouves, grille, lignes];
	}
	/* Les modèles, série par série : le nom de la série, puis ses modèles côte à côte. */
	function series(boutons, rang) {
		const groupes = new Map();
		boutons.forEach((b) => { const g = generation(b.dataset.modele) || 'Les autres'; groupes.set(g, [...(groupes.get(g) ?? []), b]); });
		const ordre = [...groupes].sort(([a], [b]) => (a === 'Les autres') - (b === 'Les autres'));
		return creer('div', { className: 'parcours__series' }, ...ordre.map(([nomSerie, liste]) => { const s = creer('section', { className: 'parcours__serie' }, creer('h3', { className: 'titre-3', textContent: nomSerie }), rang('parcours__choix--vrais', liste)); s.style.setProperty('--long', liste.length); return s; }));
	}
	/* Chaque photo a sa loupe : la fenêtre compare les quatre états, de près, à la même place. */
	function aLaLoupe(e, choix, boutons, regler) {
		const g = creer('div', { className: 'parcours__choix parcours__choix--photos' }, ...boutons.map((b, i) => {
			const l = bouton({ className: 'parcours__loupe', ariaLabel: `Voir « ${choix[i].nom} » de près`, innerHTML: icones.loupe });
			l.addEventListener('click', () => CabParcours.comparer({ etape: e, choix, images: etats, depart: choix[i], croix: icones.fermer, prendre: (c) => { repondre(e, c.nom); regler(); noter(); caisse(); } }));
			return creer('div', { className: 'reperes' }, b, l);
		}));
		g.style.setProperty('--nombre', boutons.length);
		return g;
	}
	/* La couleur se montre sur le modèle quand on l'a en photo ; sinon sur un dos sans détail, à la vraie teinte. */
	function couleur(nomCouleur) {
		const vraie = appareils[`${simple(reponses['Modèle'] ?? '').replace(/\s+/g, '-')}-${simple(nomCouleur)}`];
		if (vraie) return creer('span', { className: 'parcours__appareil' }, creer('img', { src: vraie, width: 400, height: 400, alt: '' }));
		const dos = dessin(silhouette, 'parcours__appareil parcours__appareil--teinte');
		if (teintes[nomCouleur]) dos.style.setProperty('--teinte', teintes[nomCouleur]);
		else dos.classList.add('est-melange');
		return dos;
	}
	/* Écrire sa réponse, ou dire qu'on ne sait pas. */
	function ecrit(e) {
		const champ = creer('input', { className: 'saisie', type: 'text', maxLength: 60, autocomplete: 'off', placeholder: titreDe(e), ariaLabel: e.question, value: dites(e)[0] === NSP ? '' : dites(e)[0] ?? '' });
		souffler(champ, e.ecrire);
		champ.addEventListener('input', () => { const mot = champ.value.trim(); if (mot) reponses[cle(e)] = mot; else delete reponses[cle(e)]; noter(); caisse(); });
		const form = creer('form', { className: 'parcours__ecrit' }, champ);
		form.addEventListener('submit', (ev) => { ev.preventDefault(); if (dites(e).length) suivre(); });
		return [form, ignorer(e)];
	}
	function ignorer(e) {
		const b = bouton({ className: 'bouton bouton--doux parcours__ignorer', textContent: NSP });
		b.addEventListener('click', () => { repondre(e, NSP); suivre(); });
		return b;
	}
	/* La batterie : le nombre qu'on lit dans les réglages remplit la pile. Au-dessous de 80 %, elle se dit usée. */
	function pourcent(e) {
		const champ = creer('input', { className: 'saisie', type: 'text', inputMode: 'numeric', maxLength: 3, autocomplete: 'off', placeholder: '87', ariaLabel: 'Capacité maximale, en pourcentage', value: parseInt(dites(e)[0], 10) || '' });
		const pile = creer('div', { className: 'pile', ariaHidden: 'true' }, creer('i')), mot = creer('p', { className: 'doux', ariaLive: 'polite' });
		const lire = () => {
			const n = Number(champ.value.replace(/\D/g, '')), bon = n >= 1 && n <= 100;
			champ.value = champ.value.replace(/\D/g, '');
			pile.style.setProperty('--part', bon ? n / 100 : 0);
			pile.classList.toggle('est-usee', bon && n < 80);
			mot.textContent = !champ.value ? 'Entre 1 et 100.' : !bon ? 'Un nombre entre 1 et 100.' : n < 80 ? 'Elle est à changer.' : n < 90 ? 'Elle tient encore bien.' : 'Presque neuve.';
			if (bon) reponses[cle(e)] = `${n} %`; else if (dites(e)[0] !== NSP) delete reponses[cle(e)];
		};
		champ.addEventListener('input', () => { lire(); noter(); caisse(); });
		const form = creer('form', { className: 'parcours__pourcent' }, pile, creer('div', { className: 'parcours__nombre' }, champ, creer('span', { textContent: '%' })), mot);
		form.addEventListener('submit', (ev) => { ev.preventDefault(); if (dites(e).length) suivre(); });
		lire();
		return [form, ignorer(e)];
	}
	/* Une étape qui a sa pièce à elle. Le prix : celui de David pour cet appareil, cette face, ce choix. */
	function piece(e) {
		return CabParcours.pieces[e.piece]({ choix: choixDe(e), face: e.face, prise: dites(e)[0], prixDe: (c) => tarif(reponses.Appareil, e.face, c.nom), chiffre: connu(), appareil: reponses.Appareil, modele: reponses['Modèle'], photo: vrais[reponses['Modèle']], donnees: film, prendre: (c) => { repondre(e, c.nom); noter(); caisse(); } });
	}
	/* Quand venir (modules/venue). L'heure part à côté des réponses : le serveur la vérifie. */
	function venir(e) {
		return [CabVenue({ horaires, quand: reponses._quand ?? '', rappel: true, change: (valeur, mots) => {
			if (mots) { reponses[cle(e)] = mots; reponses._quand = valeur; } else { delete reponses[cle(e)]; delete reponses._quand; }
			noter();
			caisse();
		} })];
	}

	/* Reprise : prix de l'appareil intact, multiplié par chaque réponse déjà donnée. Un coefficient nul demande une étude. Sans tarif : zéro, « Sur devis ». */
	const connu = () => (modeles[reponses.Appareil]?.[reponses.Marque] ?? []).includes(reponses['Modèle']);
	function estimer() {
		if (nom === 'film') {
			const lignes = visibles().filter((e) => e.piece && dites(e).length).map((e) => [`Film ${dites(e)[0].toLowerCase()}, ${e.face.toLowerCase()}`, connu() ? tarif(reponses.Appareil, e.face, dites(e)[0]) : 0]);
			return { total: lignes.every(([, prix]) => prix) ? lignes.reduce((s, [, prix]) => s + prix, 0) : 0, lignes };
		}
		if (nom === 'reparation') {
			const possibles = choixDe(parcours.etapes.find((e) => e.id === 'Réparations'));
			const lignes = (reponses['Réparations'] ?? []).map((r) => [r, tarif(reponses['Modèle'], possibles.find((c) => c.nom === r)?.tarif ?? r)]);
			return { total: lignes.every(([, prix]) => prix) ? lignes.reduce((s, [, prix]) => s + prix, 0) : 0, lignes };
		}
		const base = tarif(reponses['Modèle'], reponses['Capacité']);
		return { total: base ? Math.floor(Math.round(base * coef() * 1e4) / 5e4) * 5 : 0, lignes: [] };
	}
	const coef = () => visibles().filter((e) => e.choix).flatMap((e) => choixDe(e).filter((c) => pris(e, c))).reduce((n, c) => n * (c.coef ?? 1), 1);
	/* Le prix compte jusqu'au nouveau montant. */
	let affiche = 0;
	function compter(ou, total) {
		const depart = affiche, debut = performance.now(), duree = calme() ? 0 : 400;
		affiche = total;
		ou.classList.toggle('parcours__prix', total > 0);
		if (!total) { ou.textContent = 'Sur devis'; return; }
		const pas = (t) => {
			if (affiche !== total) return;
			const part = duree ? Math.min(1, (t - debut) / duree) : 1;
			ou.textContent = euros(part < 1 ? Math.round(depart + (total - depart) * (1 - (1 - part) ** 3)) : total);
			if (part < 1) requestAnimationFrame(pas);
		};
		pas(debut);
	}

	/* Tout ce qui a été dit : le nom de la question en haut, la réponse dessous ; un toucher y retourne. */
	function dit(avant = () => {}) {
		return creer('div', { className: 'parcours__dit' }, ...visibles().filter((e) => seDemande(e) && dites(e).length && dites(e)[0] !== 'Autre').map((e) => {
			const b = bouton({}, doux(titreDe(e)), creer('span', { textContent: dites(e).join(', ') }));
			b.addEventListener('click', () => { avant(); if (e !== etape) aller(e); });
			return b;
		}));
	}

	/* Où l'on en est, comme dans les outils (extension/tunnel.js) : la partie, son rang en vert, et un trait par partie, qui se remplit question après question. Une partie faite se retouche. */
	const VOTRE = { Smartphone: 'téléphone', Tablette: 'tablette', Montre: 'montre', Ordinateur: 'ordinateur', Console: 'console', Manette: 'manette' }, dire = (n) => (n === 'Appareil' ? `Votre ${VOTRE[reponses.Appareil] ?? 'appareil'}` : n);
	const fil = creer('ol'), partie = creer('strong'), rang = creer('span', { className: 'pas-dit' }), avance = creer('nav', { className: 'parcours__avance', ariaLabel: 'Étapes' }, partie, rang, fil);
	function avancer() {
		const suite = visibles(), noms = [...new Set(suite.map((e) => e.phase).filter(Boolean))], ici = noms.indexOf(etape.phase), miennes = suite.filter((e) => e.phase === etape.phase);
		if (fil.children.length !== noms.length || [...fil.children].some((l, i) => l.dataset.nom !== noms[i])) fil.replaceChildren(...noms.map((n) => {
			const l = creer('li', {}, bouton({ ariaLabel: dire(n) }));
			l.dataset.nom = n;
			l.firstChild.addEventListener('click', () => aller(visibles().find((e) => e.phase === n)));
			return l;
		}));
		partie.textContent = dire(noms[ici]); rang.textContent = `${ici + 1} sur ${noms.length}`;
		[...fil.children].forEach((l, i) => {
			l.firstChild.disabled = i >= ici;
			l.firstChild.toggleAttribute('aria-current', i === ici);
			l.style.setProperty('--part', i < ici ? 1 : i === ici ? (miennes.indexOf(etape) + 1) / miennes.length : 0);
		});
	}

	/* La caisse : elle naît avec la deuxième question et reste la même jusqu'à l'envoi. */
	const prix = creer('span');
	const rappel = bouton({ className: 'parcours__rappel', ariaHasPopup: 'dialog' });
	rappel.addEventListener('click', () => { const f = fenetre('Vos réponses', icones.fermer, dit(() => f.close())); });
	const etiquette = doux(parcours.tarif ?? '');
	const objet = creer('div', { className: 'parcours__tarif' }, etiquette, creer('span', { ariaLive: 'polite' }, prix));
	const suite = bouton({ className: 'bouton parcours__continuer', textContent: 'Continuer' });
	const retour = bouton({ className: 'bouton bouton--doux bouton--carre parcours__retour', ariaLabel: 'Question précédente' }, icone('gauche'));
	const barre = creer('aside', { className: 'parcours__caisse', ariaLabel: 'Votre demande' }, creer('div', {}, rappel, objet, creer('div', { className: 'gestes' }, retour, suite)));
	suite.addEventListener('click', () => { if (etape.formulaire) formulaire.form.requestSubmit(); else suivre(); });
	retour.addEventListener('click', revenir);
	function caisse() {
		montrer();
		const faites = visibles().filter((e) => seDemande(e) && dites(e).length), modele = [INCONNU, NSP].includes(reponses['Modèle']) ? '' : reponses['Modèle'];
		const nomme = modele || reponses.Genre || (reponses.Appareil === 'Autre' ? 'Votre produit' : reponses.Appareil) || 'Vos réponses';
		const suiteDite = reponses.Appareil ? [reponses.Capacité, reponses.Couleur, !modele && reponses.Marque].filter((x) => x && x !== NSP && x !== 'Autre couleur').join(', ') : dites(faites.at(-1) ?? {}).join(', ');
		rappel.replaceChildren(...[imageDite(), creer('span', {}, creer('strong', { textContent: nomme }), doux(suiteDite || 'Vos réponses')), icone('haut')].filter(Boolean));
		rappel.hidden = !faites.length;
		/* Le prix n'apparaît que lorsqu'il y a quelque chose à chiffrer : une panne cochée, ou un appareil dont on connaît la reprise. Devant l'offre, il est déjà en grand. */
		const { total: compte, lignes } = parcours.tarif ? estimer() : { total: 0, lignes: [] };
		/* Sa capacité pas encore dite : le mieux payé des siens. */
		const plafond = nom === 'reprise' && !reponses.Capacité && modele ? Math.max(0, ...Object.entries(tarifs).filter(([c]) => c.startsWith(`${modele.toLowerCase()}|`)).map(([, v]) => v)) : 0;
		const total = compte || plafond;
		objet.hidden = etape.offre || (!total && !lignes.length);
		/* Tant qu'une réponse peut encore le baisser, le prix est un plafond, et le dit. */
		etiquette.textContent = nom === 'reprise' && visibles().some((e) => e.choix && !dites(e).length && choixDe(e).some((c) => c.coef < 1)) ? 'Jusqu\'à' : parcours.tarif;
		if (!objet.hidden) compter(prix, total);
		suite.textContent = etape.formulaire ? parcours.envoi : etape.offre ? (horaires ? 'Choisir quand venir' : 'Continuer') : 'Continuer';
		suite.disabled = seDemande(etape) && !dites(etape).length;
	}

	/* Les photos : le champ du navigateur reste là, caché derrière notre ligne ; ce qu'on joint se voit. */
	function photos() {
		const mot = creer('span', { textContent: 'Ajouter des photos' }), vues = creer('div', { className: 'parcours__vues' });
		const champ = creer('input', { className: 'cache', name: 'photos', type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true });
		champ.addEventListener('change', () => {
			const n = champ.files.length;
			mot.textContent = n ? `${n} photo${n > 1 ? 's' : ''}` : 'Ajouter des photos';
			vues.querySelectorAll('img').forEach((v) => URL.revokeObjectURL(v.src));
			vues.replaceChildren(...[...champ.files].slice(0, 4).map((x) => creer('img', { src: URL.createObjectURL(x), alt: '', width: 72, height: 72 })));
		});
		return creer('div', { className: 'large' }, creer('label', { className: 'parcours__photos' }, champ, mot, doux('Quatre au plus'), icone('plus')), vues);
	}

	/* Envoyé : le QR code à montrer au comptoir, le code à copier, ce qui est convenu, ce qu'il faut apporter. Le suivi s'ouvre seul dans cet onglet (modules/suivi). */
	function merci({ code, qr, message }, contact) {
		const [titre, ...reste] = (message || parcours.merci).split(/(?<=\.) /), heure = reponses._quand && !['rappel'].includes(reponses._quand) ? reponses.Venue : '';
		const texte = [...reste, code ? (heure ? 'On vous attend.' : 'On vous écrit vite.') : ''].filter(Boolean).join(' ');
		const tete = creer('div', { className: 'merci__tete' }, creer('h2', { className: 'parcours__affiche', textContent: titre }), texte && creer('p', { className: 'doux' }, ...phrases(texte)));
		const fin = creer('div', { className: `parcours__merci${code ? '' : ' parcours__carte'}`, role: 'status' }, tete);
		if (code) {
			const copier = bouton({ className: 'bouton bouton--doux', textContent: 'Copier le code' });
			copier.addEventListener('click', async () => {
				try { await navigator.clipboard.writeText(code); copier.textContent = 'Copié'; } catch { getSelection().selectAllChildren(fin.querySelector('.parcours__code')); }
			});
			const suivre = creer('a', { className: 'bouton', href: suivi, textContent: 'Suivre' });
			suivre.addEventListener('click', () => { try { sessionStorage.setItem('cab-suivi', JSON.stringify({ code, contact })); } catch { /* il tapera son code */ } });
			const { total } = estimer(), lignes = [['Appareil', [reponses['Modèle'] === INCONNU ? reponses.Marque : reponses['Modèle'] ?? reponses.Genre ?? reponses.Appareil, reponses.Capacité !== NSP && reponses.Capacité].filter(Boolean).join(', ')], [parcours.tarif, total ? euros(total) : 'Sur devis'], ['Venue', reponses.Venue], ['Paiement', reponses.Paiement], ['Magasin', magasins[0]]].filter(([, v]) => v);
			const encore = bouton({ className: 'lien', textContent: parcours.encore ?? (nom === 'reprise' ? 'Vendre un autre appareil' : 'Réparer un autre appareil') });
			encore.addEventListener('click', () => { dessiner(true); });
			fin.append(
				creer('section', { className: 'parcours__carte merci__billet' }, qr && dessin(qr, 'merci__qr'), creer('div', {}, creer('p', { textContent: 'À montrer au comptoir' }), creer('p', { className: 'parcours__code', ariaLabel: `Votre code : ${code}`, textContent: code }), creer('div', { className: 'gestes parcours__gestes' }, suivre, copier))),
				creer('section', { className: 'parcours__carte merci__convenu' }, creer('dl', {}, ...lignes.map(([q, v]) => creer('div', {}, creer('dt', { className: 'doux petit', textContent: q }), creer('dd', { className: v.endsWith(' €') ? 'parcours__prix' : '', textContent: v }))))),
				parcours.apporter && creer('section', { className: 'parcours__carte merci__apporter' }, creer('h3', { className: 'titre-3', textContent: 'À apporter' }), creer('ul', {}, ...parcours.apporter.map((a) => creer('li', {}, dessin(objets[a.dessin] ?? '', 'parcours__dessin'), creer('strong', { textContent: a.nom }), creer('span', { className: 'doux', textContent: a.dit }))))),
				encore);
		}
		scene.replaceChildren(fin);
		/* C'est fini : le code et ce qui est convenu prennent toute la largeur. */
		etabli?.boite.remove();
		page.classList.remove('a-l-etabli');
		barre.remove();
		avance.remove();
		page.classList.remove('est-debut');
		/* Envoyée, la demande ne se rejoue pas : la page repart de zéro. */
		oublier();
		formulaire = null;
		reponses = depart();
		[etape] = parcours.etapes;
		noter();
	}

	/* Un seul formulaire pour toute la visite : changer une réponse ne vide ni un champ ni une photo. */
	let formulaire = null;
	function preparer() {
		const contact = nom === 'contact';
		const champ = (titre, { balise = 'input', ...reglages }, classe = '') => creer('label', { className: `champ ${classe}` }, creer('span', { textContent: titre }), creer(balise, { className: 'saisie', ...reglages }));
		const erreur = creer('p', { className: 'parcours__erreur large', role: 'alert' });
		const envoi = contact ? creer('button', { className: 'bouton', textContent: parcours.envoi }) : suite;
		const precision = champ('', { balise: 'textarea', name: 'message', maxLength: 3000 }, 'large');
		const form = creer('form', { className: 'parcours__form parcours__carte' },
			champ('Votre nom', { name: 'nom', value: client.nom ?? '', required: true, autocomplete: 'name', maxLength: 60 }, 'parcours__qui'),
			champ('Téléphone', { name: 'telephone', value: client.telephone ?? '', type: 'tel', autocomplete: 'tel', maxLength: 30 }),
			champ('E-mail', { name: 'courriel', value: client.courriel ?? '', type: 'email', autocomplete: 'email', maxLength: 120 }),
			magasins.length > 1 && !contact && creer('label', { className: 'champ large' }, creer('span', { textContent: 'Votre magasin' }), creer('select', { className: 'saisie', name: 'magasin' }, ...magasins.map((m) => creer('option', { textContent: m })))),
			precision,
			parcours.photos && photos(),
			creer('input', { className: 'parcours__piege', name: 'site', tabIndex: -1, autocomplete: 'off', ariaHidden: 'true' }),
			erreur,
			creer('div', { className: 'parcours__envoi large' }, creer('p', { className: 'doux petit' }, 'On vous écrit seulement pour cette demande. ', creer('a', { className: 'parcours__savoir', href: confidentialite, textContent: 'En savoir plus' })), contact && envoi));
		form.addEventListener('submit', async (ev) => {
			ev.preventDefault();
			const saisie = new FormData(form);
			const jointes = saisie.getAll('photos').filter((f) => f.size);
			if (!saisie.get('telephone') && !saisie.get('courriel')) { erreur.textContent = 'Laissez un téléphone ou un e-mail.'; return; }
			if (jointes.length > 4) { erreur.textContent = 'Quatre photos au plus.'; return; }
			saisie.delete('photos');
			jointes.forEach((f) => saisie.append('photos[]', f));
			saisie.append('type', nom);
			/* L'heure part à part, le serveur la vérifie ; le prix, il le recompte. */
			const { _quand: quand = '', Venue: venue, ...lui } = reponses;
			saisie.append('quand', quand);
			saisie.append('reponses', JSON.stringify({ ...lui, ...(quand === 'rappel' && { Venue: venue }), ...(saisie.get('magasin') && { Magasin: saisie.get('magasin') }) }));
			envoi.disabled = true;
			erreur.textContent = '';
			try {
				const envoyer = (tetes) => fetch(route, { method: 'POST', body: saisie, headers: tetes });
				let recu = await envoyer(jeton ? { 'X-WP-Nonce': jeton } : {});
				/* Page restée ouverte trop longtemps : la demande part quand même, sans le compte. */
				if (jeton && recu.status === 403) recu = await envoyer({});
				const corps = await recu.json();
				if (!recu.ok) throw new Error(corps.message);
				merci(corps, saisie.get('telephone') || saisie.get('courriel'));
				if (!contact) scrollTo({ top: 0 });
			} catch (panne) {
				erreur.textContent = panne.message || 'La demande n\'est pas partie. Réessayez.';
			}
			envoi.disabled = false;
		});
		return { form, precision };
	}
	function finir() {
		formulaire ??= preparer();
		const decrire = nom === 'contact' || reponses.Appareil === 'Autre' || reponses['Modèle'] === INCONNU;
		formulaire.precision.firstChild.textContent = nom === 'contact' ? 'Votre message' : decrire ? 'Décrivez votre appareil' : 'Une précision ?';
		formulaire.precision.lastChild.required = decrire;
		return [formulaire.form];
	}
	const aider = (laquelle) => CabParcours.aide(aides[laquelle], { appareil: reponses.Appareil, marque: reponses.Marque }, icones, ecrans, point);
	const offrir = () => [CabParcours.offre({ nom, parcours, etapes: visibles(), teinte: teintes[reponses.Couleur], dites: reponses, estimer, tarif, coef, icones, jusqu_au, image: etabli ? null : imageDite(), dessinPanne: (r) => pannes[r] ?? pannes[Object.keys(pannes).find((n) => r.toLowerCase().endsWith(n.toLowerCase()))] ?? '', vosReponses: dit, aider, choisir: (question, reponse) => { if (reponse) reponses[question] = reponse; else delete reponses[question]; noter(); garder(); } })];

	/* Une estimation laissée en route se retrouve : l'appareil et ses réponses restent dans ce navigateur, sept jours, jamais un nom ni un numéro. */
	const GARDE = `cab-parcours-${nom}`;
	const garder = () => { try { if (reponses.Appareil) localStorage.setItem(GARDE, JSON.stringify({ quand: Date.now(), etape: etape.id, reponses })); } catch { /* navigation privée */ } };
	const oublier = () => { try { localStorage.removeItem(GARDE); } catch { /* idem */ } };
	function gardee() {
		try { const g = JSON.parse(localStorage.getItem(GARDE)); return g && Date.now() - g.quand < 6048e5 && g.reponses['Modèle'] && parcours.etapes.some((e) => e.id === g.etape) && parcours.etapes.every((e) => !e.piece || !g.reponses[e.id] || e.choix.some((c) => c.nom === g.reponses[e.id])) ? g : null; } catch { return null; }
	}
	function laissee() {
		const g = gardee();
		if (!g) return null;
		const b = bouton({ className: 'parcours__reprendre' }, photo(g.reponses['Modèle']) ?? image(g.reponses.Appareil, g.reponses.Marque), creer('span', {}, creer('strong', { textContent: g.reponses['Modèle'] === INCONNU ? g.reponses.Marque : g.reponses['Modèle'] }), doux('Reprendre où vous étiez.')), icone('chevron'));
		b.addEventListener('click', () => { reponses = { ...g.reponses }; aller(parcours.etapes.find((e) => e.id === g.etape)); });
		return b;
	}

	function dessiner(avant) {
		const premiere = etape === parcours.etapes[0];
		page.classList.toggle('est-debut', premiere);
		const contenu = etape.formulaire ? finir() : etape.offre ? offrir() : etape.venue ? venir(etape) : etape.pourcent ? pourcent(etape) : etape.ecrire ? ecrit(etape) : etape.piece ? piece(etape) : question(etape);
		const titre = etape.question && nom !== 'contact' && creer('h2', { className: premiere ? 'titre-2' : 'parcours__affiche parcours__question', textContent: etape.question });
		const texte = etape.photos && reponses.Appareil !== 'Smartphone' ? `${etape.texte} Exemple sur un téléphone.` : etape.source === 'modeles' && listes.modeles().length > 1 ? 'Du plus récent au plus ancien.' : etape.texte;
		const lien = etape.aide && aides[etape.aide].onglets.some((o) => o.pour.includes(reponses.Appareil)) && bouton({ className: 'parcours__aide', ariaLabel: aides[etape.aide].titre }, 'Aide', creer('img', { src: point, width: 24, height: 24, alt: '' }));
		if (lien) lien.addEventListener('click', () => aider(etape.aide));
		const tete = titre && creer('div', { className: 'parcours__tete' }, etape.dessin && dessin(pannes[etape.dessin], 'parcours__signe'), lien ? creer('div', { className: 'parcours__titre' }, titre, lien) : titre, texte && creer('p', { className: 'doux' }, ...phrases(texte)));
		const zone = creer('section', { className: 'parcours__etape', tabIndex: -1 }, premiere && laissee(), tete, ...contenu.filter(Boolean));
		scene.replaceChildren(zone);
		const pose = etabli && !premiere;
		page.classList.toggle('a-l-etabli', Boolean(pose));
		if (pose) { if (!etabli.boite.isConnected) scene.before(etabli.boite); } else etabli?.boite.remove();
		if (premiere || nom === 'contact') { barre.remove(); avance.remove(); } else { (pose ? etabli.boite : scene).before(avance); page.append(barre); avancer(); caisse(); garder(); }
		if (avant) { zone.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); }
	}

	function reprendre(etat) {
		const cible = etat?.parcours === nom && parcours.etapes.find((e) => e.id === etat.etape);
		if (!cible) return false;
		reponses = { ...etat.reponses };
		etape = cible;
		return true;
	}
	/* Retoucher « Revendre » dans le menu, c'est vouloir recommencer. */
	document.addEventListener('click', (ev) => { const lien = ev.target.closest('a[href]'); if (lien?.pathname === location.pathname && !lien.hash) history.replaceState(null, ''); });
	addEventListener('popstate', (ev) => { if (reprendre(ev.state)) dessiner(true); });
	/* Une adresse déjà remplie (reprise, réparation) : chaque réponse qui existe vraiment est prise, et l'on commence à la première question restée sans réponse. */
	if (!reprendre(history.state)) {
		const adresse = new URLSearchParams(location.search);
		for (const e of parcours.etapes) {
			const valeur = adresse.get(simple(e.id)) ?? adresse.get(simple(e.court ?? '')), valeurs = e.plusieurs ? valeur?.split(',') : [valeur];
			if (valeur && (e.source || e.choix) && visibles().includes(e) && valeurs.every((v) => choixDe(e).some((c) => c.nom === v))) repondre(e, e.plusieurs ? valeurs : valeur);
		}
		etape = visibles().find((e) => !seDemande(e) || !dites(e).length) ?? etape;
	}
	dessiner(false);
});
}
