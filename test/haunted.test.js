// Midnight Manor: the hall that turns over, the ways through it, what haunts it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { newKart, stepKart, DT } from '../src/game/kart.js';
import { clock, crumble } from '../src/game/course.js';
import { createRooms, ROLL, HALF } from '../src/render/rooms.js';

const I = TRACKS.findIndex( ( t ) => t.theme === 'haunted' ), T = getTrack( I ), rooms = createRooms( T ), still = { steer: 0, gas: 1, brake: false, drift: false, lift: 0 };

test( 'the hall turns over: up its wall, along its ceiling, down the other, always as far from its middle; inside its walls', () => {

	const q = rooms.list.find( ( o ) => o.look === 'roll' ), a = T.place( q.s + 0.5, 0, ROLL ), b = T.place( q.end - 0.5, 0, ROLL ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] ), f = [ ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 2 ] - a[ 2 ] ) / l ]; let low = 1;
	assert.ok( Math.abs( a[ 1 ] - b[ 1 ] ) < 0.3 );
	for ( let s = q.s + 1; s < q.end - 1; s += 3 ) { const o = T.at( s ), across = - ( o.x - a[ 0 ] ) * f[ 1 ] + ( o.z - a[ 2 ] ) * f[ 0 ], up = o.y - a[ 1 ]; low = Math.min( low, o.n[ 1 ] ); assert.ok( Math.abs( Math.hypot( across, up ) - ROLL ) < 0.35, `${ s }: ${ Math.hypot( across, up ) }` ); for ( const d of [ - 1, 1 ] ) { const [ x, y, z ] = T.place( s, d * ( o.wall + 0.9 ), 0 ); assert.ok( Math.abs( - ( x - a[ 0 ] ) * f[ 1 ] + ( z - a[ 2 ] ) * f[ 0 ] ) < HALF && Math.abs( y - a[ 1 ] ) < HALF, `out through the wall at ${ s }` ); } }
	assert.ok( low < - 0.99, 'right over' );

} );
test( 'someone on the ceiling stays on it, even hardly moving', () => { const q = rooms.list.find( ( o ) => o.look === 'roll' ), s = q.s + q.len * 0.42; assert.ok( T.at( s ).n[ 1 ] < - 0.9 ); const k = newKart( s, 6 ); k.v = 3; for ( let i = 0; i < 240; i ++ ) { clock.t += DT; stepKart( T, k, still, DT ); assert.ok( ! k.out && k.h < 1.5 ); } } );
test( 'no room stands in the way of another part of the road', () => {

	for ( const q of rooms.list ) if ( ! [ 'roof', 'tower', 'roll' ].includes( q.look ) ) for ( let s = q.s + 1; s < q.end; s += 6 ) for ( const d of [ - 1, 1 ] ) {

		const w = rooms.wall( s, d ) + 1.2, [ x, y, z ] = T.place( s, d * w, 0 ), top = y + rooms.top( s ) + 10;
		for ( let i = 0; i < T.N; i += 3 ) { const p = T.S[ i ], away = Math.abs( T.gap( i * T.STEP, s ) ); if ( away < 90 ) continue; assert.ok( Math.hypot( p.p[ 0 ] - x, p.p[ 2 ] - z ) > p.wall + 1 || p.p[ 1 ] > top || p.p[ 1 ] < y - 16, `${ q.look } at ${ s.toFixed( 0 ) } by ${ ( i * T.STEP ).toFixed( 0 ) }` ); }

	}

} );
test( 'under the chapel, the crypt: both can be driven, and there\'s room for a kart below', () => {

	const q = rooms.list.find( ( o ) => o.look === 'nave' ), D = T.tops.find( ( o ) => o.look === 'nave' ); for ( let s = q.s + 185; s < q.end - 2; s += 5 ) { const a = D.at( s ); assert.ok( a.h > 14 && Math.abs( T.place( s, 0, a.h )[ 1 ] - T.place( q.s + 1, 0, 0 )[ 1 ] ) < 1.2, `level at ${ s }: ${ a.h }` ); }
	for ( const [ u, high ] of [ [ 6.5, true ], [ - 6, false ] ] ) { const k = newKart( q.s - 6, u ); k.v = 30; let h = 0; for ( let i = 0; i < 900 && T.wrap( k.d ) < q.s + 200; i ++ ) { stepKart( T, k, { ...still, steer: Math.max( - 1, Math.min( 1, ( ( high ? D.at( Math.max( D.s, T.wrap( k.d ) ) )?.u ?? u : u ) - k.u ) * 0.08 - k.w * 0.12 ) ) }, DT ); h = k.h; } assert.equal( h > 10, high, `${ u }: ${ h }` ); }

} );
test( 'what haunts it: an axe can be driven under till it falls, a hand is only there some of the time, ghosts leave a way by', () => {

	const axe = T.hazards.find( ( q ) => q.kind === 'axe' ), hand = T.hazards.find( ( q ) => q.kind === 'hand' ); let hit = 0, up = 0, grab = 0; for ( let i = 0; i < 200; i ++ ) { clock.t = i / 200 * axe.every * 5; const o = T.where( axe, clock.t, {} ); hit += T.danger( axe.s, axe.u, 0 ) === axe; up += o.h > 5; clock.t = i / 200 * hand.every * 5; grab += T.danger( hand.s, hand.u, 0 ) === hand; }
	assert.ok( hit > 30 && hit < 110 && up > 60, `${ hit } ${ up }` ); assert.ok( grab > 40 && grab < 90, `${ grab }` );
	for ( const q of T.hazards ) if ( q.kind === 'ghost' || q.kind === 'axe' || q.kind === 'swing' ) for ( let i = 0; i < 30; i ++ ) { clock.t = i * q.every / 30; const W = T.at( q.s ).w; let free = 0; for ( let u = - W + 1; u < W; u += 0.5 ) if ( ! T.danger( q.s, u, 0 ) ) free += 0.5; assert.ok( free > 5, `${ q.kind } at ${ q.s.toFixed( 0 ) }: ${ free }` ); }
	assert.ok( [ 'ghost', 'axe', 'hand', 'swing', 'waltz', 'bat', 'coffin', 'roll', 'wheel', 'geyser' ].every( ( k ) => T.hazards.some( ( q ) => q.kind === k ) ) );

} );
test( 'the floorboards: some way over them, whenever anyone comes', () => { const l = T.holes.filter( ( q ) => q.every ), rows = [ ...new Set( l.map( ( q ) => q.s ) ) ]; assert.equal( rows.length, 4 ); for ( const s of rows ) for ( let i = 0; i < 60; i ++ ) { clock.t = i * 0.1; assert.ok( l.filter( ( q ) => q.s === s ).some( ( q ) => ! crumble( q ).fallen ), `${ s } at ${ i }` ); } } );
