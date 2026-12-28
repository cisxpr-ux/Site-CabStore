/*
 * Le viseur : dans une zone ouverte, il s'accroche à la pièce la plus proche et la tient, comme dans un jeu (Clément, 28/12/2026, 15 h 04 : « un mode focus », « aimbot »).
 * Une pièce : { quoi: Titre | Texte | Bouton | Lien | Carte | Champ | Image | Dessin | Animation, nom, e } ; sans mots à elle, « pres » : ceux de sa carte.
 *   relever(z)         les pièces de la zone, telles qu'elles se voient           dessous(x, y)     celle qui est sous le curseur, ou tout près
 *   trouver(mots)      celles dont on parle : sa sorte, sa couleur, ses mots      style()           les couleurs, les arrondis et les polices de la zone
 *   approcher(p), tenir(p)   le cadre léger, le cadre fermé                      fiche(p)          la pièce en mots, pour qui va la changer
 * Il ne sait rien de Cab Store : une sorte se reconnaît à la balise et à l'allure, une couleur se lit peinte. Posé sur le site d'un autre, il s'y retrouve aussi.
 */
const SORTES = { Titre: /\btitres?\b/, Bouton: /\bboutons?\b/, Lien: /\bliens?\b/, Carte: /\b(cartes?|tuiles?|cases?)\b/, Champ: /\bchamps?\b/, Animation: /\b(animations?|films?|videos?)\b/, Image: /\b(images?|photos?)\b/, Dessin: /\b(dessins?|icones?|logos?|signes?)\b/, Texte: /\b(textes?|phrases?|mots?|paragraphes?)\b/ };
const COULEURS = { violet: /\b(violet|mauve)e?s?\b/, noir: /\bnoire?s?\b/, blanc: /\bblanc(he)?s?\b/, gris: /\bgrise?s?\b/, rouge: /\brouges?\b/, vert: /\bverte?s?\b/, bleu: /\bbleue?s?\b/, orange: /\boranges?\b/, jaune: /\bjaunes?\b/ };
/* Nos couleurs, par leur nom de tous les jours. */
const JETONS = { '--choix': 'Violet', '--texte': 'Noir', '--doux': 'Violet doux', '--carte': 'Blanc', '--fond': 'Fond', '--touche': 'Lavande', '--choisi': 'Lavande foncée', '--trait': 'Trait', '--promo': 'Rouge' };
export const plat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
const net = (t) => (t ?? '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();

export default function () {
	let pieces = [], zone = null;
	const cadre = (classe) => { const e = Object.assign(document.createElement('div'), { className: `zones-viseur ${classe}`, hidden: true }); e.append(document.createElement('span')); return e; };
	const leger = cadre('est-leger'), ferme = cadre('est-ferme'), vises = new Map([[leger, null], [ferme, null]]);
	/* Une couleur peut s'écrire de dix façons (rgb, oklch, color-mix) : on la peint, puis on lit le point. */
	const toile1 = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), peintes = new Map();
	const rgb = (c) => { if (!peintes.has(c)) { toile1.clearRect(0, 0, 1, 1); toile1.fillStyle = '#0000'; toile1.fillStyle = c; toile1.fillRect(0, 0, 1, 1); const [r, v, b, a] = toile1.getImageData(0, 0, 1, 1).data; peintes.set(c, a < 20 ? null : [r, v, b]); } return peintes.get(c); };
	/** Son fond ; d'un dégradé, la première couleur qui se voit. */
	const fondDe = (e) => { const s = getComputedStyle(e); return rgb(s.backgroundColor) ?? (/gradient/.test(s.backgroundImage) ? (s.backgroundImage.match(/(?:rgba?|hsla?|oklch|oklab|lch|lab|color)\([^()]*\)|#[0-9a-f]{3,8}/gi) ?? []).map(rgb).find(Boolean) ?? null : null); };
	const encreDe = (e) => rgb(getComputedStyle(e).color);
	const seVoit = (e) => { const r = e.getBoundingClientRect(); return r.width > 7 && r.height > 7 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };

	function sorte(e) {
		if (e.matches('h1, h2, h3, h4')) return 'Titre';
		/* Sans mots ni fond, c'est un signe qu'on touche (le play de l'accueil) : personne ne l'appelle un bouton. */
		if (e.matches('button, [role=button], [role=tab]')) return net(e.innerText) || fondDe(e) ? 'Bouton' : 'Dessin';
		if (e.matches('input, select, textarea')) return 'Champ';
		if (e.matches('canvas, video')) return 'Animation';
		if (e.matches('img, svg')) return Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height) < 40 ? 'Dessin' : 'Image';
		/* Un lien qui a un fond ou un bord, et l'air autour de ses mots, est un bouton pour celui qui le regarde. */
		if (e.matches('a')) { const s = getComputedStyle(e); return e.offsetHeight > 72 ? 'Carte' : parseFloat(s.paddingLeft) > 7 && (fondDe(e) || parseFloat(s.borderTopWidth)) ? 'Bouton' : 'Lien'; }
		return [...e.childNodes].some((n) => n.nodeType === 3 && net(n.data)) ? 'Texte' : '';
	}
	/** Ce qui fait partie d'un bouton, d'un titre ou d'un lien ne se compte pas à part ; ce qu'une carte contient, si. */
	function relever(z) {
		zone = z; pieces = [];
		const tenus = new Set();
		for (const lieu of document.querySelectorAll(z.ou)) for (const e of [lieu, ...lieu.querySelectorAll('*')]) {
			if (tenus.has(e.parentElement)) { tenus.add(e); continue; }
			const quoi = seVoit(e) && !e.closest('.goutte') ? sorte(e) : '';
			if (!quoi) continue;
			if (quoi !== 'Carte') tenus.add(e);
			pieces.push({ quoi, nom: net(e.getAttribute('aria-label') || e.innerText || e.alt || e.placeholder), e });
			/* Un dessin sans mots se dit par ceux de sa carte. */
			const p = pieces.at(-1); if (!p.nom) p.pres = net((e.closest('a, li, article, figure')?.innerText ?? '').split('\n').find((t) => net(t)));
		}
		/* La pièce tenue a pu changer de mots : on garde sa version du jour. */
		const tenue = vises.get(ferme); if (tenue) vises.set(ferme, pieces.find((p) => p.e === tenue.e) ?? null);
		return pieces;
	}
	/* La plus petite sous le curseur. Rien dessous : la plus proche, si elle est tout près. */
	function dessous(x, y) {
		let la = null, mieux = Infinity;
		for (const p of pieces) {
			const r = p.e.getBoundingClientRect(), loin = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)), compte = loin ? 1e9 + loin : r.width * r.height;
			if (loin < 40 && compte < mieux) { mieux = compte; la = p; }
		}
		return la;
	}

	function teinte([r, v, b]) {
		const haut = Math.max(r, v, b), bas = Math.min(r, v, b), d = haut - bas;
		if (d < 28) return haut < 60 ? 'noir' : bas > 236 ? 'blanc' : 'gris';
		const h = 60 * (haut === r ? ((v - b) / d + 6) % 6 : haut === v ? (b - r) / d + 2 : (r - v) / d + 4);
		return h < 16 || h > 335 ? 'rouge' : h < 44 ? 'orange' : h < 68 ? 'jaune' : h < 170 ? 'vert' : h < 235 ? 'bleu' : 'violet';
	}
	/** Les pièces dont on parle. Ce qui suit « par », « en vert » ou un guillemet, c'est ce qu'on veut, pas ce qu'on vise. */
	function trouver(mots) {
		const dit = plat(mots).split(/\bpar\b|«|"|:/)[0].replace(new RegExp(`\\ben (${Object.values(COULEURS).map((r) => r.source.replaceAll('\\b', '')).join('|')})\\b`, 'g'), ' ');
		const nommee = Object.keys(SORTES).map((s) => [s, dit.search(SORTES[s])]).filter(([, n]) => n >= 0).sort((a, b) => a[1] - b[1])[0]?.[0];
		const couleur = Object.keys(COULEURS).find((c) => COULEURS[c].test(dit)), siens = dit.split(/[^a-z0-9]+/).filter((m) => m.length > 3 && !Object.values({ ...SORTES, ...COULEURS }).some((r) => r.test(m)));
		const notes = pieces.map((p) => {
			if (nommee && p.quoi !== nommee && !(nommee === 'Image' && p.quoi === 'Dessin') && !(nommee === 'Dessin' && p.quoi === 'Image')) return 0;
			const nom = ` ${plat(p.nom)} `, c = fondDe(p.e) ?? encreDe(p.e);
			if (couleur && (!c || teinte(c) !== couleur)) return 0;
			return (nommee ? 3 : 0) + (couleur ? 2 : 0) + siens.filter((m) => nom.includes(m)).length * 2 + (nom.trim().length > 3 && dit.includes(nom.trim()) ? 4 : 0);
		});
		const mieux = Math.max(0, ...notes);
		if (mieux < 2) return [];
		const l = pieces.filter((_, n) => notes[n] === mieux), rang = [/\bpremiere?\b/, /\b(deuxieme|seconde?)\b/, /\btroisieme\b/].findIndex((r) => r.test(dit));
		return /\bderniere?\b/.test(dit) ? l.slice(-1) : rang >= 0 && l[rang] ? [l[rang]] : l;
	}

	const code = (c) => `#${c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;
	/** Nos jetons, lus dans la page : une couleur retrouve son nom. */
	function noms() { const e = document.body.appendChild(document.createElement('i')), m = new Map(); for (const [j, nom] of Object.entries(JETONS)) { e.style.color = `var(${j})`; const c = encreDe(e); if (c && !m.has(code(c))) m.set(code(c), { nom, jeton: j }); } e.remove(); return m; }
	const police = (e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').replace(/ (Variable|VF)$/, '');
	function style() {
		const connus = noms(), couleurs = new Map(), arrondis = new Set(), polices = new Set();
		const noter = (c) => { if (c) couleurs.set(code(c), connus.get(code(c))?.nom ?? 'Autre'); };
		for (const lieu of document.querySelectorAll(zone.ou)) for (const e of [lieu, ...lieu.querySelectorAll('*')]) if (seVoit(e) && !e.closest('.goutte')) { noter(fondDe(e)); const r = getComputedStyle(e).borderTopLeftRadius; if (parseFloat(r) && (fondDe(e) || e.matches('img, canvas, video'))) arrondis.add(r.includes('%') ? 'Rond' : `${Math.round(parseFloat(r))} px`); }
		for (const p of pieces) if (p.nom && !['Image', 'Dessin', 'Animation'].includes(p.quoi)) { noter(encreDe(p.e)); polices.add(police(p.e)); }
		return { couleurs: [...couleurs].map(([valeur, nom]) => ({ nom, valeur })), arrondis: [...arrondis], polices: [...polices] };
	}
	/** Où son allure est écrite : les feuilles qui la touchent, dans l'ordre où elles passent. Une seule, c'est propre ; cinq, chacune a repeint la précédente. */
	function sources(e) {
		const l = new Set();
		const lire = (regles, nom) => { for (const g of regles) { if (g.selectorText) { try { if (e.matches(g.selectorText)) l.add(nom); } catch { /* un sélecteur que ce navigateur ne lit pas */ } } else if (g.cssRules && (!g.media || matchMedia(g.media.mediaText).matches)) lire(g.cssRules, nom); } };
		for (const f of document.styleSheets) { try { lire(f.cssRules, f.href ? new URL(f.href).pathname.split('/').slice(-2).join('/') : 'dans la page'); } catch { /* la feuille d'un autre site ne se lit pas */ } }
		return [...l];
	}
	/** Le chemin d'une pièce, le plus court qui ne mène qu'à elle. */
	function chemin(e) {
		const pas = (x) => { const c = [...x.classList].find((n) => !/^(est|a)-/.test(n)); return c ? `${x.localName}.${CSS.escape(c)}` : x.localName; };
		let dit = pas(e);
		for (let x = e.parentElement; x && x !== document.body && document.querySelectorAll(dit).length > 1; x = x.parentElement) dit = `${pas(x)} ${dit}`;
		return document.querySelectorAll(dit).length > 1 ? `${dit} (n° ${[...document.querySelectorAll(dit)].indexOf(e) + 1})` : dit;
	}
	function fiche(p) {
		const s = getComputedStyle(p.e), connus = noms(), dire = (c) => (c ? `${connus.get(code(c))?.nom ?? teinte(c)} ${code(c)}` : ''), r = p.e.getBoundingClientRect();
		return { quoi: p.quoi, nom: (p.nom || (p.pres ? `dans ${p.pres}` : '')).slice(0, 120), chemin: chemin(p.e), details: Object.fromEntries(Object.entries({ Fond: dire(fondDe(p.e)), Encre: p.nom && !['Image', 'Animation'].includes(p.quoi) ? dire(encreDe(p.e)) : '', Arrondi: parseFloat(s.borderTopLeftRadius) ? `${Math.round(parseFloat(s.borderTopLeftRadius))} px` : '', Police: p.nom && !['Image', 'Animation', 'Dessin'].includes(p.quoi) ? `${police(p.e)}, ${Math.round(parseFloat(s.fontSize))} px` : '', Taille: `${Math.round(r.width)} sur ${Math.round(r.height)} px`, Feuilles: sources(p.e).join(', ') }).filter(([, v]) => v)) };
	}

	/* Les deux cadres suivent leur pièce : la page défile et bouge. */
	function suivre() {
		for (const [c, p] of vises) {
			const r = p?.e.isConnected && p.e.getBoundingClientRect(); c.hidden = !r || !r.width;
			if (!c.hidden) Object.assign(c.style, { left: `${r.left + scrollX - 6}px`, top: `${r.top + scrollY - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
		}
	}
	const viser = (c, p) => { if (vises.get(c)?.e === p?.e) return; vises.set(c, p); if (p) c.firstChild.textContent = p.quoi; if (c === ferme && p) { c.classList.remove('est-pris'); void c.offsetWidth; c.classList.add('est-pris'); } suivre(); };
	return { relever, dessous, trouver, style, fiche, suivre, cadres: [leger, ferme], approcher: (p) => viser(leger, p && p.e !== vises.get(ferme)?.e ? p : null), tenir: (p) => { viser(ferme, p); viser(leger, null); }, get tenue() { return vises.get(ferme); }, get pieces() { return pieces; } };
}
