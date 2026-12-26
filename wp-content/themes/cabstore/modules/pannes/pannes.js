/* L'index des pannes : on touche un appareil, ses pannes restent. */
document.querySelectorAll('[data-pannes]').forEach((boite) => {
	const boutons = boite.querySelectorAll('[data-appareil]');
	boutons.forEach((b) => b.addEventListener('click', () => {
		boutons.forEach((x) => x.setAttribute('aria-pressed', x === b));
		boite.querySelectorAll('[data-pour]').forEach((c) => { c.hidden = !c.dataset.pour.split(' ').includes(b.dataset.appareil); });
	}));
});
