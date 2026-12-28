/*
 * Une manette de jeu, branchée ou en Bluetooth : elle conduit OSC comme un clavier. Interrogée seulement quand elle est là et que l'écran se voit.
 *   const m = CabManette({ aller(dx, dy), entrer(), revenir(), menu(), suivant(pas), tourner(x, y, dt), pres(), branchee(oui, sorte) });
 *     sorte : croix (PlayStation), lettres (Xbox et les autres) ou inverse (Nintendo), pour écrire la bonne touche
 *   m.la ; m.lire(maintenant, dt)     à chaque image ; vrai si un geste vient de partir
 * Croix ou manche gauche : aller, puis il se répète. En bas : ouvrir ; à droite : revenir ; en haut ou Start : le menu ; à gauche : de près ; gâchettes : l'appareil suivant ; manche droit : tourner.
 */
window.CabManette = (gestes) => {
	const JEU = { 0: 'entrer', 1: 'revenir', 2: 'pres', 3: 'menu', 9: 'menu' }, avant = new Set();
	let sens = '', redit = 0;
	const prise = () => [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected && g.buttons.length > 9);
	const sorte = (id = '') => (/054c|sony|dualsense|dualshock|playstation/i.test(id) ? 'croix' : /057e|nintendo|joy-con|pro controller/i.test(id) ? 'inverse' : 'lettres');
	const dire = () => { const g = prise(); gestes.branchee(Boolean(g), sorte(g?.id)); };
	addEventListener('gamepadconnected', dire);
	addEventListener('gamepaddisconnected', dire);
	return {
		get la() { return Boolean(prise()); },
		lire(maintenant, dt) {
			const g = prise();
			if (!g) return false;
			let fait = false;
			const presse = (i) => Boolean(g.buttons[i]?.pressed), neuf = (i) => { const p = presse(i), n = p && !avant.has(i); if (p) avant.add(i); else avant.delete(i); return n; };
			const [x, y, rx = 0, ry = 0] = g.axes, fort = Math.max(Math.abs(x), Math.abs(y)) > .55, dx = presse(15) ? 1 : presse(14) ? -1 : fort && Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0, dy = dx ? 0 : presse(13) ? 1 : presse(12) ? -1 : fort ? Math.sign(y) : 0;
			const ici = dx || dy ? `${dx},${dy}` : '';
			/* Tenu, le geste attend un peu, puis se répète. */
			if (ici && (ici !== sens || maintenant > redit)) { redit = maintenant + (ici === sens ? 110 : 380); gestes.aller(dx, dy); fait = true; }
			sens = ici;
			for (const i in JEU) if (neuf(i)) { gestes[JEU[i]](); fait = true; }
			for (const [i, pas] of [[4, -1], [5, 1]]) if (neuf(i)) { gestes.suivant(pas); fait = true; }
			if (Math.hypot(rx, ry) > .18) { gestes.tourner(rx, ry, dt); fait = true; }
			return fait;
		},
	};
};
