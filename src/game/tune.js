// Tuning a kart: one kart, five things about it, and so many points to share out between them. Three in each is the kart as it was made;
// a point more or less is a little more or less of that. No three.js.
//   clean( any ) → five whole numbers that keep to the rules (whoever they came from)     tuned( list ) → what they do to a kart (kart.js)
export const STATS = [
	[ 'Speed', 'Top speed' ], [ 'Acceleration', 'Quicker up to speed' ], [ 'Power', 'Shoves others harder, shakes off hits sooner, grips on grass and ice' ], [ 'Boost', 'Every boost lasts longer' ], [ 'Handling', 'Turns tighter, and drifts charge faster' ]
];
export const POINTS = 15, MOST = 6, EVEN = [ 3, 3, 3, 3, 3 ];
export const PRESETS = [ [ 'All-rounder', EVEN ], [ 'Sprinter', [ 6, 2, 2, 3, 2 ] ], [ 'Bruiser', [ 3, 2, 6, 3, 1 ] ], [ 'Rocket', [ 2, 3, 2, 6, 2 ] ], [ 'Drifter', [ 2, 3, 1, 3, 6 ] ], [ 'Comeback', [ 2, 6, 3, 2, 2 ] ] ];
export const spent = ( l ) => l.reduce( ( t, v ) => t + v, 0 );
export const clean = ( l ) => ( Array.isArray( l ) && l.length === STATS.length && l.every( ( v ) => Number.isInteger( v ) && v >= 0 && v <= MOST ) && spent( l ) <= POINTS ? [ ...l ] : [ ...EVEN ] );
/** a point more, or less, in one of them: the same again if there's none left */
export const point = ( l, i, by ) => { const n = clean( l ); if ( ! ( i in n ) ) return n; n[ i ] = Math.max( 0, Math.min( MOST, n[ i ] + Math.sign( by ) ) ); return spent( n ) > POINTS ? clean( l ) : n; };
export const called = ( l ) => PRESETS.find( ( [ , p ] ) => p.join() === clean( l ).join() )?.[ 0 ] ?? 'Your own';
export function tuned( l ) { const [ s, a, p, b, h ] = clean( l ).map( ( v ) => v - 3 ); return { speed: 1 + 0.008 * s, acc: 1 + 0.1 * a, daze: 1 - 0.04 * a - 0.05 * p, mass: 1 + 0.2 * p, rough: 0.52 + 0.045 * p, hold: 1 + 0.12 * p, boost: 1 + 0.06 * b, fast: 1 + 0.005 * b, turn: 1 + 0.06 * h, charge: 1 + 0.08 * h }; }
