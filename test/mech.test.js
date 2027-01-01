// The mech in the great tube, and the blasters that harm it. node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrack, TRACKS } from '../src/game/tracks.js';
import { createRoute } from '../src/game/route.js';
import { createItems, ITEMS, SLOTS } from '../src/game/items.js';
import { createMech, TOUGH, BEAT, DOWN } from '../src/game/mech.js';
import { newKart, stepKart, createDriver, DT, TOP } from '../src/game/kart.js';
import { clock } from '../src/game/course.js';
import { mulberry32 } from '../src/render/noise.js';

const at = TRACKS.findIndex( ( t ) => t.theme === 'space' ), T = getTrack( at ), tube = T.tubes.find( ( q ) => q.mech );
/** one machine: its karts, its mech, its things */
const machine = ( ids, { d = tube.s + 400, laps = 2, seed = 3, tell = () => {} } = {} ) => {

	const R = createRoute( Array( laps ).fill( T ) ), log = [], rand = mulberry32( seed ), F = createMech( { tell, said: ( ...a ) => log.push( a ) } ), W = createItems( { rand, tell, foe: F, said: ( ...a ) => log.push( a ) } );
	const mine = ids.map( ( id, i ) => ( { id, k: newKart( d - i * 5, 0 ), place: i + 1, of: ids.length, hold: 1 } ) ); W.start( R ); F.start( R );
	const all = () => mine.map( ( q ) => ( { id: q.id, d: q.k.d, u: q.k.u, h: q.k.h, star: q.k.star, k: q.k } ) );
	return { R, F, W, log, mine, all, step( dt ) { const l = all(); F.step( dt, mine, l, clock.t ); W.step( dt, mine, l ); } };

};
const gun = () => ( { id: 'blaster', wait: 0, uses: 10 } ), count = ( log, what ) => log.filter( ( q ) => q[ 0 ] === what ).length;

test( 'it flies ahead of whoever is first in the tube, and nobody is attacked out of it', () => {

	clock.t = 0; const m = machine( [ 'a', 'b' ] ), [ a, b ] = m.mine; for ( const q of m.mine ) q.k.v = 40; let least = 999, most = 0;
	for ( let t = 0; t < 14; t += DT * 2 ) { clock.t += DT * 2; for ( const q of m.mine ) { q.k.d += 40 * DT * 2; q.k.ghost = 1; } m.step( DT * 2 ); if ( t > 5 ) { const ds = m.F.at( a.k.d ).ds; least = Math.min( least, ds ); most = Math.max( most, ds ); } }
	assert.ok( least > 20 && most < 60, `${ least } … ${ most }` ); assert.ok( count( m.log, 'attack' ) >= 2 );
	a.k.d = b.k.d = 300; const n = count( m.log, 'attack' ); for ( let t = 0; t < 12; t += DT * 2 ) { clock.t += DT * 2; m.step( DT * 2 ); } assert.equal( count( m.log, 'attack' ), n ); assert.equal( m.F.on, false );

} );
test( 'each of its attacks tells on who stays in its way, and can be got out of', () => {

	const by = {}; for ( const move of [ false, true ] ) for ( let n = 0; n < 12; n ++ ) {

		clock.t = n * BEAT + 0.01; const m = machine( [ 'a' ], { d: tube.s + 700 } ), { k } = m.mine[ 0 ]; k.v = 42; for ( let t = 0; t < 2 * BEAT + 1.5; t += DT * 2 ) {

			clock.t += DT * 2; k.d += 42 * DT * 2; m.step( DT * 2 ); k.dizzy = 0; k.v = 42;
			if ( move ) { let best = null; for ( let u = - 14; u <= 14; u += 1 ) { let c = Math.abs( u ) * 0.1; for ( const a of [ 5, 16, 34 ] ) c += m.F.wants( k.d + a, k.u + u * Math.min( 1, a / 24 ) ); if ( ! best || c < best.c ) best = { c, u }; } k.u = T.across( k.d, k.u + Math.max( - 13, Math.min( 13, best.u * 6 ) ) * DT * 2 ); }

		}
		for ( const [ what, , x ] of m.log ) if ( what === 'struck' ) { by[ x ] ??= [ 0, 0 ]; by[ x ][ + move ] ++; }

	}
	for ( const x of [ 'beam', 'blast', 'wave' ] ) assert.ok( by[ x ]?.[ 0 ] >= 2, `${ x }: ${ by[ x ] }` ); const sum = ( i ) => Object.values( by ).reduce( ( t, q ) => t + q[ i ], 0 ); assert.ok( sum( 1 ) < sum( 0 ) * 0.35, JSON.stringify( by ) );

} );
test( 'a blaster: ten shots, on top of the other two; it alone harms the mech', () => {

	clock.t = 0.1; const m = machine( [ 'a' ] ), [ a ] = m.mine; a.k.ghost = 99; a.k.v = 40; a.k.items = [ gun(), { id: 'shell', wait: 0, uses: 1 }, { id: 'seeker', wait: 0, uses: 1 } ]; const go = ( s ) => { for ( let t = 0; t < s; t += DT * 2 ) { clock.t += DT * 2; a.k.d += 40 * DT * 2; m.step( DT * 2 ); a.k.u = m.F.at( a.k.d )?.u ?? 0; } }; // (kept behind it)
	m.W.gone( T ).blasters.fill( 1e9 ); go( 6 ); for ( let i = 0; i < 10; i ++ ) { assert.equal( m.W.use( a, m.all() ), 'blaster' ); go( 0.25 ); } go( 1 );
	assert.ok( count( m.log, 'dent' ) >= 7, `${ count( m.log, 'dent' ) }` ); assert.equal( a.k.items.length, 2 ); const n = count( m.log, 'dent' ); m.W.use( a, m.all() ); go( 1 ); m.W.use( a, m.all() ); go( 1 ); assert.equal( count( m.log, 'dent' ), n ); assert.ok( Math.abs( m.F.view.hp - ( 1 - n / TOUGH ) ) < 1e-9 );

} );
test( 'its health is the same for all: hits from everywhere add up, said twice or late; down once, a prize for each in the tube, then back', () => {

	clock.t = 0; const wire = [], A = machine( [ 'a' ], { tell: ( q ) => wire.push( [ 1, q ] ) } ), B = machine( [ 'b' ], { tell: ( q ) => wire.push( [ 0, q ] ) } ), M = [ A, B ]; const run = ( s ) => { for ( let t = 0; t < s; t += DT * 2 ) { clock.t += DT * 2; for ( const m of M ) { for ( const q of m.mine ) q.k.ghost = 1; m.step( DT * 2 ); } } };
	run( 1 ); for ( let i = 0; i < TOUGH - 1; i ++ ) M[ i % 2 ].F.hit( 'ab'[ i % 2 ] ); for ( const [ to, q ] of [ ...wire, ...wire.slice( 5, 9 ) ].reverse() ) { const c = JSON.parse( JSON.stringify( q ) ); M[ to ].F.hear( c ); } wire.length = 0;
	assert.equal( A.F.view.hp, B.F.view.hp ); assert.ok( A.F.view.hp > 0 && A.F.view.hp < 0.03 );
	A.F.hit( 'a' ); for ( const [ to, q ] of wire.splice( 0 ) ) M[ to ].F.hear( q ); for ( const m of M ) { assert.equal( count( m.log, 'down' ), 1 ); assert.equal( m.F.at( tube.s + 400 ), null ); assert.ok( m.mine[ 0 ].k.gift === 1 && m.mine[ 0 ].k.boost > 2 ); }
	run( DOWN + 1 ); for ( const m of M ) { assert.equal( count( m.log, 'back' ), 1 ); assert.equal( m.F.view.hp, 1 ); } for ( const q of [ null, { k: 'mech' }, { k: 'mech', l: [ [ 'x', - 4 ], [ 3, 3 ], [ 'y', 1e9 ], null ] } ] ) A.F.hear( q ); assert.equal( A.F.view.hp, 1 );

} );
test( 'a bolt goes straight on, the way the kart points: it hurts whoever is in front of it, once, and nobody beside it; a bubble or a guard shell takes it', () => {

	const go = ( u, a = 0, more = {} ) => { clock.t = 0; const m = machine( [ 'a', 'b' ], { d: tube.s + 530 } ), [ p, q ] = m.mine; Object.assign( p.k, { v: 0, a, items: [ gun() ] } ); Object.assign( q.k, { d: p.k.d + 40, u, v: 0, shield: 1 }, more ); m.W.use( p, m.all() ); const bolt = m.W.things.find( ( t ) => t.kind === 'laser' ), l = [ bolt.u ]; for ( let i = 0; i < 40; i ++ ) { m.W.step( DT * 2, m.mine, m.all() ); if ( m.W.things.includes( bolt ) ) l.push( bolt.u ); } return { m, q, l }; };
	let r = go( 0 ); assert.ok( r.q.k.dizzy > 0 && r.q.k.hurt === 'laser' && r.l.every( ( u ) => Math.abs( u ) < 1e-9 ) ); assert.equal( count( r.m.log, 'hit' ), 1 );
	r = go( 4 ); assert.ok( ! r.q.k.dizzy && r.l.every( ( u ) => Math.abs( u ) < 1e-9 ) ); r = go( 4, 0.1 ); assert.ok( r.q.k.dizzy > 0 );
	r = go( 0, 0, { bubble: 5 } ); assert.ok( ! r.q.k.dizzy && ! r.q.k.bubble );
	{ const m = machine( [ 'a', 'b' ], { d: tube.s + 530 } ), [ p, q ] = m.mine; Object.assign( p.k, { v: 0, items: [ gun() ] } ); Object.assign( q.k, { d: p.k.d + 40, u: 0, v: 0, items: [ { id: 'decoy', wait: 0, uses: 1 } ] } ); m.W.use( q, m.all() ); m.W.use( p, m.all() ); for ( let i = 0; i < 40; i ++ ) m.W.step( DT * 2, m.mine, m.all() ); assert.ok( ! q.k.dizzy && m.W.things.length === 0 && count( m.log, 'blocked' ) === 1 ); }

} );
test( 'blasters lie all over this track and on no other, and are left behind on it', () => {

	for ( const i of TRACKS.keys() ) assert.equal( getTrack( i ).blasters.length > 0, i === at ); const s = T.blasters.map( ( q ) => q.s ).sort( ( a, b ) => a - b ), gaps = s.map( ( x, i ) => ( i ? x - s[ i - 1 ] : x ) ); assert.ok( Math.max( ...gaps ) < 900 && s.length > 40, `${ Math.max( ...gaps ) } ${ s.length }` );
	for ( const q of T.blasters ) { assert.ok( T.round( q.s ) || Math.abs( q.u ) < T.wall( q.s, q.u ) - 0.8, `${ q.s } ${ q.u } ${ T.wall( q.s ) }` ); assert.ok( ! T.rock( q.s, q.u, q.h - 1 ), `${ q.s }` ); assert.ok( ! T.pits( q.s, q.u, 1 ), `over a hole: ${ q.s } ${ q.u }` ); }
	const R = createRoute( [ T, getTrack( 0 ) ] ), W = createItems( { rand: mulberry32( 2 ) } ), box = T.blasters[ 0 ], k = newKart( box.s, box.u ), q = { id: 'a', k, place: 1, of: 2 }; k.items = [ { id: 'shell', wait: 0, uses: 1 }, { id: 'banana', wait: 0, uses: 1 } ]; W.start( R ); W.step( 1 / 60, [ q ], [ { id: 'a', d: k.d, u: k.u, h: 0, k } ] );
	assert.deepEqual( k.items.map( ( i ) => i.id ), [ 'blaster', 'shell', 'banana' ] ); assert.equal( k.items[ 0 ].uses, ITEMS.blaster.uses ); k.d = T.L + 50; W.step( 1 / 60, [ q ], [ { id: 'a', d: k.d, u: k.u, h: 0, k } ] ); assert.equal( k.items.length, SLOTS );

} );
test( 'six of them race with it there: they pick blasters up, hit it, are hit now and then, and all get round', { timeout: 60000 }, () => {

	clock.t = 0; const m = machine( [ 'a', 'b', 'c', 'd', 'e', 'f' ], { d: 0, laps: 2 } ), { R, W, F } = m; m.mine.forEach( ( q, i ) => { const s = 1 - i * 0.1; q.k = newKart( - 7 - i * 3.4, i % 2 ? 2.7 : - 2.7 ); q.k.pace = 1 - i * 0.012; q.skill = s; q.drive = createDriver( { skill: s, rand: mulberry32( 20 + i ) } ); const w = W.wants( q ); q.want = ( d, u ) => w( d, u ) + F.wants( d, u, q.k.items.some( ( o ) => o.id === 'blaster' ) ); q.falls = 0; } );
	let n = 0, inside = 0, done = 0; for ( ; clock.t < 230 && done < 6; ) { clock.t += DT; if ( n ++ % 2 === 0 ) { m.mine.slice().sort( ( a, b ) => b.k.d - a.k.d ).forEach( ( q, i ) => { q.place = i + 1; } ); m.step( DT * 2 ); for ( const q of m.mine ) W.think( q, m.all(), DT * 2, q.skill ); if ( F.on ) inside += DT * 2; } done = 0; for ( const q of m.mine ) { const o = q.k.out; if ( q.k.d < T.L ) stepKart( R, q.k, q.drive( R, q.k, q.want ) ); else { done ++; q.end ??= clock.t; } if ( q.k.out && ! o ) q.falls ++; } }
	console.log( 'race', JSON.stringify( { ends: m.mine.map( ( q ) => Math.round( q.end ) ), falls: m.mine.map( ( q ) => q.falls ), inside: Math.round( inside ), shots: m.log.filter( ( q ) => q[ 0 ] === 'used' && q[ 2 ] === 'blaster' ).length, dents: count( m.log, 'dent' ), down: count( m.log, 'down' ), struck: m.log.filter( ( q ) => q[ 0 ] === 'struck' ).reduce( ( o, q ) => ( o[ q[ 2 ] ] = ( o[ q[ 2 ] ] ?? 0 ) + 1, o ), {} ), karts: m.log.filter( ( q ) => q[ 0 ] === 'hit' && q[ 2 ].kind === 'laser' ).length } ) );
	assert.equal( done, 6 ); assert.ok( inside > 20 && count( m.log, 'dent' ) > 5 && count( m.log, 'struck' ) >= 3 && count( m.log, 'struck' ) < 60 ); void TOP;

} );
test( 'a shield takes two bolts, the third spins them out; then it is whole again. Nothing else wears it, and everyone is told', () => {

	clock.t = 0; const m = machine( [ 'a', 'b' ], { d: tube.s + 530 } ), [ p, q ] = m.mine, fire = () => { Object.assign( p.k, { v: 0, items: [ gun() ] } ); q.k.d = p.k.d + 40; q.k.u = 0; m.W.use( p, m.all() ); for ( let i = 0; i < 40; i ++ ) m.W.step( DT * 2, m.mine, m.all() ); return q.k.shield; }; q.k.v = 0;
	assert.equal( q.k.shield, 3 ); assert.equal( fire(), 2 ); assert.equal( fire(), 1 ); assert.ok( ! q.k.dizzy && ! count( m.log, 'hit' ) && count( m.log, 'shield' ) === 2 ); assert.equal( fire(), 0 ); assert.ok( q.k.dizzy > 0 && q.k.hurt === 'laser' && count( m.log, 'hit' ) === 1 );
	m.W.step( DT, m.mine, m.all() ); assert.equal( q.k.shield, 0, 'not while it spins' ); q.k.dizzy = 0; m.W.step( DT, m.mine, m.all() ); assert.equal( q.k.shield, 3 ); q.k.star = 5; assert.equal( fire(), 3 ); q.k.star = 0;
	// (another machine, which only hears of it; and nonsense)
	const heard = [], W = createItems( { said: ( ...a ) => heard.push( a ) } ), bolt = ( id ) => W.hear( { k: 'use', q: { id, kind: 'laser', by: 'a', d: 50, u: 0, h: 1, vd: 100 } } ); W.start( createRoute( [ T ] ) ); bolt( 'x1' ); W.hear( { k: 'gone', id: 'x1', by: 'b', left: 2 } ); assert.ok( heard.some( ( l ) => l[ 0 ] === 'shield' && l[ 1 ].id === 'b' && l[ 3 ] === 2 ) );
	heard.length = 0; for ( const left of [ 'x', 9, - 1, 1.5, null ] ) { bolt( `y${ left }` ); W.hear( { k: 'gone', id: `y${ left }`, by: 'b', left } ); } assert.ok( ! heard.some( ( l ) => l[ 0 ] === 'shield' ) );

} );
