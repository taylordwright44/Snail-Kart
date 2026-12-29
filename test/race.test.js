// The race's rules, and a kart's place as it's sent
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRace, routeOf, ranked, READY, HURRY } from '../src/game/race.js';
import { pack, unpack } from '../src/net/pack.js';

const race = ( ids = [ 'a', 'b' ] ) => { const here = ids.map( ( id ) => ( { id, active: true } ) ), M = createRace( { roster: () => here, tracks: 1 } ); M.start( null ); const run = ( s ) => { for ( let t = 0; t < s; t += 1 / 60 ) M.update( 1 / 60 ); }; return { M, here, run, act: ( id, a ) => M.act( id, a, { ownerId: 'a' } ) }; };
test( 'a race from the lobby to its results: only the host starts it, once each through', () => {

	const { M, run, act } = race(); run( 0.1 );
	assert.equal( act( 'b', { type: 'start' } ), false ); assert.ok( act( 'a', { type: 'opts', opts: { laps: 5, track: 9, speed: 7 } } ) ); assert.deepEqual( M.state.opts, { track: 0, laps: 5, speed: 1, portals: true, collide: true } );
	act( 'a', { type: 'opts', opts: { speed: 3 } } ); assert.equal( M.state.opts.speed, 3 ); assert.equal( act( 'b', { type: 'opts', opts: { speed: 0 } } ), false );
	assert.ok( act( 'a', { type: 'start' } ) ); assert.ok( M.clock() < 0 ); assert.equal( act( 'a', { type: 'done', n: M.state.n, t: 1 } ), false );
	run( READY + 60 ); assert.equal( M.state.phase, 'race' ); assert.equal( act( 'a', { type: 'done', n: M.state.n - 1, t: 50 } ), false );
	act( 'a', { type: 'lap', n: M.state.n, t: 31 } ); act( 'a', { type: 'lap', n: M.state.n, t: 29 } ); assert.ok( act( 'a', { type: 'done', n: M.state.n, t: 59.9 } ) ); assert.equal( act( 'a', { type: 'done', n: M.state.n, t: 20 } ), false );
	assert.equal( M.state.players.a.best, 29 ); run( HURRY - 1 ); assert.equal( M.state.phase, 'race' ); run( 2 ); assert.equal( M.state.phase, 'final' ); assert.equal( M.state.players.b.done, null );

} );
test( 'everyone in: over soon after; a copy carries on where it was', () => { const { M, run, act } = race(); act( 'a', { type: 'start' } ); run( READY + 5 ); for ( const id of [ 'a', 'b' ] ) act( id, { type: 'done', n: M.state.n, t: 5 } ); const c = race().M; c.stop(); c.apply( M.full(), true ); c.start(); for ( const m of [ M, c ] ) { for ( let i = 0; i < 180; i ++ ) m.update( 1 / 60 ); assert.equal( m.state.phase, 'final' ); } } );
test( 'places: those in first, then how far', () => assert.deepEqual( ranked( [ { id: 1, d: 50, done: null }, { id: 2, d: 90, done: 40 }, { id: 3, d: 95, done: 39 }, { id: 4, d: 80, done: null } ] ).map( ( q ) => q.id ), [ 3, 2, 4, 1 ] ) );
test( 'a place sent and read again; nonsense is nothing', () => { const p = { d: - 12.345, u: 7.25, h: 1.5, a: - 1.25, vd: 40.5, vu: - 3.25, vh: - 4.5, w: 6.5, st: - 0.5, n: 7, t: 93.25, s: - 1, g: 1, b: 0, l: 3, o: 0, e: 21, k: 251 }; assert.deepEqual( unpack( pack( p ) ), p ); for ( const s of [ '~', '~%%%', '~AAAA' ] ) assert.equal( unpack( s ), null ); } );
test( 'which track each lap is on: home first and last, elsewhere in between, never the same twice running', () => {

	for ( let k = 0; k < 200; k ++ ) { const r = routeOf( { track: 1, laps: 5, portals: true }, 4 ); assert.ok( r[ 0 ] === 1 && r[ 2 ] === 1 && r[ 4 ] === 1 && r[ 1 ] !== 1 && r[ 3 ] !== 1 && r[ 1 ] !== r[ 3 ] ); }
	assert.deepEqual( routeOf( { track: 0, laps: 5, portals: true }, 2 ), [ 0, 1, 0, 1, 0 ] ); assert.deepEqual( routeOf( { track: 0, laps: 1, portals: true }, 2 ), [ 0 ] ); assert.deepEqual( routeOf( { track: 0, laps: 3, portals: false }, 2 ), [ 0, 0, 0 ] );

} );
