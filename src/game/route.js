// A race's laps, one after another, each on a track of its own: past one's line is the start of the next, through a portal where
// that's another track. A kart only ever knows how far it has come ( d ), so the driving, the places and the walls are none the
// wiser. All that a track can be asked (track.js), by d instead of s; places are in the world of the track that lap is on.
//
//   const R = createRoute( [ trackA, trackB, trackA ] )     R.leg( d ) → { T, from, i }: its lap's track, and what d was at its line
//   R.portal( i )   does lap i (0 …) end in one?
export function createRoute( laps ) {

	const from = [ 0 ]; for ( const T of laps ) from.push( from.at( - 1 ) + T.L );
	const legs = laps.map( ( T, i ) => ( { T, from: from[ i ], i } ) ), last = legs.length - 1;
	// (before the start is the first lap's; after the end it goes round and round on the last one's)
	const leg = ( d ) => { let i = 0; while ( i < last && d >= from[ i + 1 ] ) i ++; return legs[ i ]; };
	const ask = ( name ) => ( d, ...rest ) => { const l = leg( d ); return l.T[ name ]( d - l.from, ...rest ); };
	return {
		laps, legs, leg, end: from.at( - 1 ), at: ask( 'at' ), place: ask( 'place' ), wall: ask( 'wall' ), floor: ask( 'floor' ), pad: ask( 'pad' ), ramp: ask( 'ramp' ), ice: ask( 'ice' ), mode: ask( 'mode' ), top: ask( 'top' ), hooped: ask( 'hooped' ), hoop: ask( 'hoop' ), wrap: ask( 'wrap' ),
		lap: ( d ) => ( d < from.at( - 1 ) ? leg( d ).i + 1 : last + 1 + Math.floor( ( d - from[ last ] ) / laps[ last ].L ) ),
		gap( a, b ) { if ( Math.abs( a - b ) < 30 ) return a - b; const p = leg( a ), q = leg( b ); return p.T === q.T ? p.T.gap( a - p.from, b - q.from ) : Infinity; },
		grid: laps[ 0 ].grid, portal: ( i ) => i >= 0 && i < last && laps[ i ] !== laps[ i + 1 ]
	};

}
