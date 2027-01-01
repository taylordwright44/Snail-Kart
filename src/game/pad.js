// A gamepad: which button does what (the player's to change), what's pressed just now, and its two motors. No page, no three.js.
//
//   const pad = createPad( { actions: { gas: [ 'Go', [ 'b7', 'b0' ] ], … }, sticks: true, saved, save } )
//   pad.poll( now )            every picture, before anything's asked of it
//   pad.down( 'gas' ), pad.value( 'gas' ) (0 … 1), pad.pressed( 'gas' ) (just now)      pad.axis( 0 … 3 )
//   pad.using                  played with it last (not keys, a mouse or a thumb)       pad.on   there is one
//   pad.eat()                  what's held now counts for nothing till it's let go: a menu had it
//   pad.busy = true            a menu has it: nothing pressed, no stick, no rumble
//   pad.assign( 'gas', 0, 'b5' )   pad.usual()   pad.label( 'b5' ) → 'RB', 'R1', 'R', by whose it is
//   pad.hit( 0 … 1 )           a blow: the heavy motor, for a moment        pad.hum = 0 … 1   the light one, for as long as it's set
//   pad.strength = 0 … 1       of both: a setting
//
// A button is 'b0' … 'b15' (the standard layout: w3c.github.io/gamepad), a stick pushed one way 'a3+' or 'a2-' (only the right one's: the
// left steers). Start ( b9 ) is always the menu's.
import { createBinds } from './binds.js';
const XBOX = [ 'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick click', 'Right stick click' ], SONY = [ '✕', '◯', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3' ], NINTENDO = [ 'B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'Left stick click', 'Right stick click' ];
const LOGITECH = [ 2, 3, 1, 4, 5, 6, 7, 8, 9, 10, 11, 12 ].map( ( n ) => `Button ${ n }` ); // (Dual Action, Rumblepad 2, F710 set to D: only numbers on them)
const CROSS = [ 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right' ], PUSHED = { 'a2-': 'Right stick left', 'a2+': 'Right stick right', 'a3-': 'Right stick up', 'a3+': 'Right stick down' };
export const MENU = 9, SLOTS = 2, FULL = 0.5; // (FULL: pressed, from here)
const OURS = [ MENU, 16 ], EVERY = 90, LONG = 170; // (16: the maker's own button. ms: the motors are told again this often, for this long)

export function createPad( { actions, sticks = false, list = () => navigator.getGamepads?.() ?? [], saved = () => null, save = () => {}, past = [] } ) {

	const valid = ( c ) => typeof c === 'string' && ( /^b(\d|[12]\d)$/.test( c ) && ! OURS.includes( + c.slice( 1 ) ) || sticks && Object.hasOwn( PUSHED, c ) );
	const own = createBinds( { actions, slots: SLOTS, valid, key: 'pad', saved, save, past } ), { names, assign, usual } = own;
	let strength = Math.max( 0, Math.min( 1, + ( saved( 'rumble', 0.8 ) ?? 0.8 ) || 0 ) );
	let B = [], was = [], A = [ 0, 0, 0, 0 ], rest = null, last = null, on = false, using = false, eaten = new Set(), hits = [], next = 0, playing = false, t = 0;
	const raw = ( c ) => ( c[ 0 ] === 'b' ? B[ + c.slice( 1 ) ] ?? 0 : Math.max( 0, ( A[ + c[ 1 ] ] ?? 0 ) * ( c[ 2 ] === '+' ? 1 : - 1 ) ) ), least = ( c ) => ( c[ 0 ] === 'b' ? c === 'b6' || c === 'b7' ? 0.3 : FULL : 0.6 );
	const every = () => [ ...B.keys() ].map( ( i ) => 'b' + i ).concat( Object.keys( PUSHED ) ), value = ( c ) => ( P.busy || eaten.has( c ) ? 0 : raw( c ) );
	const motor = ( k, now ) => {

		const m = last?.vibrationActuator; if ( ! m?.playEffect ) return;
		hits = hits.filter( ( h ) => now < h.t + h.long ); const live = using && strength > 0 && ! ( P.busy && ! P.trying ); if ( ! live ) { hits = []; }
		let heavy = 0, light = live ? P.hum * 0.45 : 0; for ( const h of hits ) { const f = 1 - ( now - h.t ) / h.long; heavy = Math.max( heavy, h.k * f ** 0.6 ); light = Math.max( light, h.k * 0.5 * f ); }
		heavy *= strength; light *= strength;
		if ( heavy < 0.02 && light < 0.02 ) { if ( playing ) { playing = false; m.reset?.()?.catch?.( () => {} ); } return; }
		if ( now < next && ! k ) return; next = now + EVERY; playing = true;
		try { m.playEffect( 'dual-rumble', { duration: LONG, startDelay: 0, strongMagnitude: Math.min( 1, heavy ), weakMagnitude: Math.min( 1, light ) } )?.catch?.( () => {} ); } catch { /* (no such motors) */ }

	};
	const P = {
		actions, names, busy: false, trying: false, hum: 0,
		get binds() { return own.all; }, get on() { return on; }, get using() { return using; }, set using( v ) { using = v; if ( ! v ) rest = null; }, get rumbles() { return !! last?.vibrationActuator?.playEffect; },
		get strength() { return strength; }, set strength( v ) { strength = v; save( 'rumble', v ); },
		poll( now = performance.now() ) {

			t = now; was = B; const all = [ ...list() ].filter( ( p ) => p?.connected && p.axes.length > 1 ); on = all.length > 0; B = []; A = [ 0, 0, 0, 0 ];
			for ( const p of all ) { p.buttons.forEach( ( b, i ) => { const v = Math.max( b.value ?? 0, b.pressed ? 1 : 0 ); B[ i ] = Math.max( B[ i ] ?? 0, v ); if ( v > FULL ) last = p; } ); for ( let i = 0; i < 4; i ++ ) if ( Math.abs( p.axes[ i ] ?? 0 ) > Math.abs( A[ i ] ) ) A[ i ] = p.axes[ i ]; }
			if ( ! all.length ) { last = null; using = false; playing = false; } else if ( ! last || ! all.some( ( p ) => p.index === last.index ) ) last = all[ 0 ]; else last = all.find( ( p ) => p.index === last.index ); // (Chrome gives new ones each time)
			// (moved: since it was last put down. A trigger some give as a stick rests at −1)
			if ( on ) { rest ??= [ ...A ]; if ( B.some( ( v, i ) => v > FULL && ! ( was[ i ] > FULL ) ) || A.some( ( v, i ) => Math.abs( v - rest[ i ] ) > 0.35 ) ) using = true; }
			for ( const c of eaten ) if ( raw( c ) < least( c ) ) eaten.delete( c );
			motor( false, now );

		},
		eat() { for ( const c of every() ) if ( raw( c ) >= least( c ) ) eaten.add( c ); },
		axis: ( i ) => ( P.busy ? 0 : A[ i ] ), stick: ( i ) => A[ i ], held: ( i ) => ( B[ i ] ?? 0 ) > FULL,
		/** a button by its number, unless it has a job of its own */
		spare: ( i ) => ( names.some( ( a ) => own.all[ a ].includes( 'b' + i ) ) ? 0 : value( 'b' + i ) ),
		value: ( a ) => Math.max( 0, ...own.all[ a ].map( value ) ), down: ( a ) => own.all[ a ].some( ( c ) => value( c ) >= least( c ) ),
		/** held, whatever menu's open, but for the buttons in `but` */
		still: ( a, but = [] ) => own.all[ a ].some( ( c ) => ! but.includes( c ) && raw( c ) >= least( c ) ),
		/** what's pressed that could be given a job; 'menu' for Start */
		get any() { return ( B[ MENU ] ?? 0 ) > FULL ? 'menu' : every().find( ( c ) => valid( c ) && raw( c ) >= least( c ) ) ?? null; },
		assign, usual,
		label( c ) { if ( c[ 0 ] === 'a' ) return PUSHED[ c ]; const i = + c.slice( 1 ), id = last?.id ?? ''; if ( last && last.mapping !== 'standard' ) return `Button ${ i + 1 }`; return ( /046d.*c21[689]/i.test( id ) ? LOGITECH : /sony|playstation|dualsense|dualshock|054c/i.test( id ) ? SONY : /nintendo|switch|joy-?con|057e/i.test( id ) ? NINTENDO : XBOX )[ i ] ?? CROSS[ i - 12 ] ?? `Button ${ i + 1 }`; },
		/** how to say it: the action's first button */
		name: ( a ) => ( own.all[ a ][ 0 ] ? P.label( own.all[ a ][ 0 ] ) : 'its button (none set)' ),
		hit( k ) { k = Math.max( 0, Math.min( 1, k ) ); if ( k < 0.05 ) return; hits.push( { k, t, long: 130 + 270 * k } ); motor( true, t ); }
	};
	return P;

}
