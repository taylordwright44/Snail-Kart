// The keys and the mouse: what does what, changing it, and what it's called. (Played through in a browser: tools/keys.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKeys } from '../src/game/keys.js';
const setup = ( kept = {}, layout = null ) => ( { kept, K: createKeys( { saved: ( k ) => kept[ k ] ?? null, save: ( k, v ) => { kept[ k ] = JSON.parse( JSON.stringify( v ) ); }, layout } ) } );

test( 'a changed key: whoever had it gets the old one, it is kept, and the same again clears it', () => {

	const { K, kept } = setup(); assert.equal( K.of( 'KeyW' ), 'gas' ); assert.equal( K.of( 'm0' ), 'item' ); K.assign( 'drift', 0, 'm2' ); assert.deepEqual( K.binds.drift, [ 'm2' ] ); assert.equal( K.of( 'Space' ), undefined );
	K.assign( 'drift', 1, 'KeyE' ); assert.deepEqual( K.binds.drift, [ 'm2', 'KeyE' ] ); assert.deepEqual( K.binds.item, [ 'm0' ] ); K.assign( 'swap', 0, 'm0' ); assert.deepEqual( [ K.binds.swap, K.binds.item ], [ [ 'm0' ], [ 'KeyQ' ] ] );
	assert.deepEqual( setup( kept ).K.binds, K.binds, 'there next time' ); K.assign( 'swap', 0, 'm0' ); assert.deepEqual( K.binds.swap, [] ); K.usual(); assert.deepEqual( K.binds.swap, [ 'KeyQ' ] );

} );
test( 'the browser\'s keys, Esc and Enter stay whose they are, and what was kept is checked', () => {

	const { K } = setup( { keys: { gas: [ 'KeyI', 'Escape', 'KeyI', 7 ], brake: 'x' } } ); assert.deepEqual( K.binds.gas, [ 'KeyI' ] ); assert.deepEqual( K.binds.brake, [] ); assert.deepEqual( K.binds.drift, [ 'Space' ] );
	for ( const c of [ 'Escape', 'Enter', 'Tab', 'F5', 'ControlLeft', 'AltLeft', 'MetaLeft', 'm3', '<b>' ] ) assert.equal( K.assign( 'gas', 0, c ), false, c );

} );
test( 'what they\'re called: as on their own keyboard, where that\'s known', () => {

	const { K } = setup(); assert.equal( K.name( 'gas' ), 'W or ↑' ); assert.equal( K.name( 'look' ), 'Shift' ); assert.equal( K.name( 'item' ), 'Left click or E' ); K.assign( 'swap', 0, 'KeyQ' ); assert.equal( K.name( 'swap' ), 'its key (none set)' );
	assert.equal( setup( {}, new Map( [ [ 'KeyW', 'z' ] ] ) ).K.name( 'gas' ), 'Z or ↑' );

} );
