// The sea, the air, hoops, slipstreams, and the start
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { SKY } from '../src/game/track.js';
import { newKart, stepKart, createDriver, draft, bump, speedAlong, speedOver, lapOf, DT, TOW } from '../src/game/kart.js';
import { createRev } from '../src/game/rev.js';
const T = getTrack( TRACKS.findIndex( ( t ) => t.air ) ), sea = T.seas[ 0 ], air = T.airs[ 0 ], run = ( k, i, s, each = () => {} ) => { for ( let t = 0; t < s; t += DT ) { stepKart( T, k, i ); each(); } };

test( 'the sea lies flat at its level, all the way across', () => { for ( let s = sea.s + 16; s < sea.s + sea.len - 16; s += 3 ) for ( const u of [ - 12, 0, 12 ] ) assert.ok( Math.abs( T.place( s, u, 0 )[ 1 ] - T.def.water ) < 0.12, `${ s } ${ u } ${ T.place( s, u, 0 )[ 1 ] }` ); } );
test( 'a boat slides wider than a kart; a plane climbs, dives, holds its height, and is never past the top or under its way', () => {

	const slid = ( d ) => { const q = newKart( d ); q.v = 20; q.w = 8; for ( let i = 0; i < 18; i ++ ) stepKart( T, q, { steer: 0, gas: 1 } ); return q.w; }; assert.ok( slid( sea.s + 60 ) > slid( 20 ) * 1.5 );
	const k = newKart( air.s + 60 ); k.v = 25; run( k, { steer: 0, gas: 0, lift: 1 }, 2, () => assert.ok( k.h <= SKY + 1e-6 ) ); assert.ok( k.h > SKY - 0.5 && k.v > 20 ); run( k, { steer: 0, gas: 0, lift: - 1 }, 0.4 ); const h = k.h; assert.ok( h < SKY - 1.5 );
	run( k, { steer: 0, gas: 0, lift: 0 }, 0.6 ); const l = k.h; run( k, { steer: 0, gas: 0, lift: 0 }, 0.5 ); assert.ok( Math.abs( k.h - l ) < 0.4 ); run( k, { steer: 0, gas: 0, lift: - 1 }, 1.5, () => assert.ok( k.h >= 0 ) ); assert.equal( k.h, 0 ); assert.ok( ! k.out );

} );
test( 'brought down to the road at the end of a flight, however high; stood still in the air, it goes on', () => {

	const k = newKart( air.s + air.len - 60 ), d = createDriver(); k.v = 30; k.h = SKY; let land = 0; for ( let t = 0; t < 4; t += DT ) { stepKart( T, k, { ...d( T, k ), lift: 1 } ); if ( ! land && k.ground ) land = k.landed; } assert.ok( k.ground && k.mode === 0 && ! k.out && land < 9, `${ land }` );
	const q = newKart( air.s + 100 ); run( q, { steer: 0, gas: 0, lift: 0 }, 2 ); assert.ok( q.v > 15 );

} );
test( 'a good driver goes through the hoops, and is the faster for each', () => { const k = newKart( air.s - 60 ), d = createDriver(); k.v = 28; let n = 0; while ( k.d < air.s + air.len ) { stepKart( T, k, d( T, k ) ); if ( k.hooped ) { n ++; assert.ok( k.boost > 0.9 ); } } assert.ok( n >= T.hoops.length - 1, `${ n } of ${ T.hoops.length }` ); } );
test( 'a slipstream: pulled along, then thrown forward; not beside, too far behind, or behind someone slow', () => {

	const after = ( ahead, over, v = 30, s = 1.6 ) => { const k = newKart( 20 ); k.v = 28; const o = { d: 20 + ahead, u: over, h: 0, vd: v }; let slung = 0, tow = 0; for ( let t = 0; t < s; t += DT ) { draft( T, k, [ o ] ); if ( k.slung ) slung ++; tow = Math.max( tow, k.tow ); k.boost = Math.max( 0, k.boost - DT ); } return { slung, tow }; };
	assert.equal( after( 6, 0.5 ).slung, 1 ); assert.ok( after( 6, 0.5 ).tow > 0.9 ); for ( const q of [ after( 6, 3 ), after( TOW.to + 2, 0 ), after( - 6, 0 ), after( 6, 0, 5 ) ] ) assert.ok( q.slung === 0 && q.tow === 0 );

} );
test( 'the start: nothing, good, perfect, too much; eased off, it falls again', () => { const at = ( s ) => { const V = createRev(); for ( let t = 0; t < s; t += 1 / 60 ) V.update( 1 / 60, true ); return V; }; assert.deepEqual( [ 0.4, 1.05, 1.27, 2 ].map( ( s ) => at( s ).start().boost ), [ 0, 0.9, 1.7, 0 ] ); assert.ok( at( 2 ).start().spin > 0 ); const V = at( 2 ); for ( let i = 0; i < 15; i ++ ) V.update( 1 / 60, false ); assert.equal( V.start().name, 'Perfect start!' ); } );
test( 'all the way round twice, by boat and by wing', () => { const k = newKart( - 7 ), d = createDriver(), seen = new Set(); let t = 0; while ( lapOf( T, k ) < 3 && t < 120 ) { stepKart( T, k, d( T, k ) ); seen.add( k.mode ); t += DT; } assert.equal( seen.size, 3 ); assert.ok( t < 90 ); } );
test( 'six karts racing in a bunch: bumps never fling anyone', () => {

	for ( let n = 0; n < TRACKS.length; n ++ ) { const T = getTrack( n ), A = [ 1, 0.95, 0.9, 0.7, 0.45, 1 ].map( ( skill, i ) => { const g = T.grid( i ); return { k: newKart( g.d, g.u ), drive: createDriver( { skill, lane: ( i - 2 ) * 1.3 } ) }; } );
		for ( let t = 0; t < 45; t += DT ) for ( const a of A ) { stepKart( T, a.k, a.drive( T, a.k ) ); const them = A.filter( ( b ) => b !== a ).map( ( { k } ) => ( { d: k.d, u: k.u, h: k.h, vd: speedAlong( k ), vu: speedOver( k ) } ) ); draft( T, a.k, them ); for ( const o of them ) { const was = Math.abs( speedOver( a.k ) ), v = a.k.v; bump( T, a.k, o ); assert.ok( Math.abs( speedOver( a.k ) ) < Math.max( was, 7 ) + 4, `${ T.name } ${ t }` ); assert.ok( a.k.v < Math.max( v, 48 ) + 3 ); } }
		for ( const { k } of A ) assert.ok( k.d > 1000, `${ T.name }: ${ k.d }` ); }

} );
