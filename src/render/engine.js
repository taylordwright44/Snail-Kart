// The renderer: the scene (colour and normals), then the sky, the ink and the grade. WebGPU, or WebGL 2 where there's none.
import * as THREE from 'three/webgpu';
import { Fn, mrt, output, vec2, vec3, vec4, float, uniform, texture, screenUV, normalView, normalWorld, normalize, mix, renderGroup, select } from 'three/tsl';
import { U, sky, outlineEdge, ink, grade, hazeFog } from './shade.js';
const DEEP = [ new THREE.Color( 0x8fe4ff ).multiplyScalar( 1.9 ), new THREE.Color( 0x3f8fa8 ).multiplyScalar( 1.7 ) ]; // (the light down there, from above and from below)
import { createSpeedFx } from './speedfx.js';
import { THEMES, TILES } from './themes.js';

export async function createEngine( { scale = 1 } = {} ) {

	const renderer = new THREE.WebGPURenderer( { antialias: false, powerPreference: 'high-performance', forceWebGL: new URLSearchParams( location.search ).has( 'webgl' ) } );
	// (neither to be had: the browser isn't let use the graphics card, or it's too old. Three would only trip over the missing picture)
	try { await renderer.init(); } catch ( e ) { if ( document.createElement( 'canvas' ).getContext( 'webgl2' ) ) throw e; throw Object.assign( new Error( 'no WebGPU and no WebGL 2', { cause: e } ), { noGraphics: true } ); }
	renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
	renderer.setClearColor( 0x000000, 0 );
	document.body.prepend( renderer.domElement );
	const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera( 58, 1, 0.1, 2200 );
	scene.fogNode = hazeFog();
	const sun = new THREE.DirectionalLight( 0xffffff, 3 ), hemi = new THREE.AmbientLight( 0xffffff, 1 );
	// (their colours: looked up at each drawing. three's own are at each frame, and two worlds are drawn in one: the first's light would be in both. Above, the sky's, below, the ground's: its hemisphere light)
	const lit = Array.from( { length: 3 }, () => new THREE.Color() ), [ sunny, above, below ] = lit.map( ( c ) => uniform( new THREE.Color() ).setGroup( renderGroup ).onRenderUpdate( ( _, self ) => { self.value.copy( c ); } ) );
	sun.colorNode = sunny; hemi.colorNode = mix( below, above, normalWorld.y.mul( 0.5 ).add( 0.5 ) );
	sun.castShadow = true; sun.shadow.mapSize.set( 2048, 2048 ); sun.shadow.bias = - 0.0003; sun.shadow.normalBias = 0.05;
	Object.assign( sun.shadow.camera, { left: - 34, right: 34, top: 34, bottom: - 34, near: 1, far: 190 } );
	scene.add( sun, sun.target, hemi ); for ( const l of [ sun, hemi ] ) l.layers.enableAll(); // (they shine on all layers: ready.js draws by them)

	const uInv = uniform( new THREE.Matrix4() ), uWorld = uniform( new THREE.Matrix4() ), uCam = uniform( new THREE.Vector3() ), uNear = uniform( 0.1 ), uFar = uniform( 2200 );
	const sceneMRT = mrt( { output, normal: vec4( normalView, 0 ) } );
	sceneMRT.setBlendMode( 'normal', new THREE.BlendMode( THREE.MaterialBlending ) ); // (glass, normal w 0: leaves what's behind it as it is)
	const speedFx = createSpeedFx();
	let fov = 58, rt = null, quad = null, far = null, inked = null, W = 0, H = 0;
	const make = () => {

		rt?.dispose(); quad?.material.dispose(); far?.dispose(); inked?.material.dispose();
		rt = new THREE.RenderTarget( W, H, { count: 2, type: THREE.HalfFloatType, depthBuffer: true, samples: 4 } );
		rt.textures[ 0 ].name = 'output'; rt.textures[ 1 ].name = 'normal';
		rt.depthTexture = new THREE.DepthTexture( W, H, THREE.FloatType );
		// (what's seen through a portal: portal.js)
		far = new THREE.RenderTarget( W, H, { type: THREE.HalfFloatType, depthBuffer: false } );
		const post = ( beyond ) => Fn( () => {

			const v = uInv.mul( vec4( screenUV.x.mul( 2 ).sub( 1 ), float( 1 ).sub( screenUV.y.mul( 2 ) ), 0.5, 1 ) ), dir = normalize( uWorld.mul( vec4( v.xyz.div( v.w ), 0 ) ).xyz );
			const { edge, d } = outlineEdge( { depthTex: rt.depthTexture, normalTex: rt.textures[ 1 ], uv: screenUV, px: vec2( 1 / W, 1 / H ), near: uNear, far: uFar } );
			const c = ( beyond ? texture( rt.textures[ 0 ], screenUV ).level( 0 ) : speedFx.sample( rt.textures[ 0 ] ) ).toVar(), over = sky( dir, uCam ).mul( float( 1 ).sub( c.a ) ).add( c.rgb ); // (blurred, a thing's edge has some sky in it)
			const done = select( d.greaterThanEqual( 1 ), over, ink( over, edge ) ); if ( beyond ) return vec4( done, 1 );
			return vec4( grade( done ).mul( speedFx.dark() ).add( speedFx.lines() ), 1 );

		} );
		quad = new THREE.QuadMesh( new THREE.MeshBasicNodeMaterial( { colorNode: post( false )(), blending: THREE.NoBlending } ) ); inked = new THREE.QuadMesh( new THREE.MeshBasicNodeMaterial( { colorNode: post( true )(), blending: THREE.NoBlending } ) );

	};
	const draw = ( cam ) => {

		uInv.value.copy( cam.projectionMatrixInverse ); uWorld.value.copy( cam.matrixWorld ); uCam.value.setFromMatrixPosition( cam.matrixWorld ); uNear.value = cam.near; uFar.value = cam.far;
		renderer.setRenderTarget( rt ); renderer.setMRT( sceneMRT ); renderer.render( scene, cam ); renderer.setMRT( null );

	};
	const E = {
		renderer, scene, camera, sun, scale, speedFx,
		resize() {

			const k = Math.min( devicePixelRatio, 2 ) * E.scale, w = Math.max( 2, Math.round( innerWidth * k ) ), h = Math.max( 2, Math.round( innerHeight * k ) );
			if ( w === W && h === H ) return;
			W = w; H = h;
			renderer.setSize( W, H, false );
			camera.aspect = W / H; fov = W < H ? 78 : 58; speedFx.aspect = W / H; camera.fov = fov; camera.updateProjectionMatrix();
			make(); E.onresize?.();

		},
		get beyond() { return far.texture; },
		/** sun: where a stage has it, if not where its place does */
		theme( name, sunAt = null ) {

			const T = THEMES[ name ];
			U.sunDir.value.set( ...( sunAt ?? T.sun ) ).normalize(); U.sunCol.value.set( T.sunCol ); U.zenith.value.set( T.zenith ); U.horizon.value.set( T.horizon );
			U.golden.value = T.golden; U.cover.value = T.cover; U.haze.value = T.haze; U.mottle.value = T.mottle ?? 1; U.cool.value = T.land === 'sky' ? 1 : 0; U.stars.value = T.stars ?? 0; U.aurora.value = T.aurora ?? 0; U.moon.value = T.moon ?? 0; U.lume.value = T.lume ?? 0; U.gloom.value = T.gloom ?? 0; U.blocks.value = T.blocks ? 1 : 0;
			for ( const [ k, c ] of Object.entries( { ...TILES, field: T.grass, sideB: T.tiles.side, plankA: T.tiles.moveA, plankB: T.tiles.moveB, ...T.tiles } ) ) U[ k ].value.set( c );
			lit[ 0 ].set( T.sunCol ).multiplyScalar( T.strength * ( sunAt ? 1.25 : 1 ) ); U.grass.value.set( T.grass );
			for ( const i of [ 0, 1 ] ) lit[ i + 1 ].set( T.fill[ i ] ).multiplyScalar( T.fill[ 2 ] * ( sunAt ? 0.45 : 1 ) ); // (a level about its shadows: deeper ones)
			U.dive.value = U.late.value = 0; U.near.value = 50; U.most.value = 0.92; return T;

		},
		/** the light and the sky as a place has them just there (after theme): palace-view.js */
		mood( q ) {

			U.sunDir.value.set( ...q.sun ).normalize(); U.sunCol.value.copy( q.sunCol ); U.zenith.value.copy( q.zenith ); U.horizon.value.copy( q.horizon ); for ( const n of [ 'golden', 'cover', 'haze', 'near', 'most', 'stars', 'aurora', 'moon', 'late' ] ) U[ n ].value = q[ n ];
			lit[ 0 ].copy( q.sunCol ).multiplyScalar( q.strength ); lit[ 1 ].copy( q.over ).multiplyScalar( q.fill ); lit[ 2 ].copy( q.under ).multiplyScalar( q.fill );

		},
		/** under the sea, k of the way in, 0 … 1 (after theme): less of the sun gets there, and it's blue all about */
		dive( k ) { U.dive.value = k; if ( k > 0 ) { lit[ 0 ].multiplyScalar( 1 - 0.5 * k ); lit[ 1 ].lerp( DEEP[ 0 ], k ); lit[ 2 ].lerp( DEEP[ 1 ], k ); } },
		/** the shadows: about here */
		light( x, y, z ) { const s = 2 * 68 / 2048; x = Math.round( x / s ) * s; z = Math.round( z / s ) * s; sun.target.position.set( x, y - 6, z ); sun.position.copy( U.sunDir.value ).multiplyScalar( 95 ).add( sun.target.position ); },
		/** the camera as it will be drawn, its view widened by speed (before anything's worked out from it) */
		settle() {

			const f = fov + speedFx.widen * ( W < H ? 0.7 : 1 );
			if ( Math.abs( f - camera.fov ) > 1e-3 ) { camera.fov = f; camera.updateProjectionMatrix(); }
			camera.updateMatrixWorld();

		},
		/** the world as it's set now, from cam, into the picture that's seen through a portal: only rect ( px ) of it */
		through( cam, { x, y, w, h } ) {

			for ( const t of [ rt, far ] ) { t.scissor.set( x, y, w, h ); t.scissorTest = true; }
			draw( cam ); renderer.setRenderTarget( far ); inked.render( renderer ); renderer.setRenderTarget( null ); rt.scissorTest = far.scissorTest = false;

		},
		/** the shaders of all there is to see, many at once, while the game goes on ( each( e ): how far it is ) */
		compile( cam, each ) { renderer.setRenderTarget( rt ); renderer.setMRT( sceneMRT ); try { return renderer.compileAsync( scene, cam, null, each ); } finally { renderer.setRenderTarget( null ); renderer.setMRT( null ); } },
		render() { draw( camera ); renderer.setRenderTarget( null ); quad.render( renderer ); }
	};
	E.resize();
	addEventListener( 'resize', () => E.resize() );
	return E;

}
