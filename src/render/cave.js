// A cave to drive anywhere in (track.js's tubes): the ground curled up into a rock tunnel, its outside, and mushrooms all round it
// that light it. And the caps of great mushrooms, to go along from one to the next (course.js's caps). And spores, adrift about whoever looks.
//   createCaves( root, T, theme )  → { update( eye ) }      createCaps( root, T, theme )  → { update( eye ), bounce( s, u ) }      createSpores( root )      createFireflies( root, T ): over its open ground
import * as THREE from 'three/webgpu';
import { shared } from './share.js';
import { attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, color, float, fract, mix, mrt, mx_noise_float, normalView, positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, uv, vec3, vec4, varying, exp, floor } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise3, mulberry32 } from './noise.js';
import { BITS } from './props.js';
import { U, toon, mottled } from './shade.js';

const { PI, abs, min, max, hypot } = Math, THICK = 3.4, SEEN = 380;
export const LIT = [ 0x18e0d0, 0xff4fb4, 0xffa02e, 0x9a62ff, 0xa6ff4a ];
const geometry = ( P, N, I, more = {} ) => { const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); if ( N ) g.setAttribute( 'normal', new THREE.Float32BufferAttribute( N, 3 ) ); for ( const [ n, [ v, k ] ] of Object.entries( more ) ) g.setAttribute( n, new THREE.Float32BufferAttribute( v, k ) ); g.setIndex( I ); return g; };

/** the mushrooms in a cave: { s, u, k (how big), c (which of LIT) }, clear of what's there to hit, or to fall into */
export function lightsOf( T, q ) {

	const r = mulberry32( 77 ), out = [], W = PI * q.r;
	for ( let i = 0; i < q.len * 0.95; i ++ ) {

		const s = q.s + 6 + r() * ( q.len - 12 ), u = ( r() * 2 - 1 ) * ( W - 1.5 ), k = 0.4 + 0.4 * r() ** 2;
		if ( T.rocks.some( ( o ) => hypot( o.s - s, T.across( s, o.u - u ) ) < o.r + k + 0.5 ) || T.pits( s, u, k + 1 ) || T.coins.some( ( o ) => hypot( o.s - s, T.across( s, o.u - u ) ) < 2.2 ) || out.some( ( o ) => hypot( o.s - s, T.across( s, o.u - u ) ) < 1.6 ) ) continue;
		out.push( { s, u, k, c: Math.floor( r() * LIT.length ) } );

	}
	return out;

}

export function createCaves( root, T ) {

	if ( ! T.tubes.length ) return null;
	const seen = [], F = {}, n3 = createNoise3( 5 ), cc = LIT.map( ( c ) => new THREE.Color( c ) );
	const add = ( g, m, cast = true ) => { g.computeBoundingSphere(); const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; root.add( o ); seen.push( o ); return o; };
	// (within: the field's own green, till it's rock; veins that shine, and the light of what stands near)
	const curl = attribute( 'curl', 'float' ), glow = attribute( 'glow', 'vec3' ), P = positionWorld, big = mx_noise_float( P.mul( 0.16 ) ), fine = mx_noise_float( P.mul( 0.7 ) ), vein = smoothstep( 0.035, 0.012, mx_noise_float( P.mul( 0.13 ).add( 7 ) ).abs() ).mul( curl );
	const stone = mix( mix( color( 0x3d3a66 ), color( 0x57518c ), step( 0, big.add( fine.mul( 0.35 ) ) ) ), color( 0x2c5f66 ), smoothstep( 0.18, 0.26, mx_noise_float( P.mul( 0.09 ).add( 3 ) ).add( fine.mul( 0.15 ) ) ).mul( 0.8 ) );
	const inside = toon( { rim: 0, side: THREE.DoubleSide, colorNode: mix( mottled( U.field, uv() ).mul( 1.1 ), stone, smoothstep( 0.1, 0.55, curl.add( big.mul( 0.25 ) ) ) ) } );
	inside.emissiveNode = inside.colorNode.mul( glow.mul( 1.5 ).add( vec3( 0.34, 0.36, 0.5 ).mul( curl ) ) ).add( glow.mul( 0.1 ) ).add( color( 0x36e6d8 ).mul( vein ).mul( 0.35 ) );
	const outside = toon( { rim: 0.15, side: THREE.DoubleSide, colorNode: mix( stone.mul( 1.15 ), color( 0x2f7a5a ), smoothstep( 0.35, 0.6, attribute( 'normal', 'vec3' ).y.add( fine.mul( 0.3 ) ) ) ) } );
	const stem = BITS.part, shroom = mergeGeometries( [ stem( new THREE.CylinderGeometry( 0.17, 0.3, 1.15, 8 ).translate( 0, 0.5, 0 ), 0xf3e2ee, 0 ), stem( new THREE.SphereGeometry( 0.82, 14, 7, 0, PI * 2, 0, PI / 2 ).scale( 1, 0.8, 1 ).translate( 0, 0.95, 0 ), 0x000000, 1 ), stem( new THREE.ConeGeometry( 0.82, 0.22, 14, 1 ).rotateX( PI ).translate( 0, 0.86, 0 ), 0x000000, 1.5 ), ...[ [ 0, 0.1, 0.2 ], [ 1.2, 0.85, 0.15 ], [ 3.1, 0.75, 0.17 ], [ 4.9, 0.9, 0.14 ] ].map( ( [ a, t, r ] ) => stem( new THREE.SphereGeometry( r, 7, 5 ).scale( 1, 0.4, 1 ).rotateX( t ).translate( 0, 0.95 + Math.cos( t ) * 0.65, Math.sin( t ) * 0.8 ).rotateY( a ), 0xfff6ff, 0 ) ) ] );
	const tint = mix( attribute( 'color', 'vec3' ), attribute( 'tint', 'vec3' ), attribute( 'own', 'float' ) ), lamps = toon( { rim: 0.3, colorNode: tint } ); lamps.emissiveNode = lamps.emissiveNode.add( tint.mul( 0.72 ) );

	for ( const q of T.tubes ) {

		const W = PI * q.r, lights = lightsOf( T, q ), pits = T.holes.filter( ( h ) => h.s > q.s && h.s < q.s + q.len && h.w < 50 );
		const cuts = ( a, b, step0, more ) => { const l = []; for ( let i = 0, n = Math.ceil( ( b - a ) / step0 ); i <= n; i ++ ) l.push( a + ( b - a ) * i / n ); return [ ...l.filter( ( x ) => ! more.some( ( y ) => abs( x - y ) < 0.35 ) || x === a || x === b ), ...more.filter( ( y ) => y > a && y < b ) ].sort( ( x, y ) => x - y ); };
		const by = lights.map( ( l ) => ( { ...l, far: 3 + 7.5 * l.k } ) );
		for ( const o of T.rocks ) if ( o.s > q.s && o.s < q.s + q.len && ! o.look ) by.push( { s: o.s, u: o.u, k: 1.3, c: T.rocks.indexOf( o ) % LIT.length, far: 11 } );
		for ( let a = 0; a < q.len; a += 60 ) {

			// ---- within
			const s0 = q.s + a, s1 = q.s + min( q.len, a + 60 ), mine = pits.filter( ( h ) => h.s < s1 && h.s + h.len > s0 ), rows = cuts( s0, s1, 2, mine.flatMap( ( h ) => [ h.s, h.s + h.len ] ) ), cols = cuts( - W, W, 2, mine.flatMap( ( h ) => [ T.across( h.s, h.u - h.w ), T.across( h.s, h.u + h.w ) ] ) ), near = by.filter( ( l ) => l.s > s0 - 14 && l.s < s1 + 14 );
			const p = [], N = [], Uv = [], C = [], G = [], I = [];
			rows.forEach( ( s, i ) => cols.forEach( ( u, j ) => {

				T.frame( s, u, F ); p.push( ...T.place( s, u, 0 ) ); N.push( ...F.n ); Uv.push( u, s ); const k = min( 1, F.bend * q.r ); C.push( k ); let R = 0, Gg = 0, B = 0;
				for ( const l of near ) { const d = hypot( l.s - s, T.across( s, l.u - u ) ); if ( d < l.far ) { const f = ( 1 - d / l.far ) ** 2 * min( 1, 0.55 + 0.6 * l.k ); R += cc[ l.c ].r * f; Gg += cc[ l.c ].g * f; B += cc[ l.c ].b * f; } } G.push( R, Gg, B );
				if ( i && j ) { const ms = ( s + rows[ i - 1 ] ) / 2, mu = ( u + cols[ j - 1 ] ) / 2; if ( ! mine.some( ( h ) => ms > h.s && ms < h.s + h.len && abs( T.across( ms, mu - h.u ) ) < h.w ) ) { const w = cols.length, k = i * w + j; I.push( k - w - 1, k - w, k - 1, k - 1, k - w, k ); } }

			} ) );
			add( geometry( p, N, I, { uv: [ Uv, 2 ], curl: [ C, 1 ], glow: [ G, 3 ] } ), inside );
			// ---- without: rough, and thick enough that no hole comes out of it; and the edges, till they meet
			const R2 = cuts( s0, s1, 4, [] ), C2 = cuts( - W, W, 3, [] ), op = [], oi = [], edge = [], ei = [];
			R2.forEach( ( s, i ) => { C2.forEach( ( u, j ) => { const [ x, y, z ] = T.place( s, u, - THICK ), k = T.at( s, F ).bend * q.r, out = - THICK - k * ( 1.6 + 1.6 * n3( x * 0.11, y * 0.11, z * 0.11 ) + 0.7 * n3( x * 0.3, y * 0.3, z * 0.3 ) ); op.push( ...T.place( s, u, out ) ); if ( i && j ) { const w = C2.length, m = i * w + j; oi.push( m - w - 1, m - 1, m - w, m - w, m - 1, m ); } } );
				const k = T.at( s, F ).bend * q.r, lip = 1.5 * max( 0, 1 - k ); for ( const d of [ - 1, 1 ] ) edge.push( ...T.place( s, d * W, 0 ), ...T.place( s, d * W, lip ), ...T.place( s, d * ( W + 0.6 * ( 1 - k ) ), lip ), ...T.place( s, d * ( W + 0.6 * ( 1 - k ) ), - THICK - 2 * k ) );
				if ( i ) for ( const d of [ 0, 4 ] ) for ( let e = 0; e < 3; e ++ ) { const m = i * 8 + d + e; ei.push( m - 8, m - 7, m, m, m - 7, m + 1 ); } } );
			for ( const [ P2, I2 ] of [ [ op, oi ], [ edge, ei ] ] ) { const g = geometry( P2, null, I2 ); g.computeVertexNormals(); add( g, outside ); }
			// ---- what lights it
			const l = lights.filter( ( o ) => o.s >= s0 && o.s < s1 ); if ( ! l.length ) continue;
			const g = shared( shroom ), m = new THREE.InstancedMesh( g, lamps, l.length ), t = new Float32Array( l.length * 3 ), M = new THREE.Matrix4(), S = new THREE.Matrix4();
			l.forEach( ( o, i ) => { T.frame( o.s, o.u, F ); M.makeBasis( new THREE.Vector3( ...F.r ).negate(), new THREE.Vector3( ...F.n ), new THREE.Vector3( ...F.f ) ).setPosition( ...T.place( o.s, o.u, - 0.05 ) ); m.setMatrixAt( i, M.multiply( S.makeRotationY( i * 2.1 ) ).multiply( S.makeScale( o.k, o.k * ( 0.85 + 0.4 * ( i % 3 ) / 2 ), o.k ) ) ); cc[ o.c ].toArray( t, i * 3 ); } );
			g.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); m.computeBoundingSphere(); root.add( m ); seen.push( m );

		}

	}
	const c = new THREE.Vector3();
	return { update( eye ) { for ( const m of seen ) { const b = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; m.visible = c.copy( b.center ).distanceTo( eye ) - b.radius < SEEN; } } };

}

export function createCaps( root, T ) {

	const list = T.caps; if ( ! list.length ) return null;
	// (one of them, its top at 0: domed just as it's driven, a lip, gills, a stalk down out of sight)
	const R = 5.6, pts = []; for ( let i = 0; i <= 10; i ++ ) { const x = i / 10; pts.push( new THREE.Vector2( x * R, - 1.1 * x * x ) ); } pts.push( new THREE.Vector2( R + 0.18, - 1.5 ), new THREE.Vector2( R - 0.15, - 1.95 ), new THREE.Vector2( R - 0.6, - 2.1 ) );
	const { part } = BITS, SP = [ [ 0, 0, 1.15 ], ...[ 0, 1, 2, 3, 4 ].map( ( i ) => [ i * 1.257 + 0.3, 2.9, 0.75 ] ), ...[ 0, 1, 2, 3, 4, 5, 6, 7 ].map( ( i ) => [ i * 0.785, 4.65, 0.5 ] ) ];
	const lathe = ( p ) => { const g = new THREE.LatheGeometry( p.slice().reverse(), 34 ); g.computeVertexNormals(); return g; };
	const geo = mergeGeometries( [ part( lathe( pts ), 0x000000, 1 ), ...SP.map( ( [ a, d, r ] ) => part( new THREE.SphereGeometry( r, 12, 5, 0, PI * 2, 0, PI / 2 ).scale( 1, 0.12, 1 ).rotateX( Math.atan( 2.2 * d / R / R ) ).translate( 0, 0.02 - 1.1 * ( d / R ) ** 2, d ).rotateY( a ), 0xfff2fb, 0 ) ), part( new THREE.CylinderGeometry( R - 0.6, 1.2, 1, 34, 1, true ).translate( 0, - 2.6, 0 ), 0x000000, 1.8 ), ...Array.from( { length: 18 }, ( _, i ) => part( new THREE.BoxGeometry( 0.12, 0.7, 3.8 ).rotateX( 0.18 ).translate( 0, - 2.55, 3.1 ).rotateY( i * PI / 9 ), 0x000000, 1.1 ) ), part( new THREE.CylinderGeometry( 0.95, 1.9, 24, 12, 5 ).translate( 0, - 14.4, 0 ), 0xd9c4dc, 0 ) ] );
	const tint = mix( attribute( 'color', 'vec3' ), attribute( 'tint', 'vec3' ), attribute( 'own', 'float' ) ), mat = toon( { rim: 0.35, side: THREE.DoubleSide, colorNode: tint } ), since = U.time.sub( attribute( 'hit', 'float' ) ), soft = smoothstep( - 7, - 1.5, positionGeometry.y );
	mat.emissiveNode = mat.emissiveNode.add( tint.mul( float( 0.34 ).add( exp( since.max( 0 ).mul( - 4 ) ).mul( step( 0, since ) ).mul( 0.6 ) ) ) );
	// (struck, down it goes and up again, a few times; else it only breathes)
	mat.positionNode = positionLocal.add( vec3( 0, exp( since.max( 0 ).mul( - 4.5 ) ).mul( sin( since.mul( 19 ) ) ).mul( step( 0, since ) ).mul( - 1.1 ).mul( soft ), 0 ) );
	const few = 24, sets = [], size = new THREE.Vector3(), M = new THREE.Matrix4(), F = {}, C = new THREE.Color();
	for ( let a = 0; a < list.length; a += few ) {

		const l = list.slice( a, a + few ), g = shared( geo ), m = new THREE.InstancedMesh( g, mat, l.length ), t = new Float32Array( l.length * 3 ), hit = new THREE.InstancedBufferAttribute( new Float32Array( l.length ).fill( 1e6 ), 1 );
		l.forEach( ( q, i ) => { T.at( q.s, F ); m.setMatrixAt( i, M.makeBasis( new THREE.Vector3( ...F.r ).negate(), new THREE.Vector3( ...F.n ), new THREE.Vector3( ...F.f ) ).scale( size.setScalar( q.r / R ) ).setPosition( ...T.place( q.s, q.u, q.short ? - 0.16 : 0 ) ) ); C.set( [ 0xff3f8e, 0x9a4dff, 0x12b8c8, 0xff7a2e ][ ( a + i ) * 7 % 4 ] ).toArray( t, i * 3 ); } );
		g.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); g.setAttribute( 'hit', hit ); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); root.add( m ); sets.push( { m, l, hit } );

	}
	return {
		update( eye ) { for ( const { m } of sets ) m.visible = m.boundingSphere.center.distanceTo( eye ) - m.boundingSphere.radius < SEEN; },
		bounce( s, u ) { let best = null; for ( const q of sets ) q.l.forEach( ( c, i ) => { const d = hypot( T.gap( c.s, s ), c.u - u ); if ( d < R + 1 && ( ! best || d < best.d ) ) best = { d, q, i }; } ); if ( best ) { best.q.hit.array[ best.i ] = U.time.value; best.q.hit.needsUpdate = true; } }
	};

}

/** little lights, always about the one who looks: a box of them that goes round and round with the eye */
export function createSpores( root ) {

	const N = 260, BOX = 60, r = mulberry32( 9 ), g = new THREE.OctahedronGeometry( 0.075, 0 ), seed = new Float32Array( N * 4 ).map( () => r() ), mat = new THREE.MeshBasicNodeMaterial(), s = attribute( 'seed', 'vec4' ), t = U.time;
	g.setAttribute( 'seed', new THREE.InstancedBufferAttribute( seed, 4 ) );
	const at = s.xyz.mul( BOX ).add( vec3( sin( t.mul( 0.5 ).add( s.w.mul( 40 ) ) ).mul( 1.6 ), t.mul( s.w.mul( 0.5 ).add( 0.15 ) ), sin( t.mul( 0.4 ).add( s.w.mul( 70 ) ) ).mul( 1.6 ) ) ), rel = at.sub( cameraPosition ).div( BOX ), home = rel.sub( floor( rel ) ).sub( 0.5 ).mul( BOX ).add( cameraPosition );
	mat.positionNode = positionGeometry.mul( s.w.mul( 1.1 ).add( 0.5 ) ).add( home ); mat.colorNode = mix( color( 0x7dfff0 ), color( 0xffc4f2 ), step( 0.5, fract( s.w.mul( 7 ) ) ) ).mul( sin( t.mul( 2 ).add( s.w.mul( 90 ) ) ).mul( 0.35 ).add( 0.95 ) );
	const m = new THREE.InstancedMesh( g, mat, N ), I = new THREE.Matrix4(); for ( let i = 0; i < N; i ++ ) m.setMatrixAt( i, I ); m.frustumCulled = false; root.add( m ); return m;

}

/** fireflies, low over the open ground: each wanders about its own place, and lights up when it likes */
export function createFireflies( root, T ) {

	const r = mulberry32( 23 ), at = [], how = [];
	for ( const q of T.fields ) for ( let s = q.s; s < q.s + q.len; s += 0.45 ) { if ( T.at( s ).bend || T.inside( T.bouncy, s ) ) continue; const u = ( r() * 2 - 1 ) * ( T.wall( s ) + 7 ); at.push( ...T.place( s, u, Math.max( 0, T.floor( s, u, 9 ) ?? 0 ) + 0.7 + 3.2 * r() ** 1.5 ) ); how.push( r(), r() ); }
	if ( ! at.length ) return null;
	const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry( 1, 1 ), n = at.length / 3; g.setIndex( quad.index ); for ( const k of [ 'position', 'normal', 'uv' ] ) g.setAttribute( k, quad.attributes[ k ] ); g.instanceCount = n;
	g.setAttribute( 'home', new THREE.InstancedBufferAttribute( new Float32Array( at ), 3 ) ); g.setAttribute( 'how', new THREE.InstancedBufferAttribute( new Float32Array( how ), 2 ) );
	const h = attribute( 'how', 'vec2' ), t = U.time.mul( h.y.mul( 0.5 ).add( 0.6 ) ).add( h.x.mul( 60 ) ), on = varying( smoothstep( - 0.35, 0.55, sin( t.mul( 1.5 ) ) ).mul( 0.92 ).add( 0.08 ) ), pick = varying( h.y );
	const p = attribute( 'home', 'vec3' ).add( vec3( sin( t.mul( 0.7 ) ).mul( 1.7 ).add( sin( t.mul( 1.9 ) ).mul( 0.4 ) ), sin( t.mul( 1.1 ).add( 2 ) ).mul( 0.55 ), sin( t.mul( 0.6 ).add( 4 ) ).mul( 1.7 ) ) ), mat = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, fog: false } );
	mat.vertexNode = cameraProjectionMatrix.mul( cameraViewMatrix.mul( vec4( p, 1 ) ).add( vec4( positionGeometry.xy.mul( 0.95 ), 0, 0 ) ) );
	const d = uv().sub( 0.5 ).length().mul( 2 ), core = smoothstep( 0.2, 0.13, d ), halo = smoothstep( 1, 0.1, d ).pow( 2 ).mul( 0.55 );
	mat.colorNode = mix( mix( color( 0xc8ff3a ), color( 0xffc83a ), step( 0.6, pick ) ), color( 0xfffde0 ), core ); mat.opacityNode = core.max( halo ).mul( on ); mat.mrtNode = mrt( { normal: vec4( normalView, 0 ) } );
	const m = new THREE.Mesh( g, mat ); m.frustumCulled = false; m.renderOrder = 5; root.add( m ); return m;

}
