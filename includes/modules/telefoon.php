<?php
/**
 * Module Telefoon: telefoonvelden in Elementor-formulieren accepteren ook spaties.
 *
 * Elementor Pro keurt op de server alleen cijfers en ()#&+*-=. goed. Wie "06 12 34 56 78" invult, krijgt dan
 * alleen een algemene foutmelding. Wij nemen de controle van dit veldtype over: spaties mogen, en er moeten
 * minstens 8 cijfers in staan. Het nummer komt binnen zoals de bezoeker het typte.
 */

defined( 'ABSPATH' ) || exit;

class Scrolla_Telefoon {

	const HOOK = 'elementor_pro/forms/validation/tel';

	public function __construct() {
		add_action( self::HOOK, [ $this, 'controle' ], 1, 3 );
		add_filter( 'elementor/widget/render_content', [ $this, 'patroon' ], 20, 2 );
	}

	public static function geldig( string $nr ): bool {
		return 1 === preg_match( '/^[0-9()#&+*=.\/\s-]+$/u', $nr ) && strlen( (string) preg_replace( '/\D/', '', $nr ) ) >= 8;
	}

	/** Draait vóór de controle van Elementor en haalt die voor dit verzoek weg. */
	public function controle( $field, $record, $ajax_handler ): void {
		global $wp_filter;
		foreach ( $wp_filter[ self::HOOK ]->callbacks ?? [] as $prio => $lijst ) {
			foreach ( $lijst as $cb ) {
				$f = $cb['function'];
				if ( is_array( $f ) && is_object( $f[0] ) && 'ElementorPro\Modules\Forms\Fields\Tel' === get_class( $f[0] ) ) {
					remove_action( self::HOOK, $f, $prio );
				}
			}
		}
		$nr = trim( (string) ( $field['value'] ?? '' ) );
		if ( '' !== $nr && ! self::geldig( $nr ) ) {
			$ajax_handler->add_error( $field['id'], 'Vul een geldig telefoonnummer in.' );
		}
	}

	/** Het pattern in de HTML laat geen spaties toe. Haakjes escapen: browsers lezen het met de v-vlag en negeren het anders. */
	public function patroon( $html, $widget ) {
		if ( ! is_object( $widget ) || 'form' !== $widget->get_name() || false === strpos( (string) $html, 'type="tel"' ) ) {
			return $html;
		}
		return preg_replace_callback(
			'/<input\b[^>]*\btype="tel"[^>]*>/i',
			fn( $m ) => preg_replace( '/\spattern="[^"]*"/i', ' pattern="[0-9\(\)#&amp;+*=.\/\s\-]+"', $m[0] ),
			(string) $html
		);
	}
}

new Scrolla_Telefoon();
