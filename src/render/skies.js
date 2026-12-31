// The sky, for a track with no land: a sea of clouds far down, more of them about, balloons, a little plane that flies round it all (from
// Monkey Roll's land), puffs along the edges of the ground that's cloud, and a tornado for a road that winds round one. Only to look at.
//   createClouds( scene, T, theme, land )  → as growWorld (world.js)
import * as THREE from 'three/webgpu';
import { attribute, color, float, mix, mrt, mx_noise_float, normalGeometry, normalView, positionGeometry, positionLocal, sin, smoothstep, uv, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './noise.js';
import { BITS } from './props.js';
import { U, toon } from './shade.js';

export const CLOUDS = - 62; // m: how high the sea of them lies
const { part } = BITS, { PI } = Math;
const PUFF = [ [ 0, 0, 0, 1 ], [ 1.05, - 0.12, 0.1, 0.72 ], [ - 1, - 0.15, - 0.1, 0.76 ], [ 0.3, - 0.1, 0.75, 0.68 ], [ - 0.35, - 0.12, - 0.7, 0.66 ], [ 1.75, - 0.25, - 0.1, 0.42 ], [ - 1.7, - 0.28, 0.15, 0.45 ] ];
const puffOf = ( d ) => mergeGeometries( PUFF.map( ( [ x, y, z, r ] ) => new THREE.IcosahedronGeometry( r, d ).scale( 1, 0.72, 1 ).translate( x, y, z ) ) );
export const cloudy = () => { const c = mix( color( 0xb9d3f2 ), color( 0xffffff ), smoothstep( - 0.5, 0.25, normalGeometry.y ) ); return toon( { rim: 0.3, colorNode: c } ); };
/** a balloon with its basket: 11 m across for 1, its middle at y 9 */
export const balloon = () => mergeGeometries( [ ...Array.from( { length: 10 }, ( _, i ) => part( new THREE.SphereGeometry( 5, 3, 14, i * PI / 5, PI / 5, 0, 2.5 ).scale( 1, 1.12, 1 ).translate( 0, 9, 0 ), 0xffffff, i % 2 ) ), part( new THREE.CylinderGeometry( 3, 1, 2.6, 14, 1, true ).translate( 0, 3.4, 0 ), 0xffc93d, 0 ), part( new THREE.BoxGeometry( 1.7, 1.3, 1.7 ), 0x9a5b34, 0 ), ...[ - 0.7, 0.7 ].flatMap( ( x ) => [ - 0.7, 0.7 ].map( ( z ) => part( new THREE.CylinderGeometry( 0.05, 0.05, 2, 4 ).translate( x, 1.4, z ), 0x6b4529, 0 ) ) ) ] );
export const tinted = () => toon( { rim: 0.25, side: THREE.DoubleSide, colorNode: mix( attribute( 'color', 'vec3' ), attribute( 'tint', 'vec3' ), attribute( 'own', 'float' ) ) } );

/** a funnel of wind in two layers that turn at their own speeds and sway: 1 m round at the top and 1 m high */
export function funnel( turns = 1, dusty = false ) {

	const o = new THREE.Group();
	for ( const [ wide, speed, thick ] of [ [ 0.72, 5, 0.8 ], [ 1, 3.2, 0.45 ] ] ) {

		const g = new THREE.CylinderGeometry( 1, 1, 1, 36, 22, true ).translate( 0, 0.5, 0 ), m = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, side: THREE.DoubleSide } );
		const t = positionGeometry.y, k = t.pow( 1.4 ).mul( 0.72 ).add( 0.28 ).mul( wide ), bend = sin( t.mul( 5 ).sub( U.time.mul( 1.6 ) ) ).mul( 0.07 ).mul( t.oneMinus().mul( 0.6 ).add( 0.4 ) );
		m.positionNode = vec3( positionLocal.x.mul( k ).add( bend ), positionLocal.y, positionLocal.z.mul( k ).add( bend.mul( 0.6 ) ) );
		const a = uv().x.mul( PI * 2 ).add( U.time.mul( speed * turns ) ).add( t.mul( 7 ) ), n = mx_noise_float( vec3( sin( a ).mul( 1.6 ), sin( a.add( PI / 2 ) ).mul( 1.6 ), t.mul( 9 ) ) );
		m.colorNode = vec4( mix( dusty ? vec3( 0.42, 0.2, 0.08 ) : vec3( 0.16, 0.22, 0.44 ), dusty ? vec3( 0.85, 0.52, 0.24 ) : vec3( 0.55, 0.66, 0.88 ), smoothstep( - 0.15, 0.2, n ) ), mix( float( thick * 0.8 ), float( Math.min( 1, thick * 1.2 ) ), smoothstep( - 0.12, 0.1, n ) ).mul( smoothstep( 0, 0.06, t ) ).mul( smoothstep( 1, 0.86, t ) ) );
		m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); o.add( new THREE.Mesh( g, m ) );

	}
	return o;

}

export function createClouds( scene, T, theme, land ) {

	const root = new THREE.Group(), r = mulberry32( T.def.seed ?? 17 ), { box } = land, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3( 0, 1, 0 ), v = new THREE.Vector3(), s3 = new THREE.Vector3(), cc = new THREE.Color(); scene.add( root );
	const cx = ( box.x0 + box.x1 ) / 2, cz = ( box.z0 + box.z1 ) / 2, W = ( box.x1 - box.x0 ) / 2, D = ( box.z1 - box.z0 ) / 2;
	// (how far from the nearest of the road, whichever way: nothing hangs in its way)
	const free = ( x, y, z ) => { let d = Infinity; for ( let i = 0; i < T.N; i += 6 ) { const p = T.S[ i ], h = p.aloft ? 11 : 4; d = Math.min( d, Math.hypot( p.p[ 0 ] - x, p.p[ 1 ] + h - y, p.p[ 2 ] - z ) - p.wall ); } return d; };
	const white = cloudy(), near = puffOf( 3 ), far = puffOf( 2 );
	const many = ( g, mat, list, shadow = false ) => { if ( ! list.length ) return null; const m = new THREE.InstancedMesh( g, mat, list.length ); list.forEach( ( [ x, y, z, a, kx, ky, kz ], i ) => m.setMatrixAt( i, m4.compose( v.set( x, y, z ), q.setFromAxisAngle( up, a ), s3.set( kx, ky, kz ) ) ) ); m.receiveShadow = shadow; m.computeBoundingSphere(); root.add( m ); return m; };
	// ---- the floor of them: thick below, thinner the further out; and those that hang about
	const floor = [], hung = [];
	for ( let i = 0; i < 520; i ++ ) { const a = r() * 6.283, d = 1.02 * Math.sqrt( r() ), k = 26 + 34 * r(), x = cx + Math.sin( a ) * d * ( W + 620 ), z = cz + Math.cos( a ) * d * ( D + 620 ); floor.push( [ x, CLOUDS - 12 * r(), z, r() * 6.283, k, k * 0.5, k ] ); }
	for ( let i = 0; i < 2400 && hung.length < 170; i ++ ) { const x = box.x0 - 260 + r() * ( 2 * W + 520 ), z = box.z0 - 260 + r() * ( 2 * D + 520 ), y = - 34 + 160 * r(), k = 6 + 15 * r() ** 1.5; if ( free( x, y, z ) > k * 2.2 + 8 ) hung.push( [ x, y, z, r() * 6.283, k, k * 0.72, k ] ); }
	many( far, white, floor ); // (in quarters, so what's out of view isn't drawn)
	for ( const a of [ 0, 1 ] ) for ( const b of [ 0, 1 ] ) many( near, white, hung.filter( ( p ) => ( p[ 0 ] > cx ) === !! a && ( p[ 2 ] > cz ) === !! b ) );
	// ---- where the ground is cloud: puffs all along its edges, and hanging under it
	for ( const f of T.fields ) for ( let a = 0; a < f.len; a += 120 ) {

		const l = []; for ( let s = f.s + a; s < Math.min( f.s + f.len, f.s + a + 120 ); s += 7 ) for ( const d of [ - 1, 1 ] ) { const w = T.wall( s ), k = 4 + 2.4 * r(), p = T.place( s, d * ( w + k * 0.95 ), - 1.7 ); l.push( [ ...p, r() * 6.283, k, k * 0.75, k ] ); if ( w > 14 ) for ( const x of [ 0.25, 0.72 ] ) { const K = 8 + 4 * r(); l.push( [ ...T.place( s, d * w * x, - 3.4 - K * 0.55 ), r() * 6.283, K, K * 0.7, K ] ); } }
		many( near, white, l, true );

	}
	// ---- balloons, drifting
	const mat = tinted(), floats = []; for ( let i = 0; i < 1500 && floats.length < 34; i ++ ) { const x = box.x0 - 120 + r() * ( 2 * W + 240 ), z = box.z0 - 120 + r() * ( 2 * D + 240 ), y = - 10 + 120 * r(), k = 0.9 + 1.3 * r(); if ( free( x, y + 9 * k, z ) > 9 * k + 12 && floats.every( ( o ) => Math.hypot( o[ 0 ] - x, o[ 1 ] - y, o[ 2 ] - z ) > 60 ) ) floats.push( [ x, y, z, k ] ); }
	const bg = balloon(), t = new Float32Array( floats.length * 3 ); floats.forEach( ( _, i ) => cc.set( theme.leaves[ i % theme.leaves.length ] ).toArray( t, i * 3 ) ); bg.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) );
	const aloft = new THREE.InstancedMesh( bg, mat, floats.length ); aloft.frustumCulled = false; root.add( aloft );
	// ---- the plane, its propeller, and what it leaves behind
	const plane = new THREE.Group(), own = ( g ) => { g.setAttribute( 'tint', new THREE.BufferAttribute( new Float32Array( g.attributes.position.count * 3 ), 3 ) ); return g; }, prop = new THREE.Mesh( own( mergeGeometries( [ 0, 1 ].map( ( k ) => part( new THREE.BoxGeometry( 0.28, 5, 0.1 ).rotateZ( k * PI / 2 ), 0x3a4152, 0 ) ) ) ), mat );
	plane.add( prop, new THREE.Mesh( own( mergeGeometries( [
		part( new THREE.CylinderGeometry( 1.15, 0.45, 8.4, 14 ).rotateX( PI / 2 ), 0xf4583e, 0 ), part( new THREE.CylinderGeometry( 1.25, 1.2, 1.5, 14 ).rotateX( PI / 2 ).translate( 0, 0, 4.7 ), 0xffd23f, 0 ), part( new THREE.SphereGeometry( 0.42, 10, 8 ).translate( 0, 0, 5.6 ), 0xffffff, 0 ),
		...[ - 0.75, 2 ].map( ( y ) => part( new THREE.BoxGeometry( 13, 0.24, 2.1 ).translate( 0, y, 1.6 ), 0xffd23f, 0 ) ), ...[ - 4.6, 4.6 ].flatMap( ( x ) => [ 1, 2.2 ].map( ( z ) => part( new THREE.CylinderGeometry( 0.09, 0.09, 2.7, 5 ).translate( x, 0.62, z ), 0xffffff, 0 ) ) ),
		part( new THREE.BoxGeometry( 4.8, 0.2, 1.4 ).translate( 0, 0.2, - 3.8 ), 0xffd23f, 0 ), part( new THREE.BoxGeometry( 0.2, 1.9, 1.5 ).translate( 0, 1.1, - 3.9 ), 0xffd23f, 0 ), part( new THREE.SphereGeometry( 0.62, 10, 8 ).translate( 0, 1.25, - 0.6 ), 0x9a5b34, 0 )
	] ) ), mat ) );
	prop.position.z = 5.55; plane.rotation.order = 'YXZ'; plane.scale.setScalar( 2.8 ); const wake = new THREE.InstancedMesh( new THREE.IcosahedronGeometry( 1, 2 ), white, 16 ); wake.frustumCulled = false; root.add( plane, wake );
	const flight = ( t, o ) => { const a = t * 0.075; return o.set( cx + Math.sin( a ) * ( W + 75 ), 88 + 12 * Math.sin( a * 2 + 1 ), cz + Math.cos( a ) * ( D + 75 ) ); }, p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
	// ---- the tornado a road goes round, with bits that fly about it
	const storms = ( T.def.sights ?? [] ).filter( ( s ) => s.kind === 'tornado' ).map( ( s ) => {

		let x = 0, z = 0, n = 0; for ( let a = - s.round / 2; a < s.round / 2; a += 2 ) { const p = T.at( s.s + a ); x += p.x; z += p.z; n ++; } x /= n; z /= n; let R = Infinity; for ( let a = - s.round * 0.7; a < s.round * 0.7; a += 4 ) { const p = T.at( s.s + a ); R = Math.min( R, Math.hypot( p.x - x, p.z - z ) - p.wall ); }
		const o = funnel( - 1 ), h = 185; o.position.set( x, CLOUDS - 4, z ); o.scale.set( R * 0.8, h, R * 0.8 ); root.add( o ); return { x, z, R: R * 0.8, h, y: CLOUDS - 4 };

	} ), BITSN = 70, bits = storms.length ? new THREE.InstancedMesh( new THREE.IcosahedronGeometry( 0.8, 0 ), toon( { color: 0x8d6b4a, rim: 0.3 } ), storms.length * BITSN ) : null; if ( bits ) { bits.frustumCulled = false; root.add( bits ); }
	const rnd = ( i ) => { const x = Math.sin( i * 91.7 + 1.9 ) * 43758.5453; return x - Math.floor( x ); }, e = new THREE.Euler();
	return {
		root, land, standing: [], storms, floats,
		update() {

			const t = U.time.value;
			floats.forEach( ( [ x, y, z, k ], i ) => aloft.setMatrixAt( i, m4.makeScale( k, k, k ).setPosition( x + 4 * Math.sin( t * 0.05 + i ), y + 2 * Math.sin( t * 0.3 + i * 2 ), z ) ) ); aloft.instanceMatrix.needsUpdate = true;
			flight( t, p0 ); flight( t + 0.1, p1 ).sub( p0 ); plane.position.copy( p0 ); prop.rotation.z = t * 26; plane.rotation.set( - Math.atan2( p1.y, Math.hypot( p1.x, p1.z ) ), Math.atan2( p1.x, p1.z ), - 0.38 + 0.06 * Math.sin( t * 0.9 ) );
			for ( let i = 0; i < 16; i ++ ) { const age = ( ( t * 4 ) % 1 + i ) / 4, k = Math.max( 1e-3, ( 1 + age ) * Math.min( 1, ( 4 - age ) * 1.5 ) ); flight( t - 0.4 - age, p1 ); wake.setMatrixAt( i, m4.makeScale( k, k, k ).setPosition( p1 ) ); } wake.instanceMatrix.needsUpdate = true;
			storms.forEach( ( s, j ) => { for ( let i = 0; i < BITSN; i ++ ) { const h = ( t * ( 0.03 + 0.04 * rnd( i ) ) + rnd( i + 60 ) ) % 1, d = s.R * ( 0.28 + 0.72 * h ** 1.4 ) * ( 1 + 0.12 * rnd( i + 120 ) ), a = rnd( i + 180 ) * 6.283 - t * 30 / d; bits.setMatrixAt( j * BITSN + i, m4.compose( v.set( s.x + Math.cos( a ) * d, s.y + h * s.h, s.z + Math.sin( a ) * d ), q.setFromEuler( e.set( t * 3 + i, t * 2 + i, 0 ) ), s3.setScalar( Math.max( 1e-3, Math.min( 1, h * 8, ( 1 - h ) * 8 ) * ( 0.5 + rnd( i + 240 ) ) ) ) ) ); } } ); if ( bits ) bits.instanceMatrix.needsUpdate = true;

		}
	};

}
