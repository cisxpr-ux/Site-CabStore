/* La montre carrée : l'heure en grands chiffres, et une marée qui monte avec les secondes. Elle passe sur les chiffres, qui prennent alors l'encre ; à la fin de la minute elle redescend. */
(() => {
	const { pas, doux, fondu } = CabTrace;
	const deux = (n) => String(n).padStart(2, '0');
	function chiffres(c, l, d, couleur) {
		c.font = '500 57px "Funnel Display"';
		c.textAlign = 'center';
		c.fillStyle = couleur;
		c.fillText(deux(d.getHours()), l / 2, 47);
		c.fillText(deux(d.getMinutes()), l / 2, 92);
	}
	function vague(c, l, y, t, sens) {
		c.beginPath(); c.moveTo(-2, 102);
		for (let x = -2; x <= l + 3; x += 3) c.lineTo(x, y + 2.6 * Math.sin(x / l * 7 + t * 2.1 * sens) + 1.3 * Math.sin(x / l * 13 - t * 1.4 * sens));
		c.lineTo(l + 3, 102); c.closePath();
	}
	CabScenes.maree = { fixe: 0, monter: () => (c, l, t) => {
		const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, y = 84 - 66 * (pas(s, 0, 58) - doux(pas(s, 58, 60)));
		c.fillStyle = '#160d08'; c.fillRect(0, 0, l, 100);
		chiffres(c, l, d, '#fdf0d8');
		vague(c, l, y - 3.5, t + 2, -1); c.fillStyle = 'rgb(255 178 71 / .38)'; c.fill();
		vague(c, l, y, t, 1); c.fillStyle = fondu(c, 0, y, 0, 100, ['#ffb84d', '#f0703a', '#c43c26']); c.fill();
		c.save(); c.clip(); chiffres(c, l, d, '#2a1109'); c.restore();
	} };
})();
