// The eye over hell's fields (mech.js). node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrack, TRACKS } from '../src/game/tracks.js';
import { createRoute } from '../src/game/route.js';
import { createItems } from '../src/game/items.js';
import { SPEEDS } from '../src/game/race.js';
import { createFoes } from '../src/game/mech.js';
import { newKart, stepKart, createDriver, DT } from '../src/game/kart.js';
import { mulberry32 } from '../src/render/noise.js';
import { clock } from '../src/game/course.js';

const at = TRACKS.findIndex( ( t ) => t.theme === 'hell' ), T = getTrack( at ), zone = T.def.boss[ 0 ], eyeOf = ( F ) => F.all.find( ( q ) => q.kind === 'eye' );
const machine = ( d, wire = [] ) => { const R = createRoute( [ T, T ] ), log = [], F = createFoes( { tell: ( m ) => wire.push( m ), said: ( what, q, x ) => log.push( [ what, x ] ) } ), me = { id: 'a', k: newKart( d, 0 ) }; F.start( R ); return { R, F, E: eyeOf( F ), log, me, wire, step( dt ) { F.step( dt, [ me ], [ { id: 'a', d: me.k.d, u: me.k.u, h: me.k.h, k: me.k } ], clock.t ); } }; };
const count = ( log, what, x ) => log.filter( ( q ) => q[ 0 ] === what && ( x === undefined || q[ 1 ] === x ) ).length;

test( 'hell has an eye over its long straight, and nowhere else does', () => { TRACKS.forEach( ( t, i ) => assert.equal( !! getTrack( i ).def.boss?.length, i === at ) ); assert.ok( zone.len > 1200 ); } );
test( 'it wakes as somebody gets there, keeps ahead of them and off the sails, throws all it has, and lets them go', () => {

	clock.t = 0; const m = machine( zone.s - 60 ), { k } = m.me, mills = T.hazards.filter( ( q ) => q.kind === 'wheel' && q.s > zone.s && q.s < zone.s + zone.len ); k.ghost = 9e9; let over = 0;
	while ( k.d < zone.s + zone.len + 60 ) { clock.t += DT * 2; k.v = 42; k.d += 42 * DT * 2; m.step( DT * 2 ); const V = m.E.view; if ( m.E.on && k.d > zone.s + 200 && k.d < zone.s + zone.len - 200 && ! V.biting ) over = Math.max( over, V.s - k.d ); for ( const q of mills ) if ( m.E.on && Math.abs( V.s - q.s ) < 4 && ! V.biting ) assert.ok( V.h > 20, `${ V.h }` ); }
	assert.ok( mills.length ); assert.ok( over > 25 && over < 80, `${ over }` ); assert.equal( count( m.log, 'wakes' ), 1 ); for ( const x of [ 'beam', 'blast', 'dash', 'sweep' ] ) assert.ok( count( m.log, 'attack', x ) >= 1, x ); assert.equal( m.E.on, false ); assert.equal( m.F.seen( k.d ), null );

} );
test( 'a good driver gets by it: hit now and then, never off the road', () => {

	let hits = 0, falls = 0, asleep = 0; for ( const t0 of [ 0, 1.3, 2.6, 4.1 ] ) for ( const blind of [ false, true ] ) {

		clock.t = t0; const m = machine( zone.s - 30 ), { k } = m.me, drive = createDriver( { skill: 1, rand: mulberry32( 5 ) } ); k.v = 30; let fell = false;
		for ( let t = 0; t < 70 && k.d < zone.s + zone.len; t += DT ) { clock.t += DT; stepKart( m.R, k, drive( m.R, k, blind ? undefined : ( d, u ) => m.F.wants( d, u ) ) ); m.step( DT ); if ( k.out && ! fell && ! blind ) falls ++; fell = !! k.out; }
		if ( blind ) asleep += count( m.log, 'struck' ); else hits += count( m.log, 'struck' );

	}
	assert.ok( falls <= 2, `falls ${ falls }` ); assert.ok( hits <= 12, `hit ${ hits } times in four runs, blind ${ asleep }` ); assert.ok( asleep > hits * 1.5, `${ asleep } > ${ hits }` );

} );
test( 'rockets bring it down, for everyone, for good; the mech hears none of that', () => {

	clock.t = 0; const a = machine( zone.s + 200 ), b = machine( zone.s + 180 ); for ( const m of [ a, b ] ) { m.me.k.ghost = 9e9; for ( let i = 0; i < 30; i ++ ) { clock.t += DT; m.step( DT ); } }
	for ( let i = 0; i < a.E.TOUGH; i ++ ) a.F.hit( 'a', a.me.k.d ); for ( const q of a.wire ) b.F.hear( JSON.parse( JSON.stringify( q ) ) ); assert.ok( a.wire.every( ( q ) => q.k === 'eye' ) );
	for ( const m of [ a, b ] ) { assert.equal( count( m.log, 'down' ), 1 ); assert.equal( m.E.on, false ); for ( let i = 0; i < 60 / DT / 4; i ++ ) { clock.t += DT * 4; m.step( DT * 4 ); } assert.equal( m.E.on, false ); assert.equal( count( m.log, 'back' ), 0 ); }

} );
test( 'everyone has a launcher while it is about, over what they carry; held, it fells the eye alone in time; rockets harm no kart; then it drops', () => {

	clock.t = 0; const R = createRoute( [ T, T ] ), log = [], said = ( what, q, x ) => log.push( [ what, x ] ), F = createFoes( { said } ), W = createItems( { rand: mulberry32( 3 ), foe: F, said } ), item = () => ( { id: 'shell', wait: 0, uses: 1 } ), karts = [ 0, 1 ].map( ( i ) => ( { id: `k${ i }`, k: newKart( zone.s - 60 + i * 12, 0 ), place: 2 - i, of: 2, hold: 1 } ) ); F.start( R ); W.start( R );
	const [ a, b ] = karts; a.k.items = [ item(), item() ]; let cool = 0, slowed = 0, died = null; const ids = ( q ) => q.k.items.map( ( i ) => i.id ), step = () => { const all = karts.map( ( q ) => ( { id: q.id, d: q.k.d, u: q.k.u, h: q.k.h, k: q.k } ) ); for ( const q of karts ) { q.k.v = 40; q.k.d += 40 * DT * 2; } clock.t += DT * 2; F.step( DT * 2, [], all, clock.t ); W.step( DT * 2, karts, all ); for ( const q of karts ) if ( q.k.dizzy ) { slowed ++; q.k.dizzy = 0; } return all; };
	step(); assert.deepEqual( ids( a ), [ 'shell', 'shell' ] ); while ( a.k.d < zone.s + 5 ) step(); assert.deepEqual( ids( a ), [ 'rockets', 'shell', 'shell' ] );
	while ( a.k.d < zone.s + zone.len - 20 && ! count( log, 'down' ) ) { const all = step(); if ( ( cool -= DT * 2 ) <= 0 ) { cool = 0.2; assert.equal( W.use( a, all ), 'rockets' ); } died = a.k.d - zone.s; }
	assert.equal( count( log, 'down' ), 1 ); assert.ok( died > 300, `too soon: ${ died } m` ); assert.equal( slowed, 0 ); step(); assert.ok( ! ids( a ).includes( 'rockets' ) && ! ids( b ).includes( 'rockets' ) ); assert.equal( count( log, 'dropped' ), 2 );
	// (and when it's only left behind)
	const G = createFoes(), V = createItems( { foe: G } ), c = { id: 'c', k: newKart( zone.s + 30, 0 ), place: 1, of: 1 }; G.start( R ); V.start( R ); const go = () => { const all = [ { id: 'c', d: c.k.d, u: 0, h: 0, k: c.k } ]; G.step( DT, [ c ], all, clock.t += DT ); V.step( DT, [ c ], all ); }; go(); assert.deepEqual( ids( c ), [ 'rockets' ] ); c.k.d = zone.s + zone.len + 5; go(); assert.deepEqual( ids( c ), [] );

} );
test( 'the faster the race, the fewer hits either takes: as many fewer as there is less time', () => {

	const R = createRoute( [ T, T ] ); for ( const i of [ 0, 1 ] ) { const at = ( pace ) => { const F = createFoes(); F.start( R, pace ); return F.all[ i ].TOUGH; }, n = at( 1 ); for ( const [ , p ] of SPEEDS ) assert.ok( Math.abs( at( p ) * p - n ) <= p / 2 + 1e-9, `${ i } ${ p } ${ at( p ) }` ); assert.ok( at( 0.8 ) > n && n > at( 1.25 ) && at( 1.25 ) > at( 1.5 ) ); }
	// (it's down at just so many, its bar empty till then only)
	const F = createFoes( { said: ( what ) => log.push( what ) } ), log = [], a = { id: 'a', k: newKart( zone.s + 60, 0 ) }, all = [ { id: 'a', d: a.k.d, u: 0, h: 0, k: a.k } ]; F.start( R, 1.5 ); F.step( DT, [ a ], all, 0 ); const E = eyeOf( F );
	for ( let i = 0; i < E.TOUGH - 1; i ++ ) F.hit( 'a', a.k.d ); assert.ok( ! log.includes( 'down' ) && E.view.hp > 0 ); F.hit( 'a', a.k.d ); assert.ok( log.includes( 'down' ) );

} );
