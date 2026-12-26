/**
 * Joue un parcours : une question à la fois, en grand. La caisse, collée au bas de l'écran, garde les réponses (chacune se reprend d'un toucher), le prix qui se construit et les deux gestes.
 * On peut aussi taper son modèle : les étapes déjà dites sautent. À la fin, le montant, puis le formulaire ; ou le rayon filtré.
 * Chaque étape est un cran de l'historique : le retour du navigateur et le rechargement ne perdent aucune réponse.
 */
const creer = (balise, reglages = {}, ...enfants) => {
	const e = Object.assign(document.createElement(balise), reglages);
	e.append(...enfants.filter(Boolean));
	return e;
};
/* Les dessins et les icônes viennent du thème, jamais du visiteur. */
const dessin = (svg, classe) => creer('span', { className: classe, innerHTML: svg });
const simple = (mot) => mot.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const serre = (mot) => simple(mot).replace(/\s+/g, '');

document.querySelectorAll('[data-parcours]').forEach((page) => {
	const { nom, route, parcours, modeles, tarifs, magasins, horaires, rayon, confidentialite, icones, autre, silhouette, appareils, vrais, etats, pannes, teintes, jeton, client, suivi } = JSON.parse(page.dataset.parcours);
	const scene = page.querySelector('.parcours__scene');
	const AUTRE = 'Autre marque';
	let reponses = {};
	let etape = parcours.etapes[0];

	const icone = (n) => dessin(icones[n], 'parcours__icone');
	const doux = (texte) => creer('span', { className: 'doux petit', textContent: texte });
	const bouton = (reglages, ...enfants) => creer('button', { type: 'button', ...reglages }, ...enfants);
	const visibles = () => parcours.etapes.filter((e) => reponses.Appareil === 'Autre' ? e.formulaire : !e.si || !reponses.Appareil || e.si.includes(reponses.Appareil));
	const listes = {
		types: () => Object.keys(modeles),
		marques: () => [...Object.keys(modeles[reponses.Appareil] ?? {}), AUTRE],
		modeles: () => modeles[reponses.Appareil]?.[reponses.Marque] ?? [],
	};
	const tous = Object.entries(modeles).flatMap(([appareil, marques]) => Object.entries(marques).flatMap(([marque, liste]) => liste.map((m) => ({ appareil, marque, nom: m, mots: `${serre(m)} ${serre(marque)}${serre(m)}` }))));
	/* Dès qu'un choix dit pour quels appareils il est (« pour »), les autres sont ceux d'un téléphone, d'une tablette ou d'une montre. */
	const PORTES = ['Smartphone', 'Tablette', 'Montre'];
	const choixDe = (e) => {
		const choix = (e.source ? listes[e.source]() : e.choix).map((c) => (typeof c === 'string' ? { nom: c } : c));
		const convient = choix.some((c) => c.pour) && reponses.Appareil ? choix.filter((c) => (c.pour ?? PORTES).includes(reponses.Appareil)) : choix;
		/* Avec des dessins, « Aucun » et « Je ne sais pas » ferment la grille. */
		return e.dessins ? [...convient.filter((c) => !c.seul), ...convient.filter((c) => c.seul)] : convient;
	};
	const dites = (e) => [reponses[e.id] ?? []].flat();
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
	const imageDite = () => photo(reponses['Modèle']) ?? image(reponses.Appareil, reponses.Marque, reponses.Couleur);

	/* La génération d'un modèle, lue dans son nom : « iPhone 13 Pro » est un iPhone 13, « Galaxy A55 » un Galaxy A. */
	function generation(modele) {
		if (/^Galaxy [AZ]/.test(modele)) return modele.slice(0, 8);
		if (/^iPhone X/.test(modele)) return 'iPhone X';
		return modele.match(/^(?:iPhone|Galaxy|Pixel|Xiaomi|Redmi Note|Redmi) (?:SE|S?\d+)/)?.[0] ?? '';
	}
	/* Une longue liste se trie d'un toucher : une capsule par génération, « Tous » d'abord. Celles qui n'ont pas de génération restent dans « Tous ». */
	function generations(boutons) {
		const noms = [...new Set(boutons.map((b) => generation(b.dataset.modele)).filter(Boolean))];
		if (boutons.length < 12 || noms.length < 3) return null;
		const capsules = ['', ...noms].map((g) => bouton({ textContent: g || 'Tous', ariaPressed: String(!g) }));
		capsules.forEach((c, i) => c.addEventListener('click', () => {
			capsules.forEach((x) => { x.ariaPressed = String(x === c); });
			boutons.forEach((b) => { b.hidden = i > 0 && generation(b.dataset.modele) !== noms[i - 1]; });
			c.scrollIntoView({ block: 'nearest', inline: 'center' });
		}));
		return creer('div', { className: 'parcours__generations', role: 'group', ariaLabel: 'Génération' }, ...capsules);
	}

	/* La suite : la première question sans réponse. Une réponse reprise ramène donc là où on en était. */
	function suivre() {
		const suite = visibles();
		const cible = suite.slice(suite.indexOf(etape) + 1).find((e) => e.formulaire || !dites(e).length);
		if (cible) { aller(cible); return; }
		noter();
		const adresse = new URL(rayon);
		suite.forEach((e) => Object.entries(choixDe(e).find((c) => pris(e, c))?.vers ?? {}).forEach(([cle, valeur]) => adresse.searchParams.set(cle, valeur)));
		location.href = adresse;
	}
	function revenir() {
		if (reponses.Appareil === 'Autre') { reponses = {}; aller(parcours.etapes[0]); return; }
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
		if (reponses[e.id] !== valeur && e.source === 'types') reponses = {};
		if (reponses[e.id] !== valeur && e.source === 'marques') delete reponses['Modèle'];
		reponses[e.id] = valeur;
	}

	/* Touché, le champ souffle un exemple, lettre par lettre, l'efface, puis reste vide : à vous d'écrire. La première frappe l'arrête. */
	function souffler(champ, exemple) {
		const repos = champ.placeholder, regle = document.createElement('canvas').getContext('2d');
		/* Au repos, le champ s'arrête juste après ses mots : le même air à droite du texte qu'à gauche de la loupe. */
		document.fonts.ready.then(() => { const s = getComputedStyle(champ); regle.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; champ.form.style.setProperty('--repos', `${Math.ceil(regle.measureText(repos).width) + parseFloat(s.paddingLeft) + 16}px`); });
		let suite;
		const ecrire = (n, pas) => {
			champ.placeholder = exemple.slice(0, n) || ' ';
			if (n === exemple.length && pas > 0) suite = setTimeout(ecrire, 1100, n - 1, -1);
			else if (n > 0 || pas > 0) suite = setTimeout(ecrire, pas > 0 ? 75 : 35, n + pas, pas);
		};
		champ.addEventListener('focus', () => { if (champ.value) return; if (matchMedia('(prefers-reduced-motion: reduce)').matches) champ.placeholder = ' '; else ecrire(0, 1); });
		champ.addEventListener('input', () => { clearTimeout(suite); champ.placeholder = ' '; });
		champ.addEventListener('blur', () => { clearTimeout(suite); champ.placeholder = repos; });
	}

	/* Taper son modèle : la page répond sous le champ. Ce qui n'est pas dans la liste se garde tel quel. */
	function chercheur(liste, choisir, autrement) {
		const champ = creer('input', { className: 'saisie', type: 'search', maxLength: 60, autocomplete: 'off', minLength: 2, placeholder: matchMedia('(max-width: 860px)').matches ? 'Votre modèle' : 'Renseignez votre modèle', ariaLabel: 'Votre modèle' });
		souffler(champ, liste === tous ? 'iPhone 13' : liste[0]?.nom ?? 'iPhone 13');
		const trouves = creer('div', { className: 'parcours__choix parcours__choix--modeles colle', hidden: true });
		const form = creer('form', { className: 'parcours__chercher' }, icone('recherche'), champ);
		const chercher = () => {
			const mots = serre(champ.value);
			const vus = mots ? liste.filter((m) => m.mots.includes(mots)).slice(0, liste === tous ? 12 : 60) : [];
			trouves.replaceChildren(...vus.map((m) => touche(m.nom, { suite: photo(m.nom) ?? image(m.appareil, m.marque), clic: () => choisir(m) })), ...(mots && !vus.length ? [touche(`Continuer avec « ${champ.value.trim()} »`, { suite: icone('chevron'), clic: () => choisir({ nom: champ.value.trim() }) })] : []));
			trouves.hidden = !mots;
			autrement.forEach((a) => { a.hidden = Boolean(mots); });
		};
		champ.addEventListener('input', chercher);
		form.addEventListener('submit', (ev) => { ev.preventDefault(); trouves.querySelector('button')?.click(); });
		return [form, trouves];
	}
	function touche(titre, { sous, suite, clic, role, classe = '' }) {
		const b = bouton({ className: `parcours__bouton ${classe}` }, creer('span', { className: 'parcours__nom' }, creer('strong', { textContent: titre }), sous), suite);
		if (role) b.setAttribute('role', role);
		b.addEventListener('click', clic);
		return b;
	}

	/* Une seule réponse : on avance au toucher, sauf devant des photos, qui se comparent. */
	function question(e) {
		const choix = choixDe(e);
		const attend = e.plusieurs || e.photos;
		const forme = e.photos ? 'photos' : e.dessins ? 'pannes' : e.source ?? 'reponses';
		/* Les modèles se montrent en photo quand on a celle du premier et de la moitié des autres : une page ne s'ouvre jamais sur des dos vides. Sinon la liste reste une liste. */
		const enPhotos = e.source === 'modeles' && vrais[choix[0]?.nom] && choix.filter((c) => vrais[c.nom]).length * 2 > choix.length;
		const suiteDe = (c) => {
			if (e.source === 'types') return image(c.nom);
			if (enPhotos) return photo(c.nom) ?? dessin(silhouette, 'parcours__appareil');
			if (e.photos) return creer('span', { className: 'parcours__photo' }, creer('img', { src: etats[c.image], width: 734, height: 548, alt: '' }));
			if (e.dessins) return pannes[c.nom] && dessin(pannes[c.nom], 'parcours__dessin');
			if (e.id === 'Couleur' && teintes[c.nom]) { const t = creer('i', { className: 'parcours__teinte' }); t.style.background = teintes[c.nom]; return t; }
			return null;
		};
		const sousDe = (c) => {
			if (e.tarifs) { const prix = tarif(reponses['Modèle'], c.tarif ?? c.nom); return prix ? creer('span', { className: 'parcours__prix', textContent: `${prix} €` }) : doux('Sur devis'); }
			return c.texte && doux(c.texte);
		};
		const boutons = choix.map((c) => touche(c.nom, {
			sous: sousDe(c), suite: suiteDe(c), role: e.plusieurs ? 'checkbox' : 'radio',
			clic: () => {
				if (e.plusieurs) {
					const avant = dites(e), seuls = choix.filter((x) => x.seul).map((x) => x.nom);
					reponses[e.id] = avant.includes(c.nom) ? avant.filter((x) => x !== c.nom) : c.seul ? [c.nom] : [...avant.filter((x) => !seuls.includes(x)), c.nom];
				} else repondre(e, c.nom);
				if (!attend) { suivre(); return; }
				regler();
				noter();
				caisse();
			},
		}));
		const regler = () => boutons.forEach((b, i) => b.setAttribute('aria-checked', pris(e, choix[i])));
		if (e.source === 'modeles') boutons.forEach((b, i) => { b.dataset.modele = choix[i].nom; });
		regler();
		const rang = (classes, liste) => {
			const g = creer('div', { className: `parcours__choix ${classes}` }, ...liste);
			g.style.setProperty('--nombre', liste.length <= 5 ? liste.length : e.dessins ? (liste.length % 5 ? 4 : 5) : e.source === 'marques' ? 5 : 3);
			return g;
		};
		/* Les pannes : les courantes d'abord, en grand ; les autres ensuite ; « Aucun » et « Je ne sais pas » ferment. */
		const seuls = boutons.filter((b, i) => e.dessins && choix[i].seul);
		const courants = boutons.filter((b, i) => choix[i].courante);
		const autres = boutons.filter((b) => !seuls.includes(b) && !courants.includes(b));
		const titre = (mot) => creer('h3', { className: 'titre-3', textContent: mot });
		const grille = seuls.length || courants.length
			? creer('div', { className: 'parcours__rangs' }, ...(courants.length ? [titre('Les plus courantes'), rang('parcours__choix--pannes parcours__choix--courantes', courants), titre('Les autres')] : []), rang('parcours__choix--pannes', autres), seuls.length && rang('parcours__choix--reponses', seuls))
			: rang(enPhotos ? 'parcours__choix--vrais' : `parcours__choix--${forme}${e.source === 'modeles' ? ' colle' : ''}`, boutons);
		Object.assign(grille, { role: e.plusieurs ? 'group' : 'radiogroup', ariaLabel: e.question || parcours.titre });
		if (e.source === 'types') {
			if (parcours.autre) grille.append(touche(parcours.autre.titre, { suite: dessin(autre, 'parcours__appareil'), clic: () => { reponses = { Appareil: 'Autre' }; suivre(); } }));
			const [champ, trouves] = chercheur(tous, (m) => {
				reponses = m.appareil ? { Appareil: m.appareil, Marque: m.marque, Modèle: m.nom } : { Appareil: 'Autre', Modèle: m.nom };
				etape = parcours.etapes.find((x) => x.source === 'types');
				suivre();
			}, [grille]);
			page.querySelector('.parcours__place').replaceChildren(champ);
			return [trouves, grille];
		}
		if (e.source !== 'modeles') return [grille];
		const liste = tous.filter((m) => m.appareil === reponses.Appareil && m.marque === reponses.Marque);
		const tri = generations(boutons);
		return [...chercheur(liste, (m) => { repondre(e, m.nom); suivre(); }, [grille, tri].filter(Boolean)), tri, choix.length && grille];
	}

	/* Reprise : prix de l'appareil intact, multiplié par chaque réponse déjà donnée. Un coefficient nul demande une étude. Sans tarif : zéro, « Sur devis ». */
	function estimer() {
		if (nom === 'reparation') {
			const possibles = choixDe(parcours.etapes.find((e) => e.id === 'Réparations'));
			const lignes = (reponses['Réparations'] ?? []).map((r) => [r, tarif(reponses['Modèle'], possibles.find((c) => c.nom === r)?.tarif ?? r)]);
			return { total: lignes.every(([, prix]) => prix) ? lignes.reduce((s, [, prix]) => s + prix, 0) : 0, lignes };
		}
		const base = tarif(reponses['Modèle'], reponses['Capacité']);
		const coef = visibles().filter((e) => e.choix).flatMap((e) => choixDe(e).filter((c) => pris(e, c))).reduce((n, c) => n * (c.coef ?? 1), 1);
		return { total: base ? Math.floor((base * coef) / 5) * 5 : 0, lignes: [] };
	}
	/* Le prix compte jusqu'au nouveau montant. */
	let affiche = 0;
	function compter(ou, total) {
		const depart = affiche, debut = performance.now(), duree = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400;
		affiche = total;
		ou.classList.toggle('parcours__prix', total > 0);
		if (!total) { ou.textContent = 'Sur devis'; return; }
		const pas = (t) => {
			if (affiche !== total) return;
			const part = duree ? Math.min(1, (t - debut) / duree) : 1;
			ou.textContent = `${Math.round(depart + (total - depart) * (1 - (1 - part) ** 3))} €`;
			if (part < 1) requestAnimationFrame(pas);
		};
		pas(debut);
	}

	/* Ce que le client a déjà dit, une case par question, toujours à la même place. */
	function dit() {
		return creer('div', { className: 'parcours__dit' }, ...visibles().filter((e) => !e.formulaire).map((e) => {
			const mots = dites(e), titre = e.court ?? e.id;
			const b = bouton({ disabled: !mots.length && e !== etape }, doux(titre), creer('span', { textContent: mots.length > 1 ? `${mots.length} ${titre.toLowerCase()}` : mots[0] ?? '' }));
			if (e === etape) b.setAttribute('aria-current', 'step');
			b.addEventListener('click', () => { if (e !== etape) aller(e); });
			return b;
		}));
	}

	/* La caisse : elle naît avec la deuxième question et reste la même jusqu'au montant. */
	const prix = creer('strong', { ariaLive: 'polite' });
	const portrait = creer('div', { className: 'parcours__portrait' });
	const objet = creer('div', { className: 'parcours__objet' }, parcours.tarif && doux(parcours.tarif), prix);
	const suite = bouton({ className: 'bouton parcours__continuer', textContent: 'Continuer' });
	const retour = bouton({ className: 'bouton bouton--doux bouton--carre parcours__retour', ariaLabel: 'Question précédente' }, icone('gauche'));
	const reponsesDites = creer('div');
	const barre = creer('aside', { className: 'parcours__caisse', ariaLabel: 'Votre demande' }, creer('div', {}, creer('div', { className: 'parcours__resume' }, portrait, reponsesDites), objet, creer('div', { className: 'gestes' }, retour, suite)));
	suite.addEventListener('click', suivre);
	retour.addEventListener('click', revenir);
	function caisse() {
		reponsesDites.replaceChildren(dit());
		reponsesDites.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
		portrait.replaceChildren(...[imageDite()].filter(Boolean));
		/* Le prix n'apparaît que lorsqu'il y a quelque chose à chiffrer : une panne cochée, ou un appareil dont on connaît la reprise. */
		const { total } = parcours.tarif ? estimer() : { total: 0 };
		objet.hidden = !total && !(nom === 'reparation' && reponses['Réparations']?.length);
		if (!objet.hidden) compter(prix, total);
		suite.disabled = !dites(etape).length;
	}

	/* La fin : le montant d'abord, puis tout ce qui a été dit. */
	function montant() {
		if (!parcours.tarif) return null;
		const { total, lignes } = estimer();
		const nomme = [reponses['Modèle'] || (reponses.Appareil === 'Autre' ? 'Votre appareil' : reponses.Appareil), reponses['Capacité']].filter(Boolean).join(', ');
		const somme = creer('strong', { className: `parcours__somme${total ? ' parcours__prix' : ''}`, textContent: total ? `${total} €` : 'Sur devis' });
		affiche = total;
		return creer('section', { className: 'parcours__estime' },
			creer('div', { className: 'parcours__montant' }, creer('div', {}, creer('h2', { className: 'titre-2', textContent: nomme }), creer('p', { className: 'doux', textContent: parcours.tarif }), somme, creer('p', { className: 'doux', textContent: total ? parcours.note : parcours.sans_tarif })), imageDite()),
			lignes.length > 1 && creer('ul', {}, ...lignes.map(([r, p]) => creer('li', {}, creer('span', { textContent: r }), creer('span', { className: p ? 'parcours__prix' : 'doux', textContent: p ? `${p} €` : 'Sur devis' })))),
			reponses.Appareil !== 'Autre' && dit());
	}

	/* Les photos : le champ du navigateur reste là, caché derrière notre ligne. */
	function photos() {
		const mot = creer('span', { textContent: 'Ajouter des photos' });
		const champ = creer('input', { className: 'cache', name: 'photos', type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true });
		champ.addEventListener('change', () => { const n = champ.files.length; mot.textContent = n ? `${n} photo${n > 1 ? 's' : ''}` : 'Ajouter des photos'; });
		return creer('label', { className: 'parcours__photos large' }, champ, mot, doux('Quatre au plus'), icone('plus'));
	}

	/* La fin de l'envoi : le code en grand, à copier, et le suivi, qui s'ouvre tout seul dans cet onglet (modules/suivi). */
	function merci({ code, message }, contact) {
		const [titre, ...reste] = (message || parcours.merci).split(/(?<=\.) /);
		const fin = creer('div', { className: 'parcours__merci', role: 'status' }, creer('h2', { className: 'parcours__affiche', textContent: titre }), reste.length && creer('p', { className: 'doux', textContent: reste.join(' ') }));
		if (code) {
			const copier = bouton({ className: 'bouton bouton--doux', textContent: 'Copier le code' });
			copier.addEventListener('click', async () => {
				try { await navigator.clipboard.writeText(code); copier.textContent = 'Copié'; } catch { getSelection().selectAllChildren(fin.querySelector('.parcours__code')); }
			});
			const suivre = creer('a', { className: 'bouton', href: suivi, textContent: 'Suivre' });
			suivre.addEventListener('click', () => { try { sessionStorage.setItem('cab-suivi', JSON.stringify({ code, contact })); } catch { /* il tapera son code */ } });
			fin.append(creer('p', { className: 'parcours__code', ariaLabel: `Votre code : ${code}`, textContent: code }), creer('div', { className: 'gestes parcours__gestes' }, suivre, copier));
		}
		scene.replaceChildren(fin);
		/* Envoyée, la demande ne se rejoue pas : la page repart de zéro. */
		formulaire = null;
		reponses = {};
		[etape] = parcours.etapes;
		noter();
	}

	/* « Quand passer ? » : les cinq prochains jours où le magasin ouvre, lus dans ses horaires, puis le matin ou l'après-midi. C'est un souhait : sans réponse, la demande part aussi. */
	function passage() {
		const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
		const semaine = Object.fromEntries((horaires ?? '').split('\n').map((l) => [l.split(':')[0].trim().toLowerCase(), l.match(/\d{1,2}:\d{2}/g) ?? []]));
		const jours = [];
		for (let n = 1; n < 15 && jours.length < 5; n += 1) {
			const jour = new Date(Date.now() + n * 864e5), heures = semaine[JOURS[jour.getDay()]] ?? [];
			if (heures.length) jours.push({ jour, moments: [parseInt(heures[0], 10) < 12 && 'Matin', parseInt(heures.at(-1), 10) > 13 && 'Après-midi'].filter(Boolean) });
		}
		if (!jours.length) return null;
		const garde = creer('input', { type: 'hidden', name: 'passage' });
		const rangJours = creer('div', { className: 'parcours__creneaux', role: 'group', ariaLabel: 'Jour' }), rangMoments = creer('div', { className: 'parcours__creneaux', role: 'group', ariaLabel: 'Moment' });
		let choisi = null, moment = '';
		const ecrire = () => { garde.value = choisi ? `${choisi.jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${moment ? `, ${moment.toLowerCase()}` : ''}` : ''; };
		const montrer = () => {
			[...rangJours.children].forEach((b, i) => { b.ariaPressed = String(jours[i] === choisi); });
			rangMoments.replaceChildren(...(choisi?.moments ?? []).map((m) => { const b = bouton({ textContent: m, ariaPressed: String(m === moment) }); b.addEventListener('click', () => { moment = moment === m ? '' : m; montrer(); }); return b; }));
			ecrire();
		};
		rangJours.append(...jours.map((j) => { const b = bouton({ textContent: j.jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }) }); b.addEventListener('click', () => { choisi = choisi === j ? null : j; moment = ''; montrer(); }); return b; }));
		montrer();
		return creer('div', { className: 'parcours__passage large' }, creer('h2', { className: 'titre-3', textContent: 'Quand passer au magasin ?' }), rangJours, rangMoments, garde);
	}

	/* Un seul formulaire pour toute la visite : changer une réponse ne vide ni un champ ni une photo. */
	let formulaire = null;
	function preparer() {
		const champ = (titre, { balise = 'input', ...reglages }, classe = '') => creer('label', { className: `champ ${classe}` }, creer('span', { textContent: titre }), creer(balise, { className: 'saisie', ...reglages }));
		const erreur = creer('p', { className: 'parcours__erreur large', role: 'alert' });
		const envoi = creer('button', { className: 'bouton', textContent: parcours.envoi });
		const precision = champ('', { balise: 'textarea', name: 'message', maxLength: 3000 }, 'large');
		const form = creer('form', { className: 'parcours__form' },
			nom !== 'contact' && passage(),
			nom !== 'contact' && creer('h2', { className: 'titre-3 large', textContent: 'Où vous répondre ?' }),
			champ('Votre nom', { name: 'nom', value: client.nom ?? '', required: true, autocomplete: 'name', maxLength: 60 }, 'parcours__qui'),
			champ('Téléphone', { name: 'telephone', value: client.telephone ?? '', type: 'tel', autocomplete: 'tel', maxLength: 30 }),
			champ('E-mail', { name: 'courriel', value: client.courriel ?? '', type: 'email', autocomplete: 'email', maxLength: 120 }),
			magasins.length > 1 && nom !== 'contact' && creer('label', { className: 'champ large' }, creer('span', { textContent: 'Votre magasin' }), creer('select', { className: 'saisie', name: 'magasin' }, ...magasins.map((m) => creer('option', { textContent: m })))),
			precision,
			parcours.photos && photos(),
			creer('input', { className: 'parcours__piege', name: 'site', tabIndex: -1, autocomplete: 'off', ariaHidden: 'true' }),
			erreur,
			creer('div', { className: 'parcours__envoi large' }, creer('p', { className: 'doux petit' }, 'On vous écrit par WhatsApp, SMS ou e-mail, seulement pour cette demande. ', creer('a', { className: 'parcours__savoir', href: confidentialite, textContent: 'En savoir plus' })), envoi));
		form.addEventListener('submit', async (ev) => {
			ev.preventDefault();
			const saisie = new FormData(form);
			const jointes = saisie.getAll('photos').filter((f) => f.size);
			if (!saisie.get('telephone') && !saisie.get('courriel')) { erreur.textContent = 'Laissez un téléphone ou un e-mail.'; return; }
			if (jointes.length > 4) { erreur.textContent = 'Quatre photos au plus.'; return; }
			saisie.delete('photos');
			jointes.forEach((f) => saisie.append('photos[]', f));
			const { total } = parcours.tarif ? estimer() : {};
			saisie.append('type', nom);
			saisie.append('reponses', JSON.stringify({ ...reponses, ...(saisie.get('magasin') && { Magasin: saisie.get('magasin') }), ...(saisie.get('passage') && { 'Passage souhaité': saisie.get('passage') }), ...(total && { 'Estimation affichée': `${total} €` }) }));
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
				if (nom !== 'contact') scrollTo({ top: 0 });
			} catch (panne) {
				erreur.textContent = panne.message || 'La demande n\'est pas partie. Réessayez.';
				envoi.disabled = false;
			}
		});
		return { form, precision };
	}
	function finir() {
		formulaire ??= preparer();
		const decrire = nom === 'contact' || reponses.Appareil === 'Autre';
		formulaire.precision.firstChild.textContent = nom === 'contact' ? 'Votre message' : decrire ? 'Décrivez votre appareil' : 'Une précision ?';
		formulaire.precision.lastChild.required = decrire;
		const lien = nom !== 'contact' && bouton({ className: 'lien parcours__revenir' }, icone('gauche'), 'Retour');
		if (lien) lien.addEventListener('click', revenir);
		return [lien, montant(), formulaire.form];
	}

	function aide() {
		if (!etape.aide) return null;
		const fenetre = creer('dialog', { className: 'fenetre' }, creer('div', { className: 'fenetre__tete' }, creer('h2', { textContent: etape.aide.titre }), bouton({ className: 'croix', ariaLabel: 'Fermer', innerHTML: icones.fermer })), creer('p', { className: 'doux', textContent: etape.aide.texte }));
		fenetre.querySelector('button').addEventListener('click', () => fenetre.close());
		const lien = bouton({ className: 'lien', textContent: `${etape.aide.titre} ?` });
		lien.addEventListener('click', () => fenetre.showModal());
		return creer('span', {}, lien, fenetre);
	}

	function dessiner(avance) {
		const premiere = etape === parcours.etapes[0];
		page.classList.toggle('est-debut', premiere);
		const contenu = etape.formulaire ? finir() : question(etape);
		const titre = etape.question && creer('h2', { className: premiere ? 'titre-2' : 'parcours__affiche parcours__question', textContent: etape.question });
		const tete = titre && creer('div', { className: 'parcours__tete' }, titre, (etape.texte || etape.aide) && creer('p', { className: 'doux' }, etape.texte ?? '', aide()));
		const zone = creer('section', { className: 'parcours__etape', tabIndex: -1 }, tete, ...contenu);
		scene.replaceChildren(zone);
		if (premiere || etape.formulaire) barre.remove(); else { page.append(barre); caisse(); }
		if (avance) { zone.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); }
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
	/* Une adresse déjà remplie (modules/outils) fait sauter les questions connues, si la réponse existe vraiment. */
	if (!reprendre(history.state)) {
		const adresse = new URLSearchParams(location.search);
		for (const e of parcours.etapes) {
			const valeur = adresse.get(simple(e.id));
			const valeurs = e.plusieurs ? valeur?.split(',') : [valeur];
			if (!valeur || !e.source && !e.choix || !valeurs.every((v) => choixDe(e).some((c) => c.nom === v))) break;
			repondre(e, e.plusieurs ? valeurs : valeur);
			const ordre = visibles();
			etape = ordre[ordre.indexOf(e) + 1] ?? e;
		}
	}
	dessiner(false);
});
