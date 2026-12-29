// What stands in the jungle, from Monkey Roll's: a stepped pyramid with a monkey's face over its door, totem poles, ruins, columns,
// torches, a cliff for a waterfall, vines. Where it all goes, and what's only here: sights.js.
import * as THREE from 'three/webgpu';
import { mulberry32 } from './noise.js';

const { PI, abs, sin, cos } = Math;
const STONE = 0x9aa184, PALE = 0xb9bd9c, DARK = 0x6f785e, HOLE = 0x18211a, GREENS = [ 0x3f8f34, 0x66ad3c, 0x2f7a38 ];

/** what stands there; part( geometry, colour, own ): props.js's. Faces and doors to +z */
export const templeKinds = ( { part, lump, lit } ) => {

	const box = ( w, h, d, x, y, z, c ) => part( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c, 0 );
	const ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1, n = 12 ) => part( new THREE.SphereGeometry( r, n, Math.round( n * 0.7 ) ).scale( sx, sy, sz ).translate( x, y, z ), c, 0 );
	const moss = ( r, x, y, z, s = 4 ) => part( lump( r, s, 1 ).scale( 1, 0.4, 1 ).translate( x, y, z ), GREENS[ s % 2 ], 0 );
	const all = ( parts, f ) => parts.map( ( g ) => f( g ) );
	// a vine hanging from ( x, y, z ), its leaves by turns either side
	const vine = ( x, y, z, long, k = 1, c = 0 ) => [
		part( new THREE.CylinderGeometry( 0.07 * k, 0.045 * k, long, 4, 1, true ).translate( x, y - long / 2, z ), 0x4c7a2c, 0 ),
		...Array.from( { length: Math.max( 2, Math.round( long / ( 0.85 * k ) ) ) }, ( _, i, n = Math.max( 2, Math.round( long / ( 0.85 * k ) ) ) ) => part( new THREE.OctahedronGeometry( 0.34 * k ).scale( 0.8, 1.25, 0.35 ).rotateZ( i % 2 ? 0.7 : - 0.7 ).rotateY( i * 1.3 ).translate( x + ( i % 2 ? 0.2 : - 0.2 ) * k, y - long * ( i + 0.7 ) / n, z + 0.05 ), GREENS[ ( i + c ) % 3 ], 0 ) )
	];
	// a monkey's face, 1 m to the brow
	const monkey = ( a, b, eyes = null ) => [
		ball( 1, 0, 0, 0, a, 1, 0.95, 0.7 ), ...[ - 1, 1 ].flatMap( ( s ) => [
			ball( 0.4, s * 1.03, 0.12, 0, a, 1, 1, 0.45 ), ball( 0.25, s * 1.06, 0.12, 0.12, b, 1, 1, 0.45 ), ball( 0.45, s * 0.32, 0.2, 0.42, b, 1, 1, 0.6 ),
			eyes ? lit( new THREE.SphereGeometry( 0.17, 10, 7 ).translate( s * 0.32, 0.2, 0.62 ) ) : ball( 0.14, s * 0.32, 0.2, 0.64, 0x1a1420, 1, 1.2, 0.6 ),
			part( new THREE.BoxGeometry( 0.52, 0.15, 0.3 ).rotateZ( s * 0.16 ).translate( s * 0.33, 0.5, 0.6 ), a, 0 ), ball( 0.055, s * 0.1, - 0.2, 0.92, 0x2a2018 )
		] ), ball( 0.56, 0, - 0.38, 0.45, b, 1.15, 0.76, 0.85 ), part( new THREE.TorusGeometry( 0.34, 0.045, 5, 12, PI * 0.8 ).rotateZ( PI * 1.1 ).translate( 0, - 0.3, 0.9 ), 0x2a2018, 0 )
	];
	const toucan = () => [ ball( 1, 0, 0, 0, 0x22283a, 1, 0.95, 0.8 ), ball( 0.72, 0, - 0.2, 0.32, 0xffd23f, 1, 0.9, 0.8 ), part( new THREE.ConeGeometry( 0.42, 1.9, 8 ).scale( 0.75, 1, 1.1 ).rotateX( PI / 2 + 0.22 ).translate( 0, - 0.08, 1.55 ), 0xff7a1f, 0 ), ball( 0.17, 0, - 0.3, 2.42, 0x22283a ),
		...[ - 1, 1 ].flatMap( ( s ) => [ ball( 0.27, s * 0.48, 0.32, 0.6, 0x35c4e8, 1, 1, 0.6 ), ball( 0.13, s * 0.5, 0.33, 0.75, 0x10131c ), part( new THREE.BoxGeometry( 1.7, 0.7, 0.22 ).rotateZ( s * 0.3 ).translate( s * 1.55, 0.15, - 0.1 ), 0x2f7fe8, 0 ), part( new THREE.BoxGeometry( 1.3, 0.3, 0.26 ).rotateZ( s * 0.3 ).translate( s * 1.5, - 0.12, - 0.08 ), 0xffd23f, 0 ) ] ) ];
	const frog = () => [ ball( 1, 0, - 0.1, 0, 0x35b050, 1.08, 0.8, 0.8 ), part( new THREE.TorusGeometry( 0.6, 0.08, 5, 14, PI * 0.8 ).rotateZ( PI * 1.1 ).translate( 0, 0.05, 0.66 ), 0x174a2a, 0 ), ball( 0.5, 0, - 0.55, 0.35, 0xf2e37a, 1.3, 0.5, 0.8 ),
		...[ - 1, 1 ].flatMap( ( s ) => [ ball( 0.36, s * 0.52, 0.62, 0.25, 0x35b050 ), ball( 0.25, s * 0.52, 0.66, 0.42, 0xfff2c0 ), ball( 0.13, s * 0.52, 0.67, 0.62, 0x140f18 ) ] ) ];
	const band = ( y, c ) => part( new THREE.CylinderGeometry( 1.3, 1.3, 0.34, 10 ).translate( 0, y, 0 ), c, 0 );
	const pole = ( faces ) => [ part( new THREE.CylinderGeometry( 1.05, 1.15, 10, 10 ).translate( 0, 4.8, 0 ), 0x7a4a2b, 0 ), part( new THREE.CylinderGeometry( 1.7, 2, 0.9, 8 ).translate( 0, 0.3, 0 ), STONE, 0 ), moss( 0.9, 1.3, 0.7, 0.6 ),
		...faces.flatMap( ( f, i ) => all( f, ( g ) => g.scale( 1.32, 1.32, 1.32 ).translate( 0, 2.2 + i * 2.9, 0.35 ) ) ), band( 0.85, 0xffc53d ), band( 3.65, 0x21b8a6 ), band( 6.55, 0xffc53d ), band( 9.5, 0xe8362f ),
		...[ - 0.9, - 0.45, 0, 0.45, 0.9 ].map( ( a, i ) => part( new THREE.ConeGeometry( 0.36, 1.9, 4 ).scale( 1, 1, 0.4 ).translate( 0, 1.25, 0 ).rotateZ( a ).translate( 0, 9.5, 0 ), [ 0xe8362f, 0xffc53d, 0x21b8a6 ][ i % 3 ], 0 ) ), ...vine( 1.2, 9.4, 0.3, 4.2, 0.8 ), ...vine( - 1.25, 6.5, - 0.2, 3.4, 0.8, 1 ) ];
	const drum = ( x, z, n, r = 0.8 ) => [ box( 2.3, 0.5, 2.3, x, 0.2, z, DARK ), ...Array.from( { length: n }, ( _, i ) => part( new THREE.CylinderGeometry( r, r * 1.04, 1.4, 10 ).rotateY( i ).translate( x + 0.06 * sin( i * 5 ), 1.1 + i * 1.42, z + 0.06 * cos( i * 7 ) ), i % 2 ? PALE : STONE, 0 ) ) ];

	return {
		temple: () => {

			const T = 5, H = 3.5, half = ( i ) => 15 - i * 2.35, out = [], r = mulberry32( 9 );
			for ( let i = 0; i < T; i ++ ) { // (steps, each with a lip, moss along it, and vines over)

				const w = half( i ), y = i * H; out.push( box( w * 2, H, w * 2, 0, y + H / 2 - 0.4, 0, i % 2 ? STONE : 0x8b9377 ), box( w * 2 + 0.7, 0.55, w * 2 + 0.7, 0, y + H - 0.45, 0, PALE ) );
				for ( let k = 0; k < 9; k ++ ) { const a = ( r() * 2 - 1 ) * w, s = k % 3 ? 1 : - 1, side = k % 2; if ( ! side && s > 0 && abs( a ) < 4.6 ) continue; out.push( moss( 0.9 + 0.9 * r(), side ? s * w : a, y + H - 0.1, side ? a : s * w, 2 + k ) ); if ( k % 3 ) out.push( ...vine( side ? s * ( w + 0.45 ) : a, y + H - 0.2, side ? a : s * ( w + 0.45 ), 2 + 1.6 * r(), 1.3, k ) ); }
				for ( const s of [ - 1, 1 ] ) for ( const x of [ 0.5, 0.78 ] ) out.push( box( 1.5, 1.4, 0.2, s * w * x + s * 1.2, y + H * 0.42, w + 0.03, DARK ) );

			}
			// (the stair up the front)
			const top = T * H - 0.4, n = 20, z0 = half( 0 ) + 5, z1 = half( T - 1 ) - 0.5;
			for ( let k = 0; k < n; k ++ ) { const h = ( k + 1 ) / n * top, z = z0 + ( z1 - z0 ) * k / n; out.push( box( 5.6, h, ( z0 - z1 ) / n + 0.02, 0, h / 2 - 0.2, z, k % 2 ? PALE : 0xa9ae8e ) ); for ( const s of [ - 1, 1 ] ) out.push( box( 0.9, h + 0.8, ( z0 - z1 ) / n + 0.02, s * 3.2, h / 2 - 0.2, z, STONE ) ); }
			// (the shrine, its door the way in under the face)
			out.push( box( 9.4, 7.6, 7.4, 0, top + 3.8, - 1.4, STONE ), box( 11, 0.9, 9, 0, top + 7.9, - 1.4, PALE ), box( 8.4, 1.5, 6.6, 0, top + 9, - 1.4, 0x8b9377 ), box( 6, 1.3, 4.4, 0, top + 10.3, - 1.4, PALE ), box( 3.6, 3.4, 0.3, 0, top + 1.6, 2.4, HOLE ), box( 0.7, 3.7, 0.8, - 2.1, top + 1.8, 2.5, PALE ), box( 0.7, 3.7, 0.8, 2.1, top + 1.8, 2.5, PALE ) );
			out.push( ...all( monkey( STONE, 0xd2d3b0, true ), ( g ) => g.scale( 3.5, 3.5, 3.1 ).translate( 0, top + 6.9, 2.3 ) ), ...[ - 1, 0, 1 ].map( ( k ) => part( new THREE.ConeGeometry( 0.9, 3.4, 4 ).translate( k * 1.9, top + 12.2 - abs( k ) * 0.5, - 1.4 ), k ? 0xe0a63a : 0xffc53d, 0 ) ) );
			for ( const [ x, l ] of [ [ - 4.9, 4.6 ], [ 5, 5.4 ], [ - 5.3, 3 ], [ 4.4, 2.6 ] ] ) out.push( ...vine( x, top + 7.6, 3.1, l, 1.4 ) );
			out.push( moss( 1.8, - 3.6, top + 8.5, 2, 5 ), moss( 1.5, 4, top + 8.5, 1.6, 8 ), moss( 1.6, 2, top + 11, - 2, 3 ) );
			return out;

		},
		totem: () => pole( [ frog(), toucan(), monkey( 0xa8582c, 0xf6d9a0 ) ] ),
		totem2: () => pole( [ monkey( 0x2f7fe8, 0xffe3ab ), frog(), toucan() ] ),
		column: () => [ ...drum( 0, 0, 4 ), moss( 0.9, 0.2, 6.2, 0, 6 ), ...vine( 0.75, 6, 0.4, 3.6 ), ...vine( - 0.7, 5.9, 0.5, 2.4, 1, 1 ) ],
		stump: () => [ ...drum( 0, 0, 2 ), moss( 0.8, 0, 3.4, 0, 3 ), part( new THREE.CylinderGeometry( 0.8, 0.8, 2.9, 10 ).rotateZ( PI / 2 ).rotateY( 0.5 ).translate( 2.9, 0.55, 0.8 ), PALE, 0 ), moss( 0.7, 2.9, 1.3, 0.8, 5 ) ],
		ruin: () => [ ...drum( - 3.4, 0, 4, 1 ), ...drum( 3.4, 0, 4, 1 ), box( 5.6, 1.3, 2.2, - 1.9, 7.2, 0, PALE ), part( new THREE.BoxGeometry( 2.6, 1.3, 2.2 ).rotateZ( - 0.24 ).translate( 3.1, 7.1, 0 ), STONE, 0 ), box( 1.8, 1, 1.6, 0.6, 0.4, 2.4, STONE ), moss( 1.3, - 3, 7.9, 0, 7 ), moss( 1, 3, 7.8, 0.2, 4 ), ...[ [ - 4, 3.4 ], [ - 2.4, 2.4 ], [ - 1.1, 3.6 ], [ 0.4, 2 ], [ 3.2, 3 ] ].flatMap( ( [ x, l ], i ) => vine( x, 6.7, i % 2 ? 1.15 : - 1.15, l, 1.1, i ) ) ],
		head: () => [ ...all( monkey( STONE, 0xc3c7a4 ), ( g ) => g.scale( 3, 3, 3 ).rotateZ( 0.42 ).rotateX( - 0.3 ).translate( 0, 1.7, 0 ) ), moss( 1.8, - 0.9, 4.3, - 0.3, 6 ), moss( 1.3, 1.6, 0.4, 1.7, 9 ), ...vine( - 1.6, 4.2, 1.5, 2.8, 1.2 ), ...vine( - 0.2, 4.5, 1.7, 1.6, 1.2, 2 ) ],
		// (rocks the water comes over: +z)
		cliff: () => [ [ 0, 5, - 4, 8, 21 ], [ - 7.5, 3, - 2, 6, 4 ], [ 7.5, 3, - 2, 6, 6 ], [ - 5, 10, - 4, 5.6, 13 ], [ 5.2, 10, - 4, 5.6, 15 ], [ 0, 11.5, - 7, 5, 17 ], [ - 11.5, 0.5, 0, 4, 8 ], [ 11.5, 0.5, 0, 4, 9 ] ].map( ( [ x, y, z, R, s ], k ) => part( lump( R, s, 1 ).scale( 1, 1, 0.8 ).translate( x, y, z ), k % 2 ? 0x7d8768 : 0x6a7459, 0 ) )
			.concat( [ [ - 5, 15.6, - 4, 4 ], [ 5.2, 15.6, - 4, 5 ], [ - 9, 8.4, - 1.6, 6 ], [ 9, 8.4, - 1.6, 7 ], [ - 11.5, 4.2, 0, 3 ], [ 11.5, 4.2, 0, 2 ] ].map( ( [ x, y, z, s ] ) => moss( 3.4, x, y, z, s ) ), [ [ - 3.6, 13.4, 5 ], [ - 5.4, 13, 6.5 ], [ 3.8, 13.4, 4.4 ], [ 5.8, 12.8, 6 ], [ - 8.6, 7.4, 4 ], [ 8.8, 7.4, 4.5 ] ].flatMap( ( [ x, y, l ], i ) => vine( x, y, 2.6 - abs( x ) * 0.02, l, 1.5, i ) ), [ [ - 3.4, 1.6, 2 ], [ 3.3, 1.4, 3 ], [ 0.4, 1, 5 ] ].map( ( [ x, R, s ] ) => part( lump( R, s, 1 ).scale( 1, 0.6, 1 ).translate( x, 0, 6.2 ), 0x7d8768, 0 ) ) ),
		torch: () => [ part( new THREE.CylinderGeometry( 0.16, 0.24, 4, 6 ).translate( 0, 1.9, 0 ), 0x5f3d22, 0 ), part( new THREE.CylinderGeometry( 0.62, 0.3, 0.7, 8 ).translate( 0, 4.1, 0 ), DARK, 0 ), part( new THREE.TorusGeometry( 0.6, 0.09, 5, 10 ).rotateX( PI / 2 ).translate( 0, 4.42, 0 ), 0xffc53d, 0 ) ],
		// (big bright flowers in a bush of leaves)
		blossom: () => [ ...[ 0, 1.26, 2.5, 3.8, 5 ].map( ( a, i ) => part( new THREE.ConeGeometry( 0.5, 2, 4 ).scale( 1, 1, 0.25 ).translate( 0, 0.9, 0 ).rotateX( 1.05 ).rotateY( a ), GREENS[ i % 3 ], 0 ) ), ...[ [ 0, 1.9, 0, 0.3, 0.2 ], [ 0.85, 1.35, 0.4, 0.5, 1.5 ], [ - 0.7, 1.2, 0.55, 0.6, - 0.9 ] ].flatMap( ( [ x, y, z, tip, a ] ) => [ part( new THREE.CylinderGeometry( 0.05, 0.07, y, 4 ).translate( x, y / 2, z ), 0x3f8f34, 0 ), ...all( [ ...[ 0, 1, 2, 3, 4 ].map( ( k ) => part( new THREE.SphereGeometry( 0.34, 7, 5 ).scale( 0.75, 0.22, 1.2 ).rotateX( - 0.35 ).translate( 0, 0.1, 0.42 ).rotateY( k * PI * 0.4 ), 0xffffff, 1 ) ), part( new THREE.ConeGeometry( 0.09, 0.6, 5 ).translate( 0, 0.35, 0 ), 0xffd23f, 0 ) ], ( g ) => g.rotateX( tip ).rotateY( a ).translate( x, y, z ) ) ] ) ],
		hung: ( crown ) => [ ...crown, ...[ [ 3.4, 9.9, 1.6, 5 ], [ - 1.6, 9.7, 3.3, 6.2 ], [ - 3.3, 8.7, - 2.4, 4 ], [ 1.2, 9.5, - 3.4, 5.4 ], [ 4.2, 8.3, 1.2, 3.6 ] ].flatMap( ( [ x, y, z, l ], i ) => vine( x, y, z, l, 1.35, i ) ) ],
		vine, monkey
	};

};
