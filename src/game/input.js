// What the player asks of the kart: keys and the mouse, a gamepad, or thumbs (the left half of the screen steers; buttons drift and brake).
//   input.board    the keys and the mouse's buttons: what each does is the player's to change (keys.js)
//   input.heard = ( action, down ) => …   one of those pressed or let go, as it happens: for what isn't the kart's (talking, back on the road)
//   input.pad      the gamepad: its buttons are the player's to change (pad.js)
//   input.read()  → { steer (−1 … 1, + right), gas, brake, drift, item, swap, look (behind), trick (a gamepad's stick just pushed: 1 right, 2 left, 3 forward, 4 back; else 0; input.tricks = false: never), honk, pick (watching others: + 1 the next one, − 1 the one before: a click or E and a right click, or steered to either side, or a tap on either half), lift (−1 … 1: flying, down or up: forward and back, by any of them) }
//   input.invert = true | false   flying: forward and up to dive, back and down to climb
//   input.flying = true | false   as it takes off and lands: a key held since before takes on its other meaning only gradually ( EASE ) as it takes off, and as it lands not till it's pressed again
//      input.touch  played with thumbs?
//   input.hold( 'drift' | 'brake' | 'item' | 'swap' | 'look', on )    from a button on the screen    input.active = false  while a menu's open: nothing's pressed
import { createKeys } from './keys.js';
import { createPad } from './pad.js';
import { saved, save } from './name.js';

const BUTTONS = { gas: [ 'Go', [ 'b7', 'b0' ] ], brake: [ 'Brake', [ 'b1' ] ], drift: [ 'Drift, flip, leap', [ 'b5' ] ], item: [ 'Use item', [ 'b2', 'b3' ] ], look: [ 'Look back', [ 'b4', 'a3+' ] ], swap: [ 'Swap items', [ 'b11' ] ], honk: [ 'Horn', [ 'b10' ] ], reset: [ 'Back on the road', [ 'b8' ] ], talk: [ 'Hold to talk', [ 'b6' ] ] };
const PAST = [ '{"gas":["b7","b0"],"brake":["b6","b1"],"drift":["b5","b2"],"item":["b3"],"look":["b4","a3+"],"swap":["b11"],"reset":["b8"],"talk":[]}' ];
const PUSH = 0.75, SLACK = 0.4; // (the stick, for a trick: pushed this far, from no further than this, or from the other way)
const REACH = 62, EASE = [ 500, 1100 ]; // (ms: from nothing till then, to all of it by then)
export function createInput( el ) {

	const keys = new Set(), stale = new Map(), brief = new Set(), board = createKeys( { saved, save } ), held = {}, phone = matchMedia( '(hover: none) and (pointer: coarse)' ), stick = document.createElement( 'div' ), thumb = { id: null, x0: 0, x: 0, y0: 0, y: 0 };
	const pad = createPad( { actions: BUTTONS, sticks: true, saved, save, past: PAST } ), flick = { ready: false, x: 0, y: 0 }; let touched = false, flying = false, using = 'keys', mouse = false, picked = 0, side = 0, had = true;
	stick.className = 'stick left'; stick.innerHTML = '<i></i>'; stick.hidden = true; document.body.append( stick );
	const press = ( c, fresh = true ) => { keys.add( c ); const a = board.of( c ); if ( a && fresh ) api.heard( a, true ); }, release = ( c ) => { keys.delete( c ); stale.delete( c ); const a = board.of( c ); if ( a ) api.heard( a, false ); };
	addEventListener( 'keydown', ( e ) => { if ( e.target?.closest?.( 'input, textarea, select' ) || e.ctrlKey || e.metaKey || e.altKey ) return; using = 'keys'; if ( ( /^(Arrow|Space|Tab)/.test( e.code ) || board.of( e.code ) ) && ! e.target?.closest?.( 'button' ) ) e.preventDefault(); press( e.code, ! e.repeat ); } );
	addEventListener( 'keyup', ( e ) => release( e.code ) ); addEventListener( 'blur', () => { for ( const c of keys ) release( c ); brief.clear(); for ( const k in held ) held[ k ] = false; letGo(); } );
	const letGo = () => { thumb.id = null; thumb.x = thumb.y = 0; stick.classList.remove( 'on' ); stick.style.left = stick.style.top = stick.firstChild.style.transform = ''; };
	el.addEventListener( 'pointerdown', ( e ) => { mouse = e.pointerType === 'mouse'; if ( mouse ) { touched = false; return; } touched = true; using = 'touch'; if ( thumb.id !== null || e.clientX > innerWidth * 0.55 ) return; Object.assign( thumb, { id: e.pointerId, x0: Math.max( REACH, e.clientX ), x: 0, y0: Math.min( innerHeight - REACH, e.clientY ), y: 0 } ); stick.classList.add( 'on' ); stick.style.left = thumb.x0 + 'px'; stick.style.top = thumb.y0 + 'px'; } );
	// (each of the mouse's buttons, whichever others are held. The middle one mustn't start the page scrolling; a touch sends these too, afterwards: not ours)
	el.addEventListener( 'mousedown', ( e ) => { if ( ! mouse || e.button > 2 ) return; if ( e.button === 1 ) e.preventDefault(); if ( e.button === 0 && document.activeElement?.closest?.( 'input, textarea, select' ) ) return; const c = 'm' + e.button; using = 'keys'; brief.add( c ); press( c ); if ( c === 'm2' && ! board.of( c ) ) picked --; } );
	addEventListener( 'mouseup', ( e ) => release( 'm' + e.button ) );
	const tap = { id: null, t: 0, x: 0, y: 0 }; el.addEventListener( 'pointerdown', ( e ) => { if ( e.pointerType !== 'mouse' ) Object.assign( tap, { id: e.pointerId, t: e.timeStamp, x: e.clientX, y: e.clientY } ); } );
	addEventListener( 'pointerup', ( e ) => { if ( e.pointerId !== tap.id ) return; tap.id = null; if ( e.timeStamp - tap.t < 300 && Math.hypot( e.clientX - tap.x, e.clientY - tap.y ) < 14 ) picked += e.clientX < innerWidth / 2 ? - 1 : 1; } );
	addEventListener( 'pointermove', ( e ) => { if ( e.pointerId !== thumb.id ) return; thumb.x = Math.max( - 1, Math.min( 1, ( e.clientX - thumb.x0 ) / REACH ) ); thumb.y = Math.max( - 1, Math.min( 1, ( e.clientY - thumb.y0 ) / REACH ) ); stick.firstChild.style.transform = `translate(${ thumb.x * REACH * 0.7 }px, ${ flying ? thumb.y * REACH * 0.7 : 0 }px)`; } );
	for ( const t of [ 'pointerup', 'pointercancel' ] ) addEventListener( t, ( e ) => { if ( e.pointerId === thumb.id ) letGo(); } );
	// (no right click's menu, anywhere but where there's text to paste)
	addEventListener( 'contextmenu', ( e ) => { if ( ! e.target?.closest?.( 'input, textarea' ) ) e.preventDefault(); } );
	const api = {
		keys, board, heard() {}, active: true, invert: false, tricks: true, hold( k, on ) { held[ k ] = on; }, get touch() { return phone.matches || touched; }, pad, get using() { return pad.using ? 'pad' : using; }, set flying( v ) { if ( v === flying ) return; flying = v; stale.clear(); for ( const c of v ? [ ...board.binds.gas, ...board.binds.brake ] : board.binds.brake ) if ( keys.has( c ) ) stale.set( c, performance.now() ); }, set sticks( v ) { stick.hidden = ! ( v && api.touch ); if ( stick.hidden && thumb.id !== null ) letGo(); },
		read() {

			const clicked = new Set( brief ); let pick = picked; brief.clear(); picked = 0; // (a click, however short, is seen once)
			if ( ! api.active ) return { steer: 0, gas: 0, brake: false, drift: false, item: false, swap: false, look: false, honk: false, pick: 0, trick: 0, lift: 0 };
			const { binds } = board, k = ( a ) => binds[ a ].some( ( c ) => keys.has( c ) || clicked.has( c ) ), extra = ( c ) => keys.has( c ) && ! board.of( c ), much = ( a ) => Math.max( 0, ...binds[ a ].map( ( q ) => ( ! keys.has( q ) ? 0 : ! stale.has( q ) ? 1 : flying ? Math.max( 0, Math.min( 1, ( performance.now() - stale.get( q ) - EASE[ 0 ] ) / ( EASE[ 1 ] - EASE[ 0 ] ) ) ) : 0 ) ) );
			let steer = k( 'right' ) - k( 'left' ), gas = + k( 'gas' ), brake = binds.brake.some( ( c ) => keys.has( c ) && ! stale.has( c ) ), lift = much( 'gas' ) - much( 'brake' ), drift = k( 'drift' ), item = k( 'item' ) || extra( 'KeyX' ) || extra( 'KeyZ' ), swap = k( 'swap' ), look = k( 'look' ), honk = k( 'honk' ); // (X and Z: near the arrows, unless they've a job of their own)
			let trick = 0; { const x = pad.axis( 0 ), y = pad.axis( 1 ), far = Math.hypot( x, y ); if ( far < SLACK ) flick.ready = true; else if ( far > PUSH && ( flick.ready || x * flick.x + y * flick.y < 0 ) ) { Object.assign( flick, { ready: false, x, y } ); if ( api.tricks ) trick = Math.abs( x ) > Math.abs( y ) ? x > 0 ? 1 : 2 : y < 0 ? 3 : 4; } if ( Math.abs( x ) > 0.12 ) steer += Math.sign( x ) * ( Math.abs( x ) - 0.12 ) / 0.88; steer += ( pad.spare( 15 ) > 0.5 ) - ( pad.spare( 14 ) > 0.5 ); if ( Math.abs( y ) > 0.2 ) lift -= Math.sign( y ) * ( Math.abs( y ) - 0.2 ) / 0.8; lift += ( pad.spare( 12 ) > 0.5 ) - ( pad.spare( 13 ) > 0.5 ); gas = Math.max( gas, pad.value( 'gas' ) ); brake ||= pad.down( 'brake' ); drift ||= pad.down( 'drift' ); item ||= pad.down( 'item' ); swap ||= pad.down( 'swap' ); look ||= pad.down( 'look' ); honk ||= pad.down( 'honk' ); }
			{ const to = Math.abs( steer ) > 0.6 ? Math.sign( steer ) : Math.abs( steer ) < 0.3 ? 0 : side; if ( to && to !== side ) pick += to; side = to; if ( item && ! had ) pick ++; had = item; }
			// (thumbs: it goes by itself)
			if ( api.touch ) { steer += Math.sign( thumb.x ) * Math.abs( thumb.x ) ** 1.3; lift -= Math.sign( thumb.y ) * Math.max( 0, Math.abs( thumb.y ) - 0.15 ) / 0.85; brake ||= !! held.brake; gas = Math.max( gas, brake ? 0 : 1 ); drift ||= !! held.drift; item ||= !! held.item; swap ||= !! held.swap; look ||= !! held.look; }
			return { steer: Math.max( - 1, Math.min( 1, steer ) ), gas, brake, drift, item, swap, look, honk, pick, trick, lift: Math.max( - 1, Math.min( 1, api.invert ? - lift : lift ) ) };

		}
	};
	return api;

}
