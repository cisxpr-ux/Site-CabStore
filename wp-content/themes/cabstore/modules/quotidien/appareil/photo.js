/*
 * Le téléphone qui prend la photo (Clément, 26/12/2026, 22 h 50 : une image d'usage doit dire à quoi elle sert). Son écran vise la falaise : on zoome, on déclenche, et le tirage sort de l'écran.
 * Deux tirages posés, l'un à côté de l'autre ; le suivant prend la place du plus ancien.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.photo = async (zone) => {
	const viseur = zone.querySelector('.viseur'), vue = viseur.querySelector('.viseur__vue'), eclair = viseur.querySelector('.viseur__eclair'), zooms = [...viseur.querySelectorAll('[data-zoom]')], tirages = [...zone.querySelectorAll('.tirage')], calme = matchMedia('(prefers-reduced-motion: reduce)');
	let zoom = 1, rang = 0;
	const viser = (z) => { zoom = z; vue.style.setProperty('--zoom', z); zooms.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.zoom) === z)); };
	zooms.forEach((b) => b.addEventListener('click', () => viser(Number(b.dataset.zoom))));
	function declencher() {
		const t = tirages[rang % tirages.length], v = viseur.getBoundingClientRect();
		rang += 1;
		t.style.setProperty('--zoom', zoom);
		t.hidden = false;
		if (calme.matches) return;
		const r = t.getBoundingClientRect(), x = v.left + v.width / 2 - r.left - r.width / 2, y = v.top + v.height / 2 - r.top - r.height / 2;
		eclair.animate({ opacity: [1, 0] }, { duration: 420, easing: 'ease-out' });
		t.animate([{ translate: `${x}px ${y}px`, scale: v.width / r.width * .9, rotate: '0deg', opacity: 0 }, { opacity: 1, offset: .15 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 760, delay: 90, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'backwards' });
	}
	viseur.querySelector('.viseur__declic').addEventListener('click', declencher);
	return { vivre() {}, agir: declencher };
};
