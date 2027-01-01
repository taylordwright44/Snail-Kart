// A track's whirlpool: the funnel its spiral runs down the inside of. Plain numbers, so the sea, the view and the checks all know where it is.
//   funnelOf( T )  → null, or { s, end (of the spiral), x, z (its middle), R (how wide at the top), y( r ): how high its water is, r m from the middle }
const made = new WeakMap(), { hypot, min, max, floor } = Math;
export function funnelOf( T ) {

	if ( made.has( T ) ) return made.get( T ); let out = null; const q = T.waters?.find( ( w ) => T.at( w.s + w.len - 1 ).y < ( T.def.water ?? 0 ) - 20 );
	if ( q ) {

		// (it starts where it first goes down, and ends where it stops going round)
		const end = q.s + q.len; let a = q.s; while ( T.at( a ).y > T.def.water - 0.4 ) a += 1; a -= 20; let b = a + 60; while ( b < end && Math.abs( T.at( b ).kr ) > 0.006 ) b += 1;
		// (its middle: where it's as far from all of its road as that was laid out to be, wide to narrow as it goes down)
		const [ r0, r1 ] = T.def.whirl, deep = T.at( b - 1 ).y, P = []; for ( let s = a + 20; s < b; s += 5 ) { const o = T.at( s ); P.push( [ o.x, o.z, r0 + ( r1 - r0 ) * min( 1, max( 0, ( o.y - T.def.water ) / ( deep - T.def.water ) ) ) ] ); }
		let x = P.reduce( ( t, p ) => t + p[ 0 ], 0 ) / P.length, z = P.reduce( ( t, p ) => t + p[ 1 ], 0 ) / P.length; for ( let n = 0; n < 200; n ++ ) { let dx = 0, dz = 0; for ( const [ X, Z, r ] of P ) { const d = hypot( x - X, z - Z ) || 1, e = d - r; dx += e * ( x - X ) / d; dz += e * ( z - Z ) / d; } x -= dx / P.length; z -= dz / P.length; }
		// (under both edges of the road, till it turns out through the side: there's a hole there, deep-view.js)
		const low = new Float32Array( 64 ).fill( 1e9 ), R = 104, at = ( r ) => min( 63, max( 0, floor( r / 2 ) ) ); for ( let s = a; s < b - 50; s += 1 ) { const w = T.wall( s ) + 1; for ( let u = - w; u <= w; u += 1 ) { const p = T.place( s, u, 0 ), i = at( hypot( p[ 0 ] - x, p[ 2 ] - z ) ); low[ i ] = min( low[ i ], p[ 1 ] - 0.9 ); } }
		let first = low.findIndex( ( v ) => v < 1e9 ); for ( let i = 62; i >= 0; i -- ) low[ i ] = i * 2 >= R - 2 ? T.def.water - 0.05 : min( low[ i ], low[ i + 1 ] ); for ( let i = first - 1; i >= 0; i -- ) low[ i ] = low[ i + 1 ] - 1.1; // (steeper and steeper, to the bottom)
		out = { s: a, end: b, x, z, R, y( r ) { const k = max( 0, r / 2 - 0.5 ), i = min( 62, floor( k ) ), f = min( 1, k - i ); return r >= R ? T.def.water : low[ i ] * ( 1 - f ) + min( low[ i + 1 ], T.def.water ) * f; } };

	}
	made.set( T, out ); return out;

}
