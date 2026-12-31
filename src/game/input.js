// What the player asks of the kart: keys, a gamepad, or thumbs (the left half of the screen steers; buttons drift and brake).
// The left mouse button uses the item, as E does.
//   input.pad      the gamepad: its buttons are the player's to change (pad.js)
//   input.read()  → { steer (−1 … 1, + right), gas, brake, drift, item, swap, look (behind), lift (−1 … 1: flying, down or up: forward and back, by any of them) } 
//   input.invert = true | false   flying: forward and up to dive, back and down to climb
//   input.flying = true | false   as it takes off and lands: a key held since before takes on its other meaning only gradually ( EASE ) as it takes off, and as it lands not till it's pressed again
//      input.touch  played with thumbs?
//   input.hold( 'drift' | 'brake' | 'item' | 'swap' | 'look', on )    from a button on the screen    input.active = false  while a menu's open: nothing's pressed
import { createPad } from './pad.js';
import { saved, save } from './name.js';

const BUTTONS = { gas: [ 'Go', [ 'b7', 'b0' ] ], brake: [ 'Brake', [ 'b6', 'b1' ] ], drift: [ 'Drift, flip, leap', [ 'b5', 'b2' ] ], item: [ 'Use item', [ 'b3' ] ], look: [ 'Look back', [ 'b4', 'a3+' ] ], swap: [ 'Swap items', [ 'b11' ] ], reset: [ 'Back on the road', [ 'b8' ] ], talk: [ 'Hold to talk', [] ] };
const REACH = 62, EASE = [ 500, 1100 ]; // (ms: from nothing till then, to all of it by then)
export function createInput( el ) {

	const keys = new Set(), stale = new Map(), UPS = [ 'KeyW', 'ArrowUp' ], DOWNS = [ 'KeyS', 'ArrowDown' ], held = {}, phone = matchMedia( '(hover: none) and (pointer: coarse)' ), stick = document.createElement( 'div' ), thumb = { id: null, x0: 0, x: 0, y0: 0, y: 0 };
	const pad = createPad( { actions: BUTTONS, sticks: true, saved, save } ); let touched = false, flying = false, using = 'keys', click = false, down = false;
	stick.className = 'stick left'; stick.innerHTML = '<i></i>'; stick.hidden = true; document.body.append( stick );
	addEventListener( 'keydown', ( e ) => { if ( e.target?.closest?.( 'input, textarea, select' ) || e.ctrlKey || e.metaKey || e.altKey ) return; using = 'keys'; if ( /^(Arrow|Space|Tab)/.test( e.code ) && ! e.target?.closest?.( 'button' ) ) e.preventDefault(); keys.add( e.code ); } );
	addEventListener( 'keyup', ( e ) => { keys.delete( e.code ); stale.delete( e.code ); } ); addEventListener( 'blur', () => { keys.clear(); for ( const k in held ) held[ k ] = false; down = click = false; letGo(); } );
	const letGo = () => { thumb.id = null; thumb.x = thumb.y = 0; stick.classList.remove( 'on' ); stick.style.left = stick.style.top = stick.firstChild.style.transform = ''; };
	el.addEventListener( 'pointerdown', ( e ) => { if ( e.pointerType === 'mouse' ) { touched = false; if ( e.button === 0 && ! document.activeElement?.closest?.( 'input, textarea, select' ) ) { click = down = true; using = 'keys'; } return; } touched = true; using = 'touch'; if ( thumb.id !== null || e.clientX > innerWidth * 0.55 ) return; Object.assign( thumb, { id: e.pointerId, x0: Math.max( REACH, e.clientX ), x: 0, y0: Math.min( innerHeight - REACH, e.clientY ), y: 0 } ); stick.classList.add( 'on' ); stick.style.left = thumb.x0 + 'px'; stick.style.top = thumb.y0 + 'px'; } );
	addEventListener( 'pointermove', ( e ) => { if ( e.pointerId !== thumb.id ) return; thumb.x = Math.max( - 1, Math.min( 1, ( e.clientX - thumb.x0 ) / REACH ) ); thumb.y = Math.max( - 1, Math.min( 1, ( e.clientY - thumb.y0 ) / REACH ) ); stick.firstChild.style.transform = `translate(${ thumb.x * REACH * 0.7 }px, ${ flying ? thumb.y * REACH * 0.7 : 0 }px)`; } );
	for ( const t of [ 'pointerup', 'pointercancel' ] ) addEventListener( t, ( e ) => { if ( e.pointerType === 'mouse' ) down = false; if ( e.pointerId === thumb.id ) letGo(); } );
	// (no right click's menu, anywhere but where there's text to paste)
	addEventListener( 'contextmenu', ( e ) => { if ( ! e.target?.closest?.( 'input, textarea' ) ) e.preventDefault(); } );
	const api = {
		keys, active: true, invert: false, hold( k, on ) { held[ k ] = on; }, get touch() { return phone.matches || touched; }, pad, get using() { return pad.using ? 'pad' : using; }, set flying( v ) { if ( v === flying ) return; flying = v; stale.clear(); for ( const c of v ? [ ...UPS, ...DOWNS ] : DOWNS ) if ( keys.has( c ) ) stale.set( c, performance.now() ); }, set sticks( v ) { stick.hidden = ! ( v && api.touch ); if ( stick.hidden && thumb.id !== null ) letGo(); },
		read() {

			const shot = click || down; click = false; // (a click, however short, is seen once)
			if ( ! api.active ) return { steer: 0, gas: 0, brake: false, drift: false, item: false, swap: false, look: false, lift: 0 };
			const k = ( ...c ) => c.some( ( q ) => keys.has( q ) ); let steer = k( 'KeyD', 'ArrowRight' ) - k( 'KeyA', 'ArrowLeft' ), gas = + k( 'KeyW', 'ArrowUp' ), own = ( c ) => c.some( ( q ) => keys.has( q ) && ! stale.has( q ) ), brake = own( DOWNS ), much = ( c ) => Math.max( ...c.map( ( q ) => ( ! keys.has( q ) ? 0 : ! stale.has( q ) ? 1 : flying ? Math.max( 0, Math.min( 1, ( performance.now() - stale.get( q ) - EASE[ 0 ] ) / ( EASE[ 1 ] - EASE[ 0 ] ) ) ) : 0 ) ) ), lift = much( UPS ) - much( DOWNS ), drift = k( 'Space' ), item = shot || k( 'KeyE', 'KeyX', 'KeyZ' ), swap = k( 'KeyQ' ), look = k( 'ShiftLeft', 'ShiftRight' );
			{ const x = pad.axis( 0 ), y = pad.axis( 1 ); if ( Math.abs( x ) > 0.12 ) steer += Math.sign( x ) * ( Math.abs( x ) - 0.12 ) / 0.88; steer += ( pad.spare( 15 ) > 0.5 ) - ( pad.spare( 14 ) > 0.5 ); if ( Math.abs( y ) > 0.2 ) lift -= Math.sign( y ) * ( Math.abs( y ) - 0.2 ) / 0.8; lift += ( pad.spare( 12 ) > 0.5 ) - ( pad.spare( 13 ) > 0.5 ); gas = Math.max( gas, pad.value( 'gas' ) ); brake ||= pad.down( 'brake' ); drift ||= pad.down( 'drift' ); item ||= pad.down( 'item' ); swap ||= pad.down( 'swap' ); look ||= pad.down( 'look' ); }
			// (thumbs: it goes by itself)
			if ( api.touch ) { steer += Math.sign( thumb.x ) * Math.abs( thumb.x ) ** 1.3; lift -= Math.sign( thumb.y ) * Math.max( 0, Math.abs( thumb.y ) - 0.15 ) / 0.85; brake ||= !! held.brake; gas = Math.max( gas, brake ? 0 : 1 ); drift ||= !! held.drift; item ||= !! held.item; swap ||= !! held.swap; look ||= !! held.look; }
			return { steer: Math.max( - 1, Math.min( 1, steer ) ), gas, brake, drift, item, swap, look, lift: Math.max( - 1, Math.min( 1, api.invert ? - lift : lift ) ) };

		}
	};
	return api;

}
