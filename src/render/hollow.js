// What stands in the mushrooms' hollow, from Monkey Roll's: painted as props.js's are, but where 'own' is over 1 it glows.
import * as THREE from 'three/webgpu';
const { PI } = Math;

/** part( geometry, colour, own ), lump, lit: props.js's */
export const hollowKinds = ( { part, lump, lit } ) => {

	const box = ( w, h, d, x, y, z, c ) => part( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c, 0 ), ball = ( r, x, y, z, c, own = 0, sx = 1, sy = 1, sz = 1 ) => part( new THREE.SphereGeometry( r, 12, 8 ).scale( sx, sy, sz ).translate( x, y, z ), c, own );
	const cap = ( R, y, tall = 0.72, n = 24 ) => part( new THREE.SphereGeometry( R, n, 9, 0, PI * 2, 0, PI / 2 ).scale( 1, tall, 1 ).translate( 0, y, 0 ), 0x000000, 1.1 );
	const spots = ( R, y, tall, list, k = 0xffffff ) => list.map( ( [ a, t, r ] ) => part( new THREE.SphereGeometry( r, 9, 5 ).scale( 1, 0.3, 1 ).rotateX( t ).rotateY( a ).translate( Math.sin( a ) * Math.sin( t ) * R, y + Math.cos( t ) * R * tall, Math.cos( a ) * Math.sin( t ) * R ), k, 0 ) );
	return {
		// (tall as a tower: gills lit from inside, a frill round its stalk)
		giant: () => [ part( new THREE.CylinderGeometry( 1.5, 3.1, 25, 14, 4 ).translate( 0, 11.5, 0 ), 0xb9a8c8, 0 ), part( new THREE.ConeGeometry( 3.4, 2, 16, 1, true ).translate( 0, 19, 0 ), 0xe9dcf0, 0 ), cap( 11, 23, 0.62, 30 ),
			...Array.from( { length: 30 }, ( _, k ) => part( new THREE.BoxGeometry( 0.34, 1.5, 9 ).translate( 0, 22.5, 6 ).rotateY( k * PI / 15 ), 0x000000, k % 2 ? 1.5 : 2.3 ) ), part( new THREE.ConeGeometry( 10.9, 2, 30, 1, true ).rotateX( PI ).translate( 0, 22.3, 0 ), 0x000000, 0.9 ),
			...spots( 11, 23, 0.62, [ [ 0.3, 0.25, 2.1 ], ...[ 0, 1, 2, 3, 4 ].map( ( i ) => [ i * 1.257 + 0.4, 0.8, 1.6 ] ), ...[ 0, 1, 2, 3, 4, 5, 6 ].map( ( i ) => [ i * 0.898, 1.25, 1.1 ] ) ], 0xe6f6ff ) ],
		// (an old tree, its crown out of sight; shelves of fungus up it)
		trunk: () => [ part( new THREE.CylinderGeometry( 3.4, 5.2, 70, 12, 6 ).translate( 0, 33, 0 ), 0x2c2a3c, 0 ), ...[ 0, 1, 2, 3, 4, 5 ].map( ( k ) => part( new THREE.ConeGeometry( 2.6, 13, 6 ).rotateX( 0.42 ).translate( 0, 4, 5 ).rotateY( k * 1.047 + 0.3 ), 0x29283a, 0 ) ), ...[ [ 16, 0, 66, 0, 3 ], [ 12, 9, 60, 3, 5 ], [ 12, - 8, 61, - 5, 9 ] ].map( ( [ r, x, y, z, s ] ) => part( lump( r, s ).scale( 1, 0.5, 1 ).translate( x, y, z ), 0x163c40, 0 ) ),
			...Array.from( { length: 9 }, ( _, k ) => { const a = k * 1.9; return part( new THREE.CylinderGeometry( 2, 1.5, 0.5, 12 ).translate( 0, 9 + k * 3.4, 4.3 ).rotateY( a ), 0x000000, 1.7 ); } ) ],
		// (somebody lives in it; its door to +z)
		house: () => [ part( new THREE.CylinderGeometry( 1.7, 2.3, 4.2, 16 ).translate( 0, 1.8, 0 ), 0xf0dfc4, 0 ), cap( 3.7, 3.7, 0.8 ), part( new THREE.ConeGeometry( 3.7, 0.8, 24, 1, true ).rotateX( PI ).translate( 0, 3.3, 0 ), 0x000000, 1.5 ), ...spots( 3.7, 3.7, 0.8, [ [ 0.2, 0.2, 0.8 ], ...[ 0, 1, 2, 3, 4 ].map( ( i ) => [ i * 1.257 + 0.5, 0.95, 0.62 ] ) ], 0xfff4e0 ),
			part( new THREE.CylinderGeometry( 0.72, 0.72, 0.3, 14 ).rotateX( PI / 2 ).translate( 0, 1.55, 2 ), 0x6a3f2a, 0 ), box( 1.44, 1.7, 0.3, 0, 0.75, 2.05, 0x6a3f2a ), ball( 0.09, 0.45, 1, 2.26, 0xffd76a ), lit( new THREE.CircleGeometry( 0.26, 12 ).translate( 0, 1.75, 2.24 ) ),
			...[ - 1, 1 ].flatMap( ( s ) => [ lit( new THREE.CylinderGeometry( 0.42, 0.42, 0.2, 14 ).rotateX( PI / 2 ).translate( 0, 2.3, 1.92 ).rotateY( s * 0.85 ) ), part( new THREE.TorusGeometry( 0.45, 0.09, 6, 16 ).translate( 0, 2.3, 2.02 ).rotateY( s * 0.85 ), 0x6a3f2a, 0 ) ] ), box( 0.6, 1.7, 0.6, 1.7, 6.2, - 0.6, 0x9a7a6a ), box( 0.8, 0.24, 0.8, 1.7, 7, - 0.6, 0x6a5048 ),
			...[ 0, 1, 2 ].map( ( k ) => part( new THREE.CylinderGeometry( 0.62 - k * 0.05, 0.7, 0.16, 9 ).translate( k % 2 ? 0.25 : - 0.15, 0.1, 3 + k * 1.3 ), 0x8e8aa0, 0 ) ) ],
		lantern: () => [ part( new THREE.CylinderGeometry( 0.09, 0.14, 3.4, 6 ).translate( 0, 1.6, 0 ), 0x4a3a44, 0 ), part( new THREE.TorusGeometry( 0.5, 0.07, 6, 12, PI ).translate( 0.5, 3.25, 0 ), 0x4a3a44, 0 ), lit( new THREE.SphereGeometry( 0.34, 10, 8 ).scale( 1, 1.2, 1 ).translate( 1, 2.65, 0 ) ), part( new THREE.ConeGeometry( 0.44, 0.34, 8 ).translate( 1, 3.15, 0 ), 0x4a3a44, 0 ), part( new THREE.CylinderGeometry( 0.2, 0.26, 0.14, 8 ).translate( 1, 2.2, 0 ), 0x4a3a44, 0 ) ],
		// (its shell the light it carries)
		snail: () => [ ball( 0.5, 0, 0.35, 0.25, 0xd9c79a, 0, 0.7, 0.55, 2 ), ball( 0.34, 0, 0.75, 1.1, 0xe6d6ac ), ...[ - 1, 1 ].flatMap( ( s ) => [ part( new THREE.CylinderGeometry( 0.035, 0.05, 0.6, 5 ).rotateZ( - s * 0.35 ).translate( s * 0.2, 1.25, 1.15 ), 0xe6d6ac, 0 ), ball( 0.09, s * 0.31, 1.55, 1.15, 0x1a1420 ) ] ), ...[ [ 0.78, 0, 0.95, - 0.2, 1.3 ], [ 0.55, 0.3, 1, - 0.15, 1.7 ], [ 0.32, 0.55, 1.03, - 0.1, 2.2 ] ].map( ( [ r, x, y, z, k ] ) => ball( r, x, y, z, 0x000000, k, 0.62 ) ), ...[ [ 0.78, 0, 0.95, - 0.2 ] ].map( ( [ r, , y, z ] ) => ball( r * 0.8, - 0.25, y, z, 0x000000, 1.5, 0.7 ) ) ],
		frog: () => [ ball( 0.55, 0, 0.45, 0, 0x4fb84a, 0, 1, 0.8, 1.15 ), ball( 0.42, 0, 0.42, 0.3, 0xd9f0a0, 0, 0.9, 0.7, 0.95 ), ...[ - 1, 1 ].flatMap( ( s ) => [ ball( 0.2, s * 0.27, 0.92, 0.32, 0x5cc855 ), ball( 0.12, s * 0.29, 0.97, 0.45, 0xfff6c8 ), ball( 0.06, s * 0.3, 0.98, 0.55, 0x140f18 ), ball( 0.3, s * 0.5, 0.25, - 0.25, 0x429e40, 0, 0.7, 0.75, 1.3 ), ball( 0.16, s * 0.42, 0.08, 0.6, 0x429e40, 0, 1, 0.5, 1.4 ) ] ) ],
		stone: () => [ part( lump( 1.25, 5, 1 ).scale( 1, 0.42, 1 ), 0x77809a, 0 ), part( lump( 0.8, 8, 1 ).scale( 1, 0.2, 1 ).translate( 0.1, 0.42, 0 ), 0x4f9a72, 0 ) ],
	};

};
