// The driving, the walls, and that every track can be raced. node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { VERGE, CEIL, createTrack } from '../src/game/track.js';
import { newKart, stepKart, createDriver, bump, lapOf, HALF, DT, TOP, FAST, GIVES, KEPT } from '../src/game/kart.js';
import { SPEEDS } from '../src/game/race.js';
import { mulberry32 } from '../src/render/noise.js';

const inside = ( T, k ) => { assert.ok( [ k.d, k.u, k.h, k.v, k.w, k.a ].every( Number.isFinite ), 'a number' ); assert.ok( Math.abs( k.u ) <= T.wall( k.d ) - HALF + 0.08, `across ${ k.u } at ${ k.s }` ); assert.ok( k.h <= CEIL && k.h >= - 9.01, `height ${ k.h }` ); };

for ( const [ i, def ] of TRACKS.entries() ) {

	const T = getTrack( i );
	test( `${ def.name }: bends a kart can take, no part of it over or in another`, () => {

		for ( const q of T.S ) { assert.ok( Math.abs( q.kr ) < 1 / ( q.w + VERGE + 3 ), `too tight: ${ 1 / q.kr } m` ); assert.ok( q.ride || Math.abs( q.f[ 1 ] ) < 0.25, 'too steep' ); }
		// (held to it: up is never along the road, nor turns over faster than a kart can follow)
		T.S.forEach( ( q, i ) => { const b = T.S[ ( i + 1 ) % T.N ], c = q.n[ 0 ] * b.n[ 0 ] + q.n[ 1 ] * b.n[ 1 ] + q.n[ 2 ] * b.n[ 2 ]; assert.ok( Math.abs( q.f[ 0 ] * q.up[ 0 ] + q.f[ 1 ] * q.up[ 1 ] + q.f[ 2 ] * q.up[ 2 ] ) < 0.5, `up is ahead at ${ i }` ); assert.ok( c > Math.cos( 0.07 ), `turns over too fast at ${ i }` ); } );
		for ( let s = - 60; s < 40; s += 5 ) { const o = T.at( s ), a = T.at( 0 ); assert.ok( Math.abs( ( o.x - a.x ) * a.r[ 0 ] + ( o.z - a.z ) * a.r[ 2 ] ) < 2 && Math.abs( o.y - a.y ) < 1, `straight and level about the line, for the portal: ${ s }` ); }
		for ( let a = 0; a < T.N; a += 4 ) for ( let b = a + 60; b < T.N; b += 4 ) { if ( a + T.N - b < 60 ) continue; const p = T.S[ a ], q = T.S[ b ]; assert.ok( Math.hypot( p.p[ 0 ] - q.p[ 0 ], p.p[ 1 ] - q.p[ 1 ], p.p[ 2 ] - q.p[ 2 ] ) > p.wall + q.wall + 2, `${ a } near ${ b }` ); }

	} );
	test( `${ def.name }: a driver gets round, and a better one sooner`, () => {

		const run = ( skill ) => { const k = newKart( - 7, 0 ), drive = createDriver( { skill } ); let t = 0, falls = 0, walls = 0, drifts = 0; while ( lapOf( T, k ) < 3 && t < 200 ) { const was = k.out; stepKart( T, k, drive( T, k ) ); inside( T, k ); if ( k.out && ! was ) falls ++; if ( k.hit > 3 ) walls ++; if ( k.gave ) drifts ++; t += DT; } return { t, falls, walls, drifts }; };
		const good = run( 1 ), poor = run( 0.4 ); console.log( def.name, Math.round( T.L ) + ' m', good, poor );
		assert.ok( good.t < 110 && poor.t < 130 ); assert.equal( good.falls, 0 ); assert.ok( good.walls < 4 ); assert.ok( good.drifts > 2 ); assert.ok( good.t < poor.t );

	} );
	test( `${ def.name }: at every speed the same race, only sooner`, () => {

		const times = SPEEDS.map( ( [ , by ] ) => { const k = newKart( - 7, 0 ), drive = createDriver(); let t = 0; while ( lapOf( T, k ) < 3 && t < 200 ) { stepKart( T, k, drive( T, k ), DT * by ); inside( T, k ); assert.ok( ! k.out ); t += DT; } return t; } ); console.log( SPEEDS.map( ( [ n ], i ) => `${ n } ${ ( times[ i ] / 2 ).toFixed( 1 ) } s a lap` ).join( ', ' ) );
		times.forEach( ( t, i ) => assert.ok( Math.abs( t * SPEEDS[ i ][ 1 ] / times[ 1 ] - 1 ) < 0.03 ) );

	} );
	test( `${ def.name }: nobody leaves it, whatever they press and however they're thrown`, () => {

		const r = mulberry32( 5 );
		for ( let n = 0; n < 40; n ++ ) { const k = newKart( r() * T.L, ( r() - 0.5 ) * 10 ), i = { steer: 0, gas: 1, brake: false, drift: false }; for ( let q = 0; q < 6000; q ++ ) { if ( q % 40 === 0 ) Object.assign( i, { steer: r() * 2 - 1, gas: r() > 0.1, brake: r() < 0.1, drift: r() < 0.4 } ); if ( r() < 0.001 ) { k.v += 300 * ( r() - 0.3 ); k.w += 300 * ( r() - 0.5 ); k.vh += 80 * r(); k.ground = false; } stepKart( T, k, i, DT * SPEEDS[ n % SPEEDS.length ][ 1 ] ); inside( T, k ); } }

	} );

}
const T = getTrack( 0 ), run = ( k, i, s, each = () => {} ) => { for ( let t = 0; t < s; t += DT ) { stepKart( T, k, i ); each( k ); } };
const run2 = ( k, i, s ) => { for ( let t = 0; t < s; t += DT ) stepKart( ring, k, i ); };
test( 'top speed, and a boost over it', () => { const k = newKart( 10 ), drive = createDriver( { skill: 0.4 } ); k.d = 125; let best = 0; for ( let t = 0; t < 4; t += DT ) { stepKart( T, k, drive( T, k ) ); best = Math.max( best, k.v ); } assert.ok( best > TOP * 0.93 && best < TOP * 1.1, `${ best }` ); k.boost = 2; let fast = 0; run( k, drive( T, k ), 1, () => { fast = Math.max( fast, k.v ); } ); assert.ok( fast > TOP * 1.2 && fast < TOP * FAST * 1.02, `${ fast }` ); } );
const ring = createTrack( { name: 'ring', points: Array.from( { length: 12 }, ( _, i ) => [ 45 * Math.sin( i * Math.PI / 6 ), 0, 45 * Math.cos( i * Math.PI / 6 ), 9 ] ) } ), way = Math.sign( ring.at( 5 ).kr );
test( 'a drift: sparks while it is held, and a boost let go; steered harder it turns tighter', () => {

	const go = ( steer ) => { const k = newKart( 5 ); k.v = 28; run2( k, { steer: way, gas: 1, drift: true }, 0.2 ); const a = k.a, d = k.d; run2( k, { steer: way * steer, gas: 1, drift: true }, 0.5 ); return { k, turned: ( k.a - a + ring.at( 5 ).kr * ( k.d - d ) ) * way }; };
	assert.ok( go( 1 ).turned > go( - 1 ).turned + 0.4 );
	const { k } = go( - 0.5 ); run2( k, { steer: - way * 0.2, gas: 1, drift: true }, 0.7 ); assert.equal( k.slide, way ); assert.ok( k.level >= 1 );
	stepKart( ring, k, { steer: 0, gas: 1, drift: false } ); assert.ok( k.gave >= 1 && k.boost >= GIVES[ 0 ] - 0.01 );

} );
test( 'the jump: over at speed; too slow is into the water, and put back beyond it', () => { const g = T.ramps[ 0 ], k = newKart( g.s - 20 ); k.v = 30; run( k, { steer: 0, gas: 1 }, 2 ); assert.ok( ! k.out && k.d > g.s + g.len + g.gap ); const q = newKart( g.s + 2 ); q.v = 5; let fell = false; run( q, { steer: 0, gas: 0 }, 4, () => { fell ||= !! q.out; } ); if ( ! fell ) { const z = newKart( g.s + g.len + 2 ); z.ground = false; z.h = 0; run( z, { steer: 0, gas: 0 }, 3, () => { fell ||= !! z.out; } ); assert.ok( z.d > g.s + g.len + g.gap && ! z.out ); } assert.ok( fell ); } );
test( 'two karts side by side push each other apart, about the finish line too', () => { for ( const d of [ 200, 0 ] ) { const a = newKart( d, 0.4 ), b = newKart( d + 0.2 + T.L * 0, - 0.4 ); for ( let q = 0; q < 30; q ++ ) { bump( T, a, { ...b, vd: 0, vu: 0 } ); bump( T, b, { ...a, vd: 0, vu: 0 } ); } assert.ok( a.u - b.u > 1.7 ); } } );
test( 'a drift switched: let go, and the other way at once, keeps most of its charge; the same way, or late, does not', () => {

	const start = () => { const k = newKart( 5 ); k.v = 28; run2( k, { steer: way, gas: 1, drift: true }, 0.3 ); run2( k, { steer: 0, gas: 1, drift: true }, 1.1 ); assert.ok( k.level >= 1 ); return k; };
	const then = ( wait, steer ) => { const k = start(), charge = k.charge; run2( k, { steer, gas: 1, drift: false }, wait ); const given = k.boost; stepKart( ring, k, { steer, gas: 1, drift: true } ); return { k, charge, given }; };
	const { k, charge, given } = then( 0.12, - way ); assert.equal( k.slide, - way ); assert.ok( Math.abs( k.charge - charge * KEPT ) < 0.02 && k.linked ); assert.ok( given > 0.3 && k.boost === 0, 'its boost is not had twice' );
	const a = k.a; run2( k, { steer: - way, gas: 1, drift: true }, 0.24 ); assert.ok( ( k.a - a ) * - way > 0.3, 'it comes round' ); stepKart( ring, k, { steer: 0, gas: 1, drift: false } ); assert.ok( k.boost > 0.5 );
	for ( const q of [ then( 0.12, way ), then( 0.6, - way ) ] ) assert.ok( q.k.charge < 0.05 );

} );
