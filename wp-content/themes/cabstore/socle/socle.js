/* Le repère du clavier ne se montre qu'à qui navigue au clavier : une boîte ouverte à la souris ne teinte rien (base.css, data-clavier). */
addEventListener('keydown', (e) => { if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) document.documentElement.dataset.clavier = ''; }, true);
addEventListener('pointerdown', () => { delete document.documentElement.dataset.clavier; }, true);

/* Les gestes communs : ouvrir et fermer tiroirs et fenêtres, faire défiler les bandes, choisir sur un rail. */
document.addEventListener('click', (e) => {
	const ouvre = e.target.closest('[data-ouvre]');
	if (ouvre) { e.preventDefault(); document.getElementById(ouvre.dataset.ouvre).showModal(); }
	if (e.target.closest('[data-ferme]') || e.target.matches('dialog')) e.target.closest('dialog').close();
});

/* « Retour » ramène d'où l'on vient, à la même hauteur ; arrivé d'un autre site, il suit son adresse. */
document.addEventListener('click', (e) => {
	const retour = e.target.closest('[data-retour]');
	if (!retour || e.metaKey || e.ctrlKey || e.shiftKey || history.length < 2 || !document.referrer.startsWith(`${location.origin}/`) || document.referrer.split(/[?#]/)[0] === location.href.split(/[?#]/)[0]) return;
	e.preventDefault();
	history.back();
});

/* La veille : hors de l'écran, une section s'endort (base.css, data-loin). Les scènes 3D et les boucles s'arrêtent déjà d'elles-mêmes, chacune dans son module. */
{
	const veille = new IntersectionObserver((vues) => vues.forEach((v) => v.target.toggleAttribute('data-loin', !v.isIntersecting)), { rootMargin: '100px' });
	document.querySelectorAll('main section, .bandeau, footer').forEach((s) => veille.observe(s));
}

/* Une image ou un lien ne se détache jamais de la page. */
document.addEventListener('dragstart', (e) => e.preventDefault());

/* Les flèches d'une bande : un écran à la fois, éteintes aux deux bouts. */
document.querySelectorAll('.fleches').forEach((fleches) => {
	const bande = document.getElementById(fleches.dataset.bande);
	const [avant, apres] = fleches.children;
	const regler = () => {
		avant.disabled = bande.scrollLeft < 4;
		apres.disabled = bande.scrollLeft + bande.clientWidth > bande.scrollWidth - 4;
		fleches.hidden = avant.disabled && apres.disabled;
	};
	avant.addEventListener('click', () => bande.scrollBy({ left: -bande.clientWidth * .8, behavior: 'smooth' }));
	apres.addEventListener('click', () => bande.scrollBy({ left: bande.clientWidth * .8, behavior: 'smooth' }));
	bande.addEventListener('scroll', regler, { passive: true });
	new ResizeObserver(regler).observe(bande);
});

/* Un script demandé par plusieurs scènes ne se charge qu'une fois : chacune attend le même. */
const posees = new Map();
window.CabApporter = (src) => {
	if (!posees.has(src)) posees.set(src, new Promise((fini, rate) => { document.head.append(Object.assign(document.createElement('script'), { src, onload: fini, onerror: rate })); }));
	return posees.get(src);
};

/* Un rail de choix : la pastille glisse sous le mot touché. */
window.CabRail = (rail, bouton) => {
	const mots = [...rail.children];
	mots.forEach((m) => m.setAttribute('aria-pressed', m === bouton));
	rail.style.setProperty('--rang', mots.indexOf(bouton));
};
