// What's picked up, and what's done with it. Coins and boxes come back a while after they're taken. What someone uses goes out to all the
// others as a short message, and every machine moves it by the same rules; whether it hits a kart is only ever said by the machine that
// drives that kart, so nobody's hit by what they had steered clear of. No three.js.
//
//   const W = createItems( { rand, tell( message ), said( what, k, … ) } )
//     W.start( R )              a new race, on these laps (route.js)
//     W.step( dt, mine, all )   mine: the karts driven here [ { id, k, place, of } ]; all: everyone [ { id, d, u, h } ]
//     (foe: the mech, mech.js: what a blaster's bolts can hit besides karts)
//     W.use( who, all, back )   who (one of mine) uses what they have; back: thrown behind
//     W.hear( message, late )   from another machine, late s ago
//     W.swap( who )             the other of the two things they have comes first      W.threat( who ) → what's coming at them: { kind, m, u, ahead }, or null
//     (what they have: k.items, up to SLOTS of them: { id, wait (s till it's known), uses }; the first is the one used)
//     W.things: what's lying or flying about: { id, kind, by, d, u, h, … }        W.gone( T ) → { coins, boxes }: s till each is back
import { strike, give, speedAlong, COINS, SHIELD, TOP } from './kart.js';
const { abs, min, max, sign, hypot } = Math;
export const ITEMS = {
	dash: { name: 'Turbo Fizz' }, dash3: { name: 'Triple Fizz', uses: 3 }, shell: { name: 'Snail Shell' }, seeker: { name: 'Homing Shell' }, banana: { name: 'Banana Peel' }, mine: { name: 'Mine' }, slime: { name: 'Slime' }, bubble: { name: 'Bubble' }, star: { name: 'Golden Shell' }, decoy: { name: 'Guard Shell' }, salt: { name: 'Salt Missile' },
	blaster: { name: 'Space Blaster', uses: 10 }, // (only out of boxes of its own, on a track that has them; it's carried on top of the other two)
	rockets: { name: 'Rocket Launcher', uses: Infinity } // (everyone's, for as long as they're near the eye over hell: mech.js. As many as they like, and only it is harmed)
};
export const RACK = 0.92, GUNS = new Set( [ 'blaster', 'rockets' ] ); // m: from a kart's middle out to each of its launchers
export const COIN_BACK = 0.6, BOX_BACK = 1, ROLL = 1.1, SLOTS = 2, SALTS = 3, SALTS_MOST = 9; // s (soon back: a line of them taken by one is there again for whoever's 20 m behind)
const LIVES = { shell: 7, seeker: 10, banana: 60, mine: 60, slime: 40, decoy: 20, salt: 60, laser: 1, rocket: 2.4 }, REACH = { shell: 1.7, seeker: 1.7, banana: 1.5, mine: 1.8, slime: 2.6, salt: 2, laser: 1.7 }, MOST = 150, ROUND = 2.4, SPIN = 3.4, GUARDS = 3.4, BLAST = 6, CHAIN = 4, HIGH = 7; // m, rad/s: a guard snail's way round its kart; m: from the kart, what it takes // (m: how far round it a salt missile tells; how high it comes)
// what stops what's thrown, m to each side: a banana, or a shell thrown behind, stops a shell; a guard snail ( 'decoy' ) goes round its kart and takes the first thing that comes at it, from anywhere
const STOPS = { banana: 1.6, mine: 1.6, shell: 1.6 }, HOMES = { seeker: true, salt: true };
// (how likely each is for the first, half way down, and for the last; in between, in between: up front what guards, in the middle what hits, at the back what's fast)
const ODDS = { banana: [ 3.5, 1.2, 0 ], slime: [ 2.5, 1, 0 ], decoy: [ 2.6, 0.7, 0 ], bubble: [ 3, 1.2, 0.4 ], shell: [ 1.2, 2.2, 0.6 ], dash: [ 0.4, 2.2, 1.6 ], seeker: [ 0, 2.4, 1 ], dash3: [ 0, 1.2, 4 ], star: [ 0, 0.3, 2.6 ], salt: [ 0, 0.5, 1.1 ] };
// (salt missiles: so many a race, for everyone together, or as many as come ( most() → Infinity ); SALTS unless the host says. Each one rolled is told to the others while it's still rolling, and they all
// keep the same list, by when each was rolled: whoever's comes after the last there may be gets something else before it's known)
export function pick( place, of, rand = Math.random, salt = true ) { const k = of > 1 ? ( place - 1 ) / ( of - 1 ) * 2 : 1, l = Object.entries( ODDS ).filter( ( [ id ] ) => salt || id !== 'salt' ).map( ( [ id, o ] ) => { const i = min( 1, Math.floor( k ) ); return [ id, o[ i ] + ( o[ i + 1 ] - o[ i ] ) * ( k - i ) ]; } ); let r = rand() * l.reduce( ( t, q ) => t + q[ 1 ], 0 ); for ( const [ id, w ] of l ) if ( ( r -= w ) < 0 ) return id === 'banana' && rand() < 0.5 ? 'mine' : id; return 'dash'; } // (a peel or a mine: as many things to drop as ever)

export function createItems( { rand = Math.random, tell = () => {}, said = () => {}, foe = null, most = () => SALTS } = {} ) {

	let R = null, things = [], taken = new Map(), n = 0, last = [], crowd = [], age = 0, salts = [], told = 0; const me = Math.floor( rand() * 1e9 ).toString( 36 );
	const gone = ( T ) => { let g = taken.get( T ); if ( ! g ) taken.set( T, g = { coins: new Float32Array( T.coins.length ), boxes: new Float32Array( T.boxes.length ), blasters: new Float32Array( T.blasters.length ), v: 0 } ); return g; };
	const near = ( list, s, r, f ) => { for ( let i = 0; i < list.length; i ++ ) if ( abs( list[ i ].s - s ) < r ) f( list[ i ], i ); };
	const add = ( q, late = 0 ) => { const t = { ...q, t: 0, live: LIVES[ q.kind ] }; things.push( t ); if ( things.length > MOST ) things.shift(); for ( ; late > 0; late -= 1 / 60 ) move( t, 1 / 60, [] ); return t; };
	/** between the walls, or, in a cave, on round it. → did a wall stop it? */
	const keep = ( t ) => { const r = R.round( t.d ); if ( r ) { t.u = R.across( t.d, t.u ); return false; } const w = R.wall( t.d, t.u ) - 0.5; if ( abs( t.u ) <= w ) return false; t.u = sign( t.u ) * w; return true; };
	/** what it's after: who it was sent for */
	const aim = ( t, all ) => all.find( ( q ) => q.id === t.at );
	function move( t, dt, all ) {

		t.t += dt; t.live -= dt;
		// (a guard snail: round and round whoever let it out)
		if ( t.kind === 'decoy' ) { const o = all.find( ( q ) => q.id === t.by ); if ( o ) { const a = t.t * SPIN + Math.PI; t.d = o.d + ROUND * Math.cos( a ); t.u = R.across( t.d, o.u + ROUND * Math.sin( a ) ); const f = R.floor( t.d, t.u, o.h + 1 ); t.h = f === null || o.h - f > 3 ? o.h : f; } return; }
		if ( ! t.vd ) { if ( t.vh || t.h > 0 ) { t.vh -= 26 * dt; const f = R.floor( t.d, t.u, t.h ) ?? - 20; t.h = max( f, t.h + t.vh * dt ); if ( t.h <= f ) t.vh = 0; if ( t.h < - 6 ) t.live = 0; } return; }
		// (a salt missile: high over the road to whoever led when it was sent, then down on them; round again if it's past them)
		if ( t.kind === 'salt' ) {

			const o = aim( t, all ), ds = o ? ( o.kind ? R.gap( o.d, t.d ) : o.d - t.d ) : 0, under = max( 0, R.floor( t.d, t.u, t.h ) ?? 0 ); t.near = o ? abs( ds ) : 999; t.vd = ! o ? TOP : ds > - 1 ? TOP * 2 + min( 60, ds * 0.06 ) : - TOP * 1.2;
			t.d += t.vd * dt; if ( o ) t.u += R.across( t.d, o.u - t.u ) * min( 1, dt * ( t.near < 60 ? 6 : 1.5 ) ); t.h += ( ( t.near < 34 ? o.h + 0.3 : under + HIGH ) - t.h ) * min( 1, dt * ( t.near < 34 ? 7 : 3 ) );
			keep( t ); if ( t.near < 4 && ( t.close = ( t.close ?? 0 ) + dt ) > 0.9 ) t.live = 0; return;

		}
		// (a blaster's bolt: straight on, the way its kart was pointing; over a road, as high as it was fired)
		if ( t.kind === 'laser' ) {

			t.d += t.vd * dt; t.u += ( t.vu ?? 0 ) * dt; if ( t.up ) t.h += ( t.vh ?? 0 ) * dt; else t.h += ( ( R.floor( t.d, t.u, t.h ) ?? 0 ) + 0.8 - t.h ) * min( 1, dt * 12 );
			if ( keep( t ) || R.rock( t.d, t.u, t.h - 0.7 ) ) t.live = 0; return;

		}
		// (a rocket: at the eye, bending after it, if only so much; else straight on over the road)
		if ( t.kind === 'rocket' ) {

			const m = foe?.at( t.d ), on = m && m.ds > - 3 && m.ds < 130, tau = on ? max( 0.06, m.ds / 52 ) : 1; t.vh = on ? max( - 26, min( 34, ( m.h - t.h ) / tau ) ) : ( ( R.floor( t.d, t.u, t.h ) ?? 0 ) + 1.7 - t.h ) * 6; if ( on ) t.vu += ( max( - 15, min( 15, R.across( t.d, m.u - t.u ) / tau ) ) - t.vu ) * min( 1, dt * 7 );
			t.d += t.vd * dt; t.u += t.vu * dt; t.h += t.vh * dt; keep( t ); return;

		}
		// (a homing one: after whoever it was sent for, along the road, then at them)
		if ( t.kind === 'seeker' ) { const o = aim( t, all ); if ( o ) { const ds = R.gap( o.d, t.d ); t.u += max( - 13 * dt, min( 13 * dt, R.across( t.d, o.u - t.u ) * ( ds < 45 ? 5 : 1 ) * dt ) ); t.near = ds; if ( ds < 25 ) t.h += ( o.h - t.h ) * min( 1, dt * 6 ); } }
		t.d += t.vd * dt; t.u += ( t.vu ?? 0 ) * dt; if ( keep( t ) && t.vu ) t.vu = - t.vu;
		if ( ! ( t.kind === 'seeker' && t.near < 25 ) ) { const f = R.floor( t.d, t.u, t.h ), fly = R.mode( t.d, t.u, t.h ) === 2 || t.up; if ( ! fly ) { if ( f === null && t.kind === 'shell' ) t.h -= 14 * dt; else t.h += ( ( f ?? 0 ) - t.h ) * ( ( f ?? 0 ) > t.h ? 1 : min( 1, dt * 5 ) ); } }
		if ( t.h < - 5 || ( t.kind === 'shell' && R.rock( t.d, t.u, t.h ) ) ) t.live = 0;

	}
	const drop = ( id, by ) => {

		const i = things.findIndex( ( t ) => t.id === id ); if ( i < 0 ) return; const [ t ] = things.splice( i, 1 ); said( 'broke', null, t, by );
		// (salt goes everywhere: whoever's near it, of those driven here)
		if ( t.kind === 'salt' && by ) for ( const q of last ) if ( q.id !== by && abs( R.gap( q.k.d, t.d ) ) < BLAST && abs( R.across( t.d, q.k.u - t.u ) ) < BLAST && abs( q.k.h - t.h ) < 3 && strike( q.k, 'salt' ) ) said( 'hit', q, t );
		// (a mine: everyone near it too, and any other mine close by goes off with it)
		if ( t.kind === 'mine' && by ) { for ( const q of last ) if ( q.id !== by && hypot( R.gap( q.k.d, t.d ), R.across( t.d, q.k.u - t.u ) ) < BLAST - 1 && abs( q.k.h - t.h ) < 3 && strike( q.k, 'mine' ) ) said( 'hit', q, t ); for ( const o of [ ...things ] ) if ( o.kind === 'mine' && hypot( R.gap( o.d, t.d ), R.across( t.d, o.u - t.u ) ) < CHAIN ) drop( o.id, by ); }

	};
	/** salt missiles rolled by anyone, the first first; those driven here that came too late: something else */
	const share = () => tell( { k: 'salts', l: salts.map( ( q ) => [ q.id, q.t ] ) } ), claimed = ( l ) => {

		for ( const [ id, t ] of l ) if ( ! salts.some( ( q ) => q.id === id ) ) salts.push( { id, t } ); salts.sort( ( a, b ) => a.t - b.t || ( a.id < b.id ? - 1 : 1 ) );
		for ( const { id } of salts.splice( most() ) ) for ( const q of last ) { const it = q.k.items.find( ( o ) => o.roll === id && o.wait ); if ( it ) { it.id = pick( q.place, q.of, rand, false ); it.uses = ITEMS[ it.id ].uses ?? 1; delete it.roll; } }

	};
	const full = ( k ) => k.items.filter( ( q ) => ! GUNS.has( q.id ) ).length >= SLOTS;
	/** what a bolt would hit if it were fired now, or as good as: the mech, a kart ( its id ), or null */
	const target = ( k, id, all ) => {

		let best = null, least = 1; const on = ( ds, u ) => abs( R.across( k.d, u - k.u - ds * Math.tan( max( - 0.5, min( 0.5, k.a ) ) ) ) ), m = foe?.at( k.d ); if ( m && m.ds > 0 && m.ds < 100 && on( m.ds, m.u ) < 5 ) best = 'mech';
		else for ( const o of all ) { if ( o.id === id ) continue; const ds = R.gap( o.d, k.d ), off = on( ds, o.u ) / ( 1.6 + ds * 0.02 ); if ( ds > 2 && ds < 80 && off < least ) { best = o.id; least = off; } }
		return best;

	};

	/** out of a box: rolled for whoever's there */
	const roll = ( own, salt ) => {

		const id = pick( own.place, own.of, rand, salt && salts.length < most() ), it = { id, wait: ROLL, uses: ITEMS[ id ].uses ?? 1 }; own.k.items.push( it );
		if ( id === 'salt' && most() !== Infinity ) { it.roll = `${ me }${ n ++ }`; claimed( [ [ it.roll, R.now?.() ?? age ] ] ); share(); }

	};
	const W = {
		get things() { return things; }, gone,
		start( route ) { R = route; things = []; taken = new Map(); last = []; crowd = []; age = 0; salts = []; told = 0; },
		step( dt, mine, all ) {

			last = mine; crowd = all; age += dt; if ( salts.length && age > told + 4 ) { told = age; share(); } // (again and again: for who came in late, or missed it)
			for ( const g of taken.values() ) for ( const l of [ g.coins, g.boxes, g.blasters ] ) for ( let i = 0; i < l.length; i ++ ) if ( l[ i ] > 0 && ( l[ i ] -= dt ) <= 0 ) { l[ i ] = 0; g.v ++; }
			for ( const t of things ) move( t, dt, all );
			for ( let i = things.length - 1; i >= 0; i -- ) if ( things[ i ].live <= 0 ) { const [ t ] = things.splice( i, 1 ); said( 'broke', null, t ); }
			// (what stops what's thrown: for the machine of whoever left it there to say)
			for ( const q of [ ...things ] ) if ( STOPS[ q.kind ] && ! ( q.vd > 0 ) && mine.some( ( m ) => m.id === q.by ) ) for ( const p of [ ...things ] ) if ( p !== q && p.vd && p.kind !== 'laser' && p.kind !== 'rocket' && ! ( p.kind === 'shell' && p.by === q.by ) && p.kind !== 'salt' && abs( R.gap( p.d, q.d ) ) < 1.9 && abs( R.across( q.d, p.u - q.u ) ) < STOPS[ q.kind ] && abs( p.h - q.h ) < 2 ) { for ( const x of [ q, p ] ) { drop( x.id, null ); tell( { k: 'gone', id: x.id, by: null } ); } said( 'blocked', mine.find( ( m ) => m.id === q.by ), p ); break; }
			// (a guard snail: whatever's about to touch its kart, thrown or lying there, is gone, and it with it)
			for ( const m of mine ) { const q = m.k.out ? null : things.find( ( t ) => t.kind === 'decoy' && t.by === m.id ), p = q && things.find( ( t ) => t.kind !== 'decoy' && t.kind !== 'rocket' && ( t.by !== m.id || ( t.kind !== 'seeker' && t.kind !== 'salt' && t.t > 0.9 ) ) && abs( R.gap( t.d, m.k.d ) ) < GUARDS && abs( R.across( t.d, t.u - m.k.u ) ) < GUARDS - 0.6 && abs( t.h - m.k.h ) < 2.2 ); if ( p ) { for ( const x of [ q, p ] ) { drop( x.id, null ); tell( { k: 'gone', id: x.id, by: null } ); } said( 'blocked', m, p ); } }
			// (what anyone comes by is taken, seen from here; what's in it, only for the karts driven here)
			for ( const o of all ) { const { T } = R.leg( o.d ), s = R.wrap( o.d ), g = gone( T ), own = mine.find( ( q ) => q.id === o.id );
				if ( own?.k.out ) continue;
				near( T.coins, s, 2.1, ( c, i ) => { if ( ! g.coins[ i ] && abs( R.across( o.d, c.u - o.u ) ) < 2 && abs( c.h - 0.8 - o.h ) < 2.2 ) { g.coins[ i ] = COIN_BACK; g.v ++; if ( own ) { own.k.coins = min( COINS, own.k.coins + 1 ); said( 'coin', own, c ); } } } );
				near( T.boxes, s, 2.3, ( c, i ) => { if ( ! g.boxes[ i ] && abs( R.across( o.d, c.u - o.u ) ) < 2.3 && abs( c.h - 1 - o.h ) < 2.6 ) { g.boxes[ i ] = BOX_BACK; g.v ++; if ( own ) { if ( ! full( own.k ) ) { roll( own, age > 20 && own.place > 1 && ! things.some( ( t ) => t.kind === 'salt' ) ); } said( 'box', own, c ); } } } );
				near( T.blasters, s, 2.4, ( c, i ) => { if ( ! g.blasters[ i ] && abs( R.across( o.d, c.u - o.u ) ) < 2.4 && abs( c.h - 1 - o.h ) < 2.7 ) { g.blasters[ i ] = BOX_BACK; g.v ++; if ( own ) { const it = own.k.items.find( ( q ) => q.id === 'blaster' ); if ( it ) it.uses = ITEMS.blaster.uses; else own.k.items.unshift( { id: 'blaster', wait: 0, uses: ITEMS.blaster.uses } ); said( 'armed', own, c ); } } } ); }
			// (it's of this place: on another track they haven't got it)
			for ( const q of mine ) if ( q.k.items.some( ( o ) => o.id === 'blaster' ) && ! R.leg( q.k.d ).T.blasters.length ) q.k.items = q.k.items.filter( ( o ) => o.id !== 'blaster' );
			// (a launcher comes up out of every kart as it nears the eye, and is dropped once that's behind it, or dead)
			for ( const q of mine ) { const has = q.k.items.some( ( o ) => o.id === 'rockets' ), due = !! foe?.arms?.( q.k.d ); if ( due && ! has ) { q.k.items.unshift( { id: 'rockets', wait: 0, uses: Infinity } ); said( 'armed', q, null ); } else if ( has && ! due ) { q.k.items = q.k.items.filter( ( o ) => o.id !== 'rockets' ); said( 'dropped', q, null ); } }
			// (and the mech, hit by those of mine: they can't be anywhere near it and miss)
			if ( foe?.on ) for ( const t of [ ...things ] ) if ( ( t.kind === 'laser' || t.kind === 'rocket' ) && mine.some( ( q ) => q.id === t.by ) ) { const m = foe.at( t.d ); if ( m && abs( m.ds ) < 4 && abs( R.across( t.d, m.u - t.u ) ) < ( t.kind === 'rocket' ? 4 : 5.5 ) && abs( m.h - t.h ) < ( t.kind === 'rocket' ? 4 : m.reach ?? 8.5 ) ) { drop( t.id, null ); tell( { k: 'gone', id: t.id, by: null } ); foe.hit( t.by, t.d ); } }
			// (won, not picked up: as from a box)
			for ( const q of mine ) if ( q.k.gift ) { q.k.gift = 0; if ( ! full( q.k ) ) { roll( q, false ); } }
			for ( const q of mine ) {

				const { k } = q; for ( const it of k.items ) if ( it.wait ) { it.wait = max( 0, it.wait - dt ); if ( ! it.wait ) said( 'got', q, it.id ); }
				if ( ! k.shield && ! k.dizzy && ! k.out ) { k.shield = SHIELD; said( 'charged', q, null ); }
				if ( k.out || k.ghost || k.dizzy ) continue;
				for ( const t of [ ...things ] ) {

					if ( ! REACH[ t.kind ] || ( t.by === q.id && ( t.t < 0.9 || t.kind === 'laser' ) ) || abs( R.gap( k.d, t.d ) ) > REACH[ t.kind ] || abs( R.across( k.d, k.u - t.u ) ) > REACH[ t.kind ] || abs( k.h - t.h ) > 1.5 ) continue;
					// (a blaster's bolt: the shield takes it, all but the last)
					if ( t.kind === 'laser' && ! k.star && ! k.bubble ) { const left = -- k.shield; if ( left > 0 ) { drop( t.id, q.id ); tell( { k: 'gone', id: t.id, by: q.id, left } ); said( 'shield', q, t, left ); continue; } k.shield = 0; }
					const told = t.kind === 'slime' ? ( k.star || k.bubble ? false : ( k.slime = 1.8, true ) ) : strike( k, t.kind ); if ( t.kind === 'slime' && ! told && ! k.bubble ) continue; if ( t.kind === 'slime' && k.bubble ) { k.bubble = 0; k.popped = true; }
					drop( t.id, q.id ); tell( { k: 'gone', id: t.id, by: q.id } ); if ( told ) said( 'hit', q, t );

				}
				// (gold: whoever they touch. That's for the one who's touched to say, on their machine)
				for ( const o of all ) if ( o.star && o.id !== q.id && abs( R.gap( k.d, o.d ) ) < 2.8 && abs( R.across( k.d, k.u - o.u ) ) < 2.4 && abs( k.h - o.h ) < 1.6 && strike( k, 'star' ) ) said( 'hit', q, { kind: 'star', by: o.id } );

			}

		},
		use( who, all, back = false ) {

			const { k } = who, it = k.items[ 0 ]; if ( ! it || it.wait || k.out || k.dizzy ) return null; const id = it.id;
			if ( -- it.uses <= 0 ) k.items.shift();
			if ( id === 'dash' || id === 'dash3' ) give( k, 2 );
			else if ( id === 'bubble' ) k.bubble = 9; else if ( id === 'star' ) k.star = 7;
			else {

				const v = max( 0, speedAlong( k ) ), q = { id: `${ me }${ n ++ }`, kind: id, by: who.id, d: k.d, u: k.u, h: max( 0, k.h ) };
				if ( id === 'blaster' ) { const vd = v + 105; Object.assign( q, { kind: 'laser', d: k.d + 1.6, h: q.h + 0.8, vd, vu: vd * Math.tan( max( - 0.5, min( 0.5, k.a ) ) ), vh: k.mode === 2 ? max( - 60, min( 60, vd * k.vh / max( 15, v ) ) ) : 0, up: k.mode === 2 } ); }
				else if ( id === 'rockets' ) { who.side = - ( who.side ?? 1 ); const vd = v + 56; Object.assign( q, { kind: 'rocket', d: k.d + 1, u: k.u + who.side * RACK, h: q.h + 1.5, vd, vu: 30 * Math.sin( k.a ), vh: 6 } ); }
				else if ( id === 'shell' ) Object.assign( q, back ? { d: k.d - 3, vd: - 22, vu: 0 } : { d: k.d + 3, vd: max( TOP * 1.55, v + 14 ), vu: 14 * Math.sin( k.a ) }, { up: k.mode === 2 } );
				else if ( id === 'seeker' ) { let best = null; for ( const o of all ) if ( o.id !== who.id && o.d > k.d + 1 && ( ! best || o.d < best.d ) ) best = o; Object.assign( q, { d: k.d + 3, vd: max( TOP * 1.6, v + 14 ), vu: 0, at: best?.id ?? null, up: k.mode === 2 } ); }
				else if ( id === 'salt' ) { let best = null; for ( const o of all ) if ( o.id !== who.id && ( ! best || o.d > best.d ) ) best = o; Object.assign( q, { d: k.d + 2, h: q.h + 2, vd: TOP * 2, at: best?.id ?? null } ); }
				else Object.assign( q, { d: k.d - 3.2, vh: 0 } );
				add( q ); tell( { k: 'use', q } );

			}
			said( 'used', who, id ); return id;

		},
		swap( { k } ) { if ( k.items.length < 2 ) return false; k.items.push( k.items.shift() ); return true; },
		/** what their blaster's lined up on */
		lined: ( who, all ) => target( who.k, who.id, all ),
		/** the nearest thing that's coming at them */
		threat( { id, k } ) {

			// (near enough, or soon enough, and heading for them: whoever it was meant for)
			let best = null, soft = null; if ( k.out ) return null; const v = speedAlong( k );
			for ( const t of things ) {

				if ( t.kind === 'laser' || t.kind === 'rocket' ) continue; const ds = R.gap( k.d, t.d ), m = abs( ds ), du = R.across( k.d, t.u - k.u ); if ( abs( t.h - k.h ) > 3 && t.kind !== 'salt' ) continue;
				if ( ! t.vd ) { if ( REACH[ t.kind ] && ds < 0 && m < 12 + v && abs( du ) < REACH[ t.kind ] + 0.6 && ( t.by !== id || t.t > 0.9 ) && ( ! soft || m < soft.m ) ) soft = { kind: t.kind, m, u: du, ahead: true, soft: true }; continue; } // (lying in their way)
				if ( t.by === id && ( t.kind !== 'shell' || t.t < 0.9 ) ) continue; let far = m;
				if ( t.kind === 'salt' ) { const o = crowd.find( ( q ) => q.id === t.at ), blast = o && abs( R.gap( o.d, k.d ) ) < BLAST + 4 && t.near < 160; if ( t.at !== id && ! blast ) continue; far = t.at === id ? abs( k.d - t.d ) : m; }
				else if ( t.kind === 'seeker' && t.at === id ) { if ( ds < 0 || m > 130 ) continue; }
				else { const closing = ( t.vd - v ) * sign( ds ), s = m / max( 0.1, closing ), at = du + ( t.vu ?? 0 ) * s; if ( closing <= 0 || m > 90 || s > 4 || s > t.live || min( abs( du ), abs( at ) ) > 4.5 ) continue; }
				if ( ! best || far < best.m ) best = { kind: t.kind, m: far, u: du, ahead: t.kind !== 'salt' && ds < 0 };

			}
			for ( const o of crowd ) if ( o.star && o.id !== id ) { const ds = R.gap( k.d, o.d ), m = abs( ds ), its = o.k?.v !== undefined ? speedAlong( o.k ) : o.vd ?? 0; if ( m < 60 && ( m < 6 || ( its - v ) * ds > 0 ) && abs( R.across( k.d, o.u - k.u ) ) < 6 && ( ! best || m < best.m ) ) best = { kind: 'star', m, u: R.across( k.d, o.u - k.u ), ahead: ds < 0 }; }
			best ??= soft;
			return best;

		},
		hear( m, late = 0 ) {

			if ( ! R || ! m ) return;
			if ( m.k === 'gone' && typeof m.id === 'string' ) { const t = things.find( ( q ) => q.id === m.id ); drop( m.id, m.by ); if ( t && Number.isInteger( m.left ) && m.left > 0 && m.left < SHIELD ) said( 'shield', { id: m.by, k: t }, t, m.left ); }
			else if ( m.k === 'salts' && most() !== Infinity && Array.isArray( m.l ) ) claimed( m.l.slice( 0, most() ).filter( ( q ) => Array.isArray( q ) && typeof q[ 0 ] === 'string' && q[ 0 ].length < 24 && Number.isFinite( q[ 1 ] ) ) );
			else if ( m.k === 'use' && Object.hasOwn( LIVES, m.q?.kind ?? '' ) && [ [ m.q.d, 1e6 ], [ m.q.u, 60 ], [ m.q.h, 60 ] ].every( ( [ v, most ] ) => Number.isFinite( v ) && abs( v ) < most ) && typeof m.q.id === 'string' && ! things.some( ( t ) => t.id === m.q.id ) ) { const { id, kind, by, d, u, h, vd, vu, vh, at, up } = m.q, num = ( v, most ) => ( Number.isFinite( v ) ? max( - most, min( most, v ) ) : 0 ); add( { id, kind, by, d, u, h, vd: num( vd, 220 ), vu: num( vu, 120 ), vh: num( vh, 60 ), at, up: !! up }, min( 0.5, max( 0, late ) ) ); }

		},
		/** a driver of its own: what's worth being at, and when to use what it has */
		wants: ( who ) => ( d, u ) => {

			const { k } = who, { T } = R.leg( d ), s = R.wrap( d ), g = gone( T ); let c = 0;
			near( T.coins, s, 4, ( q, i ) => { if ( ! g.coins[ i ] && k.coins < COINS && abs( R.across( d, q.u - u ) ) < 1.7 && q.h - k.h < 3 ) c -= 1.2; } );
			near( T.boxes, s, 4, ( q, i ) => { if ( ! g.boxes[ i ] && ! full( k ) && abs( R.across( d, q.u - u ) ) < 1.6 && q.h - k.h < 3 ) c -= 7; } );
			if ( T.blasters.length && ! k.items.some( ( q ) => q.id === 'blaster' && q.uses > 5 ) ) near( T.blasters, s, 4, ( q, i ) => { if ( ! g.blasters[ i ] && abs( R.across( d, q.u - u ) ) < 1.6 && q.h - k.h < 3 ) c -= 7; } );
			for ( const t of things ) if ( ! t.vd && REACH[ t.kind ] && abs( R.gap( t.d, d ) ) < 5 && abs( R.across( d, t.u - u ) ) < REACH[ t.kind ] + 1 ) c += 9;
			return c;

		},
		think( who, all, dt, skill = 1 ) {

			const { k } = who; if ( ! k.items.length || k.items[ 0 ].wait || k.out ) { who.hold = 0.8 + 3 * rand(); return; }
			// (something's coming: most of the time they see it, and have what they can between it and them)
			const bad = W.threat( who ); if ( ! bad || bad.soft || bad.m > 40 ) who.saw = null; else { who.saw ??= rand() < 0.25 + 0.5 * skill; const i = who.saw && ! bad.ahead && ! k.bubble && ! k.star ? k.items.findIndex( ( q ) => ! q.wait && ( q.id === 'bubble' || q.id === 'decoy' || ( ( q.id === 'banana' || q.id === 'mine' ) && bad.kind !== 'salt' ) ) ) : - 1; if ( i >= 0 && bad.m < 28 ) { if ( i ) W.swap( who ); W.use( who, all, true ); who.saw = false; return; } }
			// (a blaster: fired as fast as they can while there's something ahead to hit; else whatever else they have comes first)
			const gun = k.items.findIndex( ( q ) => GUNS.has( q.id ) ), rocket = k.items[ gun ]?.id === 'rockets'; who.cool = max( 0, ( who.cool ?? 0 ) - dt ); who.calm = max( 0, ( who.calm ??= 4 + 20 * rand() ) - dt ); if ( gun >= 0 ) {

				const at = who.cool || k.dizzy ? null : rocket ? ( foe.at( k.d )?.ds > 4 ? 'mech' : null ) : target( k, who.id, all ); if ( at && ( at === 'mech' || ! who.calm ) ) { // (at each other only a few now and then)
					if ( at !== 'mech' && ( who.burst = ( who.burst ?? 3 ) - 1 ) <= 0 ) { who.burst = 1 + Math.floor( 3 * rand() ); who.calm = 18 + 18 * rand(); }
				 for ( let i = 0; i < gun; i ++ ) W.swap( who ); W.use( who, all ); who.cool = ( rocket ? 0.6 : 0.3 ) + 0.5 * ( 1 - skill ) + 0.2 * rand(); return; }
				if ( gun === 0 ) { if ( k.items.length < 2 ) return; W.swap( who ); if ( k.items[ 0 ].wait ) return; }

			}
			if ( ( who.hold -= dt ) > 0 ) return;
			const to = all.filter( ( o ) => o.id !== who.id ).map( ( o ) => ( { ds: R.gap( o.d, k.d ), du: R.across( k.d, o.u - k.u ) } ) ), id = k.items[ 0 ].id;
			const now = id === 'shell' ? to.some( ( o ) => o.ds > 4 && o.ds < 45 && abs( o.du ) < 1 + 2 * ( 1 - skill ) ) : id === 'banana' || id === 'mine' || id === 'slime' ? to.some( ( o ) => o.ds < - 3 && o.ds > - 30 ) : id === 'seeker' ? to.some( ( o ) => o.ds > 5 ) : id === 'dash' || id === 'dash3' ? ! k.boost && k.ground : id === 'bubble' || id === 'decoy' ? k.items.length > 1 : id === 'salt' ? who.place > 1 : true;
			if ( ( now && ! k.slide ) || rand() < dt * 0.05 ) { W.use( who, all ); who.hold = 0.8 + 2 * rand(); }

		}
	};
	return W;

}
