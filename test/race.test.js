// The race's rules, and a kart's place as it's sent
import { keep, liked } from '../src/game/liked.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRace, routeOf, ranked, isLate, READY, HURRY } from '../src/game/race.js';
import { pack, unpack, packs, unpacks } from '../src/net/pack.js';

const race = ( ids = [ 'a', 'b' ] ) => { const here = ids.map( ( id ) => ( { id, active: true } ) ), M = createRace( { roster: () => here, tracks: 1 } ); M.start( null ); const run = ( s ) => { for ( let t = 0; t < s; t += 1 / 60 ) M.update( 1 / 60 ); }; return { M, here, run, act: ( id, a ) => M.act( id, a, { ownerId: 'a' } ) }; };
test( 'the lobby as they like it: what they changed, and no more; the track by name; nonsense does no harm', () => {

	const kept = {}, io = { saved: ( k ) => kept[ k ] ?? null, save: ( k, v ) => { kept[ k ] = JSON.parse( JSON.stringify( v ) ); } }, tracks = [ { name: 'A' }, { name: 'B' } ]; assert.deepEqual( liked( tracks, io.saved ), {} );
	keep( { track: 1 }, { track: 1, laps: 5 }, tracks, io ); keep( { salts: 12 }, { track: 1, laps: 5, salts: 9 }, tracks, io ); assert.deepEqual( kept.lobby, { track: 'B', salts: 9 } ); assert.deepEqual( liked( [ { name: 'B' }, ...tracks.slice( 0, 1 ) ], io.saved ), { track: 0, salts: 9 } ); assert.deepEqual( liked( [ { name: 'C' } ], io.saved ), { salts: 9 }, 'a track that\'s gone' );
	kept.lobby = 'nonsense'; assert.equal( liked( tracks, io.saved ).track, undefined );

} );
test( 'a race from the lobby to its results: only the host starts it, once each through', () => {

	const { M, run, act } = race(); run( 0.1 );
	assert.equal( act( 'b', { type: 'start' } ), false ); assert.ok( act( 'a', { type: 'opts', opts: { laps: 5, track: 9, speed: 7 } } ) ); assert.deepEqual( M.state.opts, { track: 0, laps: 5, speed: 1, portals: true, collide: true, cpus: 0, fill: true, salted: true, salts: 3 } );
	act( 'a', { type: 'opts', opts: { salts: 99, salted: false } } ); assert.deepEqual( [ M.state.opts.salts, M.state.opts.salted ], [ 9, false ] ); act( 'a', { type: 'opts', opts: { salts: - 1, salted: true } } ); assert.equal( M.state.opts.salts, 0 );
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
test( 'a track that changes as the race goes on: last on its last lap, whatever the portals do; what it becomes is nowhere to go by chance, nor to be picked', () => {

	const later = { 3: [ 4, 5 ] }, by = ( laps, portals, track = 3 ) => routeOf( { track, laps, portals }, 6, Math.random, later );
	assert.deepEqual( by( 1, true ), [ 3 ] ); assert.deepEqual( by( 1, false ), [ 3 ] ); assert.deepEqual( by( 3, false ), [ 3, 4, 5 ] ); assert.deepEqual( by( 5, false ), [ 3, 3, 4, 4, 5 ] );
	for ( let k = 0; k < 200; k ++ ) { const a = by( 3, true ), b = by( 5, true ), c = by( 5, true, 1 ); assert.ok( a[ 0 ] === 3 && a[ 1 ] < 3 && a[ 2 ] === 5 ); assert.ok( b[ 0 ] === 3 && b[ 1 ] < 3 && b[ 2 ] === 4 && b[ 3 ] < 3 && b[ 4 ] === 5 && b[ 1 ] !== b[ 3 ] ); assert.ok( c.every( ( i ) => i < 4 ) && c[ 4 ] === 1 ); }
	const M = createRace( { roster: () => [ { id: 'a', active: true } ], tracks: 6, later } ); M.start( null ); M.update( 0.1 ); for ( const track of [ 4, 5 ] ) { M.act( 'a', { type: 'opts', opts: { track } }, { ownerId: 'a' } ); assert.equal( M.state.opts.track, 0 ); } M.act( 'a', { type: 'opts', opts: { track: 3 } }, { ownerId: 'a' } ); assert.equal( M.state.opts.track, 3 ); assert.equal( M.state.next.at( - 1 ), 5 );

} );
test( 'the count waits till everyone has the tracks, but not for ever, nor for who is tabbed out; the next route is known before it starts', () => {

	const here = [ 'a', 'b' ].map( ( id ) => ( { id, active: true } ) ), M = createRace( { roster: () => here, tracks: 5, wait: 25 } ), run = ( s ) => { for ( let t = 0; t < s; t += 1 / 60 ) M.update( 1 / 60 ); }, act = ( id, a ) => M.act( id, a, { ownerId: 'a' } ), start = () => { act( 'a', { type: 'lobby' } ); act( 'a', { type: 'start' } ); }; M.start( null ); run( 0.1 );
	act( 'a', { type: 'opts', opts: { track: 2 } } ); const next = M.state.next; assert.ok( next.length === 3 && next[ 0 ] === 2 && next[ 1 ] !== 2 ); act( 'a', { type: 'opts', opts: { speed: 2 } } ); assert.equal( M.state.next, next );
	act( 'a', { type: 'start' } ); assert.deepEqual( M.state.route, next ); act( 'a', { type: 'loaded', key: next.join() } ); run( 6 ); assert.ok( M.state.hold && M.clock() === - READY );
	const c = createRace( { roster: () => here, tracks: 5 } ); c.apply( M.full(), true ); c.update( 1 ); assert.equal( c.clock(), - READY ); // (a copy waits too)
	act( 'b', { type: 'loaded', key: next.join() } ); run( 0.5 ); assert.ok( ! M.state.hold && M.clock() > - READY ); run( READY ); assert.equal( M.state.phase, 'race' );
	start(); here[ 1 ].active = false; act( 'a', { type: 'loaded', key: M.state.route.join() } ); run( 1 ); assert.ok( ! M.state.hold ); here[ 1 ].active = true;
	start(); act( 'b', { type: 'loaded', key: '' } ); run( 24 ); assert.ok( M.state.hold ); run( 2 + READY ); assert.equal( M.state.phase, 'race' );

} );
test( 'come in while a race is on: they watch, nobody waits for them, and they\'re in the next; all who raced gone, it\'s the lobby', () => {

	const { M, here, run, act } = race(); act( 'a', { type: 'start' } ); here.push( { id: 'r', active: true } ); run( READY + 5 ); assert.ok( ! isLate( M.state, 'r' ), 'in before Go: in it' );
	assert.ok( isLate( M.state, 'c' ), 'not heard of yet' ); here.push( { id: 'c', active: true } ); run( 0.1 ); assert.ok( isLate( M.state, 'c' ) && ! isLate( M.state, 'a' ) ); const n = M.state.n;
	assert.equal( act( 'c', { type: 'lap', n, t: 3 } ), false ); assert.equal( act( 'c', { type: 'done', n, t: 3 } ), false );
	for ( const id of [ 'a', 'b', 'r' ] ) act( id, { type: 'done', n, t: 5 } ); run( 3 ); assert.equal( M.state.phase, 'final' ); assert.ok( isLate( M.state, 'c' ) );
	act( 'a', { type: 'start' } ); run( READY + 1 ); assert.ok( M.state.phase === 'race' && ! isLate( M.state, 'c' ) );
	here.push( { id: 'd', active: true } ); run( 0.1 ); here.splice( 0, 4 ); run( 0.1 ); assert.equal( M.state.phase, 'lobby' ); assert.ok( ! isLate( M.state, 'd' ) );

} );
test( 'whom to watch: round and round; someone else once they\'re gone', async () => { const { watched } = await import( '../src/game/watch.js' ), l = [ { id: 1 }, { id: 2 }, { id: 3 } ]; assert.deepEqual( [ [ 1, 1 ], [ 3, 1 ], [ 1, - 1 ], [ 2, 0 ], [ 9, 0 ] ].map( ( [ id, by ] ) => watched( l, id, by ).id ), [ 2, 1, 3, 2, 1 ] ); assert.equal( watched( [], 1 ), undefined ); } );
const crowd = ( people, opts, hues = 12 ) => { const here = Array.from( { length: people }, ( _, i ) => ( { id: 'abcdefghijklm'[ i ], active: true } ) ), M = createRace( { roster: () => here, colors: () => Array.from( { length: hues }, ( _, i ) => `#00000${ i.toString( 16 ) }` ) } ); M.start( null ); const act = ( id, a ) => M.act( id, a, { ownerId: 'a' } ), run = ( s ) => { for ( let t = 0; t < s; t += 1 / 60 ) M.update( 1 / 60 ); }, cpus = () => Object.values( M.state.players ).filter( ( p ) => p.cpu !== undefined ); act( 'a', { type: 'opts', opts } ); act( 'a', { type: 'start' } ); return { M, here, act, run, cpus }; };
test( 'CPUs: as many as asked for while there\'s room, each its own place on the grid; nobody waits for them; gone in the lobby', () => {

	const { M, here, act, run, cpus } = crowd( 2, { cpus: 4 } ); assert.equal( cpus().length, 4 ); assert.deepEqual( Object.values( M.state.players ).map( ( p ) => p.slot ).sort(), [ 0, 1, 2, 3, 4, 5 ] ); assert.ok( M.state.players.a.slot === 4 ); run( READY + 5 ); assert.equal( cpus().length, 4 );
	const { n } = M.state; assert.ok( act( 'cpu1', { type: 'done', n, t: 4 } ) ); run( HURRY + 5 ); assert.equal( M.state.phase, 'race', 'a CPU in first hurries nobody' ); act( 'a', { type: 'done', n, t: 50 } ); act( 'b', { type: 'done', n, t: 50 } ); run( 3 ); assert.equal( M.state.phase, 'final' ); assert.equal( cpus().length, 4 );
	act( 'a', { type: 'lobby' } ); assert.equal( cpus().length, 0 ); assert.equal( crowd( 9, { cpus: 11 } ).cpus().length, 3 ); assert.equal( crowd( 1, { cpus: 5 }, 0 ).cpus().length, 0, 'none, alone' ); assert.equal( crowd( 1, { cpus: 99 } ).M.state.opts.cpus, 11 );
	const f = crowd( 9, { cpus: 3 } ); run( 0.1 ); f.here.push( { id: 'z', active: true } ); f.run( 0.1 ); assert.equal( f.cpus().length, 2 ); assert.equal( f.M.state.players.z.slot, 2, 'in the place of the one that made room' ); here.length = 0;

} );
test( 'a latecomer takes a CPU\'s place, with what it had; only if that\'s allowed, only a latecomer, only one still at it; whoever runs the race next has it all', () => {

	const { M, here, act, run, cpus } = crowd( 1, { cpus: 2 } ); run( READY + 5 ); const { n } = M.state; here.push( { id: 'z', active: true }, { id: 'y', active: true } ); run( 0.1 ); Object.assign( M.state.players.cpu0, { c: 31, i: [ [ 'shell', 1 ] ], at: 2.5, best: 9 } );
	assert.equal( act( 'a', { type: 'take', n, id: 'cpu0' } ), false ); for ( const id of [ 'a', 'cpu7', 'constructor', null ] ) assert.equal( act( 'z', { type: 'take', n, id } ), false ); assert.equal( act( 'z', { type: 'take', n: n - 1, id: 'cpu0' } ), false );
	assert.ok( act( 'z', { type: 'take', n, id: 'cpu0' } ) ); const z = M.state.players.z; assert.ok( ! isLate( M.state, 'z' ) && z.c === 31 && z.at === 2.5 && z.best === 9 && z.took === 'cpu0' && z.i[ 0 ][ 0 ] === 'shell' ); assert.equal( cpus().length, 1 );
	assert.equal( act( 'y', { type: 'take', n, id: 'cpu0' } ), false, 'taken' ); assert.equal( act( 'z', { type: 'take', n, id: 'cpu1' } ), false, 'one each' ); act( 'cpu1', { type: 'done', n, t: 5 } ); assert.equal( act( 'y', { type: 'take', n, id: 'cpu1' } ), false, 'in already' );
	const c = createRace( { roster: () => here } ); c.apply( M.full(), true ); c.start(); c.update( 0.1 ); assert.equal( c.state.players.cpu1.done, 5 ); assert.ok( c.act( 'z', { type: 'done', n, t: 5 } ) );
	const no = crowd( 1, { cpus: 1, fill: false } ); no.run( READY + 1 ); no.here.push( { id: 'z', active: true } ); no.run( 0.1 ); assert.equal( no.act( 'z', { type: 'take', n: no.M.state.n, id: 'cpu0' } ), false );

} );
test( 'several places at once', () => { const p = { d: 912.345, u: 7.25, h: 1.5, a: - 1.25, vd: 40.5, vu: - 3.25, vh: - 4.5, w: 6.5, st: - 0.5, n: 7, t: 93.25, s: - 1, g: 1, b: 0, l: 3, o: 0, e: 21, k: 251 }, l = [ [ 0, p ], [ 10, { ...p, d: 5 } ] ]; assert.deepEqual( unpacks( packs( l ) ), l ); for ( const s of [ '=', '=0', '=!AAAA', '=0' + '%'.repeat( 36 ) ] ) assert.deepEqual( unpacks( s ), [] ); } );
test( 'someone still racing leaves: a CPU goes on for them, with what they had; not for one who\'s in, who only watched, or in the lobby', () => {

	const { M, here, act, run, cpus } = crowd( 4, { cpus: 1 } ), out = ( id ) => { here.splice( here.findIndex( ( p ) => p.id === id ), 1 ); run( 0.1 ); }; run( READY + 5 ); const { n } = M.state;
	assert.ok( act( 'b', { type: 'bag', n, c: 12, i: [ [ 'shell', 1 ], [ 'x'.repeat( 99 ), 1 ], 7 ] } ) ); for ( const c of [ - 1, 101, 1.5, 'x' ] ) assert.equal( act( 'b', { type: 'bag', n, c, i: [] } ), false ); act( 'b', { type: 'lap', n, t: 5 } ); const { slot } = M.state.players.b;
	out( 'b' ); const p = M.state.players.cpu1; assert.ok( ! M.state.players.b && p.was === 'b' && p.cpu === 1 && p.c === 12 && p.best === 5 && p.at > 4 && p.slot === slot && p.done === null ); assert.deepEqual( p.i, [ [ 'shell', 1 ] ] );
	act( 'c', { type: 'done', n, t: 5 } ); out( 'c' ); assert.equal( cpus().length, 2, 'in already' ); here.push( { id: 'z', active: true } ); run( 0.1 ); assert.equal( act( 'z', { type: 'bag', n, c: 1, i: [] } ), false ); out( 'z' ); assert.equal( cpus().length, 2, 'only watched' );
	here.push( { id: 'b2', active: true } ); run( 0.1 ); assert.ok( act( 'b2', { type: 'take', n, id: 'cpu1' } ), 'back again: they can have it' ); out( 'b2' ); assert.equal( M.state.players.cpu1.was, 'b2' ); act( 'a', { type: 'lobby' } ); out( 'd' ); assert.equal( cpus().length, 0 );

} );
