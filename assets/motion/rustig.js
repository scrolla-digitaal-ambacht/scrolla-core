/*!
 * scrolla core · animaties, rustige stand
 * Zonder bibliotheek. Alles één keer, bij binnenkomst, subtiel in maat: 16px, 700ms, 80ms na elkaar.
 * Wat bij het laden al in beeld staat, blijft gewoon staan: geen flits en geen invloed op de laadtijd.
 * Gebruikt translate en scale (niet transform), zodat eigen hovers en Elementor-posities blijven werken.
 */
(function () {
	'use strict';

	var d = document;
	var w = window;
	if (w.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in w) || !Element.prototype.animate) {
		return;
	}

	var cfg = w.scrollaMotion || {};
	var EASE = 'cubic-bezier(.22,1,.36,1)';
	var DUUR = 700;
	var STAP = 80;
	var SKIP = '.m-none,.swiper,.s-slider,.elementor-location-header,.elementor-location-footer,.elementor-location-popup,[data-elementor-type="popup"],.e-off-canvas,.elementor-invisible,.m-marquee';
	var INHOUD = '[data-elementor-type^="wp-"],[data-elementor-type^="single"],[data-elementor-type="archive"],[data-elementor-type="search-results"],[data-elementor-type="error-404"]';
	var WIDGETS = ['heading', 'text-editor', 'button', 'image', 'icon-box', 'image-box', 'icon-list', 'form', 'counter', 'testimonial', 'video', 'blockquote'].map(function (n) {
		return '.elementor-widget-' + n;
	}).join(',');
	var gedaan = new WeakSet();
	var soort = new WeakMap();

	function all(s, r) {
		return Array.prototype.slice.call((r || d).querySelectorAll(s));
	}

	/* ---------- wat krijgt een animatie ---------- */

	function isKaart(el) {
		var cs = getComputedStyle(el);
		return el.offsetWidth < w.innerWidth * 0.7 && ((cs.backgroundColor !== 'transparent' && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0);
	}
	function kies(el, s) {
		if (gedaan.has(el) || el.closest(SKIP) || (el.parentElement && el.parentElement.closest('[data-m-deel]'))) {
			return null;
		}
		gedaan.add(el);
		el.setAttribute('data-m-deel', '');
		return { el: el, s: s };
	}

	var lijst = [];
	function zet(el, s) {
		var k = kies(el, s);
		if (k) {
			lijst.push(k);
		}
	}

	all('.m-count').forEach(function (el) { if (!el.closest('.m-none')) { zet(el, 'tel'); } });
	all('.m-lijn').forEach(function (el) { zet(el, 'lijn'); });
	all('.m-clip').forEach(function (el) { zet(el, 'beeld'); });
	all('.m-stagger,.m-steps').forEach(function (g) {
		var items = all('.e-loop-item', g);
		(items.length ? items : Array.prototype.slice.call((g.querySelector(':scope > .e-con-inner') || g).children)).forEach(function (i) { zet(i, 'op'); });
	});
	all('.m-split,.m-chars').forEach(function (el) { zet(el, 'kop'); });
	all('.m-up').forEach(function (el) { zet(el, 'op'); });

	if (cfg.auto !== false) {
		all(INHOUD).forEach(function (doc) {
			all('.e-loop-item,.e-n-accordion-item', doc).forEach(function (el) { zet(el, 'op'); });
			all('.e-con.e-child', doc).forEach(function (el) { if (isKaart(el)) { zet(el, 'op'); } });
			all(WIDGETS, doc).forEach(function (el) {
				if (el.classList.contains('elementor-widget-heading')) {
					var t = el.querySelector('.elementor-heading-title');
					zet(el, t && /^H[12]$/.test(t.tagName) ? 'kop' : 'op');
				} else if (el.classList.contains('elementor-widget-image')) {
					var im = el.querySelector('img');
					var r = el.getBoundingClientRect();
					var svg = im && /\.svg(\?|$)/i.test(im.currentSrc || im.src);
					zet(el, im && !svg && r.width >= 220 && r.height >= 160 ? 'beeld' : 'op');
				} else {
					zet(el, 'op');
				}
			});
		});
	}

	/* ---------- bewegen ---------- */

	function anim(el, van, ms, wacht) {
		van.offset = 0;
		return el.animate([van], { duration: ms, delay: wacht || 0, easing: EASE, fill: 'backwards' });
	}

	function toon(el, wacht) {
		if (!el.classList.contains('m-wacht')) {
			return;
		}
		var s = soort.get(el);
		el.classList.remove('m-wacht');
		if (s === 'kop') {
			/* Ruim buiten het vak eindigen: staarten van letters worden nooit afgesneden. */
			el.animate([
				{ opacity: 0, translate: '0 .35em', clipPath: 'inset(-.2em -1em 100% -1em)' },
				{ opacity: 1, translate: '0 0', clipPath: 'inset(-.2em -1em -.4em -1em)' }
			], { duration: DUUR + 100, delay: wacht, easing: EASE, fill: 'backwards' });
		} else if (s === 'beeld') {
			var im = el.querySelector('img,video');
			var rond = im ? getComputedStyle(im).borderRadius : '0px';
			el.animate([
				{ opacity: 0, clipPath: 'inset(8% 8% 8% 8% round ' + (rond || '0px') + ')' },
				{ opacity: 1, clipPath: 'inset(0% 0% 0% 0% round ' + (rond || '0px') + ')' }
			], { duration: DUUR + 200, delay: wacht, easing: EASE, fill: 'backwards' });
			if (im) {
				anim(im, { scale: '1.05' }, DUUR + 400, wacht);
			}
		} else if (s === 'lijn') {
			el.style.transformOrigin = '0 0';
			anim(el, { scale: el.offsetWidth >= el.offsetHeight ? '0 1' : '1 0' }, 1100, wacht);
		} else {
			anim(el, { opacity: 0, translate: '0 16px' }, DUUR, wacht);
			if (s === 'tel') {
				tel(el, wacht);
			}
		}
	}

	/* Cijfers tellen op; schrijfwijze (1.200, 4,8, 01, 95%) blijft gelijk. */
	function tel(el, wacht) {
		var lezer = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
		var n;
		var delen = [];
		while ((n = lezer.nextNode())) {
			if (/\d/.test(n.nodeValue)) {
				delen.push({ n: n, t: n.nodeValue });
			}
		}
		if (!delen.length) {
			return;
		}
		function schrijf(p) {
			delen.forEach(function (x) {
				x.n.nodeValue = p >= 1 ? x.t : x.t.replace(/\d+(?:\.\d{3})+(?!\d)|\d+(?:[.,]\d+)?/g, function (m) {
					if (/^\d{1,3}(\.\d{3})+$/.test(m)) {
						return String(Math.round(parseInt(m.replace(/\./g, ''), 10) * p)).replace(/\B(?=(\d{3})+$)/g, '.');
					}
					var komma = m.indexOf(',') > -1;
					var dec = (m.split(/[.,]/)[1] || '').length;
					var v = (parseFloat(m.replace(',', '.')) * p).toFixed(dec);
					return dec ? (komma ? v.replace('.', ',') : v) : (m.charAt(0) === '0' ? v.padStart(m.length, '0') : v);
				});
			});
		}
		var start = null;
		schrijf(0);
		requestAnimationFrame(function stap(t) {
			start = start === null ? t + wacht : start;
			var p = Math.min(1, Math.max(0, (t - start) / 1400));
			schrijf(1 - Math.pow(1 - p, 3));
			if (p < 1) {
				requestAnimationFrame(stap);
			}
		});
	}

	/* ---------- starten zodra iets in beeld komt ---------- */

	/* Eerst alles meten, dan pas schrijven. Alleen wat onder de vouw staat, wacht op zijn beurt. */
	var vouw = w.innerHeight;
	lijst.forEach(function (k) {
		k.top = k.el.getBoundingClientRect().top;
		k.vast = getComputedStyle(k.el).position === 'fixed';
	});
	var io = new IntersectionObserver(function (es) {
		var rij = new Map();
		es.filter(function (e) { return e.isIntersecting; }).forEach(function (e) {
			var ouder = e.target.parentElement;
			var i = rij.get(ouder) || 0;
			rij.set(ouder, i + 1);
			io.unobserve(e.target);
			toon(e.target, Math.min(i, 5) * STAP);
		});
	}, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
	lijst.forEach(function (k) {
		if (k.vast || k.top < vouw) {
			return;
		}
		soort.set(k.el, k.s);
		k.el.classList.add('m-wacht');
		io.observe(k.el);
	});

	/* Met het toetsenbord bereikt: meteen zichtbaar. */
	d.addEventListener('focusin', function (e) {
		var el = e.target.closest ? e.target.closest('.m-wacht') : null;
		if (el) {
			io.unobserve(el);
			el.classList.remove('m-wacht');
		}
	});

	/* ---------- doorlopende rij (m-marquee) ---------- */

	all('.m-marquee').forEach(function (el) {
		var bron = el.querySelector('.elementor-loop-container') || el.querySelector(':scope > .e-con-inner') || el;
		var items = Array.prototype.slice.call(bron.children);
		if (!items.length || el.closest('.m-none')) {
			return;
		}
		var cs = getComputedStyle(bron);
		var spoor = d.createElement('div');
		spoor.className = 'm-spoor';
		spoor.style.gap = cs.columnGap === 'normal' ? '0px' : cs.columnGap;
		items.forEach(function (i) { spoor.appendChild(i); });
		bron.appendChild(spoor);
		el.classList.add('m-mq');
		bron.classList.add('m-mq-bron');
		var loop = null;
		var zicht = false;
		var stil = false;
		function stand() {
			if (loop) {
				loop[zicht && !stil ? 'play' : 'pause']();
			}
		}
		function bouw() {
			all(':scope > [data-m-kopie]', spoor).forEach(function (k) { k.remove(); });
			var eerste = items[0].getBoundingClientRect().left;
			function kopie() {
				items.forEach(function (i) {
					var k = i.cloneNode(true);
					k.setAttribute('data-m-kopie', '');
					k.setAttribute('aria-hidden', 'true');
					k.setAttribute('inert', '');
					all('[id]', k).forEach(function (x) { x.removeAttribute('id'); });
					spoor.appendChild(k);
				});
			}
			kopie();
			var periode = spoor.children[items.length].getBoundingClientRect().left - eerste;
			if (periode <= 0) {
				return;
			}
			for (var n = 1; n < 12 && n * periode < bron.clientWidth; n++) {
				kopie();
			}
			if (loop) {
				loop.cancel();
			}
			loop = spoor.animate([{ translate: '0 0' }, { translate: -periode + 'px 0' }], { duration: periode / (parseFloat(el.getAttribute('data-speed')) || 40) * 1000, iterations: Infinity });
			stand();
		}
		var breed = 0;
		new ResizeObserver(function () {
			if (Math.abs(bron.clientWidth - breed) > 1) {
				breed = bron.clientWidth;
				bouw();
			}
		}).observe(bron);
		w.addEventListener('load', bouw);
		new IntersectionObserver(function (es) { zicht = es[es.length - 1].isIntersecting; stand(); }).observe(el);
		el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { stil = true; stand(); } });
		el.addEventListener('pointerleave', function () { stil = false; stand(); });
		el.addEventListener('focusin', function () { stil = true; stand(); });
		el.addEventListener('focusout', function () { stil = false; stand(); });
	});

	/* ---------- lichte parallax op foto's (m-parallax), maximaal 3% ---------- */

	var par = w.innerWidth >= 1025 ? all('.m-parallax').map(function (el) { return { el: el, im: el.querySelector('img,video') }; }).filter(function (p) { return p.im && !p.el.closest('.m-none'); }) : [];
	if (par.length) {
		par.forEach(function (p) { p.el.classList.add('m-kader'); p.im.style.scale = '1.06'; });
		var bezig = false;
		var schuif = function () {
			bezig = false;
			var h = w.innerHeight;
			par.map(function (p) { return p.el.getBoundingClientRect(); }).forEach(function (r, i) {
				if (r.bottom > 0 && r.top < h) {
					par[i].im.style.translate = '0 ' + ((r.top + r.height / 2 - h / 2) / (h / 2 + r.height / 2) * -3).toFixed(2) + '%';
				}
			});
		};
		w.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(schuif); } }, { passive: true });
		schuif();
	}
})();
