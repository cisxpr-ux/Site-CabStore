/* La même page, en tablette et en téléphone : un cadre à la taille de l'écran, avec le brouillon dedans (livre.js le reconnaît et n'y ouvre pas le livre). */
const TAILLES = { tablette: [820, 1100], telephone: [390, 844] };
export default function () {
	let scene = null;
	function fermer() { scene?.remove(); scene = null; document.documentElement.style.overflow = ''; }
	return {
		get la() { return scene?.dataset.ecran ?? 'ordinateur'; }, fermer,
		montrer(quoi) {
			const haut = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); fermer();
			if (!TAILLES[quoi]) return;
			const [l, h] = TAILLES[quoi], cadre = Object.assign(document.createElement('iframe'), { src: location.href.split('#')[0], title: quoi === 'telephone' ? 'La page sur un téléphone' : 'La page sur une tablette' });
			scene = Object.assign(document.createElement('div'), { className: 'zones-ecran' }); scene.dataset.ecran = quoi; scene.append(cadre); document.body.append(scene); document.documentElement.style.overflow = 'hidden';
			const k = Math.min(1, (scene.clientHeight - 48) / h, (scene.clientWidth - 48) / l);
			Object.assign(cadre.style, { width: `${l}px`, height: `${h}px`, scale: k });
			cadre.addEventListener('load', () => { const f = cadre.contentWindow; f.scrollTo(0, haut * (f.document.documentElement.scrollHeight - h)); });
		},
	};
}
