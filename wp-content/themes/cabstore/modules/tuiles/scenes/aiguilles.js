/* La montre ronde : un cadran ivoire à l'heure vraie du visiteur, sa trotteuse qui glisse, et un petit cadran des secondes en rouage. */
(() => {
	const { rond } = CabTrace;
	const ENCRE = '#2b1c12', LAITON = '#b98132', CORAIL = '#e2512f', TOUR = Math.PI * 2;
	function aiguille(c, angle, long, queue, large, couleur) {
		c.save(); c.rotate(angle);
		c.lineCap = 'round'; c.lineWidth = large; c.strokeStyle = couleur;
		c.beginPath(); c.moveTo(0, queue); c.lineTo(0, -long); c.stroke();
		c.restore();
	}
	/* Un rouage qui tourne sous les aiguilles : douze dents, cinq bras. */
	function rouage(c, x, y, r, angle) {
		c.save(); c.translate(x, y); c.rotate(angle);
		c.strokeStyle = c.fillStyle = LAITON;
		for (let i = 0; i < 12; i++) { c.rotate(TOUR / 12); c.fillRect(-1.5, -r - 2.4, 3, 4); }
		c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
		c.lineWidth = 1.7;
		for (let i = 0; i < 5; i++) { c.rotate(TOUR / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.stroke(); }
		c.restore();
		rond(c, x, y, 2.6, LAITON);
	}
	CabScenes.aiguilles = { fixe: 0, monter: () => (c) => {
		const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
		rond(c, 50, 50, 51, '#f6ecd6');
		c.lineWidth = 1.2; c.strokeStyle = '#dcc79f'; c.beginPath(); c.arc(50, 50, 46.5, 0, 7); c.stroke();
		rouage(c, 50, 69, 9, s / 60 * TOUR);
		c.translate(50, 50);
		for (let i = 0; i < 12; i++) aiguille(c, i * TOUR / 12, 42, i % 3 ? -38 : -34, i % 3 ? 2 : 3.4, i % 3 ? LAITON : ENCRE);
		aiguille(c, h * TOUR / 12, 22, 0, 6, ENCRE);
		aiguille(c, m * TOUR / 60, 34, 0, 4.2, ENCRE);
		aiguille(c, s * TOUR / 60, 38, 10, 1.9, CORAIL);
		rond(c, 0, 0, 4, CORAIL);
		rond(c, 0, 0, 1.5, '#f6ecd6');
	} };
})();
