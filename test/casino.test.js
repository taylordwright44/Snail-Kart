// The casino: traffic with a way through it, reels, tables that turn, flippers and bumpers, cards that go in turn, dice, and its two songs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { arm, clock, crumble, reel } from '../src/game/course.js';
import { DT, createDriver, newKart, stepKart } from '../src/game/kart.js';
import { createRoute } from '../src/game/route.js';
import { drumOf } from '../src/render/city-view.js';

const T = getTrack( TRACKS.findIndex( ( q ) => q.theme === 'casino' ) ), all = ( kind ) => T.hazards.filter( ( q ) => q.kind === kind );
test( 'traffic: never right across the road, always a way through; a kart is knocked once by a car, and gets on', () => {

	const l = all( 'car' ); assert.ok( l.length > 30 && l.some( ( q ) => q.way > 0 ) && l.some( ( q ) => q.way < 0 ) );
	for ( let s = 0; s < T.L; s += 4 ) { const here = l.filter( ( q ) => s > q.s && s < q.s + q.len ); if ( ! here.length ) continue; const W = T.wall( s ); for ( let t = 0; t < 40; t += 0.5 ) {

		const us = here.map( ( q ) => T.where( q, t, {} ) ).filter( ( o ) => o.on !== false && Math.abs( o.s - s ) < 3 ).map( ( o ) => o.u ).sort( ( a, b ) => a - b ), edges = [ - W, ...us, W ]; let most = 0; for ( let i = 1; i < edges.length; i ++ ) most = Math.max( most, edges[ i ] - edges[ i - 1 ] - ( i > 1 ? 1.25 : 0 ) - ( i < edges.length - 1 ? 1.25 : 0 ) ); assert.ok( most > 3.4, `${ s.toFixed( 0 ) } at ${ t }: ${ most }` );

	} }
	const q = l.find( ( o ) => o.way < 0 && o.len > 300 ); clock.t = 0; while ( ! ( T.where( q, clock.t, {} ).s < q.s + q.len * 0.6 && T.where( q, clock.t, {} ).s > q.s + q.len * 0.5 ) ) clock.t += 0.05; const k = newKart( T.where( q, clock.t, {} ).s - 20, q.u ); k.v = 34; let hits = 0; const from = k.d; for ( let i = 0; i < 360; i ++ ) { clock.t += DT; stepKart( T, k, { steer: 0, gas: 1 } ); if ( k.hurt ) hits ++; } clock.t = 0; assert.equal( hits, 1 ); assert.ok( k.d > from + 25 );

} );
test( 'a truck with a ramp: up its back from behind and off its front, high enough to flip; from its side, only a shove', () => {

	const q = T.tops.find( ( o ) => o.train && o.rise ); assert.ok( q ); const each = q.long + q.gap;
	for ( const v of [ 26, 34, 42, 50 ] ) for ( const u of [ - 1.1, 0, 1.1 ] ) for ( const t0 of [ 10, 11.7 ] ) { const x = ( t0 * q.speed ) % each + each, k = newKart( q.s + x - 14, q.u + u ); k.v = v; let ramped = 0, high = 0, big = false, landed = false; for ( let i = 0; i < 480 && ! landed; i ++ ) { clock.t = t0 + i * DT; k.u = q.u + u; stepKart( T, k, { steer: 0, gas: 1 } ); if ( k.ramped ) ramped ++; high = Math.max( high, k.h ); big ||= k.big && ! k.ground; if ( ramped && k.ground ) landed = true; assert.ok( ! k.out && ! k.hurt ); } assert.ok( ramped === 1 && big && landed && high > 4, `${ v } ${ u }: ${ ramped } ${ high }` ); }
	{ const t0 = 10, x = ( t0 * q.speed ) % each + each, k = newKart( q.s + x + 8, q.u - q.w - 1.6 ); k.v = 14; let up = 0; for ( let i = 0; i < 60; i ++ ) { clock.t = t0 + i * DT; stepKart( T, k, { steer: 1, gas: 1 } ); up = Math.max( up, k.h ); } assert.ok( up < 1 && k.u < q.u ); }
	clock.t = 0;

} );
test( 'a slot machine: always a reel that is down, for long enough to get to it; through there it pays, into a reel it does not', () => {

	const l = all( 'slot' ); assert.equal( l.length, 2 );
	for ( const q of l ) {

		const open = [ 0, 0, 0 ]; for ( let t = 0; t < q.every; t += 0.02 ) { const down = [ 0, 1, 2 ].filter( ( i ) => reel( q, i, t ) > 0.7 ); assert.ok( down.length >= 1, `${ t }` ); for ( const i of down ) open[ i ] += 0.02; } assert.ok( open.every( ( v ) => v > 2 ), `${ open }` );
		for ( let i = 0; i < 3; i ++ ) for ( const want of [ true, false ] ) { let t = 0; const at = ( x ) => reel( q, i, x + 0.35 ); while ( want ? at( t ) < 1 || reel( q, i, t + 0.6 ) < 1 : at( t ) > 0 || reel( q, i, t + 0.6 ) > 0 ) t += 0.02; const k = newKart( q.s - 12, ( i - 1 ) * q.half * 0.66 ), u = k.u; k.v = 34; k.coins = 0; let paid = 0, hurt = 0; for ( let n = 0; n < 90; n ++ ) { clock.t = t + n * DT; k.u = u; stepKart( T, k, { steer: 0, gas: 1 } ); if ( k.paid ) paid ++; if ( k.hurt === 'slot' ) hurt ++; } assert.deepEqual( [ paid, hurt ], want ? [ 1, 0 ] : [ 0, 1 ], `${ i } ${ want }` ); if ( want ) assert.ok( k.coins >= 7 ); }

	}
	clock.t = 0;

} );
test( 'a roulette table takes round who stands on it, its own way, and lets nobody off its edge; on the second lap too', () => {

	assert.equal( T.def.spins.length, 2 ); const R = createRoute( [ T, T ] );
	for ( const q of T.def.spins ) for ( const [ W, from ] of [ [ T, 0 ], [ R, T.L ] ] ) for ( const [ ds, u ] of [ [ - 20, 25 ], [ 20, - 25 ], [ 0, 30 ] ] ) { const k = newKart( from + q.s + ds, u ), a = Math.atan2( u, ds ); clock.t = 0.01; k.ghost = 9; let turned = 0, was = a; for ( let i = 0; i < 240; i ++ ) { k.v = 0; k.ghost = 9; stepKart( W, k, { steer: 0, gas: 0 } ); const b = Math.atan2( k.u, W.gap( k.d, from + q.s ) ); turned += Math.atan2( Math.sin( b - was ), Math.cos( b - was ) ); was = b; assert.ok( Math.abs( k.u ) < T.wall( T.wrap( k.d ) ) ); } assert.ok( Math.abs( turned - q.rate * 2 ) < 0.09, `${ turned } for ${ q.rate * 2 }` ); assert.ok( Math.abs( Math.hypot( k.u, W.gap( k.d, from + q.s ) ) - Math.hypot( ds, u ) ) < 2.5 ); }
	for ( const q of all( 'orb' ) ) for ( let t = 0; t < Math.abs( q.every ); t += 0.2 ) { const o = T.where( q, t, {} ); assert.ok( Math.abs( o.u ) + q.r < T.wall( o.s ) + 0.5, `${ o.s } ${ o.u }` ); assert.notEqual( T.floor( o.s, o.u, 0 ), null ); }
	clock.t = 0;

} );
test( 'pinball: a flipper swinging throws a kart up and over, away from its side; at rest there is room by it; a bumper sends it off and scores', () => {

	const l = all( 'flipper' ); assert.equal( l.length, 8 );
	for ( const q of l ) { let swing = 0; while ( ! ( arm( q, swing ).fast && arm( q, swing ).k > 0.4 ) ) swing += 0.01; const o = arm( q, swing ), k = newKart( q.s + o.s * 0.6 - 1.2, q.u + o.u * 0.6 ); k.v = 30; clock.t = swing; let flung = false, high = 0; for ( let i = 0; i < 200; i ++ ) { clock.t += DT; stepKart( T, k, { steer: 0, gas: 1 } ); flung ||= k.flung; high = Math.max( high, k.h ); assert.ok( ! k.out && Math.abs( k.u ) < T.wall( T.wrap( k.d ) ) ); } assert.ok( flung && high > 1, `${ q.s } ${ q.side } ${ high }` );
		for ( let t = 0; t < 6; t += 0.05 ) for ( const p of l.filter( ( x ) => x.s === q.s && x.side !== q.side ) ) assert.ok( ( Math.abs( p.u ) - Math.abs( arm( p, t ).u ) ) + ( Math.abs( q.u ) - Math.abs( arm( q, t ).u ) ) > 4, 'a way between them' ); }
	const b = T.rocks.filter( ( q ) => q.bump ); assert.ok( b.length > 12 ); { const q = b[ 0 ], k = newKart( q.s - 8, q.u + 0.7 ); k.v = 32; clock.t = 0; let ding = 0; for ( let i = 0; i < 100; i ++ ) { stepKart( T, k, { steer: 0, gas: 1 } ); if ( k.dinged ) ding ++; } assert.ok( ding >= 1 && k.d > q.s && k.coins >= 1 ); }
	clock.t = 0;

} );
test( 'the cards never go all at once: in every row there is one to drive over', () => {

	const l = T.holes.filter( ( q ) => q.every ); assert.equal( l.length, 9 ); for ( const s of new Set( l.map( ( q ) => q.s ) ) ) { const row = l.filter( ( q ) => q.s === s ); for ( let t = 0; t < 12; t += 0.05 ) assert.ok( row.some( ( q ) => { const f = crumble( q, t ); return ! f.fallen && ! f.shake; } ), `${ s } ${ t }` ); }

} );
test( 'from one wheel to the other: flown or by the cards, and both get there', () => {

	const air = T.airs.find( ( q ) => q.w ); assert.ok( air ); const go = ( u ) => { const k = newKart( air.s - 40, u ); k.v = 40; clock.t = 0; const drive = createDriver( { skill: 0.9 } ), from = k.d; let secs = 0, flew = false; for ( let i = 0; i < 120 * 18 && k.d < air.s + air.len + 30; i ++ ) { const i2 = drive( T, k ); clock.t += DT; stepKart( T, k, k.d < air.s ? { steer: Math.max( - 1, Math.min( 1, ( u - k.u ) * 0.1 - k.a * 3 ) ), gas: 1 } : i2 ); secs += DT; flew ||= k.mode === 2; void from; assert.ok( ! k.out, `${ u }: off at ${ ( k.d - air.s ).toFixed( 0 ) }` ); } assert.ok( k.d >= air.s + air.len, `${ u }: ${ ( k.d - air.s ).toFixed( 0 ) }` ); return [ flew, secs ]; };
	const [ a, fly ] = go( air.u ), [ b, cards ] = go( 6 ); clock.t = 0; assert.deepEqual( [ a, b ], [ true, false ] ); assert.ok( cards < fly + 0.5, `by the cards ${ cards }, flown ${ fly }` ); // (neither's the slow way)

} );
test( 'its two songs: one in the city, the other from the casino till the bottom of the pinball table; the rest but Shell Summit have none of their own', () => {

	const D = drumOf( T ), R = createRoute( [ T, T ] ); void R; assert.equal( T.song( 5 ), 'city' ); assert.equal( T.song( D.a - 60 ), 'city' ); assert.equal( T.song( D.a + 5 ), 'casino' ); assert.equal( T.song( T.def.pinball[ 0 ].s + 200 ), 'casino' ); assert.equal( T.song( T.L - 100 ), 'city' ); assert.equal( T.song( - 20 ), 'city' );
	for ( const i of TRACKS.keys() ) if ( getTrack( i ) !== T && getTrack( i ).theme !== 'peaks' ) assert.equal( getTrack( i ).song, null ); // (summit.test.js)

} );
test( 'nothing but the way up goes through the casino', () => { const D = drumOf( T ); for ( let s = 0; s < T.L; s += 3 ) if ( s < D.a - 90 || s > D.b + 90 ) { const o = T.at( s ); assert.ok( Math.hypot( o.x - D.x, o.z - D.z ) - o.wall > D.R + 3, `${ s }` ); } } );
