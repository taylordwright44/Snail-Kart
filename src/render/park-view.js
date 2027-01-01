// The park, drawn: the ranger's sign, windmills (one over the road, one with its sails across it), cottages, sheep, flowers, the mountains; and what
// each of them has come to by the last lap. Where it all is: park.js, sights.js. T.def.mood: 0 as it ought to be, 1 something's wrong, 2 hell.
//   yield* growPark( scene, T, land, stood )     land: landOf; stood: world.js, all that grows there  → { update( eye ) }
import * as THREE from 'three/webgpu';
import { attribute, color, float, instanceIndex, mix, mrt, mx_noise_float, normalView, positionGeometry, positionWorld, positionLocal, sin, smoothstep, step, texture, uv, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clock } from '../game/course.js';
import { beast } from './beasts.js';
import { createEyeView } from './eye-view.js';
import { growRunes, growUnder } from './hell-view.js';
import { mulberry32 } from './noise.js';
import { BITS } from './props.js';
import { PARK } from './sights.js';
import { U, molten, pictureOf, toon } from './shade.js';

const { PI, sin: sn, cos: cs, min, max, hypot, atan2 } = Math, SEEN = 420;
const paint = ( g, c, k = 1 ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, a = new Float32Array( n * 3 ), q = new THREE.Color( c ).multiplyScalar( k ); for ( let i = 0; i < n; i ++ ) q.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); p.deleteAttribute( 'uv' ); return p; };
const box = ( w, h, d, x, y, z, c, k ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c, k ), cyl = ( a, b, h, x, y, z, c, n = 12 ) => paint( new THREE.CylinderGeometry( a, b, h, n ).translate( x, y, z ), c );
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), at = {};
/** how something stands at ( s, u, h ): x across to the left, y up, z ahead */
const stand = ( T, o, s, u, h ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); o.position.set( ...T.place( s, u, h ) ); return o; };

// ---- what's on the signs
const SIGN = [ [ 'Keep our meadows clean!', 'Please don\'t litter', 'or open warp portals' ], [ 'Keep our meadows clean.', 'Please don\'t litter', 'or open warp portals. Seriously.' ], [ 'WE WARNED YOU' ] ];
const BOARDS = [ [ 'Picnic area', 'Picnic\'s off', 'Picnic\'s over' ], [ 'Scenic view', 'Mind the gap', 'Scenic doom' ], [ 'No swimming', 'Really, no swimming', 'Lava: no swimming' ], [ 'Fresh eggs', 'Odd eggs', 'Fried eggs' ], [ 'River crossing', 'River crossing?', 'Bridge out' ] ];
function ranger( mood ) {

	const c = document.createElement( 'canvas' ), W = c.width = 1024, H = c.height = 640, x = c.getContext( '2d' ), hell = mood === 2, ink = hell ? '#1c0608' : '#2b2118'; x.lineJoin = x.lineCap = 'round';
	const blob = ( fill, draw, w = 9 ) => { x.beginPath(); draw(); if ( fill ) { x.fillStyle = fill; x.fill(); } if ( w ) { x.lineWidth = w; x.strokeStyle = ink; x.stroke(); } }, oval = ( fill, a, b, rx, ry, t = 0, w = 9 ) => blob( fill, () => x.ellipse( a, b, rx, ry, t, 0, PI * 2 ), w ), line = ( ...p ) => blob( null, () => { x.moveTo( p[ 0 ], p[ 1 ] ); x.quadraticCurveTo( p[ 2 ], p[ 3 ], p[ 4 ], p[ 5 ] ); } );
	x.fillStyle = hell ? '#3a0d0c' : mood ? '#f3dcae' : '#fff3d2'; x.fillRect( 0, 0, W, H ); x.lineWidth = 26; x.strokeStyle = hell ? '#ff5a1c' : '#3f7d3c'; x.strokeRect( 13, 13, W - 26, H - 26 );
	if ( hell ) { x.fillStyle = '#ff7a1a'; for ( let i = 0; i < 17; i ++ ) { const a = 26 + i * 60; x.beginPath(); x.moveTo( a, H - 26 ); x.quadraticCurveTo( a + 6, H - 110 - ( i % 3 ) * 34, a + 34, H - 150 - ( i % 4 ) * 22 ); x.quadraticCurveTo( a + 40, H - 80, a + 66, H - 26 ); x.fill(); } }
	// (shoulders, badge, neckerchief; an arm up, waving, or a fork in it, or wringing its hat's brim)
	const skin = hell ? '#e03a26' : '#f2b98a', shirt = hell ? '#5c1414' : '#8a9a52', cx = 268;
	blob( shirt, () => { x.moveTo( cx - 168, H - 28 ); x.quadraticCurveTo( cx - 150, 448, cx - 46, 436 ); x.lineTo( cx + 46, 436 ); x.quadraticCurveTo( cx + 150, 448, cx + 168, H - 28 ); x.closePath(); } ); blob( hell ? '#ffb02e' : '#d8452f', () => { x.moveTo( cx - 62, 432 ); x.lineTo( cx + 62, 432 ); x.lineTo( cx, 512 ); x.closePath(); } );
	blob( '#ffd23f', () => { for ( let i = 0; i < 11; i ++ ) { const r = i % 2 ? 12 : 27, a = i * PI / 5 - PI / 2; x[ i ? 'lineTo' : 'moveTo' ]( cx + 92 + cs( a ) * r, 530 + sn( a ) * r ); } }, 6 );
	if ( hell ) { x.lineWidth = 15; x.strokeStyle = '#ffb02e'; x.beginPath(); x.moveTo( 70, H - 40 ); x.lineTo( 70, 250 ); x.moveTo( 26, 190 ); x.quadraticCurveTo( 30, 262, 70, 258 ); x.quadraticCurveTo( 110, 262, 114, 190 ); x.moveTo( 70, 258 ); x.lineTo( 70, 176 ); x.stroke(); oval( skin, 72, 430, 34, 30 ); oval( '#3a4152', 428, 500, 50, 50 ); for ( let i = 0; i < 7; i ++ ) { const a = i * PI * 2 / 7; oval( '#ffe14a', 428 + cs( a ) * 54, 500 + sn( a ) * 54, 9, 9, 0, 5 ); } oval( '#ff3b2a', 428, 500, 15, 15, 0, 6 ); } /* (a mine: litter, somebody's) */
	else if ( mood ) { oval( skin, cx - 60, 452, 30, 24, 0.4 ); oval( skin, cx + 60, 452, 30, 24, - 0.4 ); } else { blob( shirt, () => { x.moveTo( 130, 520 ); x.quadraticCurveTo( 52, 470, 62, 360 ); x.lineTo( 112, 356 ); x.quadraticCurveTo( 112, 430, 180, 462 ); } ); oval( skin, 86, 328, 38, 40 ); for ( const k of [ - 24, 0, 24 ] ) oval( skin, 86 + k, 288 - ( k ? 0 : 8 ), 11, 24, k * 0.012 ); }
	// (the head; ears; eyes; what it thinks of it)
	for ( const d of [ - 1, 1 ] ) hell ? blob( skin, () => { x.moveTo( cx + d * 108, 300 ); x.lineTo( cx + d * 176, 240 ); x.lineTo( cx + d * 112, 354 ); } ) : oval( skin, cx + d * 122, 330, 24, 32 );
	oval( skin, cx, 322, 122, 128 );
	for ( const d of [ - 1, 1 ] ) { oval( hell ? '#ffe14a' : '#ffffff', cx + d * 46, 308, mood === 1 ? 32 : 27, mood === 1 ? 38 : 32, 0, 7 ); oval( '#1c1410', cx + d * ( mood === 1 ? 46 : 42 ), hell ? 312 : 312, hell ? 7 : mood ? 8 : 14, hell ? 20 : mood ? 9 : 17, 0, 0 ); if ( hell ) line( cx + d * 18, 282, cx + d * 46, 266, cx + d * 84, 246 ); else if ( mood ) line( cx + d * 22, 246, cx + d * 46, 250, cx + d * 76, 268 ); else line( cx + d * 20, 262, cx + d * 46, 244, cx + d * 74, 262 ); }
	oval( hell ? '#b82418' : '#e8986a', cx, 348, 24, 18 );
	if ( hell ) { blob( '#1c0608', () => { x.moveTo( cx - 74, 374 ); x.quadraticCurveTo( cx, 400, cx + 74, 374 ); x.quadraticCurveTo( cx, 470, cx - 74, 374 ); } ); x.fillStyle = '#fff6e0'; for ( let i = 0; i < 7; i ++ ) { const a = cx - 54 + i * 16; x.beginPath(); x.moveTo( a, 382 + 6 * sn( i / 6 * PI ) ); x.lineTo( a + 14, 382 + 6 * sn( i / 6 * PI ) ); x.lineTo( a + 7, 404 + 6 * sn( i / 6 * PI ) ); x.fill(); } }
	else if ( mood ) { x.lineWidth = 9; x.strokeStyle = ink; x.beginPath(); x.moveTo( cx - 48, 408 ); for ( let i = 1; i <= 6; i ++ ) x.lineTo( cx - 48 + i * 16, 408 + ( i % 2 ? - 11 : 5 ) ); x.stroke(); for ( const [ a, b ] of [ [ cx + 138, 262 ], [ cx - 142, 282 ] ] ) blob( '#8fd4f2', () => { x.moveTo( a, b - 24 ); x.quadraticCurveTo( a + 20, b + 8, a, b + 14 ); x.quadraticCurveTo( a - 20, b + 8, a, b - 24 ); }, 6 ); }
	else { blob( '#a8342c', () => { x.moveTo( cx - 58, 378 ); x.quadraticCurveTo( cx, 396, cx + 58, 378 ); x.quadraticCurveTo( cx, 452, cx - 58, 378 ); } ); blob( '#8a5a34', () => { x.moveTo( cx, 366 ); x.quadraticCurveTo( cx - 50, 350, cx - 80, 376 ); x.quadraticCurveTo( cx - 40, 392, cx, 376 ); x.quadraticCurveTo( cx + 40, 392, cx + 80, 376 ); x.quadraticCurveTo( cx + 50, 350, cx, 366 ); } ); }
	// (the hat, flat-brimmed; or through it, horns)
	if ( hell ) for ( const d of [ - 1, 1 ] ) blob( '#fff0d0', () => { x.moveTo( cx + d * 62, 216 ); x.quadraticCurveTo( cx + d * 130, 180, cx + d * 112, 84 ); x.quadraticCurveTo( cx + d * 72, 130, cx + d * 22, 200 ); } );
	blob( hell ? '#3a1a14' : '#b98a4e', () => { x.moveTo( cx - 82, 214 ); x.quadraticCurveTo( cx - 84, 110, cx - 34, 92 ); x.quadraticCurveTo( cx, 112, cx + 34, 92 ); x.quadraticCurveTo( cx + 84, 110, cx + 82, 214 ); } ); blob( hell ? '#ff5a1c' : '#5a3a20', () => { x.rect( cx - 82, 184, 164, 28 ); }, 7 ); oval( hell ? '#3a1a14' : '#b98a4e', cx, 222, 172, 24 );
	// (and what it says)
	x.textAlign = 'center'; x.fillStyle = hell ? '#ffd24a' : '#2f5f2c'; const words = SIGN[ mood ], font = ( k ) => `900 ${ k }px system-ui, sans-serif`;
	if ( hell ) { x.font = font( 150 ); x.lineWidth = 20; x.strokeStyle = '#1c0608'; [ 'WE', 'WARNED', 'YOU' ].forEach( ( w, i ) => { const k = min( 1, 500 / x.measureText( w ).width ); x.save(); x.translate( 722, 210 + i * 158 ); x.rotate( [ - 0.05, 0.03, - 0.04 ][ i ] ); x.scale( k, 1 ); x.strokeText( w, 0, 0 ); x.fillText( w, 0, 0 ); x.restore(); } ); }
	else { const say = ( t, y, k, c ) => { x.font = font( k ); x.fillStyle = c; x.fillText( t, 722, y, 530 ); }; say( 'Keep our', 150, 104, '#2f6f2c' ); say( mood ? 'meadows clean.' : 'meadows clean!', 256, 74, '#2f6f2c' ); say( words[ 1 ], 372, 54, '#4a3524' ); say( 'or open warp portals', 440, 54, '#4a3524' ); if ( mood ) { x.save(); x.translate( 722, 560 ); x.rotate( - 0.05 ); say( '', 0, 1, '#000' ); x.font = font( 92 ); x.fillStyle = '#c8281e'; x.fillText( 'Seriously.', 0, 0, 520 ); x.restore(); } else { x.font = font( 42 ); x.fillStyle = '#7a9a4a'; x.fillText( 'Your friendly park ranger', 722, 548, 520 ); } }
	return c;

}
function boards( mood ) {

	const c = document.createElement( 'canvas' ), x = c.getContext( '2d' ); c.width = 512; c.height = 128 * BOARDS.length; x.textAlign = 'center'; x.textBaseline = 'middle';
	BOARDS.forEach( ( l, i ) => { const y = i * 128; x.fillStyle = [ '#8a5a34', '#8a6034', '#2e1a1c' ][ mood ]; x.fillRect( 0, y, 512, 128 ); x.lineWidth = 8; x.strokeStyle = [ '#fff3d2', '#ffd9a0', '#ff5a1c' ][ mood ]; x.strokeRect( 9, y + 9, 494, 110 ); x.fillStyle = x.strokeStyle; x.font = '800 58px system-ui, sans-serif'; x.fillText( l[ mood ], 256, y + 68, 460 ); } ); return c;

}

export function* growPark( scene, T, land, stood = [] ) {

	const mood = T.def.mood, hell = mood === 2, root = new THREE.Group(), own = attribute( 'color', 'vec3' ), r = mulberry32( 83 ), seen = [], moving = [], put = new THREE.Object3D(); scene.add( root );
	const lit = ( o = {} ) => { const m = toon( { rim: 0.3, colorNode: own, ...o } ); m.emissiveNode = m.emissiveNode.add( own.sub( 1 ).max( 0 ) ); return m; }, mat = lit(), both = lit( { side: THREE.DoubleSide } ), flat = ( m ) => { m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; };
	const add = ( g, m = mat, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; to.add( o ); return o; }, near = ( o, far = SEEN ) => { o.userData.far = far; seen.push( o ); return o; }, fires = [], burn = ( x, y, z, k ) => fires.push( [ x, y, z, k ] );
	const WOOD = hell ? 0x2e1a1c : 0x8a5a34, WALL = [ 0xfff4e0, 0xf2dcc0, 0x5a4044 ][ mood ], ROOF = [ 0xd8452f, 0xc0522f, 0x3a1a1c ][ mood ];
	const blades = ( L, w = 1 ) => mergeGeometries( [ 0, 1, 2, 3 ].flatMap( ( k ) => [ box( 0.34 * w, L, 0.26, 0, L / 2, 0, WOOD ), box( 1.9 * w, L * 0.74, 0.1, 1.05 * w, L * 0.61, 0.05, hell ? 0xff7a1e : mood ? 0xffe2b4 : 0xffffff, hell ? 1.5 : 1 ), ...[ 0.34, 0.5, 0.66, 0.82, 0.96 ].map( ( y ) => box( 2 * w, 0.16, 0.18, 1.05 * w, L * y, 0.1, hell ? 0x3a1a1c : 0xc9a06a ) ) ].map( ( g ) => g.rotateZ( - k * PI / 2 ) ) ).concat( cyl( 0.7, 0.7, 1, 0, 0, 0, WOOD ).rotateX( PI / 2 ) ) );

	for ( const q of land.spots.filter( ( o ) => PARK[ o.kind ] ) ) {

		const g = near( new THREE.Group() ), y = q.kind === 'mill' ? 0 : land.heightAt( q.x, q.z ); g.position.set( q.x, y, q.z ); g.rotation.y = q.yaw; root.add( g );
		// ---- the ranger's sign, on two posts
		if ( q.kind === 'ranger' ) { const tex = pictureOf( ranger( mood ) ); tex.anisotropy = 8; const m = toon( { rim: 0, colorNode: texture( tex, uv() ).rgb } ); m.emissiveNode = m.emissiveNode.add( texture( tex, uv() ).rgb.mul( hell ? 0.55 : 0.12 ) ); const lift = max( 0, T.at( T.def.sights[ 0 ].s ).y - y ); const up = 5.2 + lift, tilt = hell ? 0.07 : 0; const p = add( new THREE.PlaneGeometry( 12, 7.5 ).translate( 0, up, 0.24 ), m, false, g ), b = add( mergeGeometries( [ box( 12.6, 8.1, 0.36, 0, up, 0, WOOD ), ...[ - 4.6, 4.6 ].map( ( x ) => box( 0.6, up + 5, 0.6, x, up / 2 - 0.5, - 0.3, WOOD ) ), ...( hell ? [] : [ box( 13.6, 0.3, 1.6, 0, up + 4.3, 0, ROOF ) ] ) ] ), mat, true, g ); p.rotation.z = b.rotation.z = tilt; if ( hell ) { const s = sn( q.yaw ), c = cs( q.yaw ); for ( const a of [ - 5.4, - 1.6, 2.4, 5.6 ] ) burn( q.x + a * c, y + up + 3.9 + a * tilt, q.z - a * s, 1.7 ); } }
		else if ( q.kind === 'board' ) { const tex = boards.tex?.[ mood ] ?? ( ( boards.tex ??= [] )[ mood ] = pictureOf( boards( mood ) ) ), m = toon( { rim: 0, colorNode: texture( tex, uv() ).rgb } ), f = new THREE.PlaneGeometry( 5.6, 1.4 ), a = f.attributes.uv; for ( let i = 0; i < 4; i ++ ) a.setY( i, 1 - ( q.id + 1 - a.getY( i ) ) / BOARDS.length ); m.emissiveNode = m.emissiveNode.add( texture( tex, uv() ).rgb.mul( hell ? 0.5 : 0.1 ) ); const o = add( f.translate( 0, 3, 0.14 ), m, false, g ), b = add( mergeGeometries( [ box( 5.9, 1.7, 0.2, 0, 3, 0, WOOD ), ...[ - 2, 2 ].map( ( x ) => box( 0.34, 4.6, 0.34, x, 1.3, - 0.2, WOOD ) ) ] ), mat, true, g ); o.rotation.z = b.rotation.z = mood * 0.05; }
		// ---- a cottage; with its roof off, and alight
		else if ( q.kind === 'cottage' ) { const gable = new THREE.Shape(); gable.moveTo( - 3.4, 0 ); gable.lineTo( 3.4, 0 ); gable.lineTo( 0, 3.1 ); gable.closePath(); add( mergeGeometries( [ box( 9, 5, 6.4, 0, 1.5, 0, WALL ), paint( new THREE.ExtrudeGeometry( gable, { depth: 9, bevelEnabled: false } ).translate( 0, 4, - 4.5 ).rotateY( PI / 2 ), WALL ), ...[ - 1, 1 ].map( ( d ) => paint( new THREE.BoxGeometry( hell ? 6.4 : 10, 0.3, 5.1 ).rotateX( d * 0.74 ).translate( hell ? - 1.6 : 0, 5.6, d * 1.95 ), ROOF ) ), box( 1.5, 2.6, 0.2, 0, 1.3, 3.25, WOOD ), ...[ - 2.8, 2.8 ].map( ( x ) => box( 1.6, 1.4, 0.2, x, 2.2, 3.25, hell ? 0xffa02a : mood ? 0xffdf8a : 0x8fd4f2, hell ? 1.7 : 1 ) ), ...( hell ? [] : [ - 2.8, 2.8 ].map( ( x ) => box( 2, 0.4, 0.6, x, 1.3, 3.5, 0xd8455f ) ) ), box( 1.1, 3, 1.1, 2.8, 7, - 1, hell ? 0x3a2428 : 0xb0654a ) ] ), mat, true, g ); if ( hell ) for ( const [ a, h, k ] of [ [ 2.6, 4, 3 ], [ - 1, 6, 2.4 ], [ 0.8, 4.6, 2.6 ] ] ) burn( q.x + a * cs( q.yaw ), y + h, q.z - a * sn( q.yaw ), k ); }
		// ---- the windmill over the road: two legs, an arch, the tower on that
		else if ( q.kind === 'mill' ) {

			g.rotation.set( 0, 0, 0 ); stand( T, g, q.s, 0, 0 ); const W = T.wall( q.s ) + 2.6, foot = min( ...[ - 1, 1 ].map( ( d ) => { const p = T.place( q.s, d * W, 0 ); return land.heightAt( p[ 0 ], p[ 2 ] ) - T.at( q.s ).y; } ) ) - 2, arch = new THREE.Shape(); arch.moveTo( - W - 2, foot ); arch.lineTo( - W - 2, 9 ); arch.quadraticCurveTo( - W, 13.4, - 5.2, 14.6 ); arch.lineTo( 5.2, 14.6 ); arch.quadraticCurveTo( W, 13.4, W + 2, 9 ); arch.lineTo( W + 2, foot ); arch.lineTo( W - 1, foot ); arch.lineTo( W - 1, 4 ); arch.bezierCurveTo( W - 1.4, 12, - W + 1.4, 12, - W + 1, 4 ); arch.lineTo( - W + 1, foot ); arch.closePath();
			add( mergeGeometries( [ paint( new THREE.ExtrudeGeometry( arch, { depth: 9, bevelEnabled: false, curveSegments: 14 } ).translate( 0, 0, - 4.5 ), hell ? 0x54393e : mood ? 0xd8bfa4 : 0xe4d4bc ), cyl( 3.9, 5.6, 15, 0, 21.6, 0, WALL, 14 ), cyl( 5.1, 5.1, 0.5, 0, 17, 0, WOOD, 14 ), paint( new THREE.ConeGeometry( 4.9, 5, 14 ).translate( 0, 31.5, 0 ), ROOF ), ...[ 20, 24.6 ].map( ( h ) => box( 1.4, 2, 0.4, 0, h, h > 22 ? - 4.5 : - 5.1, hell ? 0xffa02a : 0x6fc3ea, hell ? 1.7 : 1 ) ), cyl( 0.4, 0.4, 3.4, 0, 0, 0, WOOD, 8 ).rotateX( PI / 2 ).translate( 0, 28, - 4.8 ) ] ), mat, true, g ); g.userData.far = 900;
			const s = add( blades( 14, 1.5 ), both, true, g ); s.position.set( 0, 28, - 6.6 ); moving.push( { o: g, go( t ) { s.rotation.z = t * [ 0.35, 0.5, 1.1 ][ mood ]; } } ); if ( hell ) burn( g.position.x, g.position.y + 33, g.position.z, 4.5 );

		}

	}
	yield;

	// ---- the windmill by the road: its sails across it, where course.js has them
	for ( const q of T.hazards.filter( ( o ) => o.look === 'mill' ) ) {

		const g = near( stand( T, new THREE.Group(), q.s, q.u, q.hub ), 700 ), W = T.wall( q.s ) + 3, back = 4; root.add( g ); const foot = - q.hub - 4;
		add( mergeGeometries( [ ...[ - 1, 1 ].map( ( d ) => box( 2, q.hub + 7, 3, d * W, ( foot + 3 ) / 2, back, hell ? 0x54393e : 0xe4d4bc ) ), box( W * 2 + 2, 2.4, 3.4, 0, 2, back, hell ? 0x54393e : 0xe4d4bc ), cyl( 3, 4.4, 9, 0, 7.6, back, WALL, 14 ), paint( new THREE.ConeGeometry( 3.9, 4, 14 ).translate( 0, 14, back ), ROOF ), cyl( 0.5, 0.5, 4.6, 0, 0, 0, WOOD, 8 ).rotateX( PI / 2 ).translate( 0, 0, 2 ) ] ), mat, true, g );
		const s = add( blades( q.r, 0.9 ), both, true, g ); moving.push( { o: g, go( t ) { s.rotation.z = ( t / q.every + q.phase ) * PI * 2; } } ); if ( hell ) burn( g.position.x + at.f[ 0 ] * back, g.position.y + 15, g.position.z + at.f[ 2 ] * back, 3.6 );

	}

	// ---- the cracks: what's down there, and rock at the edges
	if ( hell ) for ( const q of T.def.ramps ?? [] ) if ( q.gap && ! T.S[ Math.floor( q.s / T.STEP ) ].under ) {

		const a = q.s + q.len - 1, b = a + q.gap + 2, n = 8, pos = [], uvs = [], idx = []; for ( let i = 0; i <= n; i ++ ) { const s = a + ( b - a ) * i / n, W = T.wall( s ) + 1.5; for ( const d of [ - 1, 1 ] ) { pos.push( ...T.place( s, d * W, - 3.6 ) ); uvs.push( d * W, s ); } if ( i ) { const k = i * 2; idx.push( k - 2, k - 1, k, k, k - 1, k + 1 ); } }
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uvs, 2 ) ); g.setIndex( idx ); g.computeVertexNormals(); add( g, molten( uv().mul( 2.2 ), float( 0.25 ), { side: THREE.DoubleSide } ), false ).frustumCulled = false;
		const jag = []; for ( const [ s0, way ] of [ [ a, 1 ], [ b - 1, - 1 ] ] ) for ( let u = - T.wall( s0 ); u < T.wall( s0 ); u += 1.7 ) { const r0 = 0.9 + r() * 0.9; stand( T, put, s0 + way * r() * 0.8, u + r(), - 2.2 - r() * 0.8 ); put.updateMatrix(); jag.push( paint( new THREE.DodecahedronGeometry( r0, 0 ).scale( 1, 1.5, 0.8 ), r() < 0.5 ? 0x2a181c : 0x3a2228 ).applyMatrix4( put.matrix ) ); } put.quaternion.identity(); put.scale.setScalar( 1 ); add( mergeGeometries( jag ), mat, false );

	}
	yield;

	// ---- the bridge: two towers either side of the river, and arches from one to the other; on the last lap, what's left of that
	if ( T.def.gorge ) {

		const s0 = T.def.gorge.s, span = T.def.span?.[ 0 ], STONE = hell ? 0x54393e : mood ? 0xcdb49a : 0xd8c8b0, EDGE = hell ? 0x3a262c : mood ? 0xa88c78 : 0xb4a08a, back = T.L - 190, parts = [];
		for ( const [ s, d ] of [ [ s0 - 7, 1 ], [ span ? span.s + span.len + 7 : back, - 1 ] ] ) {

			const W = T.wall( s ) + 2.2, g = near( stand( T, new THREE.Group(), s, 0, 0 ), 700 ); root.add( g ); const arch = new THREE.Shape(); arch.moveTo( - W - 2.4, 8.6 ); arch.lineTo( - W - 2.4, 12.6 ); arch.lineTo( W + 2.4, 12.6 ); arch.lineTo( W + 2.4, 8.6 ); arch.lineTo( W - 1, 8.6 ); arch.quadraticCurveTo( 0, 12.2, - W + 1, 8.6 );
			add( mergeGeometries( [ ...[ - 1, 1 ].flatMap( ( k ) => { const H = hell && k === d ? 11 : 17; return [ cyl( 2.5, 3.1, H + 14, k * ( W + 1.2 ), H / 2 - 7, 0, STONE, 10 ), cyl( 3, 3, 0.9, k * ( W + 1.2 ), H, 0, EDGE, 10 ), ...( hell ? [] : [ paint( new THREE.ConeGeometry( 3.3, 4.6, 10 ).translate( k * ( W + 1.2 ), H + 2.7, 0 ), ROOF ), box( 0.16, 3, 0.16, k * ( W + 1.2 ), H + 6, 0, WOOD ), box( 0.08, 1.1, 2, k * ( W + 1.2 ), H + 6.8, - 1, mood ? 0xffb04a : 0xffd23f ) ] ) ]; } ), ...( hell ? [] : [ paint( new THREE.ExtrudeGeometry( arch, { depth: 2.6, bevelEnabled: false } ).translate( 0, 0, - 1.3 ), STONE ) ] ) ] ), mat, true, g );
			if ( hell ) for ( const k of [ - 1, 1 ] ) { const p = T.place( s, k * ( T.wall( s ) + 3.4 ), 0 ); burn( p[ 0 ], p[ 1 ] + ( k === - d ? 11 : 17 ), p[ 2 ], 3.4 ); }

		}
		if ( span ) {

			const n = 5, each = span.len / n, side = new THREE.Shape(); side.moveTo( 0, 1.1 ); side.lineTo( span.len, 1.1 ); for ( let i = n - 1; i >= 0; i -- ) { const a = i * each; side.lineTo( a + each, - 15 ); side.lineTo( a + each - 2.4, - 15 ); side.lineTo( a + each - 2.4, - 8 ); side.quadraticCurveTo( a + each / 2, 2.4, a + 2.4, - 8 ); side.lineTo( a + 2.4, - 15 ); side.lineTo( a, - 15 ); } side.closePath();
			const g = stand( T, new THREE.Group(), span.s, 0, 0 ), W = T.wall( span.s + 20 ) + 0.5; root.add( g ); for ( const k of [ - 1, 1 ] ) parts.push( paint( new THREE.ExtrudeGeometry( side, { depth: 1.5, bevelEnabled: false, curveSegments: 10 } ).rotateY( - PI / 2 ).translate( k > 0 ? W + 1.5 : - W, 0, 0 ), STONE ), box( 2, 0.4, span.len, k * ( W + 0.75 ), 1.2, span.len / 2, EDGE ) ); for ( let i = 1; i < n; i ++ ) parts.push( box( W * 2, 13, 3.6, 0, - 9, i * each, EDGE ) );
			add( mergeGeometries( parts ), mat, true, g );

		} else for ( const [ s, d ] of [ [ s0, 1 ], [ back - 7, - 1 ] ] ) { const p = T.at( s ), g = new THREE.Group(); stand( T, g, s - d * 3, 0, 0 ); void p; for ( const k of [ - 1, 1 ] ) for ( let i = 0; i < 4; i ++ ) parts.push( box( 1.6, 2.6 + r() * 1.6, 3, k * ( T.wall( s ) + 1.6 ), - 1.2 - i * 0.5, d * ( i * 3 + 1 ), i % 2 ? STONE : EDGE ).rotateZ( ( r() - 0.5 ) * 0.1 ) ); root.add( g ); add( mergeGeometries( parts.splice( 0 ) ), mat, true, g ); }

	}
	yield;

	// ---- sheep about the fields: they look up as you pass, later; then they look at nothing else
	const free = ( x, z, room ) => land.clear( x, z ) > room && land.lake( x, z ) > 1.4 && land.heightAt( x, z ) > ( T.def.water ?? - 9 ) + 1.2 && ! land.spots.some( ( o ) => hypot( o.x - x, o.z - z ) < ( o.r ?? 3 ) + 3 ), herd = [];
	for ( let k = 0; k < 2400 && herd.length < 110; k ++ ) { const s = r() * T.L, d = r() < 0.5 ? - 1 : 1, [ x, , z ] = T.place( s, d * ( T.wall( s ) + 5 + r() * 34 ), 0 ); for ( let i = 0, n = 1 + r() * 4; i < n; i ++ ) { const a = x + ( r() - 0.5 ) * 15, b = z + ( r() - 0.5 ) * 15; if ( free( a, b, 2.5 ) && ! herd.some( ( o ) => hypot( o.x - a, o.z - b ) < 2.6 ) ) herd.push( { x: a, y: land.heightAt( a, b ) - 0.05, z: b, a: r() * PI * 2, k: 0.9 + r() * 0.35, hop: r() * 7 } ); } if ( k % 400 === 399 ) yield; }
	const sheep = new THREE.InstancedMesh( ( () => { const g = beast( hell ? 'ram' : 'sheep' ).clone(); g.deleteAttribute( 'joint' ); g.deleteAttribute( 'sweep' ); return g; /* (these stand and graze) */ } )(), mat, max( 1, herd.length ) ); sheep.castShadow = true; sheep.receiveShadow = true; sheep.frustumCulled = false; root.add( sheep );
	yield;

	// ---- wild flowers, in drifts, each of a colour
	if ( ! hell ) {

		const { part } = BITS, g = mergeGeometries( [ ...[ 0, 1, 2, 3, 4 ].map( ( k ) => part( new THREE.CircleGeometry( 0.2, 5 ).scale( 0.85, 1.15, 1 ).translate( 0, 0.23, 0 ).rotateX( - PI / 2 + 0.25 ).rotateY( k * PI * 0.4 ).translate( 0, 0.55, 0 ), 0xffffff, 1 ) ), part( new THREE.ConeGeometry( 0.11, 0.08, 5 ).translate( 0, 0.6, 0 ), 0xffd23f, 0 ), part( new THREE.ConeGeometry( 0.05, 0.6, 3, 1, true ).translate( 0, 0.28, 0 ), 0x4f8f35, 0 ) ] ), lots = new Map(), HUES = [ 0xff5f8a, 0xffffff, 0xffd23f, 0x9a6ae8, 0xff8a3f ];
		const m = toon( { rim: 0.2, side: THREE.DoubleSide, colorNode: mix( own, attribute( 'tint', 'vec3' ), attribute( 'own', 'float' ) ) } ); m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( 0.42 ) );
		for ( let k = 0; k < 190; k ++ ) { const s = r() * T.L, d = r() < 0.5 ? - 1 : 1, [ x, , z ] = T.place( s, d * ( T.wall( s ) + 3 + r() * 20 ), 0 ), hue = HUES[ Math.floor( r() * 5 ) ], id = Math.floor( s / 160 ); for ( let i = 0; i < 15; i ++ ) { const a = x + ( r() + r() - 1 ) * 7, b = z + ( r() + r() - 1 ) * 7; if ( ! free( a, b, 1.2 ) || land.heightAt( a, b ) < T.def.water + 3.2 ) continue; if ( ! lots.has( id ) ) lots.set( id, [] ); lots.get( id ).push( [ a, land.heightAt( a, b ) - 0.06, b, r() * 6, 0.8 + r() * 0.45, hue ] ); } }
		const q = new THREE.Color(); for ( const l of lots.values() ) { const o = new THREE.BufferGeometry(); for ( const n in g.attributes ) o.setAttribute( n, g.attributes[ n ] ); o.setIndex( g.index ); const t = new Float32Array( l.length * 3 ), f = new THREE.InstancedMesh( o, m, l.length ); l.forEach( ( [ x, y, z, a, k, c ], i ) => { put.position.set( x, y, z ); put.rotation.set( 0, a, 0 ); put.scale.setScalar( k ); put.updateMatrix(); f.setMatrixAt( i, put.matrix ); q.set( c ).toArray( t, i * 3 ); } ); o.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); f.receiveShadow = true; f.computeBoundingSphere(); f.userData.mid = f.boundingSphere.center; near( f, 190 ); root.add( f ); }
		put.rotation.set( 0, 0, 0 ); put.scale.setScalar( 1 );

	}
	yield;

	// ---- the mountains, all round, far off: snow on them; then none; then what was in them. (the same ones: it was there all along)
	const b = land.box, mx = ( b.x0 + b.x1 ) / 2, mz = ( b.z0 + b.z1 ) / 2, rx = ( b.x1 - b.x0 ) / 2, rz = ( b.z1 - b.z0 ) / 2, N = 13, peaks = Array.from( { length: N }, ( _, i ) => { const a = ( i + ( r() - 0.5 ) * 0.5 ) / N * PI * 2, big = i % 3 === 1, H = big ? 300 + r() * 90 : 170 + r() * 90, R = H * ( big ? 1.15 : 1.35 ); return { x: mx + cs( a ) * ( rx + R * 0.8 + 250 ), z: mz + sn( a ) * ( rz + R * 0.8 + 250 ), H, R, big, seed: i * 17.3 }; } );
	const cone = ( { x, z, H, R, big, seed } ) => { const g = new THREE.CylinderGeometry( 1, 1, 1, 72, 26, true ), p = g.attributes.position, up = new Float32Array( p.count ); for ( let i = 0; i < p.count; i ++ ) { const k = p.getY( i ) + 0.5, a = atan2( p.getZ( i ), p.getX( i ) ), rag = 1 + ( 0.1 * sn( a * 5 + seed ) + 0.07 * sn( a * 11 + seed * 2 ) + 0.035 * sn( a * 23 + seed + k * 9 ) ) * ( 1 - k * 0.75 ), top = big ? 0.1 : 0.012, w = ( top + ( 1 - top ) * ( 1 - k ) ** 1.45 ) * R * rag; p.setXYZ( i, x + cs( a ) * w, - 30 + k * H * ( 1 + ( big && k > 0.95 ? 0.035 * sn( a * 7 + seed ) : 0 ) ), z + sn( a ) * w ); up[ i ] = k; } g.deleteAttribute( 'uv' ); g.setAttribute( 'up', new THREE.BufferAttribute( up, 1 ) ); g.setAttribute( 'big', new THREE.BufferAttribute( new Float32Array( p.count ).fill( big ? 1 : 0 ), 1 ) ); g.setAttribute( 'around', new THREE.BufferAttribute( Float32Array.from( { length: p.count }, ( _, i ) => atan2( p.getZ( i ) - z, p.getX( i ) - x ) * 9 + seed ), 1 ) ); g.computeVertexNormals(); return g; };
	const range = mergeGeometries( peaks.map( cone ) ), up = attribute( 'up', 'float' ), big = attribute( 'big', 'float' ), round = attribute( 'around', 'float' ), P = positionWorld, rough = mx_noise_float( P.mul( 0.022 ) ).add( mx_noise_float( P.mul( 0.07 ) ).mul( 0.5 ) ); yield;
	const rock = hell ? mix( color( 0x3a2026 ), color( 0x1e1218 ), smoothstep( - 0.3, 0.4, rough ) ) : mix( mix( color( mood ? 0x7a7a4a : 0x6f9a58 ), color( mood ? 0x8a7a80 : 0x8294a8 ), smoothstep( 0.2, 0.42, up.add( rough.mul( 0.12 ) ) ) ), color( mood ? 0xf0cdbc : 0xffffff ), smoothstep( 0.6, 0.64, up.add( rough.mul( 0.13 ) ) ) );
	const air = mix( color( [ 0xc0e0f6, 0xf2b08a, 0xd8441a ][ mood ] ), color( [ 0x8fb8ea, 0xb08aa8, 0x4a0e0c ][ mood ] ), up ), thick = mix( float( 0.97 ), float( hell ? 0.18 : 0.34 ), smoothstep( 0, hell ? 0.34 : 0.5, up ).pow( 0.6 ) ), hills = toon( { rim: 0, colorNode: rock.mul( thick.oneMinus() ), fog: false } );
	if ( hell ) { const t = U.time, wind = round.add( mx_noise_float( vec3( round.mul( 0.5 ), up.mul( 5 ), 2 ) ).mul( 1.5 ) ), run = smoothstep( 0.16, 0.05, sin( wind.mul( 0.62 ) ).abs().sub( up.oneMinus().mul( 0.04 ) ) ).mul( big ).mul( smoothstep( 0.1, 0.3, up ) ), glow = mix( vec3( 1, 0.2, 0.01 ), vec3( 1, 0.72, 0.2 ), smoothstep( - 0.1, 0.5, mx_noise_float( vec3( round.mul( 2 ), up.mul( 26 ).add( t.mul( 0.5 ) ), 1 ) ) ) ); hills.emissiveNode = air.mul( thick ).add( glow.mul( run ).mul( 1.5 ) ).add( vec3( 1, 0.42, 0.06 ).mul( smoothstep( 0.9, 1, up ) ).mul( big ).mul( 1.4 ) ); } else hills.emissiveNode = air.mul( thick );
	const far = add( range, flat( hills ), false ); far.receiveShadow = false; far.frustumCulled = false;
	const clear = ( o ) => { const m = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o } ); return flat( m ); };
	if ( hell ) {

		// (smoke standing over them, lit from under)
		const g = mergeGeometries( peaks.filter( ( o ) => o.big ).map( ( { x, z, H, R } ) => { const c = new THREE.CylinderGeometry( R * 0.42, R * 0.1, H * 1.1, 28, 16, true ).translate( x, - 30 + H * 1.5, z ); return c; } ) ), v = uv().y, puff = mx_noise_float( vec3( P.xz.mul( 0.018 ).add( v.mul( 1.5 ) ), P.y.mul( 0.014 ).sub( U.time.mul( 0.09 ) ) ) ); const s = clear( { colorNode: mix( vec3( 0.95, 0.3, 0.06 ), vec3( 0.16, 0.06, 0.07 ), smoothstep( 0, 0.35, v.add( puff.mul( 0.2 ) ) ) ), opacityNode: smoothstep( - 0.35, 0.25, puff.add( 0.12 ) ).mul( smoothstep( 1, 0.45, v ) ).mul( 0.82 ), positionNode: positionLocal.add( vec3( sin( v.mul( 6 ).add( U.time.mul( 0.3 ) ) ), 0, 0 ).mul( v.mul( 22 ) ) ) } ); const o = add( g, s, false ); o.frustumCulled = false; o.receiveShadow = false; o.renderOrder = 1;
		yield;

		// ---- things falling out of the sky, far off: each a streak, a while, now and then
		const K = 22, tail = new THREE.ConeGeometry( 1, 1, 7, 1, true ).translate( 0, 0.5, 0 ), rocks = clear( { colorNode: mix( vec3( 1, 0.95, 0.7 ), vec3( 1, 0.28, 0.02 ), smoothstep( 0, 0.5, positionGeometry.y ) ).mul( 1.5 ), opacityNode: smoothstep( 1, 0.1, positionGeometry.y ), blending: THREE.AdditiveBlending } ), sky = new THREE.InstancedMesh( tail, rocks, K ), way = new THREE.Vector3( 0.55, 0.78, 0.3 ).normalize(), q = new THREE.Quaternion().setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), way ); sky.frustumCulled = false; root.add( sky );
		const from = Array.from( { length: K }, ( _, i ) => { const a = r() * PI * 2, d = 380 + r() * 500; return { x: cs( a ) * d, z: sn( a ) * d, each: 6 + r() * 9, at: r(), k: 0.7 + r() * 1.3, i }; } );
		moving.push( { o: null, go( t, eye ) { for ( const f of from ) { const k = ( ( t / f.each + f.at ) % 1 ) * f.each / 3.2, on = k < 1; put.position.set( eye.x + f.x, 0, eye.z + f.z ).addScaledVector( way, 480 * ( 1 - k ) ); put.quaternion.copy( q ); put.scale.set( 3.4 * f.k, 62 * f.k, 3.4 * f.k ).multiplyScalar( on ? min( 1, ( 1 - k ) * 9 ) : 0 ); put.updateMatrix(); sky.setMatrixAt( f.i, put.matrix ); } sky.instanceMatrix.needsUpdate = true; } } );

		// ---- fires: in the trees (every third), on roofs, on the sails. Each two sheets crossed, flickering on its own
		for ( const { kind, list } of stood ) if ( kind === 'burnt' || kind === 'spire' || kind === 'cinders' ) for ( const o of list ) if ( r() < ( kind === 'cinders' ? 0.5 : 0.42 ) && land.clear( o.x, o.z ) < 62 ) burn( o.x, land.heightAt( o.x, o.z ) + ( kind === 'burnt' ? 4.1 : kind === 'spire' ? 2.6 : 0.2 ) * o.k, o.z, ( kind === 'cinders' ? 1.5 : 2.6 ) * o.k );
		const sheet = mergeGeometries( [ 0, PI / 2 ].map( ( a ) => new THREE.PlaneGeometry( 1, 1.9, 1, 1 ).translate( 0, 0.85, 0 ).rotateY( a ) ) ), u = uv(), own3 = float( instanceIndex ).mul( 1.73 ), lick = mx_noise_float( vec3( u.x.mul( 3.2 ).add( own3 ), u.y.mul( 2.4 ).sub( U.time.mul( 1.9 ) ), own3 ) ), body = u.x.sub( 0.5 ).abs().mul( 2 ).add( u.y.pow( 1.3 ).mul( 0.85 ) ).add( lick.mul( 0.5 ) ), flame = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, alphaTest: 0.5 } );
		flame.colorNode = mix( mix( vec3( 1, 0.9, 0.42 ), vec3( 1, 0.5, 0.05 ), step( 0.42, body ) ), vec3( 0.95, 0.19, 0.02 ), step( 0.66, body ) ).mul( 1.25 ); flame.opacityNode = step( body, 0.86 ); flat( flame );
		const lots = new Map(); for ( const f of fires ) { const id = `${ Math.floor( f[ 0 ] / 130 ) } ${ Math.floor( f[ 2 ] / 130 ) }`; if ( ! lots.has( id ) ) lots.set( id, [] ); lots.get( id ).push( f ); }
		for ( const l of lots.values() ) { const o = new THREE.InstancedMesh( sheet, flame, l.length ); l.forEach( ( [ x, y, z, k ], i ) => { put.position.set( x, y, z ); put.rotation.set( 0, x * 3.1, 0 ); put.scale.setScalar( k ); put.updateMatrix(); o.setMatrixAt( i, put.matrix ); } ); o.computeBoundingSphere(); o.userData.mid = o.boundingSphere.center; root.add( near( o, 380 ) ); }
		put.rotation.set( 0, 0, 0 ); put.scale.setScalar( 1 );

	}

	const under = T.def.shaft?.length ? yield* growUnder( scene, T ) : null, runes = growRunes( scene, T ); let dark = 0;
	const foe = T.def.boss?.length ? createEyeView( scene, T ) : null;
	return { root, eye: foe, /** how far down in it that is, and the light there */ light() { return under?.light( dark ); }, get deep() { return dark; }, update( eye, view = null, aimed = false ) {

		runes?.update( eye ); foe?.update( eye, view, aimed ); if ( under ) { dark = under.update( eye ); root.visible = eye.y > - 60; if ( ! root.visible ) return; }
		const t = clock.t; for ( const o of seen ) o.visible = ( o.userData.mid ?? o.position ).distanceTo( eye ) < o.userData.far + ( o.boundingSphere?.radius ?? 0 ); for ( const m of moving ) if ( ! m.o || m.o.visible ) m.go( t, eye );
		let n = 0; for ( const q of herd ) { const dx = eye.x - q.x, dz = eye.z - q.z, d = hypot( dx, dz ); if ( d > 230 ) continue; if ( mood ) { const want = atan2( dx, dz ), turn = Math.atan2( sn( want - q.a ), cs( want - q.a ) ); q.a += turn * 0.12; } put.position.set( q.x, q.y + ( mood ? 0 : max( 0, sn( t * 1.3 + q.hop ) - 0.96 ) * 9 ), q.z ); put.rotation.set( ! mood && sn( t * 0.35 + q.hop ) > 0 ? 0.16 : 0, q.a, 0 ); put.scale.setScalar( q.k ); put.updateMatrix(); sheep.setMatrixAt( n ++, put.matrix ); } sheep.count = n; sheep.instanceMatrix.needsUpdate = true;

	} };

}
