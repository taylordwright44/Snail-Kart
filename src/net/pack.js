// A kart's place, thirty times a second to every other, in the track's own measure (track.js), packed into a short piece of text.
//   pack( { d, u, h, a, vd, vu, vh, w, st, n, t, s, g, b, l, o } )   → '~…'     unpack( text )   → the same, or null if it's no such thing
//     d along, u across, h over; a: which way it points; vd, vu, vh: how fast along, across and up; w: sliding, m/s; st: steering;
//     e: more bits: 1 wings out, 2 dizzy, 4 a bubble, 8 gold, 16 slimed; k: its flips so far × 8 + the last one's kind (0 … 4)
//     n: which race; t: its clock; s: drifting (−1, 0, 1); g: on the ground; b: boosting; l: the drift's spark (0 … 3); o: out of play
// Several at once, whoever runs the race telling of its CPUs:  packs( [ [ which, p ], … ] )  → '=…'     unpacks( text )  → the same, less what's no such thing
const LONG = 27, clamp = ( v, m ) => Math.max( - m, Math.min( m, Math.round( v ) || 0 ) ), buf = new DataView( new ArrayBuffer( LONG ) );
export function pack( p ) {

	buf.setUint8( 0, ( p.s + 1 ) | ( p.g ? 4 : 0 ) | ( p.b ? 8 : 0 ) | p.l << 4 | ( p.o ? 64 : 0 ) );
	buf.setInt32( 1, clamp( p.d * 1000, 2147483647 ) ); buf.setInt32( 5, clamp( p.t * 1000, 2147483647 ) );
	[ p.u * 1000, p.h * 1000, p.a * 10000, p.vd * 100, p.vu * 100, p.w * 100 ].forEach( ( v, i ) => buf.setInt16( 9 + i * 2, clamp( v, 32767 ) ) );
	buf.setInt8( 21, clamp( p.st * 100, 127 ) ); buf.setInt8( 22, clamp( ( p.vh ?? 0 ) * 8, 127 ) ); buf.setUint16( 23, p.n & 65535 ); buf.setUint8( 25, p.e ?? 0 ); buf.setUint8( 26, ( p.k ?? 0 ) & 255 );
	let c = ''; for ( let k = 0; k < LONG; k ++ ) c += String.fromCharCode( buf.getUint8( k ) );
	return '~' + btoa( c );

}
export function unpack( text ) {

	let c; try { c = atob( text.slice( 1 ) ); } catch { return null; }
	if ( c.length !== LONG ) return null;
	const b = new DataView( new ArrayBuffer( LONG ) ); for ( let k = 0; k < LONG; k ++ ) b.setUint8( k, c.charCodeAt( k ) );
	const m = b.getUint8( 0 ), q = ( i, k ) => b.getInt16( 9 + i * 2 ) / k; if ( ( m & 3 ) === 3 ) return null;
	return { d: b.getInt32( 1 ) / 1000, t: b.getInt32( 5 ) / 1000, u: q( 0, 1000 ), h: q( 1, 1000 ), a: q( 2, 10000 ), vd: q( 3, 100 ), vu: q( 4, 100 ), vh: b.getInt8( 22 ) / 8, w: q( 5, 100 ), st: b.getInt8( 21 ) / 100, n: b.getUint16( 23 ), s: ( m & 3 ) - 1, g: m & 4 ? 1 : 0, b: m & 8 ? 1 : 0, l: m >> 4 & 3, o: m & 64 ? 1 : 0, e: b.getUint8( 25 ), k: b.getUint8( 26 ) };

}
const EACH = Math.ceil( LONG / 3 ) * 4;
export const packs = ( l ) => '=' + l.map( ( [ i, p ] ) => i.toString( 36 ) + pack( p ).slice( 1 ) ).join( '' );
export function unpacks( text ) {

	const l = []; for ( let q = 1; q + EACH < text.length + 0.5 && l.length < 36; q += EACH + 1 ) { const i = parseInt( text[ q ], 36 ), p = unpack( '~' + text.slice( q + 1, q + 1 + EACH ) ); if ( i >= 0 && p ) l.push( [ i, p ] ); }
	return l;

}
