// What the wind does on a track, drawn: fans in the floor that throw you up, streams in the air to ride, fans beside a road that blow across
// it, twisters; balloons in the way of who flies; and a blimp, its bombs, and where each will land. Where it all is: course.js.
//   createWindView( scene, T, theme )  → { update( eye ) } or null
import * as THREE from 'three/webgpu';
import { attribute, color, mix, mrt, normalView, smoothstep, step, uniform, uv, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLAST, FALL, airship, blows, clock } from '../game/course.js';
import { BITS } from './props.js';
import { balloon, funnel, tinted } from './skies.js';
import { U, toon } from './shade.js';

const SEEN = 420, MAX = 900, { PI } = Math, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), at = {}, spot = {};
const { part } = BITS, plain = ( g ) => { g.deleteAttribute( 'own' ); return g; }, solid = ( g, c ) => plain( part( g, c, 0 ) );
const cyl = ( a, b, h, x, y, z, c, n = 14 ) => solid( new THREE.CylinderGeometry( a, b, h, n ).translate( x, y, z ), c ), ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1 ) => solid( new THREE.SphereGeometry( r, 20, 14 ).scale( sx, sy, sz ).translate( x, y, z ), c ), box = ( w, h, d, x, y, z, c ) => solid( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c );
/** how something stands at ( s, u, h ): x across, y up, z ahead */
const stand = ( T, o, s, u, h ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); o.position.set( ...T.place( s, u, h ) ); };
/** a fan 1 m round, facing + z: its blades (they turn about z), and what they turn in */
const blades = ( n = 5, c = 0xffc93d ) => mergeGeometries( [ ...Array.from( { length: n }, ( _, i ) => solid( new THREE.BoxGeometry( 0.34, 0.74, 0.05 ).rotateY( 0.5 ).translate( 0, 0.52, 0 ).rotateZ( i * PI * 2 / n ), c ) ), ball( 0.2, 0, 0, 0.02, 0xffffff, 1, 1, 0.7 ) ] );
const hoop = ( c, c2 ) => mergeGeometries( [ ...Array.from( { length: 12 }, ( _, i ) => solid( new THREE.TorusGeometry( 1.04, 0.09, 8, 5, PI / 6 ).rotateZ( i * PI / 6 ), i % 2 ? c : c2 ) ) ] );

export function createWindView( scene, T ) {

	const fans = T.theme === 'sky' ? T.springs : [], floating = T.theme === 'space' || T.theme === 'peaks' ? [] : T.rocks.filter( ( q ) => q.h !== undefined ), twisters = T.hazards.filter( ( q ) => q.kind === 'twister' ), bombs = T.hazards.filter( ( q ) => q.kind === 'bomb' );
	if ( ! fans.length && ! T.winds.length && ! T.gales.length && ! floating.length && ! twisters.length && ! bombs.length ) return null;
	const root = new THREE.Group(), mat = toon( { rim: 0.35, side: THREE.DoubleSide, colorNode: attribute( 'color', 'vec3' ) } ), spins = [], seen = []; scene.add( root );
	const add = ( g, m = mat, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; to.add( o ); return o; }, spin = blades(), ring = hoop( 0xf4583e, 0xfff6e6 ), grille = mergeGeometries( [ hoop( 0xf4583e, 0xfff6e6 ), ...[ 0.35, 0.7 ].map( ( r ) => solid( new THREE.TorusGeometry( r, 0.025, 5, 26 ), 0xffffff ) ), ...[ 0, 1, 2, 3 ].map( ( i ) => box( 2, 0.04, 0.04, 0, 0, 0, 0xffffff ).rotateZ( i * PI / 4 ) ) ] );
	// ---- streaks of wind: each runs along its stream (up from a fan, across a road, round and round in the air)
	const streams = []; let slots = 0; const stream = ( n, o ) => { streams.push( { ...o, from: slots, n } ); slots += n; };

	// ---- fans in the floor
	const well = toon( { rim: 0, color: 0x24406e } );
	for ( const q of fans ) {

		const o = new THREE.Group(); stand( T, o, q.s, q.u, 0.1 ); o.scale.setScalar( q.r ); root.add( o ); const f = new THREE.Group(); f.rotation.x = - PI / 2; o.add( f );
		add( new THREE.CircleGeometry( 1, 30 ), well, false, f ).position.z = - 0.01; const b = add( spin, mat, false, f ); b.position.z = 0.05; add( grille, mat, true, f ).position.z = 0.12; spins.push( { b, v: 14 } ); seen.push( o );
		const n = T.at( q.s ).n, p = o.position.clone(), up = new THREE.Vector3( ...n ), r = X.fromArray( T.at( q.s ).r ).clone(), a = Z.fromArray( T.at( q.s ).f ).clone(); stream( 18, { mid: p, long: 2.4, put: ( k, a1, a2, v, d ) => { const w = q.r * 0.85 * Math.sqrt( a2 ); v.copy( p ).addScaledVector( up, k * 13 ).addScaledVector( r, Math.cos( a1 + k * 3 ) * w ).addScaledVector( a, Math.sin( a1 + k * 3 ) * w ); d.copy( up ); }, pace: 0.9 } );

	}
	// ---- streams in the air: a great ring with a fan in it where each begins, a smaller one now and then
	for ( const q of T.winds ) {

		const o = {};
		for ( const w of T.rings ) { if ( w.s < q.s || w.s >= q.s + q.len ) continue; const i = w.first ? 0 : 1, g = new THREE.Group(); stand( T, g, w.s, w.u, w.h + 0.8 ); g.scale.setScalar( w.r ); root.add( g ); seen.push( g ); add( ring, mat, true, g ); if ( ! i ) for ( const d of [ - 1, 1 ] ) { const s = add( spin, mat, true, g ); s.scale.setScalar( 0.42 ); s.position.set( d * 1.45, 0, 0 ); spins.push( { b: s, v: 16 * d } ); const h = add( ring, mat, true, g ); h.scale.setScalar( 0.42 ); h.position.x = d * 1.45; } }
		const a = new THREE.Vector3(); stream( Math.min( 150, Math.round( q.len * 0.85 ) ), { mid: new THREE.Vector3( ...T.place( q.s + q.len / 2, q.u, q.h ) ), reach: q.len / 2, long: 6, put: ( k, a1, a2, v, d ) => { const s = q.s + q.len * k, w = q.r * ( 0.55 + 0.45 * Math.sqrt( a2 ) ), c = Math.cos( a1 + k * q.len * 0.03 ), z = Math.sin( a1 + k * q.len * 0.03 ), m = T.wind( Math.min( s, q.s + q.len - 0.7 ), o ), u = m.u, h = m.h, e = T.wind( Math.min( s + 0.6, q.s + q.len - 0.05 ), o ) ?? m; v.set( ...T.place( s, u + c * w, Math.max( 0.3, h + 0.8 + z * w ) ) ); a.set( ...T.place( s + 0.6, e.u + c * w, Math.max( 0.3, e.h + 0.8 + z * w ) ) ); d.copy( a ).sub( v ).normalize(); }, pace: 58 / q.len } );

	}
	// ---- fans beside the road
	for ( const q of T.gales ) {

		// (a cracked pane: a jet of water across; a gust: wind, and no fan)
		if ( q.look === 'leak' || q.look === 'gust' ) { stream( 70, { mid: new THREE.Vector3( ...T.place( q.s + q.len / 2, 0, 3 ) ), long: 3, put: ( k, a1, a2, v, d ) => { const s = q.s + q.len * ( 0.5 + 0.46 * Math.cos( a1 ) * Math.sqrt( a2 ) ), u = q.side * ( 30 * k - 15 ), h = 0.5 + 2.6 * ( 0.5 + 0.5 * Math.sin( a1 ) ) * ( 1 - 0.3 * k ); v.set( ...T.place( s, u, h ) ); d.set( ...T.place( s, u + q.side, h ) ).sub( v ).normalize(); }, pace: 1.9, see: () => blows( q ) } ); continue; }

		const s = q.s + q.len / 2, w = T.at( s ).w + 5, g = new THREE.Group(); stand( T, g, s, - q.side * w, 5.4 ); g.rotateY( - q.side * PI / 2 ); root.add( g ); seen.push( g ); const R = q.len * 0.24; g.scale.setScalar( R );
		add( grille, mat, true, g ); const b = add( spin, mat, true, g ); b.position.z = - 0.1; spins.push( { b, v: 18, q } ); add( mergeGeometries( [ cyl( 0.5, 0.36, 0.7, 0, 0, 0, 0x3f6fc4 ).rotateX( PI / 2 ).translate( 0, 0, - 0.5 ), cyl( 0.13, 0.2, 2.6, 0, - 1.6, - 0.5, 0x3f6fc4 ), box( 0.24, 0.24, 1.6, 0, - 1.6, 0.4, 0x3f6fc4 ) ] ), mat, true, g );
		const p = g.position.clone(), dir = new THREE.Vector3( ...T.at( s ).r ).multiplyScalar( q.side ), f = new THREE.Vector3( ...T.at( s ).f ), n = new THREE.Vector3( ...T.at( s ).n ); stream( 60, { mid: p, long: 3.4, put: ( k, a1, a2, v, d ) => { v.copy( p ).addScaledVector( dir, k * ( w * 2 + 3 ) ).addScaledVector( f, Math.cos( a1 ) * Math.sqrt( a2 ) * q.len * 0.5 ).addScaledVector( n, - 4.6 + 6 * ( 0.5 + 0.5 * Math.sin( a1 ) ) * ( 1 - k * 0.4 ) ); d.copy( dir ); }, pace: 1.5, see: () => blows( q ) } );

	}
	// ---- the streaks
	const G = ( () => { const a = new THREE.PlaneGeometry( 0.12, 1 ), b = a.clone().rotateY( PI / 2 ); return mergeGeometries( [ a, b ] ); } )(), S = new THREE.InstancedBufferAttribute( new Float32Array( MAX ), 1 ); G.setAttribute( 'see', S );
	const pale = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, side: THREE.DoubleSide } ); pale.colorNode = vec4( vec3( 1.1 ), smoothstep( 0, 0.35, uv().y ).mul( smoothstep( 1, 0.7, uv().y ) ).mul( attribute( 'see', 'float' ) ).mul( 0.8 ) ); pale.mrtNode = mrt( { normal: vec4( normalView, 0 ) } );
	const streaks = new THREE.InstancedMesh( G, pale, MAX ); streaks.frustumCulled = false; root.add( streaks );

	// ---- balloons in the air, in the way
	if ( floating.length ) { const g = balloon(), C = [ 0xf4583e, 0x2f7fe8, 0x8f4dff, 0x21b8a6, 0xff5fa2, 0xff8a1f ], t = new Float32Array( floating.length * 3 ), c = new THREE.Color(), m = new THREE.InstancedMesh( g, tinted(), floating.length ), o = new THREE.Object3D(); floating.forEach( ( q, i ) => { c.set( C[ i % 6 ] ).toArray( t, i * 3 ); const k = q.r / 5.1; o.position.set( ...T.place( q.s, q.u, q.h ) ); o.position.y -= 9 * k; o.rotation.y = i; o.scale.setScalar( k ); o.updateMatrix(); m.setMatrixAt( i, o.matrix ); } ); g.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); m.castShadow = true; m.computeBoundingSphere(); root.add( m ); }
	const storms = twisters.map( ( q ) => { const o = funnel( 2.4, T.theme === 'canyon' ); o.scale.set( q.r * 1.7, 13, q.r * 1.7 ); root.add( o ); return { q, o }; } );

	// ---- the blimp: a striped hull, fins, a cabin with its hatch, two propellers
	const hull = ( () => { const n = 40, g = new THREE.SphereGeometry( 1, 32, n ).rotateX( PI / 2 ).toNonIndexed(), p = g.attributes.position, c = new Float32Array( p.count * 3 ), k = new THREE.Color(); for ( let i = 0; i < p.count; i += 3 ) { let z = 0; for ( let j = 0; j < 3; j ++ ) z += p.getZ( i + j ) / 3; k.set( z > 0.86 ? 0xffc93d : z < - 0.8 ? 0x2f4f9c : Math.abs( z ) < 0.16 ? 0xfff6e6 : 0xf4583e ); for ( let j = 0; j < 3; j ++ ) k.toArray( c, ( i + j ) * 3 ); } g.scale( 5.4, 5.4, 14 ); g.deleteAttribute( 'uv' ); g.setAttribute( 'color', new THREE.BufferAttribute( c, 3 ) ); return g; } )();
	const eyes = [ - 1, 1 ].flatMap( ( d ) => [ ball( 1.25, d * 2.6, 1.6, 11.2, 0xffffff, 0.7, 1.1, 0.7 ), ball( 0.62, d * 2.75, 1.5, 11.95, 0x14213d, 0.7, 1.1, 0.6 ), box( 2.2, 0.42, 0.5, 0, 0, 0, 0x7c1d14 ).rotateZ( d * 0.42 ).translate( d * 2.55, 3.1, 11 ) ] ); // (cross with everybody)
	const body = mergeGeometries( [ hull, ...eyes, ...[ 0, 1, 2, 3 ].map( ( i ) => solid( new THREE.BoxGeometry( 0.4, 5.6, 5 ).translate( 0, 4.6, - 11.6 ).rotateZ( i * PI / 2 ), i % 2 ? 0xffc93d : 0x2f4f9c ) ), box( 3, 2.3, 8, 0, - 6.1, 0.6, 0x3f6fc4 ), box( 3.2, 0.3, 8.3, 0, - 7.3, 0.6, 0xffc93d ), ...[ - 2, 0, 2 ].flatMap( ( z ) => [ - 1, 1 ].map( ( d ) => box( 0.1, 0.9, 1.3, d * 1.52, - 5.8, z + 0.6, 0xd6f0ff ) ) ), ...[ - 1, 1 ].flatMap( ( d ) => [ cyl( 0.6, 0.6, 2.2, 0, 0, 0, 0x3a4152 ).rotateX( PI / 2 ).translate( d * 3.4, - 5.2, - 2 ), box( 2.4, 0.2, 0.7, d * 2.4, - 5.4, - 2, 0x3a4152 ) ] ) ] );
	const ships = T.blimps.map( ( q ) => { const o = new THREE.Group(); add( body, mat, true, o ); for ( const d of [ - 1, 1 ] ) { const b = add( spin, mat, false, o ); b.scale.setScalar( 1.5 ); b.position.set( d * 3.4, - 5.2, - 3.2 ); spins.push( { b, v: 22 } ); } o.traverse( ( m ) => { m.frustumCulled = false; } ); root.add( o ); return { q, o }; } );
	// ---- its bombs: falling, the ring they'll land in, the flash
	const shell = mergeGeometries( [ ball( 1, 0, 0, 0, 0x2a2f3c, 1, 1.25, 1 ), solid( new THREE.TorusGeometry( 0.98, 0.1, 6, 24 ).rotateX( PI / 2 ), 0xf4583e ), cyl( 0.34, 0.2, 0.7, 0, 1.5, 0, 0x2a2f3c ), ...[ 0, 1, 2, 3 ].map( ( i ) => solid( new THREE.BoxGeometry( 0.1, 0.9, 0.75 ).translate( 0, 1.7, 0.5 ).rotateY( i * PI / 2 ), 0xffc93d ) ) ] );
	// (or a rock out of the sky, all alight, its fire behind it)
	const rock = bombs.some( ( q ) => q.look ) ? mergeGeometries( [ plain( part( BITS.lump( 1.5, 9, 2 ), 0x5a3438, 0 ) ), ...[ [ 0.4, 0.5 ], [ 2.4, - 0.5 ], [ 4.4, 0.3 ] ].map( ( [ a, y ] ) => ball( 0.62, Math.sin( a ) * 1.05, y, Math.cos( a ) * 1.05, 0xff7a1a ) ), cyl( 0.05, 1.5, 7.5, 0, 4.1, 0, 0xff6a14, 9 ), cyl( 0.05, 0.95, 5, 0, 3.1, 0, 0xffd24a, 9 ) ] ) : null, hot = toon( { rim: 0.3, colorNode: attribute( 'color', 'vec3' ) } ); hot.emissiveNode = hot.emissiveNode.add( attribute( 'color', 'vec3' ).mul( attribute( 'color', 'vec3' ).r.sub( 0.5 ).max( 0 ).mul( 1.6 ) ) );
	const drops = bombs.map( ( q ) => {

		const m = q.look ? add( rock, hot ) : add( shell ), k = uniform( 0 ), on = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, side: THREE.DoubleSide } ), d = uv().sub( 0.5 ).length().mul( 2 ), edge = smoothstep( 0.82, 0.86, d ).mul( smoothstep( 1, 0.97, d ) ), closing = smoothstep( 0.07, 0.03, d.sub( k.oneMinus() ).abs() );
		on.colorNode = vec4( mix( vec3( 1, 0.2, 0.1 ), vec3( 1, 0.85, 0.2 ), closing ), edge.max( closing ).max( step( d, 0.98 ).mul( 0.28 ) ).mul( step( d, 1 ) ) ); on.mrtNode = mrt( { normal: vec4( normalView, 0 ) } );
		const r = add( new THREE.CircleGeometry( q.r, 36 ).rotateX( - PI / 2 ), on, false ); r.receiveShadow = false; stand( T, r, q.s, q.u, 0.14 + ( T.floor( q.s, q.u ) ?? 0 ) );
		const f = add( new THREE.IcosahedronGeometry( 1, 2 ), bang, false ); f.receiveShadow = false; stand( T, f, q.s, q.u, 1 ); f.visible = false; return { q, m, r, k, f, h: T.floor( q.s, q.u ) ?? 0 };

	} );
	const p = new THREE.Vector3(), d = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3( 0, 1, 0 ), a0 = {}, a1 = {}, rnd = ( i ) => { const x = Math.sin( i * 127.1 + 3.3 ) * 43758.5453; return x - Math.floor( x ); };
	return {
		root, ships, drops,
		update( eye ) {

			const t = clock.t, now = U.time.value, near = ( o, far = SEEN ) => o.position.distanceToSquared( eye ) < far * far;
			for ( const o of seen ) o.visible = near( o ); for ( const { b, v, q } of spins ) b.rotation.z = q ? b.rotation.z + 0.3 * blows( q, t ) + 0.02 : now * v;
			// (only as many as there's room for, of the streams near by)
			let c = 0; for ( const w of streams ) { if ( w.mid.distanceTo( eye ) - ( w.reach ?? 0 ) > 210 ) continue; const see = w.see ? w.see() : 1; if ( see < 0.02 ) continue; for ( let i = 0; i < w.n && c < MAX; i ++ ) { const j = w.from + i, k = ( now * w.pace * ( 0.7 + 0.4 * rnd( j ) ) + rnd( j + 500 ) ) % 1; w.put( k, rnd( j + 900 ) * 6.283, rnd( j + 1300 ), p, d ); S.array[ c ] = see * Math.min( 1, k * 8, ( 1 - k ) * 6 ); streaks.setMatrixAt( c ++, M.compose( p, Q.setFromUnitVectors( up, d ), s3.set( 1, w.long, 1 ) ) ); } }
			streaks.count = c; streaks.visible = c > 0; if ( c ) { S.needsUpdate = true; streaks.instanceMatrix.needsUpdate = true; }
			for ( const { q, o } of storms ) { const w = T.where( q, t, spot ); stand( T, o, w.s, w.u, Math.max( 0, T.floor( w.s, w.u ) ?? 0 ) ); o.visible = near( o ); }
			for ( const { q, o } of ships ) { const a = airship( q, t, a0 ), b = airship( q, t + 0.35, a1 ); p.set( ...T.place( a.s, a.u, a.h + 7.5 ) ); d.set( ...T.place( b.s, b.u, b.h + 7.5 ) ); o.position.copy( p ); o.up.copy( up ); o.lookAt( d ); o.rotateZ( 0.05 * Math.sin( now * 0.9 ) ); }
			for ( const { q, m, r, k, f, h } of drops ) {

				const w = T.where( q, t, spot ), fell = w.t / FALL, close = near( r, 300 ); m.visible = close && fell < 1; r.visible = close && fell < 1; f.visible = close && fell >= 1 && w.t < FALL + BLAST; k.value = Math.min( 1, fell );
				if ( m.visible ) { stand( T, m, q.s, q.u, h + Math.max( 0.6, w.h ) ); if ( q.look ) { m.rotateX( - 0.3 ); m.position.addScaledVector( Z, - w.h * 0.3 ); } else m.rotateX( Math.PI ); m.rotateY( now * 3 ); m.scale.setScalar( 1.05 ); } if ( f.visible ) { const e = ( w.t - FALL ) / BLAST; f.scale.setScalar( q.r * ( 0.35 + 0.75 * Math.sqrt( e ) ) ); }

			}

		}
	};

}
const bang = ( () => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = mix( color( 0xff8a1f ), color( 0xfff3b0 ), smoothstep( 0.1, 0.7, normalView.z ) ).mul( 1.25 ); return m; } )();
