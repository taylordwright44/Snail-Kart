// What's alive and in the way: modelled here, each facing + z, its feet at y 0, and jointed. A limb is turned about its joint as it's drawn
// (one mesh each, so a herd costs no more than it did): legs by how far it's walked, wings and tails by the time.
//   beast( 'sheep' ) → geometry (made once)      BEASTS: which there are      alive( o ) → a material for them
//   mesh.userData.gait: how far into its stride, rad      mesh.userData.seed: so no two flap alike
//   devilHead( { eyes } ), batWing( d ), rope, paint, orb, limb, merge: for bigger ones (hell-view.js, eye-view.js)
import * as THREE from 'three/webgpu';
import { attribute, mix, positionGeometry, step, uniform, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BITS } from './props.js';
import { U, toon } from './shade.js';

const { PI, sin, cos, exp, max, min, abs, hypot, ceil } = Math;
/** k over 1: it glows */
export const paint = ( g, c, k = 1 ) => { const p = g.index ? g.toNonIndexed() : g; for ( const n of Object.keys( p.attributes ) ) if ( n !== 'position' && n !== 'normal' ) p.deleteAttribute( n ); const n = p.attributes.position.count, q = new THREE.Color( c ).multiplyScalar( k ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) q.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
export const orb = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1, tilt = 0, k = 1 ) => paint( new THREE.SphereGeometry( r, 18, 13 ).scale( sx, sy, sz ).rotateZ( tilt ).translate( x, y, z ), c, k );
/** a tube through points, as thick at each as it's said to be; ribs: rings round it, as on a horn */
export const rope = ( P, R, c, { n = P.length * 4, m = 9, ribs = 0, flat = 1, k = 1 } = {} ) => {

	const curve = new THREE.CatmullRomCurve3( P.map( ( p ) => new THREE.Vector3( ...p ) ) ), F = curve.computeFrenetFrames( n, false ), pos = [], nor = [], idx = [], v = new THREE.Vector3(), q = new THREE.Vector3(), last = R.length - 1;
	for ( let i = 0; i <= n; i ++ ) { const t = i / n, x = t * last, j = min( last - 1, Math.floor( x ) ), r = ( R[ j ] + ( R[ j + 1 ] - R[ j ] ) * ( x - j ) ) * ( ribs ? 1 + 0.13 * abs( sin( t * ribs * PI ) ) : 1 ); curve.getPoint( t, v ); for ( let s = 0; s <= m; s ++ ) { const a = s / m * PI * 2; q.copy( F.normals[ i ] ).multiplyScalar( cos( a ) ).addScaledVector( F.binormals[ i ], sin( a ) * flat ); pos.push( v.x + q.x * r, v.y + q.y * r, v.z + q.z * r ); nor.push( q.x, q.y, q.z ); if ( i && s ) { const b = i * ( m + 1 ) + s, d = b - m - 1; idx.push( d - 1, d, b - 1, b - 1, d, b ); } } }
	// (its ends, closed)
	for ( const e of [ 0, n ] ) { curve.getPoint( e / n, v ); q.copy( F.tangents[ e ] ).multiplyScalar( e ? 1 : - 1 ); const o = pos.length / 3; pos.push( v.x, v.y, v.z ); nor.push( q.x, q.y, q.z ); for ( let s = 0; s < m; s ++ ) { const b = e * ( m + 1 ) + s; idx.push( ...( e ? [ b, b + 1, o ] : [ b + 1, b, o ] ) ); } }
	const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( nor, 3 ) ); g.setIndex( idx ); return paint( g, c, k );

};
const AXIS = { x: 0, y: 1, z: 2 };
/** these turn about p: axis, amp (rad), phase; rate: so many rad a second (none: by its stride); lag: how much later the further out, so it bends; once: 'up', only ever the one way */
export const limb = ( l, p, { axis = 'x', amp = 0.6, phase = 0, rate = 0, lag = 0, once = false } = {} ) => l.map( ( g ) => { const n = g.attributes.position.count, a = new Float32Array( n * 4 ), b = new Float32Array( n * 4 ); for ( let i = 0; i < n; i ++ ) { a.set( [ ...p, lag ], i * 4 ); b.set( [ AXIS[ axis ], amp, phase, once ? - 1 : rate ], i * 4 ); } g.setAttribute( 'joint', new THREE.BufferAttribute( a, 4 ) ); g.setAttribute( 'sweep', new THREE.BufferAttribute( b, 4 ) ); return g; } );
export const merge = ( l ) => mergeGeometries( l.flat( 9 ).map( ( g ) => { if ( ! g.attributes.joint ) limb( [ g ], [ 0, 0, 0 ], { amp: 0 } ); return g; } ) );
const pairs = ( f ) => [ - 1, 1 ].map( f );

// ---- a wing: a long arm, three fingers, skin from one to the next. d: which side
export const batWing = ( d, { skin = 0x8a1a30, bone = 0x3e0c16, amp = 0.55, rate = 11, lag = 0.35, at = [ 0.2, 2.1, - 0.28 ], size = 1 } = {} ) => {

	const on = ( [ x, y, z ] ) => [ at[ 0 ] * d + x * d * size, at[ 1 ] + y * size, at[ 2 ] + z * size ], S = [ 0, 0, 0 ], W = [ 0.95, 0.95, - 0.2 ], tips = [ [ 2.5, 0.72, - 0.5 ], [ 2.15, - 0.25, - 0.55 ], [ 1.3, - 0.72, - 0.5 ], [ 0.25, - 0.85, - 0.12 ] ], between = [ [ 1.95, 0.22, - 0.47 ], [ 1.5, - 0.22, - 0.48 ], [ 0.75, - 0.45, - 0.3 ] ], P = [], tri = ( ...l ) => { for ( const p of l ) P.push( ...on( p ) ); };
	// (each panel sags a little: split down its middle)
	const sag = ( a, b, c ) => { const m = [ 0, 1, 2 ].map( ( i ) => ( a[ i ] + b[ i ] + c[ i ] ) / 3 ); m[ 2 ] -= 0.13; tri( a, b, m ); tri( b, c, m ); tri( c, a, m ); };
	sag( S, W, tips[ 3 ] ); between.forEach( ( m, i ) => { sag( W, tips[ i ], m ); sag( W, m, tips[ i + 1 ] ); } );
	const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.computeVertexNormals();
	const bones = [ rope( [ S, [ 0.5, 0.62, - 0.02 ], W ].map( on ), [ 0.13, 0.085, 0.09 ].map( ( r ) => r * size ), bone ), ...tips.slice( 0, 3 ).map( ( t, i ) => rope( [ W, [ ( W[ 0 ] + t[ 0 ] ) / 2 + 0.08, ( W[ 1 ] + t[ 1 ] ) / 2 + 0.14, ( W[ 2 ] + t[ 2 ] ) / 2 ], t ].map( on ), [ 0.07, 0.05, 0.012 ].map( ( r ) => r * size ), bone, { m: 6 } ) ), rope( [ W, [ 0.98, 1.2, - 0.1 ], [ 1.12, 1.36, 0.04 ] ].map( on ), [ 0.07, 0.05, 0.005 ].map( ( r ) => r * size ), 0xffe6c0, { m: 6 } ) ];
	return limb( [ paint( g, skin ), ...bones ], on( S ), { axis: 'z', amp: amp * d, rate, lag: lag / size } );

};

// ---- a devil's head, 1 m to its middle from anywhere: a skull with a brow, cheeks and a jaw, and all else laid on that, so nothing floats
const bump = ( a, e, a0, e0, wa, we ) => exp( - ( ( ( a - a0 ) / wa ) ** 2 ) - ( ( e - e0 ) / we ) ** 2 );
export const onDevil = ( a, e, out = 0 ) => {

	const x = sin( a ) * cos( e ), y = sin( e ), z = cos( a ) * cos( e ), m = abs( a );
	const r = 1 / hypot( x / 0.9, y / 1.02, z / 0.92 ) + 0.1 * bump( m, e, 0.85, - 0.08, 0.34, 0.26 ) + 0.13 * bump( m, e, 0.42, 0.44, 0.4, 0.15 ) + 0.07 * bump( a, e, 0, 0.36, 0.25, 0.2 ) - 0.11 * bump( m, e, 0.43, 0.15, 0.24, 0.16 ) + 0.07 * bump( a, e, 0, - 0.42, 0.7, 0.3 ) + 0.24 * bump( a, e, 0, - 1.02, 0.55, 0.3 ) + out;
	const jaw = 1 - 0.24 * max( 0, min( 1, ( - 0.1 - y ) / 0.7 ) ); return [ x * r * jaw, y * r, z * r ];

};
export function devilHead( { skin = 0xd9281c, dark = 0x7a0f12, eyes = true, detail = 1 } = {} ) {

	const grid = ( na, ne, f, c, k = 1 ) => { const P = [], I = []; for ( let j = 0; j <= ne; j ++ ) for ( let i = 0; i <= na; i ++ ) { P.push( ...f( i / na, j / ne ) ); if ( i && j ) { const q = j * ( na + 1 ) + i, u = q - na - 1; I.push( u - 1, u, q - 1, q - 1, u, q ); } } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setIndex( I ); g.computeVertexNormals(); return paint( g, c, k ); };
	const l = [ grid( ceil( 44 * detail ), ceil( 30 * detail ), ( i, j ) => onDevil( ( i * 2 - 1 ) * PI, ( j - 0.5 ) * PI * 0.999 ), skin ) ];
	// (the grin: its upper edge and its lower, laid on the face; dark between; teeth rooted in each, those below between those above)
	const A = 0.74, hi = ( t ) => - 0.34 + 0.27 * t * t, lo = ( t ) => hi( t ) - 0.37 * ( 1 - abs( t ) ** 2.4 ), P = ( t, e, out ) => onDevil( t * A, e, out );
	l.push( grid( 26, 5, ( i, j ) => { const t = i * 2 - 1; return P( t, lo( t ) + ( hi( t ) - lo( t ) ) * j, 0.012 ); }, 0x24060a ) );
	const tooth = ( t0, t1, edge, other, long, out ) => { const m = ( t0 + t1 ) / 2, up = edge === hi ? 0.035 : - 0.035, a = P( t0, edge( t0 ) + up, 0.02 ), b = P( t1, edge( t1 ) + up, 0.02 ), c = P( m, edge( m ) + up, 0.075 + out ), q = P( m, edge( m ) + ( other( m ) - edge( m ) ) * long, 0.055 + out ), g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( edge === hi ? [ ...a, ...q, ...c, ...c, ...q, ...b ] : [ ...a, ...c, ...q, ...c, ...b, ...q ], 3 ) ); g.computeVertexNormals(); return paint( g, 0xfff0cf ); };
	const N = 10, w = 1.72 / N; for ( let i = 0; i < N; i ++ ) { const t = - 0.86 + i * w, fang = i === 2 || i === N - 3; l.push( tooth( t, t + w, hi, lo, fang ? 0.96 : 0.56 + 0.05 * ( i % 2 ), fang ? 0.03 : 0 ) ); if ( i < N - 1 && i > 0 && i < N - 2 ) l.push( tooth( t + w / 2, t + w * 1.5, lo, hi, 0.46, - 0.015 ) ); }
	for ( const e of [ hi, lo ] ) l.push( rope( Array.from( { length: 13 }, ( _, i ) => { const t = i / 6 - 1; return P( t, e( t ), 0.02 ); } ), [ 0.02, 0.05, 0.055, 0.05, 0.02 ], dark, { n: 26, m: 7 } ) );
	pairs( ( d ) => l.push( rope( [ P( d * 0.98, hi( 1 ), 0.02 ), onDevil( d * 0.86, 0.02, 0.03 ), onDevil( d * 0.8, 0.12, 0.01 ) ], [ 0.03, 0.04, 0.005 ], dark, { m: 6 } ) ) ); // (its cheeks, creased by that)
	// (a hooked nose)
	const b0 = onDevil( 0, 0.3 ), b1 = onDevil( 0, - 0.02 ); l.push( rope( [ b0, [ 0, 0.13, b1[ 2 ] + 0.1 ], [ 0, - 0.02, b1[ 2 ] + 0.3 ], [ 0, - 0.17, b1[ 2 ] + 0.27 ] ], [ 0.07, 0.1, 0.13, 0.04 ], skin, { m: 12 } ) ); pairs( ( d ) => l.push( orb( 0.085, d * 0.11, - 0.08, b1[ 2 ] + 0.1, skin, 1, 0.85, 1.15 ), orb( 0.035, d * 0.11, - 0.12, b1[ 2 ] + 0.18, 0x24060a ) ) );
	// (brows, down hard to the middle; horns; ears; a beard to a point)
	pairs( ( d ) => {

		l.push( rope( [ onDevil( d * 0.07, 0.17, 0.09 ), onDevil( d * 0.3, 0.32, 0.1 ), onDevil( d * 0.58, 0.49, 0.07 ), onDevil( d * 0.86, 0.56, 0.02 ) ], [ 0.07, 0.11, 0.09, 0.01 ], 0x1e080c, { m: 8 } ) );
		const h = onDevil( d * 0.62, 0.86, - 0.06 ); l.push( rope( [ h, [ h[ 0 ] + d * 0.38, h[ 1 ] + 0.34, h[ 2 ] + 0.1 ], [ h[ 0 ] + d * 0.62, h[ 1 ] + 0.86, h[ 2 ] + 0.05 ], [ h[ 0 ] + d * 0.34, h[ 1 ] + 1.36, h[ 2 ] + 0.16 ] ], [ 0.26, 0.22, 0.14, 0.005 ], 0xf2dcb0, { ribs: 9, n: 30, m: 12 } ) );
		const r = onDevil( d * 1.5, 0.06, - 0.05 ); l.push( rope( [ r, [ r[ 0 ] + d * 0.3, r[ 1 ] + 0.16, r[ 2 ] - 0.1 ], [ r[ 0 ] + d * 0.78, r[ 1 ] + 0.5, r[ 2 ] - 0.3 ] ], [ 0.16, 0.2, 0.005 ], skin, { flat: 0.5, m: 10 } ) );
		if ( eyes ) { const q = onDevil( d * 0.43, 0.15 ); l.push( orb( 0.2, q[ 0 ], q[ 1 ], q[ 2 ] - 0.03, 0xffd028, 1, 0.78, 0.6, d * 0.35, 1.5 ), orb( 0.07, q[ 0 ] - d * 0.02, q[ 1 ] - 0.01, q[ 2 ] + 0.08, 0x14060a, 0.55, 1.5, 0.5 ) ); }

	} );
	const c = onDevil( 0, - 1.05 ); l.push( rope( [ [ 0, c[ 1 ] + 0.14, c[ 2 ] - 0.02 ], [ 0, c[ 1 ] - 0.1, c[ 2 ] + 0.06 ], [ 0, c[ 1 ] - 0.42, c[ 2 ] + 0.2 ] ], [ 0.2, 0.15, 0.005 ], 0x1e080c, { m: 9 } ) );
	return l;

}

// ---- the animals
const TROT = [ 0, PI, PI, 0 ]; // (fore left, fore right, hind left, hind right)
const hoofed = ( wool, leg, hoof, x, z, top ) => [ [ - 1, 1 ], [ 1, 1 ], [ - 1, - 1 ], [ 1, - 1 ] ].map( ( [ a, b ], i ) => limb( [ rope( [ [ a * x, top, b * z ], [ a * x, top * 0.52, b * z + ( b > 0 ? 0.03 : 0.09 ) ], [ a * x, 0.16, b * z - 0.02 ] ], [ 0.2, 0.115, 0.085 ], leg, { m: 8 } ), orb( 0.2, a * x, top - 0.08, b * z, wool, 1.05, 1.15, 1.2 ), paint( new THREE.CylinderGeometry( 0.095, 0.13, 0.2, 9 ).translate( a * x, 0.1, b * z + 0.01 ), hoof ) ], [ a * x, top, b * z ], { amp: 0.62, phase: TROT[ i ], lag: 0.45 } ) );
const SHAPES = {
	sheep: () => {

		const W = 0xfffaf0, F = 0x3a3238, l = [ paint( BITS.lump( 0.74, 6 ).scale( 0.98, 0.84, 1.28 ).translate( 0, 1.18, - 0.05 ), W ) ];
		for ( let i = 0; i < 26; i ++ ) { const y = 1 - 2 * ( i + 0.5 ) / 26, a = i * 2.4, q = Math.sqrt( 1 - y * y ); if ( y < - 0.75 ) continue; l.push( orb( 0.25 + 0.04 * ( i % 3 ), cos( a ) * q * 0.62, 1.2 + y * 0.53, sin( a ) * q * 0.88 - 0.05, W ) ); }
		l.push( limb( [ orb( 0.24, 0, 1.28, - 1.1, W, 0.9, 1, 1.2 ) ], [ 0, 1.3, - 0.9 ], { axis: 'y', amp: 0.35, rate: 8 } ), hoofed( W, F, 0x1c161a, 0.33, 0.52, 0.86 ) );
		l.push( limb( [ rope( [ [ 0, 1.35, 0.72 ], [ 0, 1.62, 1.02 ] ], [ 0.3, 0.24 ], W ), orb( 0.27, 0, 1.68, 1.16, F, 0.92, 1, 1.05 ), orb( 0.19, 0, 1.55, 1.4, F, 0.9, 0.85, 1.2 ), orb( 0.25, 0, 1.93, 1.02, W, 1.05, 0.8, 1 ), orb( 0.16, 0.14, 1.95, 1.16, W ), orb( 0.16, - 0.14, 1.95, 1.16, W ), ...pairs( ( d ) => [ orb( 0.085, d * 0.16, 1.76, 1.37, 0xffffff ), orb( 0.045, d * 0.165, 1.76, 1.44, 0x14080c ), orb( 0.025, d * 0.07, 1.57, 1.61, 0x120c10 ), rope( [ [ d * 0.22, 1.8, 1.08 ], [ d * 0.4, 1.78, 1.06 ], [ d * 0.56, 1.64, 1.08 ] ], [ 0.06, 0.1, 0.02 ], F, { flat: 0.5 } ) ] ).flat() ], [ 0, 1.4, 0.75 ], { amp: 0.09, phase: 1 } ) );
		return l;

	},
	// (thin in the hide, all shoulder, horns wound right round; hot behind the eyes)
	ram: () => {

		const W = 0x3c2a34, H = 0x2a1a22, F = 0x7c1a18, l = [ paint( BITS.lump( 0.82, 6 ).scale( 0.98, 0.88, 1.2 ).translate( 0, 1.3, - 0.02 ), W ), paint( BITS.lump( 0.6, 8 ).scale( 1.25, 1.05, 0.9 ).translate( 0, 1.52, 0.5 ), H ) ];
		for ( let i = 0; i < 30; i ++ ) { const y = 1 - 2 * ( i + 0.5 ) / 30, a = i * 2.4, q = Math.sqrt( 1 - y * y ); if ( y < - 0.5 ) continue; const x = cos( a ) * q * 0.7, z = sin( a ) * q * 0.9; l.push( rope( [ [ x, 1.34 + y * 0.62, z ], [ x * 1.3, 1.34 + y * 0.84, z * 1.1 - 0.22 ] ], [ 0.19, 0.005 ], i % 3 ? W : H, { n: 2, m: 6 } ) ); }
		l.push( limb( [ rope( [ [ 0, 1.3, - 0.95 ], [ 0, 1.5, - 1.3 ], [ 0, 1.36, - 1.62 ] ], [ 0.08, 0.05, 0.03 ], F ), orb( 0.12, 0, 1.32, - 1.66, 0xff7a1a, 1, 1.5, 1, 0, 1.5 ) ], [ 0, 1.3, - 0.95 ], { axis: 'y', amp: 0.5, rate: 6, lag: 0.6 } ), hoofed( H, H, 0xff8a24, 0.4, 0.56, 1 ) );
		const coil = ( d ) => Array.from( { length: 15 }, ( _, i ) => { const a = i / 14 * 7.4, k = 0.4 * ( 1 - 0.045 * i ); return [ d * ( 0.24 + 0.032 * i ), 1.72 + 0.08 - k * cos( a + 2.6 ) * 0.95, 0.92 + k * sin( a + 2.6 ) ]; } );
		l.push( limb( [ rope( [ [ 0, 1.55, 0.6 ], [ 0, 1.62, 1.05 ] ], [ 0.42, 0.28 ], H ), orb( 0.3, 0, 1.62, 1.18, F, 0.95, 1, 1.1 ), rope( [ [ 0, 1.6, 1.25 ], [ 0, 1.42, 1.62 ] ], [ 0.25, 0.17 ], F, { m: 12 } ), orb( 0.17, 0, 1.4, 1.65, 0x4a1014, 1.05, 0.9, 0.8 ), paint( new THREE.TorusGeometry( 0.11, 0.028, 6, 14 ).translate( 0, 1.28, 1.76 ), 0xffc23a ), ...pairs( ( d ) => [ rope( coil( d ), [ 0.17, 0.16, 0.13, 0.09, 0.01 ], 0xe8d2a4, { ribs: 13, n: 40, m: 9 } ), orb( 0.085, d * 0.19, 1.72, 1.41, 0xffd028, 1.1, 0.8, 0.7, d * 0.3, 1.7 ), orb( 0.035, d * 0.185, 1.71, 1.475, 0x14060a, 0.6, 1.3, 0.6 ), rope( [ [ d * 0.05, 1.74, 1.5 ], [ d * 0.34, 1.9, 1.36 ] ], [ 0.055, 0.03 ], 0x1e0a10, { m: 6 } ), orb( 0.035, d * 0.07, 1.43, 1.79, 0xff8a24, 1, 1, 1, 0, 1.4 ) ] ).flat() ], [ 0, 1.5, 0.7 ], { amp: 0.14, phase: 1 } ) );
		return l;

	},
	imp: () => {

		const R = 0xd9281c, D = 0x8f1414, l = [ devilHead( { skin: R, detail: 0.6 } ).map( ( g ) => g.scale( 0.5, 0.5, 0.5 ).translate( 0, 2.62, 0.2 ) ) ];
		// (a body: chest, a paler belly, loins in rags)
		l.push( rope( [ [ 0, 1.1, 0 ], [ 0, 1.4, 0.03 ], [ 0, 1.82, 0 ], [ 0, 2.16, 0.02 ] ], [ 0.24, 0.31, 0.42, 0.17 ], R, { n: 14, m: 16 } ), orb( 0.27, 0, 1.45, 0.17, 0xf08a5a, 0.95, 1.25, 0.75 ), ...pairs( ( d ) => orb( 0.17, d * 0.16, 1.88, 0.26, R, 1.1, 0.8, 0.7 ) ), rope( [ [ 0, 1.2, 0 ], [ 0, 1.05, 0 ], [ 0, 0.82, 0.02 ] ], [ 0.29, 0.33, 0.37 ], 0x3a1a20, { m: 9 } ) );
		pairs( ( d ) => { l.push( orb( 0.19, d * 0.42, 2.0, 0, R ), limb( [ rope( [ [ d * 0.17, 1.02, 0 ], [ d * 0.25, 0.68, 0.2 ], [ d * 0.24, 0.36, - 0.04 ], [ d * 0.24, 0.14, 0.05 ] ], [ 0.18, 0.15, 0.085, 0.08 ], D, { m: 9 } ), orb( 0.12, d * 0.24, 0.09, 0.1, 0x1e0c12, 0.9, 0.75, 1.5 ) ], [ d * 0.17, 1.02, 0 ], { amp: 0.3, rate: 5.5, phase: d, lag: 0.7 } ), batWing( d ) ); } );
		// (one arm out, claws spread; the other with the fork, and they swing together)
		l.push( limb( [ rope( [ [ - 0.44, 2, 0 ], [ - 0.78, 1.66, 0.08 ], [ - 0.92, 1.72, 0.5 ] ], [ 0.13, 0.11, 0.09 ], R ), orb( 0.12, - 0.94, 1.74, 0.56, R ), ...[ - 0.5, 0, 0.5 ].map( ( a ) => rope( [ [ - 0.94, 1.76, 0.6 ], [ - 0.94 + 0.2 * a, 1.84, 0.78 ], [ - 0.94 + 0.3 * a, 1.72, 0.9 ] ], [ 0.05, 0.04, 0.004 ], 0x2a0c12, { m: 6 } ) ) ], [ - 0.44, 2, 0 ], { amp: 0.25, rate: 4 } ) );
		const fork = [ rope( [ [ 0.86, 0.35, 0.2 ], [ 0.86, 2.85, 0.95 ] ], [ 0.05, 0.05 ], 0x2e1a20, { m: 7 } ), rope( [ [ 0.5, 3.38, 1.12 ], [ 0.52, 3.02, 1.0 ], [ 0.86, 2.86, 0.95 ], [ 1.2, 3.02, 1.0 ], [ 1.22, 3.38, 1.12 ] ], [ 0.005, 0.07, 0.075, 0.07, 0.005 ], 0xffb02e, { n: 20, m: 7 } ), rope( [ [ 0.86, 2.86, 0.95 ], [ 0.86, 3.55, 1.17 ] ], [ 0.075, 0.005 ], 0xffb02e, { m: 7 } ) ];
		l.push( limb( [ rope( [ [ 0.44, 2, 0 ], [ 0.82, 1.68, 0.1 ], [ 0.87, 1.72, 0.52 ] ], [ 0.13, 0.11, 0.09 ], R ), orb( 0.14, 0.86, 1.74, 0.6, R ), ...fork ], [ 0.44, 2, 0 ], { amp: 0.16, rate: 4, phase: 1.5 } ) );
		l.push( limb( [ rope( [ [ 0, 1.1, - 0.2 ], [ 0, 0.8, - 0.6 ], [ 0.1, 0.95, - 1.05 ], [ 0, 1.4, - 1.3 ] ], [ 0.1, 0.07, 0.05, 0.035 ], D ), paint( new THREE.ConeGeometry( 0.17, 0.4, 4 ).scale( 1, 1, 0.4 ).translate( 0, 1.58, - 1.34 ), 0x1e0c12 ) ], [ 0, 1.1, - 0.2 ], { axis: 'y', amp: 0.4, rate: 4.4, lag: 0.9 } ) );
		return l;

	},
	ladybug: () => {

		const B = 0x23283c, l = [ orb( 0.95, 0, 0.8, - 0.15, B, 1.12, 0.72, 1.28 ), orb( 0.55, 0, 0.82, 1.15, B, 1.1, 0.9, 0.85 ), ...pairs( ( d ) => [ orb( 0.2, d * 0.27, 1.02, 1.5, 0xffffff ), orb( 0.1, d * 0.28, 1.04, 1.66, 0x14213d ), orb( 0.1, d * 0.4, 1.12, 1.24, 0xfff4e0, 1.3, 0.8, 1 ), limb( [ rope( [ [ d * 0.16, 1.25, 1.4 ], [ d * 0.34, 1.62, 1.66 ], [ d * 0.5, 1.68, 1.95 ] ], [ 0.045, 0.04, 0.035 ], B, { m: 6 } ), orb( 0.09, d * 0.5, 1.68, 1.97, B ) ], [ d * 0.16, 1.25, 1.4 ], { amp: 0.18, rate: 5, phase: d } ) ] ).flat( 2 ) ];
		// (its wing cases, a little open, trembling; its legs, three and three)
		pairs( ( d ) => { const half = new THREE.SphereGeometry( 1, 22, 14, d > 0 ? PI / 2 : - PI / 2, PI, 0, PI * 0.56 ).scale( 1.25, 0.95, 1.4 ).translate( d * 0.02, 0.8, - 0.15 ); l.push( limb( [ paint( half, 0xe8362f ), ...[ [ 0.5, 0.55 ], [ 0.75, - 0.25 ], [ 0.42, - 0.95 ] ].map( ( [ x, z ] ) => orb( 0.25, d * x, 0.8 + 0.95 * Math.sqrt( max( 0, 1 - ( x / 1.25 ) ** 2 - ( z / 1.4 ) ** 2 ) ) - 0.03, z - 0.15, B, 1, 0.32, 1.1, - d * 0.55 * x ) ) ], [ 0, 1.5, 0.9 ], { axis: 'y', amp: - d * 0.05, rate: 21 } ) ); } );
		[ 0.75, 0, - 0.8 ].forEach( ( z, i ) => pairs( ( d ) => l.push( limb( [ rope( [ [ d * 0.8, 0.62, z ], [ d * 1.4, 0.8, z * 1.15 ], [ d * 1.62, 0.3, z * 1.3 ], [ d * 1.82, 0.05, z * 1.4 ] ], [ 0.12, 0.1, 0.08, 0.06 ], B, { m: 7 } ) ], [ d * 0.8, 0.62, z ], { axis: 'y', amp: 0.42 * d, phase: ( i + ( d > 0 ? 1 : 0 ) ) % 2 * PI } ) ) ) );
		return l;

	},
	crab: () => {

		const C = 0xff5a36, P = 0xff8a5c, l = [ orb( 1, 0, 0.95, 0, C, 1.45, 0.62, 1 ), orb( 0.9, 0, 0.78, 0.1, 0xffc9a0, 1.35, 0.5, 0.98 ), ...[ - 0.8, - 0.3, 0.3, 0.8 ].map( ( x ) => orb( 0.13, x, 1.48 - x * x * 0.22, - 0.2, P, 1, 0.5, 1 ) ), rope( [ [ - 0.3, 0.86, 0.98 ], [ 0, 0.78, 1.04 ], [ 0.3, 0.86, 0.98 ] ], [ 0.02, 0.04, 0.02 ], 0x7a1c10, { m: 6 } ) ];
		pairs( ( d ) => {

			l.push( limb( [ rope( [ [ d * 0.38, 1.35, 0.5 ], [ d * 0.46, 2, 0.6 ] ], [ 0.08, 0.07 ], P ), orb( 0.25, d * 0.46, 2.1, 0.62, 0xffffff ), orb( 0.12, d * 0.45, 2.12, 0.83, 0x14213d ) ], [ d * 0.38, 1.35, 0.5 ], { axis: 'z', amp: 0.14, rate: 3, phase: d } ) );
			// (claws: the arm, a fixed finger, and one that snaps)
			l.push( rope( [ [ d * 1.2, 1, 0.5 ], [ d * 1.75, 1.05, 0.95 ], [ d * 1.75, 1.45, 1.25 ] ], [ 0.2, 0.17, 0.2 ], C ), orb( 0.45, d * 1.75, 1.72, 1.35, C, 0.95, 1, 0.62 ), rope( [ [ d * 1.95, 1.85, 1.35 ], [ d * 2.2, 2.3, 1.4 ], [ d * 1.95, 2.72, 1.42 ] ], [ 0.26, 0.2, 0.01 ], C ), limb( [ rope( [ [ d * 1.6, 1.95, 1.35 ], [ d * 1.38, 2.25, 1.4 ], [ d * 1.62, 2.58, 1.42 ] ], [ 0.2, 0.15, 0.01 ], P ) ], [ d * 1.6, 1.9, 1.35 ], { axis: 'z', amp: d * 0.32, rate: 7, phase: d * 2 } ) );
			[ 0.35, - 0.05, - 0.45, - 0.8 ].forEach( ( z, i ) => l.push( limb( [ rope( [ [ d * 1.15, 0.85, z ], [ d * 1.75, 1.12, z * 1.15 ], [ d * 2.1, 0.5, z * 1.25 ], [ d * 2.2, 0.02, z * 1.3 ] ], [ 0.15, 0.13, 0.09, 0.02 ], i % 2 ? C : 0xe04424, { m: 7 } ) ], [ d * 1.15, 0.85, z ], { axis: 'z', amp: 0.2, phase: i * PI / 2 + ( d > 0 ? PI : 0 ), lag: 0.4 } ) ) );

		} );
		return l;

	},
	// (a poison frog: it gathers itself, and goes)
	frog: () => {

		const B = 0x2f6ff0, K = 0x1b3fae, O = 0xff8a2b, l = [ orb( 1.02, 0, 1, - 0.1, B, 0.98, 0.72, 1.2 ), orb( 0.88, 0, 0.8, 0.12, 0xffd84a, 0.98, 0.62, 1.12 ), orb( 0.78, 0, 1.18, 0.72, B, 1.12, 0.66, 0.85 ), limb( [ orb( 0.5, 0, 0.82, 0.92, 0xffe88a, 1.1, 0.7, 0.8 ) ], [ 0, 1, 0.3 ], { amp: 0.12, rate: 9 } ), rope( [ [ - 0.68, 1.12, 0.98 ], [ - 0.35, 0.98, 1.34 ], [ 0, 0.96, 1.42 ], [ 0.35, 0.98, 1.34 ], [ 0.68, 1.12, 0.98 ] ], [ 0.01, 0.035, 0.035, 0.035, 0.01 ], 0x122a6e, { n: 18, m: 6 } ) ];
		for ( const [ x, z, r ] of [ [ 0, - 0.2, 0.22 ], [ 0.42, - 0.55, 0.17 ], [ - 0.45, - 0.45, 0.19 ], [ 0.36, 0.2, 0.15 ], [ - 0.32, 0.25, 0.16 ], [ 0, - 0.85, 0.16 ] ] ) l.push( orb( r, x, 1.0 + 0.72 * Math.sqrt( max( 0, 1 - ( x / 1 ) ** 2 - ( ( z + 0.1 ) / 1.22 ) ** 2 ) ), z, 0x14213d, 1, 0.3, 1.1 ) );
		pairs( ( d ) => {

			l.push( orb( 0.36, d * 0.5, 1.62, 0.78, B ), orb( 0.29, d * 0.55, 1.68, 0.93, 0xfff2c0 ), orb( 0.16, d * 0.57, 1.69, 1.13, 0x140f18, 0.8, 1.2, 0.6 ) );
			l.push( limb( [ rope( [ [ d * 0.75, 0.95, - 0.75 ], [ d * 1.25, 0.95, 0.15 ], [ d * 1.22, 0.3, - 0.95 ] ], [ 0.36, 0.25, 0.15 ], K, { n: 14, m: 10 } ), rope( [ [ d * 1.22, 0.28, - 0.95 ], [ d * 1.3, 0.1, - 0.2 ], [ d * 1.38, 0.05, 0.3 ] ], [ 0.13, 0.12, 0.1 ], O, { m: 8 } ), ...[ - 0.25, 0, 0.25 ].map( ( x ) => orb( 0.1, d * 1.38 + x, 0.06, 0.42 - abs( x ) * 0.4, O ) ) ], [ d * 0.75, 0.95, - 0.75 ], { amp: 1.15, once: true, lag: 0.12 } ) );
			l.push( limb( [ rope( [ [ d * 0.72, 0.9, 0.55 ], [ d * 1.05, 0.55, 0.7 ], [ d * 0.95, 0.1, 0.95 ] ], [ 0.2, 0.15, 0.1 ], K, { m: 8 } ), ...[ - 0.18, 0, 0.18 ].map( ( x ) => orb( 0.09, d * 0.95 + x, 0.06, 1.08 - abs( x ) * 0.4, O ) ) ], [ d * 0.72, 0.9, 0.55 ], { amp: 0.75, once: true } ) );

		} );
		return l;

	},
	croc: () => {

		const G = 0x4f8f3a, D = 0x3f7a30, L = 0x5c9e44, l = [ orb( 1, 0, 0.3, - 0.4, G, 1.1, 0.62, 1.9 ), orb( 0.62, 0, 0.55, 1.25, G, 1.08, 0.75, 1 ) ];
		for ( const [ i, z ] of [ 0.7, 0.1, - 0.5, - 1.1, - 1.7 ].entries() ) pairs( ( d ) => l.push( rope( [ [ d * 0.24, 0.8 - i * 0.05, z ], [ d * 0.28, 1.14 - i * 0.07, z - 0.16 ] ], [ 0.17, 0.01 ], D, { m: 5, n: 2 } ) ) );
		l.push( limb( [ rope( [ [ 0, 0.25, - 1.9 ], [ 0, 0.22, - 2.9 ], [ 0, 0.2, - 3.9 ], [ 0, 0.3, - 4.7 ] ], [ 0.62, 0.42, 0.24, 0.03 ], G, { n: 18, m: 12 } ), ...[ - 2.3, - 2.8, - 3.3, - 3.8, - 4.2 ].map( ( z, i ) => rope( [ [ 0, 0.62 - i * 0.07, z ], [ 0, 0.98 - i * 0.09, z - 0.2 ] ], [ 0.17, 0.01 ], D, { m: 5, n: 2 } ) ) ], [ 0, 0.25, - 1.9 ], { axis: 'y', amp: 0.34, rate: 4.5, lag: 0.6 } ) );
		const jaw = ( y, c, w ) => rope( [ [ 0, y, 1.3 ], [ 0, y - 0.03, 2.2 ], [ 0, y, 3.1 ], [ 0, y, 3.5 ] ], [ w, w * 0.82, w * 0.7, 0.1 ], c, { flat: 0.42, n: 16, m: 14 } ), teeth = ( y, up ) => [ 1.9, 2.25, 2.6, 2.95, 3.25 ].flatMap( ( z ) => pairs( ( d ) => paint( new THREE.ConeGeometry( 0.085, 0.27, 6 ).rotateX( up ? 0 : PI ).translate( d * ( 0.5 - ( z - 1.9 ) * 0.08 ), y, z ), 0xfff8e4 ) ) );
		l.push( jaw( 0.2, D, 0.56 ), orb( 0.4, 0, 0.36, 2.1, 0xe8807a, 0.95, 0.25, 2.4 ), ...teeth( 0.42, true ), limb( [ jaw( 0.78, L, 0.6 ).rotateX( - 0.0 ), ...teeth( 0.6, false ), ...pairs( ( d ) => [ orb( 0.27, d * 0.36, 1.1, 1.35, L ), orb( 0.19, d * 0.4, 1.17, 1.5, 0xffe14a ), orb( 0.09, d * 0.41, 1.17, 1.65, 0x14213d, 0.5, 1.5, 0.8 ), orb( 0.13, d * 0.2, 1, 3.2, D ) ] ).flat() ], [ 0, 0.6, 1.2 ], { amp: - 0.22, rate: 3.4, once: false } ) );
		return l;

	},
	fin: () => [ rope( [ [ 0, - 0.5, 1.9 ], [ 0, - 0.32, 0.6 ], [ 0, - 0.4, - 1 ], [ 0, - 0.35, - 2 ] ], [ 0.1, 0.95, 0.8, 0.3 ], 0x6c8aa6, { n: 16, m: 14 } ), rope( [ [ 0, 0.2, 0.15 ], [ 0, 1.1, - 0.25 ], [ 0, 2.1, - 0.95 ] ], [ 0.75, 0.48, 0.02 ], 0x5f7a94, { flat: 0.2, n: 12, m: 14 } ), limb( [ rope( [ [ 0, - 0.3, - 1.9 ], [ 0, 0.1, - 2.6 ], [ 0, 1.15, - 3.3 ] ], [ 0.3, 0.4, 0.02 ], 0x5f7a94, { flat: 0.25, n: 12, m: 12 } ) ], [ 0, 0, - 1.7 ], { axis: 'y', amp: 0.45, rate: 7, lag: 0.3 } ), ...pairs( ( d ) => orb( 0.4, d * 0.75, 0.05, 0.95, 0xffffff, 0.7, 0.45, 1.5 ) ) ],
	// (its shell is its lamp)
	glowsnail: () => {

		const S = 0xe6d6ac, l = [ limb( [ rope( [ [ 0, 0.5, 1.6 ], [ 0, 0.3, 0.9 ], [ 0, 0.26, 0 ], [ 0, 0.2, - 1 ], [ 0, 0.1, - 1.85 ] ], [ 0.42, 0.5, 0.6, 0.42, 0.02 ], S, { flat: 0.75, n: 24, m: 14 } ) ], [ 0, 0.3, 0.2 ], { axis: 'y', amp: 0.13, rate: 2.4, lag: 1.1 } ), rope( [ [ 0, 0.35, 1.2 ], [ 0, 0.8, 1.7 ], [ 0, 1.02, 1.95 ] ], [ 0.42, 0.42, 0.34 ], 0xf3e6c2, { m: 12 } ), orb( 0.36, 0, 1.04, 2, 0xf3e6c2 ), rope( [ [ - 0.17, 0.92, 2.28 ], [ 0, 0.85, 2.35 ], [ 0.17, 0.92, 2.28 ] ], [ 0.01, 0.025, 0.01 ], 0x6a5238, { m: 6 } ) ];
		pairs( ( d ) => l.push( limb( [ rope( [ [ d * 0.17, 1.25, 1.95 ], [ d * 0.3, 1.65, 2.05 ], [ d * 0.42, 1.95, 2.1 ] ], [ 0.09, 0.07, 0.07 ], S ), orb( 0.18, d * 0.42, 2.04, 2.12, 0xffffff ), orb( 0.09, d * 0.43, 2.06, 2.27, 0x1a1420 ) ], [ d * 0.17, 1.25, 1.95 ], { axis: 'z', amp: 0.2, rate: 2.6, phase: d, lag: 0.4 } ) ) );
		const turns = Array.from( { length: 40 }, ( _, i ) => { const a = i / 39 * 2.4 * PI * 2, k = 0.92 * exp( - a * 0.14 ); return [ [ 0, 1.4 + k * sin( a - 0.9 ), - 0.35 + k * cos( a - 0.9 ) ], k * 0.5 ]; } );
		pairs( ( d ) => l.push( orb( 0.2, d * 0.42, 1.4, - 0.35, 0xeafffb, 0.6 ) ) ); l.push( rope( turns.map( ( q ) => q[ 0 ] ), turns.map( ( q ) => q[ 1 ] ), 0x1fe0cc, { n: 90, m: 14, ribs: 34 } ) ); return l;

	}
};
export const BEASTS = new Set( Object.keys( SHAPES ) );
const made = new Map();
export const beast = ( id ) => { if ( ! made.has( id ) ) made.set( id, merge( SHAPES[ id ]() ) ); return made.get( id ); };

/** each vertex, turned about its joint */
export const jointed = () => {

	const J = attribute( 'joint', 'vec4' ), m = attribute( 'sweep', 'vec4' ), own = uniform( new THREE.Vector2() ).onObjectUpdate( ( { object }, self ) => { self.value.set( object.userData.gait ?? 0, object.userData.seed ?? 0 ); } ), q = positionGeometry.sub( J.xyz ), late = q.length().mul( J.w );
	const walk = own.x.add( m.z ).sub( late ), beat = U.time.mul( m.w ).add( m.z ).add( own.y ).sub( late ), a = mix( mix( walk.sin(), walk.sin().abs(), step( m.w, - 0.5 ) ), beat.sin(), step( 0.5, m.w ) ).mul( m.y ), c = a.cos(), s = a.sin();
	const x = vec3( q.x, q.y.mul( c ).sub( q.z.mul( s ) ), q.y.mul( s ).add( q.z.mul( c ) ) ), y = vec3( q.x.mul( c ).add( q.z.mul( s ) ), q.y, q.z.mul( c ).sub( q.x.mul( s ) ) ), z = vec3( q.x.mul( c ).sub( q.y.mul( s ) ), q.x.mul( s ).add( q.y.mul( c ) ), q.z );
	void vec2; return mix( mix( x, y, step( 0.5, m.x ) ), z, step( 1.5, m.x ) ).add( J.xyz );

};
/** lume: how much they light themselves */
export const alive = ( { lume = 0, ...o } = {} ) => { const own = attribute( 'color', 'vec3' ), m = toon( { rim: 0.35, side: THREE.DoubleSide, colorNode: own.min( 1 ), ...o } ); m.positionNode = jointed(); m.emissiveNode = m.emissiveNode.add( own.sub( 1 ).max( 0 ).mul( 1.4 ) ).add( own.mul( lume ) ); return m; };
