// The canyon: its trains, the bridge that falls, the river, the mine. node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrack, TRACKS } from '../src/game/tracks.js';
import { newKart, stepKart, createDriver, DT } from '../src/game/kart.js';
import { clock, crumble } from '../src/game/course.js';

const T = getTrack( TRACKS.findIndex( ( t ) => t.theme === 'canyon' ) ), HALF = 0.9, ahead = { steer: 0, gas: 1, brake: 0 };

test( 'the bridge: each piece shakes before it falls, comes back, and there is always a way past every row', () => {

	const rows = new Map(); for ( const q of T.holes ) if ( q.every ) { const k = Math.round( q.s ); rows.set( k, [ ...rows.get( k ) ?? [], q ] ); } assert.ok( rows.size >= 4 );
	for ( const row of rows.values() ) for ( let t = 0; t < row[ 0 ].every * 3; t += 0.05 ) {

		const down = row.filter( ( q ) => crumble( q, t ).fallen ), { w } = T.at( row[ 0 ].s ); let way = 0, run = 0;
		for ( let u = - w; u <= w; u += 0.1 ) { run = down.some( ( q ) => Math.abs( u - q.u ) < q.w ) ? 0 : run + 0.1; way = Math.max( way, run ); } assert.ok( way > HALF * 2 + 1, `${ way } m at ${ t }` );

	}
	const q = T.holes.find( ( h ) => h.every ); let warned = 0; for ( let t = 0; t < q.every * 2; t += DT ) { const c = crumble( q, t ); if ( c.shake ) warned += DT; if ( c.fallen && ! crumble( q, t - DT ).fallen ) assert.ok( crumble( q, t - DT ).shake > 0 ); }
	assert.ok( warned / 2 > 0.5, `${ warned / 2 } s of warning` );

} );

test( 'trains: never on every line at once abreast, and none outside the road', () => {

	const l = T.hazards.filter( ( q ) => q.kind === 'train' ); assert.ok( l.length >= 40 );
	for ( const q of l ) for ( let t = 0; t < q.every; t += 0.5 ) { const o = T.where( q, t, {} ); if ( o.on ) assert.ok( Math.abs( o.u ) + q.r < T.at( o.s ).w + 1.5 ); }
	for ( let s = 0; s < T.L; s += 3 ) { const here = l.filter( ( q ) => s > q.s && s < q.s + q.len ); if ( ! here.length ) continue; for ( let t = 0; t < 60; t += 0.25 ) {

		const shut = here.map( ( q ) => T.where( q, t, {} ) ).filter( ( o ) => o.on && Math.abs( T.gap( o.s, s ) ) < 2 ).map( ( o ) => o.u ), { w } = T.at( s ); let free = false;
		for ( let u = - w + HALF; u <= w - HALF; u += 0.5 ) if ( ! shut.some( ( x ) => Math.abs( x - u ) < 1.5 + HALF ) ) free = true; assert.ok( free, `shut at ${ s }, ${ t }` );

	} }

} );

test( 'run into by a train: thrown off its line, and hit by it once', () => {

	let hits = 0; for ( let a = 0; a < 40; a ++ ) { clock.t = a * 0.61; const k = newKart( 4150, ( a % 3 - 1 ) * 6 + 0.6 * ( a % 2 * 2 - 1 ) ); k.v = 36; let n = 0; for ( let j = 0; j < 840; j ++ ) { stepKart( T, k, ahead ); clock.t += DT; if ( k.hurt === 'train' ) n ++; } assert.ok( n < 2 ); hits += n; }
	assert.ok( hits > 5 );

} );

test( 'crossings: shut a small part of the time, and open right across between trains', () => {

	const l = T.hazards.filter( ( q ) => q.kind === 'crossing' ), at = [ ...new Set( l.map( ( q ) => Math.round( q.s ) ) ) ]; assert.ok( at.length >= 2 );
	for ( const s of at ) { const q = l.filter( ( h ) => Math.round( h.s ) === s ), W = T.wall( s ); let shut = 0, n = 0; for ( let t = 0; t < q[ 0 ].every * 2; t += 0.05, n ++ ) if ( q.some( ( h ) => { const o = T.where( h, t, {} ); return o.on && Math.abs( o.u ) < W; } ) ) shut ++; assert.ok( shut / n > 0.05 && shut / n < 0.6, `${ s }: ${ shut / n }` ); }

} );

test( 'the train to ride on: up the ramp and along its roofs, whenever they come', () => {

	const q = T.tops.find( ( t ) => t.train ), up = T.tops.find( ( t ) => t.look === 'mouth' ); let rode = 0;
	for ( let a = 0; a < 12; a ++ ) { clock.t = a * 1.3; const k = newKart( up.s + 2, q.u ); k.v = 36; let on = 0; for ( let j = 0; j < 1200 && k.d < q.s + q.len; j ++ ) { stepKart( T, k, ahead ); clock.t += DT; if ( k.ground && k.h > 2.5 ) on += DT; } assert.ok( ! k.out ); if ( on > 2 ) rode ++; }
	assert.ok( rode >= 11, `${ rode } of 12` );

} );
test( 'from end to end of the trains, over every gap, off the ramp on the front of each: whenever they come and however fast anyone is', () => {

	const q = T.tops.find( ( t ) => t.train ), up = T.tops.find( ( t ) => t.look === 'mouth' ), out = T.tops.find( ( t ) => t.exit ), each = ( q.long + q.gap ) / q.speed; let down = [], leapt = 0;
	for ( const v of [ 28, 33, 38, 44 ] ) for ( let a = 0; a < 24; a ++ ) { clock.t = a * each / 24; const k = newKart( up.s + 2, q.u ); k.v = v; let low = 0; for ( let j = 0; j < 2400 && k.d < out.s + 6; j ++ ) { stepKart( T, k, { ...ahead, steer: Math.max( - 1, Math.min( 1, ( ( q.u - k.u ) * 0.12 - k.a ) * 2 + ( T.at( k.d ).kr ?? 0 ) * k.v ) ) } ); clock.t += DT; if ( k.ramped ) leapt ++; if ( k.d > up.s + 20 && k.h < 2.9 ) low ||= k.d; } if ( low ) down.push( `${ v } ${ a }: ${ ( low - up.s ).toFixed( 0 ) }` ); }
	assert.ok( leapt > 96 ); assert.deepEqual( down, [] );

} );

test( 'the river only ever runs down, and carries karts along faster', () => {

	const [ q ] = T.seas; let last = Infinity; for ( let s = q.s + 5; s < q.s + q.len - 5; s += 5 ) { const y = T.place( s, 0, 0 )[ 1 ]; assert.ok( y < last + 0.35, `up at ${ s }` ); last = y; }
	const run = ( d ) => { const k = newKart( d, 0 ), drive = createDriver( { skill: 1, rand: () => 0.99 } ); clock.t = 0; k.v = 30; for ( let j = 0; j < 600; j ++ ) { stepKart( T, k, drive( T, k ) ); clock.t += DT; } return k; };
	assert.equal( run( q.s + 20 ).mode, 1 ); assert.ok( T.place( q.s, 0, 0 )[ 1 ] - T.place( q.s + q.len, 0, 0 )[ 1 ] > 15 );

} );

test( 'the mine has mines in it, all along one wall, and a wide way past each', () => {

	const q = T.shorts.find( ( h ) => h.look === 'mine' ), l = T.hazards.filter( ( h ) => h.kind === 'mine' && h.s > q.from && h.s < q.to && Math.abs( h.u - q.u( h.s ) ) < q.w ); assert.equal( l.length, 2 );
	for ( const h of l ) { assert.ok( Math.abs( h.u - q.u( h.s ) ) - h.r - HALF > 1.2, 'the middle, where the coins are, is clear of it' ); const x = h.u - q.u( h.s ); assert.ok( q.w + Math.abs( x ) - h.r > HALF * 2, `${ q.w + Math.abs( x ) - h.r } m` ); }

} );
