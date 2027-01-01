// The tracks: each a big one, laid out stretch by stretch (lay.js; what can be on one: course.js, track.js). u: + is right.
import { createTrack } from './track.js';
import { lay } from './lay.js';
import { park } from './park.js';
/** streams of wind, and hoops along the middle of each */
const streams = ( winds, more = [] ) => ( { winds, hoops: [ ...more, ...winds.flatMap( ( q ) => { const n = Math.round( q.len / 44 ), l = []; for ( let i = 0; i <= n; i ++ ) { const k = 0.02 + 0.93 * i / n, a = Math.PI * 2 * ( q.turns ?? 0 ) * k, R = q.round ?? 0; l.push( { s: q.s + q.len * k, u: q.u + R * Math.sin( a ), h: q.h - R * Math.cos( a ) } ); } return l; } ) ] } );
/** a burning hoop: off a ramp, or for who leaps from the water; one that stands in the water, to go through; mines, each at [ s, u ] */
const fire = ( s, u, h, coins = 0, item = false ) => ( { s, u, h, r: 3.2, fire: true, coins, item } ), lakefire = ( s, u ) => ( { s, u, h: 1.2, r: 2.9, fire: true, coins: 3 } ), mines = ( ...l ) => l.map( ( [ s, u ] ) => ( { kind: 'mine', s, u, r: 0.9 } ) );
/** a runaway train of three, coming down so much of the track: to one side of it, then to the other */
const train = ( s, len, by, every, phase = 0 ) => [ 0, 1, 2 ].map( ( car ) => ( { kind: 'train', car, s, len, u: 0, by, every, phase: phase + 1 - car * 3.3 / len, r: 1.4 } ) );
/** a goods train on the line at u, at you all along it: so many cars, v m/s; and one straight across the road, by m from either side ( way: + to the right ). Each car is two hazards, one behind the other */
const freight = ( s, len, u, { v = 13, cars = 4, phase = 0 } = {} ) => Array.from( { length: cars * 2 }, ( _, car ) => ( { kind: 'train', car, s, len, u, by: 0, every: len / v, phase: phase + 1 - car * 3.3 / len, r: 1.5 } ) );
const crossing = ( s, way, every, phase = 0, by = 54 ) => Array.from( { length: 6 }, ( _, car ) => ( { kind: 'crossing', car, s, u: 0, by, way, every, phase: phase + 1 - car * 3.3 / ( 2 * by ), r: 1.5 } ) );
/** a way through a mine ( as course.js draws a shortcut ), with a mine on it at each of xs ( 0 … 1 ), on one side of it, then on the other */
const traffic = ( s, len, lines ) => lines.flatMap( ( [ u, way, v, n, phase = 0 ] ) => Array.from( { length: n * 2 }, ( _, i ) => ( { kind: 'car', car: i % 2, id2: i >> 1, s, len, u, way, every: len / v, phase: phase + 1 + ( i >> 1 ) / n - ( i % 2 ) * 2.5 / len, r: 1.25 } ) ) );
/** pinball: bumpers at [ s, u, r? ], pairs of flippers so far along, from walls wall m out */
const bumpers = ( ...l ) => l.map( ( [ s, u, r = 1.5 ] ) => ( { s, u, r, bump: true, look: 'bumper' } ) ), flippers = ( wall, long, ...l ) => l.flatMap( ( s, i ) => [ - 1, 1 ].map( ( side ) => ( { kind: 'flipper', s, u: side * wall, side, long, every: 2.8, phase: i * 0.37 + ( side > 0 ? 0.5 : 0 ), r: long } ) ) );
/** a roulette table, R m out to its rim: as wide, all along it, as it's round; its ball or balls ( [ how far out, s a round, which way ] ) */
const roulette = ( R, y, balls, { rate = 0.09, ...more } = {} ) => {

	const n = 10, go = 2 * R, bits = Array.from( { length: n }, ( _, i ) => { const x = ( i + 1 ) / n * 2 - 1; return { go: go / n, y, field: true, w: Math.max( 11, R * Math.sqrt( 1 - x * x ) - 3 ) }; } );
	Object.assign( bits[ 0 ], { spins: [ { s: R, r: R - 1, rate } ], pads: [ - 1, 1 ].flatMap( ( d ) => [ { s: 12, len: 7, u: d * 9, w: 2.6 }, { s: R + 4, len: 7, u: d * R * 0.36, w: 2.6 } ] ), rocks: [ { s: R, u: 0, r: 5.5, look: 'hub' } ], hazards: balls.map( ( [ r, every, phase = 0 ] ) => ( { kind: 'orb', s: R - r, len: 2 * r, u: 0, by: r, every, phase, r: 1.9 } ) ), sights: [ { kind: 'wheel', s: R, r: R } ], ...more } ); return bits;

};
const mineway = ( s, len, us, xs, w = 4.6 ) => { const n = us.length - 1, p = ( i ) => us[ Math.max( 0, Math.min( n, i ) ) ], at = ( x ) => { const i = Math.min( n - 1, Math.floor( x * n ) ), t = x * n - i; return ( ( 1 - t ) ** 3 * p( i - 1 ) + ( 3 * t ** 3 - 6 * t * t + 4 ) * p( i ) + ( - 3 * t ** 3 + 3 * t * t + 3 * t + 1 ) * p( i + 1 ) + t ** 3 * p( i + 2 ) ) / 6; }; return { shorts: [ { s, len, us, w, look: 'mine', coins: 16 } ], hazards: mines( ...xs.map( ( x ) => [ s + len * x, at( x ) + 3.5 * Math.sign( us[ n >> 1 ] ) ] ) ) }; };
/** what's strewn about a tube, all ways round, by a seed: holes ( [ s, u ] each ) and rocks. Fair to who comes along it: whatever they go round, there's
no hole or rock where that puts them for a second and more; and where a ramp throws them ( ramps: [ s, u ] ) all's clear till well after they're down
(bend: on one they drift across meanwhile, so much for each m on: one way off the floor, the other off the ceiling).
keep: [ s, u, how far ], other places kept clear; from, to: none so near its ends */
const litter = ( len, wall, { holes, rocks, seed, ramps = [], bend = 0, keep = [], from = 110, to = 110 } ) => {

	let x = seed * 7919; const r = () => { x = ( x * 1103515245 + 12345 ) & 0x7fffffff; return x / 0x7fffffff; }, l = [ [], [] ], round = 2 * wall, near = ( a, b ) => { const d = Math.abs( a - b ) % round; return Math.min( d, round - d ); }, AFTER = 60;
	const free = ( s, u ) => ramps.every( ( [ a, b ] ) => s < a - 32 || s > a + 130 || near( b + bend * Math.cos( b / wall * Math.PI ) * Math.max( 0, s - a ), u ) > 8 + Math.max( 0, s - a ) * 0.02 ) && keep.every( ( [ a, b, d ] ) => Math.abs( a - s ) > d || near( b, u ) > 6 ) && l.flat().every( ( [ a, b ] ) => ( Math.abs( a - s ) > AFTER || near( b, u ) > 10.5 ) && Math.hypot( a - s, near( b, u ) ) > 16 );
	for ( const [ k, n ] of [ holes, rocks ].entries() ) for ( let i = 0; i < 9000 && l[ k ].length < n; i ++ ) { const s = from + r() * ( len - from - to ), u = ( r() * 2 - 1 ) * ( wall - 0.5 ); if ( free( s, u ) ) l[ k ].push( [ Math.round( s ), Math.round( u * 2 ) / 2 ] ); }
	return { pits: l[ 0 ], junk: l[ 1 ], holes: l[ 0 ].map( ( [ s, u ], i ) => ( { s, u, len: 8 + i % 3, w: 2.8 + 0.4 * ( i % 3 ) } ) ), rocks: l[ 1 ].map( ( [ s, u ], i ) => ( { s, u, r: 1.3 + 0.4 * ( i % 3 ) } ) ) };

};
/** the great tube itself, len m of it: ramps with a pad before each and a ring to fly through after, all ways up; holes, wreckage, and boxes in rings */
const greatTube = ( len, r ) => {

	const W = Math.PI * r, turn = ( i ) => ( ( i * 38 + W ) % ( 2 * W ) ) - W, ups = [], n = Math.floor( ( len - 260 ) / 125 ); for ( let i = 0; i < n; i ++ ) for ( const d of [ 0, W ] ) { const u = turn( i ) + ( turn( i ) > 0 ? - d : d ); ups.push( { s: 150 + i * 125, u: Math.max( 6 - W, Math.min( W - 6, u ) ) } ); }
	const rows = ( from, step ) => { const l = []; for ( let s = from; s < len - 120; s += step ) l.push( s ); return l; }, all = [ - 0.8, - 0.4, 0, 0.4, 0.8 ].map( ( k ) => k * W ), found = rows( 250, 460 ).map( ( s ) => ( { s, us: all } ) ), arms = rows( 95, 230 ).map( ( s, i ) => ( { s, us: all.map( ( u ) => u + ( i % 2 ? 0 : 10 ) ) } ) ),
		keep = [ ...arms.flatMap( ( q ) => q.us.map( ( u ) => [ q.s, u, 14 ] ) ), ...found.flatMap( ( q ) => q.us.map( ( u ) => [ q.s, u, 14 ] ) ) ], { pits, junk, holes, rocks } = litter( len, W, { holes: 46, rocks: 52, seed: 13, bend: 0.09, ramps: ups.map( ( q ) => [ q.s, q.u ] ), keep } ),
		// (a row of coins winds round it, wherever there's a way clear for it and for whoever goes on as it led them)
		bad = [ ...pits.map( ( [ s, u ] ) => [ s + 4, u, 8 ] ), ...junk.map( ( [ s, u ] ) => [ s, u, 5.5 ] ) ], gap = ( a, b ) => { const d = Math.abs( a - b ) % ( 2 * W ); return Math.min( d, 2 * W - d ); }, clear = ( s, u, by ) => { for ( let x = - 10; x < 150; x += 3 ) { const at = u + by * Math.max( 0, Math.min( 100, x ) ) / 76; if ( bad.some( ( [ a, b, m ] ) => Math.abs( a - s - x ) < m && gap( b, at ) < 5 + Math.max( 0, x - 76 ) * 0.1 ) ) return false; } return true; },
		coins = rows( 120, 85 ).flatMap( ( s, i ) => { for ( let k = 0; k < 60; k ++ ) for ( const by of i % 2 ? [ - 18, - 10, 0, 18 ] : [ 18, 10, 0, - 18 ] ) { const u = ( ( turn( i * 3 ) + k * 1.7 + W ) % ( 2 * W ) ) - W; if ( clear( s, u, by ) ) return [ { s, n: 22, u, u2: u + by, gap: 3.6 } ]; } return []; } );
	return {
		ramps: ups.map( ( { s, u } ) => ( { s, u, w: 3.6, len: 10, rise: 2.6 } ) ), pads: ups.map( ( { s, u } ) => ( { s: s - 9, len: 7, u, w: 2.6 } ) ), hoops: ups.map( ( { s, u } ) => ( { s: s + 24, u, h: 3.6, r: 3.2, coins: 3 } ) ),
		holes, rocks,
		coins, boxes: found, blasters: arms
	};

};
/** ghosts, each to and fro across at [ s, u, by, every, phase? ]; suits of armour, each at [ s, its side ], their axes falling one after another; hands out of the ground at [ s, u ] */
const ghosts = ( ...l ) => l.map( ( [ s, u, by, every, phase = 0 ] ) => ( { kind: 'ghost', s, u, by, every, phase, r: 1.4 } ) ), axes = ( wall, ...l ) => l.map( ( [ s, side ], i ) => ( { kind: 'axe', s, side, u: side * ( wall - 5.4 ), every: 3.8, phase: i * 0.29, r: 2.3 } ) ), hands = ( ...l ) => l.map( ( [ s, u ], i ) => ( { kind: 'hand', s, u, r: 2.4, every: 3.4, phase: i * 0.37 } ) );
/** a chandelier (or a bell) swinging over the road */
const swings = ( look, ...l ) => l.map( ( [ s, every, phase = 0 ] ) => ( { kind: 'swing', look, s, u: 0, r: 2, every, phase } ) );
/** a ballroom, R m from its middle to its walls: the floor turns, ghosts waltz round it two by two, a piano in the middle */
const ballroom = ( R, y, more ) => { const n = 8, go = 2 * R, l = Array.from( { length: n }, ( _, i ) => { const x = ( i + 1 ) / n * 2 - 1; return { go: go / n, y, field: true, room: { look: 'ball', high: 24 }, w: Math.max( 11, R * Math.sqrt( 1 - x * x ) - 3 ) }; } ); Object.assign( l[ 0 ], { spins: [ { s: R, r: R - 1, rate: 0.1 } ], rocks: [ { s: R, u: 0, r: 3.4, look: 'piano' } ], ...more } ); return l; };
/** a way through a wall of books and round behind it, over the inside of a bend to the right */
const BEHIND = [ 6.5, 8.4, 14.8, 21.1, 24.1, 25.8, 26.5, 26.2, 24.8, 22.2, 15.3, 8.3, 6.5 ];
/** under the sea: clams that snap shut, jellyfish adrift, a treasury behind a wall with mines among the gold */
const clams = ( ...l ) => l.map( ( [ s, u ], i ) => ( { kind: 'clam', s, u, r: 1.9, every: 4, phase: i * 0.31 } ) ), jellies = ( ...l ) => l.map( ( [ s, u, by, every, phase = 0 ] ) => ( { kind: 'jelly', s, u, by, every, phase, r: 1.5 } ) );
const treasury = ( ...a ) => { const o = mineway( ...a ); o.shorts[ 0 ].look = 'vault'; return o; };
export const TRACKS = [
	{ // (out of the garden, over the meadow as you please, along a log, over the pond, and home by the roots)
		name: 'Snail Trail', theme: 'garden', tint: 0x6fe04a, seed: 21, about: 'Meadow, logs and mole holes',
		...lay( [
			{ go: 150, w: 9, pads: [ { s: 84, len: 7 } ], boxes: [ { s: 128, us: [ - 5, - 1.7, 1.7, 5 ] } ] },
			{ go: 90, turn: 80, w: 8.5, coins: [ { s: 20, n: 12, u: 4.5 } ] },
			{ go: 160, w: 10, holes: [ { s: 34, len: 7, u: - 5, w: 2.6 }, { s: 84, len: 7, u: 4.5, w: 2.8 } ], coins: [ { s: 32, n: 5, u: 0 }, { s: 82, n: 5, u: - 3 } ], hazards: [ { kind: 'cross', s: 120, u: 0, by: 7.5, every: 5, r: 1.3 } ] },
			{ go: 100, turn: - 110, w: 9, coins: [ { s: 24, n: 14, u: - 5 } ], pads: [ { s: 88, len: 7, u: 3, w: 2 } ] },
			{ go: 60, w: 34, field: true, boxes: [ { s: 50, us: [ - 20, - 12, - 4, 4, 12, 20 ] } ] },
			{ go: 280, turn: 30, w: 34, field: true, mounds: [ { s: 50, u: - 2, r: 17, h: 3.4 }, { s: 120, u: 18, r: 18, h: 4 }, { s: 178, u: - 14, r: 19, h: 4.4 }, { s: 238, u: 6, r: 16, h: 3.2 } ],
				rocks: [ [ 30, 16 ], [ 42, - 22 ], [ 82, 6 ], [ 96, - 14 ], [ 100, 32 ], [ 146, 0 ], [ 156, 26 ], [ 212, 24 ], [ 214, - 32 ], [ 244, - 12 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.4 } ) ), springs: [ { s: 90, u: - 27, r: 2.6, up: 17 }, { s: 150, u: 12, r: 2.6, up: 17 }, { s: 205, u: - 3, r: 2.6, up: 17 } ],
				coins: [ { s: 38, n: 9, u: - 2, arc: 3 }, { s: 92, n: 10, u: - 27, u2: - 24, arc: 7, gap: 3.6 }, { s: 108, n: 9, u: 18 }, { s: 152, n: 10, u: 12, u2: 14, arc: 7, gap: 3.6 }, { s: 166, n: 9, u: - 14 } ], hazards: [ { kind: 'cross', s: 132, u: - 4, by: 12, every: 7, r: 1.5 }, { kind: 'cross', s: 226, u: 2, by: 16, every: 8, r: 1.5, phase: 0.4 } ] },
			{ go: 60, w: 9, field: true, pads: [ { s: 48, len: 7 } ] },
			{ go: 60, turn: - 60, y: 6, w: 8.5, coins: [ { s: 14, n: 10, u: - 4.5 } ] },
			{ go: 180, turn: 210, y: 16, w: 8.5, coins: [ { s: 50, n: 26, u: 4.5 } ] },
			{ go: 50, w: 7, boxes: [ { s: 24, us: [ - 3.5, 0, 3.5 ] } ] },
			{ go: 170, w: 7, open: true, hazards: [ { kind: 'cross', s: 56, u: 0, by: 5, every: 4, r: 1.3 }, { kind: 'cross', s: 116, u: 0, by: 5, every: 4.6, r: 1.3, phase: 0.5 } ], coins: [ { s: 24, n: 7, u: - 4 }, { s: 78, n: 7, u: 4 }, { s: 130, n: 7, u: 0 } ] },
			{ go: 60, turn: - 30, w: 9 },
			{ go: 190, y: 5, w: 9, pads: [ { s: 34, len: 7 } ], ramps: [ { s: 56, len: 11, rise: 2.6, gap: 26 } ], coins: [ { s: 66, n: 9, u: 0, arc: 2.6, h: 1.6 } ], lake: { s: 80, rx: 40, rz: 14 } },
			{ go: 75, turn: - 90, w: 9, coins: [ { s: 20, n: 10, u: - 5 } ],
				shorts: [ { s: 35, len: 210, us: [ 2, 2, 5.1, 19.9, 24.9, 27.7, 28.9, 28.7, 27.1, 23.8, 15, 7.2, 6.6 ], w: 4.6, look: 'log', coins: 16 } ] },
			{ go: 130, turn: 150, w: 9.5, coins: [ { s: 34, n: 18, u: 6 } ] },
			{ go: 60, w: 14, boxes: [ { s: 34, us: [ - 9, - 5, - 1 ] } ] },
			{ go: 210, w: 14, decks: [ { s: 6, len: 190, at: [ [ 0, 9, 0, 4 ], [ 0.28, 9, 7.5, 4 ], [ 0.5, 2, 9, 4 ], [ 0.72, - 7, 9, 4 ], [ 1, - 7, 8, 4 ] ] } ], coins: [ { s: 60, n: 14, u: 9, u2: 2, gap: 3 }, { s: 130, n: 14, u: - 5, u2: - 7 } ], holes: [ { s: 40, len: 9, u: - 8, w: 3 }, { s: 90, len: 9, u: 0, w: 3.4 }, { s: 90, len: 9, u: - 11.5, w: 3 } ], hazards: [ { kind: 'cross', s: 130, u: 0, by: 11, every: 6, r: 1.4 } ], boxes: [ { s: 158, us: [ - 4, 0, 4, 8 ], low: true } ] },
			{ go: 100, w: 9 },
			{ go: 70, turn: 70, w: 9, coins: [ { s: 16, n: 9, u: 5 } ] },
			{ go: 133, turn: -140, w: 9, coins: [ { s: 26, n: 20, u: -5 } ] },
			{ go: 70, turn: 70, w: 9 },
			{ go: 80, turn: 90, w: 9, y: 4, coins: [ { s: 20, n: 12, u: 5 } ] },
			{ go: 70, turn: 80, w: 8.5, coins: [ { s: 16, n: 10, u: 5 } ] },
			{ go: 130, turn: - 150, w: 8.5, coins: [ { s: 30, n: 20, u: - 5 } ] },
			{ go: 65, turn: 70, w: 9, y: 3 },
			{ free: true, w: 10, boxes: [ { s: 20 } ], holes: [ { s: 60, len: 8, u: 4, w: 3 }, { s: 110, len: 8, u: - 4, w: 3 } ], hazards: [ { kind: 'cross', s: 92, u: 0, by: 7, every: 5, r: 1.3 } ], coins: [ { s: 56, n: 5, u: - 3 }, { s: 106, n: 5, u: 3 } ] },
			{ go: 75, turn: 90, w: 9, coins: [ { s: 16, n: 12, u: 5 } ] },
			{ free: true, w: 9, pads: [ { s: 20, len: 7, u: - 4, w: 2.4 } ] }
		], { w: 9, y: 3 } )
	},
	{ // (sweets: a loop, over the icing, down a river of milk, up on a wall and on to the ceiling, and over once more to the ground)
		name: 'Candy Coil', theme: 'candy', seed: 29, tint: 0xff5fb0, water: - 0.6, land: 'hills', about: 'Loops, a milk river, a road on the ceiling',
		...lay( [
			{ go: 140, w: 7.5, pads: [ { s: 80, len: 7 } ], boxes: [ { s: 60 } ] },
			{ loop: 27, over: - 26, w: 6.5 },
			{ go: 70, w: 8 },
			{ go: 75, turn: 80, w: 9, coins: [ { s: 16, n: 12, u: 5 } ] },
			{ go: 150, turn: - 170, w: 9, coins: [ { s: 30, n: 26, u: - 5 } ] },
			{ go: 60, w: 32, field: true, boxes: [ { s: 48, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 230, w: 32, turn: - 20, field: true, springs: [ { s: 34, u: 0, r: 3, up: 18 }, { s: 84, u: - 16, r: 3, up: 18 }, { s: 96, u: 15, r: 3, up: 18 }, { s: 146, u: 2, r: 3, up: 20 } ], mounds: [ { s: 128, u: - 20, r: 15, h: 3.4 }, { s: 190, u: 16, r: 17, h: 4 } ],
				rocks: [ [ 20, 14 ], [ 24, - 15 ], [ 62, 7 ], [ 66, - 26 ], [ 112, 8 ], [ 120, 27 ], [ 160, - 8 ], [ 176, - 27 ], [ 206, - 6 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8 } ) ), coins: [ { s: 38, n: 10, u: 0, arc: 8, gap: 3.8 }, { s: 88, n: 10, u: - 16, arc: 8, gap: 3.8 }, { s: 100, n: 10, u: 15, arc: 8, gap: 3.8 }, { s: 150, n: 10, u: 2, arc: 9, gap: 4 } ], hazards: [ { kind: 'cross', s: 74, u: 0, by: 18, every: 7, r: 1.7 }, { kind: 'cross', s: 200, u: 0, by: 14, every: 6, r: 1.7 } ] },
			{ go: 60, w: 9, field: true },
			{ go: 65, turn: - 70, w: 9, y: 1.5, pads: [ { s: 58, len: 7 } ] },
			{ go: 70, turn: -65, w: 9, coins: [ { s: 16, n: 9, u: -5 } ] },
			{ go: 133, turn: 130, w: 9, coins: [ { s: 26, n: 20, u: 5 } ] },
			{ go: 70, turn: -65, w: 9 },
			{ free: true, w: 11, y: 1.5, hazards: [ { kind: 'cross', s: 50, u: 0, by: 8, every: 4.6, r: 1.6 }, { kind: 'stomp', s: 150, u: - 5, r: 2.6, every: 3.2 }, { kind: 'stomp', s: 150, u: 5, r: 2.6, every: 3.2, phase: 0.5 }, { kind: 'stomp', s: 190, u: 0, r: 2.6, every: 2.9 } ], boxes: [ { s: 26 } ], holes: [ { s: 90, len: 9, u: - 5, w: 3.4 }, { s: 250, len: 9, u: 5, w: 3.4 } ], coins: [ { s: 86, n: 6, u: 4 }, { s: 144, n: 5, u: 0 }, { s: 184, n: 5, u: 6 }, { s: 246, n: 6, u: - 4 } ], pads: [ { s: 320, len: 7 } ] },
			{ go: 70, y: - 0.6, w: 16, sea: true },
			{ go: 230, w: 17, sea: true, waves: [ { s: 10, len: 210, every: 70, high: 1.7, speed: 7 } ], hazards: [ { kind: 'geyser', s: 90, u: - 6, r: 2.6, up: 18, every: 4 }, { kind: 'geyser', s: 170, u: 7, r: 2.6, up: 18, every: 4, phase: 0.5 } ], coins: [ { s: 40, n: 9, u: 0, arc: 3 }, { s: 96, n: 9, u: - 6, arc: 6, gap: 3.6 }, { s: 176, n: 9, u: 7, arc: 6, gap: 3.6 } ] },
			{ go: 280, turn: - 60, w: 17, sea: true, waves: [ { s: 0, len: 270, every: 62, high: 1.5, speed: 6 } ], rocks: [ [ 40, - 6 ], [ 74, 9 ], [ 110, 0 ], [ 150, - 11 ], [ 190, 6 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.6 } ) ), coins: [ { s: 30, n: 8, u: 7 }, { s: 84, n: 8, u: - 7 }, { s: 156, n: 9, u: 2, arc: 4 } ], boxes: [ { s: 126, us: [ - 10, - 5, 5, 10 ], h: 0.6 }, { s: 226, us: [ - 6, - 2, 2, 6 ], h: 0.6 } ] },
			{ go: 70, y: 1.2, w: 9, sea: true },
			{ go: 110, turn: - 120, y: 7, w: 8.5, coins: [ { s: 24, n: 18, u: - 5 } ] },
			{ go: 80, turn: 90, w: 9, pads: [ { s: 76, len: 7 } ] },
			{ free: true, w: 10, boxes: [ { s: 24 } ], hazards: [ { kind: 'roll', s: 40, len: 100, u: - 4.5, by: 1, every: 4.5, r: 1.5 }, { kind: 'roll', s: 40, len: 100, u: 4.5, by: 1, every: 4.5, r: 1.5, phase: 0.5 } ], holes: [ { s: 60, len: 8, u: 0, w: 2.6 }, { s: 100, len: 8, u: 0, w: 2.6 } ] },
			{ go: 90, turn: - 30, w: 6.5, tip: - 78, y: 12 },
			{ go: 250, turn: - 150, w: 6.5, tip: - 90, y: 24, pads: [ { s: 60, len: 6, u: 3, w: 1.8 }, { s: 170, len: 6, u: - 3, w: 1.8 } ], coins: [ { s: 30, n: 26, u: 0, sway: 4, gap: 6 } ] },
			{ go: 130, w: 6.5, tip: - 180, y: 28 },
			{ go: 220, w: 6.5, tip: - 180, turn: 90, pads: [ { s: 70, len: 7 } ], coins: [ { s: 20, n: 30, u: - 3, u2: 3, gap: 5 } ], boxes: [ { s: 200, us: [ - 3.5, 0, 3.5 ] } ] },
			{ go: 200, w: 7, tip: - 360, y: 10 }, // (rolled right over: the ground again)
			{ go: 110, w: 8.5, y: 5, ramps: [ { s: 40, len: 10, rise: 2.6, gap: 22 } ], coins: [ { s: 50, n: 8, arc: 2.4, h: 1.6 } ] },
			{ go: 130, w: 9, y: 3 }
		], { w: 9, y: 3 } )
	},
	{ // (snow. A road up through a storm; a chain as thick as houses, and the road wound about it, up through the clouds; a kingdom afloat in the sun: gardens on
		//  islands, a palace of stone and ice, its tower climbed inside, a flight about it; and down a slide of ice, back through the clouds to a frozen lake)
		name: 'Shell Summit', theme: 'peaks', seed: 47, tint: 0x59e0ff, high: 13, clouds: 130, about: 'Over a cliff in a storm, and on by air or up a great chain to a palace of ice above the clouds',
		...lay( [
			// (the storm: round and round, and off a cliff)
			{ go: 130, w: 8.5, songs: [ { s: 0, name: 'peaks' } ], boxes: [ { s: 60 } ], pads: [ { s: 90, len: 7 } ] },
			{ go: 80, turn: 50, tip: 46, w: 7, y: 6 },
			{ go: 420, turn: 380, tip: 54, y: 40, w: 7, coins: [ { s: 40, n: 18, u: 0, sway: 4, gap: 4 }, { s: 260, n: 18, u: 0, sway: - 4, gap: 4 } ], pads: [ { s: 180, len: 6, u: 3, w: 1.8 } ] },
			{ go: 90, turn: 40, tip: 0, y: 43, w: 9, boxes: [ { s: 74 } ],
				shorts: [ { s: 46, len: 325, us: [ - 6, - 10.4, - 25.6, - 40, - 48.6, - 52.9, - 54, - 51.9, - 46.4, - 42.4, - 35.3, - 14.4, - 6 ], w: 5.5, gap: [ 0.29, 0.36 ], land: 10, rise: 2.7, coins: 20 } ] },
			{ go: 250, turn: - 100, y: 46, w: 8.5, open: true, hazards: [ { kind: 'roll', s: 20, len: 220, u: 3.4, by: 1.4, every: 6, r: 1.6 }, { kind: 'roll', s: 20, len: 220, u: - 3.4, by: 1.4, every: 7.2, r: 1.6, phase: 0.5 } ], coins: [ { s: 40, n: 8, u: 6.4 }, { s: 120, n: 8, u: - 6.4 }, { s: 190, n: 8, u: 6.4 } ], holes: [ { s: 100, len: 9, u: 1, w: 2.6 }, { s: 165, len: 9, u: - 2, w: 2.6 } ] },
			{ go: 60, turn: 60, w: 9, y: 47, pads: [ { s: 20, len: 7, u: 3, w: 2.2 } ], coins: [ { s: 12, n: 10, u: 5 } ] },
			{ go: 80, w: 9, y: 47, pads: [ { s: - 34, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			{ go: 360, turn: 200, y: 62, w: 15, quick: 60, air: true, hoops: [ { s: 40, u: 0, h: 6 }, { s: 90, u: - 7, h: 8 }, { s: 140, u: 5, h: 4 }, { s: 195, u: 9, h: 8 }, { s: 250, u: - 2, h: 3 }, { s: 305, u: - 9, h: 7 }, { s: 355, u: 0, h: 6 } ], coins: [ { s: 100, n: 9, u: - 6, u2: 4, h: 5, gap: 4 }, { s: 205, n: 9, u: 8, u2: - 1, h: 5, gap: 4 }, { s: 312, n: 9, u: - 8, u2: - 1, h: 6, gap: 4 } ], boxes: [ { s: 165, us: [ 0, 5, 10 ], h: 4 }, { s: 330, us: [ - 9, - 4, 1 ], h: 4 } ] },
			// (the chain: down onto it, and up it on wheels, or on over it)
			{ go: 60, w: 10, y: 66, air: { w: 17, land: true, sky: 17, len: 490 }, look: { look: 'quay' }, hoops: [ { s: 30, u: 8, h: 9 } ] },
			{ go: 430, w: 6.6, y: 202, look: { look: 'chain' }, songs: [ { s: - 40, name: 'palace' } ], pads: [ 30, 110, 190, 270, 350 ].map( ( s, i ) => ( { s, len: 8, u: i % 2 ? 2.4 : - 2.4, w: 2.4 } ) ), coins: [ { s: 60, n: 12, u: - 3 }, { s: 140, n: 12, u: 3 }, { s: 220, n: 12, u: - 3 }, { s: 300, n: 12, u: 3 }, { s: 66, n: 9, u: 9, u2: 11, h: 9, gap: 4.4 }, { s: 236, n: 9, u: - 10, u2: - 8, h: 11, gap: 4.4 } ],
				hoops: [ { s: 50, u: 10, h: 9 }, { s: 118, u: 11, h: 12 }, { s: 186, u: 0, h: 14 }, { s: 254, u: - 11, h: 11 }, { s: 322, u: - 4, h: 9 }, { s: 384, u: 0, h: 6 } ], boxes: [ { s: 246, us: [ - 3.4, 0, 3.4 ] }, { s: 160, us: [ 4, 10 ], h: 12 } ] },
			// (the islands)
			{ go: 90, w: 11, y: 202, boxes: [ { s: 24 } ],
				shorts: [ { s: 46, len: 290, us: [ - 6, - 9, - 23, - 35, - 42, - 45.5, - 46.5, - 45.5, - 42, - 35, - 23, - 9, - 6 ], w: 4.4, look: 'links', kick: [ [ 0.2, 0.225 ], [ 0.42, 0.445 ], [ 0.64, 0.665 ] ], coins: 22 } ] },
			{ go: 200, turn: - 110, w: 10, y: 204, look: { look: 'garden' }, coins: [ { s: 40, n: 24, u: 6 } ], hazards: [ { kind: 'cross', s: 120, u: 0, by: 7.5, every: 4.6, r: 1.5 } ] },
			{ go: 50, w: 9, pads: [ { s: 24, len: 7 } ] },
			{ go: 120, y: 208, turn: 20, w: 8, look: { look: 'bridge' }, gales: [ { s: 30, len: 26, side: 1, every: 4.4, look: 'gust', push: 6 }, { s: 78, len: 26, side: - 1, every: 4.4, phase: 0.5, look: 'gust', push: 6 } ], coins: [ { s: 24, n: 14, u: 0, sway: 3, gap: 5 } ] },
			{ go: 130, turn: 130, w: 10, y: 210, boxes: [ { s: 18 } ], coins: [ { s: 40, n: 18, u: 6 } ] },
			{ go: 170, turn: 30, w: 8.5, look: { look: 'bridge' }, pads: [ { s: 14, len: 7 } ], ramps: [ { s: 34, len: 11, rise: 2.8, gap: 24 } ], coins: [ { s: 46, n: 8, arc: 2.6, h: 1.7, gap: 3.4 }, { s: 104, n: 10, u: 0, sway: - 3, gap: 5 } ] },
			{ go: 90, w: 13, y: 211, boxes: [ { s: 40, us: [ - 8, - 3, 3, 8 ] } ], pads: [ { s: 70, len: 7 } ] },
			// (the palace: over the floor, or along the frozen canal on its right, and round its cracks)
			{ go: 340, w: 17, y: 211, room: { look: 'hall' }, ice: { look: 'canal', from: 7.4, to: 16.6 }, pads: [ { s: 26, len: 7, u: 12, w: 2.6 }, { s: 118, len: 7, u: 10, w: 2.2 }, { s: 214, len: 7, u: 14, w: 2.2 }, { s: 306, len: 7, u: 12, w: 2.6 } ],
				holes: [ { s: 78, len: 9, u: 10, w: 2.2 }, { s: 168, len: 9, u: 14, w: 2.2 }, { s: 262, len: 9, u: 10.2, w: 2.2 } ], coins: [ { s: 44, n: 7, u: 12 }, { s: 78, n: 5, u: 14.4 }, { s: 130, n: 8, u: 10 }, { s: 168, n: 5, u: 9.4 }, { s: 224, n: 8, u: 14 }, { s: 262, n: 5, u: 14.4 }, { s: 60, n: 8, u: - 3 }, { s: 190, n: 8, u: - 3 } ], boxes: [ { s: 150, us: [ - 12, - 7, - 2, 3 ] } ],
				hazards: [ ...[ 48, 104, 200, 256, 312 ].map( ( s, i ) => ( { kind: 'axe', s, side: - 1, u: - 11.5, every: 3.8, phase: i * 0.29, r: 2.6, look: 'guardian' } ) ), ...[ 76, 176, 232, 286 ].map( ( s, i ) => ( { kind: 'cross', s, u: - 4, by: 8, every: 6.4, phase: i * 0.37, r: 1.5, look: 'pillar' } ) ) ] },
			{ go: 50, w: 8.5, y: 211 },
			{ go: 288, turn: 450, y: 256, w: 8.5, room: { look: 'tower' }, pads: [ { s: 60, len: 7, u: 3, w: 2 }, { s: 170, len: 7, u: 3, w: 2 } ], coins: [ { s: 40, n: 30, u: 0, sway: 4, gap: 5 } ], boxes: [ { s: 250, us: [ - 4, 0, 4 ] } ] },
			{ go: 70, w: 10, y: 256, pads: [ { s: 30, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			// (the flight)
			{ go: 260, turn: 70, y: 250, w: 22, quick: 70, air: true, hoops: [ { s: 40, u: 0, h: 6 }, { s: 92, u: - 7, h: 7 }, { s: 145, u: 2, h: 5 }, { s: 200, u: - 6, h: 7 } ], rocks: [ [ 92, 6 ], [ 120, 15 ], [ 145, - 10 ], [ 176, 12 ], [ 205, 4 ] ].map( ( [ s, u ] ) => ( { s, u, r: 3.4, tall: true, look: 'spire' } ) ),
				coins: [ { s: 80, n: 9, u: 12, h: 5, gap: 3 }, { s: 142, n: 9, u: 6, u2: 5, h: 5, gap: 4 } ], boxes: [ { s: 212, us: [ 11, 15 ], h: 5 } ] },
			{ go: 150, y: 244, w: 11, air: true, sights: [ { kind: 'rose', s: 78 } ], hoops: [ { s: 78, u: 0, h: 5, r: 3.4, coins: 3 } ], coins: [ { s: 40, n: 8, u: 0, h: 5, gap: 4 } ] },
			{ go: 420, turn: - 170, y: 222, w: 22, quick: 70, air: true, sights: [ { kind: 'crystal', s: 210, r: 134 } ], hoops: [ { s: 30, u: 0, h: 6 }, { s: 85, u: - 9, h: 8 }, { s: 140, u: - 13, h: 4 }, { s: 200, u: - 4, h: 7 }, { s: 260, u: - 12, h: 8 }, { s: 320, u: - 3, h: 4 }, { s: 375, u: 0, h: 5 } ],
				rocks: [ [ 110, 8, 6 ], [ 170, 4, 9 ], [ 232, 9, 4 ], [ 290, 5, 7 ] ].map( ( [ s, u, h ] ) => ( { s, u, h, r: 2.4, look: 'shard' } ) ), coins: [ { s: 92, n: 9, u: - 9, u2: - 13, h: 6, gap: 4.4 }, { s: 205, n: 9, u: - 5, u2: - 11, h: 7, gap: 4.4 }, { s: 110, n: 30, u: 16, h: 6, gap: 4 } ], boxes: [ { s: 180, us: [ - 16, - 10, 14, 19 ], h: 5 } ] },
			{ go: 90, w: 10, y: 218, boxes: [ { s: 40 } ] },
			// (the slide)
			{ go: 60, turn: 20, w: 8, tip: 22, y: 216 },
			{ go: 640, turn: 490, y: 150, w: 7.5, tip: 22, look: { look: 'slide' }, coins: [ { s: 60, n: 24, u: 4, gap: 5 }, { s: 300, n: 24, u: 4, gap: 5 } ], pads: [ 40, 190, 340, 490 ].map( ( s ) => ( { s, len: 7, u: 2, w: 2.4 } ) ) },
			{ go: 60, w: 9, tip: 0, y: 146 },
			{ go: 420, turn: 10, y: 16, w: 13, songs: [ { s: 90, name: 'peaks' } ], air: true, hoops: [ { s: 50, u: 0, h: 5 }, { s: 110, u: - 5, h: 7 }, { s: 170, u: 5, h: 4 }, { s: 235, u: - 4, h: 6 }, { s: 300, u: 4, h: 5 }, { s: 360, u: 0, h: 4 } ], coins: [ { s: 116, n: 11, u: - 4, u2: 4, h: 5, gap: 4.4 }, { s: 242, n: 11, u: - 3, u2: 3, h: 5, gap: 4.4 } ] },
			// (the valley, a barrel roll, the lake)
			{ free: true, w: 8.5, y: 16, pads: [ { s: 50, len: 7 } ] },
			{ go: 70, turn: 70, w: 8.5, coins: [ { s: 14, n: 10, u: 5 } ] },
			{ go: 100, turn: - 100, w: 8.5, coins: [ { s: 20, n: 16, u: - 5 } ] },
			{ go: 110.5, turn: 130, w: 8, boxes: [ { s: 100, us: [ - 4, 0, 4 ] } ] },
			{ go: 260, tip: 360, y: 8, w: 6.6, coins: [ { s: 40, n: 30, u: 0, sway: 3, gap: 6 } ] },
			{ go: 140, y: 3, w: 9, boxes: [ { s: 60 } ], pads: [ { s: 24, len: 7 } ], hazards: [ { kind: 'stomp', s: 100, u: - 4, r: 2.4, every: 3.2 }, { kind: 'stomp', s: 100, u: 4, r: 2.4, every: 3.2, phase: 0.5 } ] },
			{ go: 60, w: 30, field: true, ice: true },
			{ go: 240, turn: 20, w: 30, field: true, ice: true, rocks: [ [ 20, - 8 ], [ 36, 12 ], [ 70, 0 ], [ 84, - 20 ], [ 88, 22 ], [ 126, 9 ], [ 134, - 9 ], [ 170, 24 ], [ 178, - 2 ], [ 206, 12 ], [ 210, - 21 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.7 } ) ), hazards: [ { kind: 'cross', s: 54, u: 0, by: 16, every: 7, r: 1.6 }, { kind: 'cross', s: 106, u: 0, by: 18, every: 8, r: 1.6, phase: 0.4 }, { kind: 'cross', s: 156, u: 0, by: 16, every: 7, r: 1.6, phase: 0.7 } ], mounds: [ { s: 110, u: 21, r: 15, h: 3.6 }, { s: 190, u: - 14, r: 13, h: 3.2 } ], coins: [ { s: 54, n: 7, u: - 14 }, { s: 98, n: 9, u: 21 }, { s: 180, n: 8, u: - 14 } ], boxes: [ { s: 142, us: [ - 18, - 6, 2, 16 ] } ] },
			{ go: 60, w: 9, field: true, ice: true, holes: [ { s: 6, len: 8, u: - 14, w: 5 }, { s: 6, len: 8, u: 14, w: 5 } ] },
			{ go: 60, turn: 60, w: 9, coins: [ { s: 12, n: 10, u: 5.5 } ] },
			{ go: 60, w: 9, boxes: [ { s: 24 } ], pads: [ { s: 42, len: 7 } ] },
			{ go: 50, turn: 50, w: 9, coins: [ { s: 10, n: 8, u: 5.5 } ] },
			{ go: 130, w: 9, ramps: [ { s: 70, len: 11, rise: 2.8, gap: 20 } ], coins: [ { s: 80, n: 8, arc: 2.4, h: 1.7 } ] },
			{ free: true, w: 9, y: 3 }
		], { w: 9, y: 3 } )
	},
	{ // (a warm bay: over the dunes; then by sea, over it, or on wings; up a cliff and off it; and home under the coconuts)
		name: 'Seashell Bay', theme: 'bay', seed: 61, tint: 0xffb02e, water: 0, whirl: [ 85, 50 ] /* (how wide its whirlpool's road is laid: whirl.js) */, about: 'By sea, by air, and down a whirlpool to a sunken palace',
		...lay( [
			{ go: 140, w: 9, boxes: [ { s: 60 } ], pads: [ { s: 100, len: 7 } ] },
			{ go: 75, turn: - 80, w: 9, coins: [ { s: 16, n: 12, u: - 5 } ] },
			{ go: 135, turn: 150, w: 9, coins: [ { s: 30, n: 22, u: 5 } ] },
			{ go: 60, w: 30, field: true, boxes: [ { s: 50, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 210, w: 30, turn: 10, field: true, y: 2, mounds: [ { s: 34, u: 0, r: 17, h: 3.6 }, { s: 84, u: - 16, r: 17, h: 4 }, { s: 96, u: 17, r: 16, h: 3.6 }, { s: 150, u: 2, r: 18, h: 4.2 } ], rocks: [ [ 10, 20 ], [ 18, - 24 ], [ 60, 8 ], [ 66, - 7 ], [ 122, 0 ], [ 126, 26 ], [ 130, - 25 ], [ 184, - 14 ], [ 186, 15 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.3 } ) ), hazards: [ { kind: 'cross', s: 60, u: 16, by: 8, every: 6, r: 1.5 }, { kind: 'cross', s: 112, u: - 12, by: 9, every: 6, r: 1.5 }, { kind: 'cross', s: 176, u: 0, by: 9, every: 5, r: 1.5 } ], coins: [ { s: 22, n: 9, u: 0, arc: 2 }, { s: 74, n: 8, u: - 16, arc: 2 }, { s: 86, n: 8, u: 17, arc: 2 }, { s: 140, n: 9, u: 2, arc: 2 } ] },
			{ go: 80, w: 26, y: 0, sea: true, field: false, boxes: [ { s: 66, us: [ - 20, - 14, - 8, 3, 9, 15, 21 ], h: 0.5 } ] },
			// (three ways: the bridge on the left, wings up the middle, the waves everywhere)
			{ go: 620, w: 28, turn: 60, sea: true, waves: [ { s: 20, len: 580, every: 70, high: 1.7, speed: 6 } ],
				decks: [ { s: 24, len: 560, at: [ [ 0, - 20, - 0.3, 5 ], [ 0.13, - 20, 9, 5 ], [ 0.32, - 21, 10, 4.6 ], [ 0.5, - 14, 11, 4.6 ], [ 0.68, - 21, 10, 4.6 ], [ 0.86, - 18, 8, 5 ], [ 1, - 16, 0, 5 ] ] } ],
				ramps: [ { s: 40, len: 14, rise: 3.6, u: 0, w: 5 } ], air: { u: 0, w: 5.4, sky: 13 }, pads: [],
				hoops: [ { s: 80, u: 0, h: 7 }, { s: 130, u: 9, h: 10 }, { s: 185, u: - 2, h: 9 }, { s: 240, u: 12, h: 11 }, { s: 300, u: 6, h: 6 }, { s: 360, u: 16, h: 10 }, { s: 420, u: 2, h: 8 }, { s: 480, u: 10, h: 10 }, { s: 540, u: 0, h: 6 } ],
				rocks: [ [ 90, 20 ], [ 110, - 13 ], [ 160, 12 ], [ 178, - 10 ], [ 226, 22 ], [ 250, 0 ], [ 290, - 12 ], [ 318, 15 ], [ 372, 4 ], [ 390, - 12 ], [ 440, 18 ], [ 462, - 4 ], [ 520, 10 ], [ 536, - 8 ] ].map( ( [ s, u ] ) => ( { s, u, r: 2 } ) ),
				hazards: [ { kind: 'geyser', s: 140, u: 4, r: 2.6, up: 17, every: 4 }, { kind: 'geyser', s: 270, u: 16, r: 2.6, up: 17, every: 4, phase: 0.5 }, { kind: 'geyser', s: 410, u: 12, r: 2.6, up: 17, every: 4, phase: 0.2 }, { kind: 'cross', s: 205, u: 6, by: 12, every: 8, r: 1.8 }, { kind: 'cross', s: 345, u: 6, by: 14, every: 8, r: 1.8, phase: 0.5 } ],
				coins: [ { s: 110, n: 12, u: - 20 }, { s: 200, n: 14, u: - 21, u2: - 20 }, { s: 290, n: 14, u: - 15, sway: 2 }, { s: 380, n: 14, u: - 21 }, { s: 470, n: 12, u: - 19 }, { s: 190, n: 6, u: 20, low: true }, { s: 420, n: 6, u: - 2, low: true } ], boxes: [ { s: 236, us: [ - 4, 6, 14 ], h: 0.7, low: true }, { s: 400, us: [ - 4, 8, 20 ], h: 0.7, low: true }, { s: 330, us: [ - 17, - 14, - 11 ] }, { s: 215, us: [ 3, 8 ], h: 8, low: true }, { s: 450, us: [ 4, 9 ], h: 7, low: true } ] },
			{ go: 140, w: 14, sea: true, y: 0, pads: [ { s: 24, len: 7, u: 0, w: 3 } ], boxes: [ { s: 60, us: [ - 9, - 3, 3, 9 ], h: 0.5 } ], coins: [ { s: 84, n: 10, u: 0, sway: 5, gap: 4 } ] },
			// (down a whirlpool, out through its side, and the sea closes over them)
			{ spiral: [ 85, 50 ], turns: - 1, y: - 30, w: 14, sea: { river: true }, coins: [ { s: 50, n: 18, u: 6, gap: 4 }, { s: 170, n: 18, u: - 6, gap: 4 }, { s: 300, n: 18, u: 0, sway: 7, gap: 4 } ], hoops: [ [ 130, - 5 ], [ 260, 6 ], [ 390, 0 ] ].map( ( [ s, u ] ) => ( { s, u, h: 1.4, r: 3, coins: 3 } ) ), rocks: [ [ 108, - 8 ], [ 222, 9 ], [ 334, - 8 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.6, look: 'wreck' } ) ), pads: [ { s: 70, len: 7, u: 5, w: 2.6 }, { s: 160, len: 7, u: - 5, w: 2.6 }, { s: 290, len: 7, u: 0, w: 2.6 }, { s: 385, len: 7, u: 4, w: 2.6 } ] },
			{ go: 80, w: 13, y: - 41, sea: { river: true } },
			// (a tube of glass along the bottom; here and there it leaks)
			{ go: 482, turn: - 100, w: 37.7, field: true, y: - 46, tube: { r: 12 },
				rocks: [ [ 104, - 9 ], [ 128, 36 ], [ 150, 3 ], [ 158, - 24 ], [ 190, 12 ], [ 204, 1 ], [ 236, 28 ], [ 248, 0 ], [ 262, - 30 ], [ 300, 12 ], [ 338, 3 ], [ 350, - 26 ], [ 378, 10 ], [ 392, - 9 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.3, look: 'urchin' } ) ),
				gales: [ { s: 134, len: 36, side: 1, every: 4.4, push: 11, look: 'leak' }, { s: 222, len: 36, side: - 1, every: 4.4, phase: 0.4, push: 11, look: 'leak' }, { s: 312, len: 36, side: 1, every: 4.4, phase: 0.7, push: 11, look: 'leak' } ],
				pads: [ { s: 20, len: 7, u: 0, w: 4 }, { s: 90, len: 6, u: 0, w: 3 }, { s: 168, len: 6, u: 22, w: 3 }, { s: 172, len: 6, u: - 8, w: 3 }, { s: 270, len: 6, u: 37.6, w: 3 }, { s: 276, len: 6, u: 7, w: 3 }, { s: 360, len: 6, u: - 18, w: 3 }, { s: 430, len: 7, u: 0, w: 4 } ],
				coins: [ { s: 92, n: 24, u: 8, u2: 48, gap: 3.4 }, { s: 184, n: 24, u: - 4, u2: - 44, gap: 3.4 }, { s: 284, n: 22, u: 24, u2: 62, gap: 3.4 }, { s: 410, n: 8, u: 5, u2: 0 } ],
				boxes: [ { s: 180, us: [ - 20, - 4, 4, 18, 37 ] }, { s: 328, us: [ - 26, - 12, 0, 12, 26 ] } ] },
			{ go: 60, w: 30, field: true, y: - 46, pads: [ { s: 6, len: 7, u: - 6, w: 3 }, { s: 6, len: 7, u: 6, w: 3 } ], boxes: [ { s: 50, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			// (the reef: any way you like through it)
			{ go: 446, turn: - 60, w: 30, field: true, y: - 46, mounds: [ { s: 62, u: 0, r: 17, h: 3.6 }, { s: 134, u: - 16, r: 17, h: 4.2 }, { s: 150, u: 17, r: 16, h: 3.8 }, { s: 244, u: 1, r: 18, h: 4.6 }, { s: 340, u: - 14, r: 17, h: 4 }, { s: 356, u: 16, r: 16, h: 3.8 } ],
				rocks: [ [ 22, 14 ], [ 28, - 17 ], [ 92, 9 ], [ 98, - 8 ], [ 104, 26 ], [ 108, - 27 ], [ 184, 0 ], [ 190, - 22 ], [ 196, 22 ], [ 286, 8 ], [ 292, - 10 ], [ 298, 27 ], [ 302, - 27 ], [ 392, 1 ], [ 398, 20 ], [ 402, - 19 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.6 } ) ),
				hazards: [ ...clams( [ 84, 2 ], [ 118, 8 ], [ 176, - 12 ], [ 206, 13 ], [ 312, 4 ], [ 388, 11 ] ), ...jellies( [ 112, - 8, 14, 9 ], [ 216, 4, 18, 10, 0.3 ], [ 318, - 2, 18, 9, 0.6 ], [ 414, 0, 16, 9, 0.2 ] ), { kind: 'geyser', s: 72, u: 20, r: 2.6, up: 16, every: 4 }, { kind: 'geyser', s: 168, u: 16, r: 2.6, up: 16, every: 4, phase: 0.5 }, { kind: 'geyser', s: 266, u: - 19, r: 2.6, up: 16, every: 4, phase: 0.25 } ],
				coins: [ { s: 50, n: 9, u: 0, arc: 2.4 }, { s: 122, n: 9, u: - 16, arc: 2.6 }, { s: 138, n: 9, u: 17, arc: 2.6 }, { s: 232, n: 10, u: 1, arc: 2.8 }, { s: 328, n: 9, u: - 14, arc: 2.6 }, { s: 344, n: 9, u: 16, arc: 2.6 } ], boxes: [ { s: 222, us: [ - 20, - 12, - 4, 4, 12, 20 ] } ], pads: [ { s: 40, len: 7, u: 0, w: 2.6 }, { s: 110, len: 7, u: 14, w: 2.6 }, { s: 214, len: 7, u: - 3, w: 2.6 }, { s: 322, len: 7, u: 9, w: 2.6 } ] },
			// (the sunken palace: in by the shell gate, down the great hall)
			{ go: 60, w: 13, y: - 46, room: { look: 'gate' }, pads: [ { s: 24, len: 7 } ] },
			{ go: 242, w: 13, room: { look: 'hall' }, rocks: [ [ 52, - 6 ], [ 84, 4 ], [ 178, - 2 ], [ 206, - 10 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.6, look: 'column' } ) ), ramps: [ { s: 108, len: 10, rise: 2.4, u: 7, w: 3.4 } ], hoops: [ fire( 131, 7, 3.4, 5 ) ], hazards: [ ...clams( [ 34, 5 ], [ 70, - 2 ], [ 142, - 7 ], [ 192, 3 ] ), ...jellies( [ 98, - 4, 6, 7 ], [ 220, 0, 9, 7, 0.5 ] ) ], coins: [ { s: 22, n: 8, u: - 3 }, { s: 84, n: 7, u: - 5 }, { s: 148, n: 9, u: 6 }, { s: 196, n: 7, u: - 5 } ], boxes: [ { s: 118, us: [ - 9, - 5, - 1 ] } ], pads: [ { s: 60, len: 7, u: 6, w: 2.4 }, { s: 94, len: 7, u: 7, w: 2.4 }, { s: 160, len: 7, u: - 6, w: 2.4 }, { s: 228, len: 7 } ] },
			// (round by the corridor, or through the treasury: there's more in there than treasure)
			{ go: 60, w: 8, room: { look: 'court' }, ...treasury( 30, 180, BEHIND.map( ( u ) => - u ), [ 0.36, 0.68 ] ), pads: [ { s: 100, len: 7, u: - 24.6, w: 2.2 }, { s: 148, len: 7, u: - 25.6, w: 2.2 } ] },
			{ go: 115, turn: - 125, w: 8, room: { look: 'court' }, coins: [ { s: 24, n: 20, u: 4.5 } ], hazards: clams( [ 50, - 3 ], [ 84, 2 ] ) },
			{ go: 60, w: 9, room: { look: 'court' }, pads: [ { s: 6, len: 7 } ], boxes: [ { s: 44, us: [ - 5, - 1.7, 1.7, 5 ] } ] },
			// (whose palace it is)
			{ go: 205, turn: 60, w: 17, y: - 48, room: { look: 'throne' }, hazards: [ [ 44, - 9 ], [ 74, 1 ], [ 100, - 6 ], [ 126, 8 ], [ 154, - 2 ], [ 180, 6 ] ].map( ( [ s, u ], i ) => ( { kind: 'arm', s, u, side: - 1, every: 3.8, phase: i * 0.37, r: 2.6 } ) ), coins: [ { s: 30, n: 9, u: 8 }, { s: 78, n: 9, u: - 3 }, { s: 130, n: 9, u: 3 } ], boxes: [ { s: 112, us: [ - 11, - 5, 1, 12 ] } ], pads: [ { s: 54, len: 7, u: 9, w: 2.4 }, { s: 108, len: 7, u: - 1, w: 2.4 }, { s: 164, len: 7, u: 9, w: 2.4 } ] },
			// (up a stream of bubbles, and out of the sea)
			{ go: 60, w: 14, y: - 48, pads: [ { s: 24, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			{ go: 443, turn: - 135, y: 12, w: 14, air: true, ...streams( [ { s: 40, len: 270, u: 0, h: 5.5, r: 4.4, round: 3, turns: 2 } ] ), rocks: [], boxes: [ { s: 350, us: [ - 6, 0, 6 ], h: 5 } ], coins: [ { s: 330, n: 12, u: 0, h: 6, gap: 4 } ] },
			{ go: 170, y: 2.5, w: 14, air: true, hoops: [ { s: 30, u: 0, h: 5 }, { s: 100, u: 0, h: 4 } ] },
			{ go: 60, w: 9, y: 2.5, pads: [ { s: 40, len: 7 } ] },
			{ go: 70, turn: -60, w: 8.5, y: 5, coins: [ { s: 16, n: 9, u: -5 } ] },
			{ go: 133, turn: 120, w: 8.5, coins: [ { s: 26, n: 20, u: 5 } ] },
			{ go: 70, turn: -60, w: 8.5 },
			{ go: 130, turn: 140, w: 8.5, y: 15, coins: [ { s: 30, n: 20, u: 5 } ] },
			{ go: 95, turn: - 100, w: 8.5, y: 21, coins: [ { s: 20, n: 15, u: - 5 } ] },
			{ go: 75, turn: 75, w: 8.5, y: 24 },
			{ go: 180, w: 8.5, open: true, y: 26, boxes: [ { s: 20 } ], holes: [ { s: 40, len: 9, u: - 5, w: 2.8 }, { s: 90, len: 9, u: 4.6, w: 2.8 }, { s: 140, len: 9, u: - 1, w: 3 } ], hazards: [ { kind: 'cross', s: 70, u: 0, by: 6, every: 4, r: 1.4 } ], coins: [ { s: 36, n: 6, u: 3 }, { s: 86, n: 6, u: - 3 } ] },
			{ go: 70, w: 9, y: 26, pads: [ { s: 34, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			{ go: 553, turn: 75, y: 11.6, w: 14, air: true, hoops: [ { s: 45, u: 0, h: 6 }, { s: 95, u: 8, h: 8 }, { s: 150, u: - 6, h: 5 }, { s: 205, u: - 10, h: 9 }, { s: 260, u: 3, h: 3 }, { s: 315, u: 9, h: 7 }, { s: 375, u: 0, h: 5 }, { s: 435, u: - 7, h: 7 }, { s: 495, u: 4, h: 5 } ], coins: [ { s: 105, n: 9, u: 6, u2: - 5, h: 6, gap: 4 }, { s: 215, n: 9, u: - 9, u2: 2, h: 5, gap: 4 }, { s: 325, n: 9, u: 8, u2: 0, h: 5, gap: 4 } ], boxes: [ { s: 180, us: [ - 12, - 7, - 2 ], h: 5 } ] },
			{ go: 100, w: 9, y: 5, pads: [ { s: 70, len: 7 } ] },
			{ go: 110, turn: - 130, w: 9, y: 4, coins: [ { s: 24, n: 18, u: - 5 } ], pads: [ { s: 92, len: 7, u: - 4, w: 2.6 } ] },
			{ free: true, w: 12, boxes: [ { s: 20, us: [ - 7, - 2.5, 2.5, 7 ] } ], hazards: [ { kind: 'stomp', s: 60, u: - 5, r: 2.6, every: 3.2 }, { kind: 'stomp', s: 60, u: 5, r: 2.6, every: 3.2, phase: 0.5 }, { kind: 'stomp', s: 100, u: 0, r: 2.6, every: 2.8, phase: 0.2 } ], coins: [ { s: 54, n: 5, u: 0 }, { s: 94, n: 5, u: 6 } ] },
			{ go: 135, turn: 160, w: 9, y: 3, coins: [ { s: 30, n: 22, u: 5.5 } ], pads: [ { s: 12, len: 7 }, { s: 110, len: 7, u: 4, w: 2.6 } ] },
			{ free: true, w: 9, y: 3 }
		], { w: 9, y: 3 } )
	},
	{ // (the jungle: in among the great trees, up and over inside a snake, a gorge under swinging blades, through a hollow log to the
		//  lost temple, round and round the great tree to its top, off it, down a river of crocodiles, and home by the hall of traps)
		name: 'Temple Tumble', theme: 'jungle', seed: 51, tint: 0x8fe04a, water: - 0.6, land: 'hills', high: 12, about: 'A lost temple, a rain forest in crystal caves, white water, crocodiles',
		...lay( [
			{ go: 150, w: 9, boxes: [ { s: 62 } ], pads: [ { s: 100, len: 7 } ], sights: [ { kind: 'totems', s: 26 }, { kind: 'totems', s: 90 }, { kind: 'vines', s: 58 }, { kind: 'vines', s: 124 } ] },
			{ go: 75, turn: 70, w: 9, coins: [ { s: 16, n: 12, u: 5 } ] },
			// (the great trees: any way you like between them)
			{ go: 60, w: 30, field: true, boxes: [ { s: 50, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 280, turn: 20, w: 30, field: true, pads: [ { s: 6, len: 7, u: 0, w: 2.6 }, { s: 224, len: 7, u: 5, w: 2.6 } ], mounds: [ { s: 62, u: 1, r: 16, h: 3.4 }, { s: 150, u: - 17, r: 17, h: 4.2 }, { s: 214, u: 14, r: 17, h: 4 } ],
				rocks: [ [ 14, - 9 ], [ 20, 12 ], [ 40, - 24 ], [ 44, 24 ], [ 86, - 14 ], [ 92, 13 ], [ 106, 8 ], [ 122, 25 ], [ 128, - 4 ], [ 140, 11 ], [ 172, - 1 ], [ 176, 21 ], [ 186, - 25 ], [ 198, - 9 ], [ 236, - 3 ], [ 240, - 27 ], [ 250, 7 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.5 } ) ),
				springs: [ { s: 96, u: - 26, r: 2.6, up: 18 }, { s: 118, u: 13, r: 2.6, up: 18 }, { s: 204, u: - 18, r: 2.6, up: 18 } ],
				hazards: [ { kind: 'cross', s: 32, u: 2, by: 13, every: 6, r: 1.5 }, { kind: 'cross', s: 112, u: - 12, by: 9, every: 5.4, r: 1.5 }, { kind: 'cross', s: 190, u: 6, by: 12, every: 6.4, r: 1.5, phase: 0.4 }, { kind: 'cross', s: 262, u: 0, by: 12, every: 6, r: 1.5 } ],
				coins: [ { s: 48, n: 10, u: 1, arc: 3 }, { s: 98, n: 10, u: - 26, u2: - 20, arc: 7, gap: 3.6 }, { s: 120, n: 10, u: 13, u2: 15, arc: 7, gap: 3.6 }, { s: 138, n: 8, u: - 17, arc: 2 }, { s: 206, n: 9, u: - 18, u2: - 12, arc: 7, gap: 3.6 } ], sights: [ { kind: 'head', s: 76, u: 44 }, { kind: 'ruin', s: 160, u: - 46 }, { kind: 'head', s: 236, u: - 45 } ] },
			{ go: 60, w: 9, field: true, pads: [ { s: 44, len: 7 } ] },
			{ go: 90, w: 7, pads: [ { s: 64, len: 7 } ], sights: [ { kind: 'torches', s: 40 } ] },
			{ loop: 27, over: - 26, w: 6.5, sights: [ { kind: 'snake', s: 0 } ] },
			{ free: true, w: 9, sights: [ { kind: 'vines', s: 40 } ] },
			{ go: 140, turn: 150, w: 9, y: 12, coins: [ { s: 32, n: 22, u: 5 } ], pads: [ { s: 110, len: 7, u: 3, w: 2.2 } ] },
			{ go: 40, w: 7, y: 13, boxes: [ { s: 22, us: [ - 3.5, 0, 3.5 ] } ], pads: [ { s: 32, len: 6 } ] },
			// (the gorge)
			{ go: 190, w: 7, open: true, hazards: [ { kind: 'swing', s: 40, u: 0, r: 1.8, every: 3.6 }, { kind: 'swing', s: 92, u: 0, r: 1.8, every: 3.6, phase: 0.85 }, { kind: 'swing', s: 144, u: 0, r: 1.8, every: 3.6, phase: 0.45 } ], pads: [ { s: 168, len: 7 } ], holes: [ { s: 64, len: 8, u: - 4, w: 2.6 }, { s: 116, len: 8, u: 4, w: 2.6 } ], coins: [ { s: 58, n: 6, u: 3 }, { s: 110, n: 6, u: - 3 }, { s: 156, n: 8, u: 0, sway: 3 } ] },
			{ go: 105, turn: - 100, w: 8, y: 14.5, coins: [ { s: 24, n: 16, u: - 5 } ], sights: [ { kind: 'falls', s: 50, u: 44 } ] },
			{ go: 60, w: 6.6, pads: [ { s: 48, len: 6 } ] },
			{ go: 250, tip: 360, y: 14, w: 6.6, coins: [ { s: 30, n: 34, u: 0, sway: 3, gap: 5.6 } ], sights: [ { kind: 'log', s: 14, len: 224 } ] },
			{ go: 40, w: 8, boxes: [ { s: 20, us: [ - 4, 0, 4 ] } ], sights: [ { kind: 'temple', s: 38, on: 124 } ] },
			// (the temple ahead; and up, round and round the great tree)
			{ go: 80, turn: 50, tip: 406, w: 7, y: 13, pads: [ { s: 24, len: 6 } ] },
			{ go: 420, turn: 380, tip: 414, y: 47, w: 7, coins: [ { s: 40, n: 18, u: 0, sway: 4, gap: 4 }, { s: 260, n: 18, u: 0, sway: - 4, gap: 4 } ], pads: [ { s: 180, len: 6, u: 3, w: 1.8 }, { s: 330, len: 6, u: - 3, w: 1.8 } ], sights: [ { kind: 'tree', s: 210, round: 398 }, { kind: 'vines', s: 70 }, { kind: 'torches', s: 120 }, { kind: 'vines', s: 165 }, { kind: 'torches', s: 215 }, { kind: 'vines', s: 262 }, { kind: 'torches', s: 312 }, { kind: 'vines', s: 372 } ] },
			{ go: 90, turn: 40, tip: 360, y: 50, w: 9, boxes: [ { s: 74 } ] },
			{ go: 90, w: 9, y: 50, pads: [ { s: - 40, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ], sights: [ { kind: 'torches', s: 40 } ] },
			{ go: 340, turn: - 90, y: 46, w: 14, air: true, hoops: [ { s: 45, u: 0, h: 6 }, { s: 95, u: - 8, h: 8 }, { s: 150, u: 4, h: 4 }, { s: 205, u: 8, h: 7 }, { s: 262, u: - 3, h: 4 }, { s: 318, u: 0, h: 4 } ], coins: [ { s: 105, n: 9, u: - 7, u2: 3, h: 5, gap: 4 }, { s: 215, n: 9, u: 7, u2: - 2, h: 5, gap: 4 } ], boxes: [ { s: 176, us: [ - 3, 3, 9 ], h: 5 } ] },
			// (the lost temple, high in the side of a mountain: in by its great door, under the blades or along the gallery beside them, out of their reach, and on with a boulder behind)
			{ go: 60, w: 11, y: 46, room: { look: 'shrine', high: 24 }, boxes: [ { s: 46, us: [ - 7, - 2.5, 2.5, 7 ] } ] },
			{ go: 240, w: 12, y: 46, room: { look: 'shrine', high: 24 }, decks: [ { s: 24, len: 186, at: [ [ 0, 9, - 0.3, 3 ], [ 0.18, 9, 5, 3 ], [ 0.5, 8.6, 6, 3 ], [ 0.82, 9, 4.6, 3 ], [ 1, 9, - 0.1, 3 ] ] } ],
				hazards: [ { kind: 'spikes', s: 62, u: - 7, r: 3, every: 3.2 }, { kind: 'spikes', s: 62, u: 1, r: 3, every: 3.2, phase: 0.5 }, { kind: 'swing', s: 98, u: - 3.6, r: 1.8, every: 3.4, reach: 0.62 }, { kind: 'stomp', s: 130, u: - 7, r: 2.7, every: 3.2 }, { kind: 'stomp', s: 130, u: 0, r: 2.7, every: 3.2, phase: 0.5 }, { kind: 'swing', s: 164, u: - 3.6, r: 1.8, every: 3.4, phase: 0.5, reach: 0.62 }, { kind: 'spikes', s: 194, u: - 4, r: 3, every: 3 } ],
				coins: [ { s: 64, n: 9, u: 9, u2: 8.6 }, { s: 122, n: 9, u: 8.6, u2: 9 }, { s: 76, n: 6, u: - 7, low: true }, { s: 142, n: 6, u: - 4, low: true } ], boxes: [ { s: 112, us: [ 7.4, 10 ] } ], pads: [ { s: 42, len: 7, u: - 3, w: 2.4 }, { s: 218, len: 7 } ] },
			{ go: 130, turn: 70, w: 11, y: 44, room: { look: 'shrine', high: 20 }, coins: [ { s: 30, n: 16, u: 5 } ], pads: [ { s: 16, len: 7, u: 3, w: 2.4 } ] },
			{ go: 200, w: 11, y: 36, room: { look: 'shrine', high: 20 }, boxes: [ { s: 24, us: [ - 6, 0, 6 ] } ], hazards: [ { kind: 'chase', s: 10, len: 186, u: 0, by: 6, every: 7, r: 2.6 } ], pads: [ { s: 50, len: 7, u: - 5, w: 2.4 }, { s: 104, len: 7, u: 5, w: 2.4 }, { s: 158, len: 7, u: - 4, w: 2.4 } ], coins: [ { s: 64, n: 8, u: - 5, u2: 4 }, { s: 118, n: 8, u: 5, u2: - 4 } ] },
			{ go: 60, w: 9, y: 36, room: { look: 'pass', high: 17 }, pads: [ { s: 30, len: 7 } ] },
			// (the caves: a rain forest under the mountain, a way between crystals, and round a lake, or over it by a fallen tree)
			{ go: 340, turn: - 40, w: 27, y: 36, field: true, room: { look: 'forest', high: 46 }, pads: [ { s: 30, len: 7, u: - 2, w: 2.6 }, { s: 176, len: 7, u: 4, w: 2.6 }, { s: 306, len: 7, u: - 1, w: 2.6 } ], mounds: [ { s: 96, u: 3, r: 16, h: 3.4 }, { s: 196, u: - 15, r: 16, h: 4 }, { s: 262, u: 14, r: 15, h: 3.6 } ],
				rocks: [ [ 48, - 12 ], [ 56, 14 ], [ 74, - 22 ], [ 122, - 12 ], [ 130, 16 ], [ 150, 1 ], [ 168, - 22 ], [ 172, 12 ], [ 236, - 27 ], [ 206, - 2 ], [ 284, 18 ], [ 300, - 20 ] ].map( ( [ s, u ], i ) => ( i % 3 === 1 ? { s, u, r: 1.9, look: 'crystals' } : { s, u, r: 1.5 } ) ),
				springs: [ { s: 110, u: 22, r: 2.6, up: 17 }, { s: 184, u: 18, r: 2.6, up: 17 }, { s: 252, u: - 10, r: 2.6, up: 17 } ], hazards: [ { kind: 'cross', s: 70, u: 2, by: 12, every: 6, r: 1.5 }, { kind: 'cross', s: 140, u: - 8, by: 10, every: 5.6, r: 1.5, phase: 0.4 }, { kind: 'cross', s: 208, u: 8, by: 11, every: 6.2, r: 1.5 }, { kind: 'cross', s: 274, u: 0, by: 12, every: 6, r: 1.5, phase: 0.5 } ],
				coins: [ { s: 78, n: 10, u: 3, arc: 3 }, { s: 112, n: 10, u: 22, u2: 20, arc: 7, gap: 3.6 }, { s: 182, n: 8, u: - 15, arc: 2 }, { s: 186, n: 9, u: 18, u2: 14, arc: 7, gap: 3.6 }, { s: 254, n: 9, u: - 10, u2: - 6, arc: 7, gap: 3.6 } ], boxes: [ { s: 160, us: [ - 15, - 8, 7, 18 ] } ] },
			{ go: 130, turn: 120, w: 9, y: 38, quick: 40, room: { look: 'pass', high: 18 }, coins: [ { s: 34, n: 18, u: 4 } ], pads: [ { s: 12, len: 7 }, { s: 84, len: 7, u: 3, w: 2.2 } ] },
			{ go: 300, turn: 100, w: 11, y: 42, room: { look: 'lake', high: 40, left: 0 }, pads: [ { s: 14, len: 7 } ], coins: [ { s: 76, n: 10, u: - 7 }, { s: 150, n: 12, u: - 3, sway: 4 } ], boxes: [ { s: 130, us: [ - 7, - 2, 3 ] } ], hazards: [ { kind: 'cross', s: 104, u: - 1, by: 7, every: 5.6, r: 1.5 }, { kind: 'cross', s: 190, u: - 1, by: 7, every: 5.2, r: 1.5, phase: 0.5 } ],
				shorts: [ { s: 36, len: 214, us: [ 6, 12, 21, 28, 31, 28, 21, 12, 6 ], w: 4.2, look: 'log', coins: 14, kick: [ [ 0.3, 0.34 ], [ 0.62, 0.66 ] ] } ] },
			{ go: 70, w: 11, y: 42, room: { look: 'rapids', high: 30 }, pads: [ { s: 22, len: 7 } ], ramps: [ { s: 56, len: 12, rise: 2.6 } ] },
			// (white water, down through the mountain and out of its side)
			{ go: 80, w: 16, y: 40, sea: { river: true }, room: { look: 'rapids', high: 30 }, boxes: [ { s: 64, us: [ - 11, - 5, 5, 11 ], h: 0.6 } ] },
			{ go: 280, turn: - 100, w: 18, y: 33, sea: { river: true }, room: { look: 'rapids', high: 28 }, waves: [ { s: 20, len: 240, every: 52, high: 1.4, speed: 7 } ], rocks: [ [ 60, 11 ], [ 104, - 13 ], [ 146, 4 ], [ 196, - 12 ], [ 224, 9 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8, look: 'crystals' } ) ), pads: [ { s: 74, len: 7, u: - 3, w: 2.6 }, { s: 178, len: 7, u: 5, w: 2.6 }, { s: 256, len: 7, u: 0, w: 2.6 } ], coins: [ { s: 34, n: 8, u: 4 }, { s: 114, n: 8, u: 6 }, { s: 186, n: 8, u: 4, u2: - 1 } ] },
			{ go: 64, w: 14, y: 24, sea: { river: true }, room: { look: 'rapids', high: 32 }, ramps: [ { s: 6, len: 10, rise: 2.4, u: - 6, w: 3.6 } ], hoops: [ { s: 32, u: - 6, h: 6, r: 3.2, coins: 4 } ] },
			{ go: 300, turn: 100, w: 18, y: 20, sea: { river: true }, room: { look: 'rapids', high: 28 }, waves: [ { s: 40, len: 240, every: 50, high: 1.5, speed: 7.5 } ], rocks: [ [ 76, 6 ], [ 90, - 9 ], [ 128, 12 ], [ 140, 0 ], [ 186, - 11 ], [ 196, 7 ], [ 240, - 3 ], [ 252, 12 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8, look: 'crystals' } ) ), hazards: [ { kind: 'geyser', s: 112, u: - 7, r: 2.6, up: 17, every: 4 }, { kind: 'geyser', s: 218, u: 6, r: 2.6, up: 17, every: 4, phase: 0.5 } ], pads: [ { s: 60, len: 7, u: - 2, w: 2.6 }, { s: 162, len: 7, u: 4, w: 2.6 } ], coins: [ { s: 116, n: 8, u: - 7, arc: 6, gap: 3.6 }, { s: 150, n: 7, u: - 5 }, { s: 222, n: 8, u: 6, arc: 6, gap: 3.6 } ], boxes: [ { s: 170, us: [ - 10, - 4, 4, 10 ], h: 0.6 } ] },
			{ go: 64, w: 14, y: 11, sea: { river: true }, room: { look: 'rapids', high: 32 }, ramps: [ { s: 6, len: 10, rise: 2.4, u: 6, w: 3.6 } ], hoops: [ { s: 32, u: 6, h: 6, r: 3.2, coins: 4 } ] },
			{ go: 260, turn: - 120, w: 18, y: 8, sea: { river: true }, room: { look: 'rapids', high: 26 }, waves: [ { s: 40, len: 200, every: 50, high: 1.4, speed: 7.5 } ], rocks: [ [ 78, - 9 ], [ 128, 11 ], [ 140, - 12 ], [ 200, 8 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8, look: 'crystals' } ) ), hazards: [ { kind: 'cross', s: 108, u: 0, by: 11, every: 7, r: 1.9 }, { kind: 'cross', s: 168, u: 0, by: 11, every: 6.4, r: 1.9, phase: 0.4 } ], pads: [ { s: 58, len: 7, u: 3, w: 2.6 }, { s: 150, len: 7, u: - 5, w: 2.6 }, { s: 236, len: 7, u: 0, w: 2.6 } ], coins: [ { s: 92, n: 8, u: - 3 }, { s: 206, n: 8, u: - 3 } ] },
			{ go: 74, w: 15, y: - 0.6, sea: { river: true }, room: { look: 'rapids', high: 30 }, hoops: [ { s: 50, u: 0, h: 1.4, r: 3.4, coins: 5 } ] },
			// (the river)
			{ go: 60, w: 17, sea: true, boxes: [ { s: 50, us: [ - 11, - 5, 5, 11 ], h: 0.6 } ], sights: [ { kind: 'falls', s: 10, u: - 46 } ] },
			{ go: 260, turn: 50, w: 17, sea: true, pads: [ { s: 70, len: 7, u: 1, w: 2.6 }, { s: 196, len: 7, u: 5, w: 2.6 } ], waves: [ { s: 0, len: 250, every: 64, high: 1.6, speed: 7 } ], hazards: [ { kind: 'cross', s: 60, u: 0, by: 11, every: 7, r: 1.9 }, { kind: 'cross', s: 130, u: 0, by: 12, every: 6.4, r: 1.9, phase: 0.5 }, { kind: 'cross', s: 206, u: 0, by: 12, every: 7, r: 1.9, phase: 0.2 } ], rocks: [ [ 36, - 9 ], [ 90, 7 ], [ 104, - 13 ], [ 166, - 2 ], [ 184, 12 ], [ 236, - 8 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8 } ) ), coins: [ { s: 24, n: 8, u: 6 }, { s: 86, n: 8, u: - 5 }, { s: 150, n: 8, u: 8 }, { s: 214, n: 8, u: 0, arc: 3 } ] },
			{ go: 210, turn: 20, w: 17, sea: true, pads: [ { s: 70, len: 7, u: 2, w: 2.6 } ], hazards: [ { kind: 'geyser', s: 50, u: - 7, r: 2.6, up: 18, every: 4 }, { kind: 'geyser', s: 120, u: 7, r: 2.6, up: 18, every: 4, phase: 0.5 }, { kind: 'cross', s: 88, u: 0, by: 12, every: 6, r: 1.9 }, { kind: 'cross', s: 164, u: 0, by: 12, every: 6.6, r: 1.9, phase: 0.4 } ], rocks: [ [ 30, 6 ], [ 104, - 10 ], [ 146, - 3 ], [ 184, 11 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8 } ) ), coins: [ { s: 56, n: 8, u: - 7, arc: 6, gap: 3.6 }, { s: 126, n: 8, u: 7, arc: 6, gap: 3.6 } ] },
			{ go: 60, w: 9, sea: true, y: 1, pads: [ { s: 30, len: 7 } ] },
			{ go: 60, w: 9, y: 3, sights: [ { kind: 'totems', s: 40 } ] },
			{ go: 165, turn: 180, w: 9, coins: [ { s: 36, n: 26, u: 5 } ], pads: [ { s: 12, len: 7 }, { s: 90, len: 7, u: 4, w: 2.2 } ] },
			// (the hall of traps: in by the monkey's mouth)
			{ free: true, w: 11, boxes: [ { s: 26, us: [ - 7, - 2.5, 2.5, 7 ] } ], sights: [ { kind: 'mouth', s: 50 }, { kind: 'hall', s: 58, len: 190 } ],
				hazards: [ { kind: 'spikes', s: 74, u: - 5.5, r: 3, every: 3.2 }, { kind: 'spikes', s: 74, u: 5.5, r: 3, every: 3.2, phase: 0.5 }, { kind: 'swing', s: 104, u: 0, r: 1.8, every: 3.4 }, { kind: 'spikes', s: 130, u: 0, r: 3, every: 3 }, { kind: 'stomp', s: 156, u: - 5.5, r: 2.7, every: 3.2 }, { kind: 'stomp', s: 156, u: 5.5, r: 2.7, every: 3.2, phase: 0.5 }, { kind: 'swing', s: 184, u: 0, r: 1.8, every: 3.4, phase: 0.5 }, { kind: 'spikes', s: 212, u: - 5.5, r: 3, every: 3.2, phase: 0.5 }, { kind: 'spikes', s: 212, u: 5.5, r: 3, every: 3.2 }, { kind: 'chase', s: 60, len: 190, u: 0, by: 6, every: 9, r: 2.4 } ],
				coins: [ { s: 68, n: 5, u: 0 }, { s: 122, n: 6, u: 7 }, { s: 122, n: 6, u: - 7 }, { s: 150, n: 5, u: 0 }, { s: 206, n: 5, u: 0 } ], pads: [ { s: 232, len: 7 } ] },
			{ go: 165, turn: - 180, w: 9, coins: [ { s: 36, n: 26, u: - 5 } ], pads: [ { s: 90, len: 7, u: - 4, w: 2.2 } ] },
			{ go: 170, w: 9, y: 3, ramps: [ { s: 60, len: 11, rise: 2.6, gap: 20 } ], coins: [ { s: 70, n: 8, arc: 2.4, h: 1.6 } ], sights: [ { kind: 'vines', s: 24 }, { kind: 'totems', s: 120 } ] }
		], { w: 9, y: 3 } )
	},
	{ // (the mushrooms' hollow, by night: more off the road than on it. A meadow, a long hop from cap to cap, bogs, a cave to drive
		//  anywhere in, walls and ceiling too, round and round the greatest mushroom of all, and off its top)
		name: 'Glowcap Hollow', theme: 'shrooms', seed: 67, tint: 0xd77bff, high: 12, about: 'Off-road, bouncy caps, a cave with no floor or ceiling',
		...lay( [
			{ go: 150, w: 9, boxes: [ { s: 66 } ], pads: [ { s: 112, len: 7 } ], sights: [ { kind: 'smoker', s: 30, u: 31 } ] },
			{ go: 90, turn: 80, w: 9, coins: [ { s: 20, n: 14, u: 5 } ] },
			// (the meadow)
			{ go: 60, w: 30, field: true, boxes: [ { s: 54, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 330, turn: 45, w: 30, field: true, mounds: [ { s: 58, u: 6, r: 17, h: 4 }, { s: 120, u: - 15, r: 17, h: 4.4 }, { s: 196, u: 12, r: 18, h: 4.6 }, { s: 266, u: - 8, r: 17, h: 4.2 } ],
				rocks: [ [ 18, - 12 ], [ 24, 19 ], [ 44, - 23 ], [ 82, - 8 ], [ 90, 22 ], [ 96, - 1 ], [ 142, 8 ], [ 150, 24 ], [ 158, - 4 ], [ 168, - 24 ], [ 214, - 12 ], [ 226, - 25 ], [ 236, 4 ], [ 244, 22 ], [ 292, 10 ], [ 300, - 20 ], [ 310, 1 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.5 } ) ),
				springs: [ { s: 70, u: - 18, r: 2.8, up: 19 }, { s: 132, u: 19, r: 2.8, up: 19 }, { s: 206, u: - 15, r: 2.8, up: 19 }, { s: 278, u: 17, r: 2.8, up: 19 } ],
				hazards: [ { kind: 'cross', s: 34, u: 0, by: 14, every: 7, r: 1.6 }, { kind: 'cross', s: 104, u: 10, by: 11, every: 6, r: 1.6, phase: 0.4 }, { kind: 'cross', s: 182, u: - 8, by: 13, every: 6.4, r: 1.6 }, { kind: 'cross', s: 252, u: 8, by: 14, every: 7, r: 1.6, phase: 0.6 } ],
				coins: [ { s: 44, n: 10, u: 6, arc: 3 }, { s: 72, n: 10, u: - 18, u2: - 12, arc: 7, gap: 3.6 }, { s: 134, n: 10, u: 19, u2: 12, arc: 7, gap: 3.6 }, { s: 208, n: 10, u: - 15, u2: - 8, arc: 7, gap: 3.6 }, { s: 252, n: 9, u: - 8, arc: 3 } ] },
			{ go: 60, w: 14, field: true, y: 6, coins: [ { s: 20, n: 9, u: 0, sway: 3 } ] },
			// (from cap to cap)
			{ go: 280, turn: 20, w: 14, open: true, bouncy: true, y: 6, coins: [ { s: 14, n: 12, u: 0, u2: - 8, h: 1.4, gap: 5 }, { s: 84, n: 12, u: - 8, u2: 8, h: 1.4, gap: 5 }, { s: 154, n: 12, u: 8, u2: - 4, h: 1.4, gap: 5 }, { s: 222, n: 8, u: 0, h: 1.4, gap: 5 } ], boxes: [ { s: 146, us: [ - 9, 0, 9 ], h: 1.6 } ] },
			{ go: 60, w: 9, field: true, y: 5 },
			{ go: 60, w: 8, y: 4,
				shorts: [ { s: 30, len: 180, us: [ 6.5, 8.4, 14.8, 21.1, 24.1, 25.8, 26.5, 26.2, 24.8, 22.2, 15.3, 8.3, 6.5 ], w: 4.6, caps: 5, coins: 14 } ] },
			{ go: 115, turn: 125, w: 8, y: 4, coins: [ { s: 24, n: 20, u: 4.5 } ] },
			{ free: true, w: 9, pads: [ { s: 44, len: 7 } ], boxes: [ { s: 24, us: [ - 5, - 1.7, 1.7, 5 ] } ] },
			{ go: 60, w: 37.6, field: true, y: 4 },
			// (the cave)
			{ go: 520, turn: - 50, w: 37.6, field: true, y: 4, tube: { r: 13 },
				rocks: [ [ 58, - 9 ], [ 66, 12 ], [ 92, 2 ], [ 104, - 24 ], [ 108, 26 ], [ 126, - 12 ], [ 134, 14 ], [ 146, 38 ], [ 156, 1 ], [ 170, - 30 ], [ 176, 24 ], [ 196, - 8 ], [ 204, 12 ], [ 214, - 38 ], [ 232, 32 ], [ 238, - 20 ], [ 246, 2 ], [ 266, 18 ], [ 274, - 34 ], [ 286, - 7 ], [ 294, 38 ], [ 306, 9 ], [ 316, - 24 ], [ 326, 26 ], [ 340, - 1 ], [ 352, - 14 ], [ 360, 14 ], [ 372, 36 ], [ 384, - 30 ], [ 392, 4 ], [ 412, - 11 ], [ 422, 12 ], [ 452, - 8 ], [ 466, - 16 ], [ 470, 17 ] ].map( ( [ s, u ], i ) => ( { s, u, r: 1.3 + 0.5 * ( i % 3 ), ...( i % 3 === 1 ? {} : { look: 'stone' } ) } ) ),
				holes: [ [ 162, 22, 8, 3 ], [ 186, 36, 9, 3.4 ], [ 184, - 14, 8, 2.8 ], [ 220, 3, 9, 3.4 ], [ 224, - 28, 8, 3 ], [ 254, - 11, 9, 3.4 ], [ 296, - 22, 9, 3.4 ], [ 300, 28, 9, 3 ], [ 328, - 35, 9, 3.4 ], [ 368, 25, 8, 3 ], [ 398, - 18, 9, 3 ], [ 400, 15, 9, 3.4 ] ].map( ( [ s, u, len, w ] ) => ( { s, u, len, w } ) ),
				pads: [ { s: 150, len: 6, u: - 8, w: 2 }, { s: 210, len: 6, u: 22, w: 2 }, { s: 280, len: 6, u: 40.8, w: 2 }, { s: 346, len: 6, u: 20, w: 2 } ],
				coins: [ { s: 80, n: 12, u: 8, u2: 20 }, { s: 120, n: 26, u: 19, u2: 61, gap: 3.4 }, { s: 210, n: 24, u: - 2, u2: - 34, gap: 3.4 }, { s: 316, n: 24, u: - 16, u2: - 50, gap: 3.4 }, { s: 430, n: 8, u: 6, u2: 0 } ],
				boxes: [ { s: 172, us: [ - 4, 4, 18, 40.8, - 22 ] }, { s: 356, us: [ - 8, 6, 30, - 24, - 38 ] } ],
				hazards: [ { kind: 'cross', s: 190, u: 2, by: 9, every: 6, r: 1.6 }, { kind: 'cross', s: 278, u: 12, by: 9, every: 6, r: 1.6, phase: 0.3 }, { kind: 'cross', s: 318, u: - 6, by: 9, every: 6, r: 1.6, phase: 0.6 } ] },
			// (the bog: puffballs)
			{ go: 60, w: 30, field: true, y: 4, boxes: [ { s: 50, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 260, turn: 60, w: 30, field: true, y: 3, mounds: [ { s: 50, u: - 10, r: 18, h: 5 }, { s: 130, u: 10, r: 20, h: 6 }, { s: 210, u: - 9, r: 17, h: 4.4 } ],
				rocks: [ [ 20, 14 ], [ 30, - 22 ], [ 76, 12 ], [ 84, - 3 ], [ 92, 25 ], [ 100, - 22 ], [ 158, - 14 ], [ 166, 2 ], [ 176, 22 ], [ 184, - 25 ], [ 232, 12 ], [ 240, - 2 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.5 } ) ), springs: [ { s: 64, u: 18, r: 2.8, up: 19 }, { s: 146, u: - 17, r: 2.8, up: 19 }, { s: 220, u: 17, r: 2.8, up: 19 } ],
				hazards: [ { kind: 'roll', s: 40, u: 18, by: 6, every: 6, r: 1.9 }, { kind: 'cross', s: 108, u: 0, by: 14, every: 7, r: 1.6 }, { kind: 'cross', s: 194, u: 4, by: 14, every: 6.4, r: 1.6, phase: 0.5 } ],
				coins: [ { s: 36, n: 9, u: - 10, arc: 3 }, { s: 66, n: 10, u: 18, u2: 14, arc: 7, gap: 3.6 }, { s: 114, n: 11, u: 10, arc: 4 }, { s: 148, n: 10, u: - 17, u2: - 12, arc: 7, gap: 3.6 } ] },
			{ go: 110, w: 8, field: true, y: 4 },
			// (round and up)
			{ go: 440, turn: 400, y: 38, w: 8, coins: [ { s: 50, n: 20, u: 0, sway: 4, gap: 4 }, { s: 270, n: 20, u: 0, sway: - 4, gap: 4 } ], boxes: [ { s: 224 } ], pads: [ { s: 150, len: 6, u: 3.5, w: 1.8 }, { s: 350, len: 6, u: - 3.5, w: 1.8 } ], sights: [ { kind: 'great', s: 220, round: 396 }, { kind: 'glows', s: 40, len: 190 }, { kind: 'glows', s: 235, len: 190 } ] },
			{ go: 90, w: 9, y: 38, pads: [ { s: - 40, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			{ go: 280, turn: 40, y: 3, w: 14, air: true, hoops: [ { s: 45, u: 0, h: 6 }, { s: 98, u: 8, h: 8 }, { s: 152, u: - 5, h: 4 }, { s: 214, u: - 6, h: 7 } ], coins: [ { s: 108, n: 9, u: 7, u2: - 4, h: 5, gap: 4 }, { s: 220, n: 9, u: - 6, u2: 3, h: 5, gap: 4 } ], boxes: [ { s: 184, us: [ - 9, - 3, 3 ], h: 5 } ] },
			{ go: 60, w: 9, field: true },
			{ go: 90, turn: 90, w: 9, coins: [ { s: 18, n: 16, u: 5 } ] },
			// (the mossy humps)
			{ go: 50, w: 22, field: true },
			{ go: 262, w: 22, field: true, mounds: [ [ 26, - 8 ], [ 34, 11 ], [ 74, 3 ], [ 82, - 15 ], [ 116, 12 ], [ 122, - 6 ], [ 164, 0 ], [ 170, 16 ], [ 204, - 11 ], [ 212, 8 ] ].map( ( [ s, u ], i ) => ( { s, u, r: 11, h: 2.6 + 0.3 * ( i % 3 ) } ) ), springs: [ { s: 96, u: - 1, r: 2.8, up: 19 }, { s: 144, u: - 14, r: 2.8, up: 19 } ], rocks: [ [ 54, 0 ], [ 56, 19 ], [ 100, 18 ], [ 142, 4 ], [ 186, - 7 ], [ 188, - 18 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.4 } ) ), coins: [ { s: 60, n: 9, u: 3, arc: 2 }, { s: 98, n: 10, u: - 1, u2: 2, arc: 7, gap: 3.6 }, { s: 150, n: 9, u: 0, arc: 2 } ], hazards: [ { kind: 'cross', s: 58, u: 6, by: 10, every: 6, r: 1.6 }, { kind: 'cross', s: 190, u: 2, by: 12, every: 6, r: 1.6, phase: 0.5 } ] },
			{ go: 50, w: 9, field: true },
			{ go: 85, turn: - 90, w: 9, coins: [ { s: 16, n: 15, u: - 5 } ] },
			{ free: true, w: 9 }
		], { w: 9, y: 3 } )
	},
	{ // (the sky: over the clouds, off on wings and down streams of wind that turn you round and round, a dive round a tornado, a bare road
		//  that great fans blow across, over and over along a corkscrew, a cloud under a blimp's bombs, and up on wings again)
		name: 'Blimp Blitz', theme: 'sky', seed: 73, tint: 0x8fd0ff, high: - 99, about: 'Wide open air, wind tunnels, a tornado dive, a bombing blimp',
		...lay( [
			{ go: 150, w: 9, boxes: [ { s: 64 } ], pads: [ { s: 108, len: 7 } ] },
			{ go: 95, turn: - 100, w: 9, coins: [ { s: 20, n: 16, u: - 5 } ] },
			// (a cloud: fans in its floor, twisters)
			{ go: 60, w: 30, field: true, boxes: [ { s: 52, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 270, turn: - 30, w: 30, field: true, mounds: [ { s: 60, u: 4, r: 18, h: 4.4 }, { s: 150, u: - 15, r: 18, h: 4.6 }, { s: 216, u: 12, r: 18, h: 4.4 } ],
				springs: [ { s: 40, u: - 18, r: 3, up: 20 }, { s: 96, u: 20, r: 3, up: 20 }, { s: 112, u: - 2, r: 3, up: 22 }, { s: 170, u: 14, r: 3, up: 20 }, { s: 200, u: - 14, r: 3, up: 22 } ],
				hazards: [ { kind: 'twister', s: 84, u: - 12, by: 11, every: 7, r: 2.6, up: 21 }, { kind: 'twister', s: 184, u: 2, by: 15, every: 8, r: 2.6, up: 21, phase: 0.4 }, { kind: 'cross', s: 132, u: 8, by: 12, every: 6, r: 1.6 }, { kind: 'cross', s: 240, u: - 6, by: 13, every: 6, r: 1.6, phase: 0.5 } ],
				rocks: [ [ 22, 12 ], [ 28, - 6 ], [ 78, 24 ], [ 88, - 26 ], [ 128, - 14 ], [ 136, 25 ], [ 178, - 26 ], [ 188, 26 ], [ 246, 22 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.6 } ) ),
				coins: [ { s: 42, n: 10, u: - 18, u2: - 14, arc: 8, gap: 3.8 }, { s: 98, n: 10, u: 20, u2: 16, arc: 8, gap: 3.8 }, { s: 114, n: 11, u: - 2, arc: 9, gap: 4 }, { s: 202, n: 11, u: - 14, u2: - 6, arc: 9, gap: 4 } ] },
			{ go: 60, w: 9, field: true },
			{ go: 90, w: 9, pads: [ { s: 44, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			// (the great flight: from stream to stream, or as you please between the balloons)
			{ go: 670, turn: 60, y: 78, w: 27, quick: 100, air: { sky: 22 }, ...streams( [ { s: 70, len: 130, u: 0, h: 9, round: 5, turns: 1 }, { s: 235, len: 170, u: - 12, h: 11, round: 6, turns: 1.5 }, { s: 225, len: 150, u: 15, h: 8 }, { s: 440, len: 190, u: 3, h: 10, round: 6.5, turns: 2 } ], [ { s: 32, u: 0, h: 6 }, { s: 420, u: 10, h: 13 }, { s: 660, u: 0, h: 7 } ] ),
				rocks: [ [ 110, - 17, 12 ], [ 130, 18, 7 ], [ 180, 14, 15 ], [ 205, - 4, 5 ], [ 214, 6, 17 ], [ 270, 3, 14 ], [ 320, 1, 5 ], [ 360, 24, 13 ], [ 415, - 6, 7 ], [ 428, - 18, 15 ], [ 470, 20, 6 ], [ 520, - 15, 12 ], [ 560, 21, 14 ], [ 610, - 16, 6 ] ].map( ( [ s, u, h ] ) => ( { s, u, h, r: 3.2 } ) ),
				coins: [ { s: 135, n: 10, u: - 12, u2: - 18, h: 6, gap: 4 }, { s: 240, n: 18, u: 15, h: 7.4, gap: 6 }, { s: 400, n: 9, u: - 14, u2: - 4, h: 11, gap: 4 }, { s: 470, n: 12, u: - 18, u2: - 10, h: 4, gap: 5 }, { s: 480, n: 12, u: 16, h: 15, sway: 5, gap: 5 } ], boxes: [ { s: 212, us: [ - 13, - 8, 12, 17 ], h: 8 }, { s: 430, us: [ - 4, 1, 6, 11 ], h: 8 } ] },
			{ free: true, w: 9, y: 78, boxes: [ { s: 30, us: [ - 5, - 1.7, 1.7, 5 ] } ] },
			// (round and round the tornado, down)
			{ go: 90, turn: - 50, tip: - 50, w: 7.2, y: 76, pads: [ { s: 70, len: 7 } ] },
			{ go: 572, turn: - 545, tip: - 62, y: 26, w: 7.2, coins: [ { s: 40, n: 24, u: 0, sway: 4, gap: 5 }, { s: 230, n: 24, u: 0, sway: - 4, gap: 5 }, { s: 420, n: 24, u: 0, sway: 4, gap: 5 } ], pads: [ { s: 90, len: 7, u: - 3, w: 2 }, { s: 200, len: 7, u: 3, w: 2 }, { s: 310, len: 7, u: - 3, w: 2 }, { s: 420, len: 7, u: 3, w: 2 }, { s: 530, len: 7, u: - 3, w: 2 } ], sights: [ { kind: 'tornado', s: 286, round: 378 } ] },
			{ go: 90, turn: - 40, tip: 0, y: 24, w: 9 },
			// (the bare road, and the fans)
			{ go: 60, w: 8.5, boxes: [ { s: 34 } ] },
			{ go: 230, w: 8.5, open: true, gales: [ { s: 24, len: 24, side: 1, every: 4 }, { s: 74, len: 24, side: - 1, every: 4, phase: 0.5 }, { s: 124, len: 24, side: 1, every: 4, phase: 0.25 }, { s: 174, len: 24, side: - 1, every: 4, phase: 0.75 } ], holes: [ { s: 58, len: 8, u: 5, w: 2.2 }, { s: 108, len: 8, u: - 5, w: 2.2 }, { s: 158, len: 8, u: 0, w: 2 } ], coins: [ { s: 50, n: 5, u: - 4.4, gap: 3.6 }, { s: 98, n: 5, u: 5, gap: 3.6 }, { s: 200, n: 7, u: 0 } ] },
			{ go: 60, turn: 55, w: 8.5, coins: [ { s: 12, n: 9, u: 5 } ] },
			{ go: 60, w: 6.8, pads: [ { s: 46, len: 7 } ] },
			{ go: 356, tip: 720, y: 24, w: 6.8, coins: [ { s: 30, n: 34, u: 0, sway: 3, gap: 5.5 }, { s: 214, n: 21, u: 0, sway: - 3, gap: 5.5 } ], pads: [ { s: 140, len: 7 }, { s: 270, len: 7 } ] },
			// (under the blimp)
			{ go: 60, w: 26, tip: 720, field: true, boxes: [ { s: 50, us: [ - 15, - 9, - 3, 3, 9, 15 ] } ] },
			{ go: 340, turn: - 5, w: 26, tip: 720, field: true, blimps: [ { s: 10, len: 320, n: 15, abreast: 2, every: 15, by: 16, r: 4.4, side: 1 }, { s: 10, len: 320, n: 15, abreast: 2, every: 15, phase: 0.5, u: 2, by: 13, r: 4.4, side: - 1 } ], holes: [ { s: 70, len: 11, u: - 9, w: 4.6 }, { s: 118, len: 11, u: 10, w: 4.6 }, { s: 190, len: 12, u: - 2, w: 5 }, { s: 262, len: 11, u: 13, w: 4.6 }, { s: 270, len: 11, u: - 13, w: 4.6 } ],
				springs: [ { s: 96, u: - 20, r: 3, up: 20 }, { s: 226, u: 18, r: 3, up: 20 } ], mounds: [ { s: 154, u: - 16, r: 15, h: 3.8 }, { s: 306, u: 0, r: 17, h: 4.4 } ], coins: [ { s: 60, n: 9, u: 4 }, { s: 98, n: 10, u: - 20, u2: - 16, arc: 8, gap: 3.8 }, { s: 172, n: 10, u: 8 }, { s: 294, n: 9, u: 0, arc: 2 } ] },
			{ go: 50, w: 9, tip: 720, field: true },
			{ go: 66, turn: - 75, w: 9, tip: 720 },
			{ go: 66, turn: 75, w: 9, tip: 720, coins: [ { s: 14, n: 9, u: 5 } ] },
			{ go: 62, turn: 70, w: 9, tip: 720, coins: [ { s: 12, n: 9, u: 5 } ] },
			{ go: 90, w: 9, tip: 720, pads: [ { s: 44, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			// (up again)
			{ go: 492, turn: 50, tip: 720, y: 48, w: 23, quick: 100, air: { sky: 22 }, ...streams( [ { s: 60, len: 160, u: 0, h: 10, round: 6, turns: 2 }, { s: 260, len: 170, u: 0, h: 11, round: 6, turns: 2 } ], [ { s: 34, u: 0, h: 5 }, { s: 236, u: 0, h: 8 }, { s: 440, u: 0, h: 6 } ] ),
				rocks: [ [ 100, 17, 8 ], [ 150, - 17, 14 ], [ 232, - 14, 8 ], [ 240, 14, 12 ], [ 300, 17, 15 ], [ 350, - 16, 7 ], [ 425, 13, 8 ] ].map( ( [ s, u, h ] ) => ( { s, u, h, r: 3.2 } ) ), coins: [ { s: 110, n: 12, u: 15, u2: 8, h: 13, gap: 5 }, { s: 300, n: 12, u: - 15, u2: - 8, h: 12, gap: 5 } ], boxes: [ { s: 246, us: [ - 10, - 5, 5, 10 ], h: 7 } ] },
			{ go: 84, w: 7, tip: 720, y: 48, pads: [ { s: 60, len: 7 } ] },
			{ loop: 27, over: - 26, w: 6.5 },
			{ go: 90, w: 9 },
			{ go: 117, turn: 135, w: 9, y: 43, coins: [ { s: 32, n: 22, u: 5 } ] },
			{ go: 50, turn: 40, w: 9, y: 40, coins: [ { s: 10, n: 7, u: 5 } ] },
			{ free: true, w: 9, y: 40 }
		], { w: 9, y: 40 } )
	},
	{ // (the fair, at dusk: through a big top full of mines, up a roller coaster and down it, over what's left of it, through a Ferris wheel, round and down past runaway trains;
		//  walls of foam with a hole in each, a lake of swan boats, another tent, and the other coaster)
		name: 'Coaster Carnage', theme: 'carnival', seed: 91, tint: 0xffb52e, water: 0, land: 'hills', about: 'Broken coasters, runaway trains, rings of fire, a jump through a Ferris wheel',
		...lay( [
			{ go: 150, w: 9, boxes: [ { s: 60 } ], pads: [ { s: 104, len: 7 } ] },
			{ go: 81, turn: - 90, w: 11, coins: [ { s: 16, n: 14, u: - 5 } ] },
			// (the first tent)
			{ go: 210, w: 13, sights: [ { kind: 'bigtop', s: 24, len: 172 } ], ramps: [ { s: 70, len: 11, rise: 2.8, u: 0, w: 4.4 }, { s: 140, len: 11, rise: 2.8, u: - 6.5, w: 3.6 }, { s: 140, len: 11, rise: 2.8, u: 6.5, w: 3.6 } ],
				hoops: [ fire( 97, 0, 4.6, 5 ), fire( 167, - 6.5, 4.6, 5 ), fire( 167, 6.5, 4.6, 5 ) ],
				hazards: mines( [ 46, - 5 ], [ 46, 5 ], [ 60, 0 ], [ 82, - 8.5 ], [ 82, 8.5 ], [ 96, - 6 ], [ 96, 6 ], [ 122, - 10 ], [ 122, 10 ], [ 166, 0 ], [ 178, - 1 ], [ 190, 1 ] ), coins: [ { s: 36, n: 6, u: 9 }, { s: 104, n: 5, u: - 4 } ] },
			{ go: 90, turn: 100, w: 9, coins: [ { s: 16, n: 14, u: 5 } ], boxes: [ { s: 68 } ] },
			// (the first coaster)
			{ go: 130, y: 36, w: 7, coaster: true, pads: [ { s: 24, len: 7 }, { s: 60, len: 7 }, { s: 96, len: 7 } ] },
			{ go: 85, turn: 60, w: 7, y: 37, coaster: true },
			{ go: 120, y: 7, w: 7, coaster: true, pads: [ { s: 106, len: 7 } ], coins: [ { s: 24, n: 22, u: 0, sway: 3 } ] },
			{ loop: 27, over: - 24, w: 6.6, coaster: true },
			{ go: 60, w: 7, coaster: true, pads: [ { s: 24, len: 7 } ] },
			{ go: 100, y: 31, w: 9, coaster: true, holes: [ { s: 36, len: 7, u: - 4.8, w: 3 }, { s: 66, len: 7, u: 4.8, w: 3 } ], coins: [ { s: 30, n: 5, u: 4 }, { s: 60, n: 5, u: - 4 } ] },
			{ go: 85, turn: - 70, w: 7, y: 30, coaster: true, coins: [ { s: 16, n: 18, u: 0, sway: 3 } ] },
			{ go: 170, tip: 360, w: 6.8, y: 28, coaster: true, coins: [ { s: 24, n: 24, u: 0, sway: 3 } ], pads: [ { s: 150, len: 7 } ] },
			// (split down the middle: to the left over two gaps through fire, to the right round what's left of the planks, from boost to boost)
			{ go: 175, w: 11.5, quick: 26, coaster: true, rocks: [ { s: 20, u: 0, r: 1.3 } ], ramps: [ - 6.8, - 6.8 ].map( ( u, i ) => ( { s: 46 + i * 54, len: 10, rise: 2.6, gap: 13, u, w: 5.2 } ) ), hoops: [ fire( 68, - 6.8, 4.4, 6 ), fire( 122, - 6.8, 4.4, 6, true ) ],
				holes: [ { s: 28, len: 120, u: 0, w: 1.6 }, { s: 48, len: 8, u: 9.4, w: 2.7 }, { s: 98, len: 8, u: 4.2, w: 2.7 } ], pads: [ { s: 76, len: 6, u: 9, w: 1.8 }, { s: 122, len: 6, u: 9, w: 1.8 } ] },
			// (through a Ferris wheel)
			{ go: 125, w: 7, quick: 36, coaster: true, ramps: [ { s: 52, len: 11, rise: 2.8, gap: 24 } ], hazards: [ { kind: 'wheel', s: 75, u: 0, hub: 13, r: 20, spokes: 6, every: 14 } ] },
			{ go: 330, turn: - 280, w: 9, quick: 40, y: 3, coaster: true, hazards: [ ...train( 45, 260, 4.8, 20 ), ...train( 45, 260, 4.8, 20, 0.5 ) ], coins: [ { s: 30, n: 26, u: 3, sway: 3 }, { s: 180, n: 26, u: - 2, sway: 3 } ], pads: [ { s: 60, len: 7 }, { s: 200, len: 7 } ] },
			// (the ground: a hole in each wall)
			{ go: 60, w: 11, boxes: [ { s: 40 } ] },
			{ go: 250, w: 11, walls: [ { s: 24, len: 210, n: 3, every: 21, by: 6.5, gate: 3.4 } ], coins: [ { s: 40, n: 8, u: - 5 }, { s: 110, n: 8, u: 5 }, { s: 180, n: 8, u: 0 } ] },
			{ go: 113, turn: 125, y: 0.8, w: 9, coins: [ { s: 18, n: 14, u: 5 } ] },
			// (the lake)
			{ go: 70, w: 24, y: 0, sea: true, boxes: [ { s: 58, us: [ - 14, - 8, - 3, 3, 8, 14 ], h: 0.5 } ] },
			{ go: 400, w: 24, turn: - 50, sea: true,
				hazards: [ [ 30, 60, - 8, 9, 11, 0 ], [ 70, 60, 9, 8, 10, 0.5 ], [ 130, 60, - 4, 13, 13, 0.2 ], [ 190, 60, 10, 8, 10, 0.7 ], [ 220, 60, - 11, 8, 10, 0.1 ], [ 290, 70, 2, 14, 13, 0.6 ] ].map( ( [ s, len, u, by, every, phase ] ) => ( { kind: 'swan', s, len, u, by, every, phase, r: 1.9 } ) ),
				hoops: [ lakefire( 60, 2 ), lakefire( 110, - 13 ), lakefire( 165, 12 ), lakefire( 215, 0 ), lakefire( 265, - 14 ), lakefire( 265, 14 ), lakefire( 330, - 4 ), fire( 120, 9, 3.6, 12, true ), fire( 222, - 14, 3.6, 12, true ), fire( 335, 14, 3.6, 12, true ) ],
				coins: [ { s: 48, n: 7, u: - 6, u2: 2 }, { s: 146, n: 8, u: 0, u2: 10 }, { s: 296, n: 8, u: 10, u2: 0 } ] },
			{ go: 80, w: 12, sea: true, y: 0 },
			{ go: 60, w: 9, y: 3, pads: [ { s: 40, len: 7 } ] },
			{ go: 62, turn: - 55, w: 9, coins: [ { s: 18, n: 14, u: - 5 } ] },
			// (the second tent)
			{ free: true, w: 13, boxes: [ { s: 24 } ], sights: [ { kind: 'bigtop', s: 34, len: 104 } ], ramps: [ { s: 76, len: 11, rise: 2.8, u: 0, w: 4.4 } ], hoops: [ fire( 103, 0, 4.6, 5, true ) ], hazards: mines( [ 50, 0 ], [ 66, - 7 ], [ 66, 7 ], [ 86, - 7.5 ], [ 86, 7.5 ], [ 102, - 9 ], [ 102, 9 ], [ 126, - 7 ], [ 126, 7 ] ) },
			// (the second coaster: over and over, and hills)
			{ go: 130, y: 38, w: 7, coaster: true, pads: [ { s: 24, len: 7 }, { s: 60, len: 7 }, { s: 96, len: 7 } ] },
			{ go: 142, turn: 135, y: 38, w: 7, coaster: true, coins: [ { s: 16, n: 14, u: 0, sway: 3 } ] },
			{ go: 260, tip: 720, y: 20, w: 6.8, coaster: true, coins: [ { s: 30, n: 34, u: 0, sway: 3, gap: 5.5 } ], pads: [ { s: 120, len: 7 }, { s: 236, len: 7 } ] },
			// (three ways over: fire to the left, coins to the right, or straight on along what's left)
			{ go: 115, w: 9.4, quick: 24, tip: 720, coaster: true, ramps: [ - 5.8, 5.8 ].map( ( u ) => ( { s: 42, len: 11, rise: 2.8, gap: 20, u, w: 3.7 } ) ), hoops: [ fire( 67, - 5.8, 4.6, 6, true ) ], coins: [ { s: 54, n: 7, u: 5.8, h: 3, arc: 1 }, { s: 50, n: 8, u: 0 } ] },
			// (and planks gone, this side and that, with a train on what's left)
			{ go: 150, y: 9, w: 9.4, tip: 720, coaster: true, holes: [ { s: 54, len: 9, u: - 5.6, w: 3.8 }, { s: 108, len: 9, u: 5.6, w: 3.8 } ], coins: [ { s: 50, n: 6, u: 4.5 }, { s: 104, n: 6, u: - 4.5 } ] },
			{ go: 60, y: 19, w: 7, tip: 720, coaster: true, pads: [ { s: 8, len: 7 } ] },
			{ go: 175, y: 18, w: 7, tip: 1080, coaster: true, coins: [ { s: 24, n: 24, u: 0, sway: 3 } ] },
			{ go: 85, turn: 70, y: 16, w: 7, tip: 1080, coaster: true, coins: [ { s: 20, n: 18, u: 0, sway: 3 } ] },
			{ go: 90, y: 3, w: 7, tip: 1080, coaster: true },
			{ go: 62, turn: 55, w: 9, tip: 1080, y: 3, coins: [ { s: 20, n: 16, u: 5 } ] },
			{ free: true, w: 9, tip: 1080, y: 3 }
		], { w: 9, y: 3 } )
	},
	{ // (space: off a launch bay and down, and down: rails, a loop, over and over, two tunnels, out through the asteroids on wings, upside down, down again;
		//  and from the bottom of it all a tube so big it goes right round the whole of it, back up to the top, with a mech in it)
		name: 'Final Orbit', theme: 'space', seed: 29, tint: 0x35d6e8, high: - 99, rush: 0.75, about: 'A 600 m drop, tunnels, an asteroid belt, and a mech in a tube round the whole map',
		...lay( [
			{ go: 150, w: 10, y: 616, boxes: [ { s: 58 } ], pads: [ { s: 112, len: 7 } ] },
			{ go: 90, turn: - 80, w: 9, y: 613, coins: [ { s: 14, n: 16, u: 5 } ], blasters: [ { s: 74, us: [ - 4, 0, 4 ] } ] },
			// (over the edge)
			{ go: 190, w: 8, y: 530, coaster: true, coins: [ { s: 20, n: 30, u: 0, sway: 4, gap: 4 } ], pads: [ { s: 150, len: 7 } ] },
			{ go: 100, turn: - 100, w: 8, y: 518, coaster: true, coins: [ { s: 12, n: 22, u: 0, sway: 3 } ], hazards: [ { kind: 'cross', s: 56, u: 0, by: 5, every: 4, r: 1.3 } ] },
			// (split: over two gaps, or round the holes)
			{ go: 210, w: 11, quick: 30, y: 446, coaster: true, rocks: [ { s: 52, u: 0, r: 1.3 } ], ramps: [ { s: 88, len: 10, rise: 2.4, gap: 11, u: - 6.4, w: 4.6 } ], hoops: [ { s: 110, u: - 6.4, h: 4, r: 3, coins: 6 } ],
				holes: [ { s: 60, len: 86, u: 0, w: 1.4 }, { s: 70, len: 8, u: 8.8, w: 2.4 }, { s: 126, len: 8, u: 4.2, w: 2.4 } ], coins: [ { s: 26, n: 6, u: - 6 }, { s: 66, n: 6, u: 4 }, { s: 122, n: 6, u: 8.6 } ], blasters: [ { s: 172, us: [ 6 ] } ] },
			{ loop: 28, over: - 26, w: 7.4, coaster: true },
			{ go: 70, w: 8, coaster: true, pads: [ { s: 24, len: 7 } ], boxes: [ { s: 50, us: [ - 4.5, 4.5 ] } ], blasters: [ { s: 50, us: [ 0 ] } ] },
			{ go: 88, turn: - 115, w: 9, y: 440, coaster: true, coins: [ { s: 12, n: 18, u: 0, sway: 4, gap: 3.6 } ] },
			// (the first tunnel)
			{ go: 60, w: 34.5, field: true, y: 440 },
			{ go: 430, turn: - 170, w: 34.5, field: true, y: 380, tube: { r: 12 },
				...litter( 430, 12 * Math.PI, { holes: 7, rocks: 8, seed: 13, bend: 0.21, ramps: [ [ 200, 28 ], [ 260, - 26 ] ], keep: [ - 20, 20, 37 ].map( ( u ) => [ 146, u, 14 ] ).concat( [ - 19, 0, 19, 37 ].map( ( u ) => [ 246, u, 14 ] ) ), from: 90, to: 70 } ),
				ramps: [ { s: 200, len: 10, rise: 2.6, u: 28, w: 3.4 }, { s: 260, len: 10, rise: 2.6, u: - 26, w: 3.4 } ], hoops: [ { s: 224, u: 28, h: 3.6, r: 3.2, coins: 4 }, { s: 284, u: - 26, h: 3.6, r: 3.2, coins: 4 } ], pads: [ { s: 190, len: 7, u: 28, w: 2.4 }, { s: 250, len: 7, u: - 26, w: 2.4 }, { s: 140, len: 7, u: 0, w: 2 }, { s: 340, len: 7, u: 0, w: 2 } ],
				coins: [ { s: 86, n: 20, u: 15, u2: 49, gap: 3.4 }, { s: 226, n: 24, u: - 20, u2: 20, gap: 3.4 }, { s: 330, n: 10, u: 8, u2: 2 } ], boxes: [ { s: 146, us: [ - 20, 20, 37 ] } ], blasters: [ { s: 246, us: [ - 19, 0, 19, 37 ] } ], hazards: [ { kind: 'cross', s: 172, u: 4, by: 10, every: 5, r: 1.4 }, { kind: 'cross', s: 306, u: - 2, by: 10, every: 5, r: 1.4, phase: 0.4 } ] },
			{ go: 60, w: 8.5, field: true, y: 380 },
			// (over and over, falling)
			{ go: 190, tip: 360, w: 7, y: 345, coaster: true, coins: [ { s: 24, n: 28, u: 0, sway: 3, gap: 5 } ], pads: [ { s: 40, len: 7 }, { s: 164, len: 7 } ] },
			{ go: 110, w: 9, tip: 360, y: 345, blasters: [ { s: 30, us: [ - 5, - 1.7, 1.7, 5 ] } ], pads: [ { s: - 40, len: 7 } ], ramps: [ { s: - 12, len: 12, rise: 3 } ] },
			// (out among the asteroids)
			{ go: 680, turn: - 200, tip: 360, w: 27, quick: 100, y: 268, air: { sky: 22 },
				hoops: [ [ 40, 0, 6 ], [ 100, - 10, 9 ], [ 106, 11, 5 ], [ 165, - 4, 13 ], [ 225, 9, 9 ], [ 232, - 15, 6 ], [ 290, 0, 5 ], [ 350, 14, 12 ], [ 356, - 9, 10 ], [ 415, 4, 7 ], [ 475, - 12, 13 ], [ 482, 13, 6 ], [ 540, 0, 10 ], [ 600, 6, 7 ], [ 655, 0, 5 ] ].map( ( [ s, u, h ] ) => ( { s, u, h, r: 3.2, coins: 2 } ) ),
				rocks: [ ...[ [ 70, 16, 11, 3 ], [ 82, 1, 14, 2.4 ], [ 130, 1, 2.5, 3.2 ], [ 138, 20, 14, 4 ], [ 150, - 18, 5, 3 ], [ 196, 5, 17, 3 ], [ 204, - 14, 16, 3.4 ], [ 212, 21, 5, 3.6 ], [ 258, - 3, 15, 3.6 ], [ 266, 14, 13, 3 ], [ 312, 0, 15, 3.4 ], [ 322, - 18, 14, 4 ], [ 330, 20, 5, 3 ], [ 380, 1, 18, 3.4 ], [ 390, 19, 15, 3.4 ], [ 446, 0, 17, 3.4 ], [ 452, 16, 11, 3 ], [ 508, 1, 17, 3.4 ], [ 516, - 19, 8, 4 ], [ 570, - 11, 12, 3 ], [ 576, 16, 13, 3.4 ] ].map( ( [ s, u, h, r ] ) => ( { s, u, h, r } ) ), ...[ [ 175, 14, 8 ], [ 300, - 12, 9 ], [ 430, - 17, 6 ], [ 555, 17, 6 ] ].map( ( [ s, u, h ] ) => ( { s, u, h, r: 3, look: 'satellite' } ) ) ],
				hazards: [ [ 118, 8, 6, 0 ], [ 242, 6, 7, 0.3 ], [ 340, 10, 6, 0.6 ], [ 464, 7, 7, 0.1 ], [ 590, 9, 6, 0.5 ] ].map( ( [ s, h, every, phase ] ) => ( { kind: 'comet', s, u: 0, h, by: 22, every, phase, r: 1.7 } ) ),
				coins: [ { s: 112, n: 10, u: - 10, u2: - 6, h: 9, gap: 4 }, { s: 114, n: 9, u: 11, u2: 12, h: 5, gap: 4 }, { s: 236, n: 12, u: 9, u2: 2, h: 7, gap: 4 }, { s: 362, n: 12, u: - 9, u2: 2, h: 8, gap: 4 }, { s: 488, n: 12, u: 13, u2: 2, h: 8, gap: 4 }, { s: 608, n: 10, u: 6, u2: 0, h: 5, gap: 4 } ], boxes: [ { s: 186, us: [ - 12, - 4, 4, 12 ], h: 9 }, { s: 524, us: [ - 10, 0, 10 ], h: 9 } ], blasters: [ { s: 280, us: [ - 8, 0, 8 ], h: 6 }, { s: 402, us: [ - 8, 0, 8 ], h: 9 } ] },
			{ free: true, w: 9, tip: 360, y: 268, coaster: true, boxes: [ { s: 34 } ] },
			// (the great drop)
			{ go: 175, w: 8, tip: 360, y: 160, coaster: true, coins: [ { s: 30, n: 26, u: 0, sway: 4, gap: 4.4 } ], pads: [ { s: 8, len: 7 } ] },
			{ go: 60, w: 8, tip: 360, coaster: true, blasters: [ { s: 34, us: [ - 4, 0, 4 ] } ] },
			{ go: 88, turn: - 130, w: 9, tip: 360, y: 152, coaster: true, coins: [ { s: 12, n: 18, u: 0, sway: - 4, gap: 3.6 } ], blasters: [ { s: 78, us: [ - 4, 4 ] } ] },
			// (upside down)
			{ go: 90, w: 9, tip: 540, y: 150, coaster: true, coins: [ { s: 14, n: 16, u: 0, sway: 3, gap: 4 } ] },
			{ go: 170, turn: - 95, w: 9, tip: 540, y: 146, coaster: true, holes: [ { s: 40, len: 9, u: - 5, w: 3 }, { s: 104, len: 9, u: 5, w: 3 } ], coins: [ { s: 36, n: 6, u: 4.5 }, { s: 100, n: 6, u: - 4.5 } ], pads: [ { s: 80, len: 7, u: - 4, w: 2 }, { s: 126, len: 7, u: - 4, w: 2 } ] },
			{ go: 90, w: 8, tip: 720, y: 138, coaster: true },
			// (round and round, down)
			{ go: 350, turn: 275, w: 8.5, tip: 720, y: 92, coaster: true, coins: [ { s: 20, n: 28, u: 0, sway: 4, gap: 5 }, { s: 190, n: 28, u: 0, sway: - 4, gap: 5 } ], pads: [ { s: 70, len: 7, u: 3.5, w: 2 }, { s: 190, len: 7, u: - 3.5, w: 2 }, { s: 300, len: 7, u: 3.5, w: 2 } ], hazards: [ { kind: 'roll', s: 50, len: 270, u: 0, by: 4.5, every: 8, r: 1.6 }, { kind: 'roll', s: 50, len: 270, u: 0, by: - 4.5, every: 8, r: 1.6, phase: 0.5 } ], boxes: [ { s: 205, us: [ - 5, 0, 5 ] } ], blasters: [ { s: 110, us: [ - 4, 0, 4 ] }, { s: 330, us: [ 0 ] } ] },
			// (the second tunnel)
			{ go: 60, w: 31.4, tip: 720, field: true, y: 90 },
			{ go: 370, turn: - 70, w: 31.4, tip: 720, field: true, y: 70, tube: { r: 11 },
				...litter( 370, 11 * Math.PI, { holes: 6, rocks: 6, seed: 13, bend: 0.06, ramps: [ [ 194, 0 ] ], keep: [ - 17, 0, 17, 33 ].map( ( u ) => [ 166, u, 14 ] ), from: 90, to: 60 } ),
				ramps: [ { s: 194, len: 10, rise: 2.6, u: 0, w: 3.4 } ], hoops: [ { s: 219, u: 0, h: 3.6, r: 3.2, coins: 4 } ], pads: [ { s: 136, len: 7, u: 8, w: 2 }, { s: 246, len: 7, u: 5, w: 2 }, { s: 290, len: 7, u: 0, w: 2 } ], coins: [ { s: 84, n: 22, u: - 23, u2: - 44, gap: 3.4 }, { s: 190, n: 22, u: - 31, u2: - 37, gap: 3.4 } ], blasters: [ { s: 166, us: [ - 17, 0, 17, 33 ] } ], hazards: [ { kind: 'cross', s: 142, u: 0, by: 10, every: 5, r: 1.4 }, { kind: 'cross', s: 252, u: 4, by: 10, every: 5, r: 1.4, phase: 0.5 } ] },
			{ go: 60, w: 8.5, tip: 720, field: true, y: 70 },
			// (the last drop, and into the great tube)
			{ go: 95, turn: - 105, w: 8, tip: 720, y: 68, coaster: true, coins: [ { s: 10, n: 12, u: 0 } ] },
			{ go: 140, w: 8, tip: 720, y: 6, coaster: true, coins: [ { s: 24, n: 24, u: 0, sway: 4, gap: 4 } ] },
			{ free: true, w: 9, tip: 720, y: 6, boxes: [ { s: 24 } ] },
			{ go: 80, w: 47, tip: 720, field: true, y: 6, blasters: [ { s: 66, us: [ - 24, - 12, 0, 12, 24 ] } ] },
			{ go: 2150, turn: - 290, w: 47, tip: 720, field: true, y: 616, tube: { r: 16, still: true, mech: true }, ...greatTube( 2150, 16 ) },
			{ go: 80, w: 10, tip: 720, field: true, y: 616 }
		], { w: 10, y: 616 } )
	},
	{ // (the canyon: a railway from end to end. A yard of trains, one to ride on; two crossings, a mine to cut through, a bridge that falls to bits,
		//  a river down out of the hills, dunes that close in to a field of cactuses, and a last pass with a train on every line)
		name: 'Runaway Canyon', theme: 'canyon', seed: 37, tint: 0xff8a3c, high: 40, about: 'Trains to dodge and to ride, a collapsing bridge, river rapids, a cactus field',
		...lay( [
			{ go: 150, w: 10, y: 6, boxes: [ { s: 58 } ], pads: [ { s: 112, len: 7 } ], sights: [ { kind: 'saloon', s: 24, u: 27 }, { kind: 'store', s: 44, u: - 25 }, { kind: 'tower', s: 66, u: 24 }, { kind: 'store', s: 88, u: 25 }, { kind: 'arch', s: 128 } ] },
			{ go: 95, turn: 85, w: 10, coins: [ { s: 18, n: 16, u: 5 } ] },
			{ go: 40, w: 15 },
			// (the yard: trains at you on three lines; one going your way on the right, to be driven up on)
			{ go: 340, w: 15, decks: [ { s: 14, len: 40, solid: true, look: 'mouth', at: [ [ 0, 12, - 0.05, 3 ], [ 0.42, 12, 3.7, 3 ], [ 0.82, 12, 3.7, 3 ], [ 1, 12, 5.3, 3 ] ], kick: 20, leap: 4.7 }, { s: 286, len: 44, solid: true, exit: true, look: 'mouth', at: [ [ 0, 12, 3.3, 3 ], [ 0.36, 12, 3.3, 3 ], [ 1, 12, - 0.05, 3 ] ] } ],
				rides: [ { s: 51, len: 247, u: 12, h: 3.3, w: 2, speed: 22, long: 98, gap: 14, tip: [ 7, 2 ], kick: 21, leap: 4.5 } ],
				hazards: [ ...freight( 24, 316, - 12, { phase: 0.1 } ), ...freight( 24, 316, - 12, { phase: 0.6, cars: 3 } ), ...freight( 24, 316, - 6, { phase: 0.35, v: 15 } ), ...freight( 24, 316, - 6, { phase: 0.85, v: 15, cars: 3 } ), ...freight( 24, 316, 0, { phase: 0.55, v: 12 } ), ...mines( [ 96, 5 ], [ 142, 7 ], [ 150, 4 ], [ 214, 6 ], [ 262, 4.5 ] ) ],
				coins: [ { s: 70, n: 14, u: 12, h: 3.3, gap: 5 }, { s: 170, n: 14, u: 12, h: 3.3, gap: 5 }, { s: 60, n: 8, u: - 9 }, { s: 130, n: 8, u: - 3 }, { s: 226, n: 8, u: - 9 } ], boxes: [ { s: 112, us: [ - 9, - 3, 3 ] }, { s: 236, us: [ - 9, - 3, 3 ] } ], pads: [ { s: 176, len: 7, u: 6, w: 1.6 } ] },
			{ go: 60, w: 9, pads: [ { s: 44, len: 7 } ] },
			{ go: 115, turn: - 110, w: 9, coins: [ { s: 24, n: 20, u: - 5 } ] },
			// (two crossings: before it, behind it, or over it)
			{ go: 210, w: 9, hazards: [ ...crossing( 66, 1, 8 ), ...crossing( 162, - 1, 7.4, 0.45 ), ...mines( [ 26, - 5 ], [ 104, 6 ], [ 114, - 6 ] ) ], ramps: [ { s: 42, len: 10, rise: 3, u: 0, w: 2.8 }, { s: 138, len: 10, rise: 3, u: - 5, w: 2.8 } ], coins: [ { s: 58, n: 5, u: 0, h: 4 }, { s: 154, n: 5, u: - 5, h: 4 }, { s: 90, n: 7, u: 1 } ], pads: [ { s: 14, len: 7 }, { s: 194, len: 7 } ], boxes: [ { s: 118, us: [ - 3, 0, 3 ] } ] },
			{ go: 170, turn: 40, w: 8.5, y: 24, coins: [ { s: 40, n: 18, u: 4, gap: 4 } ], pads: [ { s: 20, len: 7 }, { s: 90, len: 7 }, { s: 150, len: 7 } ], sights: [ { kind: 'tower', s: 90, u: - 24 } ] },
			// (through the old mine)
			{ go: 60, w: 8, y: 24, ...mineway( 30, 180, [ 6.5, 8.4, 14.8, 21.1, 24.1, 25.8, 26.5, 26.2, 24.8, 22.2, 15.3, 8.3, 6.5 ], [ 0.36, 0.68 ] ) },
			{ go: 115, turn: 125, w: 8, coins: [ { s: 24, n: 20, u: - 4.5 } ], hazards: mines( [ 50, 2 ], [ 84, - 3 ] ) },
			{ free: true, w: 9, boxes: [ { s: 34 } ], sights: [ { kind: 'store', s: 50, u: 24 } ] },
			{ go: 90, turn: - 60, w: 9.4, coins: [ { s: 18, n: 14, u: - 5 } ] },
			// (the bridge: there's always a way over, never the same one)
			{ go: 34, w: 9.4, sights: [ { kind: 'arch', s: 14 } ] },
			{ go: 236, w: 9, open: true, holes: [ 0, 1, 2, 3, 4 ].flatMap( ( i ) => [ 0, 1, 2 ].map( ( j ) => ( { s: 20 + 42 * i, len: 11, u: 6 * ( j - 1 ), w: 3, every: 5.4, phase: ( j * ( i % 2 ? 2 : 1 ) ) / 3 + i * 0.21 } ) ) ) },
			{ go: 50, w: 9, pads: [ { s: 10, len: 7 } ] },
			{ go: 90, turn: 90, w: 9, coins: [ { s: 18, n: 14, u: 5 } ] },
			// (the river, down out of the hills)
			{ go: 70, w: 16, y: 23, sea: { river: true }, boxes: [ { s: 54, us: [ - 11, - 5, 5, 11 ], h: 0.6 } ] },
			{ go: 210, turn: 50, w: 16, y: 20, sea: { river: true }, waves: [ { s: 0, len: 200, every: 56, high: 1.3, speed: 7 } ], rocks: [ [ 44, - 6 ], [ 78, 9 ], [ 88, - 12 ], [ 126, - 1 ], [ 134, 13 ], [ 160, - 8 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8 } ) ), hazards: [ { kind: 'cross', s: 104, u: 0, by: 11, every: 7, r: 1.7 }, { kind: 'cross', s: 182, u: 0, by: 11, every: 6.4, r: 1.7, phase: 0.4 } ], coins: [ { s: 34, n: 8, u: 7 }, { s: 92, n: 7, u: - 4 }, { s: 140, n: 8, u: 5 } ], pads: [ { s: 60, len: 7, u: 2, w: 2.4 }, { s: 146, len: 7, u: 5, w: 2.4 } ] },
			{ go: 50, w: 14, y: 14, sea: { river: true }, ramps: [ { s: 8, len: 10, rise: 2.4, u: - 6, w: 3.4 } ], hoops: [ { s: 34, u: - 6, h: 6, r: 3.2, coins: 4 } ] },
			{ go: 230, turn: - 70, w: 16, y: 10, sea: { river: true }, waves: [ { s: 30, len: 190, every: 50, high: 1.4, speed: 7 } ],
				decks: [ { s: 40, len: 170, at: [ [ 0, 11, - 0.3, 3.4 ], [ 0.2, 11, 5, 3.2 ], [ 0.5, 10, 5.6, 3 ], [ 0.8, 11, 4, 3.2 ], [ 1, 11, - 0.1, 3.4 ] ] } ], rocks: [ [ 56, 4 ], [ 92, - 12 ], [ 98, 2 ], [ 136, - 6 ], [ 172, 1 ], [ 184, - 11 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8 } ) ), hazards: [ { kind: 'cross', s: 116, u: - 4, by: 8, every: 6, r: 1.7 }, { kind: 'cross', s: 206, u: 0, by: 11, every: 6.6, r: 1.7, phase: 0.3 } ],
				coins: [ { s: 78, n: 9, u: 11, u2: 10 }, { s: 126, n: 9, u: 10, u2: 11 }, { s: 60, n: 7, u: - 8, low: true }, { s: 146, n: 7, u: - 1, low: true } ], pads: [ { s: 70, len: 7, u: - 6, w: 2.4 }, { s: 154, len: 7, u: - 4, w: 2.4 } ], boxes: [ { s: 112, us: [ 8.8, 11.2 ] }, { s: 150, us: [ - 11, - 6 ], h: 0.6, low: true } ] },
			{ go: 50, w: 14, y: 4.5, sea: { river: true }, ramps: [ { s: 8, len: 10, rise: 2.4, u: 6, w: 3.4 } ], hoops: [ { s: 34, u: 6, h: 6, r: 3.2, coins: 4 } ] },
			{ go: 130, turn: 40, w: 14, y: 3.5, sea: { river: true }, rocks: [ [ 76, - 11 ], [ 92, 7 ], [ 114, - 3 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8 } ) ), coins: [ { s: 48, n: 8, u: 0 } ] },
			{ go: 60, w: 8, y: 6, pads: [ { s: 24, len: 7 } ], shorts: [ { s: 30, len: 180, us: [ 6.5, 8.4, 14.8, 21.1, 24.1, 25.8, 26.5, 26.2, 24.8, 22.2, 15.3, 8.3, 6.5 ], w: 2.8, look: 'log', coins: 12 } ] },
			{ go: 115, turn: 125, w: 8, coins: [ { s: 24, n: 20, u: - 4.5 } ] },
			{ go: 50, w: 9 },
			// (the dunes)
			{ go: 60, w: 30, field: true, y: 5, boxes: [ { s: 52, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
			{ go: 350, turn: - 45, w: 30, field: true, y: 5, mounds: [ { s: 50, u: 2, r: 18, h: 4.4 }, { s: 112, u: - 16, r: 18, h: 5 }, { s: 124, u: 17, r: 16, h: 4 }, { s: 188, u: 0, r: 19, h: 5 }, { s: 252, u: 15, r: 18, h: 4.6 }, { s: 262, u: - 16, r: 17, h: 4.4 }, { s: 318, u: 0, r: 17, h: 4.2 } ],
				rocks: [ [ 20, 17 ], [ 24, - 19 ], [ 84, 6 ], [ 90, - 26 ], [ 152, - 4 ], [ 158, 25 ], [ 222, - 8 ], [ 226, 24 ], [ 290, 4 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.4 } ) ),
				hazards: [ { kind: 'twister', s: 150, u: - 14, by: 9, every: 9, r: 2.4, up: 17 }, { kind: 'twister', s: 288, u: 14, by: 9, every: 8, r: 2.4, up: 17, phase: 0.4 }, { kind: 'cross', s: 82, u: 0, by: 17, every: 7, r: 1.4 }, { kind: 'cross', s: 220, u: 4, by: 18, every: 7.4, r: 1.4, phase: 0.5 } ],
				coins: [ { s: 38, n: 9, u: 2, arc: 2.6 }, { s: 100, n: 9, u: - 16, arc: 3 }, { s: 112, n: 9, u: 17, arc: 2.4 }, { s: 174, n: 10, u: 0, arc: 3 }, { s: 240, n: 9, u: 15, arc: 2.8 }, { s: 306, n: 9, u: 0, arc: 2.6 } ], pads: [ { s: 72, len: 7, u: - 8, w: 2.4 }, { s: 156, len: 7, u: 8, w: 2.4 }, { s: 214, len: 7, u: 2, w: 2.4 }, { s: 284, len: 7, u: - 4, w: 2.4 } ] },
			// (closing in: the cactuses; or over them, along an old trestle)
			{ go: 300, w: 13, field: true, y: 5, decks: [ { s: 26, len: 210, at: [ [ 0, 0, - 0.1, 3 ], [ 0.17, 0, 5, 2.8 ], [ 0.5, 3, 6, 2.6 ], [ 0.83, - 2, 5, 2.6 ], [ 1, - 2, - 0.1, 3 ] ] } ],
				rocks: [ [ 40, - 14 ], [ 44, 12 ], [ 56, 21 ], [ 60, - 22 ], [ 72, - 8 ], [ 78, 15 ], [ 96, - 16 ], [ 100, 8 ], [ 104, 21 ], [ 120, - 5 ], [ 124, - 19 ], [ 128, 14 ], [ 146, - 12 ], [ 150, 5 ], [ 170, - 3 ], [ 172, 14 ], [ 176, - 15 ], [ 198, 6 ], [ 200, - 9 ], [ 224, 11 ], [ 250, - 7 ], [ 252, 8 ], [ 280, - 11 ], [ 84, 22 ], [ 114, 20 ], [ 138, 19 ], [ 140, - 20 ], [ 160, 11 ], [ 162, - 10 ], [ 188, - 14 ], [ 214, - 13 ], [ 238, - 11 ], [ 240, 3 ], [ 266, 11 ] ].map( ( [ s, u ], i ) => ( { s, u, r: 1.2 + 0.15 * ( i % 3 ) } ) ), hazards: [ { kind: 'cross', s: 88, u: 0, by: 13, every: 7, r: 1.4 }, { kind: 'cross', s: 186, u: 0, by: 9, every: 6, r: 1.4, phase: 0.5 } ],
				coins: [ { s: 66, n: 14, u: 0, u2: 3, gap: 4 }, { s: 140, n: 14, u: 3, u2: - 2, gap: 4 }, { s: 82, n: 6, u: - 2, low: true }, { s: 206, n: 6, u: 1, low: true } ], boxes: [ { s: 136, us: [ - 8, 9 ], low: true } ], pads: [ { s: 112, len: 7, u: - 11, w: 2 }, { s: 184, len: 7, u: 9, w: 2 }, { s: 262, len: 7, u: 1, w: 2.4 } ] },
			{ go: 40, w: 9, field: true, y: 6 },
			// (the pass)
			{ free: true, w: 9, boxes: [ { s: 26 } ], sights: [ { kind: 'arch', s: 60 } ] },
			{ go: 230, w: 9.4, hazards: [ ...freight( 10, 210, - 6, { v: 14, cars: 3 } ), ...freight( 10, 210, 0, { v: 14, cars: 3, phase: 0.4 } ), ...freight( 10, 210, 6, { v: 14, cars: 3, phase: 0.75 } ) ], coins: [ { s: 40, n: 8, u: - 3 }, { s: 110, n: 8, u: 3 }, { s: 170, n: 8, u: - 3 } ], pads: [ { s: 4, len: 7 }, { s: 214, len: 7 } ] },
			{ go: 100, turn: 90, w: 9, coins: [ { s: 18, n: 18, u: 5 } ] },
			{ go: 90, w: 10, y: 6 }
		], { w: 10, y: 6 } )
	},
	{
		// (by night through a city of neon: hairpins, traffic, a hill to come down sideways; into the Monkey Casino and round and round up to its roof; then on what
		//  it plays with, high over the town: cards, dice, slot machines, two roulette tables, a card road from one to the other or a flight; and home down a pinball machine)
		name: 'Neon Jackpot', theme: 'casino', seed: 7, tint: 0xff4fa8, high: - 99, about: 'Drift a neon city, then climb the casino to roads of cards, roulette tables and a pinball run',
		...lay( [
			{ go: 150, w: 11, y: 2, sights: [ { kind: 'blimp', s: 0, r: 190, up: 62 }, { kind: 'sign', s: 128, name: 'drift', w: 20, high: 9.5 } ], songs: [ { s: 0, name: 'city' } ], boxes: [ { s: 58 } ], pads: [ { s: 108, len: 7 } ], coins: [ { s: 76, n: 8, u: 5 } ] },
			{ go: 84, turn: 95, w: 9.5, coins: [ { s: 14, n: 16, u: 5 } ] },
			{ go: 120, w: 9.5, hazards: traffic( 38, 80, [ [ - 5, - 1, 11, 1 ] ] ), coins: [ { s: 20, n: 9, u: 5 }, { s: 70, n: 8, u: 0 } ], pads: [ { s: 88, len: 7, u: 5, w: 2.4 } ] },
			// (hairpins)
			{ go: 104, turn: 180, w: 9.5, coins: [ { s: 16, n: 22, u: 5 } ] },
			{ go: 84, w: 9.5, boxes: [ { s: 44 } ], pads: [ { s: 8, len: 7 } ] },
			{ go: 104, turn: - 180, w: 9.5, coins: [ { s: 16, n: 22, u: - 5 } ] },
			{ go: 70, w: 9.5, ramps: [ { s: 26, len: 10, rise: 2.4 } ], coins: [ { s: 36, n: 6, u: 0, arc: 2 } ] },
			// (this way and that)
			{ go: 66, turn: 65, w: 9.5, coins: [ { s: 10, n: 12, u: 5, u2: - 4 } ] },
			{ go: 104, turn: - 130, w: 9.5, coins: [ { s: 14, n: 20, u: - 5, u2: 3 } ] },
			{ go: 66, turn: 65, w: 9.5, coins: [ { s: 10, n: 12, u: 5 } ] },
			// (the expressway: through the traffic, or over it)
			{ go: 60, w: 16, boxes: [ { s: 30, us: [ - 8, - 3, 3, 8 ] } ], sights: [ { kind: 'sign', s: 8, name: 'odds', w: 24, high: 11 } ] },
			{ go: 440, turn: 90, w: 16, hazards: traffic( 6, 428, [ [ - 12, - 1, 15, 5 ], [ - 6, - 1, 19, 4, 0.1 ], [ 6, 1, 13, 5 ] ] ),
				rides: [ { s: 6, len: 428, u: 11.6, h: 0.12, rise: 3.1, w: 1.8, speed: 12, long: 12, gap: 70 } ], // (trucks with a ramp on the back: up it and over)
				
				decks: [ { s: 40, len: 330, at: [ [ 0, 0, - 0.1, 2.9 ], [ 0.14, 0, 5.6, 2.8 ], [ 0.5, 0, 6.4, 2.6 ], [ 0.86, 0, 5.6, 2.8 ], [ 1, 0, - 0.1, 2.9 ] ] } ],
				coins: [ { s: 90, n: 24, u: 0, gap: 5 }, { s: 240, n: 14, u: 0, gap: 5 }, { s: 60, n: 9, u: 9, low: true }, { s: 170, n: 9, u: - 9, low: true }, { s: 300, n: 9, u: 9, low: true } ], pads: [ { s: 8, len: 7 }, { s: 90, len: 7, u: - 9, w: 2.2 }, { s: 130, len: 7, u: 9, w: 2.2 }, { s: 150, len: 7, u: 0, w: 2.2 }, { s: 250, len: 7, u: - 9, w: 2.2 }, { s: 260, len: 7, u: 0, w: 2.2 }, { s: 350, len: 7, u: 9, w: 2.2 }, { s: 408, len: 7 } ], boxes: [ { s: 210, us: [ - 9, 9 ], low: true }, { s: 214, us: [ - 1.4, 1.4 ] } ] },
			// (up over the rooftops, and down again sideways)
			{ go: 170, w: 9.5, y: 24, pads: [ { s: 20, len: 7 }, { s: 90, len: 7 } ], coins: [ { s: 40, n: 10, u: - 4, u2: 4 } ] },
			{ go: 50, w: 9.5, y: 24, boxes: [ { s: 22 } ] },
			{ go: 100, turn: - 175, w: 9.5, y: 19, coins: [ { s: 14, n: 22, u: - 5 } ] },
			{ go: 56, w: 9.5, y: 17, pads: [ { s: 6, len: 7 } ] },
			{ go: 100, turn: 175, w: 9.5, y: 11, coins: [ { s: 14, n: 22, u: 5 } ] },
			{ go: 56, w: 9.5, y: 8, pads: [ { s: 6, len: 7 } ] },
			{ go: 74, turn: 80, w: 9.5, y: 4, coins: [ { s: 10, n: 14, u: 5 } ] },
			{ go: 70, w: 9.5, y: 2, ramps: [ { s: 34, len: 10, rise: 2.4 } ], coins: [ { s: 44, n: 7, u: 0, arc: 2.2 } ] },
			{ free: true, w: 8, y: 2, boxes: [ { s: 20 } ] },
			// (a big bend, and an alley over the inside of it)
			{ go: 60, w: 8, shorts: [ { s: 30, len: 180, us: [ 6.5, 8.4, 14.8, 21.1, 24.1, 25.8, 26.5, 26.2, 24.8, 22.2, 15.3, 8.3, 6.5 ], w: 3, look: 'alley', coins: 14 } ] },
			{ go: 115, turn: 125, w: 8, coins: [ { s: 6, n: 20, u: - 5, gap: 4.6 } ], hazards: traffic( - 20, 130, [ [ - 4, - 1, 12, 2 ] ] ) },
			{ go: 90, w: 9, boxes: [ { s: 60 } ], pads: [ { s: 14, len: 7 } ] },
			// (the Monkey Casino: in at its door, and round and round to its roof)
			{ go: 110, w: 11, pads: [ { s: 40, len: 7 } ], songs: [ { s: 88, name: 'casino' } ], sights: [ { kind: 'casino', s: 100 } ] },
			{ go: 640, turn: 720, w: 9.5, y: 88, carpet: true, coins: [ { s: 30, n: 26, u: 5, gap: 5 }, { s: 210, n: 26, u: - 4, u2: 5, gap: 5 }, { s: 420, n: 26, u: 5, u2: - 4, gap: 5 } ], pads: [ { s: 60, len: 7, u: 4, w: 2.4 }, { s: 150, len: 7, u: - 4, w: 2.4 }, { s: 250, len: 7, u: 4, w: 2.4 }, { s: 340, len: 7, u: - 4, w: 2.4 }, { s: 430, len: 7, u: 4, w: 2.4 }, { s: 520, len: 7, u: - 4, w: 2.4 }, { s: 600, len: 7 } ],
				boxes: [ { s: 180 }, { s: 480 } ], hazards: [ { kind: 'roll', look: 'chip', s: 40, len: 560, u: - 4, by: 1.5, every: 30, r: 1.6 }, { kind: 'roll', look: 'chip', s: 40, len: 560, u: 4, by: 1.5, every: 30, r: 1.6, phase: 0.5 } ] },
			{ go: 92, w: 9, y: 90, carpet: true, boxes: [ { s: 50 } ], pads: [ { s: 74, len: 7 } ] },
			// (out over the town: over and over; roads of cards)
			{ go: 218, tip: 360, w: 8, coaster: true, y: 90, coins: [ { s: 24, n: 28, u: 0, sway: 3, gap: 5 } ], pads: [ { s: 30, len: 7 }, { s: 160, len: 7 } ] },
			{ go: 90, turn: - 60, w: 10, tip: 360, open: true, coins: [ { s: 12, n: 18, u: 0, sway: 4 } ] },
			{ go: 210, w: 10, open: true, holes: [ [ 34, - 6.6, 0 ], [ 34, 0, 0.33 ], [ 34, 6.6, 0.66 ], [ 74, - 6.6, 0.5 ], [ 74, 0, 0.83 ], [ 74, 6.6, 0.16 ], [ 114, - 6.6, 0.25 ], [ 114, 0, 0.58 ], [ 114, 6.6, 0.92 ] ].map( ( [ s, u, phase ] ) => ( { s, len: 9.2, u, w: 3.3, every: 6, phase } ) ), hazards: [ { kind: 'die', s: 158, u: 0, by: 7, every: 8, r: 1.7 }, { kind: 'die', s: 182, u: 0, by: 7, every: 8, phase: 0.5, r: 1.7 } ], coins: [ { s: 20, n: 5, u: - 5 }, { s: 134, n: 4, u: 4 } ], pads: [ { s: 14, len: 7 }, { s: 52, len: 7 }, { s: 92, len: 7 }, { s: 130, len: 7 } ] },
			{ go: 90, turn: - 120, w: 10, coins: [ { s: 12, n: 18, u: - 4 } ] },
			// (three in a row pays)
			{ go: 200, w: 9, sights: [ { kind: 'sign', s: 20, name: 'jackpot', w: 20, high: 9 }, { kind: 'blimp', s: 110, r: 150, up: 46 } ], pads: [ { s: 30, len: 7 }, { s: 100, len: 7 }, { s: 170, len: 7 } ], hazards: [ { kind: 'slot', s: 90, every: 14 }, { kind: 'slot', s: 160, every: 14, phase: 0.4 } ], boxes: [ { s: 26 } ], coins: [ { s: 104, n: 10, u: 0, sway: 4 }, { s: 172, n: 7, u: 0 } ] },
			// (red or black)
			...roulette( 62, 90, [ [ 44, 11 ], [ 44, 11, 0.5 ], [ 25, - 8 ] ], { coins: [ { s: 24, n: 12, u: - 26, sway: 6, gap: 6 }, { s: 24, n: 12, u: 26, sway: 6, gap: 6 } ], boxes: [ { s: 62, us: [ - 34, - 15, 15, 34 ] } ] } ),
			{ go: 60, w: 11, y: 90, field: true, ramps: [ { s: 34, len: 10, rise: 2.6, u: - 6, w: 4 } ], pads: [ { s: 4, len: 7 } ] },
			// (flown, or by the cards: three gaps to leap, off cards tipped up, a trick over each; boosters all along, so that it's no slower)
			{ go: 60, turn: - 60, w: 9, y: 94, open: true, air: { u: - 6, w: 4.6, len: 522 }, pads: [ { s: 8, len: 7, u: 3.5, w: 5 }, { s: 46, len: 7 } ], coins: [ { s: 20, n: 9, u: 3 } ], hoops: [ [ 40, - 4, 6 ], [ 92, 0, 8 ], [ 144, 5, 8 ], [ 196, 0, 6 ], [ 248, - 5, 8 ], [ 300, 0, 9 ], [ 352, 4, 7 ], [ 408, - 3, 8 ], [ 462, 0, 5 ] ].map( ( [ s, u, h ] ) => ( { s, u, h, coins: 1 } ) ) },
			{ go: 74, w: 9, y: 94, open: true, ramps: [ { s: 8, len: 10, rise: 2.1, gap: 12 } ], coins: [ { s: 20, n: 7, u: 0, arc: 2.6 } ], pads: [ { s: 54, len: 7 } ] },
			{ go: 90, turn: 90, w: 10.5, y: 90, open: true, pads: [ { s: 4, len: 7 }, { s: 36, len: 9, u: 6, w: 3 }, { s: 80, len: 7 } ], coins: [ { s: 16, n: 14, u: 3 } ] },
			{ go: 74, w: 9, y: 90, open: true, ramps: [ { s: 8, len: 10, rise: 2.1, gap: 12 } ], coins: [ { s: 20, n: 7, u: 0, arc: 2.6 } ], pads: [ { s: 54, len: 7 } ] },
			{ go: 90, turn: - 90, w: 10.5, y: 95, open: true, pads: [ { s: 4, len: 7 }, { s: 36, len: 9, u: - 6, w: 3 }, { s: 80, len: 7 } ], coins: [ { s: 16, n: 14, u: - 3 } ] },
			{ go: 74, w: 9, y: 95, open: true, ramps: [ { s: 8, len: 10, rise: 2.1, gap: 12 } ], coins: [ { s: 20, n: 7, u: 0, arc: 2.6 } ], pads: [ { s: 54, len: 7 } ] },
			{ go: 60, turn: 60, w: 10.5, y: 92, open: true, pads: [ { s: 4, len: 7 }, { s: 50, len: 7 } ], coins: [ { s: 14, n: 9, u: 3 } ] },
			{ go: 60, w: 11, y: 92, field: true, boxes: [ { s: 30 } ], pads: [ { s: 44, len: 7 } ] },
			...roulette( 54, 92, [ [ 38, - 10 ], [ 38, - 10, 0.33 ], [ 38, - 10, 0.66 ] ], { rate: - 0.1, coins: [ { s: 22, n: 11, u: - 22, sway: 5, gap: 6 }, { s: 22, n: 11, u: 22, sway: 5, gap: 6 } ], boxes: [ { s: 54, us: [ - 28, - 13, 13, 28 ] } ] } ),
			// (dice thrown down)
			{ free: true, w: 10, y: 92, pads: [ { s: 6, len: 7 } ], coins: [ { s: 20, n: 9, u: 0, sway: 4 } ] },
			{ go: 120, turn: 90, w: 10, open: true, hazards: [ [ 24, - 5, 0 ], [ 24, 5, 0.5 ], [ 58, 0, 0.25 ], [ 92, - 5, 0.75 ], [ 92, 5, 0.25 ] ].map( ( [ s, u, phase ] ) => ( { kind: 'stomp', s, u, r: 2.4, every: 3.6, phase } ) ), coins: [ { s: 10, n: 14, u: 0, sway: 4, gap: 5 } ] },
			// (tilt!)
			{ go: 90, w: 15, y: 90, boxes: [ { s: 40, us: [ - 8, - 3, 3, 8 ] } ], pads: [ { s: 70, len: 7 } ], sights: [ { kind: 'sign', s: 84, name: 'jackpot', w: 28, high: 11 } ] },
			{ go: 640, turn: 120, w: 15, y: 2, pinball: true, rocks: bumpers( [ 70, 0, 2 ], [ 88, - 11 ], [ 88, 11 ], [ 180, - 9, 2 ], [ 180, 9, 2 ], [ 200, 0, 2 ], [ 216, - 11 ], [ 216, 11 ], [ 300, 0, 2.2 ], [ 314, - 10 ], [ 314, 10 ], [ 408, - 9, 2 ], [ 408, 9, 2 ], [ 426, 0, 2 ], [ 520, 0, 2 ], [ 534, - 10 ], [ 534, 10 ] ),
				hazards: [ ...flippers( 17.6, 10.5, 130, 254, 364, 474 ), ...[ [ - 7, 0 ], [ 0, 0.35 ], [ 7, 0.68 ] ].map( ( [ u, phase ] ) => ( { kind: 'roll', look: 'steel', s: 30, len: 580, u, by: 4, every: 24, phase, r: 1.7 } ) ) ],
				coins: [ { s: 106, n: 9, u: 0 }, { s: 230, n: 9, u: 0 }, { s: 340, n: 9, u: 0 }, { s: 450, n: 9, u: 0 }, { s: 560, n: 12, u: 0, sway: 5 } ], pads: [ { s: 40, len: 7, u: 0, w: 3 }, { s: 150, len: 7, u: 0, w: 3 }, { s: 268, len: 7, u: 0, w: 4 }, { s: 390, len: 7, u: 0, w: 3 }, { s: 496, len: 7, u: 0, w: 4 }, { s: 590, len: 7 } ], boxes: [ { s: 280, us: [ - 9, - 3, 3, 9 ] } ] },
			{ go: 60, w: 11, songs: [ { s: 6, name: 'city' } ] },
			{ go: 100, turn: - 60, w: 11, pads: [ { s: 8, len: 7 }, { s: 76, len: 7 } ] },
			{ go: 90, w: 11, pads: [ { s: 8, len: 7 } ] }
		], { w: 11, y: 2 } )
	},
	{ // (a graveyard by moonlight; in at the manor's front door, up its stairs, round the inside of a hall till they're on its ceiling; the library, and what's behind
		//  its books; floorboards that give way; a ball the dead are at; out over the roofs, through the clock, down round the bell tower; then the chapel, or the crypt under it,
		//  and either way a river of blood through the halls of whoever sleeps there; and home through the catacombs and a wood that watches)
		name: 'Midnight Manor', theme: 'haunted', seed: 13, tint: 0xb48cff, high: 15, about: 'Drive on the ceiling, dodge the ghosts, find the secret passages, sail a river of blood',
		...lay( [
			{ go: 150, w: 10, y: 6, boxes: [ { s: 58 } ], pads: [ { s: 26, len: 7 }, { s: 112, len: 7 } ], coins: [ { s: 70, n: 8, u: 5 } ] },
			{ go: 95, turn: - 60, w: 9.5, coins: [ { s: 16, n: 16, u: - 5 } ] },
			// (among the graves: some of them open)
			{ go: 230, w: 9.5, holes: [ [ 44, - 5 ], [ 92, 5 ], [ 142, - 4 ], [ 196, 4 ] ].map( ( [ s, u ] ) => ( { s, u, len: 7, w: 2.2 } ) ), hazards: ghosts( [ 68, 0, 7, 6 ], [ 118, 0, 7, 5.4, 0.4 ], [ 172, 0, 7, 5.8, 0.7 ] ), coins: [ { s: 40, n: 6, u: 3 }, { s: 90, n: 6, u: - 3 }, { s: 140, n: 6, u: 4 } ], pads: [ { s: 14, len: 7 }, { s: 156, len: 7, u: 5, w: 2.2 } ], boxes: [ { s: 116 } ] },
			{ go: 95, turn: 75, w: 9.5, coins: [ { s: 16, n: 16, u: 5 } ] },
			// (over the burial mounds)
			{ go: 290, w: 25, quick: 50, field: true, mounds: [ { s: 46, u: 0, r: 17, h: 4.4 }, { s: 104, u: - 13, r: 16, h: 4.2 }, { s: 116, u: 14, r: 16, h: 4.6 }, { s: 176, u: 1, r: 18, h: 5 }, { s: 236, u: - 13, r: 16, h: 4.2 }, { s: 246, u: 13, r: 15, h: 4 } ],
				rocks: [ [ 74, 5 ], [ 78, - 16 ], [ 84, 19 ], [ 142, - 4 ], [ 148, 18 ], [ 144, - 21 ], [ 208, 7 ], [ 212, - 6 ], [ 214, 21 ], [ 268, 1 ] ].map( ( [ s, u ], i ) => ( { s, u, r: 1.4, look: i % 3 ? 'tomb' : 'angel' } ) ),
				hazards: [ ...ghosts( [ 66, 0, 16, 7.4 ], [ 150, 0, 17, 8, 0.3 ], [ 222, 0, 16, 7, 0.6 ] ), ...hands( [ 132, 7 ], [ 200, - 16 ], [ 204, 15 ], [ 136, - 13 ], [ 72, - 6 ] ) ],
				coins: [ { s: 34, n: 9, u: 0, arc: 2.6 }, { s: 92, n: 9, u: - 13, arc: 2.6 }, { s: 104, n: 9, u: 14, arc: 2.8 }, { s: 162, n: 10, u: 1, arc: 3 }, { s: 224, n: 8, u: - 13, arc: 2.4 } ], boxes: [ { s: 154, us: [ - 13, - 6, 6, 13 ] } ], pads: [ { s: 22, len: 7, u: 0, w: 3 }, { s: 86, len: 7, u: 8, w: 2.4 }, { s: 214, len: 7, u: 0, w: 2.4 } ] },
			{ go: 50, w: 9, pads: [ { s: 6, len: 7 } ] },
			{ go: 95, turn: 75, w: 9, y: 8, coins: [ { s: 16, n: 16, u: 5 } ] },
			// (up the drive, pumpkins coming down it, to the front door)
			{ go: 250, w: 10, y: 11, hazards: [ [ - 6.5, 0 ], [ 6.5, 0.3 ], [ - 6.5, 0.55 ], [ 6.5, 0.8 ] ].map( ( [ u, phase ] ) => ( { kind: 'roll', s: 16, len: 220, u, by: 3, every: 18, phase, r: 1.8 } ) ), ramps: [ { s: 96, len: 10, rise: 2.4, u: - 5, w: 3 } ], hoops: [ fire( 119, - 5, 3.4, 4 ) ], coins: [ { s: 26, n: 8, u: 3 }, { s: 160, n: 10, u: 0 } ], boxes: [ { s: 64 } ], pads: [ { s: 40, len: 7 }, { s: 140, len: 7, u: 4, w: 2.4 }, { s: 222, len: 7 } ] },
			// (the great hall, and its stairs)
			{ go: 200, w: 12, y: 11, room: { look: 'hall', high: 34 }, hazards: swings( 'chandelier', [ 48, 4.4 ], [ 98, 4, 0.35 ], [ 148, 4.4, 0.7 ] ), coins: [ { s: 26, n: 7, u: 7 }, { s: 74, n: 7, u: - 7 }, { s: 124, n: 7, u: 7 } ], boxes: [ { s: 110, us: [ - 8, - 3, 3, 8 ] } ], pads: [ { s: 30, len: 7, u: - 7, w: 2.4 }, { s: 112, len: 7, u: 0, w: 2.6 }, { s: 172, len: 7 } ] },
			{ go: 140, w: 12, y: 29, room: { look: 'stair', high: 34, level: true }, coins: [ { s: 20, n: 9, u: - 7 }, { s: 70, n: 9, u: 7 } ], pads: [ { s: 60, len: 7, u: 7, w: 2.4 }, { s: 104, len: 7, u: - 7, w: 2.4 } ] },
			// (armour)
			{ go: 40, w: 9, room: { look: 'gallery', high: 16 }, pads: [ { s: 6, len: 7 } ] },
			{ go: 110, turn: 45, w: 9, room: { look: 'gallery', high: 16 }, hazards: axes( 12, [ 8, 1 ], [ 36, - 1 ], [ 64, 1 ], [ 92, - 1 ] ), coins: [ { s: 14, n: 7, u: - 4 }, { s: 46, n: 6, u: 4 }, { s: 72, n: 6, u: - 4 } ] },
			{ go: 60, w: 8, room: { look: 'gallery', high: 16 }, boxes: [ { s: 18 } ], pads: [ { s: 40, len: 7 } ] },
			// (the hall that turns over)
			{ roll: 13, on: 230, tip: 180, w: 8, room: { look: 'roll' }, coins: [ { s: 30, n: 18, u: 0, sway: 3, gap: 4 }, { s: 130, n: 18, u: 0, sway: 3, gap: 4 } ], pads: [ { s: 110, len: 7, u: - 4, w: 2.2 }, { s: 180, len: 7, u: 4, w: 2.2 } ] },
			{ roll: 13, on: 170, tip: 180, w: 8, room: { look: 'roll' }, rocks: [ [ 34, 0 ], [ 78, - 4.5 ], [ 82, 4.5 ], [ 126, 0 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.5, look: 'chandelier' } ) ), coins: [ { s: 28, n: 5, u: 5 }, { s: 72, n: 6, u: 0 }, { s: 120, n: 5, u: - 5 } ], boxes: [ { s: 56, us: [ - 4, 0, 4 ] } ], pads: [ { s: 146, len: 7 } ] },
			{ roll: 13, on: 230, tip: 360, w: 8, room: { look: 'roll' }, coins: [ { s: 30, n: 18, u: 0, sway: 3, gap: 4 }, { s: 130, n: 18, u: 0, sway: - 3, gap: 4 } ], pads: [ { s: 60, len: 7, u: 4, w: 2.2 }, { s: 150, len: 7, u: - 4, w: 2.2 } ] },
			// (the library: round it, or through the wall)
			{ go: 60, w: 8, tip: 360, room: { look: 'library', high: 17 }, shorts: [ { s: 30, len: 180, us: BEHIND, w: 3, look: 'book', coins: 14 } ] },
			{ go: 115, turn: 125, w: 8, tip: 360, room: { look: 'library', high: 17 }, coins: [ { s: 24, n: 20, u: - 4.5 } ], hazards: ghosts( [ 60, - 2, 5, 5 ] ) },
			{ go: 60, w: 9, tip: 360, room: { look: 'library', high: 17 }, boxes: [ { s: 34 } ] },
			// (don't stand still)
			{ go: 190, w: 9, tip: 360, room: { look: 'boards', high: 15 }, holes: [ 0, 1, 2, 3 ].flatMap( ( i ) => [ 0, 1, 2 ].map( ( j ) => ( { s: 22 + 42 * i, len: 10, u: 6 * ( j - 1 ), w: 3, every: 5.6, phase: ( j * ( i % 2 ? 2 : 1 ) ) / 3 + i * 0.21 } ) ) ), pads: [ { s: 4, len: 7 }, { s: 38, len: 7 }, { s: 80, len: 7 }, { s: 122, len: 7 }, { s: 164, len: 7 } ] },
			...ballroom( 48, 29, { tip: 360, hazards: [ [ 34, 13 ], [ 34, 13, 0.33 ], [ 34, 13, 0.66 ], [ 18, - 9 ], [ 18, - 9, 0.5 ] ].map( ( [ r, every, phase = 0 ] ) => ( { kind: 'waltz', s: 48 - r, len: 2 * r, u: 0, by: r, every, phase, r: 1.8 } ) ), coins: [ { s: 18, n: 11, u: - 22, sway: 5, gap: 5 }, { s: 18, n: 11, u: 22, sway: 5, gap: 5 } ], boxes: [ { s: 48, us: [ - 26, - 12, 12, 26 ] } ], pads: [ - 1, 1 ].flatMap( ( d ) => [ { s: 8, len: 7, u: d * 8, w: 2.6 }, { s: 62, len: 7, u: d * 16, w: 2.6 } ] ) } ),
			// (out over the balcony, onto the roofs)
			{ go: 44, w: 10, tip: 360, room: { look: 'boards', high: 15 }, pads: [ { s: 26, len: 7 } ] },
			{ go: 60, w: 9, y: 31, room: { look: 'roof' }, open: true, ramps: [ { s: 6, len: 10, rise: 2.4, gap: 14 } ], coins: [ { s: 18, n: 7, u: 0, arc: 2.4 } ] },
			{ go: 95, turn: - 75, w: 11, y: 36, room: { look: 'roof' }, open: true, pads: [ { s: 8, len: 7 } ], coins: [ { s: 16, n: 14, u: - 3 } ] },
			{ go: 130, w: 10, y: 43, room: { look: 'roof' }, open: true, rocks: [ [ 30, - 5 ], [ 62, 5 ], [ 94, - 4 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.6, look: 'chimney' } ) ), hazards: [ { kind: 'bat', s: 46, u: 0, by: 8, every: 5, r: 1.3 }, { kind: 'bat', s: 78, u: 0, by: 8, every: 4.6, phase: 0.4, r: 1.3 } ], boxes: [ { s: 50 } ], coins: [ { s: 28, n: 5, u: 4 }, { s: 60, n: 5, u: - 4 }, { s: 34, n: 13, u: 14.5, gap: 4 } ], pads: [ { s: 110, len: 7 } ] },
			// (through the clock)
			{ go: 90, w: 10, y: 43, room: { look: 'roof' }, open: true, ramps: [ { s: 14, len: 11, rise: 3, gap: 20 } ], hazards: [ { kind: 'wheel', look: 'clock', s: 35, u: 0, hub: 10.5, r: 11, spokes: 3, every: 11 } ], coins: [ { s: 26, n: 6, u: 0, arc: 2.6 } ] },
			{ go: 95, turn: 45, w: 11, y: 47, room: { look: 'roof' }, open: true, coins: [ { s: 16, n: 14, u: 3 }, { s: 22, n: 13, u: - 15.5, gap: 4 } ] },
			{ go: 60, w: 10, y: 48, room: { look: 'roof' }, open: true, hazards: swings( 'bell', [ 34, 3.8 ] ), pads: [ { s: 10, len: 7 } ] },
			// (down round the bell tower)
			{ go: 420, turn: - 360, w: 10, y: 8, room: { look: 'tower' }, coins: [ { s: 30, n: 22, u: - 5, gap: 4 }, { s: 200, n: 22, u: - 5, gap: 4 }, { s: 320, n: 14, u: 4, gap: 4 } ], pads: [ { s: 120, len: 7, u: - 5, w: 2.4 }, { s: 190, len: 7, u: 5, w: 2.4 }, { s: 300, len: 7, u: - 5, w: 2.4 } ], boxes: [ { s: 160 } ], hazards: [ { kind: 'bat', s: 250, u: 0, by: 8, every: 5, r: 1.3 } ] },
			{ free: true, w: 12, y: 8, boxes: [ { s: 24, us: [ - 7, - 2.5, 2.5, 7 ] } ] },
			// (the chapel, on the right; or down into the crypt)
			{ go: 170, w: 13, y: - 8, room: { look: 'nave', high: 26, level: true }, decks: [ { s: 0, len: 320, look: 'nave', at: [ [ 0, 6.5, - 0.05, 5.2 ], [ 170 / 320, 0, 15.95, 11 ], [ 1, 0, 15.95, 11 ] ] } ],
				coins: [ { s: 60, n: 12, u: 4, gap: 5 }, { s: 40, n: 9, u: - 8, low: true }, { s: 120, n: 9, u: 5, low: true } ], hazards: [ ...ghosts( [ 96, - 2, 8, 6 ], [ 140, 0, 10, 6.4, 0.5 ] ) ], pads: [ { s: 24, len: 7, u: - 6, w: 2.4 } ] },
			{ go: 150, w: 13, y: - 8, room: { look: 'nave', high: 42 }, coins: [ { s: 20, n: 12, u: 0, sway: 5, gap: 6 }, { s: 30, n: 8, u: - 8, low: true }, { s: 80, n: 8, u: 8, low: true } ], boxes: [ { s: 52, us: [ - 4, 0, 4 ] }, { s: 60, us: [ - 8, 0, 8 ], low: true } ],
				rocks: [ [ 20, 4 ], [ 48, - 6 ], [ 76, 2 ], [ 104, - 5 ], [ 108, 8 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.5, look: 'coffin' } ) ), hazards: [ ...hands( [ 34, - 8 ], [ 64, 7 ], [ 92, - 1 ] ) ], pads: [ { s: 6, len: 7 }, { s: 120, len: 7 } ] },
			// (the river of blood)
			{ go: 90, w: 17, y: - 8, sea: { river: true }, room: { look: 'court', high: 42 }, hoops: [ { s: 26, u: 0, h: 9, r: 3.2, coins: 5 } ], coins: [ { s: 40, n: 9, u: 0, sway: 6, gap: 4 } ] },
			{ go: 270, turn: 75, w: 17, y: - 10, sea: { river: true }, room: { look: 'court', high: 30 }, waves: [ { s: 0, len: 220, every: 56, high: 1.3, speed: 7 } ], rocks: [ [ 44, - 7 ], [ 60, 8 ], [ 108, 0 ], [ 122, 13 ], [ 160, - 12 ], [ 204, - 2 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.9, look: 'pillar' } ) ), hazards: [ { kind: 'coffin', s: 82, u: 0, by: 11, every: 7, r: 1.8 }, { kind: 'coffin', s: 182, u: 0, by: 11, every: 6.4, phase: 0.4, r: 1.8 }, { kind: 'bat', s: 140, u: 0, by: 12, every: 5, r: 1.3 } ], coins: [ { s: 34, n: 8, u: 4 }, { s: 92, n: 7, u: - 6 }, { s: 148, n: 8, u: 6 } ], pads: [ { s: 70, len: 7, u: - 5, w: 2.4 }, { s: 146, len: 7, u: 4, w: 2.4 } ] },
			{ go: 54, w: 15, y: - 16, sea: { river: true }, room: { look: 'court', high: 32 }, ramps: [ { s: 8, len: 10, rise: 2.4, u: 6, w: 3.6 }, { s: 8, len: 10, rise: 2.4, u: - 6, w: 3.6 } ], hoops: [ { s: 34, u: 6, h: 6, r: 3.2, coins: 4 }, { s: 34, u: - 6, h: 6, r: 3.2, coins: 4 } ] },
			// (the throne room: along the gallery on the right, or between the spouts)
			{ go: 230, w: 18, y: - 17, sea: { river: true }, room: { look: 'throne', high: 36, left: 16 }, decks: [ { s: 36, len: 176, at: [ [ 0, 13, - 0.3, 3.4 ], [ 0.2, 13, 5, 3.2 ], [ 0.5, 12, 6, 3.2 ], [ 0.8, 13, 4.4, 3.2 ], [ 1, 13, - 0.1, 3.4 ] ] } ],
				hazards: [ { kind: 'geyser', s: 60, u: - 8, r: 2.6, up: 17, every: 4 }, { kind: 'geyser', s: 104, u: 1, r: 2.6, up: 17, every: 4, phase: 0.5 }, { kind: 'geyser', s: 150, u: - 10, r: 2.6, up: 17, every: 4, phase: 0.25 }, { kind: 'coffin', s: 82, u: - 3, by: 10, every: 7, r: 1.8 }, { kind: 'coffin', s: 128, u: - 3, by: 10, every: 6.6, phase: 0.5, r: 1.8 }, { kind: 'bat', s: 176, u: - 2, by: 11, every: 5, r: 1.3 } ],
				coins: [ { s: 74, n: 9, u: 13, u2: 12 }, { s: 124, n: 9, u: 12, u2: 13 }, { s: 56, n: 6, u: - 4, low: true }, { s: 134, n: 7, u: - 5, low: true } ], boxes: [ { s: 116, us: [ 10.6, 13.4 ] }, { s: 158, us: [ - 13, - 8, - 3 ], h: 0.6, low: true } ], pads: [ { s: 30, len: 7, u: - 8, w: 2.4 }, { s: 90, len: 7, u: - 6, w: 2.4 }, { s: 162, len: 7, u: - 6, w: 2.4 } ] },
			{ go: 230, turn: 90, w: 17, y: - 18, sea: { river: true }, room: { look: 'court', high: 30 }, rocks: [ [ 50, - 8 ], [ 104, - 4 ], [ 160, - 10 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.9, look: 'pillar' } ) ), pads: [ { s: 24, len: 7, u: 4, w: 2.4 }, { s: 130, len: 7, u: 0, w: 2.4 } ], coins: [ { s: 50, n: 8, u: 2 }, { s: 110, n: 8, u: - 3 }, { s: 170, n: 8, u: 5 } ], waves: [ { s: 10, len: 200, every: 50, high: 1.4, speed: 7 } ] },
			// (the catacombs: and a way behind the bones)
			{ go: 60, w: 8, y: - 16, room: { look: 'tomb', high: 14 }, pads: [ { s: 26, len: 7 } ], shorts: [ { s: 30, len: 180, us: BEHIND, w: 3, look: 'book', coins: 14 } ] },
			{ go: 115, turn: 125, w: 8, room: { look: 'tomb', high: 14 }, coins: [ { s: 24, n: 20, u: - 4.5 } ], hazards: hands( [ 50, - 3 ], [ 86, 3 ] ) },
			{ go: 150, w: 9, y: 0, room: { look: 'tomb', high: 14 }, boxes: [ { s: 34 } ], hazards: [ ...hands( [ 66, - 4 ], [ 96, 4 ] ), ...ghosts( [ 82, 0, 6, 5 ] ) ], coins: [ { s: 60, n: 8, u: 2 } ], pads: [ { s: 14, len: 7 }, { s: 116, len: 7 } ] },
			// (the wood that watches)
			{ go: 105, turn: - 105, w: 9, y: 4, coins: [ { s: 14, n: 18, u: - 5 } ] },
			{ go: 210, w: 9, y: 6, holes: [ { s: 60, len: 8, u: - 5, w: 2.8 }, { s: 130, len: 8, u: 5, w: 2.8 } ], hazards: [ ...ghosts( [ 96, 0, 7, 5.4 ], [ 160, 0, 7, 5, 0.5 ] ), ...hands( [ 30, 5 ] ) ], coins: [ { s: 58, n: 6, u: 3 }, { s: 128, n: 6, u: - 3 } ], ramps: [ { s: 176, len: 10, rise: 2.4 } ], pads: [ { s: 10, len: 7 }, { s: 110, len: 7 } ] },
			{ go: 95, turn: - 90, w: 9, coins: [ { s: 16, n: 16, u: - 5 } ] },
			{ free: true, w: 9, y: 6, boxes: [ { s: 30 } ], pads: [ { s: 60, len: 7 } ] },
			{ go: 80, turn: 35, w: 10, coins: [ { s: 16, n: 12, u: 5 } ] },
			{ go: 90, w: 10, y: 6, pads: [ { s: 8, len: 7 } ] }
		], { w: 10, y: 6 } )
	},
	...park( lay ) // (the meadow, and what becomes of it)
];
/** tracks that change as a race goes on: { track: [ what it is in the middle, on the last lap ] } */
export const LATER = Object.fromEntries( TRACKS.flatMap( ( t, i ) => ( t.later ? [ [ i, t.later.map( ( n ) => i + n ) ] ] : [] ) ) );


const made = new Map();
export const getTrack = ( i ) => { if ( ! made.has( i ) ) made.set( i, createTrack( TRACKS[ i ] ) ); return made.get( i ); };
