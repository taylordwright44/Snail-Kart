// What's on a track, drawn: bridges, pits, hills, waves, what throws you up, what's in the way, what comes at you, coins, boxes, and
// what's been thrown. Where it all is, is the game's to say (course.js, items.js): here it's only looked up.
//   const V = createCourseView( scene, T, theme )     V.update( eye, gone )     gone: which coins and boxes are taken (items.js)
//   const I = createItemView( scene )                 I.update( T, things )     things: with d by this track
import * as THREE from 'three/webgpu';
import { shared } from './share.js';
import { attribute, color, float, fract, mix, mx_noise_float, positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HANG, LONG_WAVE, clock } from '../game/course.js';
import { BITS, KINDS } from './props.js';
import { U, toon, mottled, molten, pictureOf } from './shade.js';

const SEEN = 330, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), at = {};
const paint = ( g, c ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
const ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1 ) => paint( new THREE.SphereGeometry( r, 18, 12 ).scale( sx, sy, sz ).translate( x, y, z ), c ), rod = ( r0, r1, h, x, y, z, c, n = 14 ) => paint( new THREE.CylinderGeometry( r0, r1, h, n ).translate( x, y, z ), c ), box = ( w, h, d, x, y, z, c ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c );
let mark = null, mats = null; const painted = () => ( mats ??= toon( { rim: 0.35, colorNode: attribute( 'color', 'vec3' ) } ) );
/** how something stands at ( s, u, h ): x across, y up, z ahead */
const stand = ( T, o, s, u, h, turn = 0 ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); if ( turn ) o.quaternion.multiply( Q.setFromAxisAngle( Y.set( 0, 1, 0 ), turn ) ); o.position.set( ...T.place( s, u, h ) ); };

/** a sheep, facing + z */
export const flock = ( bad ) => [ paint( BITS.lump( 0.82, 6 ).scale( 0.98, 0.86, 1.3 ).translate( 0, 1.1, 0 ), bad ? 0x4a3038 : 0xfffaf0 ), ball( 0.36, 0, 1.45, 1.16, bad ? 0x8a1c18 : 0x3a3238, 0.85, 1, 1.25 ), ball( 0.32, 0, 1.8, 0.98, bad ? 0x3a2028 : 0xfffaf0 ), ...[ - 1, 1 ].flatMap( ( d ) => [ ball( 0.16, d * 0.42, 1.55, 1.02, bad ? 0x8a1c18 : 0x3a3238, 1.7, 0.6, 0.8 ), ball( 0.1, d * 0.17, 1.6, 1.5, bad ? 0xffe14a : 0xffffff ), ball( 0.05, d * 0.17, 1.6, 1.59, 0x14080c ), ...( bad ? [ paint( new THREE.TorusGeometry( 0.3, 0.1, 6, 12, 4.4 ).rotateY( Math.PI / 2 ).translate( d * 0.44, 1.78, 0.95 ), 0xffe9c2 ) ] : [] ), ...[ - 0.5, 0.5 ].map( ( z ) => rod( 0.1, 0.09, 0.8, d * 0.36, 0.38, z, bad ? 0x1e1216 : 0x3a3238, 6 ) ) ] ) ].map( ( g ) => { g.deleteAttribute( 'uv' ); return g; } );
// ---- the hazards, each made once: about its own middle, on the ground, facing + z
const SHAPES = {
	ladybug: () => [ ball( 1, 0, 0.75, - 0.1, 0xe8362f, 1.25, 0.85, 1.35 ), ball( 0.62, 0, 0.75, 1.25, 0x23283c ), ...[ - 1, 1 ].flatMap( ( d ) => [ ball( 0.17, d * 0.28, 1.05, 1.72, 0xffffff ), ball( 0.09, d * 0.28, 1.07, 1.86, 0x14213d ), ...[ 0.7, - 0.1, - 0.9 ].map( ( z ) => ball( 0.24, d * 0.72, 1.3 - Math.abs( z ) * 0.18, z, 0x23283c, 1, 0.5, 1 ) ), ...[ 0.8, 0, - 0.8 ].map( ( z ) => ball( 0.2, d * 1.2, 0.18, z, 0x23283c, 1.3, 0.9, 0.8 ) ) ] ), box( 0.07, 0.1, 2.5, 0, 1.58, - 0.1, 0x23283c ) ],
	crab: () => [ ball( 1, 0, 0.8, 0, 0xff5a36, 1.5, 0.75, 1 ), ...[ - 1, 1 ].flatMap( ( d ) => [ rod( 0.06, 0.06, 0.6, d * 0.4, 1.7, 0.4, 0xff8a5c, 6 ), ball( 0.23, d * 0.4, 2.05, 0.4, 0xffffff ), ball( 0.11, d * 0.4, 2.08, 0.6, 0x14213d ), ball( 0.5, d * 1.75, 1.35, 0.75, 0xff5a36, 1, 1.1, 0.8 ), ball( 0.28, d * 1.95, 1.95, 0.85, 0xff8a5c, 0.6, 1.3, 0.6 ), ball( 0.26, d * 1.5, 1.9, 0.85, 0xff8a5c, 0.6, 1.2, 0.6 ), ...[ 0.5, 0, - 0.5 ].map( ( z ) => ball( 0.2, d * 1.55, 0.25, z, 0xe04424, 1.6, 0.9, 0.7 ) ) ] ) ],
	fin: () => [ paint( new THREE.ConeGeometry( 1.25, 2.6, 4 ).scale( 1, 1, 0.22 ).translate( 0, 1, 0 ), 0x5f7a94 ), ball( 1.5, 0, - 0.35, 0, 0x6c8aa6, 1.3, 0.45, 0.8 ), ...[ - 1, 1 ].map( ( d ) => ball( 0.35, 0.95, 0.12, d * 0.6, 0xffffff, 1, 0.6, 0.6 ) ) ],
	gumball: () => [ ball( 1.6, 0, 1.6, 0, 0xff4f9a ), ...[ [ 0, 1 ], [ 1.57, 1 ], [ 3.14, 1 ], [ 4.71, 1 ] ].map( ( [ a ] ) => ball( 0.62, Math.sin( a ) * 1.25, 1.6, Math.cos( a ) * 1.25, 0xfff2f7, Math.abs( Math.cos( a ) ) > 0.5 ? 1 : 0.35, 1, Math.abs( Math.cos( a ) ) > 0.5 ? 0.35 : 1 ) ), ball( 0.62, 0, 2.85, 0, 0xffd23f, 1, 0.35, 1 ), ball( 0.62, 0, 0.35, 0, 0xffd23f, 1, 0.35, 1 ) ],
	snowball: () => [ ball( 1.6, 0, 1.6, 0, 0xf4f9ff ), ...[ [ 0.3, 0.5, 0.9 ], [ 2.4, - 0.4, 0.7 ], [ 4.2, 0.3, 0.8 ], [ 5.3, - 0.6, 0.6 ] ].map( ( [ a, y, r ] ) => ball( r, Math.sin( a ) * 1.12, 1.6 + y * 1.2, Math.cos( a ) * 1.12, 0xcfe2f5 ) ), box( 0.12, 0.12, 1.4, 1.2, 2.4, 0.4, 0x6b4529 ) ],
	donut: () => [ paint( new THREE.TorusGeometry( 1.7, 0.85, 14, 26 ).rotateX( Math.PI / 2 ).translate( 0, 0.85, 0 ), 0xe0a060 ), paint( new THREE.TorusGeometry( 1.7, 0.88, 14, 26 ).rotateX( Math.PI / 2 ).scale( 1, 0.7, 1 ).translate( 0, 1.16, 0 ), 0xff6fb0 ), ...Array.from( { length: 12 }, ( _, i ) => box( 0.13, 0.13, 0.42, Math.sin( i * 0.52 ) * ( 1.5 + i % 3 * 0.3 ), 1.78, Math.cos( i * 0.52 ) * ( 1.5 + i % 3 * 0.3 ), [ 0xffd23f, 0x5fd6c4, 0xffffff ][ i % 3 ] ) ) ],
	icicle: () => [ paint( new THREE.ConeGeometry( 1.7, 5, 7 ).rotateX( Math.PI ).translate( 0, 2.5, 0 ), 0x8fdcff ), paint( new THREE.ConeGeometry( 0.8, 3, 6 ).rotateX( Math.PI ).translate( 1.4, 3.4, 0.4 ), 0xc4efff ), paint( new THREE.ConeGeometry( 0.7, 2.6, 6 ).rotateX( Math.PI ).translate( - 1.3, 3.6, - 0.4 ), 0xc4efff ), ball( 2.1, 0, 5.1, 0, 0xf4f9ff, 1, 0.35, 1 ) ],
	frog: () => [ ball( 1.15, 0, 0.95, - 0.1, 0x2f6ff0, 1.05, 0.75, 1.15 ), ball( 0.95, 0, 0.72, 0.25, 0xffd84a, 1, 0.6, 1 ), ...[ - 1, 1 ].flatMap( ( d ) => [ ball( 0.42, d * 0.55, 1.75, 0.55, 0x2f6ff0 ), ball( 0.31, d * 0.57, 1.82, 0.74, 0xfff2c0 ), ball( 0.16, d * 0.57, 1.84, 1.0, 0x140f18 ), ball( 0.55, d * 1.15, 0.6, - 0.75, 0x1f4fc4, 0.7, 1, 1.3 ), ball( 0.3, d * 1.3, 0.16, 0.1, 0xff8a2b, 1.1, 0.5, 1.9 ), ball( 0.26, d * 0.85, 0.16, 1.05, 0xff8a2b, 1.1, 0.5, 1.4 ), ball( 0.2, d * 0.5, 1.5, - 0.75, 0xffd23f, 1, 0.4, 1 ) ] ) ],
	croc: () => [ ball( 1, 0, 0.25, - 0.6, 0x4f8f3a, 1.05, 0.62, 2 ), ball( 0.62, 0, 0.62, 1.3, 0x4f8f3a, 1.05, 0.7, 1 ), box( 0.95, 0.3, 1.9, 0, 0.62, 2.5, 0x5c9e44 ), box( 0.85, 0.2, 1.7, 0, 0.22, 2.4, 0x3f7a30 ), ball( 0.5, 0, 0.2, - 2.8, 0x4f8f3a, 0.8, 0.7, 2.2 ), ...[ - 1, 1 ].flatMap( ( d ) => [ ball( 0.27, d * 0.36, 1.12, 1.35, 0x5c9e44 ), ball( 0.18, d * 0.38, 1.18, 1.52, 0xffe14a ), ball( 0.09, d * 0.38, 1.18, 1.67, 0x14213d, 0.6, 1.4, 1 ), ball( 0.13, d * 0.26, 0.82, 3.3, 0x3f7a30 ), ...[ 1.9, 2.4, 2.9, 3.35 ].map( ( z ) => paint( new THREE.ConeGeometry( 0.09, 0.28, 5 ).rotateX( Math.PI ).translate( d * 0.46, 0.42, z ), 0xffffff ) ) ] ), ...[ 0.4, - 0.3, - 1, - 1.7, - 2.4, - 3.1 ].map( ( z, i ) => paint( new THREE.ConeGeometry( 0.24, 0.5, 4 ).translate( 0, 0.95 - i * 0.09, z ), 0x3f7a30 ) ) ],
	boulder: () => [ paint( BITS.lump( 1.62, 5, 2 ).translate( 0, 1.6, 0 ), 0x8b8a72 ), ...[ [ 0.4, 0.7, 0.75 ], [ 2.3, - 0.7, 0.7 ], [ 4.3, 0.5, 0.8 ], [ 5.4, - 0.5, 0.6 ] ].map( ( [ a, y, r ] ) => ball( r, Math.sin( a ) * 1.05, 1.6 + y, Math.cos( a ) * 1.05, 0x6f9a48 ) ) ],
	idol: () => [ box( 3.7, 4.2, 3.4, 0, 2.1, 0, 0x8b9377 ), box( 4.1, 0.6, 3.8, 0, 4.4, 0, 0xb9bd9c ), box( 4.1, 0.5, 3.8, 0, 0.25, 0, 0x6f785e ), ...[ 0, Math.PI ].flatMap( ( a ) => BITS.monkey( 0x9aa184, 0xd2d3b0 ).map( ( g ) => { g.deleteAttribute( 'own' ); return g.scale( 1.55, 1.55, 1 ).translate( 0, 2.4, 1.6 ).rotateY( a ); } ) ) ],
	// (from what it hangs, down: 11 m)
	blade: () => [ rod( 0.13, 0.13, HANG - 2.6, 0, - ( HANG - 2.6 ) / 2, 0, 0x6b4a2b, 8 ), ball( 0.45, 0, 0, 0, 0xffc53d ), box( 0.5, 1.5, 0.6, 0, - HANG + 2.9, 0, 0xffc53d ), paint( new THREE.CylinderGeometry( 2.3, 2.3, 0.22, 26, 1, false, - Math.PI / 2, Math.PI ).rotateX( Math.PI / 2 ).translate( 0, - HANG + 2.6, 0 ), 0xb9c4d6 ), paint( new THREE.TorusGeometry( 2.26, 0.13, 5, 26, Math.PI ).rotateZ( Math.PI ).translate( 0, - HANG + 2.6, 0 ), 0xf6fbff ) ],
	spikes: () => [ [ 0, 0 ], ...[ 0, 1, 2, 3, 4, 5 ].map( ( i ) => [ i * 1.047, 0.42 ] ), ...Array.from( { length: 10 }, ( _, i ) => [ i * 0.628 + 0.3, 0.8 ] ) ].flatMap( ( [ a, r ] ) => [ paint( new THREE.ConeGeometry( 0.11, 0.62, 6 ).translate( Math.sin( a ) * r, 0.31, Math.cos( a ) * r ), 0xe8ecf4 ), paint( new THREE.ConeGeometry( 0.045, 0.24, 6 ).translate( Math.sin( a ) * r, 0.505, Math.cos( a ) * r ), 0xe8362f ) ] ),
	// (its shell is its lamp)
	glowsnail: () => [ ball( 0.55, 0, 0.36, 0.5, 0xe6d6ac, 1, 0.65, 2.7 ), ball( 0.48, 0, 0.85, 1.75, 0xf3e6c2 ), ...[ - 1, 1 ].flatMap( ( d ) => [ paint( new THREE.CylinderGeometry( 0.05, 0.07, 0.8, 6 ).rotateZ( - d * 0.35 ).translate( d * 0.28, 1.45, 1.85 ), 0xe6d6ac ), ball( 0.15, d * 0.44, 1.85, 1.85, 0xffffff ), ball( 0.08, d * 0.44, 1.87, 1.98, 0x1a1420 ) ] ), ...[ [ 1.25, 0, 1.35, 0x1fe0cc ], [ 0.95, 0.42, 1.4, 0x7dfff0 ], [ 0.6, 0.78, 1.42, 0x1fe0cc ], [ 0.3, 1, 1.44, 0xeafffb ], [ 0.95, - 0.42, 1.4, 0x7dfff0 ], [ 0.6, - 0.78, 1.42, 0x1fe0cc ] ].map( ( [ r, x, y, c ] ) => ball( r, x, y, - 0.35, c, 0.55 ) ) ],
	puffball: () => [ ball( 1.6, 0, 1.6, 0, 0xffb03a ), ...Array.from( { length: 14 }, ( _, i ) => { const y = 1 - 2 * ( i + 0.5 ) / 14, a = i * 2.4, r = Math.sqrt( 1 - y * y ); return ball( 0.3 + 0.1 * ( i % 3 ), Math.cos( a ) * r * 1.5, 1.6 + y * 1.5, Math.sin( a ) * r * 1.5, 0xfff0d0 ); } ) ],
	ufo: () => [ ball( 1.7, 0, 0.9, 0, 0xc9cfe6, 1, 0.26, 1 ), ball( 1.75, 0, 0.82, 0, 0x7a4dff, 1, 0.14, 1 ), ball( 0.85, 0, 1.15, 0, 0x7df5ff, 1, 0.9, 1 ), ball( 0.36, 0, 1.35, 0, 0x6fe04a, 1, 1.2, 1 ), ...Array.from( { length: 8 }, ( _, i ) => ball( 0.17, Math.sin( i * 0.785 ) * 1.5, 0.92, Math.cos( i * 0.785 ) * 1.5, i % 2 ? 0xffe14a : 0xff5fc8 ) ), rod( 0.5, 0.75, 0.4, 0, 0.5, 0, 0x3b4590 ) ],
	meteor: () => [ paint( BITS.lump( 1.62, 9, 3 ).translate( 0, 1.6, 0 ), 0x8d7fa0 ), ...[ [ 0.4, 0.7, 0.7 ], [ 2.3, - 0.7, 0.62 ], [ 4.3, 0.5, 0.75 ], [ 5.4, - 0.5, 0.55 ], [ 3.3, 0.1, 0.6 ] ].map( ( [ a, y, r ] ) => ball( r, Math.sin( a ) * 1.12, 1.6 + y, Math.cos( a ) * 1.12, 0xff8a3a ) ) ],
	// (dry branches, blown along)
	tumbleweed: () => [ ball( 1.15, 0, 1.6, 0, 0x8a6a34 ), ...Array.from( { length: 11 }, ( _, i ) => paint( new THREE.TorusGeometry( 1.42 + 0.06 * ( i % 3 ), 0.085, 5, 22 ).rotateX( i * 0.9 ).rotateY( i * 1.7 ).translate( 0, 1.6, 0 ), [ 0xc79a52, 0xa87c3e, 0xdcb56a ][ i % 3 ] ) ) ],
	// (a sheep; one with horns, and a look; a thing with wings and a fork)
	sheep: () => flock( false ), ram: () => flock( true ),
	imp: () => [ ball( 0.62, 0, 1.5, 0, 0xd8241a, 0.9, 1.1, 0.85 ), ball( 0.5, 0, 2.45, 0.1, 0xe83a28 ), ...[ - 1, 1 ].flatMap( ( d ) => [ paint( new THREE.ConeGeometry( 0.13, 0.62, 7 ).rotateZ( - d * 0.45 ).translate( d * 0.32, 3.02, 0.1 ), 0xfff0d0 ), ball( 0.15, d * 0.2, 2.55, 0.52, 0xffe14a ), ball( 0.07, d * 0.18, 2.53, 0.65, 0x14080c ), paint( new THREE.ConeGeometry( 0.85, 1.9, 3 ).scale( 1, 1, 0.12 ).rotateZ( d * 1.15 ).translate( d * 1.35, 2.15, - 0.35 ), 0x5a1020 ), ball( 0.2, d * 0.3, 0.8, 0, 0xa81a14, 0.9, 1.8, 0.9 ) ] ), box( 0.5, 0.09, 0.08, 0, 2.26, 0.54, 0x2a0a0c ), ...[ - 0.14, 0.05, 0.18 ].map( ( x ) => paint( new THREE.ConeGeometry( 0.05, 0.13, 4 ).rotateX( Math.PI ).translate( x, 2.2, 0.58 ), 0xffffff ) ), rod( 0.06, 0.06, 2.7, 0.85, 1.7, 0.5, 0x3a2024, 6 ), box( 0.72, 0.08, 0.08, 0.85, 3, 0.5, 0xffb02e ), ...[ - 0.32, 0, 0.32 ].map( ( x ) => paint( new THREE.ConeGeometry( 0.08, 0.6, 5 ).translate( 0.85 + x, 3.3, 0.5 ), 0xffb02e ) ), rod( 0.05, 0.08, 1, 0, 0.9, - 0.8, 0xa81a14, 6 ) ],
	driftlog: () => [ rod( 0.75, 0.85, 5.4, 0, 0, 0, 0x8a5a33, 12 ).rotateZ( Math.PI / 2 ).translate( 0, 0.35, 0 ), ...[ - 2.72, 2.72 ].map( ( x ) => rod( 0.62, 0.62, 0.1, 0, 0, 0, 0xe8bd82, 12 ).rotateZ( Math.PI / 2 ).translate( x, 0.35, 0 ) ), rod( 0.14, 0.2, 1.1, 0.9, 1.2, 0.2, 0x7a4a2b, 7 ), ball( 0.4, 1, 1.8, 0.2, 0x6fa54c ) ],
	coconut: () => [ ball( 1.9, 0, 1.75, 0, 0x7a4f2e, 1, 0.95, 1 ), ball( 1.93, 0, 1.8, 0, 0x8f6138, 0.9, 0.98, 0.9 ), ...[ [ - 0.4, 0.3 ], [ 0.4, 0.3 ], [ 0, - 0.35 ] ].map( ( [ x, y ] ) => ball( 0.28, x, 1.75 + y, 1.72, 0x2e1c10, 1, 1, 0.5 ) ) ]
};
const HAZARDS = { garden: { cross: 'ladybug', roll: 'ladybug', stomp: 'ladybug' }, candy: { cross: 'gumball', roll: 'gumball', stomp: 'donut' }, peaks: { cross: 'snowball', roll: 'snowball', stomp: 'icicle' }, bay: { cross: 'crab', roll: 'coconut', stomp: 'coconut', sea: 'fin' }, jungle: { cross: 'frog', roll: 'boulder', chase: 'boulder', stomp: 'idol', sea: 'croc', swing: 'blade', spikes: 'spikes' }, shrooms: { cross: 'glowsnail', roll: 'puffball', stomp: 'puffball' }, sky: { cross: 'gumball', roll: 'gumball', stomp: 'gumball' }, canyon: { cross: 'tumbleweed', roll: 'tumbleweed', stomp: 'boulder', sea: 'driftlog' }, space: { cross: 'ufo', roll: 'meteor', stomp: 'meteor' }, park: { cross: 'sheep' }, uneasy: { cross: 'sheep' }, hell: { cross: 'ram', bat: 'imp' } }, ROUND = new Set( [ 'tumbleweed', 'puffball', 'gumball', 'snowball', 'boulder', 'meteor' ] );
// (what stands in the way: which of props.js's, and how big for one 1 m round)
const BLOCKS = { garden: [ 'shroom', 0.85 ], candy: [ 'gumdrops', 0.8 ], peaks: [ 'crystals', 0.95 ], bay: [ 'conch', 0.72 ], jungle: [ 'canopy', 0.8 ], shrooms: [ 'puffs', 0.95 ], sky: [ 'balloons', 0.9 ], carnival: [ 'balloons', 0.9 ], canyon: [ 'cactus', 0.78 ], space: [ 'crystals', 0.95 ] }, SPRINGS = { garden: [ 0xe8362f, 0xfff4fb ], candy: [ 0x5fd6c4, 0xffffff ], peaks: [ 0x7a5cff, 0xeafaff ], bay: [ 0xffb52e, 0xffffff ], jungle: [ 0xff7a1f, 0xfff3c4 ], shrooms: [ 0xff3f8e, 0xfff2fb ] };

export function createCourseView( scene, T, theme ) {

	const root = new THREE.Group(), name = T.theme, moving = []; scene.add( root );
	const quads = () => ( { P: [], N: [], U: [], I: [], quad( a, b, c, d, n, uvs ) { const k = this.P.length / 3; this.P.push( ...a, ...b, ...c, ...d ); for ( let i = 0; i < 4; i ++ ) this.N.push( ...n ); this.U.push( ...uvs ); this.I.push( k, k + 1, k + 2, k + 2, k + 1, k + 3 ); }, make() { const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( this.P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( this.N, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( this.U, 2 ) ); g.setIndex( this.I ); return g; } } );
	const add = ( g, m, cast = true ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; root.add( o ); return o; };

	// ---- bridges and narrow ramps: planks, a kerb along each edge, sides and an underside, posts down to what's under them
	const plank = fract( uv().y.div( 1.3 ) ), deckMat = toon( { side: THREE.DoubleSide, colorNode: mix( mix( U.plankA, U.plankB, step( 0.5, fract( uv().y.div( 2.6 ) ) ) ), U.plankA.mul( 0.4 ), step( 0.94, plank ) ) } ), kerbMat = toon( { side: THREE.DoubleSide, colorNode: mix( U.rail, vec3( 1, 0.98, 0.93 ), step( 0.5, fract( uv().y.div( 4 ) ) ) ) } );
	if ( name === 'peaks' ) deckMat.colorNode = mix( mix( color( 0xbfe6ff ), color( 0x8fc8f4 ), step( 0.5, fract( uv().y.div( 2.6 ) ) ) ), color( 0x4a5f9c ), step( 0.94, plank ) ); // (slabs of ice)
	// (the lava's skin, where it bears: dark, its cracks alight)
	const crust = theme.lava ? ( () => { const w = mx_noise_float( vec3( positionWorld.xz.mul( 0.55 ), 2 ) ).add( mx_noise_float( vec3( positionWorld.xz.mul( 1.5 ), 6 ) ).mul( 0.35 ) ).abs(), m = toon( { side: THREE.DoubleSide, rim: 0.1, colorNode: mix( color( 0x3a2428 ), color( 0x54343a ), smoothstep( - 0.1, 0.1, mx_noise_float( vec3( positionWorld.xz.mul( 0.3 ), 9 ) ) ) ) } ); m.emissiveNode = m.emissiveNode.add( vec3( 1, 0.36, 0.04 ).mul( smoothstep( 0.07, 0.02, w ) ).mul( sin( U.time.mul( 1.7 ) ).mul( 0.15 ).add( 0.85 ) ) ); return m; } )() : null;
	if ( name === 'haunted' ) for ( const [ m, k ] of [ [ deckMat, 0.9 ], [ kerbMat, 0.15 ] ] ) m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( k ) ); // (by candlelight)
	// ---- shortcuts: a sign over where each leaves the road, arrows on the road to it, and rails (a deck has kerbs) as far as they hold
	if ( T.shorts.length ) {

		const pic = document.createElement( 'canvas' ); pic.width = 1024; pic.height = 256; const c = pic.getContext( '2d' ); c.fillStyle = '#ffc21f'; c.fillRect( 0, 0, 1024, 256 ); c.fillStyle = '#14213d'; c.fillRect( 16, 16, 992, 224 ); c.fillStyle = '#ffc21f'; c.font = '900 150px "Arial Rounded MT Bold", Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText( 'SHORTCUT', 512, 136, 900 );
		const tex = pictureOf( pic ); tex.anisotropy = 4; const lit = ( m, n, k ) => { m.emissiveNode = m.emissiveNode.add( n.mul( k ) ); return m; }, face = lit( toon( { colorNode: texture( tex, uv() ).rgb, rim: 0 } ), texture( tex, uv() ).rgb, 0.45 ), gold = lit( toon( { color: 0xffc21f } ), color( 0xffc21f ), 0.35 ), dark = toon( { color: 0x14213d } ), red = lit( toon( { color: 0xf25c54 } ), color( 0xf25c54 ), 0.3 );
		for ( const q of T.shorts ) {

			// (the sign: square on to the way in, its posts off the road)
			let at = q.from; while ( Math.abs( q.u( at ) ) - q.wide( at ) - 1.6 < T.at( at ).w && at < q.to ) at += 1;
			const a = T.place( at - 3, q.u( at - 3 ), 0 ), b = T.place( at + 3, q.u( at + 3 ), 0 ), [ x, y, z ] = T.place( at, q.u( at ), 0 ), half = q.wide( at ) + 1.6, G = new THREE.Group(), mesh = ( g, m ) => { const o = new THREE.Mesh( g, m ); o.castShadow = true; G.add( o ); };
			for ( const d of [ - 1, 1 ] ) { mesh( new THREE.CylinderGeometry( 0.32, 0.42, 9, 12 ).translate( d * half, 2.4, 0 ), gold ); mesh( new THREE.SphereGeometry( 0.65, 14, 10 ).translate( d * half, 7.2, 0 ), red ); }
			mesh( new THREE.BoxGeometry( half * 2, half * 0.5, 0.3 ).translate( 0, 5.6, 0 ), [ dark, dark, gold, gold, face, face ] );
			G.position.set( x, y, z ); G.rotation.y = Math.atan2( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] ) + Math.PI; root.add( G );
			// (arrows, along the way in; so far before it too)
			const arrows = quads(); for ( let i = 0; i < 8; i ++ ) { const s = at - 9 - i * 9, pt = ( ds, du ) => T.place( s + ds, q.u( s + ds ) + du, 0.09 ), n = T.at( s ).n; for ( const d of [ - 1, 1 ] ) arrows.quad( ...( d > 0 ? [ pt( 2.6, 0 ), pt( 0, 2.1 ), pt( 4.4, 0 ), pt( 1.8, 2.1 ) ] : [ pt( 0, - 2.1 ), pt( 2.6, 0 ), pt( 1.8, - 2.1 ), pt( 4.4, 0 ) ] ), n, [ 0, 0, 1, 0, 0, 1, 1, 1 ] ); }
			const paint = lit( toon( { side: THREE.DoubleSide, rim: 0, color: 0xffc21f } ), color( 0xffc21f ), 0.4 ); add( arrows.make(), paint, false );
			if ( ! q.look && ! q.caps ) continue;
			const bars = quads(), posts = [];
			for ( const d of [ - 1, 1 ] ) {

				let was = null; const out = d === q.side;
				for ( let s = q.from; s <= q.to; s += 1 ) {

					const u = q.u( s ) + d * ( q.wide( s ) + 0.15 ), on = Math.abs( u ) > q.edge( s ) + ( out ? 0 : 0.6 ) && ( out || ! q.open( s ) ); if ( ! on ) { was = null; continue; }
					const o = T.at( s ), p = [ [ - 0.16, 0.62 ], [ 0.16, 0.62 ], [ 0.16, 0.94 ], [ - 0.16, 0.94 ] ].map( ( [ x, y ] ) => T.place( s, u + x, y ) );
					if ( was ) for ( let j = 0; j < 4; j ++ ) { const k = ( j + 1 ) % 4, n = j % 2 ? o.r.map( ( v ) => ( j === 1 ? v : - v ) ) : o.n.map( ( v ) => ( j ? v : - v ) ); bars.quad( was[ j ], was[ k ], p[ j ], p[ k ], n, [ 0, s, 1, s, 0, s, 1, s ] ); }
					if ( Math.round( s - q.from ) % 5 === 0 ) { const m = new THREE.Object3D(); stand( T, m, s, u, 0 ); m.updateMatrix(); posts.push( rod( 0.2, 0.24, 1.9, 0, 0, 0, q.caps ? 0xffeedd : 0x7a4a2b, 8 ).applyMatrix4( m.matrix ) ); }
					was = p;

				}

			}
			const stripe = mix( color( 0xffc21f ), vec3( 1, 0.98, 0.93 ), step( 0.5, fract( uv().y.div( 4 ) ) ) ); add( bars.make(), lit( toon( { side: THREE.DoubleSide, colorNode: stripe } ), stripe, q.caps ? 0.35 : 0.1 ) ); if ( posts.length ) add( mergeGeometries( posts ), painted() );

		}

	}
	// (what's over the road of a way that leaves it isn't drawn: { u, w } of the rest)
	const beyond = ( q, s, { u, w } ) => { const e = q.edge( s ) - 0.02, a = Math.min( u * q.side + w - 0.1, Math.max( u * q.side - w, e - 3 ) ), b = u * q.side + w; return { u: q.side * ( a + b ) / 2, w: ( b - a ) / 2 }; };
	// (a fallen tree: worn flat along its top, bark round the rest, its cut ends)
	const log = ( q ) => {

		const bark = quads(), wood = quads(), ends = quads(), N = 9, n = Math.ceil( q.len ); let was = null;
		for ( let i = 0; i <= n; i ++ ) {

			const s = q.s + q.len * i / n, { h } = q.at( s ), { u, w } = beyond( q.short, s, q.at( s ) ), o = T.at( s ), R = w * 1.04 + 0.12 * Math.sin( i * 0.7 ), ring = Array.from( { length: N + 1 }, ( _, j ) => { const a = Math.PI * j / N; return T.place( s, u - Math.cos( a ) * ( j % N ? R : w ), h - ( j % N ? 0.25 + Math.sin( a ) * R * 0.95 : - 0.02 ) ); } ), now = { s, ring, mid: T.place( s, u, h - 1 ) };
			if ( was ) { wood.quad( was.ring[ 0 ], was.ring[ N ], ring[ 0 ], ring[ N ], o.n, [ - w, was.s, w, was.s, - w, s, w, s ] ); for ( let j = 0; j < N; j ++ ) { const a = Math.PI * ( j + 0.5 ) / N; bark.quad( was.ring[ j ], was.ring[ j + 1 ], ring[ j ], ring[ j + 1 ], o.r.map( ( c, m ) => - Math.cos( a ) * c - Math.sin( a ) * o.n[ m ] ), [ j, was.s, j + 1, was.s, j, s, j + 1, s ] ); } }
			if ( i === 0 || i === n ) for ( let j = 0; j < N; j ++ ) ends.quad( now.mid, now.mid, ring[ j ], ring[ j + 1 ], o.f.map( ( c ) => ( i ? c : - c ) ), [ 0, 0, 0, 0, 0, 1, 0, 1 ] );
			was = now;

		}
		const line = fract( uv().x.mul( 1.3 ).add( sin( uv().y.mul( 0.35 ) ).mul( 0.25 ) ) );
		add( bark.make(), toon( { side: THREE.DoubleSide, colorNode: mix( color( 0x7a4a2b ), color( 0x4f2d18 ), step( 0.72, fract( uv().x.add( sin( uv().y.mul( 0.9 ) ).mul( 0.3 ) ) ) ) ) } ) );
		add( wood.make(), toon( { side: THREE.DoubleSide, colorNode: mix( color( 0xd9a566 ), color( 0xb98246 ), step( 0.86, line ) ) } ) );
		add( ends.make(), toon( { side: THREE.DoubleSide, colorNode: mix( color( 0xe8bd82 ), color( 0xb98246 ), step( 0.6, fract( uv().y.mul( 4 ) ) ) ) } ) );

	};
	for ( const q of T.tops ) {

		if ( q.ramp && ! q.w || q.train ) continue; const STEP = q.short ? 1 : 2.5; if ( q.look === 'log' ) { log( q ); continue; }
		for ( let a = 0; a < q.len; a += 60 ) {

			const top = quads(), rim = quads(), n = Math.ceil( Math.min( 60, q.len - a ) / STEP ), posts = []; let was = null;
			for ( let i = 0; i <= n; i ++ ) {

				const s = q.s + a + Math.min( 60, q.len - a ) * i / n, { u, w, h } = q.at( Math.min( s, q.s + q.len - 1e-3 ) ), low = q.ramp ? 0 : h - 0.7, o = T.at( s ), pt = ( x, y ) => T.place( s, x, y );
				const now = { s, o, l: pt( u - w, h + 0.02 ), r: pt( u + w, h + 0.02 ), L: pt( u - w, low ), R: pt( u + w, low ), kerb: [ - 1, 1 ].map( ( d ) => [ pt( u + d * w, h ), pt( u + d * w, h + 0.55 ), pt( u + d * ( w + 0.35 ), h + 0.55 ), pt( u + d * ( w + 0.35 ), low ) ] ) };
				if ( was ) {

					const v = [ - w, was.s, w, was.s, - w, s, w, s ]; top.quad( was.l, was.r, now.l, now.r, o.n, v ); if ( ! q.ramp ) top.quad( was.L, was.R, now.L, now.R, o.n.map( ( c ) => - c ), v );
					if ( q.ramp ) for ( const [ A, B ] of [ [ 'l', 'L' ], [ 'r', 'R' ] ] ) top.quad( was[ A ], was[ B ], now[ A ], now[ B ], o.r.map( ( c ) => ( A === 'l' ? - c : c ) ), v );
					else [ - 1, 1 ].forEach( ( d, j ) => { if ( q.short && ( u + d * w ) * q.short.side < ( o.wall > o.w + 5 ? o.w + 0.7 : o.wall ) ) return; /* (none across the road) */ const A = was.kerb[ j ], B = now.kerb[ j ], e = [ 0, was.s, 1, was.s, 0, s, 1, s ]; rim.quad( A[ 0 ], A[ 1 ], B[ 0 ], B[ 1 ], o.r.map( ( c ) => - d * c ), e ); rim.quad( A[ 1 ], A[ 2 ], B[ 1 ], B[ 2 ], o.n, e ); rim.quad( A[ 2 ], A[ 3 ], B[ 2 ], B[ 3 ], o.r.map( ( c ) => d * c ), e ); } );

				}
				was = now;
				if ( name === 'casino' && ! q.ramp && ! q.look && i % 8 === 4 && h > 2 ) { const m = new THREE.Object3D(); stand( T, m, s, 0, h - 1.1 ); m.updateMatrix(); posts.push( box( o.wall + 1.1 + w, 0.7, 0.9, ( o.wall + 1.1 - w ) / 2, 0, 0, 0x7d2fd6 ).applyMatrix4( m.matrix ) ); } // (a street runs under it: its legs are out by the left wall, clear of who leaps off a truck on the right)
				if ( ! q.ramp && q.look !== 'mouth' && i % 8 === 4 && h > 2 ) for ( const d of name === 'casino' && ! q.look ? [ - 1 ] : [ - 1, 1 ] ) { const tall = h + 4, m = new THREE.Object3D(); stand( T, m, s, name === 'casino' && ! q.look ? d * ( o.wall + 0.7 ) : u + d * ( w - 0.4 ), h - 0.6 - tall / 2 ); m.updateMatrix(); posts.push( rod( 0.38, 0.5, tall, 0, 0, 0, theme.tiles.wall ?? 0xffffff, 10 ).applyMatrix4( m.matrix ) ); }

			}
			if ( q.ramp ) { const s = q.s + q.len, { u, w, h } = q.at( s ), o = T.at( s ); top.quad( T.place( s, u - w, h ), T.place( s, u + w, h ), T.place( s, u - w, 0 ), T.place( s, u + w, 0 ), o.f, [ - w, 0, w, 0, - w, 3, w, 3 ] ); }
			add( top.make(), q.look === 'crust' ? crust : deckMat ); if ( rim.P.length ) add( rim.make(), kerbMat ); if ( posts.length ) add( mergeGeometries( posts ), painted() );

		}

	}
	// ---- pits: a striped rim, walls going down into the dark
	const holes = T.holes.filter( ( h ) => h.w <= 50 && ! h.every ); if ( holes.length ) {

		const pit = quads(), rim = quads();
		for ( const h of holes ) {

			const thin = !! T.inside( T.coasters, h.s ), D = thin ? 0.9 : 3; // (a coaster's planks: right through, and out below)
			const n = Math.ceil( h.len / 2 ), a = h.u - h.w, b = h.u + h.w; let was = null;
			for ( let i = 0; i <= n; i ++ ) { const s = h.s + h.len * i / n, o = T.frame( s, h.u ), now = { s, a: T.place( s, a, 0 ), b: T.place( s, b, 0 ), A: T.place( s, a, - D ), B: T.place( s, b, - D ), ra: T.place( s, a - 0.45, 0.05 ), rb: T.place( s, b + 0.45, 0.05 ), ia: T.place( s, a, 0.05 ), ib: T.place( s, b, 0.05 ) }; if ( was ) { const v = [ 0, 0, D, 0, 0, 0, D, 0 ]; pit.quad( was.a, was.A, now.a, now.A, o.r, v ); pit.quad( was.b, was.B, now.b, now.B, o.r.map( ( c ) => - c ), v ); if ( ! thin ) pit.quad( was.A, was.B, now.A, now.B, o.n, [ D, 0, D, 0, D, 0, D, 0 ] ); const e = [ 0, was.s, 1, was.s, 0, s, 1, s ]; rim.quad( was.ra, was.ia, now.ra, now.ia, o.n, e ); rim.quad( was.ib, was.rb, now.ib, now.rb, o.n, e ); } was = now; }
			for ( const [ s, d ] of [ [ h.s, 1 ], [ h.s + h.len, - 1 ] ] ) { const o = T.frame( s, h.u ); pit.quad( T.place( s, a, 0 ), T.place( s, a, - D ), T.place( s, b, 0 ), T.place( s, b, - D ), o.f.map( ( c ) => d * c ), [ 0, 0, D, 0, 0, 0, D, 0 ] ); rim.quad( T.place( s - ( d > 0 ? 0.45 : 0 ), a - 0.45, 0.05 ), T.place( s - ( d > 0 ? 0.45 : 0 ), b + 0.45, 0.05 ), T.place( s + ( d > 0 ? 0 : 0.45 ), a - 0.45, 0.05 ), T.place( s + ( d > 0 ? 0 : 0.45 ), b + 0.45, 0.05 ), o.n, [ 0, 0, 0, h.w * 2, 0, 0, 0, h.w * 2 ] ); }

		}
		const dark = toon( { side: THREE.DoubleSide, rim: 0, colorNode: mix( U.side, vec3( 0.02, 0.015, 0.05 ), smoothstep( 0.15, 1.9, uv().x ) ) } ); add( pit.make(), dark, false );
		const edge = toon( { side: THREE.DoubleSide, rim: 0, colorNode: mix( vec3( 1, 0.76, 0.1 ), vec3( 0.13, 0.13, 0.22 ), step( 0.5, fract( uv().y.div( 1.8 ) ) ) ) } ); if ( theme.lume ) edge.emissiveNode = edge.emissiveNode.add( edge.colorNode.mul( 0.55 ) ); add( rim.make(), edge, false );

	}
	// ---- hills: the ground's own colours, paler up
	if ( T.mounds.length ) {

		const geos = T.mounds.map( ( m ) => { const R = 9, A = 36, P = [], Up = [], Uv = [], I = []; for ( let i = 0; i <= R; i ++ ) for ( let j = 0; j <= A; j ++ ) { const d = i / R, a = j / A * Math.PI * 2, s = m.s + Math.cos( a ) * d * m.r, u = m.u + Math.sin( a ) * d * m.r; P.push( ...T.place( s, u, m.h * ( 0.5 + 0.5 * Math.cos( Math.PI * d ) ) + ( i === R ? - 0.05 : 0.02 ) ) ); Up.push( 1 - d ); Uv.push( u, s ); if ( i && j ) { const k = i * ( A + 1 ) + j; I.push( k - A - 2, k - A - 1, k - 1, k - 1, k - A - 1, k ); } } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'up', new THREE.Float32BufferAttribute( Up, 1 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); g.computeVertexNormals(); if ( g.attributes.normal.getY( 0 ) < 0 ) { const x = g.index.array; for ( let t = 0; t < x.length; t += 3 ) [ x[ t ], x[ t + 1 ] ] = [ x[ t + 1 ], x[ t ] ]; g.computeVertexNormals(); } return g; } );
		const up = attribute( 'up', 'float' ), base = name === 'bay' ? mix( mottled( U.field, uv() ).mul( 1.1 ), mottled( vec3( 0.84, 0.71, 0.45 ), uv() ), smoothstep( - 4, - 9, positionWorld.y ) ) : mottled( U.field, uv() ).mul( 1.1 ), ring = step( 0.5, fract( up.mul( 3 ).add( 0.25 ) ) );
		add( mergeGeometries( geos ), toon( { rim: 0.2, side: THREE.DoubleSide, colorNode: mix( base, base.mul( 1.22 ).add( 0.05 ), ring.mul( smoothstep( 0.02, 0.1, up ) ) ) } ), false );

	}
	// ---- what throws you up
	if ( T.springs.length && name !== 'sky' ) { // (there: fans, wind-view.js)

		const [ a, b ] = SPRINGS[ name ] ?? SPRINGS.garden, g = mergeGeometries( [ rod( 0.6, 0.72, 0.5, 0, 0.2, 0, 0xf6e6d6 ), ball( 1, 0, 0.42, 0, a, 1, 0.36, 1 ), ...[ 0, 1, 2, 3, 4 ].map( ( i ) => ball( 0.2, Math.sin( i * 1.257 ) * 0.62, 0.68, Math.cos( i * 1.257 ) * 0.62, b, 1, 0.45, 1 ) ), ball( 0.26, 0, 0.77, 0, b, 1, 0.4, 1 ) ] ), mat = toon( { rim: 0.4, colorNode: attribute( 'color', 'vec3' ) } ); mat.positionNode = positionLocal.mul( vec3( 1, sin( U.time.mul( 5 ) ).mul( 0.14 ).add( 1 ), 1 ) );
		for ( const q of T.springs ) { const m = add( g, mat ); stand( T, m, q.s, q.u, 0 ); m.scale.setScalar( q.r ); }

	}
	// ---- what's in the way
	if ( T.rocks.length ) { const [ kind, k ] = BLOCKS[ name ] ?? BLOCKS.garden, own = attribute( 'own', 'float' ), things = {}, g = mergeGeometries( KINDS[ kind ]() ), sea = mergeGeometries( KINDS.rock() ), tints = theme.tints?.[ kind ] ?? theme.leaves, mat = ( c ) => toon( { rim: 0.25, colorNode: mix( attribute( 'color', 'vec3' ), color( c ), own.min( 1 ) ) } ), ms = tints.slice( 0, 4 ).map( mat ), grey = mat( name === 'candy' ? 0xffd9ec : theme.lume ? 0x7d78b8 : name === 'canyon' ? 0xb0563a : 0xa39a8c ); if ( theme.lume ) grey.emissiveNode = grey.emissiveNode.add( grey.colorNode.mul( 0.3 ) ); if ( theme.lume ) for ( const m of ms ) m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( own ).mul( 0.6 ) ); T.rocks.forEach( ( q, i ) => { if ( q.h !== undefined || q.tall || name === 'bay' && ( T.at( q.s ).y < - 6 || q.look === 'wreck' ) /* (deep-view.js) */ || name === 'casino' || name === 'haunted' ) return; /* (casino-view.js, haunted-view.js) */ if ( T.def.mood !== undefined ) { const id = q.look ?? 'bale', m = add( things[ id ] ??= mergeGeometries( KINDS[ id ]() ), ms[ i % ms.length ] ); stand( T, m, q.s, q.u, T.inside( T.seas, T.wrap( q.s ) ) ? - 1.4 : - 0.1, i * 1.7 ); m.scale.setScalar( q.r * ( id === 'bale' ? 0.95 : 0.85 ) ); return; } const wet = q.look || T.inside( T.seas, T.wrap( q.s ) ), m = add( wet ? sea : g, wet ? grey : ms[ i % ms.length ] ); stand( T, m, q.s, q.u, wet ? - 0.6 : - 0.1, i * 1.7 ); m.scale.setScalar( q.r * ( wet ? 0.42 : k ) ); } ); }

	// ---- the gate to the air
	for ( const q of T.airs ) if ( q.w && ! q.land ) { const m = add( new THREE.TorusGeometry( q.w + 0.6, 0.42, 10, 44 ), toon( { rim: 0.5, colorNode: mix( color( 0x35b6ff ), vec3( 1 ), step( 0.5, fract( uv().x.mul( 12 ).add( U.time.mul( 0.8 ) ) ) ) ) } ) ), r = T.tops.find( ( g ) => g.ramp && Math.abs( g.s + g.len - q.s ) < 90 && g.w ); m.material.emissiveNode = m.material.emissiveNode.add( m.material.colorNode.mul( 0.3 ) ); stand( T, m, r ? r.s + r.len : q.s, q.u ?? 0, ( r?.rise ?? 0 ) + 1.4 ); }

	// ---- waves: a crest lies straight across, so each is one shape, moved
	const waves = []; if ( T.waves.length ) {

		const shape = ( () => { const P = [], K = [], I = [], N = 14, W = 10; for ( let i = 0; i <= N; i ++ ) for ( let j = 0; j <= W; j ++ ) { const z = ( i / N * 2 - 1 ), x = j / W * 2 - 1; P.push( x, 0.5 + 0.5 * Math.cos( Math.PI * z ), z * LONG_WAVE ); K.push( 0.5 + 0.5 * Math.cos( Math.PI * z ) ); if ( i && j ) { const k = i * ( W + 1 ) + j; I.push( k - W - 2, k - 1, k - W - 1, k - 1, k, k - W - 1 ); } } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'crest', new THREE.Float32BufferAttribute( K, 1 ) ); g.setIndex( I ); g.computeVertexNormals(); return g; } )();
		const made = ( w ) => { const c = attribute( 'crest', 'float' ), n = mx_noise_float( vec3( positionWorld.xz.mul( 0.35 ), U.time.mul( 0.8 ) ) ), mat = toon( { rim: 0.2, side: THREE.DoubleSide, colorNode: mix( mix( color( w[ 2 ] ), color( w[ 1 ] ), smoothstep( 0.25, 0.35, c.add( n.mul( 0.15 ) ) ) ), color( name === 'haunted' ? 0xff7a78 : 0xffffff ), smoothstep( 0.86, 0.9, c.add( n.mul( 0.12 ) ) ) ) } ); return mat; }, sea = theme.lava ? molten( positionWorld.xz, attribute( 'crest', 'float' ).sub( 0.55 ).max( 0 ).mul( 1.6 ), { side: THREE.DoubleSide } ) : made( theme.sea ?? [ 0x58dcd2, 0x22b4dc, 0x1787cf ] ), white = name === 'jungle' ? made( [ 0x74ecec, 0x22b8c8, 0x1190a8 ] ) : sea; if ( white !== sea ) white.emissiveNode = white.colorNode.mul( 0.3 ); // (the jungle's white water isn't its crocodile river's green)
		for ( const q of T.waves ) for ( let i = 0; i < Math.ceil( q.len / q.every ) + 1; i ++ ) { const m = add( shape, T.at( q.s + q.len / 2 ).flow ? white : sea, false ); m.frustumCulled = false; waves.push( { q, i, m } ); }

	}
	// ---- what comes at you
	const made = new Map(), shape = ( id ) => { if ( ! made.has( id ) ) made.set( id, mergeGeometries( SHAPES[ id ]().map( ( g ) => { g.deleteAttribute( 'uv' ); return g; } ) ) ); return made.get( id ); }, looks = HAZARDS[ name ] ?? HAZARDS.garden;
	const under = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false } ); under.colorNode = vec3( 0.05, 0.05, 0.12 ); under.opacityNode = float( 0.45 );
	const foam = theme.lava ? molten( uv().mul( vec2( 9, 5 ) ).sub( vec2( 0, U.time.mul( 7 ) ) ), float( 0.35 ) ) : toon( { rim: 0.3, colorNode: mix( color( name === 'haunted' ? 0xff7a78 : 0xffffff ), color( ( theme.sea ?? [ 0x58dcd2 ] )[ 0 ] ), step( 0.55, fract( uv().y.mul( 3 ).sub( U.time.mul( 2.2 ) ).add( uv().x.mul( 6 ).sin().mul( 0.15 ) ) ) ) ) } );
	const lamp = theme.lume ? toon( { rim: 0.35, colorNode: attribute( 'color', 'vec3' ) } ) : null; if ( lamp ) lamp.emissiveNode = lamp.emissiveNode.add( lamp.colorNode.mul( 0.5 ) );
	for ( const q of T.hazards ) {

		if ( q.look === 'guardian' || q.look === 'pillar' ) continue; // (palace-view.js)
		if ( [ 'clam', 'jelly', 'arm', 'bomb', 'twister', 'mine', 'wall', 'swan', 'train', 'crossing', 'wheel', 'comet', 'car', 'die', 'orb', 'slot', 'flipper', 'rune' ].includes( q.kind ) || name === 'casino' || name === 'haunted' && q.kind !== 'geyser' ) continue; // (canyon-view.js, wind-view.js, fair-view.js, space-view.js, casino-view.js, haunted-view.js)
		if ( q.kind === 'geyser' ) { const m = add( new THREE.CylinderGeometry( 0.8, 1, 1, 18, 1 ).translate( 0, 0.5, 0 ), foam ), r = add( new THREE.TorusGeometry( 1, 0.12, 8, 30 ).rotateX( Math.PI / 2 ), kerbMat, false ); stand( T, m, q.s, q.u, - 0.2 ); stand( T, r, q.s, q.u, 0.15 ); r.scale.setScalar( q.r ); moving.push( { q, m, r } ); continue; }
		if ( q.kind === 'spikes' ) { // (a plate with a painted rim, and they come up through it)

			const m = add( shape( 'spikes' ), painted() ), p = add( new THREE.CircleGeometry( 1, 30 ).rotateX( - Math.PI / 2 ), toon( { rim: 0, colorNode: mix( color( 0x5b604f ), color( 0x777d68 ), step( 0.5, fract( uv().sub( 0.5 ).length().mul( 7 ) ) ) ) } ), false ), r = add( new THREE.TorusGeometry( 1, 0.06, 6, 34 ).rotateX( Math.PI / 2 ), kerbMat, false );
			for ( const o of [ p, r ] ) { stand( T, o, q.s, q.u, 0.05 ); o.scale.setScalar( q.r ); } m.scale.set( q.r, q.r * 1.1, q.r ); moving.push( { q, m, id: 'spikes' } ); continue;

		}
		if ( q.kind === 'swing' ) { // (two posts, a beam across, and from that it hangs)

			const w = T.wall( q.s ) + 1.6, deep = T.inside( T.opens, T.wrap( q.s ) ) ? 26 : 5, m = add( shape( 'blade' ), painted() ), f = add( mergeGeometries( [ ...[ - 1, 1 ].flatMap( ( d ) => [ rod( 0.75, 0.95, HANG + deep, d * w, ( HANG - deep ) / 2, 0, 0x7a4a2b, 10 ), rod( 1.02, 1.02, 0.5, d * w, HANG * 0.45, 0, 0x21b8a6 ), rod( 1.02, 1.02, 0.5, d * w, HANG * 0.8, 0, 0xe8362f ), ball( 1.05, d * w, HANG + 0.5, 0, 0xffc53d ) ] ), box( w * 2 + 3, 0.9, 1.1, 0, HANG + 0.5, 0, 0x8a5a33 ) ] ), painted() );
			stand( T, f, q.s, 0, 0 ); moving.push( { q, m, id: 'blade' } ); continue;

		}
		const id = T.inside( T.seas, T.wrap( q.s ) ) ? looks.sea ?? looks.cross : looks[ q.kind ], m = add( shape( id ), theme.lume ? lamp : painted() ); m.scale.setScalar( q.r / 1.6 * ( id === 'ladybug' || id === 'crab' ? 1.15 : 1 ) );
		const shade = q.kind === 'stomp' ? add( new THREE.CircleGeometry( q.r, 26 ).rotateX( - Math.PI / 2 ), under, false ) : null; if ( shade ) { shade.receiveShadow = false; stand( T, shade, q.s, q.u, 0.06 ); }
		moving.push( { q, m, id, shade, roll: 0, was: null } );

	}
	// ---- coins and boxes
	const few = 40, sets = []; const coinGeo = ( () => { const g = new THREE.CylinderGeometry( 0.55, 0.55, 0.13, 16 ).rotateX( Math.PI / 2 ), k = []; for ( const z of [ - 0.075, 0.075 ] ) k.push( paint( new THREE.TorusGeometry( 0.27, 0.065, 4, 9, 5 ).translate( 0.02, 0, z ), 0xfff3b0 ), paint( new THREE.TorusGeometry( 0.12, 0.055, 4, 6 ).translate( 0.05, 0.03, z ), 0xfff3b0 ) ); return mergeGeometries( [ paint( g, 0xffbe1a ), ...k ] ); } )();
	const coinMat = toon( { rim: 0.6, colorNode: attribute( 'color', 'vec3' ) } ); coinMat.emissiveNode = coinMat.emissiveNode.add( coinMat.colorNode.mul( 0.32 ) );
	const q0 = mark ?? ( () => { // (its numbers, not the canvas itself: copying that waited for all that was still being made ready)
 const c = document.createElement( 'canvas' ); c.width = c.height = 128; const x = c.getContext( '2d' ); x.fillStyle = '#ffffff'; x.fillRect( 0, 0, 128, 128 ); x.strokeStyle = '#14213d'; x.lineWidth = 9; x.strokeRect( 5, 5, 118, 118 ); x.font = '900 96px "Arial Rounded MT Bold", Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeText( '?', 64, 70 ); x.fillStyle = '#fff'; x.fillText( '?', 64, 70 ); return mark = pictureOf( c ); } )();
	const boxMat = toon( { rim: 0.4 } ); { const hue = fract( U.time.mul( 0.25 ).add( attribute( 'by', 'float' ).mul( 0.13 ) ).add( positionGeometry.y.mul( 0.18 ) ) ).mul( 6.283 ), rainbow = vec3( hue.sin(), hue.add( 2.09 ).sin(), hue.add( 4.19 ).sin() ).mul( 0.42 ).add( 0.62 ); boxMat.colorNode = texture( q0, uv() ).rgb.mul( rainbow ); boxMat.emissiveNode = boxMat.emissiveNode.add( boxMat.colorNode.mul( 0.35 ) ); }
	const boxGeo = new THREE.BoxGeometry( 1.5, 1.5, 1.5 );
	// (a blaster's box: dark, eight-sided, a gun of light on it)
	const gunGeo = new THREE.BoxGeometry( 1.75, 1.75, 1.75 ), gunMat = toon( { rim: 0.4 } ); if ( T.blasters.length ) { const c = document.createElement( 'canvas' ); c.width = c.height = 128; const x = c.getContext( '2d' ); x.fillStyle = '#10243a'; x.fillRect( 0, 0, 128, 128 ); x.strokeStyle = '#4dff7a'; x.lineWidth = 12; x.strokeRect( 7, 7, 114, 114 ); x.fillStyle = '#4dff7a'; x.strokeStyle = '#eafff0'; x.lineWidth = 4; x.beginPath(); for ( const [ a, b ] of [ [ 24, 46 ], [ 84, 46 ], [ 84, 38 ], [ 106, 38 ], [ 106, 68 ], [ 84, 68 ], [ 84, 62 ], [ 62, 62 ], [ 54, 94 ], [ 32, 94 ], [ 38, 62 ], [ 24, 62 ] ] ) x.lineTo( a, b ); x.closePath(); x.fill(); x.stroke(); const pic = pictureOf( c ), up = texture( pic, uv() ).rgb; gunMat.colorNode = up; gunMat.emissiveNode = gunMat.emissiveNode.add( up.mul( sin( U.time.mul( 5 ) ).mul( 0.2 ).add( 0.75 ) ) ); }
	for ( const [ key, list, geo, mat ] of [ [ 'coins', T.coins, coinGeo, coinMat ], [ 'boxes', T.boxes, boxGeo, boxMat ], [ 'blasters', T.blasters, gunGeo, gunMat ] ] ) {

		const order = list.map( ( c, i ) => i ).sort( ( a, b ) => list[ a ].s - list[ b ].s );
		for ( let a = 0; a < order.length; a += few ) { const ids = order.slice( a, a + few ), g = shared( geo ), m = new THREE.InstancedMesh( g, mat, ids.length ); g.setAttribute( 'by', new THREE.InstancedBufferAttribute( new Float32Array( ids.map( ( i ) => i * 0.35 ) ), 1 ) ); m.castShadow = true; const put = new THREE.Object3D(); sets.push( { key, ids, m, on: new Uint8Array( ids.length ).fill( 1 ), base: ids.map( ( i ) => { stand( T, put, list[ i ].s, list[ i ].u, list[ i ].h ); put.updateMatrix(); return put.matrix.clone(); } ) } ); ids.forEach( ( _, i ) => m.setMatrixAt( i, sets.at( - 1 ).base[ i ] ) ); m.computeBoundingSphere(); root.add( m ); }

	}
	let seenV = - 1;
	const near = ( m, eye, far = SEEN ) => m.position.distanceToSquared( eye ) < far * far;
	return {
		root,
		update( eye, gone = null ) {

			const t = clock.t;
			for ( const { q, i, m } of waves ) { const x = ( ( ( i * q.every - t * q.speed ) % ( q.every * Math.ceil( q.len / q.every + 1 ) ) ) + q.every * Math.ceil( q.len / q.every + 1 ) ) % ( q.every * Math.ceil( q.len / q.every + 1 ) ), h = q.high * Math.max( 0, Math.min( 1, x / 12, ( q.len - x ) / 12 ) ); m.visible = h > 0.02 && x < q.len; if ( ! m.visible ) continue; stand( T, m, q.s + x, 0, - 0.03 ); m.visible = near( m, eye ); m.scale.set( T.wall( q.s + x ) + 3, h, 1 ); }
			for ( const h of moving ) {

				const o = T.where( h.q, t, spot ); if ( h.r ) { h.m.visible = near( h.r, eye ); if ( h.m.visible ) { const k = o.k > 0.5 ? Math.min( 1, ( o.k - 0.5 ) * 12, ( 1 - o.k ) * 12 ) : 0.03 + 0.05 * Math.max( 0, Math.sin( o.k * 60 ) * o.k ); h.m.scale.set( h.q.r * 0.9, 7.5 * k + 0.1, h.q.r * 0.9 ); } continue; }
				if ( h.id === 'blade' ) { stand( T, h.m, h.q.s, h.q.u, HANG + 0.2 ); h.m.quaternion.multiply( Q.setFromAxisAngle( Z.set( 0, 0, 1 ), - o.a ) ); h.m.visible = near( h.m, eye ); continue; }
				if ( h.id === 'spikes' ) { const k = o.k, up = k < 0.42 ? 0 : k < 0.5 ? 0.22 * ( k - 0.42 ) / 0.08 : k < 0.6 ? 0.22 : k < 0.63 ? 0.22 + 0.78 * ( k - 0.6 ) / 0.03 : k < 0.92 ? 1 : ( 1 - k ) / 0.08; stand( T, h.m, h.q.s, h.q.u, ( up - 1 ) * 0.7 * h.q.r ); h.m.visible = up > 0 && near( h.m, eye ); continue; }
				const f = h.q.kind === 'stomp' ? 0 : T.floor( o.s, o.u, 1 ) ?? - 30, across = h.q.kind === 'cross'; stand( T, h.m, o.s, o.u, o.h + f, across && ! ROUND.has( h.id ) ? ( o.v < 0 ) === ( h.id !== 'crab' ) || h.id === 'crab' ? ( h.id === 'crab' ? Math.PI : Math.PI / 2 ) : - Math.PI / 2 : h.q.kind === 'roll' ? Math.PI : 0 ); h.m.visible = near( h.m, eye ) && f > - 20;
				if ( h.id === 'crab' ) h.m.position.y += Math.abs( Math.sin( t * 9 ) ) * 0.18; if ( h.id === 'frog' ) h.m.position.y += Math.abs( Math.sin( t * 5 ) ) * 0.9; if ( h.id === 'ladybug' ) h.m.position.y += Math.abs( Math.sin( t * 11 ) ) * 0.1;
				if ( ROUND.has( h.id ) ) { // (rolled about its middle)

					const r = h.q.r; h.roll = ( across ? - ( o.u - h.q.u ) : h.q.s - o.s ) / r; h.m.position.addScaledVector( Y.fromArray( at.n ), r ); h.m.quaternion.multiply( Q.setFromAxisAngle( across ? Z.set( 0, 0, 1 ) : X.set( 1, 0, 0 ), h.roll ) ); V3.set( 0, - r, 0 ).applyQuaternion( h.m.quaternion ); h.m.position.add( V3 );

				}
				if ( h.shade ) { h.shade.visible = h.m.visible; h.shade.scale.setScalar( 0.45 + 0.55 * ( 1 - o.h / 7 ) ); }

			}
			for ( const s of sets ) { 
				// (each turning on its own; what's near only)
				s.m.visible = s.m.boundingSphere.center.distanceTo( eye ) < 230 + s.m.boundingSphere.radius; if ( ! s.m.visible ) continue;
				const coin = s.key === 'coins', T0 = U.time.value; for ( let i = 0; i < s.ids.length; i ++ ) { if ( ! s.on[ i ] ) { M.makeScale( 0, 0, 0 ); s.m.setMatrixAt( i, M ); continue; } const a = T0 * ( coin ? 3.2 : 1.4 ) + s.ids[ i ] * 0.35; turned.makeRotationY( a ); if ( ! coin ) turned.elements[ 13 ] = Math.sin( a * 1.6 ) * 0.14; s.m.setMatrixAt( i, M.multiplyMatrices( s.base[ i ], turned ) ); } s.m.instanceMatrix.needsUpdate = true;

			}
			if ( gone ? gone.v !== seenV : seenV !== - 1 ) { seenV = gone?.v ?? - 1; for ( const s of sets ) s.ids.forEach( ( id, i ) => { s.on[ i ] = gone && gone[ s.key ][ id ] > 0 ? 0 : 1; } ); }

		}
	};

}
const spot = {}, turned = new THREE.Matrix4();

// ---- what's been thrown or dropped: a few of each, moved about
// a snail's shell: a tube wound in on itself, each turn less than half the one round it, striped; its mouth down in front, its flat sides left and right
const coil = ( c, dark, lip = 0xfff4dc, R = 0.62 ) => {

	const N = 60, M = 12, TURNS = 2.6, P = [], Co = [], a = new THREE.Color( c ), b = new THREE.Color( dark ), at = ( i, j ) => { const f = i / N, th = f * TURNS * 6.283, r = R * Math.exp( - 0.138 * th ), w = r * 0.43, side = R * 0.62 * ( r / R ) ** 0.3, q = j / M * 6.283, out = r + w * Math.cos( q ), y = - 0.5 + th; return [ side * Math.sin( q ), R * 1.42 + out * Math.sin( y ), out * Math.cos( y ) ]; };
	const put = ( l, k ) => { for ( const p of l ) { P.push( ...p ); Co.push( k.r, k.g, k.b ); } };
	for ( let i = 0; i < N; i ++ ) for ( let j = 0; j < M; j ++ ) { const p = at( i, j ), q = at( i + 1, j ), r = at( i + 1, j + 1 ), s = at( i, j + 1 ), k = i % 6 < 2 ? b : a; put( [ p, q, r, p, r, s ], k ); }
	const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'color', new THREE.Float32BufferAttribute( Co, 3 ) );
	// (round to the eye: each point's normal is the tube's own there)
	const n = []; for ( let i = 0; i < N; i ++ ) for ( let j = 0; j < M; j ++ ) for ( const [ di, dj ] of [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 0 ], [ 1, 1 ], [ 0, 1 ] ] ) { const th = ( i + di ) / N * TURNS * 6.283 - 0.5, q = ( j + dj ) / M * 6.283; n.push( Math.sin( q ), Math.cos( q ) * Math.sin( th ), Math.cos( q ) * Math.cos( th ) ); }
	g.setAttribute( 'normal', new THREE.Float32BufferAttribute( n, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( new Float32Array( P.length / 3 * 2 ), 2 ) );
	const mouth = ( q ) => q.rotateX( 0.5 ).translate( 0, R * 1.42 + R * Math.sin( - 0.5 ), R * Math.cos( - 0.5 ) );
	return [ g, paint( mouth( new THREE.TorusGeometry( 1, 0.2, 8, 22 ).rotateX( Math.PI / 2 ).scale( R * 0.6, R * 0.55, R * 0.43 ) ), lip ), paint( mouth( new THREE.CylinderGeometry( 1, 1, 0.04, 22 ).scale( R * 0.6, 1, R * 0.43 ) ), 0x3a2230 ), ball( R * 0.17, R * 0.42, R * 1.42, 0, dark ), ball( R * 0.17, - R * 0.42, R * 1.42, 0, dark ) ];

};
// a banana's peel: four flaps hanging out from the stem, their pale insides turned up at the tips
const flap = ( turn, long ) => {

	const line = [ [ 0.05, 0.92, 0.13 ], [ 0.24, 0.86, 0.27 ], [ 0.48, 0.58, 0.36 ], [ 0.7, 0.24, 0.37 ], [ 0.98, 0.1, 0.3 ], [ 1.24, 0.2, 0.18 ], [ 1.38, 0.42, 0.05 ] ], out = [], side = ( up ) => line.map( ( [ r, y, w ], i ) => { const [ a, b ] = [ line[ Math.max( 0, i - 1 ) ], line[ Math.min( line.length - 1, i + 1 ) ] ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), n = up ? 0.045 : - 0.045; return [ ( r + ( a[ 1 ] - b[ 1 ] ) / l * n ) * long, y + ( b[ 0 ] - a[ 0 ] ) / l * n, w ]; } );
	for ( const [ up, c ] of [ [ true, 0xffd21f ], [ false, 0xfff6cf ] ] ) { const L = side( up ), P = [], Uv = [], I = []; L.forEach( ( [ r, y, w ], i ) => { for ( const d of [ - 1, 0, 1 ] ) { P.push( d * w, y - ( up ? Math.abs( d ) * 0.05 : 0 ), r ); Uv.push( 0, 0 ); } if ( i ) for ( const q of [ 0, 1 ] ) { const a = ( i - 1 ) * 3 + q, l = up ? [ a, a + 3, a + 1, a + 1, a + 3, a + 4 ] : [ a, a + 1, a + 3, a + 1, a + 4, a + 3 ]; I.push( ...l ); } } ); const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); g.computeVertexNormals(); out.push( paint( g.rotateY( turn ), c ) ); }
	return out;

};
// Monkey Roll's mine: a dark disc on a striped plate, with a lamp that blinks
const mine = ( lamp ) => [ ...Array.from( { length: 16 }, ( _, i ) => paint( new THREE.CylinderGeometry( 0.98, 1.08, 0.1, 2, 1, false, i * Math.PI / 8, Math.PI / 8 ).translate( 0, 0.05, 0 ), i % 2 ? 0xffc21f : 0x1d1f27 ) ), rod( 0.66, 0.78, 0.28, 0, 0.22, 0, 0x3a4152, 24 ), ...[ 0, 1, 2, 3 ].map( ( k ) => rod( 0.08, 0.1, 0.18, Math.sin( k * 1.571 + 0.785 ) * 0.5, 0.42, Math.cos( k * 1.571 + 0.785 ) * 0.5, 0xb9c0cc, 8 ) ), ball( 0.31, 0, 0.36, 0, lamp ) ];
const DROPS = {
	shell: () => coil( 0x37b24d, 0x1c7a35 ),
	seeker: () => [ ...coil( 0xe8362f, 0x9c1420 ), ...[ - 1, 1 ].flatMap( ( d ) => [ rod( 0.05, 0.06, 0.5, d * 0.2, 1.72, 0.3, 0xffe9c2, 6 ), ball( 0.17, d * 0.2, 2.0, 0.32, 0xffffff ), ball( 0.09, d * 0.2, 2.02, 0.45, 0x14213d ) ] ), paint( new THREE.ConeGeometry( 0.24, 0.8, 12 ).rotateX( - Math.PI / 2 ).translate( 0, 0.85, - 1.15 ), 0xff9a2e ) ],
	decoy: () => coil( 0xff9a2e, 0xc9521a, 0xfff4dc, 0.72 ),
	mine: () => mine( 0x7a1010 ), mineLit: () => mine( 0xff5a3a ),
	// (a salt shaker with fins, its lid first)
	salt: () => [ paint( new THREE.CylinderGeometry( 0.52, 0.66, 1.9, 8 ).rotateX( Math.PI / 2 ).translate( 0, 0.7, - 0.1 ), 0xf4f9ff ), paint( new THREE.CylinderGeometry( 0.6, 0.6, 0.24, 16 ).rotateX( Math.PI / 2 ).translate( 0, 0.7, 0.92 ), 0x8d99ae ), ball( 0.57, 0, 0.7, 1.0, 0xb8c2d4, 1, 1, 0.95 ), ...[ [ 0, 0 ], [ 0.26, 0 ], [ - 0.26, 0 ], [ 0, 0.26 ], [ 0, - 0.26 ] ].map( ( [ x, y ] ) => ball( 0.065, x, 0.7 + y, 1.5 - ( x * x + y * y ) * 0.9, 0x14213d ) ), ...[ 0, 1, 2, 3 ].map( ( i ) => paint( new THREE.BoxGeometry( 0.1, 0.75, 0.7 ).translate( 0, 0.85, - 0.85 ).rotateZ( i * Math.PI / 2 + Math.PI / 4 ).translate( 0, 0.7, 0 ), 0xe8362f ) ), ...[ - 1, 1 ].map( ( d ) => box( 0.06, 0.55, 0.5, d * 0.6, 0.7, 0, 0x2f9bff ) ), ball( 0.36, 0, 0.7, - 1.15, 0xff9a2e, 1, 1, 1.5 ) ],
	laser: () => [ paint( new THREE.CapsuleGeometry( 0.17, 3, 4, 8 ).rotateX( Math.PI / 2 ), 0x4dff7a ), paint( new THREE.CapsuleGeometry( 0.3, 2.2, 4, 8 ).rotateX( Math.PI / 2 ).translate( 0, 0, - 0.5 ), 0x1fb84a ) ],
	banana: () => [ ...[ [ 0.3, 1 ], [ 1.9, 0.9 ], [ 3.3, 1.05 ], [ 4.9, 0.92 ] ].flatMap( ( [ a, l ] ) => flap( a, l ) ), ball( 0.17, 0, 0.88, 0, 0xffd21f, 1, 0.8, 1 ), rod( 0.07, 0.1, 0.3, 0, 1.1, 0, 0x7a5a1e, 7 ) ],
	slime: () => [ ball( 1, 0, 0.05, 0, 0x8ce04a, 2.4, 0.16, 2.2 ), ball( 1, 1.3, 0.05, 1.2, 0x8ce04a, 1, 0.15, 1 ), ball( 1, - 1.4, 0.05, - 1, 0x8ce04a, 1.1, 0.15, 0.9 ), ...[ [ 0.6, 0.4, 0.3 ], [ - 0.8, 0.7, 0.22 ], [ 0.2, - 0.9, 0.26 ] ].map( ( [ x, z, r ] ) => ball( r, x, 0.2, z, 0xd3ff9e, 1, 0.8, 1 ) ) ]
};
export function createItemView( scene ) {

	const kinds = {}, root = new THREE.Group(); let bolt = null; scene.add( root );
	const make = ( kind ) => { const k = kinds[ kind ] ??= { g: mergeGeometries( DROPS[ kind ]() ), pool: [] }, m = new THREE.Mesh( k.g, kind === 'laser' ? ( bolt ??= Object.assign( new THREE.MeshBasicNodeMaterial(), { colorNode: attribute( 'color', 'vec3' ).mul( 1.5 ) } ) ) : painted() ); m.castShadow = kind !== 'laser'; m.frustumCulled = true; root.add( m ); k.pool.push( m ); return m; };
	for ( const k of Object.keys( DROPS ) ) make( k ).visible = false;
	return {
		root, kinds: Object.keys( DROPS ),
		/** list: [ { kind, d (by this track), u, h, t } ] */
		update( T, list ) {

			const n = {}; for ( const q of list ) { const look = q.kind === 'mine' && q.t * 2 % 1 < 0.45 ? 'mineLit' : q.kind, i = n[ look ] = ( n[ look ] ?? - 1 ) + 1, m = kinds[ look ].pool[ i ] ?? make( look ); m.visible = true; stand( T, m, q.d, q.u, q.h, q.kind === 'shell' ? q.t * 14 : q.kind === 'seeker' ? Math.sin( q.t * 9 ) * 0.2 : q.kind === 'decoy' ? q.t * 7 : q.kind === 'salt' && q.vd < 0 ? Math.PI : q.kind === 'laser' ? - Math.atan2( q.vu ?? 0, q.vd ) : 0 ); if ( q.kind === 'salt' ) m.rotateZ( q.t * 5 ); m.scale.setScalar( Math.min( 1, 0.2 + q.t * 5 ) * ( q.kind === 'decoy' ? 0.8 : 1 ) ); }
			for ( const [ k, { pool } ] of Object.entries( kinds ) ) for ( let i = ( n[ k ] ?? - 1 ) + 1; i < pool.length; i ++ ) pool[ i ].visible = false;

		}
	};

}
