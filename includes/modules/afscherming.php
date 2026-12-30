<?php
/**
 * Module Afscherming: core is alleen zichtbaar en te beheren voor beheerders met een @scrolla.nl-adres.
 * Andere beheerders:
 * - zien core niet bij Plug-ins en Updates en kunnen hem niet uitzetten;
 * - kunnen geen account met een @scrolla.nl-adres aanmaken of hun eigen adres daarin veranderen;
 * - kunnen Scrolla-accounts niet wijzigen of verwijderen (dus ook geen wachtwoord zetten en als Scrolla inloggen).
 *
 * Geldt alleen op servers van Scrolla. Verhuist een klant, dan vervalt dit vanzelf en beheert hij alles zelf.
 * WP-CLI, WP Toolkit en automatische updates blijven werken.
 */

defined( 'ABSPATH' ) || exit;

class Scrolla_Afscherming {

	public function __construct() {
		if ( ! self::actief() ) {
			return;
		}
		add_filter( 'all_plugins', [ $this, 'verberg' ], 99 );
		add_filter( 'site_transient_update_plugins', [ $this, 'verberg_update' ], 99 );
		add_filter( 'map_meta_cap', [ $this, 'rechten' ], 10, 4 );
		add_action( 'user_profile_update_errors', [ $this, 'account' ], 10, 3 );
		add_filter( 'rest_pre_insert_user', [ $this, 'account_rest' ], 10, 1 );
	}

	private static function actief(): bool {
		return (bool) apply_filters( 'scrolla_afscherming', class_exists( 'Scrolla_Beveiliging' ) && Scrolla_Beveiliging::op_onze_server( (string) ( $_SERVER['SERVER_ADDR'] ?? '' ) ) ); // phpcs:ignore
	}

	/** Een ingelogde gebruiker die niet van Scrolla is, in de browser. */
	private static function buiten(): bool {
		return ! ( defined( 'WP_CLI' ) && WP_CLI ) && ! wp_doing_cron() && did_action( 'set_current_user' ) && is_user_logged_in() && ! scrolla_is_scrolla_user();
	}

	private static function core(): string {
		return plugin_basename( SCROLLA_CORE_FILE );
	}

	private static function van_ons( string $mail ): bool {
		return (bool) preg_match( '/@scrolla\.nl$/i', trim( $mail ) );
	}

	public function verberg( $plugins ) {
		if ( is_array( $plugins ) && self::buiten() ) {
			unset( $plugins[ self::core() ] );
		}
		return $plugins;
	}

	public function verberg_update( $t ) {
		if ( is_object( $t ) && self::buiten() ) {
			$t = clone $t;
			foreach ( [ 'response', 'no_update' ] as $k ) {
				if ( isset( $t->$k ) && is_array( $t->$k ) ) {
					unset( $t->$k[ self::core() ] );
				}
			}
		}
		return $t;
	}

	public function rechten( $caps, $cap, $user_id, $args ) {
		if ( in_array( $cap, [ 'activate_plugin', 'deactivate_plugin' ], true ) ) {
			$raakt = ( $args[0] ?? '' ) === self::core();
		} elseif ( in_array( $cap, [ 'edit_user', 'delete_user', 'remove_user', 'promote_user' ], true ) ) {
			$wie   = (int) ( $args[0] ?? 0 );
			$ander = $wie && $wie !== (int) $user_id ? get_userdata( $wie ) : null;
			$raakt = $ander && self::van_ons( (string) $ander->user_email );
		} else {
			return $caps;
		}
		if ( $raakt && ! scrolla_is_scrolla_user( get_userdata( $user_id ) ) ) {
			$caps[] = 'do_not_allow';
		}
		return $caps;
	}

	/** Mag dit adres, gezien het adres dat het account al had? */
	private static function mag( string $mail, int $id ): bool {
		$oud = $id ? get_userdata( $id ) : null;
		return ! self::van_ons( $mail ) || ( $oud && self::van_ons( (string) $oud->user_email ) );
	}

	public function account( $errors, $update, $user ): void {
		if ( self::buiten() && ! self::mag( (string) ( $user->user_email ?? '' ), $update ? (int) ( $user->ID ?? 0 ) : 0 ) ) {
			$errors->add( 'scrolla_account', '<strong>Fout:</strong> dit e-mailadres is gereserveerd voor Scrolla.' );
		}
	}

	public function account_rest( $user ) {
		if ( is_object( $user ) && self::buiten() && ! self::mag( (string) ( $user->user_email ?? '' ), (int) ( $user->ID ?? 0 ) ) ) {
			return new WP_Error( 'scrolla_account', 'Dit e-mailadres is gereserveerd voor Scrolla.', [ 'status' => 403 ] );
		}
		return $user;
	}
}

new Scrolla_Afscherming();
