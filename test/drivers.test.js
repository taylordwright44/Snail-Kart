// The drivers, as they're drawn: whole ( no holes, no cracks ), only fur or shell takes a colour, and in every mood in one piece with their hands on the wheel
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../node_modules/three/build/three.webgpu.js';
import { CHARACTERS } from '../src/game/characters.js';
import { heardLook, lookOf, readLooks } from '../src/game/looks.js';
import { HELM, createDriver } from '../src/render/drivers.js';

const meshes = ( d ) => { const l = []; d.root.traverse( ( o ) => o.isMesh && l.push( o ) ); return l; };
test( 'no cracks: every edge of theirs has a face on both its sides', () => { for ( const id of Object.keys( CHARACTERS ) ) for ( const { geometry: g, material: m } of meshes( createDriver( id ) ) ) {

	const P = g.attributes.position, n = g.index ? g.index.count : P.count, at = ( i ) => { const k = g.index ? g.index.getX( i ) : i; return [ P.getX( k ), P.getY( k ), P.getZ( k ) ].map( ( v ) => { assert.ok( Number.isFinite( v ) ); return Math.round( v * 2e4 ); } ).join(); }, edges = new Map(); void m;
	for ( let i = 0; i < n; i += 3 ) { const t = [ at( i ), at( i + 1 ), at( i + 2 ) ]; if ( new Set( t ).size < 3 ) continue; for ( let j = 0; j < 3; j ++ ) { const a = t[ j ], b = t[ ( j + 1 ) % 3 ], k = a < b ? `${ a }|${ b }` : `${ b }|${ a }`; edges.set( k, ( edges.get( k ) ?? 0 ) + ( a < b ? 1 : - 1 ) ); } }
	const open = [ ...edges ].filter( ( [ , q ] ) => q ).length; assert.equal( open, 0, `${ id }: ${ open } open edges` );

} } );
test( 'in every mood they stay in one piece, in the kart, the monkey\'s hands on the wheel', () => { for ( const id of Object.keys( CHARACTERS ) ) for ( const p of [ {}, { st: 1, s: 1, quick: 1 }, { st: - 1, quick: 1, g: false }, { boost: true, quick: 1 }, { joy: 1 }, { hurt: true } ] ) {

	const d = createDriver( id ); for ( let i = 0; i < 240; i ++ ) { if ( p.hurt && i % 60 === 0 ) d.hit(); d.update( { ...p, helm: ( p.st ?? 0 ) * 0.9 }, i % 40 ? 1 / 60 : 0.3 ); } d.root.updateMatrixWorld( true );
	const box = new THREE.Box3().setFromObject( d.root, true ); assert.ok( box.min.y > 0.2 && box.max.y < 2.5 && box.min.x > - 1 && box.max.x < 1 && box.min.z > - 1.3 && box.max.z < 1, `${ id } ${ JSON.stringify( [ p, box ] ) }` );
	if ( id === 'monkey' && ! p.joy ) { const wheel = new THREE.Vector3( ...CHARACTERS.monkey.helm ), hands = d.root.children.filter( ( o ) => o.isMesh ).filter( ( o, i ) => i % 2 ).map( ( o ) => o.localToWorld( new THREE.Vector3( 0, 0.36, 0 ) ).sub( wheel ).applyAxisAngle( new THREE.Vector3( 1, 0, 0 ), - HELM ) ); assert.equal( hands.length, 2 ); for ( const h of hands ) assert.ok( Math.abs( Math.hypot( h.x, h.y ) - 0.19 ) < 0.05 && Math.abs( h.z ) < 0.08, JSON.stringify( [ p, h ] ) ); }

} } );
test( 'what takes a colour: of the cat none of the first, but its coat the second; of the monkey each part one or the other', () => { const how = ( id, a, k = 0 ) => meshes( createDriver( id ) ).flatMap( ( { geometry: { attributes: { [ a ]: q } } } ) => ( q ? Array.from( { length: q.count }, ( _, i ) => q.array[ i * q.itemSize + k ] ) : [] ) ), cat = how( 'snailcat', 'dye' ), coat = how( 'snailcat', 'tone', 1 ), ape = how( 'monkey', 'dye' ), face = how( 'monkey', 'tone', 1 ), tone = how( 'monkey', 'tone' ); assert.ok( cat.every( ( v ) => v === 0 ) ); assert.ok( coat.includes( 0 ) && coat.some( ( v ) => v > 0.95 ) ); assert.ok( ape.every( ( v ) => v >= 0 && v <= 1 ) && ape.includes( 0 ) && ape.includes( 1 ) ); assert.ok( ape.every( ( v, i ) => Math.abs( face[ i ] - ( 1 - v ) * tone[ i ] ) < 1e-5 ) ); } );
test( 'looks: each character its own colours, an old save kept, and nothing odd let in from others', () => { const kept = { fur: '#34c759' }, l = readLooks( ( k ) => kept[ k ], 'monkey' ); assert.equal( l.dyes.monkey.fur, '#34c759' ); assert.equal( l.dyes.snailcat.fur, null ); assert.equal( l.stripe, null ); kept.dyes = { snailcat: { fur2: '#3a4152', fur: 'red' } }; kept.stripe = '#f7f7f2'; const m = readLooks( ( k ) => kept[ k ], 'monkey' ); assert.deepEqual( m.dyes, { snailcat: { fur: null, fur2: '#3a4152', fur3: null }, monkey: { fur: null, fur2: null, fur3: null } } ); assert.equal( lookOf( { ...m, character: 'snailcat', color: '#ff4d5e' } ).fur2, '#3a4152' ); assert.deepEqual( heardLook( { stripe: '"><b>', fur: 3, fur2: '#3a4152', fur3: 'x' } ), { color: undefined, stripe: null, fur: null, fur2: '#3a4152', fur3: null, character: undefined } ); assert.equal( heardLook( null ).fur, null ); } );
test( 'no creases in their heads: next to each other, two triangles lie nearly flat ( but for the foot of Snailcat\'s neck, out of sight in its body )', () => { for ( const id of [ 'snailcat', 'monkey' ] ) {

	const g = createDriver( id ).head.children.filter( ( o ) => o.isMesh ).map( ( o ) => o.geometry ).sort( ( a, b ) => ( b.index ?? b.attributes.position ).count - ( a.index ?? a.attributes.position ).count )[ 0 ].toNonIndexed(), P = g.attributes.position, key = ( i ) => [ P.getX( i ), P.getY( i ), P.getZ( i ) ].map( ( v ) => Math.round( v * 1e5 ) ).join(), at = ( i ) => new THREE.Vector3().fromBufferAttribute( P, i ), edges = new Map(); let worst = 0;
	for ( let i = 0; i < P.count; i += 3 ) { const n = new THREE.Triangle( at( i ), at( i + 1 ), at( i + 2 ) ).getNormal( new THREE.Vector3() ); for ( let k = 0; k < 3; k ++ ) { const e = [ key( i + k ), key( i + ( k + 1 ) % 3 ) ].sort().join( '/' ); if ( edges.has( e ) && at( i + k ).y > - 0.6 ) worst = Math.max( worst, n.angleTo( edges.get( e ) ) ); else edges.set( e, n ); } }
	assert.ok( worst < 0.75, `${ id }: ${ worst.toFixed( 2 ) } rad` );

} } );
