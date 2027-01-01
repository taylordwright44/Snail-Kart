// The race everyone shares: which track, the clock, who's in and how fast. One machine runs it (session.js picks which, and hands
// it on when that player tabs out); the others copy it. No three.js.
//
//   const M = createRace( { roster: () => [ { id, active } ], tracks: n, later, colors: () => [ … ] } )     (later: as routeOf has it; colors: what CPUs may have, one each; none, no CPUs)
//   M.update( dt )     every frame          M.state            { phase, t, n, opts, players: { id: { done, best } }, … }
//   M.act( from, a, { ownerId } )           something a player asks for or did:
//        { type: 'opts', opts } { type: 'start' } { type: 'end' } { type: 'lobby' }      (the host's)
//        { type: 'lap', n, t } { type: 'done', n, t }                                    (anyone's own; n: which race; t: a lap's time; the clock)
//   M.state.route      the track each lap is on (route.js);  M.state.next: the same for the race after, known before it starts so everyone can get them ready
//        { type: 'loaded', key }   its tracks are ready ( key: route.join() ): the count to the start waits for everyone's, wait s at most ( state.hold: it's waiting )
//   M.clock()          s since the start; below 0 while counting down
//
// Whoever comes in while a race is on watches it ( players[ id ].late ): nobody waits for them, they've no place in it; they're in the next.
// CPUs ( opts.cpus: how many, as far as there's room ) are players too: players.cpu0 … { cpu: which of them (rivals.js), color, … }. Whoever runs the
// race drives them, and keeps here what the next one needs to go on: c, i (coins, items), at (when their lap began). opts.salted, salts: whether the salt missiles are limited, and to how many a race. opts.fill: someone who came in late may
// (also where someone who was still racing has left: { was: their id, … }, in their colour ( color( id ) ), with what they last told of: { type: 'bag', n, c, i })
// take one's place, { type: 'take', n, id }: they're then { took: its id, … }, with all it had. slot: where on the grid
// Phases: lobby → ready (READY s) → race → final → lobby
import { SALTS, SALTS_MOST } from './items.js';
import { MAX_PLAYERS } from './name.js';
import { MOST, cpuId } from './rivals.js';
export const READY = 4, HURRY = 40, LAPS = [ 1, 3, 5 ], SPEEDS = [ [ 'Slow', 0.8 ], [ 'Normal', 1 ], [ 'Fast', 1.25 ], [ 'Turbo', 1.5 ] ]; // s (HURRY: what's left for the others once someone's in)
const LONG = 900;
/** the track each lap is on: every other one somewhere else, picked at random, never the same twice running. later: { track: [ then, last ] }: one that
changes as the race goes on. Its last lap of more than one is always on last; then, on the one in the middle; neither's ever somewhere to end up by chance */
export function routeOf( { track, laps, portals }, tracks, rand = Math.random, later = {} ) {

	const hidden = new Set( Object.values( later ).flat() ), open = Array.from( { length: tracks }, ( _, i ) => i ).filter( ( i ) => ! hidden.has( i ) ), [ then, last ] = later[ track ] ?? [ track, track ], home = ( i ) => ( laps < 2 || i === 0 ? track : i === laps - 1 ? last : i < ( laps - 1 ) / 2 ? track : then );
	let was = track; const others = () => { const all = open.filter( ( i ) => i !== track ), fresh = all.filter( ( i ) => i !== was ); return fresh.length ? fresh : all; };
	return Array.from( { length: laps }, ( _, i ) => { if ( ! portals || i % 2 === 0 || i === laps - 1 || open.length < 2 ) return home( i ); const o = others(); return was = o[ Math.floor( rand() * o.length ) ]; } );

}

export function createRace( { roster, tracks = 1, later = {}, wait = 0, colors = () => [], color = () => '#cccccc', most = MAX_PLAYERS } ) {

	let S = { tick: 0, phase: 'lobby', t: 0, n: 0, end: LONG, opts: { track: 0, laps: 3, speed: 1, portals: true, collide: true, cpus: 0, fill: true, salted: true, salts: SALTS }, route: [ 0 ], next: [ 0 ], hold: false, held: 0, players: {} }, acc = 0; S.next = routeOf( S.opts, tracks, Math.random, later );
	const fresh = () => ( { done: null, best: null } ), under = () => S.phase === 'race' || S.phase === 'final';
	const M = { running: false, changed: false };
	const go = ( phase ) => { S.phase = phase; S.t = 0; M.changed = true; };
	const cpus = () => Object.keys( S.players ).filter( ( id ) => S.players[ id ].cpu !== undefined ), spot = () => { const had = new Set( Object.values( S.players ).map( ( p ) => p.slot ) ); let i = 0; while ( had.has( i ) ) i ++; return i; };
	const home = () => { for ( const id of cpus() ) delete S.players[ id ]; S.n ++; S.route = [ S.opts.track ]; go( 'lobby' ); };
	const sync = () => {

		const here = roster(), ids = new Set( here.map( ( p ) => p.id ) );
		for ( const p of here ) if ( ! Object.hasOwn( S.players, p.id ) ) { S.players[ p.id ] = under() ? { ...fresh(), late: true } : fresh(); M.changed = true;
			// (just in time for the start: onto the grid; if it's full, a CPU makes room)
			if ( S.phase === 'ready' ) { const l = cpus(); if ( l.length && here.length + l.length > most ) delete S.players[ l.at( - 1 ) ]; S.players[ p.id ].slot = spot(); } }
		for ( const id of Object.keys( S.players ) ) if ( ! ids.has( id ) && S.players[ id ].cpu === undefined ) {

			// (they left. Still racing: a CPU goes on in their place, one that isn't in it yet)
			const p = S.players[ id ], on = ( S.phase === 'ready' || S.phase === 'race' ) && ! p.late && p.done === null, i = on ? Array.from( { length: MOST }, ( _, q ) => q ).find( ( q ) => ! Object.hasOwn( S.players, cpuId( q ) ) ) : undefined;
			delete S.players[ id ]; if ( i !== undefined ) S.players[ cpuId( i ) ] = { ...fresh(), best: p.best, cpu: i, color: color( id ), was: id, slot: p.slot, at: p.at ?? 0, c: p.c ?? 0, i: p.i ?? [] }; M.changed = true;

		}
		return here;

	};
	const step = ( dt ) => {

		S.tick ++; const here = sync(), hold = S.phase === 'ready' && S.t === 0 && S.held < wait && here.some( ( p ) => p.active && S.players[ p.id ].has !== S.route.join() );
		if ( hold !== S.hold ) { S.hold = hold; M.changed = true; } if ( hold ) { S.held += dt; return; } S.t += dt;
		if ( S.phase === 'ready' && S.t >= READY ) go( 'race' );
		else if ( S.phase === 'race' && here.length && here.every( ( p ) => S.players[ p.id ].late ) ) home(); // (all who raced have left)
		else if ( S.phase === 'race' ) { const inIt = here.filter( ( p ) => ! S.players[ p.id ].late ); if ( inIt.length && inIt.every( ( p ) => ! p.active || S.players[ p.id ].done !== null ) && inIt.some( ( p ) => S.players[ p.id ].done !== null ) ) S.end = Math.min( S.end, S.t + 2.5 ); if ( S.t >= S.end ) go( 'final' ); }

	};
	Object.assign( M, {
		update( dt, paused = false ) { if ( ! M.running ) { if ( ! paused && ! S.hold ) S.t += dt; return; } acc = Math.min( acc + dt, 0.25 ); while ( acc >= 1 / 60 ) { acc -= 1 / 60; step( 1 / 60 ); } },
		clock: () => ( S.phase === 'ready' ? S.t - READY : S.t ),
		act( from, a, { ownerId } = {} ) {

			if ( ! M.running || ! a ) return false;
			sync();
			const me = Object.hasOwn( S.players, from ) ? S.players[ from ] : null, host = from === ownerId, racing = me && S.phase === 'race' && a.n === S.n && ! me.late && me.done === null && Number.isFinite( a.t ) && a.t > 0;
			switch ( a.type ) {

				case 'opts': { if ( ! host || S.phase !== 'lobby' ) return false; const o = { ...S.opts, ...a.opts }, was = S.opts; S.opts = { track: Number.isInteger( o.track ) && o.track >= 0 && o.track < tracks && ! Object.values( later ).some( ( l ) => l.includes( o.track ) ) ? o.track : 0, laps: LAPS.includes( o.laps ) ? o.laps : 3, speed: Number.isInteger( o.speed ) && SPEEDS[ o.speed ] ? o.speed : 1, portals: o.portals !== false, collide: o.collide !== false, cpus: Number.isInteger( o.cpus ) ? Math.max( 0, Math.min( MOST, o.cpus ) ) : 0, fill: o.fill !== false, salted: o.salted !== false, salts: Number.isInteger( o.salts ) ? Math.max( 0, Math.min( SALTS_MOST, o.salts ) ) : SALTS }; S.route = [ S.opts.track ]; if ( [ 'track', 'laps', 'portals' ].some( ( k ) => was[ k ] !== S.opts[ k ] ) ) S.next = routeOf( S.opts, tracks, Math.random, later ); break; }
				case 'start': if ( ! host || ( S.phase !== 'lobby' && S.phase !== 'final' ) ) return false; S.n ++; S.end = LONG; S.route = S.next; S.next = routeOf( S.opts, tracks, Math.random, later ); S.held = 0; {

					// (the CPUs in front, everyone else behind them)
					const was = S.players, people = roster(), hues = colors(), many = Math.max( 0, Math.min( S.opts.cpus, hues.length, most - people.length ) ); S.players = {};
					for ( let i = 0; i < many; i ++ ) S.players[ cpuId( i ) ] = { ...fresh(), cpu: i, color: hues[ i ], slot: i, at: 0, c: 0, i: [] };
					people.forEach( ( p, i ) => { S.players[ p.id ] = { ...fresh(), has: was[ p.id ]?.has, slot: many + i }; } );

				} go( 'ready' ); break;
				case 'take': {

					const b = typeof a.id === 'string' && Object.hasOwn( S.players, a.id ) ? S.players[ a.id ] : null; if ( ! S.opts.fill || S.phase !== 'race' || a.n !== S.n || ! me?.late || b?.cpu === undefined || b.done !== null ) return false;
					delete S.players[ a.id ]; S.players[ from ] = { ...fresh(), best: b.best, has: me.has, took: a.id, slot: b.slot, at: b.at, c: b.c, i: b.i }; break;

				}
				case 'end': if ( ! host || S.phase !== 'race' ) return false; go( 'final' ); break;
				case 'lobby': if ( ! host || S.phase === 'lobby' ) return false; home(); break;
				case 'loaded': if ( ! me || typeof a.key !== 'string' ) return false; me.has = a.key.slice( 0, 60 ); break;
				case 'lap': if ( ! racing ) return false; me.best = Math.min( me.best ?? Infinity, a.t ); me.at = S.t; break;
				// (nothing to hurry about: it goes round with the next snapshot)
				case 'bag': if ( ! me || me.late || a.n !== S.n || ! Number.isInteger( a.c ) || a.c < 0 || a.c > 100 || ! Array.isArray( a.i ) ) return false; me.c = a.c; me.i = a.i.slice( 0, 3 ).filter( ( q ) => Array.isArray( q ) && typeof q[ 0 ] === 'string' && q[ 0 ].length < 12 && Number.isInteger( q[ 1 ] ) && q[ 1 ] > 0 && q[ 1 ] <= 10 ).map( ( q ) => [ q[ 0 ], q[ 1 ] ] ); return true;
				case 'done': if ( ! racing ) return false; me.done = Math.min( a.t, S.t + 0.5 ); if ( me.cpu === undefined ) S.end = Math.min( S.end, S.t + HURRY ); break;
				default: return false;

			}
			M.changed = true; return true;

		},
		full: () => JSON.parse( JSON.stringify( { ...S, t: Math.round( S.t * 1000 ) / 1000 } ) ),
		start( snap ) { if ( snap ) M.apply( snap, true ); M.running = true; acc = 0; M.changed = true; },
		stop() { M.running = false; },
		/** a copy of the state from whoever runs it: the clock drawn on smoothly (late news is never ahead) */
		apply( snap, force = false ) { if ( ! snap || ( M.running && ! force ) ) return; const was = S, late = was.t - snap.t; S = JSON.parse( JSON.stringify( snap ) ); if ( was.phase === S.phase && was.n === S.n && late > 0 && late < 0.4 ) S.t = was.t - late * 0.03; }
	} );
	// (S is replaced by each copy: looked up each time)
	Object.defineProperties( M, { state: { get: () => S }, tick: { get: () => S.tick } } );
	return M;

}
/** is this one only watching the race that's on? (not known of yet: they've just come in) */
export const isLate = ( S, id ) => ( S.phase === 'race' || S.phase === 'final' ) && ( ! Object.hasOwn( S.players, id ) || !! S.players[ id ].late );
/** who's where: those in by their time, the rest by how far they've come.  list: [ { id, d, done } ] */
export const ranked = ( list ) => [ ...list ].sort( ( a, b ) => ( a.done === null ) - ( b.done === null ) || ( a.done !== null ? a.done - b.done : b.d - a.d ) );
