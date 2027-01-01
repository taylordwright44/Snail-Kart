// The mech in space's great tube (mech.js), drawn: plate over dark joints, and jointed. It hangs on its jets with its legs swinging after it, keeps its
// eye and both cannons on whoever looks at it, spins them up before it fires, is kicked back by it, throws its arms up for its wave, and loses its
// plates as it's beaten.
//   const B = createMechBody( body )      body: a group, 1 : 1, looking back at who chases it ( − z )
//     B.hands: [ Object3D × 2 ], where its beams come from      B.skin: to flash      B.update( { now, dt, eye, u, charge, lit, hp, wave, dent, k } )     wave: − 1 … 1: arms up, arms down; k: s since it was beaten
import * as THREE from 'three/webgpu';
import { attribute, fract, mix, mrt, normalView, smoothstep, step, uv, vec3, vec4 } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge, orb, paint, rope } from './beasts.js';
import { U, toon } from './shade.js';

const { PI, sin: sn, min, max, exp, abs } = Math, WHITE = 0xf2f4ff, GREY = 0xaab2d4, DARK = 0x23274a, VIOLET = 0x7a4dff, DEEP = 0x4a2cc0, HOT = 0xff5a36, GOLD = 0xffc93d;
const glows = ( o ) => { const m = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, ...o } ); m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; };
/** a plate, its edges eased; turned, then put there */
const plate = ( w, h, d, [ x, y, z ], c, [ a, b, e ] = [ 0, 0, 0 ], r = 0.14 ) => paint( new RoundedBoxGeometry( w, h, d, 2, min( r, w / 2.1, h / 2.1, d / 2.1 ) ).rotateZ( e ).rotateY( b ).rotateX( a ).translate( x, y, z ), c );
/** a plate cut from a card: points ( x, y ), d thick, along z */
const cut = ( P, d, c ) => { const s = new THREE.Shape(); P.forEach( ( [ x, y ], i ) => s[ i ? 'lineTo' : 'moveTo' ]( x, y ) ); return paint( new THREE.ExtrudeGeometry( s, { depth: d, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 } ).translate( 0, 0, - d / 2 ), c ); };
/** a barrel along z */
const pipe = ( a, b, l, [ x, y, z ], c, n = 20 ) => paint( new THREE.CylinderGeometry( a, b, l, n ).rotateX( PI / 2 ).translate( x, y, z ), c ), ring = ( r, t, [ x, y, z ], c ) => paint( new THREE.TorusGeometry( r, t, 8, 26 ).translate( x, y, z ), c );
const both = ( f ) => [ - 1, 1 ].map( f );

// (all of it looks along + z here)
const TORSO = () => merge( [
	// a chest like a prow: two slabs to a ridge, a collar, vents under each
	both( ( d ) => [ cut( [ [ 0.05, 1.35 ], [ 1.75, 1.5 ], [ 2.15, 0.75 ], [ 1.55, - 0.35 ], [ 0.35, - 0.95 ], [ 0.05, - 0.8 ] ], 0.7, WHITE ).scale( d, 1, 1 ).rotateY( d * 0.34 ).translate( 0, 0.2, 0.95 ), plate( 0.95, 0.5, 0.25, [ d * 1.05, 0.95, 1.18 ], VIOLET, [ 0, d * 0.34, d * 0.08 ] ), ...[ 0, 1, 2 ].map( ( i ) => plate( 0.75 - i * 0.13, 0.1, 0.2, [ d * ( 1.05 - i * 0.07 ), 0.45 - i * 0.2, 1.17 ], DARK, [ 0, d * 0.34, d * 0.1 ], 0.04 ) ), plate( 0.9, 0.55, 2, [ d * 1.25, 1.75, 0 ], VIOLET, [ 0, 0, - d * 0.22 ] ), plate( 0.5, 1.6, 1.5, [ d * 1.75, 0.5, - 0.05 ], GREY, [ 0, 0, - d * 0.12 ] ) ] ),
	plate( 3.3, 2.5, 1.7, [ 0, 0.5, - 0.1 ], DARK, undefined, 0.4 ), ring( 0.56, 0.15, [ 0, 0.42, 1.42 ], GOLD ), pipe( 0.55, 0.62, 0.5, [ 0, 0.42, 1.15 ], DARK ), plate( 1.3, 0.55, 1.1, [ 0, 1.85, 0.25 ], DARK ),
	// a waist of ribs, and its skirts
	...[ 0, 1, 2 ].map( ( i ) => plate( 1.75 - i * 0.16, 0.32, 1.25 - i * 0.08, [ 0, - 1.0 - i * 0.36, 0 ], i % 2 ? GREY : DARK, undefined, 0.15 ) ), plate( 1.9, 0.6, 1.3, [ 0, - 2.15, 0 ], WHITE, undefined, 0.2 ), cut( [ [ - 0.5, 0.35 ], [ 0.5, 0.35 ], [ 0.34, - 0.55 ], [ 0, - 1 ], [ - 0.34, - 0.55 ] ], 0.3, HOT ).translate( 0, - 2.15, 0.75 ), plate( 0.34, 0.2, 0.2, [ 0, - 2.05, 1 ], GOLD ), both( ( d ) => cut( [ [ 0, 0.3 ], [ 0.95, 0.15 ], [ 1.05, - 0.6 ], [ 0.25, - 1 ] ], 0.28, VIOLET ).scale( d, 1, 1 ).rotateY( d * 0.5 ).translate( d * 0.62, - 2.05, 0.62 ) ),
	// a pack behind, and its jets
	plate( 2.5, 2, 1.1, [ 0, 0.8, - 1.35 ], GREY, undefined, 0.3 ), both( ( d ) => [ paint( new THREE.CylinderGeometry( 0.55, 0.42, 1.2, 18 ).rotateX( 0.5 ).translate( d * 0.8, - 0.2, - 1.75 ), DARK ), paint( new THREE.CylinderGeometry( 0.5, 0.72, 0.7, 18, 1, true ).rotateX( 0.5 ).translate( d * 0.8, - 0.95, - 2.15 ), HOT ) ] )
] );
const HEAD = () => merge( [
	orb( 0.86, 0, 0.55, - 0.1, WHITE, 1, 1, 1.12 ), plate( 1.15, 0.5, 0.5, [ 0, 0.5, 0.55 ], DARK, undefined, 0.16 ), plate( 1.5, 0.3, 0.55, [ 0, 0.92, 0.5 ], WHITE, [ 0.15, 0, 0 ] ), both( ( d ) => plate( 0.75, 0.16, 0.3, [ d * 0.36, 0.78, 0.86 ], VIOLET, [ 0, d * 0.22, d * 0.36 ], 0.06 ) ),
	// a jaw like a vice, a grille in it; cheeks
	cut( [ [ - 0.52, 0.22 ], [ 0.52, 0.22 ], [ 0.44, - 0.34 ], [ 0, - 0.62 ], [ - 0.44, - 0.34 ] ], 0.5, GREY ).translate( 0, 0.02, 0.6 ), ...[ - 0.26, 0, 0.26 ].map( ( x ) => plate( 0.1, 0.42, 0.14, [ x, - 0.08, 0.92 ], DARK, undefined, 0.04 ) ), both( ( d ) => cut( [ [ 0, 0.5 ], [ 0.34, 0.2 ], [ 0.2, - 0.6 ], [ - 0.06, - 0.3 ] ], 0.7, WHITE ).scale( d, 1, 1 ).translate( d * 0.58, 0.1, 0.35 ) ),
	// a crest: a V of gold from a red gem; ears with fins
	both( ( d ) => cut( [ [ 0.05, 0 ], [ 0.3, 0.22 ], [ 1.75, 1.45 ], [ 0.95, 0.42 ], [ 0.12, - 0.22 ] ], 0.1, GOLD ).scale( d, 1, 1 ).translate( 0, 1.2, 0.74 ) ), plate( 0.3, 0.42, 0.26, [ 0, 1.2, 0.8 ], HOT, [ 0.1, 0, 0 ], 0.1 ), plate( 0.24, 0.5, 1.5, [ 0, 1.42, - 0.15 ], VIOLET, [ - 0.1, 0, 0 ], 0.1 ), both( ( d ) => [ paint( new THREE.CylinderGeometry( 0.36, 0.36, 0.3, 18 ).rotateZ( PI / 2 ).translate( d * 0.92, 0.5, - 0.1 ), VIOLET ), cut( [ [ - 0.16, 0 ], [ 0.16, 0 ], [ 0.02, 1.35 ], [ - 0.24, 1.1 ] ], 0.1, WHITE ).rotateY( PI / 2 ).rotateZ( - d * 0.16 ).translate( d * 1.08, 0.6, - 0.1 ) ] )
] );
// (an arm hangs from its shoulder; this one's its left, + x. Above the elbow; the plate over its shoulder, which comes off; below the elbow: all gun)
const UPPER = () => merge( [ orb( 0.72, 0, 0, 0, DARK ), rope( [ [ 0, 0, 0 ], [ 0.3, - 1, 0 ], [ 0.35, - 1.75, 0 ] ], [ 0.46, 0.4, 0.42 ], DARK, { m: 14 } ), plate( 0.85, 0.95, 0.85, [ 0.3, - 0.95, 0 ], GREY, [ 0, 0, 0.1 ] ), orb( 0.6, 0.35, - 1.8, 0, VIOLET ) ] );
const GUARD = () => merge( [ paint( new THREE.SphereGeometry( 1.2, 26, 12, 0, PI * 2, 0, PI * 0.5 ).scale( 1.08, 1, 1.1 ).rotateZ( - 0.38 ).translate( 0.18, 0.05, 0 ), WHITE ), rope( Array.from( { length: 17 }, ( _, i ) => { const a = i / 16 * PI * 2, q = new THREE.Vector3( 1.27 * Math.cos( a ), 0, 1.3 * sn( a ) ).applyAxisAngle( new THREE.Vector3( 0, 0, 1 ), - 0.38 ); return [ q.x + 0.18, q.y + 0.05, q.z ]; } ), [ 0.13, 0.13 ], VIOLET, { n: 40, m: 8 } ), cut( [ [ 0, 0 ], [ 1.15, 0.3 ], [ 1.95, 1.15 ], [ 0.5, 0.72 ] ], 0.36, HOT ).translate( 0.5, 0.45, 0 ), plate( 0.3, 0.3, 1.7, [ 0.35, 1.22, 0 ], GOLD, [ 0, 0, - 0.38 ], 0.1 ) ] );
const GUN = () => merge( [ pipe( 0.66, 0.5, 1.3, [ 0, 0, 0.1 ], GREY ), pipe( 0.82, 0.74, 1.7, [ 0, 0, 1.3 ], WHITE ), ring( 0.8, 0.13, [ 0, 0, 0.62 ], VIOLET ), ring( 0.84, 0.13, [ 0, 0, 2.15 ], HOT ), pipe( 0.52, 0.62, 0.7, [ 0, 0, 2.5 ], DARK ), plate( 0.34, 0.6, 2.1, [ 0, 0.78, 0.95 ], VIOLET, undefined, 0.12 ), plate( 0.5, 0.34, 1.1, [ 0, - 0.85, 1.1 ], DARK, undefined, 0.1 ), both( ( d ) => cut( [ [ - 1.3, 0 ], [ 0.9, 0 ], [ 0.3, 0.5 ], [ - 1.7, 0.95 ] ], 0.12, VIOLET ).rotateY( - PI / 2 ).rotateZ( - d * 1.35 ).translate( d * 0.72, 0.05, 1.1 ) ) ] );
const PRONGS = () => merge( [ 0, 1, 2, 3 ].map( ( i ) => cut( [ [ 0, - 0.14 ], [ 0.75, - 0.3 ], [ 1.55, - 0.5 ], [ 0.85, 0.14 ], [ 0, 0.18 ] ], 0.3, i % 2 ? GREY : GOLD ).rotateY( - PI / 2 ).translate( 0, 0.66, 0 ).rotateZ( i * PI / 2 ) ) );
const THIGH = () => merge( [ orb( 0.5, 0, 0, 0, DARK ), rope( [ [ 0, 0, 0 ], [ 0.08, - 1.5, 0.1 ] ], [ 0.4, 0.42 ], DARK, { m: 12 } ), plate( 0.92, 1.15, 0.95, [ 0.06, - 0.72, 0.08 ], WHITE, undefined, 0.2 ), plate( 0.3, 0.8, 0.2, [ 0.08, - 0.7, 0.58 ], VIOLET, undefined, 0.08 ) ] );
const SHIN = () => merge( [ orb( 0.46, 0, 0, 0, DARK ), cut( [ [ - 0.42, 0.42 ], [ 0.42, 0.42 ], [ 0.5, - 0.1 ], [ 0, - 0.55 ], [ - 0.5, - 0.1 ] ], 0.3, HOT ).translate( 0, 0.02, 0.5 ), cut( [ [ - 0.42, 0 ], [ 0.42, 0 ], [ 0.78, - 1.5 ], [ 0.5, - 2.05 ], [ - 0.5, - 2.05 ], [ - 0.78, - 1.5 ] ], 0.85, WHITE ), plate( 0.4, 1.3, 0.3, [ 0, - 1.05, 0.5 ], VIOLET, undefined, 0.1 ), plate( 0.95, 0.5, 1.75, [ 0, - 2.3, 0.4 ], DARK, undefined, 0.18 ), plate( 1.05, 0.34, 0.75, [ 0, - 2.28, 1.05 ], GOLD, [ 0.12, 0, 0 ], 0.14 ), paint( new THREE.CylinderGeometry( 0.34, 0.5, 0.35, 16, 1, true ).translate( 0, - 2.65, - 0.05 ), HOT ) ] );
// (a wing: three blades on a root, each to be fanned on its own)
const BLADE = ( i ) => merge( [ cut( [ [ 0, - 0.2 ], [ 0.9, - 0.38 ], [ 3.7 - i * 0.55, 0.2 ], [ 4.3 - i * 0.6, 0.75 ], [ 0.8, 0.42 ], [ 0, 0.24 ] ], 0.14, i % 2 ? VIOLET : WHITE ), cut( [ [ 2.2 - i * 0.3, 0 ], [ 3.55 - i * 0.55, 0.26 ], [ 4 - i * 0.58, 0.62 ], [ 2.3 - i * 0.3, 0.38 ] ], 0.2, i % 2 ? GOLD : HOT ) ] );

export function createMechBody( body ) {

	const own = attribute( 'color', 'vec3' ), skin = toon( { rim: 0.5, side: THREE.DoubleSide, colorNode: own } ), rig = new THREE.Group(); rig.rotation.y = PI; body.add( rig ); skin.emissiveNode = skin.emissiveNode.add( own.mul( 0.36 ) );
	const add = ( g, m, to = rig, at = [ 0, 0, 0 ], cast = true ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.position.set( ...at ); to.add( o ); return o; }, joint = ( to, x, y, z ) => { const g = new THREE.Group(); g.position.set( x, y, z ); to.add( g ); return g; };
	const visor = glows(); visor.colorNode = mix( vec3( 1.2, 0.1, 0.08 ), vec3( 1.5, 1.2, 0.6 ), smoothstep( 0.14, 0.02, uv().x.sub( fract( U.time.mul( 0.55 ) ).mul( 2 ).sub( 1 ).abs() ).abs() ) );
	const core = glows(); { const p = uv().sub( 0.5 ).mul( 2 ), a = p.y.atan( p.x ), d = p.length(); core.colorNode = mix( vec3( 1.5, 1.4, 1.1 ), vec3( 1.2, 0.25, 0.7 ), smoothstep( 0.1, 0.9, d.add( step( 0.5, fract( a.mul( 0.955 ).sub( U.time.mul( 0.8 ) ) ) ).mul( 0.3 ) ) ) ); }
	const jet = glows( { transparent: true, depthWrite: false } ); jet.colorNode = vec4( mix( vec3( 0.2, 0.7, 1 ), vec3( 1.3 ), smoothstep( 0.5, 1, uv().y ) ), smoothstep( 0, 0.8, uv().y ).mul( 0.85 ) ); const plume = new THREE.ConeGeometry( 0.55, 3.4, 14, 1, true ).rotateX( PI ).translate( 0, - 1.7, 0 );
	const chest = joint( rig, 0, 0, 0 ); add( TORSO(), skin, chest ); const heart = add( new THREE.CircleGeometry( 0.52, 26 ), core, chest, [ 0, 0.42, 1.47 ], false ), head = joint( chest, 0, 2.15, 0.35 ); add( HEAD(), skin, head ); add( new THREE.PlaneGeometry( 1.02, 0.2 ).translate( 0, 0.56, 0.83 ), visor, head, [ 0, 0, 0 ], false );
	const upper = UPPER(), guard = GUARD(), gun = GUN(), prongs = PRONGS(), thigh = THIGH(), shin = SHIN(), blades = [ 0, 1, 2 ].map( BLADE ), jets = [];
	// (the other side's is the same, seen in a glass)
	const arms = both( ( d ) => { const side = joint( chest, d * 2.35, 1.35, 0 ); side.scale.x = d; const shoulder = joint( side, 0, 0, 0 ); add( upper, skin, shoulder ); const cap = add( guard, skin, side ), elbow = joint( shoulder, 0.35, - 1.8, 0 ), barrel = joint( elbow, 0, 0, 0 ); add( gun, skin, barrel ); const claw = joint( barrel, 0, 0, 2.55 ); add( prongs, skin, claw ); const hand = new THREE.Object3D(); hand.position.z = 3.9; barrel.add( hand ); return { d, side, shoulder, cap, elbow, barrel, claw, hand, kick: 0 }; } );
	const legs = both( ( d ) => { const side = joint( rig, d * 0.72, - 2.5, 0 ); side.scale.x = d; const hip = joint( side, 0, 0, 0 ); add( thigh, skin, hip ); const knee = joint( hip, 0.08, - 1.5, 0.1 ); add( shin, skin, knee ); const j = add( plume, jet, knee, [ 0, - 2.75, - 0.05 ], false ); jets.push( { o: j, k: 0.62 } ); return { d, hip, knee }; } );
	const wings = both( ( d ) => { const side = joint( chest, d * 0.95, 1.2, - 1.75 ); side.scale.x = d; return blades.map( ( g, i ) => { const o = joint( side, 0, - i * 0.35, - i * 0.16 ); add( g, skin, o ); return o; } ); } );
	both( ( d ) => { const o = add( plume, jet, chest, [ d * 0.8, - 1.2, - 2.3 ], false ); o.rotation.x = 0.5; jets.push( { o, k: 1 } ); } );

	const V = new THREE.Vector3(), look = new THREE.Vector2(), T = new THREE.Vector3(); let was = null, vu = 0, spun = 0, jerk = 0, wave = 0, power = 0;
	return {
		hands: arms.map( ( a ) => a.hand ), rig, skin,
		update( { now, dt, eye, u, charge, lit, hp, arms: up = 0, dent = false, k = 0 } ) {

			if ( was !== null && dt > 0 ) vu += ( max( - 20, min( 20, ( abs( u - was ) > 12 ? 0 : u - was ) / dt ) ) - vu ) * ( 1 - exp( - dt * 5 ) ); was = u; const ease = ( r ) => 1 - exp( - dt * r ), breath = sn( now * 2.3 ), lean = vu / 20;
			if ( dent ) jerk = 1; jerk *= exp( - dt * 9 ); wave += ( up - wave ) * ease( up < 0 ? 26 : 7 ); power += ( min( 1, charge ) - power ) * ease( 10 );
			rig.updateWorldMatrix( true, false ); T.copy( rig.worldToLocal( V.copy( eye ) ) ); const far = max( 6, T.z ); look.lerp( { x: max( - 0.8, min( 0.8, Math.atan2( T.x, far ) ) ), y: max( - 0.6, min( 0.6, Math.atan2( T.y - 2, far ) ) ) }, ease( 6 ) );
			chest.rotation.set( 0.05 * breath - 0.16 * power + 0.3 * lit - 0.25 * max( 0, wave ), look.x * 0.35, 0.05 * sn( now * 1.1 ) ); head.rotation.set( - look.y * 0.8 + 0.35 * jerk, look.x * 0.6 + jerk * 0.25 * sn( now * 60 ), 0.06 * sn( now * 0.9 ) ); head.position.y = 2.15 + 0.04 * breath;
			spun += dt * ( 0.6 + 26 * power + 14 * min( 1, lit ) );
			for ( const a of arms ) {

				a.kick += ( min( 1, lit ) - a.kick ) * ease( lit > a.kick ? 40 : 6 ); const s = sn( now * 1.7 + a.d ), flail = k ? sn( now * 13 + a.d * 2 ) : 0;
				// (out at the elbow, its gun along at us; both up over its head, and down, for the wave)
				a.side.rotation.set( - 2.5 * max( 0, wave ) + 0.5 * max( 0, - wave ), 0, 0 ); a.shoulder.rotation.set( - 0.15 + 0.06 * s + flail, 0, 0.42 + 0.06 * breath + 0.25 * power - 0.3 * abs( flail ) ); a.elbow.rotation.set( 0.15 - a.shoulder.rotation.x - look.y * 0.7 + 0.05 * s + flail, a.d * ( look.x * 0.5 ) - 0.06, - a.shoulder.rotation.z );
				a.barrel.position.z = - 0.75 * a.kick; a.cap.rotation.x = 2 * max( 0, wave ); a.claw.rotation.z = spun; a.claw.scale.set( 1 + 0.35 * power, 1 + 0.35 * power, 1 ); a.cap.visible = hp > ( a.d > 0 ? 0.5 : 0.25 ) && ! k;

			}
			for ( const q of legs ) { const s = sn( now * 1.9 + q.d * 0.9 ); q.hip.rotation.set( - 0.25 + 0.14 * s + 0.25 * power + ( k ? 0.9 * sn( now * 9 + q.d ) : 0 ), 0, 0.12 + q.d * lean * 0.5 ); q.knee.rotation.set( 0.62 + 0.18 * sn( now * 1.9 + q.d * 0.9 - 0.9 ), 0, q.d * lean * 0.35 ); }
			wings.forEach( ( l, j ) => l.forEach( ( o, i ) => { const d = j ? 1 : - 1; o.rotation.set( 0, 0.35 - 0.18 * power, 0.62 - i * ( 0.42 + 0.16 * power + 0.05 * breath ) + 0.05 * sn( now * 3.1 + i ) - d * lean * 0.3 + 0.2 * max( 0, wave ) ); } ) );
			for ( const [ i, { o, k: size } ] of jets.entries() ) o.scale.set( size, size * ( 0.75 + 0.22 * sn( now * 31 + i * 2 ) + 0.5 * abs( lean ) + 0.3 * min( 1, lit ) ), size ); heart.scale.setScalar( 1 + 0.08 * sn( now * 6 ) + 0.18 * power );

		}
	};

}
