/*
 * La croix d'OSC : une ligne en travers, une colonne, et le point fixe où elles se croisent. Ce qui est choisi grandit au croisement ; le reste s'éloigne, plus petit et plus pâle.
 * Deux croix : 0, catégories et lignes ; 1, lignes et feuilles. On entre par la ligne choisie : son dessin monte au croisement et devient le titre, son contenu se déroule dessous, case après case. On ressort par le même chemin.
 *   const c = CabCroix(hote);
 *   c.cadrer(l, h)                       la taille de la dalle : couchée, ou debout au téléphone
 *   c.poser(n, travers, colonne, sens)   travers et colonne : { cle, rang, cases: [{ nom, mot, icone (svg), photo, teinte, pris, entre (elle contient quelque chose : un chevron le dit) }] } ; une autre cle : elle arrive du côté du sens
 *   c.montrer(n)                         la croix qu'on voit ; -1 : aucune
 *   c.glisser(axe, px) ; c.lacher()      « x » ou « y », sous le doigt ; rend le rang au croisement. c.elan(axe) : le rang où son élan le mène
 *   c.caler(y)                           la colonne suit le défilement du doigt, au rang près (etagere.js)
 *   c.vivre(dt)                          faux au repos ; c.calme = true : tout est posé d'emblée
 *   c.toucher(px, py)                    la case à cet endroit : { axe, rang }, ou rien
 */
window.CabCroix = (hote) => {
	const creer = (balise, classe) => Object.assign(document.createElement(balise), { className: classe });
	const ressort = (x, raideur) => ({ x, v: 0, vers: x, raideur }), borner = (v, a, b) => Math.min(b, Math.max(a, v));
	const croix = [0, 1].map((n) => {
		const tout = creer('div', 'osc__croix'), travers = creer('div', 'osc__travers');
		tout.append(travers);
		hote.append(tout);
		return { n, tout, travers, colonne: null, h: { cle: null, cases: [] }, v: { cle: null, cases: [] }, x: ressort(0, 170), y: ressort(0, 170), la: ressort(0, 90) };
	});
	let L = 1, H = 1, debout = false, vue = -1, porte = false, saisi = null, calme = false, reveil = true, G = {};

	function cadrer(l, h) {
		L = l; H = h; debout = h > l; reveil = true;
		/* Trois mises en place : debout au téléphone, très basse au téléphone couché, et la grande. ax, ay : le croisement ; pas : d'une case à l'autre en travers ; y0 : la case choisie de la colonne, juste dessous ; rang : la suivante. */
		G = debout ? { ax: .27 * l, ay: .14 * h, pas: .2 * l, y0: .295 * h, rang: .072 * h, dessus: -.06 * h, bord: .035 * l } : h < 300 ? { ax: .19 * l, ay: .26 * h, pas: .115 * l, y0: .54 * h, rang: .145 * h, dessus: -.1 * h, bord: .022 * l } : { ax: .19 * l, ay: .185 * h, pas: .108 * l, y0: .4 * h, rang: .104 * h, dessus: .052 * h, bord: .022 * l };
	}
	function remplir(boite, liste, axe) {
		boite.replaceChildren(...liste.cases.map((c, k) => {
			const b = Object.assign(creer('button', 'osc__case'), { type: 'button', tabIndex: -1 }), dessin = creer('span', 'osc__dessin'), nom = creer('span', 'osc__mot');
			b.dataset.axe = axe; b.dataset.rang = k;
			if (c.photo) dessin.append(Object.assign(new Image(), { src: c.photo, alt: '', decoding: 'async' })); else dessin.innerHTML = c.icone ?? '';
			/* Une réponse des réglages est une capsule : celle qui est prise porte le quart de bulle (modules/repere). */
			if (c.pris !== undefined) {
				const capsule = creer('span', 'osc__capsule');
				if (c.teinte) capsule.style.setProperty('--teinte-point', c.teinte);
				capsule.append(...dessin.childNodes); capsule.classList.toggle('est-teinte', Boolean(c.teinte)); capsule.classList.toggle('est-pris', c.pris);
				dessin.classList.add('reperes'); dessin.append(capsule);
			}
			nom.append(c.nom);
			if (c.entre) nom.append(Object.assign(creer('i', 'osc__entre'), { innerHTML: '<svg viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 2 6 6-6 6"/></svg>' }));
			if (c.mot) nom.append(Object.assign(creer('small', ''), { textContent: c.mot }));
			b.append(dessin, nom);
			return b;
		}));
	}
	const signe = (l) => JSON.stringify(l.cases.map((c) => [c.nom, c.mot, c.pris]));
	function poser(n, h, v, [dx, dy] = [0, 0]) {
		const c = croix[n];
		if (c.h.cle !== h.cle || signe(c.h) !== signe(h)) { remplir(c.travers, h, 'x'); if (c.h.cle !== h.cle) c.x.x = h.rang; }
		if (c.v.cle !== v.cle) {
			const avant = c.colonne, bouge = !calme && avant && vue === n;
			c.colonne = creer('div', 'osc__colonne'); remplir(c.colonne, v, 'y'); c.tout.append(c.colonne);
			c.y.x = v.rang; c.y.v = 0;
			if (!bouge) avant?.remove();
			else {
				const part = { duration: 200, easing: 'cubic-bezier(.4, 0, .7, .3)', fill: 'forwards' }, vient = { duration: 340, easing: 'cubic-bezier(.2, .8, .2, 1)' };
				avant.inert = true;
				avant.animate([{ opacity: 1 }, { opacity: 0, translate: `${-dx * 34}px ${-dy * 20}px` }], part).finished.then(() => avant.remove(), () => avant.remove());
				c.colonne.animate([{ opacity: 0, translate: `${dx * 46}px ${dy * 26}px` }, { opacity: 1, translate: '0 0' }], vient);
			}
		} else if (signe(c.v) !== signe(v)) remplir(c.colonne, v, 'y');
		c.h = h; c.v = v;
		c.x.vers = h.rang; c.y.vers = v.rang;
		reveil = true;
	}
	/* Du menu à une liste, et retour : on passe la porte. Vers l'appareil en main, ou au démarrage : un simple fondu. */
	function montrer(n) { porte = vue >= 0 && n >= 0 && vue !== n; vue = n; croix.forEach((c) => { c.la.vers = c.n === n ? 1 : 0; c.tout.inert = c.n !== n; }); saisi = null; reveil = true; }

	/* Où se tient une case à d crans du croisement, et ce qu'il en reste : [x, y, taille, présence]. */
	const doux = (t) => { const k = borner(t, 0, 1); return k * k * (3 - 2 * k); };
	const adoucir = (d) => Math.max(0, 1 - Math.abs(d)), entre = (a, b, k) => a + (b - a) * k;
	function enTravers(d) {
		const pres = adoucir(d), m = -d;
		/* Devant, un pas régulier. Derrière, elles se resserrent vers le bord sans jamais en sortir : on voit toujours d'où l'on vient. */
		const x = d >= 0 ? G.ax + d * G.pas + Math.min(d, 1) * .012 * L : G.ax - (G.ax - G.bord) * (1 - (debout ? .3 : .47) ** m), taille = d >= 0 ? .66 + .34 * pres : Math.max(.2, .62 ** Math.min(m, 1) * .7 ** Math.max(0, m - 1));
		return [x, G.ay, taille, d >= 0 ? .34 + .66 * pres + .3 * Math.max(0, 1 - Math.max(0, d - 1) * .5) * (1 - pres) : borner(1 - m * (debout ? .34 : .22), 0, 1)];
	}
	function enColonne(d) {
		const pres = adoucir(d);
		if (d >= 0) return [G.ax, G.y0 + d * G.rang + Math.min(d, 1) * .022 * H, .7 + .3 * pres, borner(pres + (1 - pres) * (debout ? .86 - .22 * d : H < 300 ? 1.02 - .34 * d : .84 - .14 * d), 0, 1)];
		/* Celle d'avant passe au-dessus de la ligne ; elle s'efface en la traversant. */
		const k = Math.min(1, -d);
		return [G.ax, entre(G.y0, G.dessus, k) - Math.max(0, -d - 1) * G.rang, .7 + .3 * pres, d < -1 ? borner(.5 * (2 + d), 0, 1) : k < .5 ? 1 - 2 * k : (k - .5) * (G.dessus < 0 ? 0 : 1)];
	}
	function avancer(r, dt) {
		if (r.x === r.vers && !r.v) return false;
		if (calme) { r.x = r.vers; r.v = 0; return true; }
		const frein = 2 * Math.sqrt(r.raideur);
		for (let t = dt; t > 0; t -= 1 / 240) { const p = Math.min(t, 1 / 240); r.v += (r.raideur * (r.vers - r.x) - frein * r.v) * p; r.x += r.v * p; }
		if (Math.abs(r.vers - r.x) < .0008 && Math.abs(r.v) < .006) { r.x = r.vers; r.v = 0; }
		return true;
	}
	function vivre(dt) {
		let bouge = reveil;
		reveil = false;
		for (const c of croix) {
			for (const axe of ['x', 'y']) if (!(saisi === axe && c.n === vue)) bouge = avancer(c[axe], dt) || bouge; else c[axe].v *= Math.exp(-12 * dt);
			bouge = avancer(c.la, dt) || bouge;
		}
		if (bouge) dessiner();
		return bouge;
	}
	function dessiner() {
		for (const c of croix) {
			const la = borner(c.la.x, 0, 1), tard = borner(la * 2.1 - 1.1, 0, 1);
			/* L'une s'éteint avant que l'autre paraisse : leurs mots ne se mêlent pas. */
			c.tout.style.opacity = porte ? 1 : tard.toFixed(3);
			c.tout.style.visibility = la < .01 ? 'hidden' : 'visible';
			c.tout.style.scale = porte ? 1 : (c.n ? .88 + .12 * la : 1.16 - .16 * la).toFixed(4);
			c.tout.style.transformOrigin = `${G.ax}px ${G.y0}px`;
			if (la < .01) continue;
			/* La porte. Dans la seconde croix, le dessin choisi part de sa ligne et monte ; ses voisins arrivent ensuite, puis son contenu, un par un. Dans la première, tout s'écarte, et la ligne choisie s'efface sous le dessin qui monte. */
			const passer = (d, axe, [x, y, taille, vu]) => {
				if (!porte || la === 1) return [x, y, taille, vu, 1, 1];
				const choisi = Math.abs(d) < .5;
				if (c.n) {
					if (axe === 'x') return choisi ? [x, entre(G.y0, y, doux(la)), taille, vu, 1, tard] : [x + Math.sign(d) * (1 - la) * .05 * L, y, taille, vu * tard, 1, 1];
					const q = doux((la - .38 - .06 * Math.max(0, d)) / .4);
					return [x, y - (1 - q) * G.rang * .7, taille, vu * q, 1, 1];
				}
				if (axe === 'x') return [x, y - (1 - la) * .1 * H, taille, vu * tard, 1, 1];
				return choisi ? [x, y, taille, vu, 0, tard] : [x - (1 - la) * .03 * L, y, taille, vu * tard, 1, 1];
			};
			const placer = (boite, x, ou, axe) => [...boite?.children ?? []].forEach((b, k) => {
				const [px, py, taille, vu, trait, dit] = passer(k - x, axe, ou(k - x));
				b.style.setProperty('--trait', trait); b.style.setProperty('--dit', dit.toFixed(3));
				b.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
				/* Le dessin grandit autour de son milieu, le mot depuis son bord gauche : les mots restent alignés. */
				b.style.setProperty('--taille', taille.toFixed(4));
				b.style.opacity = vu.toFixed(3);
				b.style.visibility = vu < .03 ? 'hidden' : 'visible';
				b.style.setProperty('--choix', adoucir((k - x) * 1.6).toFixed(3));
			});
			placer(c.travers, c.x.x, enTravers, 'x');
			placer(c.colonne, c.y.x, enColonne, 'y');
		}
	}
	return {
		cadrer, poser, montrer, vivre,
		get rang() { return G.rang; }, get y() { return croix[vue]?.y.x ?? 0; },
		glisser(axe, px) {
			const c = croix[vue], r = c?.[axe], n = (axe === 'x' ? c?.h : c?.v)?.cases.length;
			if (!r) return 0;
			saisi = axe;
			const d = -px / (axe === 'x' ? G.pas : G.rang), hors = r.x + d < 0 || r.x + d > n - 1;
			/* Passé le premier ou le dernier, elle résiste. */
			r.x += hors ? d * .3 : d; r.v = r.v * .5 + d * 30; r.vers = r.x; reveil = true;
			return borner(Math.round(r.x), 0, n - 1);
		},
		elan(axe) { const c = croix[vue], r = c?.[axe], n = (axe === 'x' ? c?.h : c?.v)?.cases.length; return r ? borner(Math.round(r.x + r.v * .12), 0, n - 1) : 0; },
		lacher(axe, rang) { saisi = null; if (croix[vue] && axe) croix[vue][axe].vers = rang; reveil = true; },
		caler(y) { const r = croix[vue]?.y; if (r) { r.x = r.vers = y; r.v = 0; reveil = true; } },
		toucher(px, py) {
			const c = croix[vue];
			if (!c) return null;
			let mieux = null, loin = Math.max(24, G.rang * .52);
			c.v.cases.forEach((_, k) => { const [, y, , vu] = enColonne(k - c.y.x), d = Math.abs(py - y); if (vu > .1 && d < loin && px > G.ax - 40) { loin = d; mieux = { axe: 'y', rang: k }; } });
			return mieux;
		},
		set calme(v) { calme = v; reveil = true; },
	};
};
