// The feeling of speed, from cel-coop: on a boost, a speed pad, or just very fast, the view widens, its edges blur toward the
// middle and darken a little, white lines stream out, the camera trembles. All by one amount, rush (0 … 1, eased). In the
// display pass, skipped while there's none. And afterimages: a fast ball, anyone's, leaves see-through copies of itself behind.
//
//   const fx = createSpeedFx();  fx.update( dt, speed, boosting );  fx.shake( camera );  fx.widen   (degrees, to add to the fov)
//   fx.sample( tex )   TSL: the scene (rgba) blurred   fx.lines(), fx.dark()   TSL: added, and multiplied, after the grade
//   const trail = createTrail( scene, models.ball, SCALE );  trail.at( key, x, y, z, { speed, boost, color, turn } );  trail.update( dt )
import * as THREE from 'three/webgpu';
import { Fn, If, uniform, texture, screenUV, vec2, vec3, vec4, float, length, atan, fract, floor, abs, max, dot, mix, smoothstep, hash, normalView, positionView, positionViewDirection } from 'three/tsl';

const FROM = 27, FULL = 44, TAPS = 6; // m/s: some of it, all of it
const { smoothstep: ramp } = THREE.MathUtils;

export function createSpeedFx() {

	const uRush = uniform( 0 ), uTime = uniform( 0 ), uAspect = uniform( 1 );
	let rush = 0, t = 0;
	const off = () => screenUV.sub( 0.5 ).mul( vec2( uAspect, 1 ) );
	return {
		enabled: true,
		get rush() { return rush; },
		get widen() { return 13 * rush * ( 2 - rush ); }, // (most of it early)
		set aspect( a ) { uAspect.value = a; },
		update( dt, speed, boosting ) {

			t += dt;
			const want = this.enabled ? Math.max( ramp( speed, FROM, FULL ), boosting ? 0.8 : 0 ) : 0;
			rush += ( want - rush ) * ( 1 - Math.exp( - ( want > rush ? 7 : 2.2 ) * dt ) ); // (in quickly, out slower)
			if ( rush < 2e-3 && ! want ) rush = 0;
			uRush.value = rush; uTime.value = t;

		},
		shake( cam ) {

			if ( ! rush ) return;
			const k = rush * rush;
			cam.rotation.x += ( Math.sin( t * 31 ) * 0.6 + Math.sin( t * 53 + 1 ) * 0.4 ) * k * 0.0035;
			cam.rotation.y += ( Math.sin( t * 37 + 2 ) * 0.6 + Math.sin( t * 59 ) * 0.4 ) * k * 0.0035;
			cam.rotation.z += Math.sin( t * 23 + 3 ) * k * 0.002;

		},
		sample: ( tex ) => Fn( () => {

			const c = texture( tex, screenUV ).level( 0 ).toVar();
			If( uRush.greaterThan( 0.01 ), () => {

				const go = screenUV.sub( 0.5 ).mul( smoothstep( 0.15, 0.75, length( off() ) ).mul( uRush ).mul( 0.05 / TAPS ) ), sum = c.toVar();
				for ( let i = 1; i <= TAPS; i ++ ) sum.addAssign( texture( tex, screenUV.sub( go.mul( i ) ) ).level( 0 ) );
				c.assign( sum.div( TAPS + 1 ) );

			} );
			return c;

		} )(),
		dark: () => float( 1 ).sub( smoothstep( 0.35, 0.95, length( off() ) ).mul( uRush ).mul( 0.3 ) ),
		// thin streaks along the rays from the middle, in 160 slots round it, a few lit at a time, each a dash running outward
		lines: () => Fn( () => {

			const out = vec3( 0 ).toVar();
			If( uRush.greaterThan( 0.01 ), () => {

				const d = off(), r = length( d ), a = atan( d.y, d.x ).div( Math.PI * 2 ).add( 0.5 ).mul( 160 ), slot = floor( a ), across = abs( fract( a ).sub( 0.5 ) ), seed = hash( slot );
				const pass = uTime.mul( seed.mul( 0.8 ).add( 0.9 ) ).mul( 1.6 ).add( hash( slot.add( 17 ) ).mul( 9 ) ), head = fract( pass ).mul( 1.1 ).add( 0.15 ), len = seed.mul( 0.18 ).add( 0.12 );
				const along = smoothstep( head.sub( len ), head, r ).mul( smoothstep( head.add( 0.01 ), head, r ) );
				const lit = smoothstep( float( 1 ).sub( uRush.mul( 0.55 ) ), float( 1.02 ).sub( uRush.mul( 0.55 ) ), hash( slot.add( floor( pass ).mul( 7.13 ) ) ) );
				out.assign( vec3( along.mul( lit ).mul( smoothstep( r.mul( 0.25 ).add( 0.03 ), 0, across ) ).mul( smoothstep( 0.22, 0.6, r ) ).mul( uRush ).mul( 0.45 ) ) );

			} );
			return out;

		} )()
	};

}
