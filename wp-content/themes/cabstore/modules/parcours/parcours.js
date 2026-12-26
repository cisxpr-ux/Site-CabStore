/* Joue un parcours : une question à la fois, retour, estimation, puis envoi ou rayon filtré. */
const creer = (balise, reglages = {}, ...enfants) => {
	const e = Object.assign(document.createElement(balise), reglages);
	e.append(...enfants.filter(Boolean));
	return e;
};
/* Les images et les icônes viennent du thème, jamais du visiteur. */
const dessin = (svg, classe) => creer('span', { className: classe, innerHTML: svg });

document.querySelectorAll('[data-parcours]').forEach((boite) => {
	const { nom, route, parcours, modeles, tarifs, magasins, rayon, confidentialite, icones, appareils, dessins, pannes, jeton, client, suivi } = JSON.parse(boite.dataset.parcours);
	const page = boite.closest('.parcours-page');
	const reponses = {};
	let etape = parcours.etapes[0];

	const icone = (n) => dessin(icones[n], 'parcours__icone');
	const visibles = () => parcours.etapes.filter((e) => !e.si || !reponses.Appareil || e.si.includes(reponses.Appareil));
	const phases = [...new Set(parcours.etapes.map((e) => e.phase))];
	const listes = {
		types: () => Object.keys(modeles),
		marques: () => Object.keys(modeles[reponses.Appareil] ?? {}),
		modeles: () => modeles[reponses.Appareil]?.[reponses.Marque] ?? [],
	};
	/* Dès qu'un choix dit pour quels appareils il est (« pour »), les autres sont ceux d'un téléphone, d'une tablette ou d'une montre. */
	const PORTES = ['Smartphone', 'Tablette', 'Montre'];
	const choixDe = (e) => {
		const tous = (e.source ? listes[e.source]() : e.choix).map((c) => (typeof c === 'string' ? { nom: c } : c));
		const convient = tous.some((c) => c.pour) && reponses.Appareil ? tous.filter((c) => (c.pour ?? PORTES).includes(reponses.Appareil)) : tous;
		/* Avec des dessins, « Aucun » et « Je ne sais pas » ferment la grille. */
		return e.dessins ? [...convient.filter((c) => !c.seul), ...convient.filter((c) => c.seul)] : convient;
	};
	const pris = (e, c) => [reponses[e.id]].flat().includes(c.nom);
	const tarif = (...cles) => tarifs[cles.filter(Boolean).join('|').toLowerCase()];

	function aller(sens) {
		const suite = visibles();
		const cible = suite[suite.indexOf(etape) + sens];
		if (cible) { etape = cible; dessiner(true); return; }
		const adresse = new URL(rayon);
		suite.forEach((e) => Object.entries(choixDe(e).find((c) => pris(e, c))?.vers ?? {}).forEach(([cle, valeur]) => adresse.searchParams.set(cle, valeur)));
		location.href = adresse;
	}
	/* Changer une réponse efface celles qui en dépendaient. */
	function repondre(e, valeur) {
		if (reponses[e.id] !== valeur && e.source) parcours.etapes.slice(parcours.etapes.indexOf(e) + 1).forEach((s) => delete reponses[s.id]);
		reponses[e.id] = valeur;
	}

	function libre(e, texte) {
		const champ = creer('input', { className: 'saisie', required: true, maxLength: 80, placeholder: texte, ariaLabel: texte });
		const form = creer('form', { className: 'parcours__libre' }, champ, creer('button', { className: 'bouton', textContent: 'Suivant' }));
		form.addEventListener('submit', (ev) => { ev.preventDefault(); repondre(e, champ.value.trim()); aller(1); });
		return form;
	}

	function ligneAutre(titre, texte, geste) {
		const b = creer('button', { type: 'button', className: 'parcours__autre' }, creer('span', {}, creer('strong', { textContent: titre }), creer('span', { className: 'doux petit', textContent: texte })), icone('chevron'));
		b.addEventListener('click', geste);
		return b;
	}

	/* Une seule réponse : on avance au toucher, sauf quand il faut comparer des dessins. */
	function question(e) {
		const choix = choixDe(e);
		const forme = e.dessin ? 'dessins' : e.dessins ? 'pannes' : e.plusieurs ? 'cases' : e.source === 'types' ? 'types' : e.source === 'marques' ? 'marques' : e.source === 'modeles' ? 'modeles' : 'lignes';
		const grille = creer('div', { className: `parcours__choix parcours__choix--${forme}${e.dessin || e.dessins ? '' : ' colle'}`, role: e.plusieurs ? 'group' : 'radiogroup' });
		const attend = e.plusieurs || e.dessin;
		const boutons = choix.map((c) => {
			const prix = e.tarifs ? tarif(reponses['Modèle'], c.tarif ?? c.nom) : null;
			const b = creer('button', { type: 'button', className: 'parcours__bouton', role: e.plusieurs ? 'checkbox' : 'radio' },
				e.source === 'types' && appareils[c.nom] && dessin(appareils[c.nom], 'parcours__appareil'),
				e.dessin && dessin(dessins[c.image], 'parcours__dessin'),
				e.dessins && pannes[c.nom] && dessin(pannes[c.nom], 'parcours__panne'),
				creer('span', { className: 'parcours__nom' }, creer('strong', { textContent: c.nom }), (c.texte || e.tarifs && !prix) && creer('span', { className: 'doux petit', textContent: c.texte || 'sur devis' }), prix && creer('span', { className: 'parcours__prix', textContent: `${prix} €` })),
				attend && !e.dessins && creer('i', { className: 'parcours__coche', innerHTML: icones.coche }));
			b.addEventListener('click', () => {
				if (!e.plusieurs) { repondre(e, c.nom); if (!attend) { aller(1); return; } } else {
					const avant = reponses[e.id] ?? [];
					const seuls = choix.filter((x) => x.seul).map((x) => x.nom);
					reponses[e.id] = avant.includes(c.nom) ? avant.filter((x) => x !== c.nom) : c.seul ? [c.nom] : [...avant.filter((x) => !seuls.includes(x)), c.nom];
				}
				regler();
			});
			grille.append(b);
			return b;
		});
		const suite = attend && creer('button', { type: 'button', className: 'bouton parcours__continuer' }, 'Continuer');
		if (suite) suite.addEventListener('click', () => aller(1));
		function regler() {
			boutons.forEach((b, i) => { b.setAttribute('aria-checked', pris(e, choix[i])); });
			if (suite) suite.disabled = ![reponses[e.id] ?? []].flat().length;
		}
		regler();

		const contenu = [];
		if (e.source === 'modeles' && choix.length > 8) {
			const champ = creer('input', { className: 'saisie', type: 'search', placeholder: 'Chercher le modèle', ariaLabel: 'Chercher le modèle' });
			champ.addEventListener('input', () => boutons.forEach((b, i) => { b.hidden = !choix[i].nom.toLowerCase().includes(champ.value.trim().toLowerCase()); }));
			contenu.push(creer('div', { className: 'parcours__chercher' }, icone('recherche'), champ));
		}
		if (choix.length) contenu.push(grille);
		if (e.source === 'modeles' || e.source === 'marques') {
			const champ = libre(e, e.source === 'modeles' ? 'Écrivez votre modèle' : 'Écrivez votre marque');
			if (choix.length) {
				const autre = ligneAutre(e.source === 'modeles' ? 'Mon modèle n\'y est pas' : 'Ma marque n\'y est pas', 'Écrivez son nom.', () => { autre.replaceWith(champ); champ.querySelector('input').focus(); });
				contenu.push(autre);
			} else contenu.push(champ);
		}
		if (e.source === 'types' && parcours.autre) contenu.push(ligneAutre(parcours.autre.titre, parcours.autre.texte, () => { reponses.Appareil = 'Autre'; etape = parcours.etapes.at(-1); dessiner(true); }));
		return { contenu, suite };
	}

	/* Reprise : prix de l'appareil intact, multiplié par chaque coefficient. Un coefficient nul demande une étude. */
	function estimer() {
		if (nom === 'reparation') {
			const pannesDe = choixDe(parcours.etapes.find((e) => e.id === 'Réparations'));
			const lignes = (reponses['Réparations'] ?? []).map((r) => [r, tarif(reponses['Modèle'], pannesDe.find((c) => c.nom === r)?.tarif ?? r)]);
			const connus = lignes.filter(([, prix]) => prix);
			return { total: connus.length === lignes.length ? connus.reduce((s, [, prix]) => s + prix, 0) : 0, lignes };
		}
		const base = tarif(reponses['Modèle'], reponses['Capacité']);
		const coef = visibles().filter((e) => e.choix).flatMap((e) => choixDe(e).filter((c) => pris(e, c))).reduce((n, c) => n * (c.coef ?? 1), 1);
		return { total: base ? Math.floor((base * coef) / 5) * 5 : 0, lignes: [] };
	}
	function estimation() {
		if (!parcours.tarif) return null;
		const { total, lignes } = estimer();
		return creer('div', { className: 'parcours__estime' },
			appareils[reponses.Appareil] && dessin(appareils[reponses.Appareil], 'parcours__appareil'),
			creer('span', { className: 'titre-3', textContent: [reponses['Modèle'] || reponses.Appareil, reponses['Capacité']].filter(Boolean).join(' · ') }),
			...(total ? [creer('span', { className: 'doux', textContent: parcours.tarif }), creer('strong', { className: 'parcours__prix', textContent: `${total} €` }), creer('span', { className: 'doux petit', textContent: parcours.note })] : [creer('p', { className: 'doux', textContent: parcours.sans_tarif })]),
			lignes.length > 1 && creer('ul', {}, ...lignes.map(([r, prix]) => creer('li', {}, creer('span', { textContent: r }), creer('span', { className: prix ? 'parcours__prix' : 'doux', textContent: prix ? `${prix} €` : 'sur devis' })))));
	}

	/* Les photos : le champ du navigateur reste là, caché derrière notre ligne. */
	function photos() {
		const mot = creer('span', { textContent: 'Ajouter des photos' });
		const champ = creer('input', { className: 'cache', name: 'photos', type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true });
		champ.addEventListener('change', () => { const n = champ.files.length; mot.textContent = n ? `${n} photo${n > 1 ? 's' : ''}` : 'Ajouter des photos'; });
		return creer('label', { className: 'parcours__photos large' }, champ, mot, creer('span', { className: 'doux petit', textContent: 'Quatre au plus' }), icone('plus'));
	}

	/* La fin : le code en grand, à copier, et le suivi, qui s'ouvre tout seul dans cet onglet (modules/suivi). */
	function merci({ code, message }, contact) {
		const [titre, ...suite] = (message || parcours.merci).split(/(?<=\.) /);
		const fin = creer('div', { className: 'parcours__merci', role: 'status' }, creer('i', { className: 'parcours__coche', innerHTML: icones.coche }), creer('h2', { className: 'titre-2', textContent: titre }), suite.length && creer('p', { className: 'doux', textContent: suite.join(' ') }));
		if (code) {
			const copier = creer('button', { type: 'button', className: 'bouton bouton--doux', textContent: 'Copier le code' });
			copier.addEventListener('click', async () => {
				try { await navigator.clipboard.writeText(code); copier.textContent = 'Copié'; } catch { getSelection().selectAllChildren(fin.querySelector('.parcours__code')); }
			});
			const suivre = creer('a', { className: 'bouton', href: suivi, textContent: 'Suivre' });
			suivre.addEventListener('click', () => { try { sessionStorage.setItem('cab-suivi', JSON.stringify({ code, contact })); } catch { /* il tapera son code */ } });
			fin.append(creer('p', { className: 'parcours__code', ariaLabel: `Votre code : ${code}`, textContent: code }), creer('div', { className: 'parcours__gestes' }, copier, suivre));
		}
		page.classList.add('est-fini');
		boite.replaceChildren(fin);
	}

	function formulaire() {
		const champ = (titre, reglages, large) => creer('label', { className: `champ${large ? ' large' : ''}` }, creer('span', { textContent: titre }), creer(reglages.balise ?? 'input', { className: 'saisie', ...reglages }));
		const erreur = creer('p', { className: 'parcours__erreur large', role: 'alert' });
		const bouton = creer('button', { className: 'bouton large', textContent: parcours.envoi });
		const form = creer('form', { className: 'parcours__form' },
			champ('Votre nom', { name: 'nom', value: client.nom ?? '', required: true, autocomplete: 'name', maxLength: 80 }, true),
			champ('Téléphone', { name: 'telephone', value: client.telephone ?? '', type: 'tel', autocomplete: 'tel', maxLength: 30 }),
			champ('E-mail', { name: 'courriel', value: client.courriel ?? '', type: 'email', autocomplete: 'email', maxLength: 120 }),
			magasins.length > 1 && nom !== 'contact' && creer('label', { className: 'champ large' }, creer('span', { textContent: 'Votre magasin' }), creer('select', { className: 'saisie', name: 'magasin' }, ...magasins.map((m) => creer('option', { textContent: m })))),
			champ(nom === 'contact' ? 'Votre message' : reponses.Appareil === 'Autre' ? 'Décrivez votre produit' : 'Une précision ?', { balise: 'textarea', name: 'message', required: nom === 'contact' || reponses.Appareil === 'Autre', maxLength: 3000 }, true),
			parcours.photos && photos(),
			creer('input', { className: 'parcours__piege', name: 'site', tabIndex: -1, autocomplete: 'off', ariaHidden: 'true' }),
			creer('p', { className: 'doux petit large' }, 'On vous écrit par WhatsApp, SMS ou e-mail, seulement pour cette demande. ', creer('a', { className: 'parcours__savoir', href: confidentialite, textContent: 'En savoir plus' })),
			erreur, bouton);
		form.addEventListener('submit', async (ev) => {
			ev.preventDefault();
			const saisie = new FormData(form);
			const photos = saisie.getAll('photos').filter((f) => f.size);
			if (!saisie.get('telephone') && !saisie.get('courriel')) { erreur.textContent = 'Laissez un téléphone ou un e-mail.'; return; }
			if (photos.length > 4) { erreur.textContent = 'Quatre photos au plus.'; return; }
			saisie.delete('photos');
			photos.forEach((f) => saisie.append('photos[]', f));
			const { total } = parcours.tarif ? estimer() : {};
			saisie.append('type', nom);
			saisie.append('reponses', JSON.stringify({ ...reponses, ...(saisie.get('magasin') && { Magasin: saisie.get('magasin') }), ...(total && { 'Estimation affichée': `${total} €` }) }));
			bouton.disabled = true;
			erreur.textContent = '';
			try {
				const envoyer = (tetes) => fetch(route, { method: 'POST', body: saisie, headers: tetes });
				let retour = await envoyer(jeton ? { 'X-WP-Nonce': jeton } : {});
				/* Page restée ouverte trop longtemps : la demande part quand même, sans le compte. */
				if (jeton && retour.status === 403) retour = await envoyer({});
				const corps = await retour.json();
				if (!retour.ok) throw new Error(corps.message);
				page.classList.remove('a-pied');
				merci(corps, saisie.get('telephone') || saisie.get('courriel'));
				scrollTo({ top: 0 });
			} catch (panne) {
				erreur.textContent = panne.message || 'La demande n\'est pas partie. Réessayez.';
				bouton.disabled = false;
			}
		});
		return { contenu: [estimation(), form] };
	}

	function progres() {
		if (phases.length < 2) return null;
		const rang = phases.indexOf(etape.phase);
		return creer('div', { className: 'parcours__progres' }, creer('span', { textContent: etape.phase }), creer('span', { className: 'doux', textContent: `${rang + 1} sur ${phases.length}` }), creer('div', {}, ...phases.map((p, i) => creer('i', { className: i <= rang ? 'est-fait' : '' }))));
	}

	function aide() {
		if (!etape.aide) return null;
		const fenetre = creer('dialog', { className: 'fenetre' }, creer('div', { className: 'fenetre__tete' }, creer('h2', { textContent: etape.aide.titre }), creer('button', { type: 'button', className: 'croix', ariaLabel: 'Fermer', innerHTML: icones.fermer })), creer('p', { className: 'doux', textContent: etape.aide.texte }));
		fenetre.querySelector('button').addEventListener('click', () => fenetre.close());
		const lien = creer('button', { type: 'button', className: 'parcours__aide', textContent: `${etape.aide.titre} ?` });
		lien.addEventListener('click', () => fenetre.showModal());
		return creer('div', {}, lien, fenetre);
	}

	function resume() {
		if (nom !== 'reprise' || !reponses['Modèle'] || etape.source || etape.formulaire) return null;
		const modifier = creer('button', { type: 'button', textContent: 'Modifier' });
		modifier.addEventListener('click', () => { etape = parcours.etapes.find((e) => e.source === 'modeles'); dessiner(true); });
		return creer('div', { className: 'parcours__resume' }, appareils[reponses.Appareil] && dessin(appareils[reponses.Appareil], 'parcours__appareil'), creer('span', {}, creer('strong', { textContent: reponses['Modèle'] }), creer('span', { className: 'doux petit', textContent: reponses['Capacité'] ?? '' })), modifier);
	}

	function dessiner(avance) {
		const premiere = etape === visibles()[0];
		const { contenu, suite } = etape.formulaire ? formulaire() : question(etape);
		const retour = !premiere && creer('button', { type: 'button', className: 'parcours__retour' }, icone('gauche'), 'Retour');
		if (retour) retour.addEventListener('click', () => { if (reponses.Appareil === 'Autre' && nom === 'reprise') { delete reponses.Appareil; [etape] = parcours.etapes; dessiner(true); } else aller(-1); });
		const zone = creer('section', { className: 'parcours__etape', tabIndex: -1 },
			!suite && retour,
			etape.question && creer('h2', { className: 'parcours__question', textContent: etape.question }),
			etape.texte && creer('p', { className: 'doux parcours__texte', textContent: etape.texte }),
			aide(), ...contenu, resume());
		boite.replaceChildren(...[progres(), zone, suite && creer('div', { className: 'parcours__pied' }, creer('div', {}, retour, suite))].filter(Boolean));
		page.classList.toggle('est-debut', premiere);
		page.classList.toggle('a-pied', Boolean(suite));
		if (avance) { zone.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
	}
	/* Une adresse déjà remplie (modules/outils) fait sauter les questions connues, si la réponse existe vraiment. */
	const adresse = new URLSearchParams(location.search);
	for (const e of parcours.etapes) {
		const valeur = adresse.get(e.id.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
		const valeurs = e.plusieurs ? valeur?.split(',') : [valeur];
		if (!valeur || !e.source && !e.choix || !valeurs.every((v) => choixDe(e).some((c) => c.nom === v))) break;
		repondre(e, e.plusieurs ? valeurs : valeur);
		const suite = visibles();
		etape = suite[suite.indexOf(e) + 1] ?? e;
	}
	dessiner(false);
});
