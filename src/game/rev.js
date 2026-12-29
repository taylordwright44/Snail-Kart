// Revving on the line: held, the needle climbs; let go, it falls. Where it is at "Go!" is the start they get.
//   const V = createRev();  V.update( dt, held )  V.at (0 … 1)   V.start()  → { name, boost (s), spin (s) }
export const GOOD = 0.6, BEST = [ 0.73, 0.84 ], RED = 0.92; // from GOOD to RED a boost, in BEST a long one; over RED the wheels only spin
const UP = 0.62, DOWN = 0.85; // of it a second: held for about 1¼ s it's at its best
export function createRev() {

	const V = {
		at: 0, reset() { V.at = 0; }, update( dt, held ) { V.at = Math.max( 0, Math.min( 1, V.at + ( held ? UP : - DOWN ) * dt ) ); },
		start() { const r = V.at; return r >= RED ? { name: 'Too many revs!', boost: 0, spin: 0.8 } : r >= BEST[ 0 ] && r <= BEST[ 1 ] ? { name: 'Perfect start!', boost: 2.5, spin: 0 } : r >= GOOD ? { name: 'Good start!', boost: 1.4, spin: 0 } : { name: '', boost: 0, spin: 0 }; }
	};
	return V;

}
