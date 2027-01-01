// The keyboard and the mouse: which key does what, the player's to change, and what it's called. No page, no three.js.
//   const K = createKeys( { saved, save } )      K.binds.gas → [ 'KeyW', 'ArrowUp' ]      K.of( 'KeyW' ) → 'gas'
//   K.assign( 'gas', 0, 'KeyI' )   K.usual()     K.label( 'KeyW' ) → 'W', as it is on their keyboard      K.name( 'gas' ) → 'W or ↑'
// A key is its KeyboardEvent.code (where it is, not what's printed on it), a mouse button 'm0' (left), 'm1' (middle), 'm2' (right).
// Esc is the menu's, Enter the chat's; Ctrl, Alt and the like are the browser's, with others.
import { createBinds } from './binds.js';
export const KEY_SLOTS = 2;
const DOES = {
	gas: [ 'Go', [ 'KeyW', 'ArrowUp' ] ], brake: [ 'Brake', [ 'KeyS', 'ArrowDown' ] ], left: [ 'Steer left', [ 'KeyA', 'ArrowLeft' ] ], right: [ 'Steer right', [ 'KeyD', 'ArrowRight' ] ], drift: [ 'Drift, flip, leap', [ 'Space' ] ],
	item: [ 'Use item', [ 'm0', 'KeyE' ] ], look: [ 'Look back', [ 'ShiftLeft', 'ShiftRight' ] ], swap: [ 'Swap items', [ 'KeyQ' ] ], honk: [ 'Horn', [ 'm1', 'KeyH' ] ], reset: [ 'Back on the road', [ 'KeyR' ] ], talk: [ 'Hold to talk', [ 'KeyT' ] ]
};
const SAID = { m0: 'Left click', m1: 'Middle click', m2: 'Right click', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', PageUp: 'Page Up', PageDown: 'Page Down', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '<', Minus: '-', Equal: '=', Backquote: '`' };
const OK = /^(m[0-2]|Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal)|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Backspace|Insert|Delete|Home|End|PageUp|PageDown|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|IntlBackslash|Minus|Equal|Backquote)$/;

export function createKeys( { saved = () => null, save = () => {}, layout = null } = {} ) {

	const b = createBinds( { actions: DOES, slots: KEY_SLOTS, valid: ( c ) => typeof c === 'string' && OK.test( c ), key: 'keys', saved, save } );
	// (what's printed on their keys, where the browser says: Chrome, Edge)
	if ( ! layout ) globalThis.navigator?.keyboard?.getLayoutMap?.().then( ( m ) => { layout = m; } ).catch( () => {} );
	const K = {
		actions: DOES, names: b.names, get binds() { return b.all; }, of: b.of, assign: b.assign, usual: b.usual, valid: ( c ) => OK.test( c ),
		label: ( c ) => SAID[ c ] && ! layout?.get( c ) ? SAID[ c ] : layout?.get( c )?.toUpperCase() ?? c.replace( /^Key|^Digit/, '' ).replace( /^Numpad/, 'Numpad ' ),
		name( a ) { const l = b.all[ a ]; return ! l.length ? 'its key (none set)' : l.length > 1 && l.every( ( c ) => c.startsWith( 'Shift' ) ) ? 'Shift' : l.map( K.label ).join( ' or ' ); }
	};
	return K;

}
