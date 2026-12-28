/*
 * Le livre du site : chaque zone de la page a son cadre rouge et son numéro ; au bord, « La page » (ses sections, à glisser), le sommaire et l'index.
 * Une zone ouverte s'isole : le reste de la page s'éteint, le viseur (viseur.js) s'accroche à ses pièces, et le livre devient sa fiche. « Discuter » (discuter.js), « Contenu » (ses pièces, ses mots à écrire ici ou dans la page, ses gestes), « Style » (couleurs, arrondis, polices, fichiers).
 * default( porte ) : porte = les adresses des pièces et du plan, et pour David la route et ce qui est déjà enregistré (module.php).
 */
export default async function (porte) {
	const { chapitres } = await (await fetch(porte.plan)).json();
	const [creerEtat, creerPage, creerTextes, creerEcrans, creerViseur, creerDiscuter] = await Promise.all([porte.etat, porte.page, porte.textes, porte.ecrans, porte.viseur, porte.discuter].map((u) => import(u).then((m) => m.default)));
	const zones = chapitres.flatMap((c) => c.zones.map((z) => ({ ...z, page: z.page ?? c.page, chapitre: c.nom, partout: c === chapitres[0], ou: z.ou ?? `[data-zone="${z.cle}"]` })));
	const chemin = (u) => new URL(u, location).pathname.replace(/index\.html$/, ''), ici = (z) => z.partout || Boolean(z.ajout) || chemin(porte.racine + z.page.slice(1)) === chemin(location.href);
	const etat = creerEtat(porte), page = creerPage({ racine: porte.racine, etat, plan: zones }), textes = creerTextes({ plan: porte.plan, etat, zones });

	/* Une section ajoutée n'a pas de numéro dans le livre : elle prend le nom de sa source. */
	const ajoutees = () => Object.entries(page.ajouts).map(([cle, de]) => { const s = zones.find((z) => z.cle === de); return { n: '+', cle: `${page.page}.${cle}`, nom: s?.nom ?? 'Section ajoutée', chapitre: 'Ajoutée ici', ou: `[data-zone="${page.page}.${cle}"]`, code: s?.code ?? [], contenu: s?.contenu, ajout: de }; });
	const presentes = () => [...zones.filter(ici), ...ajoutees()], parCle = (cle) => presentes().find((z) => z.cle === cle);
	const appliquer = async () => { await page.appliquer(); await textes.appliquer(presentes()); };
	/* Dans le cadre d'un autre écran (ecrans.js) : le brouillon, sans le livre. */
	if (self !== top) return appliquer();

	const creer = (nom, reglages = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), reglages); e.append(...dedans.filter(Boolean)); return e; };
	const dessins = { croix: 'M6 6l12 12M18 6 6 18', bas: 'm6 9 6 6 6-6', annuler: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', retablir: 'm15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3', ordinateur: 'M3 5h18v11H3zM8 20h8M12 16v4', tablette: 'M6 3h12v18H6zM11 18h2', telephone: 'M8 3h8v18H8zM11 18h2', gauche: 'm15 6-6 6 6 6', envoyer: 'M12 19V5M6 11l6-6 6 6', micro: 'M9 6.500a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3', oeil: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', cache: 'M3 3l18 18M10 5.300A9 9 0 0 1 12 5c6.400 0 10 7 10 7a17 17 0 0 1-3 3.800M6 6.500A17 17 0 0 0 2 12s3.600 7 10 7a10 10 0 0 0 4-.900', prise: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', plus: 'M12 5v14M5 12h14' };
	const signe = (quoi) => { const e = creer('span'); e.innerHTML = `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${quoi === 'prise' ? 2.800 : 1.800}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dessins[quoi]}"/></svg>`; return e.firstChild; };
	const bouton = (mot, faire, { fort = false, dessin = '', classe = '' } = {}) => { const b = creer('button', { type: 'button', className: classe || `bouton${fort ? '' : ' bouton--doux'}` }); if (dessin) { b.ariaLabel = mot; b.append(signe(dessin)); } else b.textContent = mot; b.addEventListener('click', faire); return b; };
	document.head.append(creer('link', { rel: 'stylesheet', href: porte.css }));

	const parole = creer('p', { className: 'zones-parole promesse', role: 'status' });
	let silence; const dire = (mots) => { parole.textContent = mots; clearTimeout(silence); silence = setTimeout(() => { parole.textContent = ''; }, 2600); };
	let vue = page.mobile ? 0 : 1, volet = 0, prise = null, mots = [];
	await import(porte.ecoute).catch(() => {});
	const viseur = creerViseur();

	/* ——— Les cadres ——— */
	const toile = creer('div', { className: 'zones-toile' }), cadres = new Map();
	function cadrer() {
		cadres.clear();
		toile.replaceChildren(...presentes().map((z) => {
			const numero = creer('button', { type: 'button', ariaLabel: `Zone ${z.n}, ${z.nom}` }, creer('b', { textContent: z.n }), creer('span', { textContent: z.nom }));
			numero.addEventListener('click', () => { montrer(true); ouvrir(z); });
			const cadre = creer('div', { className: 'zones-cadre', hidden: true }, numero);
			/* Entre deux sections, un « + » : ajouter à cet endroit. */
			if (page.sait(z)) cadre.append(bouton(`Ajouter une section sous « ${z.nom} »`, () => { montrer(true); proposer(z); }, { dessin: 'plus', classe: 'zones-plus' }));
			cadres.set(z.cle, { z, cadre }); return cadre;
		}), ...viseur.cadres);
		encadrer();
	}
	function encadrer() {
		toile.classList.toggle('est-visee', Boolean(prise)); viseur.suivre();
		for (const { z, cadre } of cadres.values()) {
			/* Une zone peut réunir plusieurs pièces qui se suivent (un titre et ses sous-rayons) : le cadre les prend toutes. */
			const vus = [...document.querySelectorAll(z.ou)].filter((x) => x.checkVisibility({ opacityProperty: true, visibilityProperty: true })), rs = vus.map((x) => x.getBoundingClientRect()).filter((x) => x.width > 8 && x.height > 8), bord = (cote, faire) => Math[faire](...rs.map((x) => x[cote]));
			cadre.hidden = !rs.length; cadre.classList.toggle('est-prise', z.cle === prise?.cle);
			if (cadre.hidden) continue;
			/* Un rideau ouvert (menu, recherche, panier) ne suit pas la page : son cadre non plus. */
			const fixe = Boolean(vus[0].closest('dialog, .menu, .services-panneau, .barre, .achat, .cookies')), haut = bord('top', 'min'), gauche = bord('left', 'min');
			cadre.classList.toggle('est-fixe', fixe);
			Object.assign(cadre.style, { top: `${haut + (fixe ? 0 : scrollY)}px`, left: `${gauche + (fixe ? 0 : scrollX)}px`, width: `${bord('right', 'max') - gauche}px`, height: `${bord('bottom', 'max') - haut}px` });
		}
	}

	/* ——— Le livre ——— */
	const corps = creer('div', { className: 'zones-page' }), cherche = creer('input', { className: 'saisie', type: 'search', placeholder: 'Un numéro ou un nom', ariaLabel: 'Chercher une zone' });
	const volets = ['Discuter', 'Contenu', 'Style'].map((mot, n) => bouton(mot, () => { volet = n; remplir(); }, { classe: 'zones-onglet' }));
	const onglets = ['La page', 'Sommaire', 'Index'].map((mot, n) => { const b = bouton(mot, () => { vue = n; cherche.value = ''; lister(); }, { classe: 'zones-onglet' }); b.hidden = !n && !page.mobile; return b; });
	const annuler = bouton('Annuler', () => etat.annuler(), { dessin: 'annuler', classe: 'zones-outil' }), retablir = bouton('Rétablir', () => etat.retablir(), { dessin: 'retablir', classe: 'zones-outil' });
	const ecrans = creerEcrans(), tailles = ['ordinateur', 'tablette', 'telephone'].map((quoi) => { const b = bouton({ ordinateur: 'Voir sur un ordinateur', tablette: 'Voir sur une tablette', telephone: 'Voir sur un téléphone' }[quoi], () => { ecrans.montrer(quoi); regler(); }, { dessin: quoi, classe: 'zones-outil' }); b.dataset.ecran = quoi; return b; });
	const garder = bouton('', async () => { if (!etat.peut) return emporter(); garder.disabled = true; dire(await etat.enregistrer() ? 'En ligne pour tout le monde' : 'Pas enregistré, réessayez'); regler(); }, { fort: true });
	const jeter = bouton('Tout jeter', () => { etat.jeter(); lister(); });
	const retour = bouton('Toutes les zones', () => lister(), { dessin: 'gauche', classe: 'croix' }), titre = creer('h2', { textContent: 'Le livre du site' });
	const ranger = creer('div', { className: 'zones-onglets reperes', role: 'group', ariaLabel: 'Ranger' }, ...onglets), choisir = creer('div', { className: 'zones-onglets reperes', role: 'group', ariaLabel: 'La zone' }, ...volets);
	const copier = (quoi) => navigator.clipboard.writeText(quoi).then(() => dire('Copié, à coller dans le chat'), () => dire('Impossible de copier ici'));
	/** Le livre s'écarte de ce qu'on vise : il prend le côté où il en cache le moins, et garde le sien si les deux se valent. */
	let choisi = false;
	function degager(e) { const r = e.getBoundingClientRect(), l = livre.offsetWidth + 32, droite = Math.max(0, r.right - innerWidth + l), gauche = Math.max(0, l - r.left); livre.classList.toggle('est-a-gauche', droite === gauche ? choisi : gauche < droite); }
	const motDe = (p) => mots.find((t) => t.noeuds.some((n) => p.e.contains(n)));
	const discuter = creerDiscuter({ porte, creer, bouton, signe, viseur, gestes: { motDe, ecrire: (t, m) => { textes.ecrire(t, m); }, sait: (z) => page.sait(z), cacher: (z) => { if (!page.cachee(page.cle(z))) page.cacher(page.cle(z)); }, bouger: (z, sens) => { page.bouger(page.cle(z), sens); aller(z); }, annuler: () => { const oui = etat.annulable; etat.annuler(); return oui; }, copier, degager, montrerFil: () => { if (volet) { volet = 0; remplir(); } } } });
	const livre = creer('aside', { className: 'zones-livre', ariaLabel: 'Les zones du site' }, creer('div', { className: 'zones-tete' }, retour, titre, bouton('Quitter les zones', quitter, { dessin: 'croix', classe: 'croix' })), cherche, ranger, choisir, corps, parole, discuter.pied,
		creer('div', { className: 'zones-pied' }, creer('div', { className: 'zones-outils' }, annuler, retablir, creer('i'), ...tailles), creer('div', { className: 'zones-garder' }, jeter, garder)));
	/* Le livre cache un côté de la page : tenu par son titre, il passe de l'autre. */
	const tete = titre;
	const cote = (gauche) => { livre.classList.toggle('est-a-gauche', gauche); choisi = gauche; try { localStorage.setItem('cab-zones-cote', gauche ? 'gauche' : 'droite'); } catch { /* navigation privée */ } };
	try { cote(localStorage.getItem('cab-zones-cote') === 'gauche'); } catch { /* navigation privée */ }
	tete.addEventListener('pointerdown', (e) => { e.preventDefault(); tete.setPointerCapture(e.pointerId); const x = e.clientX, suivre = (m) => { livre.style.translate = `${m.clientX - x}px 0`; }; tete.addEventListener('pointermove', suivre); tete.addEventListener('lostpointercapture', (f) => { tete.removeEventListener('pointermove', suivre); livre.style.translate = ''; if (Math.abs(f.clientX - x) > 40) cote(f.clientX < innerWidth / 2); }, { once: true }); });
	const poignee = bouton('Zones', () => { montrer(livre.hidden); if (!livre.hidden && !prise) lister(); }, { classe: 'zones-poignee' });
	const montrer = (oui) => { livre.hidden = !oui; poignee.ariaExpanded = oui; };
	function quitter() { try { sessionStorage.removeItem('zones'); } catch { /* fermé */ } const u = new URL(location.href); u.searchParams.delete('zones'); u.hash = ''; location.replace(u); }
	function regler() {
		annuler.disabled = !etat.annulable; retablir.disabled = !etat.retablissable;
		for (const b of tailles) b.setAttribute('aria-pressed', b.dataset.ecran === ecrans.la);
		garder.parentElement.hidden = !etat.modifie; garder.disabled = false; garder.textContent = etat.peut ? 'Mettre en ligne' : 'Copier pour Claude';
	}
	const ligne = (z) => { const b = bouton('', () => (ici(z) ? (aller(z), ouvrir(z)) : (location.href = `${porte.racine}${z.page.slice(1)}#zone-${z.n}`)), { classe: `zones-ligne${ici(z) ? ' est-ici' : ''}` }); b.append(creer('b', { textContent: z.n }), creer('span', { textContent: z.nom })); return b; };
	const plat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
	/** Le haut du livre : ses rangements, ou la zone ouverte. */
	const coiffer = () => { retour.hidden = choisir.hidden = !prise; cherche.hidden = ranger.hidden = Boolean(prise); titre.replaceChildren(...(prise ? [creer('b', { textContent: prise.n }), prise.nom] : ['Le livre du site'])); };
	function lister() {
		prise = null; mots = []; viseur.tenir(null); discuter.fermer(); coiffer(); souligner(); encadrer();
		onglets.forEach((b, n) => b.setAttribute('aria-pressed', !cherche.value && n === vue));
		const cherchee = plat(cherche.value.replace(/^zone\s*/i, '').trim());
		if (cherchee) { const l = zones.filter((z) => (Number(cherchee) ? String(z.n).startsWith(cherchee) : plat(`${z.nom} ${z.chapitre}`).includes(cherchee))); return corps.replaceChildren(...(l.length ? l.map(ligne) : [creer('p', { className: 'doux', textContent: 'Aucune zone à ce nom.' })])); }
		if (vue === 0) return corps.replaceChildren(plier(), ...(page.change() ? [bouton('Remettre la page au départ', () => { page.remettre(); lister(); })] : []));
		if (vue === 2) return corps.replaceChildren(...[...zones].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map(ligne));
		corps.replaceChildren(...chapitres.map((c, i) => creer('details', { open: i > 0 && c.zones.some((z) => ici(zones.find((x) => x.n === z.n))) }, creer('summary', {}, creer('strong', { textContent: c.nom }), signe('bas')), ...c.zones.map((z) => ligne(zones.find((x) => x.n === z.n))))));
	}
	cherche.addEventListener('input', lister);

	/* « La page » : ses sections dans l'ordre. On tient la poignée, on glisse, on lâche. */
	function plier() {
		const pile = creer('ul', { className: 'zones-pile' });
		for (const cle of page.ordre()) {
			const z = parCle(`${page.page}.${cle}`); if (!z) continue;
			const tenir = bouton(`Déplacer « ${z.nom} »`, () => {}, { dessin: 'prise', classe: 'zones-tenir' }), oeil = bouton(page.cachee(cle) ? `Montrer « ${z.nom} »` : `Cacher « ${z.nom} »`, () => { page.cacher(cle); lister(); }, { dessin: page.cachee(cle) ? 'cache' : 'oeil', classe: 'zones-tenir' });
			const li = creer('li', { className: page.cachee(cle) ? 'est-cachee' : '' }, tenir, ligne(z), oeil); li.dataset.cle = cle; pile.append(li);
			tenir.addEventListener('keydown', (e) => { const sens = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!sens) return; e.preventDefault(); page.bouger(cle, sens); lister(); corps.querySelector(`[data-cle="${cle}"] .zones-tenir`)?.focus(); });
			tenir.addEventListener('pointerdown', (e) => {
				e.preventDefault(); tenir.setPointerCapture(e.pointerId); li.classList.add('est-tenue'); let y = e.clientY;
				const suivre = (m) => {
					li.style.translate = `0 ${m.clientY - y}px`;
					/* Un geste vif passe plusieurs cartes d'un coup. Ce sont elles qui bougent : déplacée, la carte tenue échapperait au doigt. */
					for (;;) {
						const r = li.getBoundingClientRect(), milieu = r.top + r.height / 2, haut = li.previousElementSibling, bas = li.nextElementSibling, avant = li.offsetTop, centre = (e) => e.getBoundingClientRect().top + e.offsetHeight / 2;
						if (haut && milieu < centre(haut)) li.after(haut); else if (bas && milieu > centre(bas)) li.before(bas); else return;
						y += li.offsetTop - avant; li.style.translate = `0 ${m.clientY - y}px`;
					}
				};
				const lacher = () => { tenir.removeEventListener('pointermove', suivre); li.classList.remove('est-tenue'); li.style.translate = ''; const l = [...pile.children].map((x) => x.dataset.cle); if (l.join() !== page.ordre().join()) { page.ranger(l); aller(z); } };
				tenir.addEventListener('pointermove', suivre); tenir.addEventListener('lostpointercapture', lacher, { once: true });
			});
		}
		return pile;
	}

	/* ——— Une zone ouverte ——— */
	const souligner = () => { document.querySelectorAll('[data-zones-mot]').forEach((e) => { e.removeAttribute('data-zones-mot'); }); for (const t of mots) for (const n of t.noeuds) n.parentElement.setAttribute('data-zones-mot', ''); };
	async function ouvrir(z) {
		const neuve = prise?.cle !== z.cle; prise = z; if (neuve) { volet = 0; viseur.tenir(null); }
		mots = await textes.lire(z); if (prise !== z) return;
		viseur.relever(z); coiffer(); souligner(); encadrer();
		if (neuve) discuter.ouvrir(z); else discuter.rafraichir();
		remplir();
	}
	const bloc = (nom, ...dedans) => creer('section', {}, creer('h4', { textContent: nom }), ...dedans);
	/** Le volet ouvert : discuter, le contenu, le style. */
	function remplir() {
		const z = prise, sait = page.sait(z), cle = page.cle(z);
		volets.forEach((b, n) => b.setAttribute('aria-pressed', n === volet));
		if (volet === 0) { corps.replaceChildren(discuter.fil); corps.scrollTop = corps.scrollHeight; return; }
		if (volet === 2) { const { couleurs, arrondis, polices } = viseur.style(), fait = (quoi, l) => l.length > 0 && creer('div', {}, creer('dt', { textContent: quoi }), ...l.map((v) => creer('dd', {}, v)));
			corps.replaceChildren(creer('div', { className: 'zones-une' }, bloc('Couleurs', creer('ul', { className: 'zones-couleurs' }, ...couleurs.map((c) => { const i = creer('i'); i.style.background = c.valeur; return creer('li', {}, i, creer('span', { textContent: c.nom }), creer('small', { textContent: c.valeur })); }))), creer('dl', {}, fait('Arrondis', arrondis), fait('Polices', polices), fait('Son dessin', z.code), z.contenu && fait('Ses textes', [z.contenu]))));
			corps.scrollTop = 0; return; }
		const champs = mots.map((t) => { const e = creer('textarea', { className: 'saisie', value: t.valeur, rows: 1, ariaLabel: `Texte : ${t.depart}`, spellcheck: true }); t.champ = e; e.addEventListener('input', () => textes.montrer(t, e.value)); e.addEventListener('change', () => textes.ecrire(t, e.value)); e.addEventListener('keydown', (k) => { if (k.key === 'Enter') { k.preventDefault(); e.blur(); } }); return e; });
		const pieces = viseur.pieces.map((p) => { const b = bouton('', () => { p.e.scrollIntoView({ block: 'center', behavior: 'smooth' }); discuter.viser(p); volet = 0; remplir(); }, { classe: 'zones-piece' }); b.append(creer('strong', { textContent: p.quoi }), creer('span', { textContent: p.nom || p.pres || '' })); b.addEventListener('pointerenter', () => viseur.approcher(p)); b.addEventListener('pointerleave', () => viseur.approcher(null)); return b; });
		corps.replaceChildren(creer('div', { className: 'zones-une' }, z.parfois && !document.querySelector(z.ou) && creer('p', { className: 'doux', textContent: z.parfois }),
			champs.length > 0 && bloc('Ses textes', creer('p', { className: 'doux', textContent: 'Écrivez ici, ou touchez un mot souligné.' }), creer('div', { className: 'zones-mots' }, ...champs)),
			pieces.length > 0 && bloc('Ses pièces', creer('div', {}, ...pieces)),
			bloc('La déplacer', creer('div', { className: 'zones-gestes' }, ...(sait ? [bouton('Monter', () => { page.bouger(cle, -1); aller(z); }), bouton('Descendre', () => { page.bouger(cle, 1); aller(z); }), z.ajout ? bouton('Enlever', () => { page.enlever(cle); lister(); }) : bouton(page.cachee(cle) ? 'Montrer' : 'Cacher', () => { page.cacher(cle); ouvrir(z); }), copiable(z) ? bouton('Dupliquer', () => ajouter(z.ajout ?? z.cle, cle, etat.la.textes[`ajout/${z.cle}`])) : bouton('Ajouter dessous', () => proposer(z))] : []), bouton('Copier son nom', () => copier(`Zone ${z.n}, ${z.nom} : `)))) ));
		corps.scrollTop = 0;
	}
	const chezNous = (e) => Boolean(e.target.closest?.('.zones-livre, .zones-toile, .zones-poignee'));
	document.addEventListener('pointermove', (e) => { if (prise && e.pointerType !== 'touch') viseur.approcher(chezNous(e) ? null : viseur.dessous(e.clientX, e.clientY)); }, { passive: true });
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && prise && !e.target.closest?.('[contenteditable], .saisie')) lister(); });
	/* Toucher une pièce : le viseur la tient. Un mot souligné s'écrit sur place ; dans un bouton ou un lien, c'est son champ qui s'ouvre. À côté de la zone : on en sort. */
	document.addEventListener('click', (e) => {
		if (!prise || chezNous(e)) return;
		if (e.target.isContentEditable) return;
		const piece = viseur.dessous(e.clientX, e.clientY), lieu = e.target.closest?.('[data-zones-mot]'), t = lieu && mots.find((x) => x.noeuds.some((n) => lieu.contains(n)));
		if (!t && !piece && !e.target.closest?.(prise.ou)) { e.preventDefault(); e.stopPropagation(); return lister(); }
		if (piece) { montrer(true); discuter.viser(piece); }
		if (!t) { e.preventDefault(); e.stopPropagation(); return; }
		e.preventDefault(); e.stopPropagation();
		if (lieu.closest('a, button, summary, label') || lieu.childNodes.length > 1) { volet = 1; remplir(); t.champ.scrollIntoView({ block: 'center' }); return t.champ.select(); }
		lieu.contentEditable = 'plaintext-only'; lieu.focus(); getSelection().selectAllChildren(lieu);
		const finir = () => { lieu.removeAttribute('contenteditable'); const m = lieu.textContent; if (!t.noeuds.every((n) => n.isConnected)) { lieu.textContent = m; t.noeuds = [lieu.firstChild ?? lieu.appendChild(new Text(''))]; } textes.ecrire(t, m); };
		lieu.addEventListener('blur', finir, { once: true });
		lieu.addEventListener('keydown', (k) => { if (k.key === 'Escape') lieu.textContent = t.valeur; if (['Enter', 'Escape'].includes(k.key)) { k.preventDefault(); lieu.blur(); } });
	}, true);

	/* ——— Ajouter : une section d'une autre page, copiée ici ——— */
	const copiable = (z) => Boolean(z.contenu?.startsWith('contenu/pages/'));
	function ajouter(de, apres, garde) { const cle = page.ajouter(de, apres, garde), z = parCle(`${page.page}.${cle}`); dire('Ajoutée'); setTimeout(() => { aller(z); ouvrir(z); }, 500); }
	function proposer(sous) {
		lister(); onglets.forEach((b) => b.setAttribute('aria-pressed', false));
		const l = zones.filter((z) => copiable(z) && !z.cle.endsWith('.hero'));
		corps.replaceChildren(creer('div', { className: 'zones-une' }, creer('h3', { textContent: 'Ajouter une section' }), creer('p', { className: 'doux', textContent: `Sous « ${sous.nom} »` })), ...l.map((z) => { const b = bouton('', () => ajouter(z.cle, page.cle(sous)), { classe: 'zones-ligne est-ici' }); b.append(signe('plus'), creer('span', {}, z.nom, creer('small', { textContent: z.chapitre }))); return b; }));
	}

	/* Une zone derrière un bouton (un menu, un onglet) : on le touche d'abord. */
	function aller(z) {
		if (z.geste && !document.querySelector(z.ou)?.checkVisibility()) document.querySelector(z.geste)?.click();
		setTimeout(() => { const lieu = document.querySelector(z.ou); if (lieu && !lieu.closest('dialog, .barre')) scrollTo({ top: lieu.getBoundingClientRect().top + scrollY - 136, behavior: 'smooth' }); }, 60);
	}
	/* Pas David : ses changements partent dans le chat, en mots, puis tels quels pour qu'on les refasse à la source. */
	function emporter() {
		const nomme = (p, c) => { const z = zones.find((x) => x.cle === `${p}.${c}`); return z ? `${z.n} ${z.nom}` : 'une section ajoutée'; };
		const dits = [...Object.entries(etat.la.pages).flatMap(([p, v]) => [v.ordre.length && `- ${p}, dans cet ordre : ${v.ordre.map((c) => nomme(p, c)).join(', ')}`, v.caches.length && `- ${p}, cachées : ${v.caches.map((c) => nomme(p, c)).join(', ')}`, ...Object.values(v.ajouts).map((de) => `- ${p}, ajoutée : ${zones.find((x) => x.cle === de)?.nom ?? de}`)]), ...Object.entries(etat.la.textes).flatMap(([f, m]) => Object.entries(m).map(([c, t]) => `- ${f}${c} : « ${t} »`))].filter(Boolean);
		copier(`Mes changements sur le site :\n${dits.join('\n')}\n\n${JSON.stringify(etat.la)}`);
	}

	etat.suivre(async () => { regler(); await appliquer(); const z = prise; cadrer(); if (z) { const encore = parCle(z.cle); if (!encore) lister(); else if (!corps.contains(document.activeElement)) ouvrir(encore); } else if (vue === 0 && !cherche.value && corps.querySelector('.zones-pile')) lister(); });
	/* Le livre n'entre dans la page qu'une fois prêt : posé avant, il se montrait vide le temps que les sections arrivent. */
	document.body.append(toile);
	await appliquer(); cadrer(); regler();
	document.body.append(livre, poignee);
	/* Les pages bougent d'elles-mêmes (images, tiroirs, défilé) : les cadres les suivent. */
	setInterval(encadrer, 250); addEventListener('scroll', encadrer, { passive: true }); addEventListener('resize', encadrer);
	montrer(true); lister();
	const visee = zones.find((z) => `#zone-${z.n}` === location.hash);
	if (visee) { montrer(true); aller(visee); ouvrir(visee); }
}
