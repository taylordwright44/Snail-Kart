// Coins, boxes, and what's thrown: each machine works it out for itself, only the one that's hit says so
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTrack } from '../src/game/tracks.js';
import { createRoute } from '../src/game/route.js';
import { createItems, pick, ITEMS, BOX_BACK, COIN_BACK, SLOTS } from '../src/game/items.js';
import { newKart, COINS } from '../src/game/kart.js';
import { mulberry32 } from '../src/render/noise.js';
const T = getTrack( 0 ), R = createRoute( [ T, T ] ), DT = 1 / 60;
// (two machines, one kart each, a wire between them that takes a while)
const two = ( lag = 0.08 ) => {

	let now = 0; const wire = [], M = [ 0, 1 ].map( ( i ) => { const m = { said: [], who: { id: i ? 'b' : 'a', k: newKart( 0 ), place: i + 1, of: 2 } }; m.W = createItems( { rand: mulberry32( 3 + i ), tell: ( q ) => wire.push( { to: 1 - i, at: now + lag, q: JSON.parse( JSON.stringify( q ) ) } ), said: ( what, who, x, by ) => m.said.push( [ what, who?.id ?? null, x?.kind ?? x, by ] ) } ); m.W.start( R ); return m; } );
	const all = () => M.map( ( { who: { id, k } } ) => ( { id, d: k.d, u: k.u, h: k.h, star: k.star } ) );
	return { M, all, run( s, each = () => {} ) { for ( let t = 0; t < s; t += DT ) { now += DT; for ( let i = wire.length - 1; i >= 0; i -- ) if ( wire[ i ].at <= now ) { const [ w ] = wire.splice( i, 1 ); M[ w.to ].W.hear( w.q, lag ); } for ( const m of M ) m.W.step( DT, [ m.who ], all() ); each(); } } };

};
const give = ( m, id ) => { m.who.k.items = [ { id, wait: 0, uses: ITEMS[ id ].uses ?? 1 } ]; };
test( 'a shell thrown at the one ahead: they spin, the thrower hears of it, and it is gone from both', () => {

	const { M: [ a, b ], all, run } = two(); a.who.k.d = 20; b.who.k.d = 50; b.who.k.coins = 6; give( a, 'shell' ); a.W.use( a.who, all() ); assert.equal( a.who.k.items.length, 0 ); run( 1.2 );
	assert.ok( b.who.k.dizzy && b.who.k.coins === 3 && ! a.who.k.dizzy ); assert.equal( a.W.things.length + b.W.things.length, 0 ); assert.deepEqual( a.said.find( ( q ) => q[ 0 ] === 'broke' ), [ 'broke', null, 'shell', 'b' ] ); assert.equal( b.said.filter( ( q ) => q[ 0 ] === 'hit' ).length, 1 );

} );
test( 'a homing one finds them across the road; a bubble takes it', () => {

	for ( const bubble of [ 0, 5 ] ) { const { M: [ a, b ], all, run } = two(); Object.assign( a.who.k, { d: 20, u: - 6 } ); Object.assign( b.who.k, { d: 90, u: 6, bubble } ); give( a, 'seeker' ); a.W.use( a.who, all() ); run( 3 ); assert.equal( !! b.who.k.hurt, ! bubble ); assert.equal( b.who.k.bubble, 0 ); assert.equal( b.W.things.length, 0 ); }

} );
test( 'dropped behind: it lies there for whoever comes, not for the one who dropped it as they go', () => {

	const { M: [ a, b ], all, run } = two(); a.who.k.d = 60; b.who.k.d = 20; give( a, 'banana' ); a.W.use( a.who, all() ); run( 1, () => { a.who.k.d += 25 * DT; } ); assert.ok( ! a.who.k.dizzy ); assert.ok( b.W.things.length === 1 && b.W.things[ 0 ].d < 60 );
	run( 2, () => { b.who.k.d += 25 * DT; } ); assert.ok( b.who.k.hurt === 'banana' ); assert.equal( a.W.things.length, 0 );
	const s = two(), [ c, d ] = s.M; c.who.k.d = 60; d.who.k.d = 20; give( c, 'slime' ); c.W.use( c.who, s.all() ); c.who.k.d = 200; s.run( 2, () => { d.who.k.d += 25 * DT; } ); assert.ok( d.who.k.slime > 0 && ! d.who.k.dizzy );

} );
test( 'gold: whoever they touch', () => { const { M: [ a, b ], all, run } = two(); a.who.k.d = 20; b.who.k.d = 21; give( a, 'star' ); a.W.use( a.who, all() ); run( 0.1 ); assert.ok( a.who.k.star > 6 && b.who.k.hurt === 'star' && ! a.who.k.hurt ); } );
test( 'coins and boxes: taken, gone, back again; no more than there may be; two things at a time, and not at once', () => {

	const { M: [ a, b ], all, run } = two(), c = T.coins[ 0 ], x = T.boxes[ 0 ]; b.who.k.d = 900; Object.assign( a.who.k, { d: c.s, u: c.u, h: c.h - 0.8 } ); run( DT ); const had = a.who.k.coins; assert.ok( had >= 1 ); run( 1 ); assert.equal( a.who.k.coins, had ); assert.ok( b.W.gone( T ).coins[ 0 ] > 0, 'gone for the other as well' ); a.who.k.d = 1500; run( COIN_BACK + 0.1 ); assert.equal( a.W.gone( T ).coins[ 0 ], 0 );
	a.who.k.coins = COINS; Object.assign( a.who.k, { d: c.s } ); run( DT ); assert.equal( a.who.k.coins, COINS );
	const at = () => { Object.assign( a.who.k, { d: x.s, u: x.u, h: x.h - 1 } ); run( DT ); a.who.k.d = 1500; }; at(); const [ it ] = a.who.k.items; assert.ok( ITEMS[ it.id ] && it.wait > 0.5 ); assert.equal( a.W.use( a.who, all() ), null, 'not yet' );
	for ( let n = 0; n < 3; n ++ ) { run( BOX_BACK + 0.2 ); at(); } assert.equal( a.who.k.items.length, SLOTS ); assert.equal( a.who.k.items[ 0 ], it ); const next = a.who.k.items[ 1 ]; run( 1.2 ); assert.ok( a.W.swap( a.who ) && a.who.k.items[ 0 ] === next ); a.W.swap( a.who ); assert.equal( a.W.use( a.who, all() ), it.id );

} );
test( 'every coin and box in the way is picked up, on every lap, through portals too', () => {

	const B = getTrack( 3 ), S = createRoute( [ T, B, T ] ), who = { id: 'a', k: newKart( 0 ), place: 1, of: 1 }, W = createItems( { rand: mulberry32( 1 ) } );
	for ( const { T: on, from } of S.legs ) { for ( const key of [ 'coins', 'boxes' ] ) for ( const [ i, c ] of on[ key ].entries() ) { W.start( S ); Object.assign( who.k, { d: from + c.s, u: c.u + 1.6, h: Math.max( 0, c.h - 1 ), items: [], coins: 0 } ); W.step( DT, [ who ], [ { id: 'a', d: who.k.d, u: who.k.u, h: who.k.h } ] ); assert.ok( W.gone( on )[ key ][ i ] > 0, `${ on.name } ${ key } ${ c.s }` ); if ( key === 'boxes' ) assert.ok( who.k.items.length >= 1 ); } }

} );
test( 'whoever is last gets what brings them on; the first, what guards them; salt only when it may', () => {

	const n = ( place, salt ) => { const r = mulberry32( 9 ), c = {}; for ( let i = 0; i < 4000; i ++ ) { const id = pick( place, 8, r, salt ); c[ id ] = ( c[ id ] ?? 0 ) + 1; } return ( ...l ) => l.reduce( ( t, id ) => t + ( c[ id ] ?? 0 ), 0 ) / 4000; }, first = n( 1 ), last = n( 8 ), fast = [ 'dash', 'dash3', 'star' ], guard = [ 'banana', 'slime', 'decoy', 'bubble' ];
	assert.ok( first( ...guard ) > 0.8 && first( ...fast ) < 0.06 && ! first( 'star', 'seeker', 'salt' ) ); assert.ok( last( ...fast ) > 0.65 && last( ...guard ) < 0.06 && last( 'salt' ) > 0.05 ); assert.equal( n( 8, false )( 'salt' ), 0 ); assert.ok( n( 4 )( 'shell', 'seeker' ) > 0.25 );

} );
test( 'a salt missile: over everyone to the leader, who is told of it; it tells on whoever is by them too', () => {

	const { M: [ a, b ], all, run } = two(); a.who.k.d = 20; b.who.k.d = 420; b.who.k.coins = 40; give( a, 'salt' ); a.W.use( a.who, all() ); run( 0.4 ); const w = b.W.threat( b.who ); assert.ok( w.kind === 'salt' && w.m > 200 && ! a.W.threat( a.who ) );
	let hit = false; run( 7, () => { hit ||= b.who.k.hurt === 'salt'; b.who.k.dizzy = Math.max( 0, b.who.k.dizzy - DT ); } ); assert.ok( hit && b.who.k.coins === 28 && ! a.who.k.hurt ); assert.equal( a.W.things.length + b.W.things.length, 0 );
	const s = two(), [ c, d ] = s.M; c.who.k.d = 100; d.who.k.d = 96; const far = { id: 'x', kind: 'salt', by: 'z', d: 60, u: 0, h: 5, vd: 70, at: 'a' }; for ( const m of [ c, d ] ) m.W.hear( { k: 'use', q: far } ); s.run( 2 ); assert.ok( c.who.k.hurt === 'salt' && d.who.k.hurt === 'salt' );

} );
test( 'what is dropped behind stops what is coming: a banana a shell, a decoy even salt', () => {

	for ( const [ sent, left, ok ] of [ [ 'shell', 'banana', true ], [ 'seeker', 'banana', true ], [ 'seeker', 'decoy', true ], [ 'salt', 'decoy', true ], [ 'salt', 'banana', false ] ] ) {

		const { M: [ a, b ], all, run } = two(); a.who.k.d = 20; b.who.k.d = 120; give( a, sent ); a.W.use( a.who, all() ); run( 0.5 ); assert.equal( b.W.threat( b.who )?.kind, sent ); give( b, left ); b.W.use( b.who, all(), true ); run( 4 );
		assert.equal( ! b.who.k.hurt, ok, `${ left } for ${ sent }` ); assert.equal( b.said.some( ( q ) => q[ 0 ] === 'blocked' ), ok ); if ( ok ) assert.equal( a.W.things.length + b.W.things.length, 0 );

	}

} );
test( 'nonsense from the others does nothing', () => { const { M: [ a ] } = two(); for ( const m of [ null, {}, { k: 'use' }, { k: 'use', q: { kind: 'shell', id: 'x', d: 'no' } }, { k: 'use', q: { kind: 'rocket', id: 'x', d: 1, u: 1, h: 1 } }, { k: 'gone', id: 9 }, { k: 'use', q: { kind: 'constructor', id: 'x', d: 1, u: 1, h: 1 } } ] ) a.W.hear( m, 0 ); assert.equal( a.W.things.length, 0 ); for ( let i = 0; i < 300; i ++ ) a.W.hear( { k: 'use', q: { kind: 'shell', id: `s${ i }`, d: i % 2 ? 1e300 : i, u: 9, h: 1, vd: 1e99 } }, 1e9 ); assert.ok( a.W.things.length <= 60 ); a.W.step( DT, [ a.who ], [] ); } );
