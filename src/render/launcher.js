// What every kart carries while the eye's about (items.js: rockets): a launcher over each back wheel, on an arm. They come up, kick as they fire, and
// are let go: each tumbles down the road behind, and is gone.
//   const L = createLauncher( tilt )     tilt: the kart's body      L.armed = true | false      L.kick()      L.update( dt, root, v )     v: m/s it's driven at
import * as THREE from 'three/webgpu';
import { attribute } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RACK } from '../game/items.js';
import { merge, orb, paint, rope } from './beasts.js';
import { toon } from './shade.js';

const { PI, exp, max } = Math; let made = null;
function parts() {

	if ( made ) return made; const box = ( w, h, d, x, y, z, c, r = 0.05 ) => paint( new RoundedBoxGeometry( w, h, d, 2, r ).translate( x, y, z ), c ), pipe = ( a, b, l, x, y, z, c, n = 16 ) => paint( new THREE.CylinderGeometry( a, b, l, n ).rotateX( PI / 2 ).translate( x, y, z ), c );
	// (a pod of four, a red snout on each; stripes, a sight, a grille behind. About its own middle)
	const STEEL = 0x8a95b8, DARK = 0x1a1e2e, HOT = 0xff8a1f, tubes = [ - 1, 1 ].flatMap( ( x ) => [ - 1, 1 ].map( ( y ) => [ x * 0.155, y * 0.155 ] ) );
	const pod = merge( [ box( 0.72, 0.72, 1.1, 0, 0, 0, STEEL, 0.1 ), box( 0.76, 0.16, 0.34, 0, 0, 0.1, HOT ), box( 0.16, 0.76, 0.34, 0, 0, 0.1, HOT ), ...tubes.flatMap( ( [ x, y ] ) => [ pipe( 0.15, 0.15, 0.24, x, y, 0.56, 0x8d99ae ), pipe( 0.122, 0.122, 0.03, x, y, 0.68, DARK ), paint( new THREE.ConeGeometry( 0.1, 0.26, 12 ).rotateX( PI / 2 ).translate( x, y, 0.72 ), 0xe8362f ), pipe( 0.12, 0.155, 0.16, x, y, - 0.6, 0xe8362f ), pipe( 0.11, 0.11, 0.02, x, y, - 0.685, DARK ) ] ), box( 0.1, 0.16, 0.3, 0, 0.42, 0.16, DARK ), orb( 0.06, 0, 0.44, 0.33, 0x7dff6a ) ] );
	const arm = merge( [ rope( [ [ - 0.34, - 0.95, - 0.1 ], [ - 0.2, - 0.6, - 0.05 ], [ 0, - 0.3, 0 ] ], [ 0.1, 0.085, 0.1 ], 0x8d99ae, { m: 10 } ), orb( 0.16, 0, - 0.36, 0, DARK ), orb( 0.14, - 0.34, - 0.95, - 0.1, DARK ) ] );
	const own = attribute( 'color', 'vec3' ), skin = toon( { rim: 0.4, colorNode: own } ); skin.emissiveNode = skin.emissiveNode.add( own.mul( 0.25 ) ); return made = { pod, arm, skin };

}
export function createLauncher( tilt ) {

	let set = null, out = 0, pop = 0, want = false, turn = 0; const fallen = [];
	const build = () => { const P = parts(); set = [ - 1, 1 ].map( ( d ) => { const g = new THREE.Group(), pod = new THREE.Mesh( P.pod, P.skin ), arm = new THREE.Mesh( P.arm, P.skin ); pod.castShadow = true; arm.scale.x = d; g.add( arm, pod ); g.position.set( d * RACK, 1.55, - 0.55 ); g.visible = false; tilt.add( g ); return { d, g, pod, back: 0 }; } ); };
	return {
		set armed( v ) { want = !! v; }, get armed() { return want; },
		kick() { if ( set ) set[ turn = 1 - turn ].back = 1; },
		update( dt, root, v ) {

			if ( want && ! set ) build(); if ( ! set ) return;
			if ( ! want && out > 0.5 && root.visible && root.parent ) for ( const q of set ) {

				// (off: from where it is, as fast as it was going, up and outward)
				const o = new THREE.Mesh( parts().pod, parts().skin ), up = new THREE.Vector3( 0, 1, 0 ).applyQuaternion( root.quaternion ), side = new THREE.Vector3( q.d, 0, 0 ).applyQuaternion( root.quaternion ), on = new THREE.Vector3( 0, 0, 1 ).applyQuaternion( root.quaternion ); root.updateWorldMatrix( true, true );
				q.pod.matrixWorld.decompose( o.position, o.quaternion, o.scale ); root.parent.worldToLocal( o.position ); o.castShadow = true; root.parent.add( o );
				fallen.push( { o, up, t: 0, floor: root.position.dot( up ) + 0.38, v: on.clone().multiplyScalar( v * 0.72 ).addScaledVector( up, 5.5 + Math.random() * 2 ).addScaledVector( side, 2.5 + Math.random() * 2 ), axis: side.clone().multiplyScalar( q.d ).addScaledVector( on, ( Math.random() - 0.5 ) * 1.5 ).normalize(), spin: 9 + 5 * Math.random() } );

			}
			if ( ! want ) { out = pop = 0; } else { pop += ( ( 1 - out ) * 210 - pop * 15 ) * dt; out = max( 0, out + pop * dt ); }
			for ( const q of set ) { q.g.visible = out > 0.02; q.back *= exp( - dt * 13 ); q.g.position.y = 0.75 + 0.62 * out; q.g.scale.setScalar( 0.8 * max( 0.01, out ) ); q.pod.position.z = - 0.3 * q.back; q.pod.rotation.x = - 0.16 - 0.16 * q.back; }
			for ( let i = fallen.length - 1; i >= 0; i -- ) {

				const f = fallen[ i ]; f.t += dt; f.v.addScaledVector( f.up, - 24 * dt ); f.o.position.addScaledVector( f.v, dt ); const h = f.o.position.dot( f.up ) - f.floor, fall = f.v.dot( f.up );
				if ( h < 0 && f.t < 1.8 ) { f.o.position.addScaledVector( f.up, - h ); if ( fall < 0 ) { f.v.addScaledVector( f.up, - 1.42 * fall ).multiplyScalar( 0.72 ); f.spin *= 0.7; } }
				f.o.rotateOnWorldAxis( f.axis, - f.spin * dt ); f.o.scale.setScalar( Math.min( 1, max( 0.01, ( 2.4 - f.t ) * 2 ) ) * 0.8 ); if ( f.t > 2.4 ) { f.o.removeFromParent(); fallen.splice( i, 1 ); }

			}

		},
		dispose() { for ( const f of fallen ) f.o.removeFromParent(); fallen.length = 0; }
	};

}
