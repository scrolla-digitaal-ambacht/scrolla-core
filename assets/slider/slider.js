/*!
 * scrolla core · slider
 * Alleen gedrag; het uiterlijk komt per site uit het ontwerp. Zie README.
 * Volgt vinger en muis 1 op 1, loopt uit en stopt op een kaart. Eindeloos zonder items in de DOM te verplaatsen.
 */
(function () {
	'use strict';

	var d = document;
	var w = window;
	var REDUCED = w.matchMedia('(prefers-reduced-motion: reduce)');

	function all(s, r) {
		return Array.prototype.slice.call((r || d).querySelectorAll(s));
	}
	function mod(a, n) {
		return ((a % n) + n) % n;
	}

	function start(root) {
		if (root.hasAttribute('data-s-klaar')) {
			return;
		}
		var track = root.querySelector('.elementor-loop-container') || root.querySelector(':scope > .e-con-inner') || root;
		if (track === root) {
			/* Container zonder binnenvak: zelf een rij maken, zodat het venster en de rij los van elkaar zijn. */
			track = d.createElement('div');
			while (root.firstChild) {
				track.appendChild(root.firstChild);
			}
			root.appendChild(track);
		}
		track.classList.add('s-rij');
		var echt = Array.prototype.slice.call(track.children).filter(function (i) { return i.nodeType === 1 && !/^(STYLE|SCRIPT|TEMPLATE)$/.test(i.tagName); });
		var n = echt.length;
		if (!n) {
			return;
		}
		root.setAttribute('data-s-klaar', '');
		root.setAttribute('role', 'group');
		root.setAttribute('aria-roledescription', 'carrousel');
		if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) {
			root.setAttribute('aria-label', 'Carrousel');
		}

		/* Knoppen en bolletjes: in de slider zelf of in dezelfde sectie. */
		var vak = root.closest('.s-vak') || root.closest('.e-con.e-parent') || root.parentElement;
		var vorige = all('.s-vorige', vak);
		var volgende = all('.s-volgende', vak);
		var stippen = all('.s-bolletjes', vak);
		var balken = all('.s-voortgang', vak);

		var items = echt.slice();
		var pos = [];
		var periode = 0;
		var zicht = 0;
		var max = 0;
		var loop = false;
		var vast = false;
		var x = 0;
		var v = 0;
		var doel = 0;
		var actief = -1;
		var raf = 0;

		function kopieen(aantal) {
			while (items.length > n * aantal) {
				items.pop().remove();
			}
			while (items.length < n * aantal) {
				echt.forEach(function (e) {
					var k = e.cloneNode(true);
					k.setAttribute('data-s-kopie', '');
					k.setAttribute('aria-hidden', 'true');
					k.setAttribute('inert', '');
					all('[id]', k).forEach(function (q) { q.removeAttribute('id'); });
					track.appendChild(k);
					items.push(k);
				});
			}
		}

		function meet() {
			items.forEach(function (i) { i.style.translate = ''; });
			track.style.translate = '';
			var rij = track.getBoundingClientRect();
			var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
			zicht = rij.width;
			pos = echt.map(function (i) { return i.getBoundingClientRect().left - rij.left; });
			var nul = pos[0];
			pos = pos.map(function (p) { return p - nul; });
			var laatste = echt[n - 1].getBoundingClientRect();
			var lengte = laatste.right - rij.left - nul;
			vast = lengte <= zicht + 1;
			loop = !vast && n > 1 && !root.classList.contains('s-geen-loop');
			periode = lengte + gap;
			max = Math.max(0, lengte - zicht);
			/* Genoeg om venster plus één kaart aan beide kanten te vullen. */
			kopieen(loop ? Math.max(2, Math.ceil((zicht * 2) / periode) + 1) : 1);
			root.classList.toggle('s-vast', vast);
			var a = Math.max(0, actief);
			x = doel = vast ? 0 : (loop ? pos[a] : Math.min(pos[a], max));
			v = 0;
			teken();
		}

		function teken() {
			if (loop) {
				/* Elk item schuift hele rondes op, zodat links en rechts altijd een kaart staat. */
				var ronde = periode * (items.length / n);
				items.forEach(function (i, k) {
					var p = pos[k % n] + Math.floor(k / n) * periode;
					var s = Math.floor((x + ronde / 2 + zicht / 2 - p) / ronde) * ronde;
					var t = s ? s.toFixed(2) + 'px' : '';
					if (i.style.translate !== t) {
						i.style.translate = t;
					}
				});
			}
			track.style.translate = (-x).toFixed(2) + 'px';
			var a = dichtst(x).i;
			if (a !== actief) {
				actief = a;
				toon();
			}
			balken.forEach(function (b) { b.style.setProperty('--s-p', loop ? (mod(x, periode) / periode).toFixed(4) : (max ? Math.min(1, Math.max(0, x / max)).toFixed(4) : 1)); });
		}

		/* Kaart waar hij op stopt, het dichtst bij p. */
		function dichtst(p) {
			var beste = { i: 0, x: 0, d: Infinity };
			pos.forEach(function (q, i) {
				var kand = loop ? q + Math.round((p - q) / periode) * periode : Math.min(q, max);
				var a = Math.abs(kand - p);
				if (a < beste.d - 0.5) {
					beste = { i: i, x: kand, d: a };
				}
			});
			return beste;
		}

		function toon() {
			echt.forEach(function (e, i) { e.classList.toggle('is-actief', i === actief); });
			stippen.forEach(function (s) {
				all('button', s).forEach(function (b, i) {
					b.classList.toggle('is-actief', i === actief);
					if (i === actief) { b.setAttribute('aria-current', 'true'); } else { b.removeAttribute('aria-current'); }
				});
			});
		}
		function randen() {
			var begin = vast || (!loop && doel <= 0.5);
			var eind = vast || (!loop && doel >= max - 0.5);
			vorige.forEach(function (b) { b.classList.toggle('is-uit', begin); b.setAttribute('aria-disabled', begin ? 'true' : 'false'); });
			volgende.forEach(function (b) { b.classList.toggle('is-uit', eind); b.setAttribute('aria-disabled', eind ? 'true' : 'false'); });
		}

		/* Veer zonder doorslingeren: neemt de snelheid van de vinger mee en komt rustig tot stilstand. */
		function naar(t, snelheid) {
			doel = t;
			randen();
			cancelAnimationFrame(raf);
			if (REDUCED.matches) {
				x = doel;
				v = 0;
				teken();
				return;
			}
			v = snelheid || 0;
			var vorig = 0;
			var K = 9;
			raf = requestAnimationFrame(function stap(nu) {
				var dt = Math.min(0.032, vorig ? (nu - vorig) / 1000 : 0.016);
				vorig = nu;
				var a = x - doel;
				var b = v + K * a;
				var e = Math.exp(-K * dt);
				x = doel + (a + b * dt) * e;
				v = (v - K * b * dt) * e;
				if (Math.abs(x - doel) < 0.3 && Math.abs(v) < 8) {
					x = doel;
					v = 0;
					if (loop) {
						x = doel = mod(x, periode);
					}
					teken();
					return;
				}
				teken();
				raf = requestAnimationFrame(stap);
			});
		}
		function stapje(r) {
			if (vast) {
				return;
			}
			var nu = dichtst(doel);
			if (loop) {
				var i = nu.i + r;
				naar(nu.x + (pos[mod(i, n)] + Math.floor(i / n) * periode) - pos[nu.i], v);
			} else {
				var rij = pos.map(function (p) { return Math.min(p, max); }).filter(function (p) { return r > 0 ? p > doel + 1 : p < doel - 1; });
				if (rij.length) {
					naar(r > 0 ? rij[0] : rij[rij.length - 1], v);
				}
			}
		}
		function naarKaart(i) {
			naar(loop ? pos[i] + Math.round((doel - pos[i]) / periode) * periode : Math.min(pos[i], max), v);
		}

		/* ---------- slepen, met muis en vinger hetzelfde ---------- */

		var greep = null;
		var klikWeg = false;
		root.addEventListener('pointerdown', function (e) {
			if (vast || !e.isPrimary || e.button !== 0 || e.target.closest('input,textarea,select,.s-vorige,.s-volgende,.s-bolletjes')) {
				return;
			}
			klikWeg = false;
			greep = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: x, sleept: false, reeks: [[e.timeStamp, e.clientX]] };
		});
		w.addEventListener('pointermove', function (e) {
			if (!greep || e.pointerId !== greep.id) {
				return;
			}
			var dx = e.clientX - greep.sx;
			if (!greep.sleept) {
				if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(e.clientY - greep.sy)) {
					return;
				}
				greep.sleept = true;
				cancelAnimationFrame(raf);
				greep.x = x;
				greep.sx = e.clientX;
				dx = 0;
				root.classList.add('is-sleept');
				try { root.setPointerCapture(greep.id); } catch (err) {}
			}
			greep.reeks.push([e.timeStamp, e.clientX]);
			while (greep.reeks.length > 2 && e.timeStamp - greep.reeks[0][0] > 100) {
				greep.reeks.shift();
			}
			x = greep.x - dx;
			if (!loop) {
				x = x < 0 ? x * 0.3 : (x > max ? max + (x - max) * 0.3 : x);
			}
			teken();
		}, { passive: true });
		function los(e) {
			if (!greep || e.pointerId !== greep.id) {
				return;
			}
			var g = greep;
			greep = null;
			if (!g.sleept) {
				return;
			}
			klikWeg = true;
			setTimeout(function () { klikWeg = false; }, 60);
			root.classList.remove('is-sleept');
			var a = g.reeks[0];
			var b = g.reeks[g.reeks.length - 1];
			var s = e.timeStamp - b[0] < 80 && b[0] > a[0] ? -(b[1] - a[1]) / ((b[0] - a[0]) / 1000) : 0;
			s = Math.max(-4000, Math.min(4000, s));
			var plek = dichtst(x + s * 0.16);
			/* Een korte, duidelijke veeg gaat altijd minstens één kaart verder. */
			var begin = dichtst(g.x);
			if (Math.abs(s) > 250 && Math.abs(plek.x - begin.x) < 1) {
				doel = begin.x;
				v = s;
				stapje(s > 0 ? 1 : -1);
				return;
			}
			naar(plek.x, s);
		}
		w.addEventListener('pointerup', los);
		w.addEventListener('pointercancel', los);
		root.addEventListener('click', function (e) {
			if (klikWeg) {
				e.preventDefault();
				e.stopPropagation();
				klikWeg = false;
			}
		}, true);
		root.addEventListener('dragstart', function (e) { e.preventDefault(); });

		/* Trackpad opzij. */
		var wiel = 0;
		root.addEventListener('wheel', function (e) {
			if (vast || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) {
				return;
			}
			e.preventDefault();
			cancelAnimationFrame(raf);
			x += e.deltaX;
			if (!loop) {
				x = Math.min(max, Math.max(0, x));
			}
			teken();
			clearTimeout(wiel);
			wiel = setTimeout(function () { naar(dichtst(x).x, 0); }, 110);
		}, { passive: false });

		/* ---------- knoppen, bolletjes, toetsenbord ---------- */

		function knop(el, r, naam) {
			var b = el.matches('a,button') ? el : el.querySelector('a,button') || el;
			if (!b.matches('button')) {
				b.setAttribute('role', 'button');
				b.setAttribute('tabindex', '0');
			}
			if (!b.textContent.trim() && !b.hasAttribute('aria-label')) {
				b.setAttribute('aria-label', naam);
			}
			b.addEventListener('click', function (e) { e.preventDefault(); stapje(r); });
			if (!b.matches('button')) {
				b.addEventListener('keydown', function (e) {
					if (e.key === ' ' || (e.key === 'Enter' && !b.hasAttribute('href'))) { e.preventDefault(); stapje(r); }
				});
			}
		}
		vorige.forEach(function (b) { knop(b, -1, 'Vorige'); });
		volgende.forEach(function (b) { knop(b, 1, 'Volgende'); });
		stippen.forEach(function (s) {
			s.textContent = '';
			echt.forEach(function (e, i) {
				var b = d.createElement('button');
				b.type = 'button';
				b.setAttribute('aria-label', 'Ga naar ' + (i + 1) + ' van ' + n);
				b.addEventListener('click', function () { naarKaart(i); });
				s.appendChild(b);
			});
		});
		root.addEventListener('keydown', function (e) {
			if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('input,textarea,select')) {
				e.preventDefault();
				stapje(e.key === 'ArrowRight' ? 1 : -1);
			}
		});
		root.addEventListener('focusin', function (e) {
			root.scrollLeft = 0;
			var i = echt.findIndex(function (k) { return k.contains(e.target); });
			if (i < 0 || greep || !e.target.matches(':focus-visible')) {
				return;
			}
			var r = echt[i].getBoundingClientRect();
			var k = root.getBoundingClientRect();
			if (r.left < k.left - 1 || r.right > k.right + 1) {
				naarKaart(i);
			}
		});

		/* Afbeeldingen op tijd laden: opzij van het venster ziet de browser ze anders te laat. */
		new IntersectionObserver(function (es, io) {
			if (es.some(function (e) { return e.isIntersecting; })) {
				io.disconnect();
				all('img[loading="lazy"]', track).forEach(function (i) { i.loading = 'eager'; });
			}
		}, { rootMargin: '600px 0px' }).observe(root);

		var breed = 0;
		new ResizeObserver(function () {
			if (Math.abs(root.clientWidth - breed) > 0.5) {
				breed = root.clientWidth;
				cancelAnimationFrame(raf);
				meet();
				randen();
			}
		}).observe(root);
		breed = root.clientWidth;
		meet();
		randen();
		toon();
	}

	function init() {
		all('.s-slider').forEach(start);
	}
	if (d.readyState === 'loading') {
		d.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
