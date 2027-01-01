// A mountain over a stretch of road, with a temple and caves in it: how wide and how high it is in there, and how high the ground goes over it.
// Said once, here, for the land (world.js) and for what's within (temple-view.js). No graphics.
//   mountainOf( T ) → null, or { a, b (from s to s), list (its rooms), under( s ), half( s, side ) (m from the road's middle to the rock; side: + 1 right), high( s ), lev( s, u, h ) (a point, level out from the road), over( x, z, y ) (the ground there, y without it) }
const { max, min, abs, hypot } = Math, ease = ( a, b, v ) => { const t = min( 1, max( 0, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
/** m of room beyond the wall: to the left, to the right */
const ROOM = { shrine: [ 2.4, 2.4 ], pass: [ 3.5, 3.5 ], forest: [ 16, 16 ], lake: [ 11, 50 ], rapids: [ 9, 9 ] }, BLEND = 14, EACH = 9, FALL = 95;
const made = new WeakMap();
export function mountainOf( T ) {

	if ( T.theme !== 'jungle' ) return null; if ( made.has( T ) ) return made.get( T );
	const list = ( T.def.room ?? [] ).filter( ( q ) => ROOM[ q.look ] ).map( ( q ) => ( { ...q, end: q.s + q.len } ) ); if ( ! list.length ) { made.set( T, null ); return null; }
	const a = list[ 0 ].s, b = list.at( - 1 ).end, stone = list.findLast( ( q ) => q.look === 'shrine' ).end, room = ( s ) => list.find( ( q ) => s < q.end ) ?? list.at( - 1 );
	// (from one cave to the next by and by; but the temple's walls end where they end)
	const soft = ( s, f ) => { s = min( b - 0.01, max( a, s ) ); if ( s < stone ) return f( room( s ) ); let t = 0; for ( let i = - 4; i <= 4; i ++ ) t += f( room( min( b - 0.01, max( stone + 0.01, s + i * BLEND / 4 ) ) ) ); return t / 9; };
	const half = ( s, side ) => T.at( s ).wall + soft( s, ( q ) => ROOM[ q.look ][ side > 0 ? 1 : 0 ] ), high = ( s ) => soft( s, ( q ) => q.high ), at = {};
	const lev = ( s, u, h ) => { const o = T.at( s, at ), l = hypot( o.r[ 0 ], o.r[ 2 ] ); return [ o.x + o.r[ 0 ] / l * u, o.y + h, o.z + o.r[ 2 ] / l * u ]; };
	const tops = []; for ( let s = a + 2; s <= b - 2; s += EACH ) { const l = half( s, - 1 ), r = half( s, 1 ), [ x, y, z ] = lev( s, ( r - l ) / 2, 0 ); tops.push( { deep: min( s - a, b - s ) > ( l + r ) / 2 + 26, x, z, y: y + high( s ) + 13, R: ( l + r ) / 2 + 10 } ); }
	// (where the road goes in, and out: a cliff, and nothing of it before that)
	const gate = ( s, way ) => { const o = T.at( s ), l = hypot( o.f[ 0 ], o.f[ 2 ] ); return { x: o.x, z: o.z, f: [ o.f[ 0 ] / l * way, o.f[ 2 ] / l * way ] }; }, gates = [ gate( a, 1 ), gate( b, - 1 ) ];
	const open = ( x, z ) => { let k = 1; for ( const g of gates ) { const X = x - g.x, Z = z - g.z, on = X * g.f[ 0 ] + Z * g.f[ 1 ], off = abs( X * g.f[ 1 ] - Z * g.f[ 0 ] ); if ( on < 9 && on > - 170 && off < 130 ) k = min( k, max( ease( 3, 9, on ), ease( 62, 130, off ) ) ); } return k; };
	const box = tops.reduce( ( q, p ) => [ min( q[ 0 ], p.x - p.R ), max( q[ 1 ], p.x + p.R ), min( q[ 2 ], p.z - p.R ), max( q[ 3 ], p.z + p.R ) ], [ 1e9, - 1e9, 1e9, - 1e9 ] );
	const over = ( x, z, y ) => { if ( x < box[ 0 ] - FALL || x > box[ 1 ] + FALL || z < box[ 2 ] - FALL || z > box[ 3 ] + FALL ) return y; let most = y, sure = 0; for ( const p of tops ) { const d = hypot( p.x - x, p.z - z ); if ( d < p.R + FALL ) { most = max( most, y + ( p.y - y ) * ease( p.R + FALL, p.R, d ) ); if ( p.deep && d < p.R + 7 ) sure = max( sure, ease( p.R + 7, p.R - 1, d ) ); } } return most === y ? y : y + ( most - y ) * max( sure, open( x, z ) ); }; // (sure: right over a cave, however the cliffs lie)
	/** whatever else the land does there: never down into a cave */
	const keep = ( x, z, y ) => { if ( x < box[ 0 ] || x > box[ 1 ] || z < box[ 2 ] || z > box[ 3 ] ) return y; let most = y; const way = open( x, z ); for ( const p of tops ) { const d = hypot( p.x - x, p.z - z ); if ( d < p.R + 7 ) most = max( most, y + ( p.y - y ) * ease( p.R + 7, p.R - 1, d ) * ( p.deep ? 1 : way ) ); } return most; };
	/** in a doorway: where the cliff's own face would hang across the road */
	const door = ( x, z ) => gates.some( ( g ) => { const X = x - g.x, Z = z - g.z, on = X * g.f[ 0 ] + Z * g.f[ 1 ]; return on > - 7 && on < 16 && abs( X * g.f[ 1 ] - Z * g.f[ 0 ] ) < 27; } );
	const M = { a, b, stone, list, room, under: ( s ) => s >= a && s <= b, half, high, lev, over, keep, door, gates }; made.set( T, M ); return M;

}
