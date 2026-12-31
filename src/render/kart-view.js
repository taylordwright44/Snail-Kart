// Whoever drives (game/characters.js: public/models/<id>.glb) in a kart made here; the kart's body is its player's colour. On the sea
// it grows floats, in the air wings, its wheels folded away.
//   const models = await loadModels( renderer );  const v = createKartView( models, scene );  v.color = '#ff4d5e';  v.character = 'monkey';  v.fur = '#34c759' | null (as it is);
//   v.update( T, { d, u, h, a, vd, w, st, s, l, g, b, mode, e, k, … }, dt )     (e, k: net/pack.js; another flip counted in k: it's flipped here)
import * as THREE from 'three/webgpu';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attribute, color, max, min, smoothstep, mix, mrt, normalView, positionViewDirection, texture, time, uniform, uv, float, vec3, vec4 } from 'three/tsl';
import { toon } from './shade.js';
import { loadAll } from './assets.js';
import { FLIP } from '../game/kart.js';
import { CHARACTERS, known } from '../game/characters.js';

const WHEELS = [ [ - 0.78, 0.33, 0.82, 0.33 ], [ 0.78, 0.33, 0.82, 0.33 ], [ - 0.84, 0.4, - 0.78, 0.4 ], [ 0.84, 0.4, - 0.78, 0.4 ] ];
const { damp } = THREE.MathUtils, HELM = 0.6; // (rad: how far the steering wheel is tipped up to the driver)
let made = null;
// a flame, from its foot up y: an orange one, seen only from inside ( so it's an edge about the other ), and in it a yellow one
let fire = null; function flame() {

	if ( ! fire ) {

		const g = new THREE.LatheGeometry( [ [ 0, 0 ], [ 0.13, 0.01 ], [ 0.23, 0.2 ], [ 0.25, 0.42 ], [ 0.19, 0.78 ], [ 0.09, 1.2 ], [ 0, 1.6 ] ].map( ( p ) => new THREE.Vector2( ...p ) ), 14 ), out = new THREE.MeshBasicNodeMaterial( { side: THREE.BackSide } ), inner = new THREE.MeshBasicNodeMaterial();
		out.colorNode = color( 0xff5a14 ); inner.colorNode = color( 0xffd93d ); fire = { g, out, inner };

	}
	const all = new THREE.Group(), a = new THREE.Mesh( fire.g, fire.out ), b = new THREE.Mesh( fire.g, fire.inner ); b.scale.set( 0.62, 0.72, 0.62 ); all.add( a, b ); return all;

}
function parts() {

	if ( made ) return made;
	const paint = ( g, c, own = 0 ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); p.setAttribute( 'own', new THREE.BufferAttribute( new Float32Array( n ).fill( own ), 1 ) ); return p; };
	const blob = ( x, y, z, a, b, c ) => new THREE.SphereGeometry( 1, 22, 14 ).scale( a, b, c ).translate( x, y, z ), rod = ( r0, r1, h ) => new THREE.CylinderGeometry( r0, r1, h, 14 );
	const body = mergeGeometries( [
		paint( blob( 0, 0.36, 0.1, 0.66, 0.27, 1.28 ), 0xffffff, 1 ), paint( blob( 0, 0.42, 1.0, 0.46, 0.24, 0.56 ), 0xffffff, 1 ), // (its hull and nose)
		...[ - 1, 1 ].map( ( d ) => paint( blob( d * 0.56, 0.43, - 0.25, 0.22, 0.2, 0.72 ), 0xffffff, 1 ) ), paint( blob( 0, 0.24, 0, 0.72, 0.12, 1.2 ), 0x2a3350 ),
		paint( new THREE.TorusGeometry( 0.5, 0.09, 8, 26 ).rotateX( Math.PI / 2 ).scale( 1, 1, 1.42 ).translate( 0, 0.6, - 0.12 ), 0xffd23f ), // (round the seat)
		paint( blob( 0, 0.48, 1.52, 0.13, 0.13, 0.1 ), 0xffd23f ), ...[ - 0.27, 0.27 ].map( ( x ) => paint( blob( x, 0.55, 1.33, 0.12, 0.13, 0.1 ), 0xfffbe8 ) ),
		...[ - 0.36, 0.36 ].flatMap( ( x ) => [ paint( rod( 0.13, 0.1, 0.8 ).rotateX( - 1.2 ).translate( x, 0.5, - 1.32 ), 0xb9c3da ), paint( new THREE.TorusGeometry( 0.13, 0.03, 8, 18 ).rotateX( Math.PI / 2 - 1.2 ).translate( x, 0.64, - 1.69 ), 0x7c88a8 ), paint( rod( 0.11, 0.11, 0.03 ).rotateX( - 1.2 ).translate( x, 0.65, - 1.7 ), 0x343b57 ) ] ), // (the exhausts)
		...[ - 0.5, 0.5 ].map( ( x ) => paint( new THREE.BoxGeometry( 0.08, 0.5, 0.2 ).translate( x, 0.72, - 1.08 ), 0x2a3350 ) ), paint( new THREE.BoxGeometry( 1.5, 0.08, 0.42 ).rotateX( - 0.15 ).translate( 0, 0.98, - 1.13 ), 0xffffff, 1 ),
		...[ 0.82, - 0.78 ].map( ( z ) => paint( rod( 0.06, 0.06, 1.5 ).rotateZ( Math.PI / 2 ).translate( 0, 0.34, z ), 0x2a3350 ) )
	] );
	// (what it's steered with: its face to -z, to the driver, its column down +z, into the kart; tipped and turned below)
	const helm = mergeGeometries( [ paint( new THREE.TorusGeometry( 0.19, 0.035, 8, 22 ), 0x2a3350 ), ...[ 0, 1, 2 ].map( ( k ) => paint( new THREE.BoxGeometry( 0.045, 0.18, 0.03 ).translate( 0, - 0.09, 0 ).rotateZ( k * Math.PI * 2 / 3 ), 0xb9c3da ) ), paint( rod( 0.055, 0.055, 0.06 ).rotateX( Math.PI / 2 ), 0xffd23f ), paint( rod( 0.03, 0.03, 0.46 ).rotateX( Math.PI / 2 ).translate( 0, 0, 0.23 ), 0x2a3350 ) ] );
	const wheel = mergeGeometries( [ paint( new THREE.TorusGeometry( 0.7, 0.32, 10, 22 ).rotateY( Math.PI / 2 ), 0x23283c ), paint( rod( 0.62, 0.62, 0.42 ).rotateZ( Math.PI / 2 ), 0xffe9b0 ), ...[ 0, 1, 2 ].map( ( k ) => paint( new THREE.BoxGeometry( 0.46, 1.1, 0.16 ).rotateX( k * Math.PI / 3 ), 0xf2a63c ) ) ] );
	const floats = mergeGeometries( [ - 1, 1 ].flatMap( ( d ) => [ paint( blob( d * 0.92, 0.1, 0, 0.3, 0.27, 1.55 ), 0xffffff, 1 ), paint( blob( d * 0.92, 0.2, 0, 0.315, 0.09, 1.5 ), 0xfff8ec ), ...[ - 0.6, 0.6 ].map( ( z ) => paint( rod( 0.05, 0.05, 0.7 ).rotateZ( Math.PI / 2 ).translate( d * 0.6, 0.3, z ), 0x2a3350 ) ) ] ) );
	const wings = mergeGeometries( [ - 1, 1 ].flatMap( ( d ) => [ paint( blob( d * 1.35, 0.52, 0.12, 1.2, 0.07, 0.46 ), 0xffffff, 1 ), paint( blob( d * 1.95, 0.53, 0.12, 0.17, 0.08, 0.45 ), 0xfff8ec ), paint( blob( d * 2.5, 0.7, - 0.02, 0.06, 0.32, 0.34 ), 0xffd23f ) ] ) );
	const prop = mergeGeometries( [ paint( blob( 0, 0, 0, 0.13, 0.13, 0.2 ), 0xffd23f ), ...[ 0, 1, 2 ].map( ( k ) => paint( blob( 0, 0.34, 0, 0.1, 0.34, 0.03 ).rotateZ( k * Math.PI * 2 / 3 ), 0xfff8ec ) ) ] );
	// (its own colour: looked up as each is drawn. A uniform a kart would be the first one's for all of them)
	const tint = uniform( new THREE.Color() ).onObjectUpdate( ( { object }, self ) => { self.value.copy( object.userData.paint?.tint ?? self.value ); } );
	const fade = uniform( 1 ).onObjectUpdate( ( { object } ) => object.userData.paint?.fade ?? 1 );
	const mat = toon( { rim: 0.4, colorNode: mix( attribute( 'color', 'vec3' ), tint, attribute( 'own', 'float' ) ), transparent: false } );
	void fade;
	const film = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false } ), edge = float( 1 ).sub( normalView.dot( positionViewDirection ).abs() ), hue = edge.mul( 5 ).add( time.mul( 2 ) );
	film.colorNode = vec3( hue.sin(), hue.add( 2.1 ).sin(), hue.add( 4.2 ).sin() ).mul( 0.25 ).add( vec3( 0.7, 0.92, 1 ) ); film.opacityNode = edge.pow( 1.6 ).mul( 0.85 ).add( 0.1 ); film.mrtNode = mrt( { normal: vec4( normalView, 0 ) } );
	// (a mine's cart, about the whole kart: boards in an iron frame, on wheels of its own)
	const slab = ( w, h, d, x, y, z, c, tip = 0 ) => paint( new THREE.BoxGeometry( w, h, d ).rotateZ( tip ).translate( x, y, z ), c ), tub = mergeGeometries( [ slab( 2.3, 0.12, 3.1, 0, 0.3, 0, 0x5a3520 ), ...[ - 1, 1 ].flatMap( ( d ) => [ slab( 0.12, 0.62, 3.3, d * 1.28, 0.6, 0, 0x9a6236, - d * 0.16 ), slab( 0.2, 0.12, 3.5, d * 1.35, 0.93, 0, 0x5d6675 ), slab( 2.6, 0.62, 0.12, 0, 0.6, d * 1.65, 0x9a6236 ), slab( 2.8, 0.12, 0.2, 0, 0.93, d * 1.7, 0x5d6675 ), ...[ - 1.1, 0, 1.1 ].map( ( z ) => slab( 0.16, 0.66, 0.16, d * 1.33, 0.6, z, 0x5d6675, - d * 0.16 ) ), ...[ - 0.75, 0.75 ].map( ( x ) => slab( 0.16, 0.66, 0.16, x, 0.6, d * 1.68, 0x5d6675 ) ), ...[ - 1, 1 ].map( ( z ) => paint( rod( 0.26, 0.26, 0.14 ).rotateZ( Math.PI / 2 ).translate( d * 0.88, 0.26, z ), 0x2a3350 ) ) ] ) ] );
	return made = { tub, ball: new THREE.SphereGeometry( 1.75, 26, 18 ), film, body, helm, wheel, floats, wings, prop, mat };

}

const NONE = new THREE.Vector4( 0, 0, 0, 0 ); // (three's own starts with a 1 in it: dyed black)
export async function loadModels( renderer ) {

	const ids = Object.keys( CHARACTERS ), all = await loadAll( renderer, ids ), who = {};
	all.forEach( ( m, i ) => {

		// (its fur or shell is what's orange and not dark; its face, eyes and ears aren't. As the kart's own: looked up as each is drawn)
		const [ , bright ] = CHARACTERS[ ids[ i ] ].fur, fur = uniform( new THREE.Vector4() ).onObjectUpdate( ( { object }, self ) => { self.value.copy( object.userData.fur ?? NONE ); } );
		const dyed = ( c ) => { const hi = max( c.r, c.g, c.b ), lo = min( c.r, c.g, c.b ), is = smoothstep( 0.62, 0.84, hi.sub( lo ).div( hi.add( 0.001 ) ) ).mul( smoothstep( 0.02, 0.09, c.g.sub( c.b ).div( hi.add( 0.001 ) ) ) ).mul( smoothstep( 0.14, 0.26, hi ) ); return mix( c, fur.xyz.mul( hi.div( bright ).min( 1.15 ) ), is.mul( fur.w ) ); };
		m.scene.traverse( ( o ) => { if ( o.isMesh ) { o.material = toon( { colorNode: dyed( texture( o.material.map, uv() ).rgb ), rim: 0.35 } ); o.castShadow = true; o.frustumCulled = false; } } );
		who[ ids[ i ] ] = { body: m.scene, clips: m.animations, sat: CHARACTERS[ ids[ i ] ].sits ? sit( m.scene, m.animations ) : null };

	} );
	return { who };

}
/** someone who stands, sat down: how each limb's bone has to be turned, worked out once. → { hips (their height), turns: [ [ bone, turn, is it a leg? ] ] } */
function sit( body, clips ) {

	const c = clone( body ), mixer = new THREE.AnimationMixer( c ), turns = [], a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Quaternion(), q = new THREE.Quaternion(), bone = ( n ) => c.getObjectByName( 'mixamorig' + n );
	mixer.clipAction( clips.find( ( k ) => k.name === 'Idle' ) ).play(); mixer.update( 0.01 ); c.updateMatrixWorld( true );
	const aim = ( from, to, x, y, z, leg ) => { const n = bone( from ); a.setFromMatrixPosition( n.matrixWorld ); b.setFromMatrixPosition( bone( to ).matrixWorld ).sub( a ).normalize(); q.setFromUnitVectors( b, a.set( x, y, z ).normalize() ); n.parent.getWorldQuaternion( p ); n.quaternion.premultiply( p.clone().invert().multiply( q ).multiply( p ) ); n.updateMatrixWorld( true ); turns.push( [ n.name, n.quaternion.clone(), leg ] ); };
	const hips = bone( 'Hips' ), high = a.setFromMatrixPosition( hips.matrixWorld ).y; turns.push( [ hips.name, hips.quaternion.clone(), true ] );
	for ( const [ side, d ] of [ [ 'Left', 1 ], [ 'Right', - 1 ] ] ) {

		aim( side + 'UpLeg', side + 'Leg', d * 0.3, 0.05, 1, true ); aim( side + 'Leg', side + 'Foot', d * 0.02, - 0.5, 1, true );
		aim( side + 'Arm', side + 'ForeArm', d * 0.55, - 0.75, 0.6, false ); aim( side + 'ForeArm', side + 'Hand', d * - 0.35, 0.12, 1, false );

	}
	return { high, at: hips.position.clone(), hips: hips.name, turns };

}

const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), at = {};
export function createKartView( models, scene, character ) {

	const P = parts(), fires = [ - 0.36, 0.36 ].map( ( x ) => { const m = flame(); m.position.set( x, 0.63, - 1.66 ); m.rotation.set( - 0.72, 0, x > 0 ? - 0.22 : 0.22 ); /* (up and out, to be seen from behind) */ m.visible = false; return m; } ), root = new THREE.Group(), tilt = new THREE.Group(), turn = new THREE.Group(), paint = { tint: new THREE.Color() }; root.add( turn ); turn.add( tilt ); scene.add( root ); tilt.add( ...fires );
	const hull = new THREE.Mesh( P.body, P.mat ); hull.userData.paint = paint; hull.castShadow = true; hull.receiveShadow = true; tilt.add( hull );
	const wheels = WHEELS.map( ( [ x, y, z, r ], i ) => { const g = new THREE.Group(), w = new THREE.Mesh( P.wheel, P.mat ); w.userData.paint = paint; w.scale.setScalar( r ); w.castShadow = true; g.position.set( x, y, z ); g.add( w ); tilt.add( g ); return { g, w, x, y, z, r, front: i < 2 }; } );
	const more = ( g, x, y, z ) => { const m = new THREE.Mesh( g, P.mat ); m.userData.paint = paint; m.castShadow = true; m.position.set( x, y, z ); m.visible = false; tilt.add( m ); return m; }, floats = more( P.floats, 0, 0, 0 ), wings = more( P.wings, 0, 0, 0 ), prop = more( P.prop, 0, 0.62, - 1.62 ), tub = more( P.tub, 0, 0, 0 );
	const helm = more( P.helm, 0, 0, 0 ); helm.visible = true;
	const film = new THREE.Mesh( P.ball, P.film ); film.position.y = 0.75; film.visible = false; film.renderOrder = 3; root.add( film );
	const fur = new THREE.Vector4( 0, 0, 0, 0 ); let id = null, who, mixer, idle, cheers, ouch, head, neck, sat, limbs;
	const leave = () => { mixer.stopAllAction(); mixer.uncacheRoot( who ); who.traverse( ( o ) => o.skeleton?.dispose() ); who.removeFromParent(); };
	const be = ( as ) => {

		as = known( as ); if ( as === id ) return; if ( id ) leave(); id = as;
		const C = CHARACTERS[ id ], m = models.who[ id ]; who = clone( m.body ); who.scale.setScalar( C.size ); who.position.set( ...C.seat ); helm.position.set( ...C.helm ); sat = m.sat; if ( sat ) who.position.y -= sat.high * C.size; tilt.add( who ); who.traverse( ( o ) => { if ( o.isMesh ) o.userData.fur = fur; } );
		mixer = new THREE.AnimationMixer( who ); const clip = ( n ) => mixer.clipAction( m.clips.find( ( c ) => c.name === n ) ); idle = clip( 'Idle' ); cheers = clip( 'Victory_Cheer' ); ouch = clip( 'Collision_Hit' );
		idle.play(); idle.time = Math.random() * 2; cheers.play().setEffectiveWeight( 0 ); ouch.setLoop( THREE.LoopOnce ); head = who.getObjectByName( C.head ); neck = who.getObjectByName( C.neck );
		limbs = sat?.turns.map( ( [ n, q, leg ] ) => [ who.getObjectByName( n ), q, leg ] );

	};
	be( character );
	let roll = 0, st = 0, yaw = 0, pitch = 0, squash = 0, sv = 0, joy = 0, wasG = 1, sea = 0, air = 0, cart = 0, high = 0, climb = 0, age = Math.random() * 9, first = true, seen = null, flip = 0, way = 0, spun = 0, blown = 0, gilt = false, blaze = 0; const own = new THREE.Color(), hue = new THREE.Color(), up = new THREE.Vector3( 0, 1, 0 );
	return {
		root, up, pos: root.position, at: null, // (at: the world it's in; game.js puts it there)
		get character() { return id; }, set character( v ) { be( v ); },
		set color( c ) { own.set( c ); if ( ! gilt ) paint.tint.copy( own ); }, set fur( c ) { if ( c ) { hue.set( c ); fur.set( hue.r, hue.g, hue.b, 1 ); } else fur.w = 0; }, get visible() { return root.visible; }, set visible( v ) { root.visible = v; },
		hit() { ouch.reset().setEffectiveWeight( 1 ).setEffectiveTimeScale( 1.6 ).play(); },
		update( T, k, dt, cheer = false ) {

			T.frame( k.d, k.u, at ); const c = Math.cos( k.a ), s = Math.sin( k.a );
			Z.set( ...[ 0, 1, 2 ].map( ( i ) => at.f[ i ] * c + at.r[ i ] * s ) ); Y.fromArray( at.n ); /* (on a roof's side, it lies as that does) */ const e = k.g && T.eave( k.d ), lies = e && Math.abs( k.u ) > at.w + 0.7 && k.h < 0 ? Math.sign( k.u ) * e : 0; if ( lies ) for ( const [ i, c ] of [ 'x', 'y', 'z' ].entries() ) Y[ c ] += at.r[ i ] * lies; Y.normalize(); if ( first ) up.copy( Y ); up.lerp( Y, 1 - Math.exp( - ( k.g ? 14 : 3 ) * dt ) ).normalize(); Z.addScaledVector( up, - Z.dot( up ) ).normalize(); X.crossVectors( up, Z );
			root.quaternion.setFromRotationMatrix( M.makeBasis( X, up, Z ) ); root.position.set( ...T.place( k.d, k.u, k.h ) ); first = false;
			// (leaning, sliding out, nose up in the air, down on its springs as it lands)
			st = damp( st, k.st ?? 0, 12, dt ); roll = damp( roll, ( k.st ?? 0 ) * Math.min( 1, Math.abs( k.vd ) / 18 ) * 0.09 + ( k.s ?? 0 ) * 0.07, 8, dt ); yaw = damp( yaw, k.s ? k.s * ( 0.36 + 0.2 * ( k.st ?? 0 ) * k.s ) : 0, 9, dt ); // (drifting: its tail further out the tighter it's steered)
			pitch = damp( pitch, k.g ? ( k.b ? - 0.06 : 0 ) + ( k.rise ?? 0 ) : - 0.1, 7, dt );
			if ( k.g && ! wasG ) sv = - 2.4; wasG = k.g; sv += ( - squash * 260 - sv * 17 ) * dt; squash += sv * dt; squash = Math.max( - 0.16, Math.min( 0.16, squash ) );
			// (floats out on the sea, wings in the air, the wheels folded flat; rocked by the waves; banking, and nose to where it climbs or dives)
			const mode = k.mode ?? 0; age += dt; sea = damp( sea, mode === 1 ? 1 : 0, 9, dt ); air = damp( air, mode === 2 ? 1 : 0, 9, dt ); if ( sea < 0.01 ) sea = 0; if ( air < 0.01 ) air = 0; const fold = Math.max( sea, air ), quick = Math.min( 1, Math.abs( k.vd ) / 25 );
			climb = damp( climb, dt > 0 && Math.abs( k.h - high ) < 3 ? ( k.h - high ) / dt : 0, 7, dt ); high = k.h;
			tilt.rotation.set( pitch * ( 1 - air ) - sea * ( 0.1 * quick - Math.sin( age * 3.1 ) * 0.035 ) - air * Math.max( - 0.5, Math.min( 0.5, climb * 0.045 ) ), - yaw, roll + sea * ( st * 0.1 + Math.sin( age * 2.3 ) * 0.04 ) + air * ( st * 0.42 + ( k.s ?? 0 ) * 0.4 ) ); tilt.position.y = squash * 0.6 + sea * ( 0.05 + Math.sin( age * 2.7 ) * 0.07 ) + air * 0.25;
			floats.visible = sea > 0; wings.visible = air > 0; prop.visible = fold > 0; floats.scale.setScalar( Math.max( 0.01, sea ) ); wings.scale.set( Math.max( 0.01, air ), 1, 1 ); prop.scale.setScalar( Math.max( 0.01, fold ) ); prop.rotation.z += dt * ( 12 + 22 * quick ); hull.scale.set( 1 - squash * 0.4, 1 + squash, 1 );
			const by = Math.abs( k.u ) > 12 && T.short?.( k.d ); cart = damp( cart, by && by.look === 'mine' && k.u * by.side > 0 ? 1 : 0, 12, dt ); tub.visible = cart > 0.02; tub.scale.setScalar( Math.max( 0.01, cart ) ); // (through a mine: in one of its carts)
			helm.rotation.set( HELM, 0, ( st - ( k.s ?? 0 ) * 0.7 ) * 1.3 ); // (with the front wheels)
			for ( const w of wheels ) { const d = Math.sign( w.x ); w.g.rotation.set( 0, w.front ? ( - st * 0.42 + ( k.s ?? 0 ) * 0.3 ) * ( 1 - fold ) : 0, d * 1.45 * fold ); w.g.position.set( w.x * ( 1 - 0.3 * fold ), w.y - 0.06 * fold, w.z ); w.w.rotation.x += k.vd * dt / w.r; }
			// (a flip: right over, about its own middle; hit: round and round; a bubble about it; gold)
			if ( seen === null ) seen = k.k ?? 0; if ( ( k.k ?? 0 ) !== seen ) { seen = k.k ?? 0; way = seen & 7; if ( way ) flip = FLIP; }
			flip = Math.max( 0, flip - dt ); const f = flip ? 1 - flip / FLIP : 0, over = Math.PI * 2 * f * f * ( 3 - 2 * f ); if ( k.e & 2 ) spun = Math.min( 1, spun + dt / 1.05 ); else spun = 0;
			turn.position.set( 0, 0.7, 0 ); tilt.position.y -= 0.7; turn.rotation.set( flip && way > 2 ? ( way === 3 ? over : - over ) : 0, spun ? Math.PI * 4 * ( 1 - ( 1 - spun ) ** 2 ) : 0, flip && way < 3 ? ( way === 1 ? over : - over ) : 0 );
			if ( k.dip ) { tilt.position.y -= 0.16 * k.dip; tilt.rotation.x -= 0.16 * k.dip; }
			blown = damp( blown, k.e & 4 ? 1 : 0, k.e & 4 ? 9 : 26, dt ); film.visible = blown > 0.03; if ( film.visible ) film.scale.setScalar( blown * ( 1 + 0.03 * Math.sin( age * 6 ) ) );
			if ( k.e & 8 ) { gilt = true; paint.tint.setHSL( age * 1.6 % 1, 1, 0.6 ); } else if ( gilt ) { gilt = false; paint.tint.copy( own ); }
			// (flames out of the exhausts for as long as it's boosted, a burst of them as it begins)
			blaze = k.b || k.e & 8 ? blaze > 0.9 ? damp( blaze, 1, 5, dt ) : 1.55 : damp( blaze, 0, 11, dt ); fires.forEach( ( m, i ) => { m.visible = blaze > 0.04; const f = 1 + 0.2 * Math.sin( age * 47 + i * 2 ) + 0.13 * Math.sin( age * 83 + i ); m.scale.set( blaze * ( 1.12 - 0.12 * f ), blaze * f, blaze * ( 1.12 - 0.12 * f ) ); } );
			joy = damp( joy, cheer ? 1 : 0, 6, dt ); idle.setEffectiveWeight( 1 - joy ); cheers.setEffectiveWeight( joy ); mixer.update( dt );
			if ( sat ) { limbs[ 0 ][ 0 ].position.copy( sat.at ); for ( const [ b, q, leg ] of limbs ) if ( leg ) b.quaternion.copy( q ); else if ( joy < 0.99 ) b.quaternion.slerp( q, 1 - joy ); }
			// (looking where it goes; ears back with the wind)
			for ( const [ b, f ] of [ [ neck, 0.2 ], [ head, 0.3 ] ] ) b?.quaternion.premultiply( Q.setFromAxisAngle( THREE.Object3D.DEFAULT_UP, - ( st + ( k.s ?? 0 ) * 0.6 ) * f * ( 1 - joy ) ) );
		},
		dispose() { leave(); root.removeFromParent(); }
	};

}
