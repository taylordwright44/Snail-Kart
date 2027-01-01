// The big things to see by a track, or to go through: only to look at, never in the way (what's in the way is course.js's). A track says
// where ( sights: [ { kind, s, u?, len? } ] in tracks.js ).
//   totems, torches: one either side      vines: a gate of branches      head, ruin, falls: off at u      temple: straight on
//   from s, on m further, where the road turns off      tree: in the middle of the turn that goes round it ( round: m, once about ), its crown over it all; great: a mushroom there instead      snake: its coils round a loop      log: to drive through, from s, len
//   mouth: the way in through a monkey's      hall: columns and beams from s, len      glows: mushrooms along both edges from s, len, their light on it
//   bigtop: a tent to drive through, from s, len (fair-view.js)
//   smoker: the caterpillar with his hookah, off at u, his face to whoever's coming (caterpillar.js)
//   spotsOf( T )  → [ { kind, x, z, yaw, k, r, level? } ]     what stands on the ground, and how much room it needs     no graphics made
//   createSights( root, T, land )  → { update( camera position ) } or null
import * as THREE from 'three/webgpu';
import { attribute, color, max, mix, mx_noise_float, positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, uv, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BITS, KINDS } from './props.js';
import { mulberry32 } from './noise.js';
import { U, toon } from './shade.js';
import { createCaterpillar } from './caterpillar.js';

const { PI } = Math, SEEN = 420;
export const LOG = 12.5; // m: a hollow log's inside, from its middle
const TOWN = { saloon: [ 8.5, 1.35 ], store: [ 6, 1.35 ], tower: [ 5, 1.4 ] }; // (canyon-view.js: how much room, how big)
/** a park's: how much room each needs (park-view.js) */
export const PARK = { mill: 1, cottage: 6, ranger: 6, board: 2.5 };
const ROOM = { totem: 2.4, totem2: 2.4, head: 5, ruin: 6.5, falls: 19 };

export function spotsOf( T ) {

	const out = [], spot = ( kind, s, u, more = {} ) => { const [ x, , z ] = T.place( s, u, 0 ), o = T.at( s ), at = T.place( s - 22, 0, 0 ); void o; out.push( { kind, x, z, yaw: Math.atan2( at[ 0 ] - x, at[ 2 ] - z ), k: 1, r: ROOM[ kind ], ...more } ); };
	for ( const q of T.def.sights ?? [] ) {

		if ( q.kind === 'totems' ) for ( const d of [ - 1, 1 ] ) spot( d > 0 ? 'totem' : 'totem2', q.s, d * ( T.wall( q.s ) + 3.4 ), { k: 1.15 } );
		else if ( q.kind === 'head' ) spot( 'head', q.s, q.u, { k: 1.6 } ); else if ( q.kind === 'ruin' ) spot( 'ruin', q.s, q.u, { k: 1.4 } );
		else if ( q.kind === 'falls' ) { const [ x, , z ] = T.place( q.s, 0, 0 ); spot( 'falls', q.s, q.u, { k: 1.7 } ); const o = out.at( - 1 ); o.yaw = Math.atan2( x - o.x, z - o.z ); }
		else if ( TOWN[ q.kind ] ) { const [ x, , z ] = T.place( q.s - 6, 0, 0 ); spot( q.kind, q.s, q.u, { r: TOWN[ q.kind ][ 0 ], k: TOWN[ q.kind ][ 1 ] } ); const o = out.at( - 1 ); o.yaw = Math.atan2( x - o.x, z - o.z ); }
		else if ( q.kind === 'mill' ) { spot( 'mill', q.s, 0, { s: q.s, r: 1 } ); for ( const d of [ - 1, 1 ] ) for ( const a of [ - 5, 4 ] ) spot( 'clear', q.s + a, d * ( T.wall( q.s ) + 4 ), { r: 7 } ); }
		else if ( PARK[ q.kind ] ) { const [ x, , z ] = T.place( q.s - ( q.kind === 'cottage' ? 4 : 30 ), 0, 0 ); spot( q.kind, q.s, q.u, { r: PARK[ q.kind ], id: q.id } ); const o = out.at( - 1 ); o.yaw = Math.atan2( x - o.x, z - o.z ); if ( q.kind !== 'cottage' ) for ( const k of [ 7, 14, 22 ] ) spot( 'clear', q.s - k, q.u * ( 1 - k / 90 ), { r: 3 } ); }
		else if ( q.kind === 'arch' ) spot( 'arch', q.s, 0, { r: 1, s: q.s, half: T.wall( q.s ) } );
		else if ( q.kind === 'smoker' ) { const [ x, , z ] = T.place( q.s - 50, 0, 0 ); spot( 'smoker', q.s, q.u, { r: 7, top: T.at( q.s ).y + 2.4 } ); const o = out.at( - 1 ); o.yaw = Math.atan2( x - o.x, z - o.z ); for ( const k of [ 8, 16, 24 ] ) spot( 'clear', q.s - k, q.u * ( 1 - k / 50 ), { r: 3.5 } ); } // (and nothing in the way of the sight of him)
		else if ( q.kind === 'bigtop' ) for ( let a = - 4; a <= q.len + 4; a += 8 ) spot( 'clear', q.s + a, 0, { r: T.wall( q.s + a ) + 4.5 } );
		else if ( q.kind === 'log' ) for ( let a = 0; a <= q.len; a += 8 ) spot( 'log', q.s + a, 0, { r: LOG + 2.5 } ); // (nothing grows in it)
		else if ( q.kind === 'temple' ) { const o = T.at( q.s ), l = Math.hypot( o.f[ 0 ], o.f[ 2 ] ), x = o.x + o.f[ 0 ] / l * q.on, z = o.z + o.f[ 2 ] / l * q.on; out.push( { kind: 'temple', x, z, yaw: Math.atan2( o.x - x, o.z - z ), k: 1.7, r: 40, level: o.y - 3 } ); }
		else if ( q.kind === 'tree' || q.kind === 'great' ) { let x = 0, z = 0, n = 0; for ( let a = - q.round / 2; a < q.round / 2; a += 2 ) { const p = T.at( q.s + a ); x += p.x; z += p.z; n ++; } x /= n; z /= n; out.push( { kind: q.kind, x, z, yaw: 0, k: 1, r: q.kind === 'great' ? 30 : 34, level: 4, top: T.at( q.s + q.round / 2 ).y } ); }

	}
	return out;

}

const plain = ( g ) => { for ( const n of Object.keys( g.attributes ) ) if ( ! [ 'position', 'normal', 'color' ].includes( n ) ) g.deleteAttribute( n ); return g; };
const paint = ( g, c ) => { const p = plain( g.index ? g.toNonIndexed() : g ), n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
const box = ( w, h, d, x, y, z, c ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c );

export function createSights( root, T, land ) {

	const list = T.def.sights ?? []; if ( ! list.length ) return null;
	const M = new THREE.Matrix4(), at = {}, v = new THREE.Vector3(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3(), e = new THREE.Euler(), r = mulberry32( 61 ), seen = [], moves = [];
	const stone = toon( { rim: 0.25, colorNode: attribute( 'color', 'vec3' ) } ), both = toon( { rim: 0.2, side: THREE.DoubleSide, colorNode: attribute( 'color', 'vec3' ) } );
	/** x across (+: to the left), y up, z ahead, at ( s, u, h ) */
	const frame = ( s, u = 0, h = 0, k = 1 ) => { T.at( s, at ); return new THREE.Matrix4().makeBasis( new THREE.Vector3( ...at.r ).multiplyScalar( - k ), new THREE.Vector3( ...at.n ).multiplyScalar( k ), new THREE.Vector3( ...at.f ).multiplyScalar( k ) ).setPosition( ...T.place( s, u, h ) ); };
	const add = ( g, m, cast = true ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; g.computeBoundingSphere(); root.add( o ); seen.push( o ); return o; };
	const many = new Map(), put = ( kind, m ) => { if ( ! many.has( kind ) ) many.set( kind, [] ); many.get( kind ).push( m ); }, fires = [];
	const torch = ( m, k = 1 ) => { put( 'torch', m ); fires.push( new THREE.Matrix4().makeTranslation( v.set( 0, 4.35, 0 ).applyMatrix4( m ) ).scale( s3.setScalar( k ) ) ); };

	for ( const q of land.spots ) {

		const y = land.heightAt( q.x, q.z ), m = new THREE.Matrix4().compose( v.set( q.x, y - 0.4, q.z ), q0.setFromEuler( e.set( 0, q.yaw, 0 ) ), s3.setScalar( q.k ) );
		if ( q.kind === 'log' || q.kind === 'clear' || q.kind === 'arch' || TOWN[ q.kind ] || PARK[ q.kind ] ) continue; if ( q.kind === 'smoker' ) { const c = createCaterpillar( root, { part: BITS.part, x: q.x, y: q.top, z: q.z, yaw: q.yaw, ground: y } ); moves.push( ( _, p ) => { c.group.visible = Math.hypot( p.x - q.x, p.z - q.z ) < 260; if ( c.group.visible ) c.update( p ); } ); continue; } if ( q.kind === 'tree' ) tree( m, q.top - y ); else if ( q.kind === 'great' ) great( m, q.top - y ); else if ( q.kind === 'falls' ) falls( m ); else put( q.kind, m );
		if ( q.kind === 'temple' ) for ( const d of [ - 1, 1 ] ) torch( new THREE.Matrix4().copy( m ).multiply( M.makeTranslation( d * 4.6, 0, 20.5 ) ), 2.2 );

	}
	for ( const q of list ) ( { torches, vines, snake, log, mouth, hall, glows } )[ q.kind ]?.( q );

	// ---- water over a cliff
	function falls( m ) {

		put( 'cliff', m );
		const g = new THREE.PlaneGeometry( 5.4, 1, 6, 12 ), p = g.attributes.position; for ( let i = 0; i < p.count; i ++ ) { const t = 0.5 - p.getY( i ); p.setXYZ( i, p.getX( i ) * ( 1 + 0.35 * t ), 14.4 - 15.4 * t ** 1.6, 2.2 + 3.2 * Math.sqrt( t ) ); } g.computeVertexNormals();
		const streak = mx_noise_float( vec3( uv().x.mul( 8 ), uv().y.mul( 4 ).add( U.time.mul( 1.6 ) ), positionGeometry.y.mul( 0.05 ) ) );
		add( g.applyMatrix4( m ), toon( { rim: 0, side: THREE.DoubleSide, colorNode: mix( mix( color( 0x2fb8b0 ), color( 0x9fe9df ), smoothstep( - 0.1, 0, streak ) ), color( 0xffffff ), max( smoothstep( 0.2, 0.26, streak ), smoothstep( 0.1, 0.04, uv().y ) ) ) } ), false );

	}
	// ---- the great tree: roots, a trunk, boughs out over the road that winds round it, its crown over everything, vines down between
	function tree( m, top ) {

		const bark = [ 0x6d5233, 0x5f4629, 0x7a5c3a ], bits = [], Y = top + 20, tube = ( pts, R, c ) => { const path = new THREE.CatmullRomCurve3( pts.map( ( p ) => new THREE.Vector3( ...p ) ) ), g = new THREE.TubeGeometry( path, 14, 1, 9 ), p = g.attributes.position, mid = new THREE.Vector3(); for ( let i = 0; i <= 14; i ++ ) { path.getPointAt( i / 14, mid ); const w = R * ( 1 - 0.72 * i / 14 ); for ( let j = 0; j <= 9; j ++ ) { const k = i * 10 + j; v.fromBufferAttribute( p, k ).sub( mid ).multiplyScalar( w ).add( mid ).toArray( p.array, k * 3 ); } } g.computeVertexNormals(); bits.push( paint( g, c ) ); };
		const trunk = new THREE.CylinderGeometry( 8, 14, Y + 6, 22, 14, true ).translate( 0, Y / 2 - 3, 0 ), p = trunk.attributes.position; for ( let i = 0; i < p.count; i ++ ) { const x = p.getX( i ), z = p.getZ( i ), a = Math.atan2( x, z ), k = 1 + 0.09 * Math.sin( a * 7 + p.getY( i ) * 0.05 ) + 0.05 * Math.sin( a * 3 ); p.setXYZ( i, x * k, p.getY( i ), z * k ); } trunk.computeVertexNormals(); bits.push( paint( trunk, bark[ 0 ] ) );
		for ( let i = 0; i < 9; i ++ ) { const a = i * 0.698 + 0.2, c = Math.cos( a ), s = Math.sin( a ); tube( [ [ c * 7, 17, s * 7 ], [ c * 14, 8, s * 14 ], [ c * 22, 2.5, s * 22 ], [ c * 32, - 3, s * 32 ] ], 4.6, bark[ i % 3 ] ); tube( [ [ c * 5, Y - 14, s * 5 ], [ c * 20, Y - 2, s * 20 ], [ c * 42, Y + 4, s * 42 ], [ c * 60, Y + 8, s * 60 ] ], 4, bark[ ( i + 1 ) % 3 ] ); }
		const crown = [ [ 0, 22, 0, 36 ], ...Array.from( { length: 9 }, ( _, i ) => [ Math.cos( i * 0.698 + 0.2 ) * 50, 9 + 4 * ( i % 3 ), Math.sin( i * 0.698 + 0.2 ) * 50, 23 + 3 * ( i % 2 ) ] ), ...[ 0, 1, 2, 3, 4 ].map( ( i ) => [ Math.cos( i * 1.257 ) * 26, 17, Math.sin( i * 1.257 ) * 26, 25 ] ) ];
		crown.forEach( ( [ x, h, z, R ], i ) => bits.push( paint( BITS.lump( 2, 3 + i, 3 ).scale( R / 2, R * 0.2, R / 2 ).translate( x, Y + h, z ), [ 0x2f8a34, 0x4aa53a, 0x3a9638 ][ i % 3 ] ) ) );
		for ( let i = 0; i < 30; i ++ ) { const a = i * 2.4, R = 18 + ( i * 7.3 ) % 28; bits.push( ...BITS.vine( Math.cos( a ) * R, Y + 5, Math.sin( a ) * R, 12 + 22 * r(), 4, i ).map( plain ) ); }
		// (and hanging all about the climb, outside it, but where the road goes in or out)
		const X = m.elements[ 12 ], Z = m.elements[ 14 ]; for ( let i = 0; i < 26; i ++ ) { const a = i * 0.2417, R = 90 + 9 * ( i % 3 ), x = Math.cos( a ) * R, z = Math.sin( a ) * R, h = top * ( 0.45 + 0.75 * ( ( i * 0.618 ) % 1 ) ) + 8; if ( land.clear( X + x, Z + z ) < 11 || land.spots.some( ( o ) => o.kind === 'temple' && Math.hypot( o.x - X - x, o.z - Z - z ) < 62 ) ) continue; bits.push( paint( BITS.lump( 2, 40 + i, 2 ).scale( 5.5, 2.2, 5.5 ).translate( x, h, z ), [ 0x2f8a34, 0x4aa53a, 0x3a9638 ][ i % 3 ] ) ); tube( [ [ x * 0.98, h, z * 0.98 ], [ x * 0.92, h + 0.4 * ( Y - h ), z * 0.92 ], [ x * 0.6, Y + 6, z * 0.6 ] ].reverse(), 2.6, bark[ i % 3 ] ); for ( const d of [ - 5, 0, 6 ] ) bits.push( ...BITS.vine( x + d, h - 1, z - d * 0.6, 9 + 7 * r(), 3, i ).map( plain ) ); }
		add( mergeGeometries( bits ).applyMatrix4( m ), stone );

	}
	// ---- the greatest mushroom of all, that a road winds up round: its cap out over all of it, lit from under
	function great( m, top ) {

		const bits = [], R = 100, Y = top + 14, own = ( g, c, k ) => bits.push( BITS.part( g, c, k ) ), stalk = new THREE.CylinderGeometry( 13, 23, Y + 8, 30, 12, true ).translate( 0, Y / 2 - 2, 0 ), p = stalk.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) { const x = p.getX( i ), z = p.getZ( i ), k = 1 + 0.05 * Math.sin( Math.atan2( x, z ) * 9 ); p.setXYZ( i, x * k, p.getY( i ), z * k ); } stalk.computeVertexNormals(); own( stalk, 0xc9b4d6, 0 );
		own( new THREE.SphereGeometry( R, 44, 14, 0, PI * 2, 0, PI / 2 ).scale( 1, 0.5, 1 ).translate( 0, Y, 0 ), 0x000000, 1 ); own( new THREE.ConeGeometry( R - 0.4, 9, 44, 1, true ).rotateX( PI ).translate( 0, Y + 4.4, 0 ), 0x000000, 0.55 );
		for ( let i = 0; i < 56; i ++ ) own( new THREE.BoxGeometry( 0.9, 5, 84 ).translate( 0, Y + 0.6, 55 ).rotateY( i * PI / 28 ), 0x000000, i % 2 ? 1 : 1.7 );
		own( new THREE.ConeGeometry( 24, 10, 30, 1, true ).translate( 0, Y - 14, 0 ), 0xf0dff2, 0 );
		for ( const [ a, t, k ] of [ [ 0, 0.12, 13 ], ...[ 0, 1, 2, 3, 4, 5 ].map( ( i ) => [ i * 1.047, 0.68, 10 ] ), ...Array.from( { length: 11 }, ( _, i ) => [ i * 0.571 + 0.2, 1.18, 7 ] ) ] ) own( new THREE.SphereGeometry( k, 16, 8 ).scale( 1, 0.22, 1 ).rotateX( Math.atan( 0.5 * Math.tan( t ) ) ).translate( 0, Y + Math.cos( t ) * R * 0.5, Math.sin( t ) * R ).rotateY( a ), 0xfff2fb, 0 );
		// (a stair of shelves up the stalk, that glow)
		for ( let i = 0; i < 14; i ++ ) { const a = i * 1.35, h = 2 + i * ( Y - 14 ) / 14; own( new THREE.CylinderGeometry( 7, 5, 1.2, 18 ).translate( 0, h, 22 - 9 * h / Y ).rotateY( a ), 0x000000, 1.5 ); }
		const c = mix( attribute( 'color', 'vec3' ), mix( color( 0xff3f9a ), color( 0xffa24a ), smoothstep( - 3, - 12, positionGeometry.y.sub( Y ) ) ), attribute( 'own', 'float' ) ), mat = toon( { rim: 0.35, side: THREE.DoubleSide, colorNode: c } ); mat.emissiveNode = mat.emissiveNode.add( c.mul( 0.42 ) );
		const o = add( mergeGeometries( bits ), mat ); o.applyMatrix4( m ); o.userData.big = true;

	}
	// ---- mushrooms growing out along a road's edges, to light the way
	function glows( q ) {

		const bits = [], n = Math.round( q.len / 7 ), C = [ 0x18e0d0, 0xff4fb4, 0xffa02e, 0x9a62ff ];
		for ( let i = 0; i <= n; i ++ ) for ( const d of [ - 1, 1 ] ) { const s = q.s + q.len * i / n + d, k = 0.9 + 0.8 * r(), c = C[ Math.floor( r() * 4 ) ], M2 = frame( s, d * ( T.wall( s ) + 1.3 ), - 1.6, k ), own = ( g, x ) => bits.push( paint( g, x ).applyMatrix4( M2 ) );
			own( new THREE.CylinderGeometry( 0.2, 0.32, 3, 7 ).translate( 0, 1.2, 0 ), 0xe9d8ee ); own( new THREE.SphereGeometry( 1.15, 14, 7, 0, PI * 2, 0, PI / 2 ).scale( 1, 0.75, 1 ).translate( 0, 2.6, 0 ), c ); own( new THREE.ConeGeometry( 1.15, 0.3, 14, 1 ).rotateX( PI ).translate( 0, 2.48, 0 ), c ); own( new THREE.SphereGeometry( 0.3, 7, 5 ).scale( 1, 0.4, 1 ).translate( 0, 3.45, 0 ), 0xfff6ff ); }
		const c = attribute( 'color', 'vec3' ), mat = toon( { rim: 0.3, colorNode: c } ); mat.emissiveNode = mat.emissiveNode.add( c.mul( 0.6 ) ); add( mergeGeometries( bits ), mat );

	}
	function torches( q ) { for ( const d of [ - 1, 1 ] ) torch( frame( q.s, d * ( T.wall( q.s ) + 0.3 ), - 0.6 ) ); }
	// ---- a gate of two old trunks grown together over the road, vines hanging from it (well over anyone's head)
	function vines( q ) {

		const w = T.wall( q.s ) + 2.6, H = 12, bits = [], arc = new THREE.CatmullRomCurve3( [ [ - w - 1, - 3 ], [ - w, 3 ], [ - w * 0.86, 8.4 ], [ - w * 0.45, H - 0.8 ], [ 0, H ], [ w * 0.45, H - 0.6 ], [ w * 0.88, 8 ], [ w, 3 ], [ w + 1, - 3 ] ].map( ( [ x, y ], i ) => new THREE.Vector3( x, y, 0.8 * Math.sin( i * 2.1 ) ) ) );
		bits.push( paint( new THREE.TubeGeometry( arc, 40, 0.85, 8 ), 0x6d5233 ) ); for ( const d of [ - 1, 1 ] ) bits.push( paint( new THREE.ConeGeometry( 2.4, 4, 7 ).translate( d * w, 0.6, 0 ), 0x5f4629 ) );
		for ( let i = 0; i < 11; i ++ ) { const p = arc.getPoint( 0.2 + 0.06 * i ); bits.push( ...BITS.vine( p.x, p.y - 0.5, p.z, 1.4 + 2.4 * r(), 1.5, i ).map( plain ) ); }
		for ( const [ t, R ] of [ [ 0.24, 2.2 ], [ 0.38, 2.6 ], [ 0.5, 2.9 ], [ 0.63, 2.5 ], [ 0.77, 2.1 ] ] ) { const p = arc.getPoint( t ); bits.push( paint( BITS.lump( R, 3 + Math.round( t * 9 ) ).scale( 1.2, 0.5, 1 ).translate( p.x, p.y + 1, p.z ), [ 0x2f8a34, 0x4aa53a ][ Math.round( t * 10 ) % 2 ] ) ); }
		add( mergeGeometries( bits ).applyMatrix4( frame( q.s ) ), stone );

	}
	// ---- a snake wound round a loop: its head by the way in, looking at whoever comes; the road goes through its coils
	function snake( q ) {

		const W = 9.7, H = 8.6, long = 168, turns = 4, P = [ [ - 17, 16, 7.2 ], [ - 11, 16.5, 7 ], [ - 5, 15, 3.4 ] ].map( ( [ s, u, h ] ) => T.place( q.s + s, u, h ) ); // (on the right: the loop comes down on the left)
		for ( let i = 0; i <= 64; i ++ ) { const t = i / 64, a = t * turns * PI * 2; P.push( T.place( q.s + 4 + t * long, W * Math.cos( a ) * ( i < 2 ? 1.25 : 1 ), 3 + H * Math.sin( a ) ) ); }
		const path = new THREE.CatmullRomCurve3( P.map( ( p ) => new THREE.Vector3( ...p ) ) ), N = 420, K = 12, g = new THREE.TubeGeometry( path, N, 1, K ), p = g.attributes.position, col = new Float32Array( p.count * 3 ), c = new THREE.Color(), mid = new THREE.Vector3();
		for ( let i = 0; i <= N; i ++ ) { path.getPointAt( i / N, mid ); const t = i / N, R = 1.35 * Math.min( 1, 0.72 + t * 9 ) * Math.min( 1, ( 1 - t ) * 7 + 0.05 ); for ( let j = 0; j <= K; j ++ ) { const k = i * ( K + 1 ) + j; v.fromBufferAttribute( p, k ).sub( mid ).multiplyScalar( R ).add( mid ).toArray( p.array, k * 3 ); const dia = Math.abs( ( i % 14 ) / 7 - 1 ) + Math.abs( ( j % 6 ) / 3 - 1 ); c.set( dia < 0.62 ? 0xffd23f : dia < 0.95 ? 0x1d5b3a : 0x37b04c ).toArray( col, k * 3 ); } }
		g.setAttribute( 'color', new THREE.BufferAttribute( col, 3 ) ); g.computeVertexNormals(); add( g, stone );
		const ball = ( R, x, y, z, k, a = 1, b = 1, d = 1 ) => paint( new THREE.SphereGeometry( R, 16, 12 ).scale( a, b, d ).translate( x, y, z ), k );
		const head = mergeGeometries( [ ball( 1.9, 0, 0, 0.2, 0x37b04c, 1.1, 0.72, 1.35 ), ball( 1.35, 0, - 0.1, 2, 0x37b04c, 1.15, 0.6, 1.2 ), ball( 1.5, 0, - 0.62, 1.4, 0xf2e6a0, 1.05, 0.42, 1.45 ), ball( 0.9, 0, 0.95, - 0.4, 0xffd23f, 1, 0.4, 1.3 ), box( 0.16, 0.08, 1.8, 0, - 0.35, 4, 0xe8362f ), ...[ - 1, 1 ].flatMap( ( d ) => [ ball( 0.62, d * 1.15, 0.85, 1, 0x37b04c ), ball( 0.5, d * 1.25, 0.95, 1.3, 0xfff2c0 ), ball( 0.26, d * 1.3, 0.97, 1.68, 0x14213d, 0.45, 1.3, 0.6 ), ball( 0.12, d * 0.4, 0.3, 3.45, 0x1d5b3a ), paint( new THREE.ConeGeometry( 0.17, 0.95, 7 ).rotateX( PI ).translate( d * 0.7, - 0.9, 3 ), 0xffffff ), box( 0.1, 0.07, 0.7, d * 0.2, - 0.35, 5.1, 0xe8362f ) ] ) ] );
		const o = add( head, stone ), h = new THREE.Vector3( ...P[ 0 ] ), to = new THREE.Vector3( ...T.place( q.s - 60, 0, 1 ) ); o.position.copy( h ); o.lookAt( to ); o.scale.setScalar( 1.25 ); moves.push( ( t ) => { o.position.set( h.x, h.y + 0.35 * Math.sin( t * 1.4 ), h.z ); } );

	}
	// ---- a hollow log: bark without, old wood within, knot holes to the light, and mushrooms that glow
	function log( q ) {

		const N = Math.ceil( q.len / 2.5 ), K = 36, skin = ( R, c0, c1, flip ) => {

			const P = [], C = [], H = [], I = [], a = new THREE.Color( c0 ), b = new THREE.Color( c1 ), c = new THREE.Color();
			for ( let i = 0; i <= N; i ++ ) { const s = q.s + q.len * i / N, o = T.at( s ), l = Math.hypot( o.f[ 0 ], o.f[ 2 ] ), x = [ - o.f[ 2 ] / l, 0, o.f[ 0 ] / l ]; for ( let j = 0; j <= K; j ++ ) { const t = j / K * PI * 2, w = R * ( 1 + 0.035 * Math.sin( t * 5 ) + 0.02 * Math.sin( t * 11 + s * 0.05 ) ); P.push( o.x + x[ 0 ] * w * Math.cos( t ), o.y + w * Math.sin( t ), o.z + x[ 2 ] * w * Math.cos( t ) ); c.copy( a ).lerp( b, ( Math.floor( j * 7.3 ) % 3 ) / 2 * 0.8 + 0.1 * Math.sin( s * 0.3 + j ) ).toArray( C, C.length ); H.push( open( i, j ) ); if ( i && j ) { const k = i * ( K + 1 ) + j, z = [ k - K - 2, k - 1, k - K - 1, k - 1, k, k - K - 1 ]; I.push( ...( flip ? z.reverse() : z ) ); } } }
			const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'color', new THREE.Float32BufferAttribute( C, 3 ) ); g.setAttribute( 'hole', new THREE.Float32BufferAttribute( H, 1 ) ); g.setIndex( I ); g.computeVertexNormals(); return g;

		};
		const knots = Array.from( { length: 9 }, ( _, i ) => [ 6 + i * ( N - 12 ) / 8, i % 2 ? 5 + 5 * r() : 13 - 5 * r() ] ), open = ( i, j ) => Math.min( 3, ...knots.map( ( [ a, b ] ) => Math.hypot( ( i - a ) / 2.3, ( j - b ) / 2.6 ) ) ); // (under 1: a hole)
		const hole = attribute( 'hole', 'float' ), ringed = mix( attribute( 'color', 'vec3' ), color( 0x3a2815 ), step( hole, 1.28 ) ), cut = { side: THREE.DoubleSide, colorNode: ringed, alphaTest: 0.5 }, wood = toon( { rim: 0, ...cut } ), bark = toon( { rim: 0.2, ...cut } ); wood.opacityNode = bark.opacityNode = step( 1, hole ); wood.emissiveNode = wood.emissiveNode.add( wood.colorNode.mul( 0.34 ) );
		add( skin( LOG, 0xb98a52, 0x8a5f34, false ), wood, false ); add( skin( LOG + 1.1, 0x6d5233, 0x4f3a22, true ), bark, false );
		for ( const end of [ q.s, q.s + q.len ] ) { const g = new THREE.RingGeometry( LOG * 0.985, LOG + 1.2, 40, 3 ), o = T.at( end ); const m = add( paint( g, 0xe2b878 ), both, false ); m.position.set( o.x, o.y, o.z ); m.rotation.y = Math.atan2( o.f[ 0 ], o.f[ 2 ] ); }
		const glow = toon( { rim: 0.4, colorNode: attribute( 'color', 'vec3' ) } ); glow.emissiveNode = glow.emissiveNode.add( glow.colorNode.mul( 0.75 ) ); const bits = [];
		for ( let i = 0; i < 46; i ++ ) { const s = q.s + 5 + ( q.len - 10 ) * i / 45, a = r() * PI * 2, k = 1.3 + 1.5 * r(), o = T.at( s ), l = Math.hypot( o.f[ 0 ], o.f[ 2 ] ), n = new THREE.Vector3( - o.f[ 2 ] / l * Math.cos( a ), Math.sin( a ), o.f[ 0 ] / l * Math.cos( a ) ), c = [ 0x3fe0ff, 0xff8a2b, 0xb7ff5a, 0xff6fd0 ][ i % 4 ], m = new THREE.Matrix4().compose( v.set( o.x, o.y, o.z ).addScaledVector( n, LOG + 0.5 ), q0.setFromUnitVectors( THREE.Object3D.DEFAULT_UP, n.negate() ), s3.setScalar( k ) ); bits.push( ...[ paint( new THREE.CylinderGeometry( 0.13, 0.2, 0.9, 7 ).translate( 0, 0.4, 0 ), 0xfff3d6 ), paint( new THREE.SphereGeometry( 0.65, 12, 6, 0, PI * 2, 0, PI / 2 ).scale( 1, 0.75, 1 ).translate( 0, 0.8, 0 ), c ) ].map( ( g ) => g.applyMatrix4( m ) ) ); }
		add( mergeGeometries( bits ), glow, false );

	}
	// ---- in by the monkey's mouth
	function mouth( q ) {

		const w = T.wall( q.s ) + 0.5, H = 12.5, S = 0x9aa184, D = 0x6f785e, P = 0xb9bd9c, bits = [];
		for ( const d of [ - 1, 1 ] ) { bits.push( box( 7, H + 5, 7, d * ( w + 3.5 ), H / 2 - 2.5, 0, S ), box( 8, 1.4, 8, d * ( w + 3.5 ), H * 0.45, 0, D ), box( 8, 1.2, 8, d * ( w + 3.5 ), 0.2, 0, P ) ); for ( let i = 0; i < 2; i ++ ) bits.push( paint( new THREE.ConeGeometry( 0.95, 3.2 - i, 5 ).rotateX( PI ).translate( d * ( w - 1.6 - i * 2.8 ), H - 1.6 + i * 0.5, - 2.6 ), 0xfff3d6 ) ); bits.push( ...BITS.vine( d * ( w + 1 ), H + 2, - 4.3, 6, 1.8, d + 1 ).map( plain ), ...BITS.vine( d * ( w + 5 ), H + 1, - 4.3, 8, 1.8, 1 ).map( plain ) ); }
		bits.push( box( w * 2 + 14, 5, 7.6, 0, H + 2.5, 0, S ), box( w * 2 + 16, 1.2, 8.8, 0, H + 5.3, 0, P ), box( w * 2, 0.8, 7.7, 0, H + 0.2, 0, 0xb5372c ) );
		bits.push( ...BITS.monkey( 0x8b9377, 0xd2d3b0, true ).map( ( g ) => plain( g ).scale( 9.5, 8.5, 7 ).rotateY( PI ).translate( 0, H + 9.6, - 1 ) ) );
		bits.push( ...[ [ - 10, 6 ], [ 9, 4 ], [ 3, 3 ], [ - 4, 8 ] ].map( ( [ x, s ] ) => paint( BITS.lump( 2.2, s, 1 ).scale( 1.3, 0.45, 1 ).translate( x, H + 6, - 2.6 ), 0x5f9e38 ) ) );
		add( mergeGeometries( bits ).applyMatrix4( frame( q.s ) ), stone );
		for ( const d of [ - 1, 1 ] ) torch( frame( q.s - 7, d * ( w + 0.6 ), - 0.5 ), 1.5 );

	}
	function hall( q ) {

		for ( let a = 10, i = 0; a < q.len; a += 13, i ++ ) {

			const s = q.s + a, w = T.wall( s ) + 2.2; for ( const d of [ - 1, 1 ] ) if ( i % 2 ) torch( frame( s, d * ( w - 1.6 ), - 0.4 ), 1.1 ); else put( i % 4 === 2 && d > 0 ? 'stump' : 'column', frame( s, d * w, - 0.8, 1.7 ) );
			if ( i % 4 === 0 ) add( mergeGeometries( [ box( w * 2 + 5, 1.5, 2.6, 0, 11, 0, 0xb9bd9c ), box( w * 2 + 3, 0.7, 2.2, 0, 9.9, 0, 0x8b9377 ), ...[ - 0.7, - 0.35, 0.1, 0.5, 0.8 ].flatMap( ( x, k ) => BITS.vine( x * w, 10.3, k % 2 ? 1.4 : - 1.4, 2 + r() * 1.6, 1.5, k ).map( plain ) ) ] ).applyMatrix4( frame( s ) ), stone );

		}

	}
	// ---- those there are several of
	for ( const [ kind, l ] of many ) { const g = plain( mergeGeometries( KINDS[ kind ]() ) ), m = new THREE.InstancedMesh( g, stone, l.length ); l.forEach( ( k, i ) => m.setMatrixAt( i, k ) ); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); root.add( m ); }
	if ( fires.length ) {

		const fire = new THREE.MeshBasicNodeMaterial(), lick = positionGeometry.y.mul( 0.16 ); fire.colorNode = attribute( 'color', 'vec3' ).mul( 1.15 ); fire.positionNode = positionLocal.add( vec3( sin( U.time.mul( 9 ).add( positionWorld.x ) ).mul( lick ), sin( U.time.mul( 13 ).add( positionWorld.z ) ).mul( lick ), sin( U.time.mul( 7 ) ).mul( lick ) ) );
		const g = mergeGeometries( [ paint( new THREE.SphereGeometry( 0.5, 8, 6 ).translate( 0, 0.4, 0 ), 0xff7a1f ), paint( new THREE.ConeGeometry( 0.44, 1.5, 8 ).translate( 0, 1.3, 0 ), 0xff7a1f ), paint( new THREE.ConeGeometry( 0.56, 0.9, 8, 1, true ).translate( 0, 0.85, 0 ), 0xffd23f ) ] ), m = new THREE.InstancedMesh( g, fire, fires.length );
		fires.forEach( ( k, i ) => m.setMatrixAt( i, k ) ); m.computeBoundingSphere(); root.add( m );

	}
	return { update( p ) { const t = U.time.value; for ( const f of moves ) f( t, p ); for ( const o of seen ) { const b = o.geometry.boundingSphere; o.visible = v.copy( b.center ).applyMatrix4( o.matrixWorld ).distanceTo( p ) - b.radius < SEEN; } } };

}
