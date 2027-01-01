// Where a track has no road: what shows its way instead. On the sea, buoys along both edges; in the air, little balloons, a line of
// dashes along each edge, and the hoops to go through.
//   createWayView( scene, T )
import * as THREE from 'three/webgpu';
import { attribute, float, fract, mix, sin, step, uv, vec3, positionLocal, positionWorld } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HOOP } from '../game/track.js';
import { U, toon } from './shade.js';

const EVERY = 9, PIECE = 8; // m between two; how many a mesh
const paint = ( g, c ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
export function createWayView( scene, T ) {

	if ( ! T.seas.length && ! T.airs.length ) return;
	const root = new THREE.Group(), bob = sin( U.time.mul( 2 ).add( positionWorld.x.mul( 0.15 ) ).add( positionWorld.z.mul( 0.21 ) ) ); scene.add( root );
	const ball = ( r, y, c, k = 1 ) => paint( new THREE.SphereGeometry( r, 12, 9 ).scale( 1, k, 1 ).translate( 0, y, 0 ), c ), ring = ( r, t, y, c ) => paint( new THREE.TorusGeometry( r, t, 6, 14 ).rotateX( Math.PI / 2 ).translate( 0, y, 0 ), c );
	const buoy = ( c ) => mergeGeometries( [ ball( 0.62, 0.15, c, 0.85 ), ring( 0.6, 0.12, 0.2, 0xfff8ec ), paint( new THREE.ConeGeometry( 0.34, 1.1, 10 ).translate( 0, 1.05, 0 ), c ), ball( 0.17, 1.65, 0xffe27a ) ] );
	const icicle = ( c ) => mergeGeometries( [ paint( new THREE.ConeGeometry( 0.42, 0.9, 6 ).translate( 0, 0.45, 0 ), c ), paint( new THREE.ConeGeometry( 0.42, 1.5, 6 ).rotateX( Math.PI ).translate( 0, - 0.75, 0 ), c ) ] );
	const balloon = ( c ) => mergeGeometries( [ ball( 0.62, 0.3, c, 1.2 ), paint( new THREE.ConeGeometry( 0.16, 0.24, 8 ).translate( 0, - 0.52, 0 ), c ), paint( new THREE.CylinderGeometry( 0.02, 0.02, 1.3, 4 ).translate( 0, - 1.2, 0 ), 0xfff8ec ) ] );
	const beacon = ( c ) => mergeGeometries( [ ball( 0.42, 0.3, c ), ring( 0.75, 0.1, 0.3, 0xffffff ), paint( new THREE.OctahedronGeometry( 0.3 ).translate( 0, 1.1, 0 ), 0xffffff ) ] );
	const candle = () => mergeGeometries( [ ring( 0.5, 0.14, 0, 0x2a1c30 ), paint( new THREE.CylinderGeometry( 0.42, 0.46, 0.9, 10 ).translate( 0, 0.4, 0 ), 0xb3182e ), ball( 0.2, 1.15, 0xffc86a, 1.9 ) ] ); // (on a river of blood)
	const mat = toon( { rim: 0.3, colorNode: attribute( 'color', 'vec3' ) } ); if ( T.theme === 'haunted' ) mat.emissiveNode = mat.emissiveNode.add( attribute( 'color', 'vec3' ).mul( 0.7 ) ); mat.positionNode = positionLocal.add( vec3( 0, bob.mul( 0.12 ), 0 ) );
	const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), one = new THREE.Vector3( 1, 1, 1 ), v = new THREE.Vector3();
	for ( const [ list, make ] of [ [ T.seas, T.theme === 'haunted' ? candle : buoy ], [ T.airs.filter( ( q ) => ! q.w || q.land ), T.theme === 'space' ? beacon : T.theme === 'peaks' ? icicle : balloon ] ] ) if ( list.length ) {

		const geos = ( T.theme === 'space' ? [ 0xff5fc8, 0x35d6e8 ] : T.theme === 'peaks' ? [ 0x5fd2ff, 0xc08cff ] : [ 0xff5a36, 0xffc21f ] ).map( make );
		for ( const { s, len, land } of list ) { const n = Math.floor( ( len - 12 ) / EVERY ); for ( let a = 0; a < n; a += PIECE ) geos.forEach( ( g, side ) => { const c = Math.min( PIECE, n - a ), m = new THREE.InstancedMesh( g, mat, c ); for ( let i = 0; i < c; i ++ ) { const at = s + 8 + ( a + i ) * EVERY; m.setMatrixAt( i, m4.compose( v.fromArray( T.place( at, ( side ? 1 : - 1 ) * ( ( land ? T.span( at ) : T.wall( at ) ) + 0.4 ), land ? 1.5 : 0 ) ), q0, one ) ); } m.castShadow = true; m.computeBoundingSphere(); root.add( m ); } ); }

	}
	// ---- dashes along the edges of the air, running the way it goes
	const dash = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, alphaTest: 0.5 } ); dash.colorNode = vec3( 1, 0.98, 0.9 ); dash.opacityNode = step( 0.45, fract( uv().y.div( 5 ).sub( U.time.mul( 1.5 ) ) ) );
	for ( const { s, len, w: some } of T.airs ) if ( ! some ) for ( const d of [ - 1, 1 ] ) for ( let a = 0; a < len; a += 60 ) {

		const n = Math.ceil( Math.min( 60, len - a ) / 2 ), P = [], Uv = [], I = [];
		for ( let i = 0; i <= n; i ++ ) { const at = s + a + Math.min( 60, len - a ) * i / n, w = T.wall( at ) + 0.4; for ( const x of [ - 0.14, 0.14 ] ) { P.push( ...T.place( at, d * w + x, 0 ) ); Uv.push( x, at ); } if ( i ) { const k = i * 2; I.push( k - 2, k - 1, k, k, k - 1, k + 1 ); } }
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); g.computeVertexNormals(); root.add( new THREE.Mesh( g, dash ) );

	}
	// ---- the hoops
	const plain = T.hoops.filter( ( h ) => ! h.fire ); if ( plain.length && T.theme !== 'space' ) { // (burning ones: fair-view.js; space's: space-view.js)

		const gold = toon( { rim: 0.5, colorNode: mix( vec3( 1, 0.72, 0.08 ), vec3( 1, 0.96, 0.72 ), step( 0.5, fract( uv().x.mul( 10 ).sub( U.time.mul( 0.7 ) ) ) ) ) } ); gold.emissiveNode = gold.emissiveNode.add( gold.colorNode.mul( float( 0.3 ) ) );
		const g = new THREE.TorusGeometry( HOOP, 0.24, 9, 40 );
		for ( const h of plain ) { const o = T.at( h.s ), m = new THREE.Mesh( g, gold ); m.position.set( ...T.place( h.s, h.u, h.h + 0.8 ) ); m.quaternion.setFromRotationMatrix( m4.makeBasis( new THREE.Vector3( ...o.r ).negate(), new THREE.Vector3( ...o.n ), new THREE.Vector3( ...o.f ) ) ); m.scale.setScalar( ( h.r ?? HOOP ) / HOOP ); m.castShadow = true; root.add( m ); }

	}

}
