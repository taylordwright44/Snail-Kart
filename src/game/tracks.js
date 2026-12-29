// The tracks (track.js says what's in one).
import { createTrack } from './track.js';
export const TRACKS = [
	{
		name: 'Snail Trail', theme: 'garden', laps: 3,
		points: [ [ 0, 2, 0, 8 ], [ 0, 2, 55, 8 ], [ 0, 2, 110, 8 ], [ 12, 3, 175, 7.5 ], [ 62, 7, 222, 7 ], [ 128, 11, 214, 7 ], [ 158, 12, 158, 7 ], [ 122, 10, 112, 7 ], [ 176, 6, 62, 7 ], [ 244, 5, 18, 7.5 ], [ 285, 6, - 38, 7.5 ], [ 264, 9, - 104, 7 ], [ 198, 11, - 130, 7 ], [ 146, 8, - 70, 7 ], [ 90, 4, - 100, 7 ], [ 48, 3, - 150, 7 ], [ 6, 2, - 122, 7.5 ], [ 0, 2, - 58, 8 ] ],
		pads: [ { s: 76, len: 7 }, { s: 396, len: 6, u: - 3 }, { s: 610, len: 6, u: 3 } ],
		ramps: [ { s: 92, len: 9, rise: 2, gap: 13 } ],
		lake: { s: 107.5, rx: 40, rz: 9, turn: 0 } // (the water under the jump: how far across and along)
	}
];
const made = new Map();
export const getTrack = ( i ) => { if ( ! made.has( i ) ) made.set( i, createTrack( TRACKS[ i ] ) ); return made.get( i ); };
