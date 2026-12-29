// The tracks (track.js says what's in one).
import { createTrack } from './track.js';
const TURN = Math.PI / 180;
/** once round, up and over, coming down beside where it went up: from ( x, y, z ) heading + z, r high, over by dx */
const coil = ( x, y, z, r, dx, w ) => Array.from( { length: 9 }, ( _, i ) => { const a = i * Math.PI / 4, k = i / 8; return [ x + dx * k * k * ( 3 - 2 * k ), y + r * ( 1 - Math.cos( a ) ), z + r * Math.sin( a ), w, [ 0, Math.cos( a ), - Math.sin( a ) ] ]; } );
export const TRACKS = [
	{
		name: 'Snail Trail', theme: 'garden', tint: 0x6fe04a, // (tint: its portal's)
		points: [ [ 0, 2, 0, 8 ], [ 0, 2, 55, 8 ], [ 0, 2, 110, 8 ], [ 12, 3, 175, 7.5 ], [ 62, 7, 222, 7 ], [ 128, 11, 214, 7 ], [ 158, 12, 158, 7 ], [ 122, 10, 112, 7 ], [ 176, 6, 62, 7 ], [ 244, 5, 18, 7.5 ], [ 285, 6, - 38, 7.5 ], [ 264, 9, - 104, 7 ], [ 198, 11, - 130, 7 ], [ 146, 8, - 70, 7 ], [ 90, 4, - 100, 7 ], [ 48, 3, - 150, 7 ], [ 6, 2, - 122, 7.5 ], [ 0, 2, - 58, 8 ] ],
		pads: [ { s: 76, len: 7 }, { s: 396, len: 6, u: - 3 }, { s: 610, len: 6, u: 3 } ],
		ramps: [ { s: 92, len: 9, rise: 2, gap: 13 } ],
		lake: { s: 107.5, rx: 40, rz: 9, turn: 0 } // (the water under the jump: how far across and along)
	},
	{ // (sweets: a loop, up on the wall of a great bend, on to the ceiling, and over once more to the ground)
		name: 'Candy Coil', theme: 'candy', seed: 29, tint: 0xff5fb0,
		points: [
			[ 0, 3, 0, 8 ], [ 0, 3, 45, 8 ], [ 0, 3, 88, 7.5 ],
			...coil( 0, 3, 122, 26, - 23, 6.5 ),
			[ - 23, 3, 150, 7 ], [ - 35, 4, 192, 7 ], [ - 78, 6, 216, 7 ],
			// (its middle at − 95, 150; on it from 45° round. Up and down along the wall: something to steer for)
			...[ [ 14, 9, 25 ], [ 34, 13, 70 ], [ 52, 19, 90 ], [ 70, 21, 90 ], [ 88, 17, 90 ] ].map( ( [ a, y, tip ] ) => { const p = a * TURN, t = tip * TURN; return [ - 95 - 66 * Math.sin( p ), y, 150 + 66 * Math.cos( p ), 6.5, [ Math.sin( p ) * Math.sin( t ), Math.cos( t ), - Math.cos( p ) * Math.sin( t ) ] ]; } ),
			// (rolled on over: upside down, then down the other wall, and the right way up)
			...[ [ - 162, 19, 122, 115 ], [ - 160, 23, 92, 155 ], [ - 154, 25, 62, 180 ], [ - 150, 25, 32, 180 ], [ - 156, 25, 2, 180 ], [ - 160, 24, - 26, 205 ], [ - 160, 20, - 54, 255 ], [ - 160, 14, - 82, 310 ], [ - 160, 9, - 108, 350 ] ].map( ( [ x, y, z, tip ] ) => [ x, y, z, 6.5, [ Math.sin( tip * TURN ), Math.cos( tip * TURN ), 0 ] ] ),
			[ - 158, 6, - 140, 7 ], [ - 136, 5, - 180, 7 ], [ - 92, 5, - 178, 7 ], [ - 62, 4, - 154, 7 ], [ - 26, 3, - 170, 7 ], [ 0, 3, - 136, 7.5 ], [ 0, 3, - 90, 8 ], [ 0, 3, - 45, 8 ]
		],
		pads: [ { s: 62, len: 7 }, { s: 360, len: 6, u: 3 }, { s: 505, len: 6, u: - 2.5 }, { s: 720, len: 7 } ]
	},
	{ // (snow, by night: up a road wound like a shell, off its top, a corkscrew down, and home over a frozen lake)
		name: 'Shell Summit', theme: 'peaks', seed: 47, tint: 0x59e0ff, high: 13,
		points: [
			[ 0, 3, 0, 8 ], [ 0, 3, 40, 8 ], [ 0, 3, 72, 7.5 ],
			// (once and a quarter round 46, 98, leaning in)
			...[ [ 8, 0 ], [ 35, 28 ], [ 65, 52 ], [ 100, 58 ], [ 135, 58 ], [ 170, 58 ], [ 205, 58 ], [ 240, 58 ], [ 275, 58 ], [ 310, 58 ], [ 345, 58 ], [ 380, 56 ], [ 412, 36 ], [ 438, 8 ] ].map( ( [ a, tip ] ) => { const p = a * TURN, t = tip * TURN; return [ 46 - 46 * Math.cos( p ), 3 + 24 * a / 360, 98 + 46 * Math.sin( p ), 6.8, [ Math.cos( p ) * Math.sin( t ), Math.cos( t ), - Math.sin( p ) * Math.sin( t ) ] ]; } ),
			[ 72, 33, 145, 7.5 ], [ 104, 33, 145, 7.5 ], [ 138, 31, 143, 7.5 ], [ 172, 28, 126, 7 ], [ 190, 25, 92, 7 ],
			...[ [ 62, 21, 0 ], [ 38, 18, 60 ], [ 16, 16, 120 ], [ - 6, 15, 180 ], [ - 28, 14, 240 ], [ - 50, 12, 300 ], [ - 74, 8, 360 ] ].map( ( [ z, y, tip ] ) => [ 192, y + 3, z, 6.6, [ - Math.sin( tip * TURN ), Math.cos( tip * TURN ), 0 ] ] ),
			[ 190, 6, - 104, 7.5 ], [ 172, 4, - 142, 9 ], [ 136, 3, - 158, 9.5 ], [ 100, 3, - 148, 9.5 ], [ 64, 3, - 162, 9.5 ], [ 28, 3, - 158, 9 ], [ 2, 3, - 126, 8 ], [ 0, 3, - 84, 8 ], [ 0, 3, - 42, 8 ]
		],
		pads: [ { s: 58, len: 7 }, { s: 300, len: 6, u: 2.5 }, { s: 470, len: 7 } ], ice: [ { s: 790, len: 130 } ], ramps: [ { s: 497, len: 10, rise: 2.4, gap: 16 } ]
	},
	{ // (a warm bay: off the beach by boat, up over an island, off its cliff on wings, and down to the sand again)
		name: 'Seashell Bay', theme: 'bay', seed: 61, tint: 0xffb02e, water: 0,
		points: [
			[ 0, 3, 0, 8 ], [ 0, 3, 45, 8 ], [ 0, 3, 88, 8 ], [ 12, 2.4, 130, 8.5 ], [ 44, 1, 160, 9 ],
			[ 88, 0, 168, 10 ], [ 130, 0, 148, 10.5 ], [ 174, 0, 166, 10.5 ], [ 224, 0, 176, 10.5 ], [ 264, 0, 142, 10.5 ], [ 262, 0, 92, 10.5 ], [ 286, 0, 50, 10 ],
			[ 302, 0.8, 8, 9 ], [ 302, 5, - 36, 8 ], [ 284, 11, - 80, 7.5 ], [ 244, 16, - 106, 7.5 ], [ 200, 19, - 110, 7.5 ],
			[ 156, 20, - 118, 9 ], [ 112, 20, - 146, 10 ], [ 76, 19, - 192, 10 ], [ 26, 17, - 220, 10 ], [ - 26, 14, - 206, 10 ], [ - 44, 10, - 160, 9 ],
			[ - 24, 6, - 120, 8 ], [ - 2, 3.5, - 88, 8 ], [ 0, 3, - 44, 8 ]
		],
		sea: [ { s: 205, len: 340 } ], air: [ { s: 774, len: 311 } ],
		pads: [ { s: 70, len: 7 }, { s: 300, len: 7, u: 4, w: 2 }, { s: 455, len: 7, u: - 4, w: 2 }, { s: 740, len: 7 } ],
		ramps: [ { s: 345, len: 9, rise: 1.6, gap: 0 }, { s: 763, len: 11, rise: 2, gap: 0 } ],
		hoops: [ { s: 828, u: - 4, h: 5 }, { s: 872, u: 3, h: 6.5 }, { s: 916, u: - 3, h: 2.5 }, { s: 962, u: 5, h: 5.5 }, { s: 1008, u: 0, h: 2.5 }, { s: 1048, u: - 4, h: 5.5 } ]
	}
];
const made = new Map();
export const getTrack = ( i ) => { if ( ! made.has( i ) ) made.set( i, createTrack( TRACKS[ i ] ) ); return made.get( i ); };
