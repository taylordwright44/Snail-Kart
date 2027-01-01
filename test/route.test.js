// A race over more than one track: through the portals at their lines, held to walls and ceilings, still never off it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTrack } from '../src/game/tracks.js';
import { createRoute } from '../src/game/route.js';
import { mulberry32 } from '../src/render/noise.js';
import { newKart, stepKart, createDriver, bump, speedAlong, HALF, DT } from '../src/game/kart.js';

const A = getTrack( 0 ), B = getTrack( 1 ), R = createRoute( [ A, B, A ] );
test( 'which lap is on which track; the portals; round and round on the last', () => {

	assert.deepEqual( [ - 5, 0, A.L + 1, A.L + B.L + 1, A.L * 2 + B.L + 99 ].map( ( d ) => R.leg( d ).T.name ), [ A, A, B, A, A ].map( ( T ) => T.name ) );
	assert.deepEqual( [ - 5, 0, A.L - 0.01, A.L, A.L + B.L, 2 * A.L + B.L + 0.01, 3 * A.L + B.L + 1 ].map( R.lap ), [ 1, 1, 1, 2, 3, 4, 5 ] );
	assert.deepEqual( [ - 1, 0, 1, 2 ].map( R.portal ), [ false, true, true, false ] ); assert.equal( createRoute( [ A, A ] ).portal( 0 ), false );
	R.place( A.L + 40, 2, 1 ).forEach( ( v, i ) => assert.ok( Math.abs( v - B.place( 40, 2, 1 )[ i ] ) < 1e-6 ) ); assert.deepEqual( R.place( - 7, 0, 0 ), A.place( - 7, 0, 0 ) );

} );
test( 'driven through both portals, without a jolt', () => {

	for ( const at of [ A.L, A.L + B.L ] ) { const k = newKart( at - 60 ), drive = createDriver( { rand: mulberry32( 4 ) } ); k.v = 30; let was = 30; for ( let t = 0; k.d < at + 40 && t < 9; t += DT ) { stepKart( R, k, drive( R, k ) ); assert.ok( ! k.out && k.hit < 4, `at ${ k.d }: ${ k.hit }` ); assert.ok( Math.abs( speedAlong( k ) - was ) < 2, `a jolt at ${ k.d }` ); was = speedAlong( k ); } assert.ok( k.d >= at + 40 ); }

} );
test( 'side by side: across a portal, and on the same track laps apart; not in different worlds', () => {

	const near = ( a, b ) => { const p = newKart( a, 0.4 ), q = { d: b, u: - 0.4, h: 0, vd: 0, vu: 0 }; return bump( R, p, q ) > 0; };
	assert.ok( near( A.L - 0.5, A.L + 0.5 ) ); assert.ok( near( 100, A.L + B.L + 100.5 ) ); assert.ok( ! near( 100, A.L + 300 ) );

} );
test( 'held upside down: stood still it stays, a hop comes back to the road; no gas and it is not stuck', () => {

	const s = B.S.findIndex( ( q ) => q.n[ 1 ] < - 0.98 && q.p[ 2 ] < 60 && q.p[ 0 ] < - 100 ) * B.STEP, k = newKart( s ); let top = 0;
	for ( let i = 0; i < 240; i ++ ) stepKart( B, k, { steer: 0, gas: 0 } ); assert.ok( k.ground && k.h === 0 );
	k.v = 25; stepKart( B, k, { steer: 0, gas: 1, drift: true } ); for ( let i = 0; i < 120; i ++ ) { stepKart( B, k, { steer: 0, gas: 1, drift: true } ); top = Math.max( top, k.h ); } assert.ok( top > 0.1 && top < 1 && k.ground );
	// (on ice it goes on the way it went; on the road it soon goes where it points)
	const ice = getTrack( 2 ), slid = ( d ) => { const q = newKart( d ); q.v = 20; q.w = 8; for ( let i = 0; i < 24; i ++ ) stepKart( ice, q, { steer: 0, gas: 1 } ); return q.w; }; assert.ok( slid( ice.def.ice.find( ( q ) => q.from === undefined ).s + 40 ) > slid( 20 ) * 2.5 );
	// from a standstill halfway up the loop, round it
	const up = newKart( 150 ); for ( let i = 0; i < 1200; i ++ ) { stepKart( B, up, { steer: 0, gas: 1 } ); assert.ok( Math.abs( up.u ) <= B.wall( up.d ) - HALF + 0.01 ); } assert.ok( up.d > 300, `${ up.d }` );

} );

test( 'speed pads work on whichever track the lap is on, the same as on their own', () => {

	for ( const [ first, second ] of [ [ 0, 1 ], [ 1, 0 ], [ 3, 1 ], [ 1, 5 ], [ 0, 2 ], [ 0, 4 ], [ 1, 3 ] ] ) {

		const F = getTrack( first ), W = getTrack( second ), way = createRoute( [ F, W ] ), on = ( T, d, u ) => { const k = newKart( d, u ); k.h = T.surf( d, u, Infinity, {} ).h ?? 0; k.v = 30; stepKart( T, k, { steer: 0, gas: 1 } ); return !! k.padded; };
		let some = 0; for ( const p of W.pads ) { const s = p.s + p.len / 2, u = p.u ?? 0; if ( ! on( W, s, u ) ) continue; some ++; assert.ok( on( way, F.L + s, u ), `${ W.name }, come to from ${ F.name }: the pad at ${ s.toFixed( 0 ) }` ); }
		assert.ok( some > 2 ); for ( const p of F.pads ) { const s = p.s + p.len / 2; if ( s < W.L && ! W.pad( s, 0, 2 ) ) assert.ok( ! on( way, F.L + s, 0 ), 'and none where only the first has one' ); }

	}

} );
