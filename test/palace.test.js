// Nothing of the palace's, nor of the temple's and the caves behind it, stands in the road: every surface of them, a point each metre or so, against where karts drive and fly.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../node_modules/three/build/three.webgpu.js';
import { getTrack } from '../src/game/tracks.js';

globalThis.document ??= { createElement: () => ( { getContext: () => new Proxy( {}, { get: () => () => ( { addColorStop() {} } ) } ) } ) };
const { growPalace } = await import( '../src/render/palace-view.js' ), { growTemple } = await import( '../src/render/temple-view.js' ), { THEMES } = await import( '../src/render/themes.js' ), CELL = 24, GAP = 1.4, EDGE = 2.7;
for ( const [ n, title, make, eye ] of [ [ 2, 'no wall, tower, chain or cloud of the palace\'s is in the road, nor in the way of who flies', growPalace, [ 0, 220, 0 ] ], [ 4, 'no stone, tree or crystal of the temple\'s or the caves\' is in the road, nor on the river', growTemple, null ] ] ) test( title, () => {

	const T = getTrack( n ), grow = make( new THREE.Group(), T, THEMES[ T.theme ] ); let g; do g = grow.next(); while ( ! g.done );
	const { root } = g.value; if ( eye ) g.value.update( new THREE.Vector3( ...eye ), 0 ); root.updateMatrixWorld( true );
	const cells = new Map(), key = ( x, z ) => Math.floor( x / CELL ) * 4096 + Math.floor( z / CELL );
	for ( let s = 0; s < T.L; s += 1.5 ) { const q = T.at( s ), air = T.air( s ), o = { s, q, wall: q.w, wide: air?.land ? T.span( s ) : q.w, tall: air ? 11 : 6.5 }; for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) { const k = key( q.x + a * CELL, q.z + b * CELL ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( o ); } }
	const v = [ 0, 1, 2 ].map( () => new THREE.Vector3() ), p = new THREE.Vector3(), m = new THREE.Matrix4(), each = new THREE.Matrix4(), found = new Map(); let looked = 0;
	root.traverse( ( o ) => {

		if ( ! o.isMesh || ! o.visible ) return; // (not seen: what moves, not yet in its place)
		const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
		for ( let w = 0; w < ( o.isInstancedMesh ? o.count : 1 ); w ++ ) {

			m.copy( o.matrixWorld ); if ( o.isInstancedMesh ) { o.getMatrixAt( w, each ); m.multiply( each ); if ( ! cells.has( key( m.elements[ 12 ], m.elements[ 14 ] ) ) ) continue; }
			for ( let i = 0; i < n; i += 3 ) {

				for ( let j = 0; j < 3; j ++ ) v[ j ].fromBufferAttribute( P, I ? I.getX( i + j ) : i + j ).applyMatrix4( m );
				const long = Math.max( v[ 0 ].distanceTo( v[ 1 ] ), v[ 0 ].distanceTo( v[ 2 ] ), v[ 1 ].distanceTo( v[ 2 ] ) ); if ( ! ( long > 0 ) || long > 400 ) continue;
				const N = Math.ceil( long / GAP );
				for ( let a = 0; a <= N; a ++ ) for ( let b = 0; b <= N - a; b ++ ) {

					p.copy( v[ 0 ] ).multiplyScalar( 1 - ( a + b ) / N ).addScaledVector( v[ 1 ], a / N ).addScaledVector( v[ 2 ], b / N );
					const near = cells.get( key( p.x, p.z ) ); if ( ! near ) continue; looked ++;
					for ( const { s, q, wall, wide, tall } of near ) {

						const x = p.x - q.x, y = p.y - q.y, z = p.z - q.z; if ( Math.abs( x * q.f[ 0 ] + y * q.f[ 1 ] + z * q.f[ 2 ] ) > 0.8 ) continue;
						const h = x * q.n[ 0 ] + y * q.n[ 1 ] + z * q.n[ 2 ], u = x * q.r[ 0 ] + y * q.r[ 1 ] + z * q.r[ 2 ];
						// (beside the road nobody flies lower than EDGE: the chains there)
						if ( h > tall || Math.abs( u ) > wide || h < ( Math.abs( u ) > wall ? EDGE : 0.35 ) ) continue;
						if ( o.userData.open?.( p.x, p.y, p.z ) || T.rocks.some( ( k ) => Math.abs( k.s - s ) < 7 && Math.abs( k.u - u ) < 7 ) ) continue;
						const id = `${ o.parent === root ? 'root' : 'high/low' } #${ o.parent.children.indexOf( o ) } ${ o.type } near ${ Math.round( s / 20 ) * 20 }`, e = found.get( id ) ?? { n: 0, u: [ 99, - 99 ], h: [ 99, - 99 ] };
						e.n ++; e.u = [ Math.min( e.u[ 0 ], u ), Math.max( e.u[ 1 ], u ) ]; e.h = [ Math.min( e.h[ 0 ], h ), Math.max( e.h[ 1 ], h ) ]; found.set( id, e ); break;

					}

				}

			}

		}

	} );
	assert.ok( looked > 1e6 ); assert.equal( found.size, 0, [ ...found ].sort( ( a, b ) => b[ 1 ].n - a[ 1 ].n ).slice( 0, 14 ).map( ( [ id, e ] ) => `${ id }: ${ e.n } points, u ${ e.u.map( ( x ) => x.toFixed( 1 ) ) }, h ${ e.h.map( ( x ) => x.toFixed( 1 ) ) }` ).join( '\n' ) );

} );
