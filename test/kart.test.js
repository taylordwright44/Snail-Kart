// The driving, the walls, and that every track can be raced. node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { VERGE, CEIL, createTrack } from '../src/game/track.js';
import { newKart, stepKart, createDriver, bump, lapOf, HALF, DT, TOP, FAST, GIVES, KEPT, FLIP, COINS, strike, launch, speedAlong, speedOver } from '../src/game/kart.js';
import { SPEEDS } from '../src/game/race.js';
import { clock } from '../src/game/course.js';
import { mulberry32 } from '../src/render/noise.js';
import { drive } from './help.js';
import { tuned } from '../src/game/tune.js';

const inside = ( T, k ) => { assert.ok( [ k.d, k.u, k.h, k.v, k.w, k.a ].every( Number.isFinite ), 'a number' ); assert.ok( Math.abs( k.u ) <= ( T.round( k.d ) ? Math.PI * T.round( k.d ) : ( T.air( k.d )?.land && k.mode === 2 ? T.span( k.d ) : T.wall( k.d, k.u ) ) - ( T.round( k.d - 2 ) ? 0 : HALF ) ) + 0.08, `across ${ k.u } at ${ k.s }` ); assert.ok( k.h <= CEIL + 1e-6 && k.h >= - 9.01, `height ${ k.h }` ); };

for ( const [ i, def ] of TRACKS.entries() ) {

	const T = getTrack( i );
	test( `${ def.name }: big, with bends a kart can take, no part of it over or in another`, () => {

		assert.ok( T.L > 3000, `${ T.L }` );
		for ( const q of T.S ) { assert.ok( Math.abs( q.kr ) * ( q.wall + 3 ) < 1, `too tight: ${ 1 / q.kr } m` ); assert.ok( q.ride || Math.abs( q.f[ 1 ] ) < ( q.aloft ? 0.5 : 0.25 ), 'too steep' ); }
		// (held to it: up is never along the road, nor turns over faster than a kart can follow)
		T.S.forEach( ( q, i ) => { const b = T.S[ ( i + 1 ) % T.N ], c = q.n[ 0 ] * b.n[ 0 ] + q.n[ 1 ] * b.n[ 1 ] + q.n[ 2 ] * b.n[ 2 ]; assert.ok( Math.abs( q.f[ 0 ] * q.up[ 0 ] + q.f[ 1 ] * q.up[ 1 ] + q.f[ 2 ] * q.up[ 2 ] ) < 0.5, `up is ahead at ${ i }` ); assert.ok( c > Math.cos( 0.07 ), `turns over too fast at ${ i }` ); } );
		for ( let s = - 60; s < 40; s += 5 ) { const o = T.at( s ), a = T.at( 0 ); assert.ok( Math.abs( ( o.x - a.x ) * a.r[ 0 ] + ( o.z - a.z ) * a.r[ 2 ] ) < 2 && Math.abs( o.y - a.y ) < 1, `straight and level about the line, for the portal: ${ s }` ); }
		for ( let a = 0; a < T.N; a += 4 ) for ( let b = a + 60; b < T.N; b += 4 ) { const p = T.S[ a ], q = T.S[ b ], apart = p.wall + q.wall, over = p.up[ 1 ] > 0.7 && q.up[ 1 ] > 0.7 && Math.abs( p.p[ 1 ] - q.p[ 1 ] ) > 34; if ( over ) continue; /* (well over it: room for a tube's whole height) */ if ( Math.min( b - a, a + T.N - b ) < 2.2 * apart + 30 ) continue; assert.ok( Math.hypot( p.p[ 0 ] - q.p[ 0 ], p.p[ 1 ] - q.p[ 1 ], p.p[ 2 ] - q.p[ 2 ] ) > apart + 2, `${ a } near ${ b }` ); }

	} );
	test( `${ def.name }: a driver gets round, drifting and flipping, and a better one sooner`, () => {

		// (by chance they go this way or that: a few of each)
		const few = ( skill ) => { const l = [ 1, 2, 3, 4 ].map( ( seed ) => drive( T, { skill, seed, each: ( k ) => inside( T, k ) } ) ), sum = ( n ) => l.reduce( ( t, q ) => t + q[ n ], 0 ) / l.length; return { t: sum( 't' ), falls: sum( 'falls' ), walls: sum( 'walls' ), drifts: sum( 'drifts' ), flips: sum( 'flips' ) }; };
		const good = few( 1 ), poor = few( 0.4 ); console.log( def.name, Math.round( T.L ) + ' m', JSON.stringify( [ good, poor ] ) );
		assert.ok( good.t < Math.max( 115, T.L / 42.5 ) && poor.t < Math.max( 130, T.L / 38 ) ); /* (a long one may take longer) */ assert.ok( good.falls <= 1 && good.walls < Math.max( 6, T.L * 0.0015 ) ); assert.ok( good.drifts > 4 && good.flips >= 1 ); assert.ok( good.t < poor.t );

	} );
	test( `${ def.name }: at every speed the same race, only sooner`, () => { const at = ( by ) => [ 1, 2, 3 ].reduce( ( t, seed ) => t + drive( T, { seed, by, most: 320 } ).t * by / 3, 0 ), one = at( 1 ); for ( const [ n, by ] of SPEEDS ) assert.ok( Math.abs( at( by ) / one - 1 ) < 0.08, `${ n }: ${ at( by ) } for ${ one }` ); } );
	test( `${ def.name }: nobody leaves it, whatever they press and however they're thrown`, () => {

		const r = mulberry32( 5 );
		for ( let n = 0; n < 40; n ++ ) { const k = newKart( r() * T.L, ( r() - 0.5 ) * 10 ), i = { steer: 0, gas: 1, brake: false, drift: false, lift: 0 }; for ( let q = 0; q < 6000; q ++ ) { clock.t += DT; if ( q % 40 === 0 ) Object.assign( i, { steer: r() * 2 - 1, gas: r() > 0.1, brake: r() < 0.1, drift: r() < 0.4, lift: r() * 2 - 1 } ); if ( r() < 0.001 ) { k.v += 300 * ( r() - 0.3 ); k.w += 300 * ( r() - 0.5 ); k.vh += 80 * r(); k.ground = false; } if ( r() < 0.001 ) strike( k ); stepKart( T, k, i, DT * SPEEDS[ n % SPEEDS.length ][ 1 ] ); inside( T, k ); } }

	} );
	test( `${ def.name }: wherever anyone falls, they're put on firm ground, off the hazards' way in a moment`, () => { for ( let s = 0; s < T.L; s += 7 ) { const p = T.firm( s ); assert.ok( T.air( p.s ) || T.floor( p.s, p.u, 0.1 ) !== null, `${ s }` ); assert.ok( p.s - s < 150, `${ s } → ${ p.s }` ); } } );
	test( `${ def.name }: every coin and box can be come by: over something, within the walls, in no rock`, () => { assert.ok( T.coins.length > 150 && T.boxes.length > 15 ); for ( const c of [ ...T.coins, ...T.boxes ] ) { assert.ok( T.round( c.s ) || Math.abs( c.u ) < ( c.h > 3 && T.air( c.s )?.land ? T.span( c.s ) : T.wall( c.s, c.u ) ) - 0.8, `${ c.s } ${ c.u }` ); assert.ok( ! T.rock( c.s, c.u, c.h - 1 ), `in a rock: ${ c.s } ${ c.u }` ); } } );

}
const T = getTrack( 0 ), run = ( k, i, s, each = () => {} ) => { for ( let t = 0; t < s; t += DT ) { stepKart( T, k, i ); each( k ); } };
const run2 = ( k, i, s ) => { for ( let t = 0; t < s; t += DT ) stepKart( ring, k, i ); };
test( 'top speed, and a boost over it', () => { clock.t = 0; const k = newKart( 10 ), drive = createDriver( { skill: 0.4, rand: mulberry32( 3 ) } ); k.d = 125; let best = 0; for ( let t = 0; t < 6.5; t += DT ) { stepKart( T, k, drive( T, k ) ); if ( t < 2 ) assert.ok( k.v < TOP * 0.8, 'it takes a while' ); best = Math.max( best, k.v ); } assert.ok( best > TOP * 0.93 && best < TOP * 1.1, `${ best }` ); k.boost = 2; let fast = 0; run( k, drive( T, k ), 1, () => { fast = Math.max( fast, k.v ); } ); assert.ok( fast > TOP * 1.2 && fast < TOP * FAST * 1.02, `${ fast }` ); } );
const ring = createTrack( { name: 'ring', points: Array.from( { length: 12 }, ( _, i ) => [ 45 * Math.sin( i * Math.PI / 6 ), 0, 45 * Math.cos( i * Math.PI / 6 ), 9 ] ) } ), way = Math.sign( ring.at( 5 ).kr );
test( 'a drift: sparks while it is held, and a boost let go; steered harder it turns tighter', () => {

	const go = ( steer ) => { const k = newKart( 5 ); k.v = 28; run2( k, { steer: way, gas: 1, drift: true }, 0.2 ); const a = k.a, d = k.d; run2( k, { steer: way * steer, gas: 1, drift: true }, 0.5 ); return { k, turned: ( k.a - a + ring.at( 5 ).kr * ( k.d - d ) ) * way }; };
	assert.ok( go( 1 ).turned > go( - 1 ).turned + 0.4 );
	const { k } = go( - 0.5 ); run2( k, { steer: - way * 0.2, gas: 1, drift: true }, 0.7 ); assert.equal( k.slide, way ); assert.ok( k.level >= 1 );
	stepKart( ring, k, { steer: 0, gas: 1, drift: false } ); assert.ok( k.gave >= 1 && k.boost >= GIVES[ 0 ] - 0.01 );

} );
test( 'a drift is steered: in, tight; let go, about a bend; out, nearly straight; a tap is some of it', () => {

	const how = ( plan ) => { const k = newKart( 5 ); k.v = 30; run2( k, { steer: way, gas: 1, drift: true }, 0.35 ); let turned = 0; for ( let t = 0; t < 1.2; t += DT ) { const a = k.a, d = k.d; k.u = 0; stepKart( ring, k, { steer: way * plan( t ), gas: 1, drift: true } ); if ( t > 0.6 ) turned += ( k.a - a + ring.at( d ).kr * ( k.d - d ) ) * way; } assert.equal( k.slide, way ); return turned / 0.6; };
	const tight = how( () => 1 ), mid = how( () => 0 ), wide = how( () => - 1 ), tap = how( ( t ) => ( t % 0.3 < 0.1 ? 1 : 0 ) ), half = how( () => 0.5 );
	assert.ok( tight > mid * 1.8 && wide < mid * 0.25 && wide >= 0, `${ tight } ${ mid } ${ wide }` ); assert.ok( tap > mid * 1.05 && tap < tight * 0.75 && half > mid * 1.2 && half < tight * 0.85, `${ tap } ${ half }` );

} );
test( 'a gap: over at speed; too slow is down it, three coins the poorer, and put back beyond it', () => {

	for ( const def of TRACKS.keys() ) { const T = getTrack( def ); for ( const g of T.tops.filter( ( q ) => q.ramp && q.gap && ! q.w ) ) {

		const k = newKart( g.s - 15 ); k.v = TOP * 0.95; for ( let t = 0; t < 1.7; t += DT ) { stepKart( T, k, { steer: 0, gas: 1 } ); assert.ok( ! k.out, `${ T.name } ${ g.s }` ); } assert.ok( k.d > g.s + g.len + g.gap );
		const z = newKart( g.s + g.len + 2 ); z.ground = false; z.coins = 5; let fell = false; for ( let t = 0; t < 3; t += DT ) { stepKart( T, z, { steer: 0, gas: 0 } ); fell ||= !! z.out; } assert.ok( fell && ! z.out && z.d > g.s + g.len + g.gap && z.coins === 2 );

	} }

} );
test( 'flips: landed, a boost, more for more; caught half way, a stumble; a tap on the ground is no flip', () => {

	const go = ( up, taps ) => { const k = newKart( 5 ); k.v = 25; launch( k, up ); let did = 0, botched = false, n = 0; for ( let t = 0; t < 2.5 && ! ( k.ground && t > 0.2 ); t += DT ) { const tap = taps.some( ( q ) => Math.abs( q - t ) < DT * 2 ); stepKart( ring, k, { steer: 0, gas: 1, drift: tap } ); did += k.did; botched ||= k.botched; n ++; } return { did, botched, boost: k.boost }; };
	const one = go( 12, [ 0.2 ] ), two = go( 14, [ 0.15, 0.2 + FLIP ] ); assert.deepEqual( [ one.did, one.botched, two.did, two.botched ], [ 1, false, 2, false ] ); assert.ok( two.boost > one.boost && one.boost > 0.5 );
	const late = go( 12, [ 24 / 26 - 0.15 ] ); assert.ok( late.botched && ! late.did && ! late.boost );

} );
test( 'a stick pushed flips too, without the drift, and never where it couldn\'t be landed', () => {

	const go = ( up, from, trick, till = from + 0.03 ) => { const k = newKart( 5 ); k.v = 25; launch( k, up ); let did = 0, botched = false, way = 0, slid = false; for ( let t = 0; t < 2.5 && ! ( k.ground && t > 0.2 ); t += DT ) { stepKart( ring, k, { steer: 0, gas: 1, drift: false, trick: t > from && t < till ? trick : 0 } ); did += k.did; botched ||= k.botched; way ||= k.flip; slid ||= k.held || !! k.slide; } return { did, botched, way, slid }; };
	for ( const w of [ 1, 2, 3, 4 ] ) assert.deepEqual( go( 12, 0.2, w ), { did: 1, botched: false, way: w, slid: false } );
	for ( let from = 0.1; from < 1.1; from += 0.03 ) assert.ok( ! go( 14, from, 1 ).botched, `pushed ${ from.toFixed( 2 ) } s in` ); assert.equal( go( 12, 24 / 26 - 0.15, 1 ).did, 0, 'too late: just steering' );
	const k = newKart( 5 ); k.v = 25; for ( let t = 0; t < 0.5; t += DT ) stepKart( ring, k, { steer: 0, gas: 1, trick: 1 } ); assert.equal( k.turns, 0, 'on the ground, nothing' );

} );
test( 'a flip to the side goes that way, and stops there; one forward stays in line', () => {

	const go = ( steer ) => { const k = newKart( 60 ), T0 = getTrack( 0 ); k.v = 30; launch( k, 13 ); let at = null; for ( let t = 0; t < 0.95; t += DT ) { stepKart( T0, k, { steer: t > 0.1 && t < 0.13 ? steer : 0, gas: 1, drift: t > 0.1 && t < 0.13 } ); if ( at === null && t > 0.6 ) at = k.u; } return [ k.u, k.u - at ]; };
	const r = go( 1 ), l = go( - 1 ), f = go( 0 ); assert.ok( r[ 0 ] > 2.8 && r[ 0 ] < 5 && l[ 0 ] < - 2.8 && l[ 0 ] > - 5 && Math.abs( f[ 0 ] ) < 0.5 && Math.abs( r[ 1 ] ) < 0.8, JSON.stringify( [ r, l, f ] ) );

} );
test( 'hit: spun round, slower, three coins gone; a bubble takes it once; gold feels nothing; not twice at once', () => {

	const k = Object.assign( newKart( 5 ), { v: 30, coins: 5 } ); assert.ok( strike( k ) ); assert.ok( k.coins === 2 && k.v < 24 && k.v > 18 && k.dizzy > 1 ); assert.ok( ! strike( k ) ); for ( let t = 0; t < 1.2; t += DT ) { stepKart( ring, k, { steer: 0, gas: 1 } ); assert.ok( k.v > 10, `it slides on: ${ k.v }` ); } assert.ok( ! k.dizzy && ! strike( k ), 'and none for a moment after' );
	const b = Object.assign( newKart( 5 ), { bubble: 5, coins: 5 } ); assert.ok( ! strike( b ) && ! b.bubble && b.coins === 5 && b.popped ); assert.ok( ! strike( Object.assign( newKart( 5 ), { star: 3 } ) ) );

} );
test( 'into a wall, however straight, or a rock: slowed and off along the road, never stopped', () => {

	for ( const deg of [ 20, 45, 70, 90 ] ) { const k = Object.assign( newKart( 125, T.wall( 125 ) - 2 ), { v: 34, a: deg * Math.PI / 180 } ); let hit = 0, least = 99; for ( let t = 0; t < 1; t += DT ) { stepKart( T, k, { steer: 0, gas: 1 } ); hit = Math.max( hit, k.hit ); least = Math.min( least, Math.hypot( k.v, k.w ) ); } assert.ok( hit > 5 && least > 10 && speedAlong( k ) > 12, `${ deg }: ${ least } ${ speedAlong( k ) }` ); }
	const B = getTrack( 3 ), q = B.near( [ ...Array( 370 ).keys() ].map( ( i ) => i * 10 ).find( ( s ) => B.near( s ).rocks.length ) ).rocks[ 0 ], k = Object.assign( newKart( q.s - 15, q.u ), { v: 34 } ); for ( let t = 0; t < 2.5; t += DT ) stepKart( B, k, { steer: 0, gas: 1 } ); assert.ok( k.d > q.s + 12, `round it: ${ k.d - q.s }` );

} );
test( 'coins: faster with more, up to a hundred', () => { const top = ( coins ) => { const k = Object.assign( newKart( 20 ), { coins } ); let v = 0; for ( let t = 0; t < 12; t += DT ) { k.u = 0; k.a = 0; k.d = 20; stepKart( T, k, { steer: 0, gas: 1 } ); v = Math.max( v, k.v ); } return v; }; assert.equal( COINS, 100 ); assert.ok( top( 100 ) > top( 0 ) * 1.06 && top( 100 ) < top( 0 ) * 1.08 && top( 20 ) > top( 0 ) * 1.02 && top( 60 ) > top( 20 ) ); } );
test( 'run into from behind: nobody is held there; the one with more behind it goes by, faster, the other slower and aside', () => {

	const ram = ( front, back, by ) => { const a = Object.assign( newKart( 60, 0, tuned( front ) ), { v: 30, pace: 0.85 } ), b = Object.assign( newKart( 56.5, 0, tuned( back ) ), { v: 30 + by } ), T0 = getTrack( 0 ); let won = 0, lost = 0, early = 0; for ( let t = 0; t < 1.6; t += DT ) { for ( const k of [ a, b ] ) stepKart( T0, k, { steer: 0, gas: 1 } ); const as = ( k ) => ( { d: k.d, u: k.u, h: k.h, vd: speedAlong( k ), vu: speedOver( k ), m: k.tune.mass, b: k.boost > 0 } ), p = as( a ), q = as( b ); bump( T0, a, q ); bump( T0, b, p ); won ||= b.won ? 1 : a.won ? - 1 : 0; lost ||= a.shoved ? 1 : b.shoved ? - 1 : 0; if ( won && ! early && t > 0.5 ) early = speedAlong( b ) - speedAlong( a ); a.shoved = b.shoved = 0; a.won = b.won = false; } return { a, b, won, lost, early }; };
	const E = [ 3, 3, 3, 3, 3 ]; for ( const by of [ 1.5, 4, 10 ] ) { const r = ram( E, E, by ); assert.ok( r.won === 1 && r.lost === 1 && r.b.d > r.a.d + 2.3 && r.early > 4 && Math.abs( r.a.u - r.b.u ) > 1.9, `${ by }: ${ r.b.d - r.a.d } ${ r.early }` ); }
	const r = ram( [ 3, 2, 6, 3, 1 ], [ 6, 3, 0, 3, 3 ], 4 ); assert.ok( r.won === - 1 && r.lost === - 1 && r.a.d > r.b.d, 'the heavy one in front wins' );

} );
test( 'a hole: driven over it, down; hopped at its edge, over; by its rim, no harm', () => {

	const T0 = getTrack( 0 ), q = T0.holes.find( ( h ) => ! h.over ); const go = ( hop, u = q.u, v = 36 ) => { const k = Object.assign( newKart( q.s - 14, u ), { v } ); for ( let t = 0; t < 1.1; t += DT ) { k.a = 0; k.u = u; stepKart( T0, k, { steer: 0, gas: 1, drift: hop && k.d > q.s - 1.5 } ); if ( k.out ) return false; } return true; };
	for ( const v of [ 25, 36, 48 ] ) assert.ok( ! go( false, q.u, v ), `${ v }` ); assert.ok( go( true ) ); assert.ok( go( false, q.u + q.w - 0.3 ) );

} );
test( 'two karts side by side push each other apart, about the finish line too', () => { for ( const d of [ 200, 0 ] ) { const a = newKart( d, 0.4 ), b = newKart( d + 0.2 + T.L * 0, - 0.4 ); for ( let q = 0; q < 30; q ++ ) { bump( T, a, { ...b, vd: 0, vu: 0 } ); bump( T, b, { ...a, vd: 0, vu: 0 } ); } assert.ok( a.u - b.u > 1.7 ); } } );
const meet = ( A, B, s = 0.5 ) => { const a = Object.assign( newKart( 125, 0, tuned( A.tune ) ), { v: 28 }, A ), b = Object.assign( newKart( 125, 0, tuned( B.tune ) ), { v: 28 }, B ); let shoved = [ 0, 0 ], won = [ false, false ]; a.tune = tuned( A.tune ); b.tune = tuned( B.tune ); for ( let t = 0; t < s; t += DT ) { for ( const k of [ a, b ] ) stepKart( T, k, { steer: 0, gas: 1 } ); const as = ( k ) => ( { d: k.d, u: k.u, h: k.h, vd: speedAlong( k ), vu: speedOver( k ), m: k.tune.mass, b: k.boost > 0 } ), p = as( a ), q = as( b ); bump( T, a, q ); bump( T, b, p ); [ a, b ].forEach( ( k, i ) => { shoved[ i ] ||= k.shoved; won[ i ] ||= k.won; } ); } return { a, b, shoved, won }; };
test( 'run into from the side: thrown well aside, coins lost to whoever did it; the heavier hardly', () => {

	const even = meet( { u: 0, coins: 9 }, { u: 2.2, w: - 7, coins: 9 } ); assert.ok( even.a.u < - 0.9 && even.a.coins === 6 && even.b.coins === 11 && even.shoved[ 0 ] && even.won[ 1 ], JSON.stringify( [ even.a.u, even.a.coins, even.b.coins ] ) );
	const big = meet( { u: 0, tune: [ 3, 2, 6, 3, 1 ] }, { u: 2.2, w: - 7, tune: [ 6, 3, 0, 3, 3 ] } ); assert.ok( Math.abs( big.a.u ) < Math.abs( even.a.u ) * 0.6 && ! big.shoved[ 0 ] && big.b.u > even.b.u, `${ big.a.u } ${ even.a.u }` );
	const back = meet( { d: 128, v: 24 }, { d: 125, v: 40, boost: 1 } ); assert.ok( back.shoved[ 0 ] && back.won[ 1 ] ); assert.ok( back.a.v > 24 );

} );
test( 'a drift switched: let go, and the other way at once, keeps most of its charge; the same way, or late, does not', () => {

	const start = () => { const k = newKart( 5 ); k.v = 28; run2( k, { steer: way, gas: 1, drift: true }, 0.3 ); run2( k, { steer: 0, gas: 1, drift: true }, 1.1 ); assert.ok( k.level >= 1 ); return k; };
	const then = ( wait, steer ) => { const k = start(), charge = k.charge; run2( k, { steer, gas: 1, drift: false }, wait ); const given = k.boost; stepKart( ring, k, { steer, gas: 1, drift: true } ); return { k, charge, given }; };
	const { k, charge, given } = then( 0.12, - way ); assert.equal( k.slide, - way ); assert.ok( Math.abs( k.charge - charge * KEPT ) < 0.02 && k.linked ); assert.ok( given > 0.3 && k.boost === 0, 'its boost is not had twice' );
	const a = k.a; run2( k, { steer: - way, gas: 1, drift: true }, 0.24 ); assert.ok( ( k.a - a ) * - way > 0.3, 'it comes round' ); stepKart( ring, k, { steer: 0, gas: 1, drift: false } ); assert.ok( k.boost > 0.5 );
	for ( const q of [ then( 0.12, way ), then( 0.6, - way ) ] ) assert.ok( q.k.charge < 0.05 );

} );
