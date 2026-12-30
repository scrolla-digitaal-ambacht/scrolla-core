<?php
/**
 * Rank Math: tabellen aanwezig houden.
 *
 * Staat een module aan zonder dat zijn databasetabellen bestaan (module via een script aangezet, of een kloon van
 * zo'n site), dan worden omleidingen en 404's niet opgeslagen en geeft Rank Math > Omleidingen een fatale fout.
 * Core maakt ontbrekende tabellen aan met de installer van Rank Math zelf; bestaande tabellen blijven ongemoeid.
 *
 * Wanneer: direct als de modulelijst wijzigt, in de beheeromgeving (één keer per stand van modules en versie)
 * en dagelijks met de onderhoudscontrole.
 */

defined( 'ABSPATH' ) || exit;

class Scrolla_Rank_Math {

	const OPTIE    = 'scrolla_rankmath_tabellen';
	const TABELLEN = [
		'redirections' => [ 'rank_math_redirections', 'rank_math_redirections_cache' ],
		'404-monitor'  => [ 'rank_math_404_logs' ],
		'link-counter' => [ 'rank_math_internal_links', 'rank_math_internal_meta' ],
	];

	public function __construct() {
		add_action( 'admin_init', [ $this, 'snel' ], 5 );
		add_action( 'scrolla_onderhoud_sync', [ $this, 'controleer' ] );
		add_action( 'add_option_rank_math_modules', [ $this, 'controleer' ], 99, 0 );
		add_action( 'update_option_rank_math_modules', [ $this, 'controleer' ], 99, 0 );
	}

	/** Actieve modules die eigen tabellen nodig hebben. */
	private function modules(): array {
		return array_values( array_intersect( array_keys( self::TABELLEN ), array_map( 'strval', (array) get_option( 'rank_math_modules', [] ) ) ) );
	}

	/** Kenmerk van de gecontroleerde stand: verandert bij andere modules, een nieuwe versie of een andere tabelprefix. */
	private function stand(): string {
		global $wpdb;
		return md5( implode( ',', $this->modules() ) . '|' . rank_math()->version . '|' . $wpdb->prefix );
	}

	private function actief(): bool {
		return function_exists( 'rank_math' ) && is_callable( [ '\RankMath\Installer', 'create_tables' ] );
	}

	/** In de beheeromgeving: alleen controleren als deze stand nog niet is goedgekeurd. */
	public function snel(): void {
		if ( ! wp_doing_ajax() && $this->actief() && get_option( self::OPTIE ) !== $this->stand() && ! get_transient( self::OPTIE ) ) {
			$this->controleer();
		}
	}

	/** Modules waarvan minstens één tabel ontbreekt. */
	public function ontbreekt(): array {
		global $wpdb;
		$mist = [];
		foreach ( $this->modules() as $module ) {
			foreach ( self::TABELLEN[ $module ] as $tabel ) {
				$naam = $wpdb->prefix . $tabel;
				if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $naam ) ) ) !== $naam ) {
					$mist[] = $module;
					break;
				}
			}
		}
		return $mist;
	}

	public function controleer(): void {
		if ( ! $this->actief() ) {
			return;
		}
		$mist = $this->ontbreekt();
		if ( $mist ) {
			\RankMath\Installer::create_tables( $mist );
			$mist = $this->ontbreekt();
		}
		if ( $mist ) {
			// Lukt het niet (bijvoorbeeld geen rechten), dan niet bij elk verzoek opnieuw proberen.
			set_transient( self::OPTIE, 1, HOUR_IN_SECONDS );
			return;
		}
		update_option( self::OPTIE, $this->stand(), true );
	}
}

new Scrolla_Rank_Math();
