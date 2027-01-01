// The canyon, drawn: trains (at you, across the road, and the one to ride on), their smoke, the crossings and their lamps, the bridge that
// falls to bits, the mine, the river, and the town. Where it all is: course.js.  (the trains' looks: Monkey Roll's)
//   yield* growCanyon( scene, T, land )  → { update( eye ) }
import * as THREE from 'three/webgpu';
import { attribute, color, fract, mix, mx_noise_float, mrt, normalView, positionWorld, sin, smoothstep, step, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clock, crumble } from '../game/course.js';
import { KINDS } from './props.js';
import { U, strata, toon } from './shade.js';

const { sin: sn, cos: cs, sqrt, PI, abs, max, min, floor, ceil } = Math, SEEN = 420;
const paint = ( g, c, k = 1 ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, a = new Float32Array( n * 3 ), q = new THREE.Color( c ).multiplyScalar( k ); for ( let i = 0; i < n; i ++ ) q.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); p.deleteAttribute( 'uv' ); return p; };
const box = ( w, h, d, x, y, z, c, k ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c, k ), ball = ( r, x, y, z, c, k ) => paint( new THREE.SphereGeometry( r, 12, 9 ).translate( x, y, z ), c, k );
const rod = ( r0, r1, l, x, y, z, c, n = 16 ) => paint( new THREE.CylinderGeometry( r1, r0, l, n ).rotateX( PI / 2 ).translate( x, y, z ), c ); // (along z)
const wheel = ( r, x, z ) => [ paint( new THREE.CylinderGeometry( r, r, 0.2, 16 ).rotateZ( PI / 2 ).translate( x, r, z ), 0x2a2430 ), paint( new THREE.CylinderGeometry( r * 0.62, r * 0.62, 0.24, 12 ).rotateZ( PI / 2 ).translate( x, r, z ), 0xc8342c ) ];
const wheels = ( list, w = 0.95 ) => list.flatMap( ( [ r, z ] ) => [ - w, w ].flatMap( ( x ) => wheel( r, x, z ) ) );
// (all of them: front to +z, about their middle, on the rails at y 0)
const MODELS = {
	engine: () => [ ...wheels( [ [ 0.75, - 2.3 ], [ 0.75, - 0.6 ], [ 0.75, 1.1 ], [ 0.45, 2.5 ] ] ), box( 1.7, 0.4, 6.6, 0, 1, 0, 0x2a2430 ), rod( 0.95, 0.95, 4.3, 0, 2, 0.95, 0x2f5f56 ), rod( 1.02, 1.02, 0.7, 0, 2, 2.9, 0x2a2430 ), rod( 0.8, 0.8, 0.1, 0, 2, 3.3, 0x4a4452 ), ...[ - 0.4, 0.9, 2.1 ].map( ( z ) => rod( 1, 1, 0.14, 0, 2, z, 0xe9b44c ) ),
		paint( new THREE.CylinderGeometry( 0.62, 0.26, 1.3, 14 ).translate( 0, 3.45, 2.7 ), 0x2a2430 ), paint( new THREE.CylinderGeometry( 0.66, 0.66, 0.16, 14 ).translate( 0, 4.1, 2.7 ), 0xe9b44c ), paint( new THREE.SphereGeometry( 0.45, 12, 8 ).translate( 0, 3, 1.2 ), 0xe9b44c ), paint( new THREE.SphereGeometry( 0.3, 10, 7 ).translate( 0, 3, 0.1 ), 0xc8342c ),
		box( 2.3, 1.1, 1.9, 0, 1.7, - 2.35, 0xc8342c ), ...[ - 1.05, 1.05 ].flatMap( ( x ) => [ - 3.2, - 1.5 ].map( ( z ) => box( 0.18, 1.2, 0.18, x, 2.8, z, 0xc8342c ) ) ), box( 2.0, 1.1, 1.5, 0, 2.7, - 2.35, 0x3a2c38 ), box( 2.7, 0.18, 2.4, 0, 3.45, - 2.3, 0x2a2430 ),
		paint( new THREE.CylinderGeometry( 0.28, 0.34, 0.4, 10 ).rotateX( PI / 2 ).translate( 0, 3.05, 3.25 ), 0xffe27a, 1.8 ), paint( new THREE.ConeGeometry( 1.5, 1.1, 4, 1 ).rotateY( PI / 4 ).scale( 0.95, 1, 0.75 ).translate( 0, 0.65, 3.3 ), 0xc8342c ) ],
	coach: () => [ ...wheels( [ [ 0.42, - 2.2 ], [ 0.42, - 1.2 ], [ 0.42, 1.2 ], [ 0.42, 2.2 ] ] ), box( 1.9, 0.3, 5.8, 0, 0.85, 0, 0x2a2430 ), box( 2.3, 1, 5.4, 0, 1.5, 0, 0xe0a63a ), box( 2.2, 1, 5.3, 0, 2.4, 0, 0xfff1d2 ), box( 2.6, 0.2, 6, 0, 3, 0, 0x8e3b2c ), box( 1.3, 0.25, 5, 0, 3.2, 0, 0x8e3b2c ), ...[ - 1.9, - 0.95, 0, 0.95, 1.9 ].map( ( z ) => box( 2.3, 0.6, 0.62, 0, 2.4, z, 0x4f86a8 ) ) ],
	box: () => [ ...wheels( [ [ 0.42, - 2.2 ], [ 0.42, - 1.2 ], [ 0.42, 1.2 ], [ 0.42, 2.2 ] ] ), box( 1.9, 0.3, 5.8, 0, 0.85, 0, 0x2a2430 ), box( 2.3, 2, 5.6, 0, 2, 0, 0x2f8f8a ), box( 2.5, 0.2, 5.9, 0, 3.05, 0, 0x1f5f60 ), box( 2.4, 1.8, 1.7, 0, 1.95, 0, 0x1f6f70 ), ...[ - 2.2, - 1.4, 1.4, 2.2 ].map( ( z ) => box( 2.4, 2, 0.12, 0, 2, z, 0x1f6f70 ) ) ],
	coal: () => [ ...wheels( [ [ 0.42, - 2.2 ], [ 0.42, - 1.2 ], [ 0.42, 1.2 ], [ 0.42, 2.2 ] ] ), box( 1.9, 0.3, 5.8, 0, 0.85, 0, 0x2a2430 ), box( 2.3, 1.3, 5.6, 0, 1.6, 0, 0x7d4a30 ), ...[ - 2.6, - 0.9, 0.9, 2.6 ].map( ( z ) => box( 2.42, 1.35, 0.16, 0, 1.62, z, 0x55301f ) ), ...[ [ - 1.7, 1 ], [ - 0.5, 1.15 ], [ 0.7, 1 ], [ 1.8, 0.9 ] ].map( ( [ z, r ] ) => paint( new THREE.IcosahedronGeometry( r, 0 ).scale( 0.95, 0.6, 1 ).translate( 0, 2.25, z ), 0x2b2733 ) ) ],
	caboose: () => [ ...wheels( [ [ 0.42, - 2.2 ], [ 0.42, - 1.2 ], [ 0.42, 1.2 ], [ 0.42, 2.2 ] ] ), box( 1.9, 0.3, 5.8, 0, 0.85, 0, 0x2a2430 ), box( 2.3, 1.9, 4.6, 0, 1.95, 0, 0xc8342c ), box( 2.6, 0.2, 5.8, 0, 3, 0, 0x5a2a2a ), box( 1.8, 0.8, 1.7, 0, 3.4, 0, 0xc8342c ), box( 2.1, 0.16, 2, 0, 3.85, 0, 0x5a2a2a ), ...[ - 1.4, 0, 1.4 ].map( ( z ) => box( 2.4, 0.7, 0.7, 0, 2.2, z, 0xffe0a0 ) ) ]
};
const TRAIN = [ 'engine', 'coal', 'coach', 'box', 'caboose' ];
// (the ones to ride on: wide and flat-topped, 7 m from one to the next, their roofs at y 0 to -0.3 here and all the rest under that)
const flat = ( c, dark, first ) => { const l = [ ...wheels( [ [ 0.45, - 2.4 ], [ 0.45, - 1.3 ], [ 0.45, 1.3 ], [ 0.45, 2.4 ] ], 1.5 ), box( 3.2, 0.3, 6.6, 0, 0.9, 0, 0x2a2430 ), box( 3.6, 1.95, 6.3, 0, 2, 0, c ), ...[ - 2.6, - 0.9, 0.9, 2.6 ].map( ( z ) => box( 3.72, 1.95, 0.2, 0, 2, z, dark ) ), box( 4.1, 0.24, 6.95, 0, 3.14, 0, 0xffe2b0 ), ...[ - 1.95, 1.95 ].map( ( x ) => box( 0.22, 0.3, 6.95, x, 3.16, 0, 0xffc53d ) ), ...[ - 2.2, 0, 2.2 ].map( ( z ) => box( 3.6, 0.03, 0.5, 0, 3.275, z, dark ) ) ]; if ( first ) l.push( box( 3.6, 0.9, 0.5, 0, 0.75, 3.4, 0xc8342c ), ...[ - 1.1, 1.1 ].map( ( x ) => ball( 0.34, x, 2.4, 3.2, 0xffe27a, 1.7 ) ), box( 2.2, 0.7, 0.2, 0, 1.6, 3.2, 0x2a2430 ) ); return l; };
const EACH = 16, RATE = 6; // (puffs of smoke an engine; a second)
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3( 1, 1, 1 ), at = {}, spot = {}, bit = {};
const stand = ( T, o, s, u, h, turn = 0 ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); if ( turn ) o.quaternion.multiply( Q.setFromAxisAngle( Y.set( 0, 1, 0 ), turn ) ); o.position.set( ...T.place( s, u, h ) ); return o; };

export function* growCanyon( scene, T, land ) {

	const root = new THREE.Group(), own = attribute( 'color', 'vec3' ), mat = toon( { rim: 0.3, colorNode: own } ), both = toon( { rim: 0.15, side: THREE.DoubleSide, colorNode: own } ), seen = [], put = new THREE.Object3D(); scene.add( root );
	const add = ( g, m = mat, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; to.add( o ); return o; }, placed = ( g, s, u, h, turn = 0 ) => { stand( T, put, s, u, h, turn ); put.updateMatrix(); return g.applyMatrix4( put.matrix ); };
	const rock = toon( { rim: 0.12, side: THREE.DoubleSide, colorNode: strata( positionWorld ) } );

	// ---- the river: water from bank to bank, running down it, white where it falls or breaks on the shore
	const w = attribute( 'fall', 'float' ), run = vec2( uv().x.mul( 0.16 ), uv().y.mul( 0.05 ).sub( U.time.mul( 0.5 ) ) ), wave = mx_noise_float( vec3( run, U.time.mul( 0.25 ) ) ).add( mx_noise_float( vec3( run.mul( vec2( 2.6, 3.2 ) ), 3 ) ).mul( 0.5 ) ), wet = toon( { rim: 0, side: THREE.DoubleSide, colorNode: mix( mix( mix( color( 0x14998f ), color( 0x2fc4b2 ), smoothstep( - 0.1, - 0.04, wave ) ), color( 0x7be6d2 ), smoothstep( 0.24, 0.28, wave ) ), color( 0xf4fffb ), smoothstep( 0.5, 0.55, wave.add( w ) ) ) } );
	for ( const q of T.seas ) for ( let a = - 4; a < q.len + 4; a += 60 ) { const n = ceil( min( 60, q.len + 4 - a ) / 3 ), P = [], N = [], V = [], F = [], I = [], C = 10; for ( let i = 0; i <= n; i ++ ) { const s = q.s + a + min( 60, q.len + 4 - a ) * i / n, o = T.at( s ), wide = o.wall + 9; for ( let j = 0; j <= C; j ++ ) { const u = ( j / C * 2 - 1 ) * wide; P.push( ...T.place( s, u, - 0.06 ) ); N.push( ...o.n ); V.push( u, s ); F.push( max( 0, - o.f[ 1 ] - 0.05 ) * 6 + max( 0, abs( u ) - o.wall - 2 ) * 0.09 ); if ( i && j ) { const k = i * ( C + 1 ) + j; I.push( k - C - 2, k - C - 1, k - 1, k - 1, k - C - 1, k ); } } } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( N, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( V, 2 ) ); g.setAttribute( 'fall', new THREE.Float32BufferAttribute( F, 1 ) ); g.setIndex( I ); add( g, wet, false ); }
	yield;

	// ---- the trains that come at you, or across: each vehicle over two of the hazards
	const kinds = Object.fromEntries( Object.entries( MODELS ).map( ( [ k, f ] ) => [ k, mergeGeometries( f() ) ] ) ), cars = [], engines = []; yield;
	T.hazards.forEach( ( q, i ) => { if ( ( q.kind !== 'train' && q.kind !== 'crossing' ) || q.car % 2 ) return; const last = T.hazards[ i + 2 ]?.car !== q.car + 2, n = q.car / 2, o = add( kinds[ n && last ? 'caboose' : TRAIN[ min( n, 3 ) ] ] ); o.scale.setScalar( 1.12 ); cars.push( { q, b: T.hazards[ i + 1 ], o } ); if ( ! n ) engines.push( q ); } );
	const steam = new THREE.InstancedMesh( new THREE.IcosahedronGeometry( 1, 1 ), toon( { color: 0xfff6ea, rim: 0 } ), max( 1, EACH * engines.length ) ); steam.material.mrtNode = mrt( { normal: vec4( normalView, 1 ) } ); steam.frustumCulled = false; root.add( steam );
	// ---- the ones to ride on, and the rock they come out of and go into
	const rides = T.tops.filter( ( q ) => q.train ), looks = rides.length ? [ flat( 0x2f8f8a, 0x1f6f70 ), flat( 0xc8502c, 0x8e3626 ), flat( 0xe0a63a, 0xa8701f ), flat( 0x2f5f56, 0x23463f, true ) ].map( ( l ) => mergeGeometries( l ) ) : [];
	// (the front car of each: a ramp on its roof; before it, and before the lip of the rock, arrows: a boost)
	const arrow = ( z ) => [ - 1, 1 ].map( ( d ) => box( 1.75, 0.05, 0.6, 0, 0, 0, 0xff3b2f, 1.25 ).rotateY( d * 0.62 ).translate( d * 0.68, 3.33, z ) ), kicker = rides.length ? mergeGeometries( [ box( 3.5, 0.04, 6.9, 0, 3.29, 0, 0xffd21f, 1.15 ), ...[ - 2.3, 0, 2.3 ].flatMap( arrow ) ] ) : null, wedge = ( q ) => { const [ l, up ] = q.tip, a = Math.atan2( up, l ), w = q.w * 2; const s = new THREE.Shape(); s.moveTo( - l / 2, 0 ); s.lineTo( l / 2, 0 ); s.lineTo( l / 2, up ); s.closePath(); return mergeGeometries( [ paint( new THREE.ExtrudeGeometry( s, { depth: w, bevelEnabled: false } ).translate( 0, 0, - w / 2 ).rotateY( - PI / 2 ).translate( 0, 3.28, 0 ), 0xc8342c ), ...[ - 2.1, 0, 2.1 ].map( ( z ) => box( w * 0.96, 0.06, 0.75, 0, 0, 0, 0xfff1d0 ).rotateX( - a ).translate( 0, 3.3 + up * ( 0.5 + z / l ), z ) ) ] ); };
	let front = null; const riding = rides.map( ( q ) => { const each = q.long + q.gap, n = ceil( q.len / each ) + 1, per = Math.round( q.long / 7 ); return { q, each, per, l: Array.from( { length: n * per }, ( _, i ) => { const c = i % per; const o = add( looks[ c === per - 1 ? 3 : c % 3 ] ); if ( q.tip ) { if ( c === per - 1 ) add( front ??= wedge( q ), mat, true, o ); else if ( ( per - 1 - c ) * 7 <= 21 ) add( kicker, mat, false, o ); } return { t: floor( i / per ), c, o }; } ) }; } );
	for ( const q of T.tops ) if ( q.look === 'mouth' ) {

		if ( q.leap ) for ( const back of [ 16.5, 9.6 ] ) { const s = q.s + q.len - back, a = q.at( s ); add( placed( kicker.clone().translate( 0, - 3.27, 0 ).scale( 1.35, 1, 1 ), s, a.u, a.h ) ); }
		// (a block of rock, as high as its deck; at its high end the way through it is seen, cut stone round it)
		const P = [], I = [], n = 14, wide = q.pts[ 0 ][ 3 ] + 0.3; for ( let i = 0; i <= n; i ++ ) { const s = q.s + q.len * i / n, a = q.at( min( s, q.s + q.len - 1e-3 ) ), h = max( 0, a.h - 0.1 ), k = P.length / 3; for ( const [ x, y ] of [ [ - wide, - 0.5 ], [ - wide, h ], [ wide, h ], [ wide, - 0.5 ] ] ) P.push( ...T.place( s, a.u + x, y ) ); if ( i ) for ( let j = 0; j < 3; j ++ ) I.push( k - 4 + j, k - 3 + j, k + j, k + j, k - 3 + j, k + j + 1 ); } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setIndex( I ); g.computeVertexNormals(); add( g, rock );
		const out = q.exit ? 0 : 1, a = q.at( q.s + ( q.len - 1e-3 ) * out ), top = a.h - 0.1; add( placed( mergeGeometries( [ box( wide * 2, top, 0.2, 0, top / 2, - 0.2, 0x140c12 ), ...[ - 1, 1 ].map( ( d ) => box( 0.8, top, 0.9, d * ( wide - 0.3 ), top / 2, 0, 0xf0d3a4 ) ), box( wide * 2 + 0.6, 0.42, 0.9, 0, top - 0.2, 0, 0xdcb584 ) ] ), q.s + q.len * out, a.u, 0, out ? 0 : PI ), both );

	}
	yield;

	// ---- a gantry over each end of the lines that trains come down, lamps on it
	const wood = 0x8a5a33, darker = 0x6a4028, gantries = new Set(); for ( const q of engines ) if ( q.kind === 'train' ) for ( const s of [ q.s, q.s + q.len ] ) gantries.add( Math.round( s ) );
	for ( const s of gantries ) { const W = T.wall( s ) + 0.9, bits = [ box( W * 2 + 1.6, 0.6, 0.6, 0, 7.6, 0, wood ), box( W * 2 + 1.6, 0.3, 0.4, 0, 6.6, 0, darker ), ...[ - 1, 1 ].map( ( d ) => box( 0.7, 11, 0.7, d * W, 2.4, 0, wood ) ) ]; for ( let u = - floor( W / 6 ) * 6; u <= W; u += 6 ) bits.push( box( 0.9, 1.5, 0.35, - u, 6.2, 0, 0x2a2430 ), ball( 0.26, - u, 6.55, - 0.2, 0xff3020, 1.5 ), ball( 0.26, - u, 5.9, - 0.2, 0xffc53d, 1.3 ) ); seen.push( add( placed( mergeGeometries( bits ), s, 0, 0 ) ) ); }

	// ---- crossings: rails out over the land on a trestle, two lamps and a cross at each side of the road, blinking while a train's near
	const lamps = [], glow = [ 0xff3020, 0x4a1512 ].map( ( c, i ) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = color( c ).mul( i ? 1 : 1.5 ); return m; } ), bulb = new THREE.SphereGeometry( 0.34, 12, 9 );
	for ( const q of engines ) if ( q.kind === 'crossing' ) {

		const bits = [], W = T.wall( q.s ); for ( const d of [ - 1, 1 ] ) bits.push( placed( box( 2 * q.by, 0.14, 0.17, 0, 0, 0, 0xd3d9e2 ), q.s + d * 0.95, 0, 0.1 ) ); // (steel)
		for ( let u = - q.by; u <= q.by; u += 1.2 ) bits.push( placed( box( 0.5, 0.12, 3, 0, 0, 0, 0x7a4a2b ), q.s, u, 0.02 ) );
		for ( const d of [ - 1, 1 ] ) { const l = q.by - W - 0.4; bits.push( placed( box( l, 0.7, 2.2, 0, 0, 0, darker ), q.s, d * ( W + 0.4 + l / 2 ), - 0.42 ) ); for ( let u = W + 3; u < q.by; u += 6 ) { const [ x, y, z ] = T.place( q.s, d * u, 0 ), tall = y - land.heightAt( x, z ) + 1; if ( tall > 1.4 ) for ( const e of [ - 0.9, 0.9 ] ) bits.push( placed( box( 0.4, tall, 0.4, 0, - tall / 2, 0, wood ), q.s + e, d * u, - 0.6 ) ); } }
		seen.push( add( mergeGeometries( bits ) ) );
		for ( const d of [ - 1, 1 ] ) { const G = new THREE.Group(); stand( T, G, q.s - 5, d * ( W + 1.1 ), 0 ); root.add( G ); add( mergeGeometries( [ box( 0.26, 5.4, 0.26, 0, 2.2, 0, 0xfff6ea ), box( 2, 0.8, 0.2, 0, 3.4, 0, 0x2a2430 ), ...[ - 1, 1 ].map( ( k ) => paint( new THREE.BoxGeometry( 2.4, 0.34, 0.12 ).rotateZ( k * 0.6 ).translate( 0, 4.8, - 0.05 ), 0xfff6ea ) ) ] ), mat, true, G ); const two = [ - 0.58, 0.58 ].map( ( x ) => { const o = add( bulb, glow[ 1 ], false, G ); o.position.set( x, 3.4, - 0.2 ); return o; } ); lamps.push( { q, two, W } ); }

	}
	yield;

	// ---- the bridge: each piece that falls, and the trestle under what stays
	const falls = T.holes.filter( ( q ) => q.every ), pieces = []; if ( falls.length ) {

		const shape = ( q ) => { const bits = [], n = Math.round( q.len / 1.1 ), W = q.w * 2 - 0.12; for ( let i = 0; i < n; i ++ ) bits.push( box( W, 0.3, q.len / n - 0.1, 0, - 0.17, ( i + 0.5 ) * q.len / n - q.len / 2, i === 0 || i === n - 1 ? 0xffc21f : [ 0xb9773f, 0xa56634, 0xc98a4e ][ i % 3 ] ) ); for ( const x of [ - 0.85, 0.85 ] ) bits.push( box( 0.17, 0.14, q.len - 0.1, x, 0.05, 0, 0xd3d9e2 ) ); for ( const x of [ - W / 2 + 0.4, W / 2 - 0.4 ] ) bits.push( box( 0.35, 0.4, q.len - 0.2, x, - 0.5, 0, darker ) ); return mergeGeometries( bits ); }, g = shape( falls[ 0 ] );
		for ( const q of falls ) { const o = add( g ); pieces.push( { q, o, spin: ( q.u + q.s ) % 2 > 1 ? 1 : - 1 } ); }
		for ( const b of T.opens ) { const bits = []; for ( let s = b.s + 8; s < b.s + b.len; s += 14 ) { if ( falls.some( ( q ) => s > q.s - 0.8 && s < q.s + q.len + 0.8 ) ) continue; const { w } = T.at( s ), H = 30; for ( const d of [ - 1, 1 ] ) bits.push( placed( paint( new THREE.BoxGeometry( 0.8, H, 0.8 ).applyMatrix4( new THREE.Matrix4().makeRotationZ( d * 0.09 ) ), wood ), s, - d * ( w - 0.6 ), - H / 2 - 0.6 ) ); for ( let y = 5; y < H; y += 7 ) bits.push( placed( box( w * 2 + 1, 0.5, 0.5, 0, 0, 0, darker ), s, 0, - y ), placed( paint( new THREE.BoxGeometry( w * 2.2, 0.35, 0.35 ).rotateZ( y % 2 ? 0.36 : - 0.36 ), darker ), s, 0, - y - 3.5 ) ); } if ( bits.length ) add( mergeGeometries( bits ) ); }

	}

	// ---- the mine: a tunnel of rock about the way, timbered, lanterns in it, its rails, and gold in the walls
	const light = toon( { rim: 0, side: THREE.DoubleSide, colorNode: mix( color( 0x6b4432 ), color( 0x86583c ), step( 0, mx_noise_float( positionWorld.mul( 0.5 ) ) ) ) } ); light.emissiveNode = light.emissiveNode.add( light.colorNode.mul( 0.42 ) );
	const bright = toon( { rim: 0.3, colorNode: own } ); bright.emissiveNode = bright.emissiveNode.add( own.mul( 0.55 ) );
	for ( const q of T.shorts ) if ( q.look === 'mine' ) {

		let a = q.from, b = q.to; while ( q.open( a ) ) a += 0.5; while ( q.open( b ) ) b -= 0.5; const R = q.w + 1.1, inner = [ [ - R, - 0.6 ], [ - R, 3.2 ], [ - R * 0.86, 5.6 ], [ - R * 0.5, 7.2 ], [ 0, 7.8 ], [ R * 0.5, 7.2 ], [ R * 0.86, 5.6 ], [ R, 3.2 ], [ R, - 0.6 ] ], outer = [ [ - 1.5, - 11 ], [ - 1.45, 4.4 ], [ - 1.12, 8.2 ], [ - 0.6, 10.6 ], [ 0, 11.2 ], [ 0.6, 10.3 ], [ 1.15, 8 ], [ 1.45, 4 ], [ 1.5, - 11 ] ].map( ( [ x, y ] ) => [ x * R, y ] );
		const n = ceil( ( b - a ) / 3 ), tube = ( ring, rough, m ) => { const P = [], I = [], k = ring.length; for ( let i = 0; i <= n; i ++ ) { const s = a + ( b - a ) * i / n, u = q.u( s ), end = i === 0 || i === n; ring.forEach( ( [ x, y ], j ) => { const f = rough && ! end ? 1 + rough * sn( i * 1.9 + j * 2.7 ) * ( y > 0 ? 1 : 0 ) : 1; P.push( ...T.place( s, u + x * f, y * f ) ); if ( i && j ) { const c = i * k + j; I.push( c - k - 1, c - k, c - 1, c - 1, c - k, c ); } } ); } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setIndex( I ); g.computeVertexNormals(); return add( g, m ); };
		tube( inner, 0, light ); tube( outer, 0.07, rock );
		// (the rock at either mouth)
		for ( const s of [ a, b ] ) { const P = [], I = [], k = inner.length, u = q.u( s ); for ( const ring of [ inner, outer ] ) for ( const [ x, y ] of ring ) P.push( ...T.place( s, u + x, y ) ); for ( let j = 1; j < k; j ++ ) I.push( j - 1, j, k + j - 1, k + j - 1, j, k + j ); const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setIndex( I ); g.computeVertexNormals(); add( g, rock ); }
		const beams = [], shine = [], w0 = R - 0.35; for ( let i = 0, s = a + 0.3; s <= b; s += 7, i ++ ) { const u = q.u( s ), turn = - q.aim( s ); beams.push( placed( mergeGeometries( [ ...[ - 1, 1 ].map( ( d ) => box( 0.55, 5.6, 0.55, d * w0, 2.5, 0, wood ) ), box( w0 * 2 + 1.1, 0.6, 0.65, 0, 5.4, 0, darker ), ...[ - 1, 1 ].map( ( d ) => paint( new THREE.BoxGeometry( 1.8, 0.35, 0.4 ).rotateZ( d * - 0.8 ).translate( d * ( w0 - 0.8 ), 4.7, 0 ), wood ) ) ] ), s, u, 0, turn ) ); const x = i % 2 ? 1 : - 1; shine.push( placed( mergeGeometries( [ ball( 0.32, x * 1.7, 4.4, 0, 0xffd27a, 2 ), box( 0.08, 0.7, 0.08, x * 1.7, 4.9, 0, 0x2a2430 ), ...[ 0, 1, 2 ].map( ( k ) => paint( new THREE.IcosahedronGeometry( 0.3 + 0.12 * k, 0 ).translate( - x * ( R - 0.1 ), 1 + k * 0.9, 1.4 + k * 0.8 ), [ 0xffc93d, 0xffe27a, 0xffb020 ][ k ] ) ) ] ), s, u, 0, turn ) ); }
		add( mergeGeometries( beams ) ); add( mergeGeometries( shine ), bright, false );
		const rails = []; for ( let s = q.from; s < q.to; s += 2 ) { const u = q.u( s + 1 ), turn = - q.aim( s + 1 ); for ( const x of [ - 0.85, 0.85 ] ) rails.push( placed( box( 0.16, 0.14, 2.1, x, 0, 0, 0xd3d9e2 ), s + 1, u, 0.14, turn ) ); rails.push( placed( box( 2.8, 0.1, 0.5, 0, 0, 0, 0x5a3520 ), s + 1, u, 0.08, turn ) ); } add( mergeGeometries( rails ) );

	}
	yield;

	// ---- the town, the arches
	const tint = ( kind, c ) => { const g = mergeGeometries( KINDS[ kind ]() ), a = g.attributes.color, o = g.attributes.own, k = new THREE.Color( c ); for ( let i = 0; i < a.count; i ++ ) if ( o.getX( i ) === 1 ) a.setXYZ( i, k.r, k.g, k.b ); g.deleteAttribute( 'own' ); return g; }, colours = [ 0x3f8f86, 0xe0a63a, 0xc8603c ];
	land.spots.forEach( ( q, i ) => { if ( ! [ 'saloon', 'store', 'tower', 'arch' ].includes( q.kind ) ) return; if ( q.kind === 'arch' ) { stand( T, seen[ seen.push( add( tint( 'arch', 0xffffff ) ) ) - 1 ], q.s, 0, - 2.5 ); const o = seen.at( - 1 ); o.material = rock; o.scale.set( ( q.half + 5 ) / 3.6, 4, 4.5 ); return; } const o = add( tint( q.kind, colours[ i % 3 ] ), both ); o.position.set( q.x, land.heightAt( q.x, q.z ) - 0.2, q.z ); o.rotation.y = q.yaw; o.scale.setScalar( q.k ); seen.push( o ); } );

	return {
		root,
		update( eye ) {

			const t = clock.t, near = ( o, far = SEEN ) => o.position.distanceToSquared( eye ) < far * far;
			for ( const { q, b, o } of cars ) { const a = T.where( q, t, spot ), on = a.on, k = min( 1, ( a.k - 0.02 ) * 40, ( 0.98 - a.k ) * 40 ), s = a.s, u = a.u, c = T.where( b, t, spot ); o.visible = on && c.on; if ( ! o.visible ) continue; stand( T, o, ( s + c.s ) / 2, ( u + c.u ) / 2, 0.1, q.kind === 'train' ? PI : q.way > 0 ? - PI / 2 : PI / 2 ); o.visible = near( o ) && ! near( o, 5.5 ); /* (never seen from inside) */ o.scale.setScalar( 1.12 * max( 1e-3, k ) ); }
			engines.forEach( ( q, e ) => { const o = T.where( q, t, spot ), here = o.on && abs( X.set( ...T.place( o.s, o.u, 0 ) ).distanceTo( eye ) ) < 260; for ( let i = 0; i < EACH; i ++ ) { const age = ( i + ( t * RATE ) % 1 ) / RATE, k = age * RATE / EACH, w = here ? T.where( q, t - age, spot ) : null; if ( ! w?.on || w.n !== floor( t / q.every + q.phase ) ) { M.makeScale( 0, 0, 0 ); steam.setMatrixAt( e * EACH + i, M ); continue; } const [ x, y, z ] = T.place( w.s, w.u, 5 + 4 * k ), r = ( 0.35 + 1.1 * sqrt( k ) ) * min( 1, ( 1 - k ) * 2.5 ); steam.setMatrixAt( e * EACH + i, M.makeScale( r, r, r ).setPosition( x + 0.5 * sn( floor( t * RATE - i ) * 2.4 ) * k, y, z ) ); } } ); steam.instanceMatrix.needsUpdate = true;
			for ( const { q, each, per, l } of riding ) { const n = l.length / per, base = ( ( t * q.speed ) % each + each ) % each - each; for ( const { t: j, c, o } of l ) { const s = base + j * each + ( c + 0.5 ) * 7; o.visible = s > 3.4 && s < q.len - 3.4; if ( o.visible ) { stand( T, o, q.s + s, q.u, 0 ); o.visible = near( o ); } } void n; }
			for ( const { q, two, W } of lamps ) { const o = T.where( q, t + 1.2, spot ), lit = o.on && abs( o.u ) < W + 26 ? floor( t * 5 ) % 2 : - 1; two.forEach( ( m, i ) => { m.material = glow[ i === lit ? 0 : 1 ]; } ); }
			for ( const { q, o, spin } of pieces ) { const c = crumble( q, t, bit ), h = c.fallen ? - 34 * c.drop ** 2 : - 10 * c.back ** 2, j = c.shake ? 0.07 + 0.1 * c.shake : 0; stand( T, o, q.s + q.len / 2, q.u + j * sn( t * 61 ), h + j * sn( t * 47 + q.u ) ); o.visible = ! ( c.fallen && c.drop >= 1 ) && near( o ); if ( c.fallen ) o.quaternion.multiply( Q.setFromAxisAngle( Z.set( 0, 0, 1 ), spin * c.drop * 0.9 ) ).multiply( Q.setFromAxisAngle( X.set( 1, 0, 0 ), c.drop * 0.5 ) ); else if ( j ) o.quaternion.multiply( Q.setFromAxisAngle( Z.set( 0, 0, 1 ), 0.02 * sn( t * 53 ) ) ); }
			void S1; void cs;

		}
	};

}
