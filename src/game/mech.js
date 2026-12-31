// The mech in the great tube (a tube with mech: true). It flies just ahead of whoever is first in there, swings about round them, and
// attacks on a beat of the race's clock: which way, and where, is by the beat's number, so everyone sees the same without being told, give
// or take where the first of them is on each machine. Whether it hits a kart is only ever said by the machine that drives that kart.
// Only blasters harm it (items.js). What anyone has hit it with is added up, and goes round as so many for each: it's down when it's had
// enough, for a while, and all who are in the tube then get something for it. No three.js.
//
//   const F = createMech( { tell( message ), said( what, kart, x ) } )     said: 'struck' (a kart, by: beam, blast, wave), 'dent' (it, by one of mine), 'down', 'back', 'attack' (kind)
//     F.start( R )      F.step( dt, mine, all, t )   as items.js; t: the race's clock
//     F.on: is it there to fight?      F.at( d ) → { ds (m it's ahead of d), u, h }, or null      F.hit( by )       F.hear( message )
//     F.wants( d, u, armed ) → how bad it is to be there soon (its own drivers ask; with a blaster they'd be behind it)       F.shots: what's in the air: { kind, t, … }     F.view → { T, s, u, h, hp (0 … 1), down, near }
import { strike, give, speedAlong } from './kart.js';
const { abs, min, max, sin, floor, PI, hypot, sign } = Math;
export const TOUGH = 40, BEAT = 4.2, DOWN = 32, LEAD = 56, HOVER = 0.4; // hits; s; s; m: how far ahead of the first it wants to be (it lags, so rather less); how high, of the tube's middle
export const BEAM = { warn: 1.1, on: 0.7, wide: 1.7, back: 150 }, SWEEP = { warn: 1, on: 2.2, wide: 1.5, turn: 7 }, BLASTS = { n: 9, falls: 1.35, each: 0.12, r: 3.8, on: 0.35 }, WAVE = { warn: 0.9, live: 4, back: 16, gate: 12, high: 2.7 }; // (s; m to each side; m/s)
const KINDS = [ 'beam', 'blast', 'wave', 'sweep' ];
const hash = ( n ) => { const x = sin( n * 127.1 + 311.7 ) * 43758.5453; return x - floor( x ); };

export function createMech( { tell = () => {}, said = () => {} } = {} ) {

	let R = null, home = null, M = null, shots = [], beat = null, dents = new Map(), told = 0, age = 0, lives = 0, on = false, first = null;
	const zone = ( d ) => { const { T, from } = R.leg( d ), q = T.tubes.find( ( o ) => o.mech ); if ( ! q ) return null; const s = T.wrap( d - from ) - q.s; return s > 0 && s < q.len ? { T, q, s: s + q.s } : null; };
	const total = () => { let n = 0; for ( const v of dents.values() ) n += v; return n; };
	/** where a shot tells: is ( s, u, h ) in it at t? (soon: s from now that it's still worth being clear of) */
	const inside = ( p, s, u, h, t, soon = 0 ) => {

		const T = M.T, a = t - p.t, du = ( x ) => abs( T.across( s, u - x ) );
		if ( p.kind === 'beam' ) return a > BEAM.warn - soon && a < BEAM.warn + BEAM.on && s < M.s && s > M.s - BEAM.back && h < 3 && p.us.some( ( x ) => du( x ) < BEAM.wide + 0.7 + soon );
		if ( p.kind === 'sweep' ) return a > SWEEP.warn - soon && a < SWEEP.warn + SWEEP.on && s < M.s && s > M.s - BEAM.back && h < 3 && p.us.some( ( x ) => du( x + p.way * SWEEP.turn * max( 0, a - SWEEP.warn ) ) < SWEEP.wide + 0.7 + soon );
		if ( p.kind === 'blast' ) return p.at.some( ( q ) => a > q.t - soon && a < q.t + BLASTS.on && h < 5 && hypot( T.gap( q.s, s ), du( q.u ) ) < BLASTS.r + 0.6 );
		if ( p.kind === 'wave' ) { const z = waveAt( p, a ); return z !== null && ( soon ? T.gap( z, s ) > 0 : abs( T.gap( z, s ) ) < 1.1 && h < WAVE.high ) && p.us.every( ( x ) => du( x ) > WAVE.gate - 0.8 ); }
		return false;

	};
	const waveAt = ( p, a ) => ( a > WAVE.warn && a < WAVE.warn + WAVE.live ? p.s - WAVE.back * ( a - WAVE.warn ) : null );
	const attack = ( n, t ) => {

		const W = PI * M.q.r, u0 = first.u, side = hash( n + 9 ) < 0.5 ? - 1 : 1, wild = 1 + ( 1 - hp() ), kind = KINDS[ ( n * 3 + floor( n / 4 ) ) % 4 ], p = { kind, t, n, s: M.s };
		if ( kind === 'beam' ) p.us = wild > 1.5 ? [ 0, - 0.4, 0.4, - 0.8, 0.8 ].map( ( k ) => u0 + k * W ) : [ u0, u0 + side * W * 0.3, u0 - side * W * 0.62 ];
		else if ( kind === 'sweep' ) { p.way = side; p.us = ( wild > 1.5 ? [ 0, 1, 2 ] : [ 0, 1 ] ).map( ( i ) => u0 - side * 11 + i * 2 * W / ( wild > 1.5 ? 3 : 2 ) ); }
		else if ( kind === 'blast' ) p.at = Array.from( { length: BLASTS.n + ( wild > 1.5 ? 4 : 0 ) }, ( _, i ) => { const at = BLASTS.falls + BLASTS.each * i; return { t: at, s: first.s + first.v * at + ( hash( n * 31 + i ) - 0.5 ) * 8 * min( 1, i ), u: u0 + ( i ? ( hash( n * 17 + i * 3 ) - 0.5 ) * 44 : 0 ) }; } );
		else p.us = [ u0 + side * ( 14 + 8 * hash( n + 4 ) ), u0 + side * ( 14 + 8 * hash( n + 4 ) ) + W ];
		shots.push( p ); said( 'attack', null, kind );

	};
	const hp = () => 1 - ( total() % TOUGH ) / TOUGH;
	/** has it had enough, with what's just been added? */
	const count = ( mine ) => { const l = floor( total() / TOUGH ); if ( l <= lives ) return; lives = l; if ( ! M ) return; M.down = DOWN; on = false; shots = []; said( 'down', null, null ); for ( const q of mine ?? [] ) if ( zone( q.k.d ) && ! q.k.out ) { give( q.k, 3 ); q.k.gift ++; } };
	/** is it worth lining up on? how far off that is, m */
	const off = ( d, u ) => { const m = F.at( d ); return m && m.ds > 0 ? abs( R.across( d, m.u - u ) ) : 0; };
	let last = [];
	const F = {
		get shots() { return shots; }, get on() { return on; }, get view() { return M && { T: M.T, s: M.s, u: M.u, h: M.h, hp: hp(), down: M.down, near: on, shots, t: M.t }; }, waveAt, TOUGH,
		start( route ) {

			R = route; shots = []; beat = null; dents = new Map(); told = age = lives = 0; on = false; first = null; last = []; M = null; home = null;
			for ( const { T } of R.legs ?? [ R.leg( 0 ) ] ) { const q = T.tubes.find( ( o ) => o.mech ); if ( q && ! home ) { home = q.s + 150; M = { T, q, s: home, u: 0, h: q.r * HOVER, down: 0, t: 0 }; } }

		},
		step( dt, mine, all, t ) {

			if ( ! M ) return; last = mine; age += dt; M.t = t; if ( dents.size && age > told + 4 ) { told = age; tell( { k: 'mech', l: [ ...dents ] } ); }
			// (whoever's first of those in the tube: not those about to leave it)
			first = null; for ( const o of all ) { const z = zone( o.d ); if ( z && z.T === M.T && z.s < M.q.s + M.q.len - 150 && ( ! first || z.s > first.s ) ) first = { s: z.s, u: o.u, v: max( 0, o.k?.v !== undefined ? speedAlong( o.k ) : o.vd ?? 40 ) }; }
			const { q, T } = M, was = on;
			if ( M.down ) { M.down = max( 0, M.down - dt ); if ( M.down < DOWN - 4 ) M.s = home; if ( ! M.down ) said( 'back', null, null ); }
			on = ! M.down && !! first && first.s > q.s + 50;
			if ( ! M.down ) {

				const to = first ? max( home, min( q.s + q.len - 90, first.s + LEAD ) ) : home, by = ( to - M.s ) * 2.4; M.s += max( - 70, min( first && M.s < first.s + 5 ? 300 : 110, by ) ) * dt; // (behind them: past, at once)
				const u = ( first ? first.u : 0 ) + 13 * sin( t * 0.9 ) + 7 * sin( t * 2.1 + 1 ), du = T.across( M.s, u - M.u ); M.u = T.across( M.s, M.u + max( - 17, min( 17, du * 2.5 ) ) * dt ); M.h = q.r * HOVER + 1.2 * sin( t * 1.7 );

			}
			const n = floor( t / BEAT ); if ( beat === null || ! on || ! was ) beat = n; else if ( n !== beat ) { beat = n; attack( n, t ); }
			shots = shots.filter( ( p ) => t >= p.t && t - p.t < 6 );
			for ( const o of mine ) { const { k } = o; if ( k.out || k.ghost || k.dizzy ) continue; const z = zone( k.d ); if ( ! z ) continue; for ( const p of shots ) if ( inside( p, z.s, k.u, k.h, t ) ) { const by = p.kind === 'sweep' ? 'beam' : p.kind; if ( strike( k, by ) ) said( 'struck', o, by ); break; } }

		},
		/** is that in its tube? */
		in: ( d ) => !! M && zone( d )?.T === M.T,
		at( d ) { if ( ! on ) return null; const z = zone( d ); return z && z.T === M.T ? { ds: M.s - z.s, u: M.u, h: M.h } : null; },
		/** hit, by one of those driven here */
		hit( by ) { if ( ! on ) return; dents.set( by, ( dents.get( by ) ?? 0 ) + 1 ); tell( { k: 'mech', l: [ [ by, dents.get( by ) ] ] } ); said( 'dent', null, by ); count( last ); },
		hear( m ) {

			if ( ! M || m?.k !== 'mech' || ! Array.isArray( m.l ) ) return;
			for ( const q of m.l.slice( 0, 16 ) ) if ( Array.isArray( q ) && typeof q[ 0 ] === 'string' && q[ 0 ].length < 64 && Number.isInteger( q[ 1 ] ) && q[ 1 ] > 0 && q[ 1 ] < 5000 && ( dents.size < 32 || dents.has( q[ 0 ] ) ) ) dents.set( q[ 0 ], max( dents.get( q[ 0 ] ) ?? 0, q[ 1 ] ) );
			count( last );

		},
		wants( d, u, armed = false ) { if ( ! M ) return 0; const z = zone( d ); if ( ! z ) return 0; let c = armed ? min( 24, off( d, u ) ) * 0.25 : 0; for ( const p of shots ) if ( inside( p, z.s, u, 0, M.t, 0.8 ) ) c += p.kind === 'wave' ? 6 : 12; return c; }
	};
	void sign;
	return F;

}
