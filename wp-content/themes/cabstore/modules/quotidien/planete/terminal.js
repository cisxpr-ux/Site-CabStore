/*
 * Le terminal de la planète (Clément, 26/12/2026, 21 h 06 : « genre su@SEA, […] une commande start dans un petit prompt, et le Rubik's Cube il se matérialise »).
 *   const t = CabTerminal(form, planete) ; t.reveiller()     la première fois qu'on voit la planète, SEA tape sa commande elle-même ; t.dire()     à chaque image : qui conduit
 * On peut écrire à sa place : start, stop, saute, mêle, résous, qui, aide. Les deux flèches conduisent le cube, au doigt aussi ; laissé tranquille, SEA le reprend.
 */
window.CabTerminal = (form, planete) => {
	const champ = form.elements.commande, pause = (ms) => new Promise((f) => { setTimeout(f, ms); });
	let tape = false, touche = false, dit = '', jusqu = 0;
	/* Une réponse tient sur la même ligne, à la place de la commande. */
	const repondre = (mot) => { champ.placeholder = dit = mot; jusqu = performance.now() + 2600; };
	const demarrer = () => { planete.lancer(); return 'SEA joue'; };
	const COMMANDES = {
		start: demarrer, stop: () => { planete.ranger(); return 'arrêtée'; },
		saute: () => { planete.sauter(); return 'hop'; }, resous: () => { planete.sauter(); return 'résolu'; }, mele: () => { planete.cube.melanger(8); return 'mélangé'; },
		qui: () => 'je suis SEA', aide: () => 'start saute',
	};
	function lancer(ligne) {
		const mot = ligne.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/\s+/)[0];
		champ.value = '';
		if (!mot) return;
		const faire = Object.hasOwn(COMMANDES, mot) ? COMMANDES[mot] : null;
		repondre(faire ? faire() : 'dis : aide');
	}
	form.addEventListener('submit', (e) => { e.preventDefault(); lancer(champ.value); });
	champ.addEventListener('focus', () => { touche = true; if (tape) champ.value = ''; tape = false; });
	form.querySelectorAll('[data-va]').forEach((b) => {
		const va = (x) => { if (x && !planete.la) demarrer(); planete.piloter(x, 0); };
		b.addEventListener('pointerdown', (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); va(Number(b.dataset.va)); });
		for (const quoi of ['pointerup', 'pointercancel']) b.addEventListener(quoi, () => va(0));
		/* Au clavier : un pas par appui. */
		b.addEventListener('click', (e) => { if (e.detail) return; va(Number(b.dataset.va)); va(0); });
	});
	return {
		async reveiller() {
			if (tape || touche || planete.la) return;
			tape = true;
			await pause(700);
			for (const lettre of 'start cube') { if (!tape) return; champ.value += lettre; await pause(60 + Math.random() * 70); }
			await pause(420);
			if (!tape) return;
			tape = false;
			lancer(champ.value);
		},
		dire() {
			if (!planete.la || performance.now() < jusqu) return;
			const mot = planete.mene === 'sea' ? 'SEA joue' : 'à toi';
			if (mot !== dit) champ.placeholder = dit = mot;
		},
	};
};
