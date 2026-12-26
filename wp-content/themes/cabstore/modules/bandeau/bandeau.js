/* Un toucher arrête le bandeau, un autre le relance. */
document.querySelector('.bandeau')?.addEventListener('click', (e) => {
	const bandeau = e.currentTarget;
	bandeau.setAttribute('aria-pressed', bandeau.getAttribute('aria-pressed') !== 'true');
});
