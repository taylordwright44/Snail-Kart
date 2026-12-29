// Snailcat in a kart: the model (public/models/snailcat.glb) rides in a kart made here; the kart's body is its player's colour.
//   const models = await loadModels( renderer );  const v = createKartView( models, scene );  v.color = '#ff4d5e';
//   v.update( T, { d, u, h, a, vd, w, st, s, l, g, b, … }, dt )
import * as THREE from 'three/webgpu';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attribute, mix, texture, uniform, uv, float } from 'three/tsl';
import { toon } from './shade.js';
import { loadAll } from './assets.js';

const WHO = 1.75, SEAT = [ 0, 0.46, - 0.1 ], WHEELS = [ [ - 0.78, 0.33, 0.82, 0.33 ], [ 0.78, 0.33, 0.82, 0.33 ], [ - 0.84, 0.4, - 0.78, 0.4 ], [ 0.84, 0.4, - 0.78, 0.4 ] ];
const { damp } = THREE.MathUtils;
let made = null;
function parts() {

	if ( made ) return made;
	const paint = ( g, c, own = 0 ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); p.setAttribute( 'own', new THREE.BufferAttribute( new Float32Array( n ).fill( own ), 1 ) ); return p; };
	const blob = ( x, y, z, a, b, c ) => new THREE.SphereGeometry( 1, 22, 14 ).scale( a, b, c ).translate( x, y, z ), rod = ( r0, r1, h ) => new THREE.CylinderGeometry( r0, r1, h, 14 );
	const body = mergeGeometries( [
		paint( blob( 0, 0.36, 0.1, 0.66, 0.27, 1.28 ), 0xffffff, 1 ), paint( blob( 0, 0.42, 1.0, 0.46, 0.24, 0.56 ), 0xffffff, 1 ), // (its hull and nose)
		...[ - 1, 1 ].map( ( d ) => paint( blob( d * 0.56, 0.43, - 0.25, 0.22, 0.2, 0.72 ), 0xffffff, 1 ) ), paint( blob( 0, 0.24, 0, 0.72, 0.12, 1.2 ), 0x2a3350 ),
		paint( new THREE.TorusGeometry( 0.5, 0.09, 8, 26 ).rotateX( Math.PI / 2 ).scale( 1, 1, 1.42 ).translate( 0, 0.6, - 0.12 ), 0xffd23f ), // (round the seat)
		paint( blob( 0, 0.48, 1.52, 0.13, 0.13, 0.1 ), 0xffd23f ), ...[ - 0.27, 0.27 ].map( ( x ) => paint( blob( x, 0.55, 1.33, 0.12, 0.13, 0.1 ), 0xfffbe8 ) ),
		...[ - 0.3, 0.3 ].map( ( x ) => paint( rod( 0.1, 0.13, 0.5 ).rotateX( - 1.2 ).translate( x, 0.5, - 1.32 ), 0x8d97b5 ) ),
		...[ - 0.5, 0.5 ].map( ( x ) => paint( new THREE.BoxGeometry( 0.08, 0.5, 0.2 ).translate( x, 0.72, - 1.08 ), 0x2a3350 ) ), paint( new THREE.BoxGeometry( 1.5, 0.08, 0.42 ).rotateX( - 0.15 ).translate( 0, 0.98, - 1.13 ), 0xffffff, 1 ),
		...[ 0.82, - 0.78 ].map( ( z ) => paint( rod( 0.06, 0.06, 1.5 ).rotateZ( Math.PI / 2 ).translate( 0, 0.34, z ), 0x2a3350 ) )
	] );
	const wheel = mergeGeometries( [ paint( new THREE.TorusGeometry( 0.7, 0.32, 10, 22 ).rotateY( Math.PI / 2 ), 0x23283c ), paint( rod( 0.62, 0.62, 0.42 ).rotateZ( Math.PI / 2 ), 0xffe9b0 ), ...[ 0, 1, 2 ].map( ( k ) => paint( new THREE.BoxGeometry( 0.46, 1.1, 0.16 ).rotateX( k * Math.PI / 3 ), 0xf2a63c ) ) ] );
	// (its own colour: looked up as each is drawn. A uniform a kart would be the first one's for all of them)
	const tint = uniform( new THREE.Color() ).onObjectUpdate( ( { object }, self ) => { self.value.copy( object.userData.paint?.tint ?? self.value ); } );
	const fade = uniform( 1 ).onObjectUpdate( ( { object } ) => object.userData.paint?.fade ?? 1 );
	const mat = toon( { rim: 0.4, colorNode: mix( attribute( 'color', 'vec3' ), tint, attribute( 'own', 'float' ) ), transparent: false } );
	void fade; void float;
	return made = { body, wheel, mat };

}

export async function loadModels( renderer ) {

	const [ m ] = await loadAll( renderer, [ 'snailcat' ] ); let mat = null;
	m.scene.traverse( ( o ) => { if ( o.isMesh ) { o.material = mat ??= toon( { colorNode: texture( o.material.map, uv() ).rgb, rim: 0.35 } ); o.castShadow = true; o.frustumCulled = false; } } );
	return { body: m.scene, clips: m.animations };

}

const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), at = {};
export function createKartView( models, scene ) {

	const P = parts(), root = new THREE.Group(), tilt = new THREE.Group(), paint = { tint: new THREE.Color() }; root.add( tilt ); scene.add( root );
	const hull = new THREE.Mesh( P.body, P.mat ); hull.userData.paint = paint; hull.castShadow = true; hull.receiveShadow = true; tilt.add( hull );
	const wheels = WHEELS.map( ( [ x, y, z, r ], i ) => { const g = new THREE.Group(), w = new THREE.Mesh( P.wheel, P.mat ); w.userData.paint = paint; w.scale.setScalar( r ); w.castShadow = true; g.position.set( x, y, z ); g.add( w ); tilt.add( g ); return { g, w, r, front: i < 2 }; } );
	const who = clone( models.body ); who.scale.setScalar( WHO ); who.position.set( ...SEAT ); tilt.add( who );
	const mixer = new THREE.AnimationMixer( who ), clip = ( n ) => mixer.clipAction( models.clips.find( ( c ) => c.name === n ) ), idle = clip( 'Idle' ), cheers = clip( 'Victory_Cheer' ), ouch = clip( 'Collision_Hit' ), bone = ( n ) => who.getObjectByName( n );
	idle.play(); idle.time = Math.random() * 2; cheers.play().setEffectiveWeight( 0 ); ouch.setLoop( THREE.LoopOnce );
	const head = bone( 'Head' ), neck = bone( 'Neck' ), ears = [ bone( 'Ear_L' ), bone( 'Ear_R' ) ];
	let roll = 0, st = 0, yaw = 0, pitch = 0, squash = 0, sv = 0, joy = 0, wasG = 1, first = true; const up = new THREE.Vector3( 0, 1, 0 );
	return {
		root, up, pos: root.position, at: null, // (at: the world it's in; game.js puts it there)
		set color( c ) { paint.tint.set( c ); }, get visible() { return root.visible; }, set visible( v ) { root.visible = v; },
		hit() { ouch.reset().setEffectiveWeight( 1 ).setEffectiveTimeScale( 1.6 ).play(); },
		update( T, k, dt, cheer = false ) {

			T.at( k.d, at ); const c = Math.cos( k.a ), s = Math.sin( k.a );
			Z.set( ...[ 0, 1, 2 ].map( ( i ) => at.f[ i ] * c + at.r[ i ] * s ) ); Y.fromArray( at.n ); if ( first ) up.copy( Y ); up.lerp( Y, 1 - Math.exp( - ( k.g ? 14 : 3 ) * dt ) ).normalize(); Z.addScaledVector( up, - Z.dot( up ) ).normalize(); X.crossVectors( up, Z );
			root.quaternion.setFromRotationMatrix( M.makeBasis( X, up, Z ) ); root.position.set( ...T.place( k.d, k.u, k.h ) ); first = false;
			// (leaning, sliding out, nose up in the air, down on its springs as it lands)
			st = damp( st, k.st ?? 0, 12, dt ); roll = damp( roll, ( k.st ?? 0 ) * Math.min( 1, Math.abs( k.vd ) / 18 ) * 0.09 + ( k.s ?? 0 ) * 0.07, 8, dt ); yaw = damp( yaw, ( k.s ?? 0 ) * 0.24, 9, dt );
			pitch = damp( pitch, k.g ? ( k.b ? - 0.06 : 0 ) + ( k.rise ?? 0 ) : - 0.1, 7, dt );
			if ( k.g && ! wasG ) sv = - 2.4; wasG = k.g; sv += ( - squash * 260 - sv * 17 ) * dt; squash += sv * dt; squash = Math.max( - 0.16, Math.min( 0.16, squash ) );
			tilt.rotation.set( pitch, - yaw, roll ); tilt.position.y = squash * 0.6; hull.scale.set( 1 - squash * 0.4, 1 + squash, 1 );
			for ( const w of wheels ) { w.g.rotation.y = w.front ? - st * 0.42 + ( k.s ?? 0 ) * 0.3 : 0; w.w.rotation.x += k.vd * dt / w.r; }
			joy = damp( joy, cheer ? 1 : 0, 6, dt ); idle.setEffectiveWeight( 1 - joy ); cheers.setEffectiveWeight( joy ); mixer.update( dt );
			// (looking where it goes; ears back with the wind)
			for ( const [ b, f ] of [ [ neck, 0.2 ], [ head, 0.3 ] ] ) b?.quaternion.premultiply( Q.setFromAxisAngle( THREE.Object3D.DEFAULT_UP, - ( st + ( k.s ?? 0 ) * 0.6 ) * f * ( 1 - joy ) ) );
			void ears;

		},
		dispose() { mixer.stopAllAction(); who.traverse( ( o ) => o.skeleton?.dispose() ); root.removeFromParent(); }
	};

}
