/*
 * L'éventail (module.php) : la roue se charge à l'approche, s'ouvre quand on la voit, et une carte touchée dévoile sa phrase. La même carte, touchée encore, la range.
 * La 3D manque ou se perd : la classe part, et les quatre cartes de la page reviennent avec leurs phrases.
 */
(() => {
	const zone = document.querySelector('[data-eventail]');
	if (!zone || !window.WebGLRenderingContext) return;
	const toile = zone.querySelector('.eventail__toile'), boutons = [...zone.querySelectorAll('.eventail__carte')], calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let roue = null, prise = null;
	const montrer = (n) => {
		prise = n;
		zone.classList.toggle('est-pris', n !== null);
		boutons.forEach((b, i) => { b.setAttribute('aria-expanded', i === n); b.nextElementSibling.inert = i !== n; b.parentNode.classList.toggle('est-la', i === n); });
	};
	const rendre = () => {
		roue = null;
		montrer(null);
		zone.classList.remove('est-en-roue');
		toile.hidden = true;
		boutons.forEach((b) => { b.removeAttribute('style'); b.nextElementSibling.inert = false; });
	};
	const charger = (src) => new Promise((oui, non) => { document.head.append(Object.assign(document.createElement('script'), { src, onload: oui, onerror: non })); });
	const monter = async () => {
		const [trois, ...siennes] = JSON.parse(zone.dataset.eventail);
		if (!window.THREE) await charger(trois);
		for (const f of siennes) await charger(f);
		zone.classList.add('est-en-roue');
		toile.hidden = false;
		montrer(null);
		toile.addEventListener('webglcontextlost', rendre);
		const prete = await CabRoue(toile, boutons, boutons.map((b) => getComputedStyle(b.parentNode).getPropertyValue('--metal').trim()));
		if (!zone.classList.contains('est-en-roue')) return rendre();   // perdue pendant qu'elle se préparait
		roue = prete;
		new ResizeObserver(() => roue?.tailler()).observe(toile);
		boutons.forEach((b, i) => b.addEventListener('click', () => { if (!roue) return; montrer(prise === i ? null : i); roue.prendre(prise, calme); }));
		let ouverte = false;
		new IntersectionObserver(([e]) => {
			roue?.voir(e.isIntersecting);
			if (!ouverte && e.intersectionRatio > .45) { ouverte = true; roue?.ouvrir(calme); }
		}, { threshold: [0, .5] }).observe(toile);
	};
	const approche = new IntersectionObserver(([e]) => { if (e.isIntersecting) { approche.disconnect(); monter().catch(rendre); } }, { rootMargin: '700px' });
	approche.observe(zone);
})();
