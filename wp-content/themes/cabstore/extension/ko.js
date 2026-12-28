/*
 * Reprise et Réparation : le prix, les choix, la liste des modèles. Tout marche sans la 3D ; quand elle arrive (scene/reprise.js, scene/reparation.js), elle dit la même chose et suit les mêmes choix.
 * Un outil (« ko ») : { racine, donnees, choix, modele, changer( { … } ), sur( f ) }. changer pose des choix, recompte, et prévient tout le monde ; f( choix, avant, qui ).
 *   direct       sans la petite démonstration du début ; permis( face ) : la face qu'on peut abîmer
 *   La reprise   choix : modele, capacite, ecran et dos (0 à 3), marche
 *   La réparation  choix : modele, pieces (clés), essais ( pièce => vrai ou faux )
 * Pour la page qui l'emploie : « ko:poser » (sur la racine, detail : des choix) règle l'outil ; « ko:liste » (annulable) : la page montre sa liste de modèles à la place de la nôtre ; « ko:conseil » : l'autre outil est demandé ; « ko:montrer » (sur la page) : une fenêtre qui le cachait vient de s'ouvrir ; « ko:prix » : le prix a changé ; touche : par la personne, pas par la démonstration.
 */
(() => {
	const source = document.getElementById('ko-donnees');
	if (!source) return;
	const D = JSON.parse(source.textContent), calme = matchMedia('(prefers-reduced-motion: reduce)'), doigt = matchMedia('(pointer: coarse)').matches, prixDe = (n) => `${Math.round(n)} ${D.devise}`, cinq = (n) => Math.floor(n / 5 + 1e-9) * 5;
	const faire = (nom, reglages = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), reglages); e.append(...dedans); return e; };
	/* Une pièce de code, une seule fois ; la page peut prêter son chargeur. */
	const posees = new Map(), apporter = window.CabApporter ?? ((src) => { if (!posees.has(src)) posees.set(src, new Promise((bon, rate) => { document.head.append(faire('script', { src, onload: bon, onerror: rate })); })); return posees.get(src); });
	const apporterTout = async (liste) => { for (const src of liste) await apporter(src); };
	/* Le moteur et ses scènes, pour qui veut poser notre téléphone ailleurs dans la page : KoMoteur(), puis KoSceneReprise ou KoSceneReparation. */
	window.KoMoteur = Object.assign(async () => { await apporterTout(D.moteur); await document.fonts?.ready; }, { donnees: D });

	/* Vu, vraiment : dans la fenêtre du navigateur, et pas dans une fenêtre cachée de la page, qui prévient par « ko:montrer » quand elle s'ouvre. */
	window.KoVue = (boite, f, reglages) => { let la = false, avant = null; const voir = () => { const vu = la && getComputedStyle(boite).visibility !== 'hidden'; if (vu !== avant) { avant = vu; f(vu); } }; new IntersectionObserver((l) => { la = l.at(-1).isIntersecting; voir(); }, reglages).observe(boite); addEventListener('ko:montrer', voir); };

	/* Un prix qui change compte jusqu'au nouveau ; sans prix, un mot. */
	function afficher(lieu, prix, mot) {
		cancelAnimationFrame(lieu.image); lieu.classList.toggle('est-mot', !prix);
		if (!prix) { lieu.textContent = mot; lieu.prix = 0; return; }
		const de = lieu.prix || prix, debut = performance.now(); lieu.prix = prix;
		const pas = (t) => { const p = calme.matches ? 1 : Math.min(1, Math.max(0, t - debut) / 520); lieu.textContent = prixDe(de + (prix - de) * (1 - (1 - p) ** 4)); if (p < 1) lieu.image = requestAnimationFrame(pas); };
		pas(debut);
	}
	const vaut = (m, c) => { const base = m.reprise[c.capacite] ?? 0, E = D.etats, ecran = cinq(base * E.ecran[c.ecran][1]), dos = cinq(base * E.ecran[c.ecran][1] * E.dos[c.dos][1]); return { base, ecran, dos }; };

	const OUTILS = {
		reprise: {
			modeles: D.modeles.filter((m) => Object.keys(m.reprise).length), depart: (m) => ({ capacite: Object.keys(m.reprise)[0] ?? '', ecran: 0, dos: 0, marche: true }),
			brancher(o) {
				const capacites = o.racine.querySelector('.ko__capacites');
				capacites.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) o.changer({ capacite: b.value }); });
				/* Une ligne touchée passe à l'état suivant : le téléphone suit. */
				o.racine.querySelectorAll('.ko__ligne').forEach((l) => l.addEventListener('click', () => { const { cle } = l.dataset; o.changer(cle === 'marche' ? { marche: !o.choix.marche } : { [cle]: (o.choix[cle] + 1) % 4 }, 'ligne'); }));
				return (c, avant) => {
					const m = o.modele, v = vaut(m, c), lignes = Object.fromEntries([...o.racine.querySelectorAll('.ko__ligne')].map((l) => [l.dataset.cle, l])), ecrire = (l, etat, prix, mal) => { l.children[1].textContent = etat; l.children[2].textContent = prix; l.classList.toggle('est-mal', mal); };
					if (avant?.modele !== c.modele) capacites.replaceChildren(...Object.keys(m.reprise).map((x) => faire('button', { type: 'button', value: x, textContent: x })));
					for (const b of capacites.children) b.setAttribute('aria-pressed', b.value === c.capacite);
					const moins = (n) => (n > 0 ? `− ${prixDe(n)}` : '');
					ecrire(lignes.ecran, D.etats.ecran[c.ecran][0], moins(v.base - v.ecran), c.ecran > 0); ecrire(lignes.dos, D.etats.dos[c.dos][0], moins(v.ecran - v.dos), c.dos > 0); ecrire(lignes.marche, c.marche ? 'Oui' : 'Non', '', !c.marche);
					/* Réparer d'abord ? Seulement si les deux prix sont connus et qu'on y gagne. */
					const casses = ['ecran', 'dos'].filter((p) => c[p] > 0 && m.reparation[p]), gain = vaut(m, { ...c, ...Object.fromEntries(casses.map((p) => [p, 0])) }).dos - v.dos - casses.reduce((t, p) => t + m.reparation[p], 0);
					o.conseiller(c.marche && casses.length && gain > 0 ? `Réparé d'abord : ${prixDe(gain)} de plus` : '', { outil: 'reparation', modele: m.nom, pieces: casses });
					return { prix: c.marche ? v.dos : 0, mot: c.marche ? 'À estimer' : 'À étudier', suite: { capacite: c.capacite, ...Object.fromEntries(['ecran', 'dos'].filter((f) => c[f] || o.dits.has(f)).map((f) => [f, D.etats[f][c[f]][0]])) } };
				};
			},
			demande: (c) => ({ capacite: c.capacite, ecran: c.ecran, dos: c.dos, marche: c.marche ? 1 : 0 }),
		},
		reparation: {
			modeles: D.modeles, depart: () => ({ pieces: ['ecran'], essais: {} }),
			brancher(o) {
				const devis = o.racine.querySelector('[data-devis]'), boutons = [...o.racine.querySelectorAll('[data-piece]')], tester = o.racine.querySelector('[data-tester]'), basculer = (p) => o.changer({ pieces: o.choix.pieces.includes(p) ? o.choix.pieces.filter((x) => x !== p) : [...o.choix.pieces, p] }, 'piece');
				o.basculer = basculer;
				boutons.forEach((b) => b.addEventListener('click', () => basculer(b.dataset.piece)));
				/* L'essai vrai, sur l'appareil qu'on a en main (essais.js) : tout, ou une seule pièce. Sur un ordinateur, c'est lui qu'on teste : son résultat va au parcours, pas au téléphone montré. */
				const essayer = async (piece) => { await apporter(D.essais); KoEssais({ piece, doigt, fini(vus) { if (!doigt) return; const mal = Object.keys(vus).filter((p) => vus[p] === false && p in D.pieces); o.changer({ essais: { ...o.choix.essais, ...vus }, pieces: [...new Set([...(piece ? o.choix.pieces : []).filter((p) => vus[p] !== true), ...mal])] }, 'essai'); } }); };
				tester.lastElementChild.textContent = doigt ? 'Tester ce téléphone' : 'Tester cet ordinateur'; tester.addEventListener('click', () => essayer());
				devis.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) essayer(b.value); });
				return (c) => {
					const m = o.modele;
					boutons.forEach((b) => { const p = b.dataset.piece; b.setAttribute('aria-pressed', c.pieces.includes(p)); b.dataset.essai = p in c.essais ? (c.essais[p] ? 'bon' : 'mal') : ''; });
					devis.replaceChildren(...(c.pieces.length ? c.pieces.map((p) => faire('div', { className: 'ko__ligne' }, faire('span', { textContent: D.pieces[p] }), doigt && ['ecran', 'son', 'photo', 'charge'].includes(p) ? faire('button', { type: 'button', value: p, textContent: c.essais[p] === true ? 'Testé : bon' : c.essais[p] === false ? 'Testé : à réparer' : 'Tester' }) : '', faire('i', { textContent: m.reparation[p] ? prixDe(m.reparation[p]) : 'Sur devis' }))) : [faire('p', { textContent: Object.values(c.essais).includes(true) ? 'Tout ce qui a été testé va bien.' : 'Rien à réparer pour l\'instant.' })]));
					const connus = c.pieces.every((p) => m.reparation[p]), repris = Math.max(0, ...Object.values(m.reprise));
					o.conseiller(repris ? `Réparé, repris jusqu'à ${prixDe(repris)}` : '', { outil: 'reprise', modele: m.nom });
					return { prix: connus ? c.pieces.reduce((t, p) => t + m.reparation[p], 0) : 0, mot: c.pieces.length ? 'Sur devis' : '—', suite: { reparations: c.pieces.map((p) => D.champs?.[p] ?? D.pieces[p]).join(',') } };
				};
			},
			demande: (c) => ({ pieces: c.pieces }),
		},
	};

	function monter(racine) {
		const nom = racine.dataset.ko, outil = OUTILS[nom], suiveurs = [], champ = racine.querySelector('.ko__modele'), total = racine.querySelector('.ko__prix strong'), suite = racine.querySelector('[data-suite]'), contact = racine.querySelector('.ko__contact'), conseil = racine.querySelector('.ko__conseil');
		if (!outil.modeles.length) { racine.hidden = true; return; }
		const base = suite.getAttribute('href');
		const o = {
			racine, donnees: D, doigt, calme, choix: {}, sur: (f) => suiveurs.push(f), get modele() { return outil.modeles.find((m) => m.nom === o.choix.modele); },
			/* Ce que la personne a dit elle-même : « Intact » ne part au parcours que si elle l'a choisi. */
			dits: new Set(),
			changer(quoi, qui = '') {
				if (qui && qui !== 'demo') for (const k in quoi) o.dits[qui === 'remettre' ? 'delete' : 'add'](k);
				const avant = o.choix, autre = quoi.modele && quoi.modele !== avant.modele && outil.modeles.find((m) => m.nom === quoi.modele);
				if (quoi.modele && !autre && quoi.modele !== avant.modele) return false;
				const garde = autre && avant.modele ? { ...avant, ...(nom === 'reprise' && !(avant.capacite in autre.reprise) ? { capacite: Object.keys(autre.reprise)[0] } : {}) } : autre ? outil.depart(autre) : avant;
				o.choix = { ...garde, ...quoi };
				champ.firstElementChild.textContent = o.choix.modele;
				const r = compter(o.choix, avant); afficher(total, r.prix, r.mot);
				if (base !== '#') { const a = new URL(base, location.href); for (const [k, v] of Object.entries({ appareil: 'Smartphone', marque: o.modele.marque, modele: o.modele.nom, ...r.suite })) if (v) a.searchParams.set(k, v); suite.href = a; }
				suiveurs.forEach((f) => f(o.choix, avant, qui));
				racine.dispatchEvent(new CustomEvent('ko:prix', { bubbles: true, detail: { outil: nom, modele: o.modele.nom, prix: r.prix, touche: Boolean(qui) && qui !== 'demo' } }));
				return true;
			},
			conseiller(mots, vers) { conseil.hidden = !mots; conseil.firstElementChild.textContent = mots; conseil.vers = vers; },
		};
		const compter = outil.brancher(o);
		/* Il s'ouvre sur un téléphone dont on connaît le prix. */
		o.changer({ modele: (outil.modeles.find((m) => Object.values(nom === 'reprise' ? m.reprise : m.reparation).some(Boolean)) ?? outil.modeles[0]).nom });
		champ.addEventListener('click', () => choisir(o, outil.modeles));
		conseil.addEventListener('click', () => {
			const { outil: autre, ...choix } = conseil.vers;
			racine.dispatchEvent(new CustomEvent('ko:conseil', { bubbles: true, detail: { outil: autre } }));
			const la = document.querySelector(`[data-ko=${autre}]`);
			if (la) { la.dispatchEvent(new CustomEvent('ko:poser', { detail: choix })); la.scrollIntoView({ block: 'nearest', behavior: calme.matches ? 'auto' : 'smooth' }); }
		});
		racine.addEventListener('ko:poser', ({ detail }) => { detail.pris = o.changer(detail, 'page'); });
		/* La reprise reconnaît le téléphone qu'on a en main : sûr, il le propose d'un geste ; plusieurs possibles, il montre ceux-là. */
		if (nom === 'reprise' && doigt && /iPhone|Android/.test(navigator.userAgent)) apporter(D.reconnaitre).then(() => KoReconnaitre()).then((noms) => {
			const connus = noms.filter((n) => outil.modeles.some((m) => m.nom === n)), b = racine.querySelector('.ko__reconnu'); if (!connus.length || connus[0] === o.choix.modele) return;
			b.hidden = false; b.textContent = connus.length > 1 ? 'Reconnaître ce téléphone' : `C'est un ${connus[0]} ?`;
			b.addEventListener('click', () => { if (connus.length > 1) choisir(o, outil.modeles, connus); else o.changer({ modele: connus[0] }, 'reconnu'); b.hidden = true; });
		});
		/* Sans page où aller, on laisse un contact, et la boutique reçoit la demande. */
		if (contact) {
			suite.addEventListener('click', (e) => { e.preventDefault(); contact.hidden = false; suite.hidden = true; contact.elements.contact.focus(); });
			contact.addEventListener('submit', async (e) => {
				e.preventDefault(); const b = contact.querySelector('button'), p = contact.querySelector('p'); b.disabled = true;
				const r = await fetch(D.envoi, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ outil: nom, modele: o.choix.modele, ...outil.demande(o.choix), contact: contact.elements.contact.value, site: contact.elements.site.value }) }).catch(() => null);
				b.disabled = false; if (!r?.ok) { p.textContent = 'L\'envoi n\'est pas passé. Réessayez.'; return; } p.textContent = p.dataset.merci; contact.querySelector('label').hidden = b.hidden = true;
			});
		}
		/* La 3D vient quand l'outil approche de l'écran. */
		KoVue(racine, async (vu) => {
			if (!vu || o.demande3d) return; o.demande3d = true;
			try { await KoMoteur(); ({ reprise: KoSceneReprise, reparation: KoSceneReparation })[nom](o); } catch (rate) { console.warn('Outils téléphone : sans 3D.', rate); }
		}, { rootMargin: '240px' });
	}

	/* La liste des modèles : on tape, elle se réduit. */
	let liste = null;
	function choisir(o, modeles, seuls = null) {
		if (!o.racine.dispatchEvent(new CustomEvent('ko:liste', { bubbles: true, cancelable: true, detail: { outil: o.racine.dataset.ko, seuls } }))) return;
		liste?.remove(); const champ = faire('input', { type: 'search', placeholder: 'Rechercher', ariaLabel: 'Le modèle', autocomplete: 'off' }), corps = faire('div', { className: 'ko-liste__corps' });
		liste = faire('dialog', { className: 'ko-liste', ariaLabel: 'Choisir un modèle' }, champ, corps);
		const trier = () => { const mots = champ.value.toLowerCase().split(/\s+/).filter(Boolean); corps.replaceChildren(...modeles.filter((m) => (mots.length ? mots.every((x) => `${m.marque} ${m.nom}`.toLowerCase().includes(x)) : !seuls || seuls.includes(m.nom))).map((m) => { const b = faire('button', { type: 'button' }, faire('strong', { textContent: m.nom }), faire('span', { textContent: m.marque })); b.setAttribute('aria-pressed', m.nom === o.choix.modele); b.addEventListener('click', () => { o.changer({ modele: m.nom }, 'liste'); liste.close(); }); return b; })); };
		champ.addEventListener('input', trier); champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); corps.querySelector('button')?.click(); } });
		liste.addEventListener('click', (e) => { if (e.target === liste) liste.close(); }); trier(); document.body.append(liste); liste.showModal();
	}
	document.querySelectorAll('[data-ko]').forEach(monter);
})();
