// The portal at a track's line: a great ring, and through it the next lap's world, there to be seen and driven into.
//
// Both worlds are drawn, the far one first, from where my eye would be if it stood before that track's line as it does before
// this one's: into the engine's own target, inked and with its sky, and kept as a picture ( engine.beyond ). Then this world, over
// it, with the ring's inside showing that picture just where it is on the screen. So there's one big target, not two; the far
// world is drawn only within the ring's own rectangle; and with no portal near it all costs nothing. Before that, a swirl.
// (The two worlds share one scene, sun and set of colours, changed between the drawings: game.js show)
//
//   const P = createPortal( engine )
//   P.put( home, T, tint, grown )         (grown: 0 … 1) its ring at T's line, in that world's group; put( null ): none
//   P.map( A, B )                         → Matrix4: from before A's line to before B's
//   P.ahead( A, p )                       how far p is before A's line, m (past it: less than 0)
//   P.aim( camera, A, B, way )            each frame (way: how far off it is by the road, m): → the far eye if it's to be drawn, or null
import * as THREE from 'three/webgpu';
import { abs, atan, float, length, mix, mrt, screenUV, sin, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl';
import { U } from './shade.js';

export const RING = 12.6, MIDDLE = 3; // m: how wide (its middle to its rim: over the walls, and as high as anyone gets); its middle, over the road
const SEEN = 170, OPEN = 130; // m: from how far it's a view and no more a swirl; all of it

export function createPortal( engine ) {

	const root = new THREE.Group(), tint = uniform( new THREE.Color( 0xffffff ) ), open = uniform( 0 ), pic = texture( engine.beyond, screenUV );
	const p = uv().sub( 0.5 ).mul( 2 ), r = length( p ), a = atan( p.y, p.x ), arms = sin( a.mul( 5 ).add( r.mul( 11 ) ).sub( U.time.mul( 4 ) ) ).mul( 0.5 ).add( 0.5 );
	const swirl = mix( tint.mul( 0.35 ), mix( tint, vec3( 1 ), 0.45 ), smoothstep( 0.42, 0.5, arms.mul( 0.7 ).add( r.mul( 0.25 ) ) ) );
	// (it opens from the middle outward, a bright line round what's open)
	const at = open.mul( 1.2 ), seen = smoothstep( at.sub( 0.06 ), at.sub( 0.1 ), r ), line = smoothstep( 0.1, 0, abs( r.sub( at.sub( 0.05 ) ) ) ).mul( smoothstep( 1.19, 1.1, at ) );
	const plain = ( o ) => { const m = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, fog: false, ...o } ); m.mrtNode = mrt( { normal: vec4( 0, 0, 1, 1 ) } ); return m; };
	const hole = new THREE.Mesh( new THREE.CircleGeometry( RING, 72 ), plain( {} ) ); hole.material.colorNode = mix( swirl, pic.rgb, seen ).add( tint.mul( line ).mul( 1.5 ) );
	const beads = sin( uv().x.mul( Math.PI * 2 * 18 ).sub( U.time.mul( 5 ) ) ), rim = new THREE.Mesh( new THREE.TorusGeometry( RING, 0.55, 10, 96 ), plain( {} ) ); rim.material.colorNode = mix( tint, vec3( 1 ), smoothstep( 0.1, 0.25, beads ).mul( 0.8 ) ).mul( float( 1.15 ) );
	const halo = new THREE.Mesh( new THREE.TorusGeometry( RING + 0.75, 0.22, 8, 96 ), plain( {} ) ); halo.material.colorNode = vec3( 1, 0.98, 0.93 );
	root.add( hole, rim, halo ); for ( const m of root.children ) m.frustumCulled = false;

	const eye = new THREE.PerspectiveCamera(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), v = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), K = new THREE.Matrix4(), o = {}, S = new THREE.Vector3();
	/** how a line lies: its right, its up and back the way they come from, at its middle */
	const frame = ( T, m ) => { T.at( 0, o ); return m.makeBasis( X.fromArray( o.r ), Y.fromArray( o.n ), Z.fromArray( o.f ).negate() ).setPosition( o.x, o.y, o.z ); };
	let shown = null, size = 1;
	const P = {
		root, eye, rect: { x: 0, y: 0, w: 1, h: 1 },
		put( home, T = null, c = 0xffffff, grown = 1 ) { if ( ! home ) { root.removeFromParent(); shown = null; return; } if ( root.parent !== home ) home.add( root ); if ( shown !== T || size !== grown ) { shown = T; size = grown; root.matrixAutoUpdate = false; frame( T, root.matrix ).multiply( N.makeTranslation( 0, MIDDLE, 0 ) ).scale( X.setScalar( Math.max( 0.01, grown ) ) ); root.matrixWorldNeedsUpdate = true; } tint.value.set( c ); },
		map: ( A, B, out = new THREE.Matrix4() ) => out.copy( frame( B, M ) ).multiply( frame( A, N ).invert() ),
		ahead( A, q ) { A.at( 0, o ); return ( o.x - q.x ) * o.f[ 0 ] + ( o.y - q.y ) * o.f[ 1 ] + ( o.z - q.z ) * o.f[ 2 ]; },
		/** camera moved by m, as it is */
		move( cam, m ) { cam.updateMatrixWorld(); M.multiplyMatrices( m, cam.matrixWorld ).decompose( cam.position, cam.quaternion, S ); cam.updateMatrixWorld(); },
		aim( cam, A, B, way ) {

			const far = Math.max( way, P.ahead( A, cam.position ) ); open.value = THREE.MathUtils.clamp( ( SEEN - far ) / ( SEEN - OPEN ), 0, 1 );
			if ( ! open.value || P.ahead( A, cam.position ) <= 0 ) return null;
			// (the part of the screen it covers, and how near its nearest is)
			cam.updateMatrixWorld(); frame( A, N ); let x0 = 1, x1 = - 1, y0 = 1, y1 = - 1, near = Infinity, whole = false;
			for ( let i = 0; i < 24; i ++ ) { const t = i / 24 * Math.PI * 2; v.set( Math.cos( t ) * RING, MIDDLE + Math.sin( t ) * RING, 0 ).applyMatrix4( N ).applyMatrix4( cam.matrixWorldInverse ); near = Math.min( near, - v.z ); if ( v.z > - 0.2 ) { whole = true; continue; } v.applyMatrix4( cam.projectionMatrix ); x0 = Math.min( x0, v.x ); x1 = Math.max( x1, v.x ); y0 = Math.min( y0, v.y ); y1 = Math.max( y1, v.y ); }
			if ( whole ) { x0 = y0 = - 1; x1 = y1 = 1; } else if ( x0 > 1 || x1 < - 1 || y0 > 1 || y1 < - 1 ) return null;
			const W = engine.beyond.image.width, H = engine.beyond.image.height, l = Math.max( 0, Math.floor( ( x0 * 0.5 + 0.5 ) * W ) - 3 ), t = Math.max( 0, Math.floor( ( 0.5 - y1 * 0.5 ) * H ) - 3 );
			Object.assign( P.rect, { x: l, y: t, w: Math.min( W, Math.ceil( ( x1 * 0.5 + 0.5 ) * W ) + 3 ) - l, h: Math.min( H, Math.ceil( ( 0.5 - y0 * 0.5 ) * H ) + 3 ) - t } ); if ( P.rect.w < 4 || P.rect.h < 4 ) return null;
			eye.position.copy( cam.position ); eye.quaternion.copy( cam.quaternion ); P.move( eye, P.map( A, B, K ) );
			// (what's between that eye and the line there isn't in the way)
			eye.fov = cam.fov; eye.aspect = cam.aspect; eye.far = cam.far; eye.near = Math.max( cam.near, near * 0.97 - 0.4 ); if ( cam.view?.enabled ) eye.view = { ...cam.view }; else eye.view = null; eye.updateProjectionMatrix();
			return eye;

		}
	};
	engine.onresize = () => { pic.value = engine.beyond; };
	return P;

}
