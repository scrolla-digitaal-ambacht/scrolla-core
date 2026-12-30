<?php
/**
 * Module Slider: eigen slider voor elke site. Core regelt alleen het gedrag, het uiterlijk komt uit het ontwerp.
 * Gebruik: klasse s-slider op een container of loop grid. Zie README voor knoppen, bolletjes en instellingen.
 * Het script laadt alleen op pagina's waar een slider staat.
 */

defined( 'ABSPATH' ) || exit;

class Scrolla_Slider {

	public function __construct() {
		add_action( 'wp_head', [ $this, 'css' ], 5 );
		add_action( 'wp_footer', [ $this, 'script' ], 20 );
	}

	/** In de Elementor-editor blijft de rij stil staan en gewoon te bewerken. */
	private function editor(): bool {
		return isset( $_GET['elementor-preview'] ); // phpcs:ignore WordPress.Security.NonceVerification
	}

	public function css(): void {
		$rij = ':is(.s-slider .elementor-loop-container,.s-slider>.e-con-inner,.s-slider>.s-rij)';
		echo '<style id="scrolla-slider">'
			. '.s-slider{--s-per:3;--s-gap:24px;touch-action:pan-y;-webkit-user-select:none;user-select:none}.s-slider:not(.s-open){overflow:clip!important}.s-slider.s-open{overflow:visible!important}'
			. '.s-slider:not(.s-vast){cursor:grab}.s-slider.is-sleept,.s-slider.is-sleept *{cursor:grabbing!important}'
			. $rij . '{display:flex!important;flex-flow:row nowrap!important;gap:var(--s-gap)!important;width:100%;max-width:none;align-items:stretch;will-change:translate}' // phpcs:ignore WordPress.Security.EscapeOutput
			. $rij . '>*{flex:0 0 calc((100% - (var(--s-per) - 1)*var(--s-gap))/var(--s-per))!important;width:auto;max-width:none;margin:0;min-width:0}' // phpcs:ignore WordPress.Security.EscapeOutput
			. '.s-slider :is(img,a){-webkit-user-drag:none}.is-uit{opacity:.35;pointer-events:none}'
			. '@media(max-width:1024px){.s-slider{--s-per:2.2}}@media(max-width:767px){.s-slider{--s-per:1.15;--s-gap:16px}}'
			. "</style>\n";
	}

	public function script(): void {
		if ( $this->editor() ) {
			return;
		}
		$f = 'assets/slider/slider.js';
		$u = SCROLLA_CORE_URL . $f . '?v=' . SCROLLA_CORE_VERSION . '.' . filemtime( SCROLLA_CORE_DIR . $f );
		echo '<script>document.querySelector(".s-slider")&&(function(s){s.src=' . wp_json_encode( $u, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG ) . ';document.head.appendChild(s)})(document.createElement("script"))</script>' . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput
	}
}

new Scrolla_Slider();
