/*
 * L'ordre d'une page. Ses sections portent data-zone="<page>.<cle>" ; on les déplace, on les cache, on en copie une, on en ajoute une prise dans une autre page.
 * appliquer() met la page au brouillon, d'où qu'elle parte. liste() : ses sections dans l'ordre, cachées comprises.
 */
export default function ({ racine, etat, plan }) {
	const nom = (e) => e.dataset.zone.slice(e.dataset.zone.indexOf('.') + 1), la = (e) => e.dataset.zone.split('.')[0];
	const toutes = () => [...document.querySelectorAll('[data-zone]')].filter((e) => !e.closest('.zones-livre'));
	const page = la(toutes()[0] ?? { dataset: { zone: '.' } }), siennes = () => toutes().filter((e) => la(e) === page);
	/* L'ordre du site sans rien à la main : ce que la page donne, sans les sections ajoutées ni ce qui a été bougé. Une page déjà changée le retrouve dans son propre ordre. */
	const depart = siennes().map(nom).filter((c) => !c.startsWith('ajout-'));
	const mobile = siennes().length > 1;
	const ordre = () => { const { ordre: sien = [], ajouts = {} } = etat.la.pages[page] ?? {}, connus = [...depart, ...Object.keys(ajouts)]; return [...sien.filter((c) => connus.includes(c)), ...connus.filter((c) => !sien.includes(c))]; };
	const cachee = (cle) => Boolean(etat.la.pages[page]?.caches.includes(cle)), element = (cle) => siennes().find((e) => nom(e) === cle);

	/* Une section d'une autre page : lue une fois, avec les styles qu'il lui faut. */
	const lues = new Map();
	async function chercher(de) {
		const z = plan.find((x) => x.cle === de);
		if (!z) return null;
		if (!lues.has(z.page)) lues.set(z.page, fetch(racine + z.page.slice(1)).then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, 'text/html')));
		const doc = await lues.get(z.page), e = doc.querySelector(`[data-zone="${de}"]`);
		for (const l of doc.querySelectorAll('link[rel=stylesheet][id]')) if (!document.getElementById(l.id)) document.head.append(document.importNode(l));
		if (!e) return null;
		const copie = document.importNode(e, true); copie.classList.remove('bloc--pleine'); return copie;
	}
	let tour = 0;
	async function appliquer() {
		if (!page) return;
		const ici = ++tour, { ajouts = {} } = etat.la.pages[page] ?? {};
		for (const e of siennes()) if (nom(e).startsWith('ajout-') && !ajouts[nom(e)]) e.remove();
		for (const [cle, de] of Object.entries(ajouts)) if (!element(cle)) {
			const e = await chercher(de);
			if (ici !== tour) return;
			if (e && !element(cle)) { e.dataset.zone = `${page}.${cle}`; siennes().at(-1).after(e); }
		}
		const reste = siennes(); if (!reste.length) return;
		/* Le repère se pose devant la première : ce qui l'entoure (un pied de page, un script) ne bouge pas. */
		const repere = document.createComment(''); reste[0].before(repere);
		for (const cle of ordre()) { const e = element(cle); if (e) { repere.before(e); e.style.display = cachee(cle) ? 'none' : ''; } }
		repere.remove();
	}
	const changer = (faire) => etat.changer(() => { const p = etat.page(page); p.ordre = ordre(); faire(p); if (JSON.stringify(p.ordre) === JSON.stringify(depart)) p.ordre = []; });
	return {
		page, mobile, ordre, cachee, element, appliquer, sait: (z) => mobile && z.cle.startsWith(`${page}.`) && Boolean(element(z.cle.slice(page.length + 1))), cle: (z) => z.cle.slice(page.length + 1),
		get ajouts() { return etat.la.pages[page]?.ajouts ?? {}; },
		ranger: (nouvel) => changer((p) => { p.ordre = nouvel; }),
		bouger(cle, sens) { const l = ordre(), vues = l.filter((c) => !cachee(c)), voisine = vues[vues.indexOf(cle) + sens]; if (!voisine) return; l.splice(l.indexOf(cle), 1); l.splice(l.indexOf(voisine) + (sens > 0 ? 1 : 0), 0, cle); this.ranger(l); },
		cacher: (cle) => changer((p) => { p.caches = p.caches.includes(cle) ? p.caches.filter((c) => c !== cle) : [...p.caches, cle]; }),
		/* Une copie garde les mots déjà changés de sa source. */
		ajouter(de, apres, mots) { const n = 1 + Math.max(0, ...Object.keys(this.ajouts).map((c) => Number(c.slice(6)))), cle = `ajout-${n}`; changer((p) => { p.ajouts[cle] = de; p.ordre.splice(p.ordre.indexOf(apres) + 1, 0, cle); if (mots) etat.la.textes[`ajout/${page}.${cle}`] = mots; }); return cle; },
		enlever: (cle) => changer((p) => { delete p.ajouts[cle]; p.ordre = p.ordre.filter((c) => c !== cle); p.caches = p.caches.filter((c) => c !== cle); delete etat.la.textes[`ajout/${page}.${cle}`]; }),
		remettre: () => etat.changer((b) => { for (const c of Object.keys(etat.la.pages[page]?.ajouts ?? {})) delete b.textes[`ajout/${page}.${c}`]; delete b.pages[page]; }),
		change: () => Boolean(etat.la.pages[page]),
	};
}
