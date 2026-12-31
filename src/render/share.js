// Fewer buffers: each one made costs the graphics card's side of the browser about half a millisecond, and a track has thousands of shapes.
//   shared( g )   → a shape of its own that uses g's points: for what's drawn in many patches, each with something more to it
//   packed( g )   → g, all its points' numbers in one buffer instead of one for each kind (not for what's changed later)
import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute } from 'three/webgpu';
export const shared = ( g ) => { const o = new BufferGeometry(); for ( const [ n, a ] of Object.entries( g.attributes ) ) o.setAttribute( n, a ); if ( g.index ) o.setIndex( g.index ); return o; };
export const packed = ( g ) => {

	const l = Object.entries( g.attributes ), wide = l.reduce( ( n, [ , a ] ) => n + a.itemSize, 0 ), count = l[ 0 ][ 1 ].count, all = new Float32Array( wide * count ), one = new InterleavedBuffer( all, wide ); let at = 0;
	for ( const [ n, a ] of l ) { const k = a.itemSize, from = a.array; for ( let i = 0; i < count; i ++ ) for ( let c = 0; c < k; c ++ ) all[ i * wide + at + c ] = from[ i * k + c ]; g.setAttribute( n, new InterleavedBufferAttribute( one, k, at ) ); at += k; }
	return g;

};
