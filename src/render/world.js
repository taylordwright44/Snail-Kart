// The land about a track: hills that shut it in, a lake under the jump, trees, flowers and grass by the road. Only to look at.
//   landOf( T )        → { heightAt( x, z ), away( x, z ) (m from the middle of the road), lake }     no graphics: the tests ask it too
//   createWorld( scene, T, theme )  → { update( camera position ) }
import * as THREE from 'three/webgpu';
import { attribute, color, float, max, mix, mrt, vec2, vec3, vec4, dot, pow, sin, smoothstep, mx_noise_float, positionGeometry, positionLocal, positionWorld, normalGeometry, normalView, cameraViewMatrix } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise3, fbm, ridged, mulberry32 } from './noise.js';
import { KINDS } from './props.js';
import { U, toon, mottled, sway } from './shade.js';

const CELL = 4, SHORE = 1.5, OUT = 90, FAR = 1100, WATER = - 0.9;
const ease = ( a, b, v ) => { const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };

export function landOf( T ) {

	const n = createNoise3( T.def.seed ?? 21 ), G = 24, cells = new Map(), key = ( i, j ) => i * 4096 + j;
	T.S.forEach( ( q, i ) => { const k = key( Math.floor( q.p[ 0 ] / G ) + 500, Math.floor( q.p[ 2 ] / G ) + 500 ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( i ); } );
	const box = { x0: Infinity, x1: - Infinity, z0: Infinity, z1: - Infinity }; for ( const q of T.S ) { box.x0 = Math.min( box.x0, q.p[ 0 ] ); box.x1 = Math.max( box.x1, q.p[ 0 ] ); box.z0 = Math.min( box.z0, q.p[ 2 ] ); box.z1 = Math.max( box.z1, q.p[ 2 ] ); }
	const near = ( x, z, low = false ) => { // (the nearest of the road's samples within 48 m)

		const a = Math.floor( x / G ) + 500, b = Math.floor( z / G ) + 500; let best = null, d2 = 48 * 48; // (low: only where the road lies on the ground)
		for ( let i = a - 2; i <= a + 2; i ++ ) for ( let j = b - 2; j <= b + 2; j ++ ) for ( const k of cells.get( key( i, j ) ) ?? [] ) { if ( low && T.S[ k ].off ) continue; const p = T.S[ k ].p, d = ( p[ 0 ] - x ) ** 2 + ( p[ 2 ] - z ) ** 2; if ( d < d2 ) { d2 = d; best = k; } }
		return best === null ? null : { q: T.S[ best ], d: Math.sqrt( d2 ), i: best };

	};
	const lows = new Map(); for ( const q of T.S ) if ( q.off && ! ( q.wet && q.wet < 1 ) ) { const l = [ q.p[ 0 ], q.p[ 1 ] - Math.abs( q.r[ 1 ] ) * ( q.wall + 0.5 ) - 0.8 - ( q.ride ? 1.6 * q.ride : q.aloft ? 1.8 : 3.4 ), q.p[ 2 ], q.wet ? q.wall + 3 : 9 ], k = key( Math.floor( l[ 0 ] / G ) + 500, Math.floor( l[ 2 ] / G ) + 500 ); if ( l[ 1 ] < 30 ) ( lows.get( k ) ?? lows.set( k, [] ).get( k ) ).push( l ); }
	const below = ( x, z ) => { const a = Math.floor( x / G ) + 500, b = Math.floor( z / G ) + 500, out = []; if ( lows.size ) for ( let i = a - 1; i <= a + 1; i ++ ) for ( let j = b - 1; j <= b + 1; j ++ ) out.push( ...( lows.get( key( i, j ) ) ?? [] ) ); return out; };
	const L = T.def.lake, c = L && T.at( L.s ), lake = L ? ( x, z ) => { const X = x - c.x, Z = z - c.z, along = X * c.f[ 0 ] + Z * c.f[ 2 ], over = X * c.r[ 0 ] + Z * c.r[ 2 ]; return Math.hypot( along / ( L.rz + Math.max( 0, Math.abs( over ) - 14 ) * 0.7 ), over / L.rx ); } : () => 9;
	const water = T.def.water; // (a sea's level, or none)
	const heightAt = ( x, z ) => {

		const out = Math.hypot( Math.max( box.x0 - x, 0, x - box.x1 ), Math.max( box.z0 - z, 0, z - box.z1 ) );
		let y = 2.5 + 2.4 * n( x * 0.022, 1, z * 0.022 ) + 6 * ( fbm( n, x * 0.008, 5, z * 0.008, { octaves: 3 } ) + 0.2 ) + ease( 35, 260, out ) * ( 38 + 34 * fbm( n, x * 0.006, 2, z * 0.006, { octaves: 3 } ) ) + ease( 260, 900, out ) * 230 * ridged( n, x * 0.0032, 7, z * 0.0032, { octaves: 4 } ) ** 2;
		// (a sea: only islands stand out of it, and hills far off about it)
		if ( water !== undefined ) y = water - 6 + 2 * n( x * 0.03, 1, z * 0.03 ) + 60 * Math.max( 0, fbm( n, x * 0.009, 5, z * 0.009, { octaves: 3 } ) - 0.16 ) + ease( 150, 520, out ) * 190 * Math.max( 0, ridged( n, x * 0.0036, 7, z * 0.0036, { octaves: 4 } ) - 0.32 );
		const r = near( x, z, true );
		if ( r ) { // (up, or down, to the road; just under it. Leaning with it as far as the wall)

			const { q, d } = r, u = Math.max( - q.w - 5, Math.min( q.w + 5, ( x - q.p[ 0 ] ) * q.r[ 0 ] + ( z - q.p[ 2 ] ) * q.r[ 2 ] ) ), road = q.p[ 1 ] + q.r[ 1 ] * u - 0.7;
			y = road + ( y - road ) * ease( q.w + 6, q.w + 30, d );

		}
		for ( const [ X, Y, Z, W ] of below( x, z ) ) y = Math.min( y, Y + Math.max( 0, Math.hypot( X - x, Z - z ) - W ) * 0.45 ); // (and never up through where it's off it)
		const w = lake( x, z ); if ( w < 1.6 ) y += ( - 4 - y ) * ease( 1.25, 0.95, w );
		return y;

	};
	return { heightAt, water, away: ( x, z ) => near( x, z )?.d ?? 48, lake, box, n };

}

export function createWorld( scene, T, theme ) {

	const root = new THREE.Group(), land = landOf( T ), { heightAt, away, lake, box, n, water } = land; scene.add( root );
	// ---- the ground: even cells about the track, wider and wider beyond
	const axis = ( a, b ) => { const v = []; for ( let x = a - OUT; x <= b + OUT; x += CELL ) v.push( x ); let s = CELL; while ( v.at( - 1 ) < b + FAR ) { s *= 1.22; v.push( v.at( - 1 ) + s ); v.unshift( v[ 0 ] - s ); } return v; };
	const X = axis( box.x0, box.x1 ), Z = axis( box.z0, box.z1 ), pos = new Float32Array( X.length * Z.length * 3 ), col = new Float32Array( pos.length ), idx = [];
	X.forEach( ( x, i ) => Z.forEach( ( z, j ) => { const k = ( i * Z.length + j ) * 3; pos[ k ] = x; pos[ k + 1 ] = heightAt( x, z ); pos[ k + 2 ] = z; if ( i && j ) { const a = k / 3; idx.push( a - Z.length - 1, a - Z.length, a - 1, a - 1, a - Z.length, a ); } } ) );
	const geo = new THREE.BufferGeometry(); geo.setAttribute( 'position', new THREE.BufferAttribute( pos, 3 ) ); geo.setIndex( idx ); geo.computeVertexNormals();
	const nr = geo.attributes.normal, cc = new THREE.Color(), ground = new THREE.Color( theme.ground ), rock = new THREE.Color( theme.rock ), sand = new THREE.Color( 0xf2d98a ), cap = new THREE.Color( theme.cap );
	for ( let i = 0; i < nr.count; i ++ ) { const y = pos[ i * 3 + 1 ], x = pos[ i * 3 ], z = pos[ i * 3 + 2 ], steep = ease( 0.84, 0.66, nr.getY( i ) ); cc.copy( ground ).lerp( rock, steep ).lerp( cap, ease( theme.capAt - 10, theme.capAt + 14, y + 14 * n( x * 0.03, 9, z * 0.03 ) ) * ( 1 - steep * 0.7 ) ); if ( water !== undefined ) cc.lerp( sand, ease( water + 3.4, water + 2.2, y + 0.5 * n( x * 0.08, 3, z * 0.08 ) ) ); if ( lake( x, z ) < 1.6 ) cc.lerp( sand, ease( WATER + 1.4, WATER + 0.7, y ) ); cc.toArray( col, i * 3 ); }
	geo.setAttribute( 'color', new THREE.BufferAttribute( col, 3 ) );
	const earth = new THREE.Mesh( geo, toon( { rim: 0.1 } ) ); earth.material.colorNode = mottled( attribute( 'color', 'vec3' ) ); earth.receiveShadow = true; earth.frustumCulled = false; root.add( earth );
	// ---- the lake
	if ( T.def.lake ) { const o = T.at( T.def.lake.s ), wave = mx_noise_float( vec3( positionWorld.xz.mul( 0.12 ), U.time.mul( 0.45 ) ) ).add( mx_noise_float( vec3( positionWorld.xz.mul( 0.4 ), U.time.mul( 0.8 ) ) ).mul( 0.4 ) ), wet = new THREE.Mesh( new THREE.PlaneGeometry( 140, 140 ).rotateX( - Math.PI / 2 ), toon( { rim: 0, colorNode: mix( mix( color( 0x1687c9 ), color( 0x35b6e6 ), smoothstep( - 0.1, - 0.04, wave ) ), color( 0xe2f8ff ), smoothstep( 0.4, 0.44, wave ) ) } ) ); wet.position.set( o.x, WATER, o.z ); root.add( wet ); }

	// ---- the sea: over the same squares as the ground, so each knows how deep it is there: pale by the shore, a line of foam at it
	if ( water !== undefined ) {

		const g = new THREE.BufferGeometry(), p = pos.slice(), deep = new Float32Array( nr.count ), I = []; for ( let i = 0; i < nr.count; i ++ ) { deep[ i ] = water - pos[ i * 3 + 1 ]; p[ i * 3 + 1 ] = water; } for ( let t = 0; t < idx.length; t += 3 ) if ( Math.max( deep[ idx[ t ] ], deep[ idx[ t + 1 ] ], deep[ idx[ t + 2 ] ] ) > - 0.3 ) I.push( idx[ t ], idx[ t + 1 ], idx[ t + 2 ] );
		g.setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) ); g.setAttribute( 'normal', new THREE.BufferAttribute( new Float32Array( p.length ).map( ( _, i ) => + ( i % 3 === 1 ) ), 3 ) ); g.setAttribute( 'deep', new THREE.BufferAttribute( deep, 1 ) ); g.setIndex( I );
		const d = attribute( 'deep', 'float' ), P = positionWorld.xz, wave = mx_noise_float( vec3( P.mul( 0.09 ), U.time.mul( 0.4 ) ) ).add( mx_noise_float( vec3( P.mul( vec2( 0.34, 0.26 ) ), U.time.mul( 0.7 ) ) ).mul( 0.45 ) ), lap = wave.mul( 0.35 ).add( sin( U.time.mul( 1.1 ).add( mx_noise_float( vec3( P.mul( 0.05 ), 4 ) ).mul( 5 ) ) ).mul( 0.16 ) );
		const blue = mix( mix( color( 0x58dcd2 ), color( 0x22b4dc ), smoothstep( 1.1, 1.3, d.add( wave.mul( 0.6 ) ) ) ), color( 0x1787cf ), smoothstep( 3.6, 4, d.add( wave ) ) ), lit = mix( blue, blue.mul( 1.18 ).add( 0.03 ), smoothstep( 0.06, 0.1, wave ) );
		const sea = new THREE.Mesh( g, toon( { rim: 0, colorNode: mix( mix( lit, color( 0xe9fbff ), smoothstep( 0.46, 0.5, wave ) ), color( 0xffffff ), smoothstep( 0.55, 0.45, d.add( lap ) ) ) } ) ); sea.receiveShadow = true; sea.frustumCulled = false; root.add( sea );

	}

	// ---- what stands about: in squares, one mesh a kind in each, so only what's in view is drawn
	const own = attribute( 'own', 'float' ), treeMat = toon( { rim: 0.25, colorNode: mix( attribute( 'color', 'vec3' ), attribute( 'tint', 'vec3' ), own ) } ), r = mulberry32( T.def.seed ?? 21 ), SQ = 110, squares = new Map();
	const geos = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), standing = [];
	const put = ( kind, x, z, k, tint, wide ) => { if ( away( x, z ) < 11.4 + wide * k || Math.hypot( x - T.S[ 0 ].p[ 0 ], z - T.S[ 0 ].p[ 2 ] ) < 17 || lake( x, z ) < 1.35 || ( water !== undefined && heightAt( x, z ) < water + SHORE ) ) return false; for ( const o of standing ) if ( Math.hypot( o[ 0 ] - x, o[ 1 ] - z ) < o[ 2 ] + wide * k ) return false; standing.push( [ x, z, wide * k ] ); const at = `${ Math.floor( x / SQ ) },${ Math.floor( z / SQ ) },${ kind }`; if ( ! squares.has( at ) ) squares.set( at, { kind, list: [] } ); squares.get( at ).list.push( { x, y: heightAt( x, z ) - 0.35 * k, z, k, a: r() * 6.283, tint } ); return true; };
	const pick = ( a ) => a[ Math.floor( r() * a.length ) ], tintOf = ( k ) => pick( theme.tints[ k ] ?? theme.leaves );
	for ( let i = 0, c = 0; i < ( water === undefined ? 9000 : 16000 ) && c < theme.many; i ++ ) { // (near the road, mostly)

		const near = r() < 0.7; let x, z; if ( near ) { const p = T.S[ Math.floor( r() * T.N ) ], u = ( r() < 0.5 ? - 1 : 1 ) * ( 12 + 34 * r() ** 1.6 ); x = p.p[ 0 ] + p.r[ 0 ] * u; z = p.p[ 2 ] + p.r[ 2 ] * u; } else { x = box.x0 - 110 + r() * ( box.x1 - box.x0 + 220 ); z = box.z0 - 110 + r() * ( box.z1 - box.z0 + 220 ); }
		const kind = pick( theme.trees ), [ wide, a, b ] = theme.sizes[ kind ]; if ( put( kind, x, z, a + ( b - a ) * r() ** 2, tintOf( kind ), wide ) ) c ++;

	}
	for ( const { kind, list } of squares.values() ) {

		const g = ( geos[ kind ] ??= mergeGeometries( KINDS[ kind ]() ) ).clone(), t = new Float32Array( list.length * 3 ), m = new THREE.InstancedMesh( g, treeMat, list.length );
		list.forEach( ( o, i ) => { m.setMatrixAt( i, m4.compose( v.set( o.x, o.y, o.z ), q.setFromEuler( e.set( 0, o.a, 0 ) ), s3.setScalar( o.k ) ) ); cc.set( o.tint ).toArray( t, i * 3 ); } );
		g.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); root.add( m );

	}

	// ---- grass by the road, in pieces along it: shown when near
	const PATCH = 3, blades = ( () => { const k = mulberry32( 5 ), P = [], Nn = [], I = []; for ( let b = 0; b < 48; b ++ ) { const x = ( k() - 0.5 ) * PATCH, z = ( k() - 0.5 ) * PATCH, h = 0.6 + k() * 0.4, a = k() * 6.283, l = k() * 6.283, ux = Math.sin( a ) * 0.08, uz = Math.cos( a ) * 0.08, o = P.length / 3; P.push( x + ux, 0, z + uz, x - ux, 0, z - uz, x + Math.sin( l ) * 0.16, h, z + Math.cos( l ) * 0.16 ); for ( let c = 0; c < 3; c ++ ) Nn.push( x, 1, z ); I.push( o, o + 1, o + 2 ); } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Nn, 3 ) ); g.setIndex( I ); return g; } )();
	const fy = positionGeometry.y.clamp( 0, 1 ), rootXZ = positionWorld.xz.sub( positionGeometry.xz.sub( normalGeometry.xz ) ), gm = toon( { colorNode: mottled( U.grass, rootXZ ).mul( mix( float( 0.72 ), float( 1.2 ), pow( fy, 1.3 ) ) ), rim: 0.1, side: THREE.DoubleSide } ), lean = vec2( 0.93, 0.37 ).mul( sway( positionLocal.xz ) ).mul( fy.mul( fy ) );
	gm.normalNode = cameraViewMatrix.mul( vec4( 0, 1, 0, 0 ) ).xyz; gm.positionNode = positionLocal.add( vec3( lean.x, dot( lean, lean ).mul( - 0.3 ), lean.y ) ); gm.mrtNode = mrt( { normal: vec4( normalView, 1 ) } );
	const tufts = [], LONG = 40;
	for ( let a = 0; a < T.N; a += LONG ) {

		const spots = []; for ( let i = a; i < Math.min( T.N, a + LONG ); i += 3 ) if ( ! T.S[ i ].off ) for ( const d of [ - 1, 1 ] ) for ( let k = 0; k < 4; k ++ ) { const p = T.S[ i ], u = d * ( p.w + 5.6 + k * 2.8 + r() ), x = p.p[ 0 ] + p.r[ 0 ] * u, z = p.p[ 2 ] + p.r[ 2 ] * u; if ( away( x, z ) > p.w + 5.2 && lake( x, z ) > 1.35 && ( water === undefined || heightAt( x, z ) > water + 2.4 ) ) spots.push( [ x, z ] ); }
		if ( ! spots.length ) continue;
		const m = new THREE.InstancedMesh( blades, gm, spots.length ); spots.forEach( ( [ x, z ], i ) => { const y = heightAt( x, z ), h = 0.9; v.set( ( heightAt( x - h, z ) - heightAt( x + h, z ) ) / ( 2 * h ), 1, ( heightAt( x, z - h ) - heightAt( x, z + h ) ) / ( 2 * h ) ).normalize(); m.setMatrixAt( i, m4.compose( new THREE.Vector3( x, y - 0.06, z ), q.setFromUnitVectors( THREE.Object3D.DEFAULT_UP, v ), s3.set( 1, 0.55 + 0.45 * r(), 1 ) ) ); } );
		m.computeBoundingSphere(); m.receiveShadow = true; m.visible = false; root.add( m ); tufts.push( m );

	}
	void max;
	return { root, land, standing, update( p ) { for ( const m of tufts ) m.visible = m.boundingSphere.center.distanceTo( p ) < 120; } };

}
