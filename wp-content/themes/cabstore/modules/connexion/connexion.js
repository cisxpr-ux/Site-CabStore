/* Les gestes des champs : lire son mot de passe, une date qui pose ses barres, un code qui part au sixième chiffre. Sert la page de connexion et Mon compte. */
document.addEventListener('click', (e) => {
	const oeil = e.target.closest('[data-oeil]');
	if (!oeil) return;
	const champ = oeil.parentElement.querySelector('input');
	const lire = champ.type === 'password';
	champ.type = lire ? 'text' : 'password';
	oeil.setAttribute('aria-pressed', lire);
	oeil.setAttribute('aria-label', lire ? 'Cacher le mot de passe' : 'Montrer le mot de passe');
});

document.addEventListener('input', (e) => {
	const champ = e.target;
	if (champ.matches('[data-date]') && !e.inputType?.startsWith('delete')) {
		/* « 3/7/90 » se comprend aussi : un chiffre suivi d'une barre prend son zéro. */
		const chiffres = champ.value.replace(/[^\d/]/g, '').replace(/^(\d)\//, '0$1/').replace(/^(\d\d)\/?(\d)\//, '$1/0$2/').replace(/\//g, '');
		const [, j, m, a] = chiffres.match(/^(\d{0,2})(\d{0,2})(\d{0,4})/);
		champ.value = j + (j.length === 2 ? '/' : '') + m + (m.length === 2 ? '/' : '') + a;
	}
	if (champ.matches('[data-code]')) {
		const chiffres = champ.value.replace(/\D/g, '').slice(0, 6);
		champ.value = chiffres.replace(/^(\d{3})(\d)/, '$1 $2');
		if (chiffres.length === 6) champ.form.requestSubmit();
	}
});

/* Un envoi à la fois : le deuxième toucher ne compte pas. */
document.addEventListener('submit', (e) => {
	if (!e.target.closest('.connexion')) return;
	if (e.target.dataset.parti) e.preventDefault();
	e.target.dataset.parti = '1';
});
window.addEventListener('pageshow', () => document.querySelectorAll('[data-parti]').forEach((f) => delete f.dataset.parti));
document.querySelector('.connexion [data-code], .connexion [name=mdp]')?.focus();
