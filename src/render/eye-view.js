// The eye over hell's fields (mech.js: 'eye'), drawn: a great bloodshot ball in a cup of flesh, lidded, on leather wings, its nerves trailing behind it.
// It looks at whoever looks at it. Half beaten, its pupil tears open, and that's a mouth; and it's with that it comes down the road.
//   const E = createEyeView( scene, T )     E.update( eye, view (mech.js) or null, aimed )      E.dent()  E.down()
import * as THREE from 'three/webgpu';
import { abs as aabs, attribute, float, mix, mrt, mx_noise_float, normalView, positionLocal, sin, smoothstep, step, uniform, uv, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DASH } from '../game/mech.js';
import { alive, batWing, limb, merge, orb, paint, rope } from './beasts.js';
import { U, toon } from './shade.js';
import { createShots } from './shots.js';

const { PI, sin: sn, cos: cs, min, max, exp } = Math, R = 3.3, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), at = {};
const glows = ( o ) => { const m = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, ...o } ); m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; };
const added = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

/** everything but the ball and the lids: facing + z */
function flesh() {

	const F = 0x8a1a22, D = 0x4a0c16, l = [], r = ( x ) => x * R;
	// (the cup it sits in: the back of it, ridged, its rim swollen)
	l.push( paint( new THREE.SphereGeometry( r( 1.1 ), 36, 20, 0, PI * 2, 0, PI * 0.56 ).rotateX( - PI / 2 ), F ), rope( Array.from( { length: 25 }, ( _, i ) => { const a = i / 24 * PI * 2, k = 1.05 + 0.05 * sn( a * 7 ); return [ cs( a ) * r( k ), sn( a ) * r( k ), r( 0.2 + 0.07 * sn( a * 5 ) ) ]; } ), [ 0.42, 0.5, 0.42 ], D, { n: 72, m: 9 } ) );
	for ( let i = 0; i < 9; i ++ ) { const a = i / 9 * PI * 2 + 0.2, p = ( k, z ) => [ cs( a + z * 0.25 ) * r( k ), sn( a + z * 0.25 ) * r( k ), r( z ) ]; l.push( rope( [ p( 1.1, 0.15 ), p( 1.04, - 0.45 ), p( 0.7, - 0.9 ), p( 0.3, - 1.15 ) ], [ 0.2, 0.3, 0.26, 0.2 ], D, { m: 7 } ) ); }
	// (spines over the top of it)
	for ( const [ a, k ] of [ [ - 0.95, 0.7 ], [ - 0.5, 1 ], [ 0, 1.3 ], [ 0.5, 1 ], [ 0.95, 0.7 ] ] ) { const d = [ sn( a ), cs( a ) ]; l.push( rope( [ [ d[ 0 ] * r( 1 ), d[ 1 ] * r( 1 ), 0 ], [ d[ 0 ] * r( 1.22 + 0.1 * k ), d[ 1 ] * r( 1.22 + 0.1 * k ), - 0.4 ], [ d[ 0 ] * r( 1.2 + 0.45 * k ), d[ 1 ] * r( 1.2 + 0.45 * k ), - 1.7 ] ], [ 0.62 * k, 0.42 * k, 0.01 ], 0xf0d8b0, { ribs: 7, n: 20, m: 10 } ) ); }
	// (nerves: thick ones, and torn ends)
	for ( let i = 0; i < 8; i ++ ) { const a = i * 2.4, k = 0.15 + 0.5 * Math.sqrt( i / 8 ), x = cs( a ) * r( k ), y = sn( a ) * r( k ), L = 6.5 + 3 * ( ( i * 0.37 ) % 1 ), z0 = - r( 0.85 ), w = 0.42 - 0.03 * i, q = ( t, s ) => [ x * ( 1 + 0.5 * t ) + s * sn( i * 3 + t * 5 ), y * ( 1 - 0.3 * t ) - 1.6 * t * t + s * cs( i * 2 + t * 5 ), z0 - L * t ]; l.push( limb( [ rope( [ q( 0, 0 ), q( 0.25, 0.4 ), q( 0.5, 0.6 ), q( 0.75, 0.8 ), q( 1, 0.5 ) ], [ w, w * 0.9, w * 0.7, w * 0.5, 0.03 ], i % 2 ? 0xb8323a : 0x7a1620, { n: 26, m: 8 } ), orb( w * 0.75, ...q( 0.5, 0.6 ), 0xb8323a ) ], [ x, y, z0 ], { axis: i % 2 ? 'x' : 'y', amp: 0.3, rate: 3.4 + 0.3 * i, phase: i, lag: 0.32 } ) ); }
	for ( const d of [ - 1, 1 ] ) l.push( orb( 1.15, d * r( 0.95 ), r( 0.35 ), - r( 0.42 ), F, 1, 1.1, 1.1 ), batWing( d, { at: [ r( 0.98 ), r( 0.38 ), - r( 0.45 ) ], size: 3.5, skin: 0x7c1626, bone: 0x2a0810, rate: 7.5, amp: 0.5, lag: 0.3 } ) );
	return merge( l );

}
/** a lid: a half shell, lashes of bone along its edge */
const lid = ( up ) => { const g = new THREE.SphereGeometry( R * 1.06, 30, 10, 0, PI, 0, PI / 2 ), l = [ paint( g, 0x8a1a22 ), rope( Array.from( { length: 13 }, ( _, i ) => { const a = i / 12 * PI; return [ cs( a ) * R * 1.06, 0, sn( a ) * R * 1.06 ]; } ), [ 0.16, 0.3, 0.16 ], 0x4a0c16, { n: 36, m: 8 } ), ...Array.from( { length: 9 }, ( _, i ) => { const a = ( i + 1 ) / 10 * PI, k = up ? 1 : 0.6, x = cs( a ), z = sn( a ); return rope( [ [ x * R * 1.06, 0.1, z * R * 1.06 ], [ x * R * ( 1.1 + 0.14 * k ), 0.25, z * R * ( 1.1 + 0.14 * k ) ], [ x * R * ( 1.12 + 0.24 * k ), 0.25 + 0.75 * k, z * R * ( 1.12 + 0.24 * k ) ] ], [ 0.2, 0.15, 0.01 ], 0xf0d8b0, { n: 6, m: 6 } ); } ) ], q = merge( l ); if ( ! up ) q.rotateZ( PI ); return q; };

export function createEyeView( scene, T ) {

	const root = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(), gaze = new THREE.Group(), flash = uniform( 0 ), hurt = uniform( 0 ), maw = uniform( 0 ), charge = uniform( 0 ); scene.add( root ); root.add( all ); all.add( body ); body.add( gaze ); all.visible = false;
	const add = ( g, m, to = body, cast = false ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; to.add( o ); return o; }, sore = ( m, k = 1 ) => { m.emissiveNode = m.emissiveNode.add( vec3( 1, 0.42, 0.16 ).mul( flash.mul( k ) ) ).add( vec3( 0.5, 0.04, 0.02 ).mul( hurt.mul( sin( U.time.mul( 13 ) ).mul( 0.5 ).add( 0.5 ) ) ) ); return m; };
	const skin = sore( alive( { lume: 0.3 } ) ); add( flesh(), skin, body, true );

	// ---- the ball: white gone bad, veins in from its rim, an iris of embers, a slit. Or, later: a throat
	const p = positionLocal.normalize(), d = p.xy.length().add( p.z.lessThan( 0 ).select( float( 2 ), float( 0 ) ) ), n = mx_noise_float( p.mul( 3.1 ) ), vein = smoothstep( 0.1, 0.02, aabs( mx_noise_float( p.mul( 4.2 ).add( n.mul( 0.7 ) ) ) ) ).mul( smoothstep( 0.5, 0.95, d ) ), ang = p.y.atan( p.x );
	const ray = mx_noise_float( vec3( ang.mul( 7 ).sin().mul( 2 ), ang.mul( 5 ).cos().mul( 2 ), d.mul( 3 ).sub( U.time.mul( 0.5 ) ) ) ), slit = p.x.mul( 3.1 ).pow( 2 ).add( p.y.mul( 1.25 ).pow( 2 ) ).sqrt();
	const white = mix( mix( vec3( 1, 0.93, 0.8 ), vec3( 0.95, 0.55, 0.42 ), smoothstep( 0.62, 1, d ) ), vec3( 0.72, 0.05, 0.07 ), vein ), iris = mix( mix( vec3( 1, 0.82, 0.2 ), vec3( 0.95, 0.3, 0.04 ), step( 0, ray ) ), vec3( 0.35, 0.02, 0.05 ), smoothstep( 0.44, 0.52, d ) ), pupil = step( slit, 0.38 );
	const gorge = mix( vec3( 1.1, 0.35, 0.06 ), vec3( 0.2, 0.01, 0.04 ), smoothstep( 0.05, 0.5, d.add( sin( d.mul( 40 ).add( U.time.mul( 9 ) ) ).mul( 0.03 ) ) ) ), open = step( d, maw.mul( 0.74 ) ), seen = mix( mix( mix( white, iris, step( d, 0.53 ) ), vec3( 0.03, 0.0, 0.02 ), pupil ), gorge, open );
	const ball = toon( { rim: 0.3, colorNode: seen } ); ball.emissiveNode = ball.emissiveNode.add( seen.mul( mix( float( 0.3 ), float( 0.95 ), step( d, 0.53 ) ) ) ).add( vec3( 1, 0.5, 0.15 ).mul( charge.mul( step( d, 0.53 ) ) ).mul( 0.7 ) ); sore( ball, 0.7 ); add( new THREE.SphereGeometry( R, 48, 32 ), ball, gaze );
	// ---- its teeth, two rings of them: folded in when it's shut, out as it opens
	const tooth = rope( [ [ 0, 0, 0 ], [ 0, 0.5, 0.18 ], [ 0, 1.15, 0.02 ] ], [ 0.27, 0.19, 0.01 ], 0xfff0cf, { n: 8, m: 8 } ), bone = sore( toon( { rim: 0.3, colorNode: attribute( 'color', 'vec3' ) } ) ); bone.emissiveNode = bone.emissiveNode.add( attribute( 'color', 'vec3' ).mul( 0.3 ) );
	const teeth = [ 0, 1 ].flatMap( ( ring ) => Array.from( { length: ring ? 12 : 17 }, ( _, i ) => { const k = ring ? 12 : 17, o = new THREE.Group(), q = add( tooth, bone, o ); o.rotation.z = i / k * PI * 2 + ring * 0.2; gaze.add( o ); return { o, q, ring, big: 1 + 0.35 * ( i % 3 === 0 ) }; } ) ), gum = add( new THREE.TorusGeometry( 1, 0.11, 10, 44 ), sore( toon( { rim: 0.4, colorNode: vec3( 0.55, 0.05, 0.09 ) } ) ), gaze );
	const lids = [ true, false ].map( ( up ) => add( lid( up ), skin ) );

	// ---- what it throws
	const fire = glows( { alphaTest: 0.5 } ), lick = mx_noise_float( vec3( positionLocal.x.mul( 1.1 ), positionLocal.y.mul( 0.9 ).sub( U.time.mul( 7 ) ), positionLocal.z.mul( 1.1 ) ) ), heat = smoothstep( - 1.4, 5.4, positionLocal.y ).add( lick.mul( 0.4 ) );
	fire.colorNode = mix( mix( vec3( 1, 0.92, 0.5 ), vec3( 1, 0.5, 0.05 ), step( 0.2, heat ) ), vec3( 0.95, 0.17, 0.02 ), step( 0.45, heat ) ).mul( 1.35 ); fire.opacityNode = step( heat, 0.78 );
	const comet = new THREE.LatheGeometry( [ [ 0.01, - 1.3 ], [ 0.75, - 1.05 ], [ 1.25, - 0.3 ], [ 1.3, 0.4 ], [ 1.05, 1.5 ], [ 0.65, 3 ], [ 0.3, 4.4 ], [ 0.01, 5.6 ] ].map( ( q ) => new THREE.Vector2( ...q ) ), 18 );
	const mouth = new THREE.Object3D(); mouth.position.z = R * 1.08; gaze.add( mouth ); const shots = createShots( T, root, [ mouth ], { bomb: comet, bombMat: fire } );
	const glow = glows( { ...added } ); { const q = uv().sub( 0.5 ).mul( 2 ), e = q.length(), rays = sin( q.y.atan( q.x ).mul( 7 ).add( U.time.mul( 3 ) ) ).abs(); glow.colorNode = vec4( mix( vec3( 1.6, 0.4, 0.1 ), vec3( 2, 1.8, 1.2 ), smoothstep( 0.6, 0.1, e ) ), smoothstep( rays.mul( 0.5 ).add( 0.45 ), 0.1, e ) ); }
	const flare = add( new THREE.PlaneGeometry( 2, 2 ), glow, mouth ), hoop = glows( { ...added } ); hoop.colorNode = vec4( 1.5, 0.6, 0.2, 0.8 ); flare.position.z = 0.4; flare.renderOrder = 7; const hoops = [ 0, 1, 2 ].map( ( i ) => ( { i, o: add( new THREE.TorusGeometry( 1, 0.06, 6, 30 ), hoop, mouth ) } ) );
	const sight = glows( { depthTest: false, transparent: true } ); sight.colorNode = vec4( 0.35, 1, 0.45, 0.95 ); const lock = add( mergeGeometries( [ 0, 1, 2, 3 ].flatMap( ( i ) => [ new THREE.BoxGeometry( 1.8, 0.28, 0.1 ).translate( - 4.1, 4.9, 0 ), new THREE.BoxGeometry( 0.28, 1.8, 0.1 ).translate( - 4.9, 4.1, 0 ) ].map( ( g ) => g.rotateZ( i * PI / 2 ) ) ) ), sight, all ); lock.position.z = - 3; lock.renderOrder = 9;

	let hitAt = - 9, torn = 0, lit = 0; const from = new THREE.Vector3(), to = new THREE.Vector3(), want = new THREE.Quaternion(), look = new THREE.Matrix4(), O = new THREE.Vector3(), up = new THREE.Vector3( 0, 1, 0 ), turn = new THREE.Quaternion(); let last = U.time.value;
	return {
		dent() { hitAt = U.time.value; }, down() {},
		update( eyeAt, V = null, aimed = false ) {

			const now = U.time.value, dt = min( 0.1, max( 0, now - last ) ), k = V?.fell ?? 0, falling = k > 0; last = now; shots.hide(); all.visible = !! V && k < 3.2; if ( ! all.visible ) return;
			T.frame( V.s, V.u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); all.quaternion.setFromRotationMatrix( M ); all.position.set( ...T.place( V.s, V.u, V.h ) ); if ( all.position.distanceTo( eyeAt ) > 460 ) { all.visible = false; return; }
			// (facing back at them; leaning into where it goes; spinning down, when it's had enough)
			const e = V.biting ? V.t - V.biting.t : - 1, dash = e > DASH.warn, rear = e >= 0 && ! dash ? e / DASH.warn : 0; body.rotation.set( ( dash ? 0.05 : - 0.1 * rear ) + 0.06 * sn( now * 2.1 ) + k * 2.4, PI + 0.08 * sn( now * 1.1 ), ( dash ? 0 : 0.1 * sn( now * 0.9 ) ) + k * 4 ); body.position.set( 0, - k * k * 0.9 + 0.35 * sn( now * 7.5 + 2.4 ) * ( dash ? 0.2 : 1 ), 4 * rear * rear + k * k * 6 ); body.visible = all.position.distanceTo( eyeAt ) > 8.5; /* (not from inside it, as it goes by) */ body.scale.setScalar( falling ? max( 0.01, 1 - ( k / 3.2 ) ** 3 ) : 1 + 0.06 * rear );
			all.updateWorldMatrix( true, true );
			// (its look: at me, as far round as the lids let it)
			body.getWorldQuaternion( turn ).invert(); to.copy( eyeAt ).sub( all.position ).applyQuaternion( turn ).normalize(); if ( to.z < 0.72 ) { const q = Math.hypot( to.x, to.y ) || 1, w = 0.694; to.set( to.x / q * w, to.y / q * w, 0.72 ); } look.lookAt( to, O, up ); want.setFromRotationMatrix( look ); gaze.quaternion.slerp( want, 1 - exp( - dt * 9 ) );
			flash.value = max( 0, 1 - ( now - hitAt ) * 9 ) * 0.28; hurt.value = V.hp < 0.34 || falling ? 1 : 0; lock.visible = aimed && ! falling; if ( lock.visible ) lock.scale.setScalar( 1.15 + 0.06 * sn( now * 12 ) );
			// (torn open, from half way on; and wide, and shut, and wide as it comes)
			const half = V.hp <= 0.5 ? 1 : 0, goal = e >= 0 ? ( dash ? 0.72 + 0.28 * sn( now * 19 ) : 0.3 + 0.7 * rear ) : half * ( 0.55 + 0.08 * sn( now * 3 ) ); torn += ( goal - torn ) * ( 1 - exp( - dt * ( dash ? 26 : 7 ) ) ); maw.value = torn; const rim = R * 0.74 * torn, z = Math.sqrt( max( 0, R * R - rim * rim ) );
			for ( const { q, o, ring, big } of teeth ) { o.visible = torn > 0.06; q.position.set( 0, rim * ( ring ? 0.8 : 1 ), z - ring * 0.25 ); q.rotation.x = ring ? 2.75 - 0.6 * torn : 2.6 - 0.62 * torn; q.scale.setScalar( min( 1, torn * 2.2 ) * ( ring ? 0.7 : 1.05 ) * big ); } gum.visible = torn > 0.06; gum.position.z = z; gum.scale.set( max( 0.01, rim ), max( 0.01, rim ), 1 );
			const wink = max( 0, 1 - Math.abs( ( ( now * 0.31 ) % 1 ) - 0.5 ) * 26 ), shut = max( wink, falling ? 0.5 : 0 ), wide = e >= 0 ? 0.12 : 0; lids[ 0 ].rotation.x = - 0.72 - wide + 0.72 * shut; lids[ 1 ].rotation.x = 0.85 + wide - 0.85 * shut;
			all.updateWorldMatrix( true, true ); mouth.getWorldPosition( from ); const got = falling ? { charge: 0, lit: 0 } : shots.update( eyeAt, V, from ); lit = got.lit; charge.value = min( 1, got.charge );
			for ( const { o, i } of hoops ) { const x = ( now * 1.9 + i / 3 ) % 1; o.visible = got.charge > 0.05 && ! lit; o.scale.setScalar( 0.3 + 4.2 * ( 1 - x ) * ( 0.4 + 0.6 * got.charge ) ); } flare.visible = lit > 0.02; flare.scale.setScalar( 4.2 * lit * ( 1 + 0.12 * sn( now * 47 ) ) );

		}
	};

}
