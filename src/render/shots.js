// What the mech and the eye throw (mech.js), drawn: a beam, one that sweeps, things that come down, a lane to be charged along.
//   const S = createShots( T, root, hands, { bomb, bombMat } )     hands: [ Object3D ] they're let go from      bomb: what comes down, its nose down
//     S.hide()      S.update( eye, view (mech.js), from ) → { charge, lit }     from: where bombs leave it      charge, lit: 0 … 1 and over: how near it is to letting go; how bright it is
import * as THREE from 'three/webgpu';
import { abs as aabs, attribute, float, fract, mix, mrt, mx_noise_float, normalView, positionView, smoothstep, step, uniform, uv, vec3, vec4 } from 'three/tsl';
import { BEAM, BLASTS, DASH, SWEEP } from '../game/mech.js';
import { U } from './shade.js';

const { PI, sin: sn, cos: cs, min, max } = Math, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), at = {};
const glows = ( o ) => { const m = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, ...o } ); m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; };
const stand = ( T, o, s, u, h ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); o.position.set( ...T.place( s, u, h ) ); };

export function createShots( T, root, hands, { bomb, bombMat } ) {

	const eyeNow = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3( 0, 1, 0 ), add = ( g, m, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; to.add( o ); return o; };
	// ---- its beams. First a line along the wall as wide as what's to come, and a thread of light over it; then all of it: a white core that boils,
	// a red sheath wound round with fire, swelling as it's let go and in pulses that run down it, and the glow of it on the wall
	const N = 44, RIM = 10, sheet = ( cols, m ) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute( new Float32Array( ( N + 1 ) * cols * 3 ), 3 ), K = new THREE.BufferAttribute( new Float32Array( ( N + 1 ) * cols * 3 ), 3 ), E = new THREE.BufferAttribute( new Float32Array( ( N + 1 ) * cols ), 1 ), Uv = [], I = []; for ( const a of [ P, K, E ] ) a.setUsage( THREE.DynamicDrawUsage ); for ( let i = 0; i <= N; i ++ ) for ( let j = 0; j < cols; j ++ ) { Uv.push( j / ( cols - 1 ), i / N ); if ( i && j ) { const k = i * cols + j; I.push( k - cols - 1, k - cols, k - 1, k - 1, k - cols, k ); } } g.setAttribute( 'position', P ); g.setAttribute( 'normal', K ); g.setAttribute( 'face', E ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); const o = add( g, m, false ); o.frustumCulled = false; o.visible = false; return { o, P, K, E }; };
	const run = uv().y.mul( BEAM.back ), face = attribute( 'face', 'float' ), /* ( 1: the middle of it as it's seen, 0: its edge, less: its far side. It comes straight at the eye, so its normals wouldn't tell ) */ boil = mx_noise_float( vec3( uv().x.mul( 6.283 ).sin().mul( 1.5 ), run.mul( 0.22 ).sub( U.time.mul( 16 ) ), U.time.mul( 5 ) ) );
	const close = mix( float( 0.16 ), float( 1 ), smoothstep( 6, 19, positionView.z.negate() ) ); // (thin where it's over my own kart: that's still to be seen, and driven)
	const core = glows( { transparent: true, depthWrite: false } ); core.colorNode = vec4( mix( vec3( 1.7, 0.55, 0.08 ), vec3( 2.6, 2.5, 2.1 ), step( 0.5, face.add( boil.mul( 0.55 ) ) ) ), smoothstep( 0.02, 0.2, face ).mul( close ) );
	const wound = fract( uv().x.mul( 2 ).add( run.mul( 0.09 ) ).sub( U.time.mul( 4.5 ) ) ), sheath = glows( { transparent: true, depthWrite: false } ); sheath.colorNode = vec4( mix( vec3( 1.1, 0.07, 0.04 ), vec3( 1.6, 0.75, 0.15 ), step( 0.62, wound ) ), smoothstep( 0, 0.55, face ).mul( close ).mul( step( 0.62, wound ).mul( 0.35 ).add( 0.5 ) ) );
	const lanes = Array.from( { length: 6 }, () => { const on = uniform( 0 ), m = glows( { transparent: true, depthWrite: false } ), x = aabs( uv().x.sub( 0.5 ) ).mul( 2 ), dash = step( 0.5, fract( run.div( 5 ).add( U.time.mul( 4 ) ) ) ), side = step( 0.86, x ); m.colorNode = vec4( mix( mix( vec3( 1, 0.1, 0.08 ), vec3( 1, 0.6, 0.2 ), dash ), mix( vec3( 1.4, 0.8, 0.25 ), vec3( 1.1, 0.12, 0.04 ), x ), on ), mix( side.mul( 0.9 ).max( dash.mul( 0.4 ).add( 0.12 ) ), float( 1 ).sub( x ).mul( 0.75 ).max( side.mul( 0.7 ) ), on ) ); const l = { on, floor: sheet( 3, m ), core: sheet( RIM + 1, core ), sheath: sheet( RIM + 1, sheath ) }; l.floor.o.renderOrder = 4; l.core.o.renderOrder = 6; l.sheath.o.renderOrder = 5; return l; } );
	const c0 = new THREE.Vector3(), hand = new THREE.Vector3(), rnd = Array.from( { length: RIM + 1 }, ( _, j ) => [ cs( j / RIM * 2 * PI ), sn( j / RIM * 2 * PI ) ] );
	/** wide: to each side, all of what tells; e: s since it was let go ( < 0: still to come, warn s of it), on: s it lasts */
	const draw = ( l, n, V, u, wide, e, warn, on ) => {

		const firing = e >= 0, ready = 1 + e / warn, end = min( 1, ( on - e ) / 0.12 ), fat = firing ? min( 1, 0.3 + e / 0.05 ) * ( 1 + 0.7 * Math.exp( - e * 9 ) ) * max( 0, end ) : 0.05 + 0.1 * ready * ready; l.on.value = firing ? 1 : 0; for ( const q of [ l.floor, l.core, l.sheath ] ) q.o.visible = true; l.sheath.o.visible = firing; hands[ n % hands.length ].getWorldPosition( hand );
		const a = l.core.P.array, an = l.core.K.array, b = l.sheath.P.array, bn = l.sheath.K.array, f = l.floor.P.array, ce = l.core.E.array, se = l.sheath.E.array; let k = 0, m1 = 0, w = 0; const now = U.time.value;
		for ( let i = 0; i <= N; i ++ ) {

			const back = BEAM.back * ( i / N ) ** 1.25, s = V.s - 3 - back, j = min( 1, back / 26 ), ease = j * j * ( 3 - 2 * j ), q = T.frame( s, u, at ), p = T.place( s, u, 1.05 ); c0.set( p[ 0 ], p[ 1 ], p[ 2 ] ); if ( ease < 1 ) c0.lerp( hand, 1 - ease );
			const pulse = 1 + 0.16 * sn( back * 0.55 - now * 42 ) + 0.07 * sn( back * 1.7 + now * 61 ), r1 = wide * 0.42 * fat * pulse * ( 0.6 + 0.4 * ease ), r2 = wide * 0.95 * fat * pulse * ( 0.45 + 0.55 * ease );
			d.copy( eyeNow ).sub( c0 ); d.addScaledVector( X.fromArray( q.f ), - d.dot( X ) ).normalize();
			for ( const [ c, y ] of rnd ) { ce[ m1 ] = se[ m1 ] = d.x * ( q.r[ 0 ] * c + q.n[ 0 ] * y ) + d.y * ( q.r[ 1 ] * c + q.n[ 1 ] * y ) + d.z * ( q.r[ 2 ] * c + q.n[ 2 ] * y ); m1 ++; for ( let x = 0; x < 3; x ++ ) { const o = q.r[ x ] * c + q.n[ x ] * y, m = x === 0 ? c0.x : x === 1 ? c0.y : c0.z; a[ k ] = m + o * r1; b[ k ] = m + o * r2; an[ k ] = bn[ k ] = o; k ++; } }
			for ( const x of [ - wide, 0, wide ] ) { const g = T.place( s, u + x * min( 1, ease * 1.5 ), 0.1 ); f[ w ++ ] = g[ 0 ]; f[ w ++ ] = g[ 1 ]; f[ w ++ ] = g[ 2 ]; }

		}
		for ( const q of [ l.core.P, l.core.K, l.core.E, l.sheath.E, l.sheath.P, l.sheath.K, l.floor.P ] ) q.needsUpdate = true;

	};
	// ---- its missiles: where each comes down, closing in; the missile; the flash
	const bang = glows( { transparent: true, depthWrite: false } ); bang.colorNode = vec4( mix( vec3( 1, 0.45, 0.1 ), vec3( 1, 0.98, 0.75 ), smoothstep( 0.2, 0.9, normalView.z ) ), 0.85 );
	const spots = Array.from( { length: BLASTS.n + 4 }, () => { const k = uniform( 0 ), m = glows( { transparent: true, depthWrite: false } ), d = uv().sub( 0.5 ).length().mul( 2 ), ed = smoothstep( 0.82, 0.86, d ).mul( smoothstep( 1, 0.97, d ) ), closing = smoothstep( 0.07, 0.03, d.sub( k.oneMinus() ).abs() ); m.colorNode = vec4( mix( vec3( 1, 0.15, 0.25 ), vec3( 1, 0.85, 0.2 ), closing ), ed.max( closing ).max( step( d, 0.98 ).mul( 0.3 ) ).mul( step( d, 1 ) ) ); const r = add( new THREE.CircleGeometry( BLASTS.r, 30 ).rotateX( - PI / 2 ), m, false ), b = add( bomb, bombMat, false ), f = add( new THREE.IcosahedronGeometry( 1, 2 ), bang, false ); r.renderOrder = 4; return { r, b, f, k }; } );
	const hide = () => { for ( const l of lanes ) for ( const q of [ l.floor, l.core, l.sheath ] ) q.o.visible = false; for ( const q of spots ) q.r.visible = q.b.visible = q.f.visible = false; }; hide();
	return { hide, update( eye, V, muzzle ) {

			hide(); eyeNow.copy( eye ); let charge = 0, lane = 0, lit = 0; const loud = ( e, on ) => { if ( e >= 0 ) lit = max( lit, min( 1, ( on - e ) / 0.15 ) * ( 0.75 + 1.1 * Math.exp( - e * 8 ) ) ); };
			for ( const a of V.shots ) {

				const e = V.t - a.t;
				if ( a.kind === 'beam' && e < BEAM.warn + BEAM.on ) { charge = max( charge, min( 1, e / BEAM.warn ) ); loud( e - BEAM.warn, BEAM.on ); for ( const u of a.us ) if ( lane < lanes.length ) draw( lanes[ lane ], lane ++, V, u, BEAM.wide + 0.5, e - BEAM.warn, BEAM.warn, BEAM.on ); }
				else if ( a.kind === 'sweep' && e < SWEEP.warn + SWEEP.on ) { charge = max( charge, min( 1, e / SWEEP.warn ) ); for ( const u of a.us ) if ( lane < lanes.length ) draw( lanes[ lane ], lane ++, V, u + a.way * ( a.turn ?? SWEEP.turn ) * max( 0, e - SWEEP.warn ), SWEEP.wide + 0.5, e - SWEEP.warn, SWEEP.warn, SWEEP.on ); loud( e - SWEEP.warn, SWEEP.on ); }
				else if ( a.kind === 'blast' ) a.at.forEach( ( q, i ) => { const o = spots[ i ]; if ( ! o || e > q.t + BLASTS.on ) return; if ( e < q.t ) { o.r.visible = o.b.visible = true; const k = max( 0, e / q.t ); o.k.value = k; stand( T, o.r, q.s, q.u, 0.14 ); o.r.scale.setScalar( ( a.r ?? BLASTS.r ) / BLASTS.r ); d.fromArray( T.place( q.s, q.u, 0.5 ) ); const lift = T.round( q.s ) * 0.9 || 26; Y.fromArray( T.place( q.s, q.u, lift ) ); o.b.position.copy( muzzle ).lerp( Y, min( 1, k * 1.7 ) ).lerp( d, k ** 3 ); X.copy( d ).sub( o.b.position ).normalize(); o.b.quaternion.setFromUnitVectors( up, X.negate() ); } else { o.f.visible = true; stand( T, o.f, q.s, q.u, 0.8 ); o.f.scale.setScalar( ( a.r ?? BLASTS.r ) * ( 0.35 + 0.75 * Math.sqrt( ( e - q.t ) / BLASTS.on ) ) ); } } );

				else if ( a.kind === 'dash' && e < DASH.warn ) { draw( lanes[ lane ], lane ++, V, a.u, DASH.r, e - DASH.warn, DASH.warn, 1 ); lanes[ lane - 1 ].core.o.visible = false; }

			}
			return { charge, lit };

	} };

}
