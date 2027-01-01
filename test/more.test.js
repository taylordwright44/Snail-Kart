// The sea, the air, hoops, slipstreams, and the start
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { SKY } from '../src/game/track.js';
import { newKart, stepKart, createDriver, draft, bump, speedAlong, speedOver, lapOf, DT, TOP, TOW } from '../src/game/kart.js';
import { clock } from '../src/game/course.js';
import { mulberry32 } from '../src/render/noise.js';
import { drive } from './help.js';
import { createRev } from '../src/game/rev.js';
import { createItems } from '../src/game/items.js';
import { createRoute } from '../src/game/route.js';
const T = getTrack( TRACKS.findIndex( ( t ) => t.name === 'Seashell Bay' ) ), sea = T.seas[ 0 ], air = T.airs.filter( ( q ) => ! q.w ).at( - 1 ), gate = T.airs.find( ( q ) => q.w ), run = ( k, i, s, each = () => {} ) => { for ( let t = 0; t < s; t += DT ) { stepKart( T, k, i ); each(); } };

test( 'the sea lies flat at its level, all the way across', () => { for ( let s = sea.s + 16; s < sea.s + sea.len - 16; s += 7 ) for ( const u of [ - 12, 0, 12 ] ) assert.ok( Math.abs( T.place( s, u, 0 )[ 1 ] - T.def.water ) < 0.12, `${ s } ${ u } ${ T.place( s, u, 0 )[ 1 ] }` ); } );
test( 'a boat slides wider than a kart; a plane climbs, dives, holds its height, and is never past the top or under its way', () => {

	const slid = ( d ) => { const q = newKart( d ); q.v = 20; q.w = 8; for ( let i = 0; i < 18; i ++ ) stepKart( T, q, { steer: 0, gas: 1 } ); return q.w; }; assert.ok( slid( sea.s + 60 ) > slid( 20 ) * 1.5 );
	const k = newKart( air.s + 60 ); k.v = 25; run( k, { steer: 0, gas: 0, lift: 1 }, 2, () => assert.ok( k.h <= SKY + 1e-6 ) ); assert.ok( k.h > SKY - 0.5 && k.v > 20 ); run( k, { steer: 0, gas: 0, lift: - 1 }, 0.4 ); const h = k.h; assert.ok( h < SKY - 1.5 );
	run( k, { steer: 0, gas: 0, lift: 0 }, 0.6 ); const l = k.h; run( k, { steer: 0, gas: 0, lift: 0 }, 0.5 ); assert.ok( Math.abs( k.h - l ) < 0.4 ); run( k, { steer: 0, gas: 0, lift: - 1 }, 1.5, () => assert.ok( k.h >= 0 ) ); assert.equal( k.h, 0 ); assert.ok( ! k.out );

} );
test( 'brought down to the road at the end of a flight, however high; stood still in the air, it goes on', () => {

	const k = newKart( air.s + air.len - 60 ), d = createDriver(); k.v = 30; k.h = SKY; let land = 0; for ( let t = 0; t < 4; t += DT ) { stepKart( T, k, { ...d( T, k ), lift: 1 } ); if ( ! land && k.ground ) land = k.landed; } assert.ok( k.ground && k.mode === 0 && ! k.out && land < 9, `${ land }` );
	const q = newKart( air.s + 100 ); run( q, { steer: 0, gas: 0, lift: 0 }, 2 ); assert.ok( q.v > 15 );

} );
test( 'a good driver goes through the hoops, and is the faster for each', () => { const k = newKart( air.s - 60 ), d = createDriver( { rand: mulberry32( 3 ) } ), here = T.hoops.filter( ( q ) => q.s > air.s && q.s < air.s + air.len ).length; k.v = 28; let n = 0; while ( k.d < air.s + air.len ) { stepKart( T, k, d( T, k ) ); if ( k.hooped ) { n ++; assert.ok( k.boost > 0.9 ); } } assert.ok( here > 3 && n >= here - 1, `${ n } of ${ here }` ); } );
test( 'where the way parts: wings for who comes in by the gate, a boat for who does not, a bridge for who drives up it', () => {

	const go = ( u, s = gate.s - 4, h = 0 ) => { const k = newKart( s, u ); k.v = 32; k.h = h; for ( let t = 0; t < 1.6; t += DT ) { k.u = Math.abs( u - k.u ) > 0.5 ? u : k.u; k.a = 0; k.w = 0; stepKart( T, k, { steer: 0, gas: 1, lift: 0 } ); } return k; };
	assert.equal( go( gate.u ?? 0 ).mode, 2 ); assert.equal( go( ( gate.u ?? 0 ) + gate.w + 4 ).mode, 1 );
	const b = T.tops.find( ( q ) => ! q.ramp && q.s > sea.s - 60 && q.s < sea.s + sea.len ), k = newKart( b.s + 2, b.at( b.s ).u ); k.v = 32; let high = 0; for ( let t = 0; t < 4; t += DT ) { k.u = b.at( T.wrap( k.d ) ).u; k.a = 0; k.w = 0; stepKart( T, k, { steer: 0, gas: 1 } ); high = Math.max( high, k.h ); } assert.ok( k.mode === 0 && high > 3 && ! k.out, `${ high }` );

} );
test( 'a wave: held and let go on it, higher up than off flat water', () => {

	const w = T.waves[ 0 ], at = w.s + w.len / 2, leap = ( when ) => { let best = null; for ( clock.t = 0; clock.t < 20; clock.t += 0.02 ) if ( when( T.swell( at ) ) ) { best = clock.t; break; } const k = newKart( at, 14 ); Object.assign( k, { h: T.swell( at ), v: 20, dip: 1, mode: 1 } ); stepKart( T, k, { steer: 0, gas: 1, drift: false } ); assert.ok( k.leapt ); let top = 0; for ( let t = 0; t < 1; t += DT ) { clock.t += DT; stepKart( T, k, { steer: 0, gas: 1, drift: false } ); top = Math.max( top, k.h ); } return top; };
	assert.ok( leap( ( h ) => h > w.high * 0.8 ) > leap( ( h ) => h < 0.05 ) + 0.5 );

} );
test( 'a slipstream: pulled along, then thrown forward; not beside, too far behind, or behind someone slow', () => {

	const after = ( ahead, over, v = 30, s = 1.6 ) => { const k = newKart( 20 ); k.v = 28; const o = { d: 20 + ahead, u: over, h: 0, vd: v }; let slung = 0, tow = 0; for ( let t = 0; t < s; t += DT ) { draft( T, k, [ o ] ); if ( k.slung ) slung ++; tow = Math.max( tow, k.tow ); k.boost = Math.max( 0, k.boost - DT ); } return { slung, tow }; };
	assert.equal( after( 6, 0.5 ).slung, 1 ); assert.ok( after( 6, 0.5 ).tow > 0.9 ); for ( const q of [ after( 6, 3 ), after( TOW.to + 2, 0 ), after( - 6, 0 ), after( 6, 0, 5 ) ] ) assert.ok( q.slung === 0 && q.tow === 0 );

} );
test( 'the start: nothing, good, perfect, too much; eased off, it falls again', () => { const at = ( s ) => { const V = createRev(); for ( let t = 0; t < s; t += 1 / 60 ) V.update( 1 / 60, true ); return V; }; assert.deepEqual( [ 0.4, 1.05, 1.27, 2 ].map( ( s ) => at( s ).start().boost ), [ 0, 1.4, 2.5, 0 ] ); assert.ok( at( 2 ).start().spin > 0 ); const V = at( 2 ); for ( let i = 0; i < 15; i ++ ) V.update( 1 / 60, false ); assert.equal( V.start().name, 'Perfect start!' ); } );
test( 'round the bay, by road, by boat and by wing', () => { const { t, modes } = drive( T, { seed: 2 } ); assert.equal( modes.size, 3 ); assert.ok( t < 160 ); } );
test( 'six karts racing in a bunch: bumps never fling anyone', () => {

	for ( let n = 0; n < TRACKS.length; n ++ ) { const T = getTrack( n ), A = [ 1, 0.95, 0.9, 0.7, 0.45, 1 ].map( ( skill, i ) => { const g = T.grid( i ); return { k: newKart( g.d, g.u ), drive: createDriver( { skill, lane: ( i - 2 ) * 1.3, rand: mulberry32( i ) } ) }; } ); clock.t = 0;
		for ( let t = 0; t < 45; t += DT ) for ( const a of A ) { clock.t = t; stepKart( T, a.k, a.drive( T, a.k ) ); const them = A.filter( ( b ) => b !== a ).map( ( { k } ) => ( { d: k.d, u: k.u, h: k.h, vd: speedAlong( k ), vu: speedOver( k ) } ) ); draft( T, a.k, them ); for ( const o of them ) { const was = Math.abs( speedOver( a.k ) ), v = a.k.v; bump( T, a.k, o ); assert.ok( Math.abs( speedOver( a.k ) ) < Math.max( was, 9 ) + 2, `${ T.name } ${ t }` ); assert.ok( a.k.v < Math.max( v, 54 ) + 3 ); } }
		for ( const { k } of A ) assert.ok( k.d > 1000, `${ T.name }: ${ k.d }` ); }

} );
test( 'traps: a blade hits only low in its swing, spikes only while they are up (and can be hopped), a boulder rolls the way you go', () => {

	const J = getTrack( TRACKS.findIndex( ( q ) => q.name === 'Temple Tumble' ) ), one = ( kind ) => J.hazards.find( ( q ) => q.kind === kind ), when = ( q, k ) => ( k - q.phase + 1 ) * q.every;
	const b = one( 'swing' ); clock.t = when( b, 0 ); assert.equal( J.danger( b.s, b.u, 0 )?.kind, 'swing' ); clock.t = when( b, 0.25 ); assert.equal( J.danger( b.s, b.u, 0 ), null ); const far = J.where( b, clock.t, {} ); assert.equal( J.danger( b.s, far.u, 0 ), null, 'under it, swung out: over their heads' );
	const p = one( 'spikes' ); clock.t = when( p, 0.75 ); assert.equal( J.danger( p.s, p.u, 0 )?.kind, 'spikes' ); assert.equal( J.danger( p.s, p.u, 1.5 ), null ); clock.t = when( p, 0.3 ); assert.equal( J.danger( p.s, p.u, 0 ), null );
	const c = one( 'chase' ), at = ( k ) => J.where( c, when( c, k ), {} ).s; assert.ok( at( 0.6 ) - at( 0.4 ) > c.len * 0.19 ); clock.t = 0;

} );
const H = getTrack( TRACKS.findIndex( ( q ) => q.name === 'Glowcap Hollow' ) ), cave = H.tubes[ 0 ], about = Math.PI * 2 * cave.r;
test( 'the cave: the ground meets itself overhead, smoothly in and out, and nothing hangs in the way', () => {

	const s = cave.s + cave.len / 2, far = ( a, b ) => Math.hypot( ...a.map( ( v, i ) => v - b[ i ] ) ), c = H.place( s, 0, cave.r ); assert.equal( H.round( s ), cave.r ); assert.equal( H.round( cave.s - 5 ), 0 );
	for ( let u = - about / 2; u <= about / 2; u += 3 ) assert.ok( Math.abs( far( H.place( s, u, 0 ), c ) - cave.r ) < 1e-6 ); assert.ok( far( H.place( s, - about / 2, 0 ), H.place( s, about / 2, 0 ) ) < 1e-6 ); assert.ok( H.frame( s, about / 2 ).n[ 1 ] < - 0.9, 'upside down up there' );
	for ( let q = cave.s - 4; q < cave.s + cave.len + 4; q ++ ) for ( let u = - about / 2 + 1; u < about / 2; u += 8 ) { assert.ok( far( H.place( q, u, 0 ), H.place( q + 1, u, 0 ) ) < 2.6, `${ q } ${ u }` ); const f = H.frame( q, u ), a = H.place( q, u, 0 ), b = H.place( q, u, 1 ); assert.ok( Math.abs( b.reduce( ( t, v, i ) => t + ( v - a[ i ] ) * f.n[ i ], 0 ) - 1 ) < 1e-6 ); }

} );
test( 'round the cave: up a wall, over the ceiling and down the other side, held to it all the way', () => {

	const k = newKart( cave.s + 100, 0 ); k.v = 30; let turned = 0, was = 0, loose = 0; for ( let t = 0; t < 7; t += DT ) { k.d = cave.s + 100 + ( k.d - cave.s ) % 1; k.a = 1.1; k.v = 30; stepKart( H, k, { steer: 0, gas: 1 } ); turned += H.across( k.d, k.u - was ); was = k.u; if ( ! k.ground ) loose ++; assert.ok( Math.abs( k.u ) <= about / 2 + 1e-6 ); if ( k.out ) break; }
	assert.ok( Math.abs( turned ) > about, `${ turned }` ); assert.equal( loose, 0 );
	// (two either side of where it meets are beside one another, for all that's told by how far)
	const a = newKart( cave.s + 200, about / 2 - 0.5 ), hit = bump( H, a, { d: a.d, u: - about / 2 + 0.5, h: 0, vd: 0, vu: 0 } ); assert.ok( hit > 0 || a.u < about / 2 - 0.5 );

} );
test( 'the caps: whoever goes on is thrown on from one to the next, right across', () => {

	const q = H.bouncy[ 0 ], n = { up: 0, out: 0 }; assert.ok( H.caps.length > 60 );
	for ( const seed of [ 1, 2, 3, 4, 5, 6 ] ) { const k = newKart( q.s - 20, 0 ), go = createDriver( { skill: 0.4 + seed * 0.1, rand: mulberry32( seed ) } ); k.v = 32; for ( let t = 0; t < 25 && k.d < q.s + q.len + 10; t += DT ) { const o = k.out; clock.t += DT; stepKart( H, k, go( H, k ) ); if ( k.sprung ) n.up ++; if ( k.out && ! o ) n.out ++; } assert.ok( k.d > q.s + q.len ); }
	assert.ok( n.up >= 6 * 6, `${ n.up }` ); assert.ok( n.out <= 3, `${ n.out }` );

} );
test( 'a boost pad: with a wheel on it, or hopping over it, whichever way up the road is; not from beside it, nor high over it', () => {

	const C = getTrack( TRACKS.findIndex( ( q ) => q.name === 'Candy Coil' ) ), over = ( p, u, more = {} ) => { const k = newKart( p.s - 2, u ); Object.assign( k, { v: 30 }, more ); let on = false; for ( let t = 0; t < 0.25; t += DT ) { stepKart( C, k, { steer: 0, gas: 1 } ); on ||= k.padded; } return on; };
	const ways = C.pads.map( ( p ) => C.at( p.s ).n[ 1 ] ); assert.ok( Math.min( ...ways ) < - 0.95, 'one on the ceiling' ); assert.ok( ways.some( ( n ) => Math.abs( n ) < 0.3 ), 'and on the wall' );
	for ( const p of C.pads ) { const u = p.u ?? 0; assert.ok( over( p, u ) ); assert.ok( over( p, u, { h: 0.3, vh: 1.5, ground: false } ), 'hopping' ); assert.ok( ! over( p, u, { h: 6, vh: 3, ground: false } ), 'high over it' ); if ( p.w ) { const d = - Math.sign( u ); assert.ok( over( p, u + d * ( p.w + 0.6 ) ) ); assert.ok( ! over( p, u + d * ( p.w + 1.8 ) ) ); } }

} );
test( 'hills: at a racing speed every one throws them, much the same each time; slowly, none does', () => {

	for ( const n of TRACKS.keys() ) { const W = getTrack( n ); for ( const m of W.mounds.filter( ( m ) => ! W.mounds.some( ( o ) => o !== m && Math.hypot( o.s - m.s, o.u - m.u ) < o.r + m.r ) ) ) {

		const air = ( v, by ) => { const k = newKart( m.s - m.r - 1 + by, m.u ); let t = 0; while ( k.d < m.s + m.r + 6 ) { Object.assign( k, { v, a: 0, w: 0, u: m.u, dizzy: 0 } ); stepKart( W, k, { steer: 0, gas: 1 } ); if ( ! k.ground ) t += DT; } return t; };
		const l = [ 33, 36, 40 ].flatMap( ( v ) => [ 0, 0.1, 0.2 ].map( ( by ) => air( v, by ) ) ); assert.ok( Math.min( ...l ) > 0.45, `${ W.name } ${ m.s }: ${ l }` ); assert.ok( Math.max( ...l ) - Math.min( ...l ) < 0.25, `${ W.name } ${ m.s }: ${ l }` ); assert.equal( air( 12, 0 ), 0 );

	} }

} );
test( 'shortcuts: quicker than the road for who keeps to one, and clumsy hands keep to one too', () => {

	const found = [ ...TRACKS.keys() ].flatMap( ( n ) => getTrack( n ).shorts.map( ( q ) => ( { W: getTrack( n ), q } ) ) ); assert.ok( found.length >= 3 );
	for ( const { W, q } of found ) {

		// (chance always one way, or the other: over it, or round by the road)
		const go = ( take, seed ) => { clock.t = seed * 1.7; const k = newKart( q.s - 75, seed - 1.5 ), drive = createDriver( { skill: 0.9, rand: () => ( take ? 0 : 0.99 ) } ); k.v = 34; let t = 0, off = 0, out = false; while ( k.d < q.s + q.len + 30 && t < 25 ) { stepKart( W, k, drive( W, k ) ); clock.t += DT; t += DT; out ||= !! k.out; if ( k.d > q.from + 8 && k.d < q.to - 8 ) off = Math.max( off, Math.abs( k.u - q.u( k.d ) ) ); } return { t, off, out }; };
		const cut = [ 0, 1, 2, 3 ].map( ( s ) => go( true, s ) ), road = [ 0, 1, 2, 3 ].map( ( s ) => go( false, s ) ), mean = ( l ) => l.reduce( ( t, r ) => t + r.t, 0 ) / l.length; const on = cut.filter( ( r ) => r.off < 8 );
		assert.ok( on.length >= 2 && on.every( ( r ) => ! r.out ), `${ W.name }: ${ JSON.stringify( cut ) }` ); assert.ok( road.every( ( r ) => r.off > 8 ), 'the road is the road' ); assert.ok( mean( on ) < mean( road ) - 0.25, `${ W.name }: ${ mean( on ) } for ${ mean( road ) }` );
		// (no floor beside it, nor beyond the wall; the wall's there again in between)
		const s = q.s + q.len * 0.62, u = q.u( s ), wide = ( q.land ?? q.w ) + 1.4; assert.equal( W.floor( s, u + wide ), null ); assert.equal( W.floor( s, u - wide ), null ); assert.ok( W.floor( s, u ) !== null );
		if ( ! q.open( s ) ) assert.equal( W.wall( s, q.side * W.at( s ).w ), W.wall( s ) );
		// (steering looked at only every quarter second, and wrong by a good deal; in crooked, slow or boosted: no fall, but for a very slow leap)
		let fell = 0; for ( let n = 0; n < 60; n ++ ) {

			const r = mulberry32( n + 1 ); let at = q.from; while ( Math.abs( q.u( at ) ) < q.edge( at ) - 1 ) at += 1;
			const k = newKart( at, q.u( at ) + ( r() - 0.5 ) * 3 ); k.v = 28 + 10 * r(); k.a = q.aim( at ) + ( r() - 0.5 ) * 0.5; if ( n % 3 === 0 ) k.boost = 2; let i = { steer: 0, gas: 1 }, t = 0, next = 0;
			while ( k.d < q.to - 4 && ! k.out && t < 20 ) { if ( t >= next ) { next += 0.25; const e = k.d + 14, want = Math.atan2( q.u( e ) - k.u, 14 * q.far( e ) ); i = { steer: Math.max( - 1, Math.min( 1, ( want - k.a ) * 2.5 + q.bend( e ) * k.v + ( r() - 0.5 ) * 1.2 ) ), gas: 1 }; } stepKart( W, k, i ); t += DT; }
			if ( k.out || t >= 20 ) { fell ++; if ( process.env.SHOW ) console.log( W.name, n, k.d.toFixed( 0 ), k.u.toFixed( 1 ), 'of', q.u( k.d ).toFixed( 1 ), 'v', k.v.toFixed( 0 ), t.toFixed( 1 ) ); }

		}
		assert.ok( fell <= 1, `${ W.name }: ${ fell } of 60 fell` );
		if ( q.gap ) { const a = q.s + q.len * q.gap[ 0 ], k = newKart( a - 30, q.u( a - 30 ) ); while ( k.d < q.s + q.len * q.gap[ 1 ] + 20 && ! k.out ) { Object.assign( k, { v: TOP * 0.83, w: 0 } ); if ( k.ground ) Object.assign( k, { a: q.aim( k.d ), u: q.u( k.d ) } ); stepKart( W, k, { steer: 0, gas: 1 } ); } assert.ok( ! k.out, 'over it well under top speed' ); }

	}

} );

test( 'coins lead nobody astray: along every row, and straight on from its end, there is no hole and no rock', () => {

	for ( let n = 0; n < TRACKS.length; n ++ ) {

		const W = getTrack( n ); let first = 0;
		for ( const q of W.def.coins ) {

			const N = q.n ?? 6, g = q.gap ?? 3.2, row = W.coins.slice( first, first + N ), end = q.s + ( N - 1 ) * g; first += N;
			if ( W.mode( W.wrap( q.s ), 0, 0 ) || W.mode( W.wrap( end ), 0, 0 ) || W.def.ramps.some( ( r ) => r.gap && r.s < end + 5 && r.s + r.len + r.gap > q.s ) ) continue;
			const at = ( s ) => { const f = Math.max( 0, Math.min( N - 1, ( s - q.s ) / g ) ), i = Math.min( N - 2, Math.floor( f ) ); return row[ i ].u + W.across( row[ i ].s, row[ i + 1 ].u - row[ i ].u ) * ( f - i ); };
			for ( const v of [ 28, 34, 38 ] ) {

				const k = newKart( q.s - 8, at( q.s ) ); k.v = v; k.h = W.surf( k.d, k.u, Infinity, {} ).h ?? 0; let on = null;
				for ( let t = 0; t < 14 && k.d < end + 30 && ! k.dizzy; t += DT ) {

					if ( ( W.def.bouncy ?? [] ).some( ( b ) => W.wrap( k.d ) > b.s - 8 && W.wrap( k.d ) < b.s + b.len + 8 ) ) break; // (caps: up and down anyway)
					const e = k.d + 13; let want = 0; if ( e < end + 1 ) want = Math.atan2( W.across( k.d, at( e ) - k.u ), 13 ); else { on ??= Math.atan2( at( end ) - at( end - 13 ), 13 ); want = on * Math.max( 0, 1 - ( k.d - end ) / 60 ); }
					stepKart( W, k, { steer: Math.max( - 1, Math.min( 1, ( want - k.a ) * 3 + ( W.at( W.wrap( k.d ) ).kr ?? 0 ) * k.v ) ), gas: 1 } );
					const g0 = W.surf( k.d, k.u, Infinity, {} ), low = g0.slope ? g0.h : 0; /* (a roof's side: ground, though it's lower) */
					assert.ok( ! k.out && k.h > low - 0.35, `${ W.name }: the coins at ${ q.s.toFixed( 0 ) } lead into a hole ${ ( k.d - q.s ).toFixed( 0 ) } m on, at ${ v } m/s` );
					assert.ok( ! W.rock( W.wrap( k.d ), k.u, k.h ), `${ W.name }: the coins at ${ q.s.toFixed( 0 ) } lead into a rock ${ ( k.d - q.s ).toFixed( 0 ) } m on, at ${ v } m/s` );

				}

			}

		}

	}

} );
test( 'a blimp: its bombs land where they were let go from under it, hit who stands there as they go off, and no one before or after', () => {

	const T = getTrack( TRACKS.findIndex( ( q ) => q.blimps?.length ) ), bombs = T.hazards.filter( ( q ) => q.kind === 'bomb' ); assert.ok( bombs.length > 20 );
	for ( const q of bombs ) { let n = 0; for ( let t = 0; t < q.every; t += 0.05 ) { clock.t = t; const o = T.where( q, t, {} ), hit = T.danger( q.s, q.u, T.floor( q.s, q.u ) ?? 0 ); if ( o.on ) { n ++; assert.ok( hit, `${ q.s } at ${ t }` ); } } assert.ok( n >= 5 && n <= 9, `${ n }` ); }
	clock.t = 0;

} );
test( 'a stream of wind carries a plane along its middle, fast, and lets it out if it steers away', () => {

	const T = getTrack( TRACKS.findIndex( ( q ) => q.theme === 'sky' ) ), q = T.winds[ 0 ], go = ( steer ) => { const w = T.wind( q.s + 2, {} ), k = newKart( q.s + 2, w.u ); Object.assign( k, { h: w.h, v: 36, ground: false, wings: true } ); let blown = 0, n = 0; while ( k.d < q.s + q.len - 4 && n < 1200 ) { stepKart( T, k, { steer, gas: 1, lift: 0 } ); n ++; if ( k.blown ) blown ++; } return { share: blown / n, v: k.v }; };
	const along = go( 0 ), away = go( 1 ); assert.ok( along.share > 0.7 && along.v > 40, JSON.stringify( along ) ); assert.ok( away.share < along.share - 0.2, JSON.stringify( [ along, away ] ) );

} );
// ---- the fair
const F = getTrack( TRACKS.findIndex( ( q ) => q.walls?.length ) ), thru = ( q ) => { const k = newKart( q.s - 2, q.u ); Object.assign( k, { h: q.h, v: 36, ground: false } ); for ( let i = 0; i < 12; i ++ ) { stepKart( F, k, { steer: 0, gas: 1 } ); if ( k.hooped ) return k; } return null; };
test( 'a burning hoop, off a ramp or on the water: a boost for whoever goes through it, its coins and what it has for them; none for who goes by it', () => {

	clock.t = 0; const all = F.hoops.filter( ( q ) => q.fire ); assert.ok( all.length > 12 );
	for ( const q of all ) { const k = thru( q ); assert.ok( k?.fired && k.boost > 0, `${ q.s }` ); assert.equal( k.coins, q.coins ?? 0 ); assert.equal( k.gift, q.item ? 1 : 0 ); assert.equal( thru( { ...q, u: q.u + q.r + 0.5 } ), null, `by ${ q.s }` ); }
	const W = createItems( { rand: mulberry32( 3 ) } ), k = newKart( 10 ); W.start( createRoute( [ F ] ) ); k.gift = 1; const me = { id: 'me', k, place: 1, of: 2 }; W.step( DT, [ me ], [] ); assert.equal( k.items.length, 1 ); assert.equal( k.gift, 0 );
	k.items.push( { id: 'dash', wait: 0, uses: 1 } ); k.gift = 1; W.step( DT, [ me ], [] ); assert.equal( k.items.length, 2 ); // (no room for a third)

} );
test( 'the burning hoops behind ramps are where a kart that goes straight over the ramp flies', () => {

	for ( const r of F.tops.filter( ( q ) => q.ramp ) ) { const q = F.hoops.find( ( h ) => h.fire && h.s > r.s && h.s < r.s + 45 && Math.abs( h.u - ( r.at( r.s + 1 ).u ) ) < 1 ); if ( ! q ) continue; for ( const v of [ 30, 36, 44 ] ) { clock.t = 0; const k = newKart( r.s - 12, q.u ); k.v = v; let hit = false; for ( let i = 0; i < 200 && k.d < q.s + 3; i ++ ) { k.v = v; k.dizzy = 0; k.u = q.u; stepKart( F, k, { steer: 0, gas: 1 } ); hit ||= k.fired; } assert.ok( hit, `${ r.s } at ${ v }` ); } }

} );
test( 'a wall of foam: through its hole, a boost; through the wall, a knock, once; its hole always on the road, and somewhere else next time', () => {

	const walls = F.hazards.filter( ( q ) => q.kind === 'wall' ); assert.ok( walls.length >= 3 );
	for ( const q of walls ) { const ways = new Set(); for ( let t = 0; t < q.every * 8; t += 0.5 ) { const o = F.where( q, t, {} ); if ( ! o.on ) continue; ways.add( o.way ); assert.ok( Math.abs( o.u ) + 2 < F.wall( o.s ), `${ o.u }` ); } assert.ok( ways.size >= 3, `${ ways.size }` );
		for ( const miss of [ false, true ] ) { let t = 0; while ( ! F.where( q, t, {} ).on || F.where( q, t, {} ).s > q.s + q.len * 0.6 ) t += 0.25; const o = F.where( q, t, {} ), u = miss ? ( o.u > 0 ? o.u - q.gate - 2 : o.u + q.gate + 2 ) : o.u, k = newKart( o.s - 12, u ); k.v = 36; let holed = 0, burst = 0; for ( let i = 0; i < 60; i ++ ) { clock.t = t + i * DT; k.u = u; stepKart( F, k, { steer: 0, gas: 1 } ); if ( k.holed ) holed ++; if ( k.burst ) burst ++; } assert.deepEqual( [ holed, burst ], miss ? [ 0, 1 ] : [ 1, 0 ], `${ q.i } ${ miss }` ); } }
	clock.t = 0;

} );
test( 'swan boats keep to the lake, and off its edges; mines lie on the road, none among the coins', () => {

	for ( const q of F.hazards ) if ( q.kind === 'swan' ) for ( let t = 0; t < q.every; t += 0.25 ) { const o = F.where( q, t, {} ); assert.equal( F.mode( o.s, o.u, 0 ), 1, `${ o.s }` ); assert.ok( Math.abs( o.u ) + q.r < F.wall( o.s ), `${ o.s } ${ o.u }` ); }
	else if ( q.kind === 'mine' ) { assert.ok( Math.abs( q.u ) + q.r < F.wall( q.s ) ); for ( const c of F.coins ) assert.ok( Math.hypot( c.s - q.s, c.u - q.u ) > 2.2, `a coin by the mine at ${ q.s }, ${ q.u }` ); }

} );
test( 'a great wheel: between two spokes, a boost; into one, a knock, but on over the gap all the same; time and place both matter', () => {

	const q = F.hazards.find( ( h ) => h.kind === 'wheel' ), g = F.tops.find( ( r ) => r.ramp && r.gap && ! r.w && r.s < q.s && q.s < r.s + r.len + r.gap ); assert.ok( g );
	let through = 0, hit = 0; for ( let t = 0; t < q.every; t += 0.35 ) for ( const u of [ - 4.5, 0, 4.5 ] ) for ( const v of [ 34, 42 ] ) { const k = newKart( g.s - 14, u ); k.v = v; k.boost = 0; let w = 0, x = 0; for ( let i = 0; i < 260; i ++ ) { clock.t = t + i * DT; k.u = Math.max( u - 0.1, Math.min( u + 0.1, k.u ) ); stepKart( F, k, { steer: 0, gas: 1 } ); if ( k.wheeled ) w ++; if ( k.hurt === 'wheel' ) x ++; assert.ok( ! k.out, `down the gap at ${ t } ${ u } ${ v }` ); } assert.equal( w + x, 1 ); through += w; hit += x; }
	clock.t = 0; assert.ok( through > hit * 2 && hit > 5, `${ through } ${ hit }` );

} );
test( 'a runaway train keeps to one side of the track, to the other the next time, and there is room beside it', () => {

	const l = F.hazards.filter( ( q ) => q.kind === 'train' ); assert.equal( l.length, 6 );
	for ( const q of l ) { const sides = new Set(); for ( let t = 0; t < q.every * 3; t += 0.2 ) { const o = F.where( q, t, {} ); if ( ! o.on ) continue; sides.add( Math.sign( o.u ) ); assert.ok( Math.abs( o.u ) + q.r < F.wall( o.s ) && Math.abs( o.u ) - q.r - 0.9 > 1, `${ o.s }` ); assert.notEqual( F.floor( o.s, o.u, 0 ), null ); } assert.equal( sides.size, 2 ); }

} );
test( 'every way across what is broken of the coaster can be driven', () => {

	const go = ( from, to, us, v = 36 ) => { const k = newKart( from, us( from ) ); k.v = v; let fired = 0; for ( let i = 0; i < 1200 && k.d < to; i ++ ) { clock.t = 0; k.u = us( k.d ); k.w = 0; k.a = 0; stepKart( F, k, { steer: 0, gas: 1 } ); if ( k.fired ) fired ++; assert.ok( ! k.out, `down at ${ k.d - from }, ${ k.u }` ); } assert.ok( k.d >= to ); return fired; };
	const slit = F.holes.find( ( h ) => h.len > 100 ), a = slit.s - 2, side = F.tops.filter( ( r ) => r.ramp && r.s > slit.s && r.s < slit.s + slit.len );
	assert.equal( go( a, slit.s + slit.len + 20, () => side[ 0 ].u ), 2 ); // (left: both fires)
	const right = F.holes.filter( ( h ) => h.u > 2 && ! h.over && h.s > slit.s && h.s < slit.s + slit.len ), way = ( d ) => { const s = F.wrap( d ), h = right.find( ( q ) => s < q.s + q.len + 9 ) ?? right.at( - 1 ); return h.u > 6 ? 4 : 9; }; go( a, slit.s + slit.len + 20, way );
	const beam = F.tops.filter( ( r ) => r.ramp && r.gap === 20 ); assert.equal( beam.length, 2 ); go( beam[ 0 ].s - 5, beam[ 0 ].s + 40, () => 0 ); for ( const b of beam ) go( b.s - 5, b.s + 45, () => b.u );

} );
test( 'every track can be driven as the game does, laps one after another', () => {

	for ( const i of TRACKS.keys() ) { const T = getTrack( i ), R = createRoute( [ T, T ] ), k = newKart( T.L - 1200 ), go = createDriver( { skill: 0.9, rand: mulberry32( 4 ) } ); clock.t = 0; for ( let n = 0; n < 120 * 100 && k.d < R.end; n ++ ) { clock.t += DT; stepKart( R, k, go( R, k ) ); } const z = newKart( 0 ); for ( let n = 0; n < 120 * Math.max( 130, T.L / 38 ) && z.d < T.L - 1200; n ++ ) { clock.t += DT; stepKart( R, z, go( R, z ) ); } assert.ok( k.d >= R.end - T.L - 1 && z.d >= T.L - 1200, `${ T.name } ${ k.d } ${ z.d }` ); }
	clock.t = 0;

} );
test( 'no nasty surprises: straight off any ramp, at any speed, there is no hole or rock till a second after they are down; and whatever they go round, no hole just there', () => {

	for ( const n of TRACKS.keys() ) {

		const T = getTrack( n );
		for ( const r of T.def.ramps ) for ( const v of [ 30, 38, 46, 56 ] ) for ( const o of [ - 0.6, 0, 0.6 ] ) {

			const k = newKart( r.s - 6, ( r.u ?? 0 ) + o * ( Math.min( r.w ?? 99, T.inside( T.opens, r.s ) ? T.at( r.s ).w : T.wall( r.s ) ) - 1 ) ); k.v = v; k.h = T.surf( T.wrap( k.d ), k.u, Infinity, {} ).h ?? 0; let up = false, down = null;
			for ( let t = 0; t < 7 && ( down === null || t < down + 1.1 ); t += DT ) { clock.t = 0; stepKart( T, k, { steer: Math.max( - 1, Math.min( 1, - k.a * 3 + ( T.at( T.wrap( k.d ) ).kr ?? 0 ) * k.v - ( T.inside( T.opens, T.wrap( k.d ) ) ? k.u * 0.06 : 0 ) ) ) /* (with no walls, they keep to the middle) */, gas: 1 } ); if ( k.mode === 2 ) break; /* (off on wings: they steer) */ if ( k.d > r.s + r.len && ! k.ground ) up = true; if ( up && k.ground ) down ??= t; assert.ok( ! k.out && k.h > - 0.4 && ! ( up && T.rock( T.wrap( k.d ), k.u, k.h ) ), `${ T.name }: the ramp at ${ r.s.toFixed( 0 ) }, at ${ v } m/s: something ${ ( k.d - r.s ).toFixed( 0 ) } m on` ); }

		}
		// (a long one is got round once, at its start; a ramp's own gap is what the ramp's for)
		const holes = T.holes.filter( ( h ) => h.w < 50 && ! T.def.ramps.some( ( r ) => r.gap && Math.abs( r.s + r.len - h.s ) < 2 ) ).map( ( h ) => ( { a: h.s, b: h.s + Math.min( 12, h.len ), u: h.u, w: h.w } ) ), rocks = T.rocks.filter( ( q ) => q.h === undefined ).map( ( q ) => ( { a: q.s - q.r, b: q.s + q.r, u: q.u, w: q.r } ) );
		for ( const q of [ ...holes, ...rocks ] ) for ( const d of [ - 1, 1 ] ) { const u = q.u + d * ( q.w + 1.8 ); if ( ! T.round( q.a ) && Math.abs( u ) > T.wall( q.a ) - 1 ) continue; const z = holes.find( ( h ) => h !== q && h.a > q.a + 1 && h.a - q.b < 28 && Math.abs( T.across( h.a, h.u - u ) ) < h.w + 1.2 ); assert.ok( ! z, `${ T.name }: round what is at ${ q.a.toFixed( 0 ) }, ${ q.u.toFixed( 0 ) }, into the hole at ${ z?.a.toFixed( 0 ) }, ${ z?.u.toFixed( 0 ) }` ); }

	}
	clock.t = 0;

} );
test( 'up on a bridge or a gallery, nothing swinging or falling over the road below gets at you, nor is drawn through it', () => {

	for ( let i = 0; i < TRACKS.length; i ++ ) { const T = getTrack( i ), tops = T.tops.filter( ( q ) => ! q.ramp && ! q.train && ! q.short ); for ( const q of T.hazards ) if ( [ 'swing', 'stomp', 'axe', 'arm' ].includes( q.kind ) ) for ( const d of tops ) for ( let ds = - 3; ds <= 3; ds ++ ) {

		const s = T.wrap( q.s + ds ), x = T.wrap( s - d.s ); if ( x >= d.len ) continue; const { u, h, w } = d.at( s ); if ( h < 1.8 ) continue;
		for ( let j = 0; j < 40; j ++ ) { clock.t = ( j + 0.01 ) * q.every / 40; for ( let x = u - w; x <= u + w; x += 0.5 ) assert.ok( T.danger( s, x, h ) !== q, `${ T.name ?? i }: ${ q.kind } at ${ q.s.toFixed( 0 ) }` ); if ( q.kind === 'swing' ) { const o = T.where( q, clock.t, {} ); assert.ok( Math.abs( o.u - u ) > w + 2.3 || o.h > h + 2.5 || o.h + 2.6 < h, `${ i }: drawn through, ${ q.s.toFixed( 0 ) }` ); } }

	} }

} );
