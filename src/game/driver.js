// A driver of its own. Ten times a second it looks at ways across the road ahead and takes the best: near its line, clear of holes, rocks
// and what's coming, through coins and boxes; where the way parts it picks one. In between it only steers for that, drifts round the
// sharp bends, leaps off waves, and flips when it's up for long enough.
//   const drive = createDriver( { skill (0 … 1), lane (m: how far to one side it keeps), rand } );   drive( T, k, wants? ) → what stepKart takes
//     wants: ( d, u ) → how much it would like to be there (coins, boxes: less than 0; what's been dropped: more), or nothing
import { turnRate, speedAlong, speedOver, arcFor, FLIP, G } from './kart.js';
import { DECK, arm, column, crumble, reel } from './course.js';
const { abs, min, max, sign, atan2, sqrt } = Math;
const SHORT = 0.45; // how often the best of them take one
export function createDriver( { skill = 1, lane = 0, rand = Math.random } = {} ) {

	const o = {}, sf = {}, bl = {}, i = { steer: 0, gas: 1, brake: false, drift: false, lift: 0, lost: false };
	let think = 0, to = 0, way = null, seen = null, slow = 0, bold = true, late = 0, roam = 0, stay = 0, cut = null, asked = null, lands = null;
	const line = ( T, d, ahead, w ) => max( - 1, min( 1, ahead * 26 ) ) * min( w, 9 ) * 0.55 * skill + lane * ( 1 - min( 1, abs( ahead ) * 26 ) );
	/** how bad it is to steer for u, seen from here */
	const cost = ( T, k, u, home, v, wants ) => {

		const fire = T.hoop( k.d, 48 ); let c = ( fire?.fire && skill > 0.5 && abs( u - fire.u ) < 1.6 ? - 9 : 0 ) + ( T.round( k.d ) ? 0.012 : 0.02 ) * ( u - home ) ** 2 + 0.012 * ( u - k.u ) ** 2;
		for ( const a of [ 5, 10, 16, 24, 34 ] ) {

			const d = k.d + a, x = k.u + ( u - k.u ) * min( 1, a / ( 6 + v * 0.45 ) ), s = T.surf( d, x, k.h + 0.4, sf ), near = 34 / ( a + 6 );
			if ( s.h === null ) { let up = false; for ( const q of T.near( T.wrap( d ) ).tops ) if ( q.ramp && abs( x - ( q.u ?? 0 ) ) < ( q.w ?? 99 ) - 1 ) up = true; if ( ! up ) c += 40 * near; }
			else for ( const e of [ - 1.7, 1.7 ] ) if ( T.surf( d, x + e, k.h + 0.4, sf ).h === null ) c += 12 * near;
			if ( T.block( d, x, k.h, bl ) ) c += 25 * near;
			const n = T.near( T.wrap( d ) ), S = T.wrap( d );
			for ( const q of n.rocks ) if ( q.h === undefined &&  abs( q.s - S ) < q.r + 5 && abs( T.across( d, q.u - x ) ) < q.r + 1.9 && k.h < 4 ) c += 30 * near;
			for ( const q of n.holes ) if ( q.every && S > q.s - 1 && S < q.s + q.len + 1 && abs( x - q.u ) < q.w + 0.9 ) { crumble( q, T.now() + a / v, bl ); if ( bl.fallen || bl.shake > 0.5 ) c += 40 * near; } // (a piece that will be gone by then)
			for ( const q of n.springs ) if ( abs( q.s - S ) < 5 && abs( q.u - x ) < q.r ) c -= 4 * skill;
			if ( skill > 0.55 || n.hazards.some( ( q ) => q.kind === 'slot' ) ) for ( const q of n.hazards ) { if ( skill <= 0.55 && q.kind !== 'slot' ) continue; /* (nobody misses a slot machine) */ T.where( q, T.now() + a / v, bl ); if ( q.kind === 'wall' ) { if ( bl.on && abs( bl.s - S ) < 9 && abs( bl.u - x ) > q.gate - 1.2 ) c += 20 * near; continue; } if ( q.kind === 'comet' || q.kind === 'rune' && ! bl.on ) continue; if ( q.kind === 'slot' ) { if ( q.s - S < 9 && q.s - S > - 6 && reel( q, column( q, x ), T.now() + max( 0, a + q.s - S ) / v ) < 0.8 ) c += 14 * near; continue; } if ( q.kind === 'flipper' ) { arm( q, T.now(), bl ); if ( abs( q.s + bl.s / 2 - S ) < 6 && ( q.u - x ) * q.side < q.long + 1.4 ) c += 14 * near; continue; } if ( q.kind === 'wheel' ) { if ( abs( q.s - S ) < 5 && T.spoke( q, x, 3.6, T.now() + a / v ) ) c += 10 * near; continue; } if ( q.kind === 'bomb' && ( bl.t < 0.9 || bl.t > 2.2 ) ) continue; if ( abs( bl.s - S ) < q.r + 6 && abs( bl.u - x ) < q.r + 1.8 && k.h < 4 ) c += q.kind === 'geyser' || q.kind === 'twister' ? - 4 : q.kind === 'bomb' ? 22 * near : bl.h > 3 && ( q.kind === 'stomp' || q.kind === 'axe' ) ? 6 : bl.h > 3 && q.kind === 'swing' || ( q.kind === 'spikes' || q.kind === 'hand' ) && ! bl.on ? 0 : 22 * near; }
			if ( T.pad( d, x ) && k.h < 1 ) c -= 3; if ( wants ) c += wants( d, x );

		}
		return c;

	};
	/** along a shortcut: held to its line, slower if it bends too sharply for them */
	const follow = ( T, k, q, v ) => {

		const s = T.wrap( k.d ), e = v / q.far( s ), x = s + e * 0.2, grip = turnRate( v ) * k.tune.turn; let aside = 0, first = 32; for ( const c of [ 0, 30 ] ) for ( const h of T.near( T.wrap( s + c ) ).hazards ) if ( h.kind === 'mine' && h.s > s - 2 && h.s - s < first ) { const off = h.u - q.u( h.s ); if ( abs( off ) < q.w ) { first = h.s - s; aside = - sign( off ) * max( 0, q.w - 3 ); } } // (round what lies on it)
		const most = max( ...[ 0.1, 0.35, 0.6, 0.9 ].map( ( t ) => abs( q.bend( s + e * t ) ) ) ) * v;
		const going = atan2( speedOver( k ), max( 1, speedAlong( k ) ) ), rate = q.bend( x ) * v + ( q.aim( s ) + atan2( ( q.u( s ) + aside - k.u ) * ( aside ? 0.1 : 0.07 ), 1 ) - going ) * 4;
		i.lift = 0; i.drift = ! k.ground && ! k.light && k.big && k.trick < 0.05 && k.vh > 4 && ! k.was; i.steer = k.ground || k.light ? max( - 1, min( 1, rate / max( 0.3, grip ) ) ) : 0; i.gas = most > grip * 0.95 ? 0 : 1; i.brake = most > grip * 1.05; return i;

	};
	return ( T, k, wants = null, dt = 1 / 120 ) => {

		const v = max( 4, k.v ), look = 7 + v * 0.5; i.lost = false;
		// (a shortcut: thought over once, a little before it; with a gap only at speed)
		const short = ( T.short( k.d + 60 ) ?? T.short( k.d ) ); if ( ! short || k.out || k.mode || k.dizzy ) { cut = null; if ( ! short ) asked = null; }
		else if ( short !== asked ) { asked = short; cut = rand() < SHORT * skill && ( short.gap ? k.v > 32 : k.boost < 0.6 ) ? short : null; }
		if ( cut ) { // (toward it as the road goes, then along it; not on it by where it leaves the road: they stay on the road)

			const s = T.wrap( k.d ), off = abs( k.u - cut.u( s ) ); if ( s > cut.to - 2 || s > cut.s && s < cut.from + 12 && off > 2.6 + 0.16 * max( 0, cut.from + 12 - s ) ) cut = null;
			else if ( s >= cut.s ) return follow( T, k, cut, v );

		}
		let ahead = 0, sharp = 0; for ( let q = 0; q < 5; q ++ ) { const c = T.frame( k.d + v * ( 0.15 + q * 0.22 ), k.u, o ).kr; ahead += c / 5; if ( abs( c ) > abs( sharp ) ) sharp = c; }
		T.frame( k.d + v * 0.1, k.u, o ); const kr = o.kr, w = o.w;
		const fly = k.mode === 2, sea = k.mode === 1, on = k.ground || fly, hoop = fly && skill > 0.5 ? T.hoop( k.d ) : null; // (flying: for the next hoop, if it's any good)
		const chain = fly ? T.air( k.d ) : null; if ( chain?.land && lands === null ) lands = rand() < 0.5; else if ( ! chain?.land ) lands = null; // (a road under them: down onto it, or on)
		i.lift = chain?.land && lands && abs( k.u ) < w - 1 ? - 1 : fly ? max( - 1, min( 1, ( ( hoop?.h ?? 3 ) - k.h ) * 0.7 - k.vh * 0.08 ) ) : 0;
		think -= dt;
		if ( think <= 0 && ! k.out ) {

			think = 0.1;
			// (where the way parts: one of them, by chance)
			const ways = T.lanes( k.d, 55 ); if ( ways.length && ways[ 0 ].q !== seen ) { seen = ways[ 0 ].q; const n = Math.floor( rand() * ( ways.length + 1 ) ); way = ways[ n ] ?? null; } if ( ! ways.length && ! way ) seen = null;
			const here = T.surf( k.d, k.u, k.h, sf ), deck = here.kind === DECK ? here.top : null; let home, half;
			if ( deck ) { const e = deck.at( min( deck.s + deck.len, T.wrap( k.d ) + look ) ); home = e.u + max( - 1, min( 1, lane ) ); half = max( 0.5, e.w - 1.3 ); }
			else if ( way && ways.some( ( q ) => q.q === way.q ) ) { home = way.u; half = way.w - 1; }
			else { way = null; home = cut ? cut.u( cut.s ) : line( T, k.d, ahead, w ); half = 0; }
			// (in a cave: anywhere round it, for a while; down to the floor again before it opens)
			const tube = T.round( k.d ); if ( tube ) { if ( ( stay -= 0.1 ) <= 0 ) { stay = 3 + 3 * rand(); roam = ( rand() * 2 - 1 ) * Math.PI * tube * min( 1, 0.4 + skill ); } home = k.u + T.across( k.d, ( T.round( k.d + 50 ) ? roam : 0 ) - k.u ); }
			if ( fly ) to = chain?.land && lands ? 0 : hoop ? hoop.u : home; else {

				let best = Infinity; const kept = to, pits = [ 0, 26 ].some( ( a ) => T.near( T.wrap( k.d + a ) ).holes.some( ( q ) => ! q.over ) ), all = half ? [ home, home - half * 0.7, home + half * 0.7, home - half * 0.35, home + half * 0.35 ] : [ home, k.u ]; if ( tube ) for ( let q = - 14; q <= 14; q += 2.8 ) all.push( k.u + q ); else if ( ! half ) for ( let q = - 6; q <= 6; q ++ ) all.push( q / 6 * ( w - 1.4 ) );
				if ( pits ) all.push( kept ); for ( const u of all ) { const c = cost( T, k, u, home, v, wants ) - ( pits && abs( u - kept ) < 0.8 ? ( tube ? 2 : 14 ) : 0 ); /* (a side once chosen is kept to, unless another's much better) */ if ( c < best ) { best = c; to = u; } }

			}
			bold = rand() < 0.5 + 0.5 * skill; late = 0.35 + 0.5 * rand();

		}
		slow = k.v < 5 && ! k.dizzy && ! k.out && ! k.spin && k.air < 1 ? slow + dt : 0; if ( slow > 2.2 ) { slow = 0; i.lost = true; }
		const want = atan2( T.across( k.d, to - k.u ), look ), going = atan2( speedOver( k ), max( 1, speedAlong( k ) ) );
		const rate = kr * v + ( want - going ) * 3.2, tight = abs( sharp ) * v;
		if ( sea ) { // (crouched, and up as a wave comes under it)

			const wave = T.swell( k.d + v * 0.1 ) > 0.7; i.drift = k.ground ? k.dip < late || ( ! wave && k.dip < 1 ) : false;

		} else if ( ! k.held ) i.drift = on && skill > 0.5 && tight > 0.62 && k.v > 20 && abs( rate ) > 0.55 && sign( rate ) === sign( sharp );
		else if ( k.slide ) i.drift = ! ( tight < 0.36 || rate * k.slide < - 0.1 || ( k.level >= 2 && tight < 0.5 ) );
		else i.drift = k.air < 0.6 && ! k.ground && k.mode !== 2;
		if ( ! k.held && ! k.soft && ! sea && ! fly && k.ground && skill > 0.4 && k.v > 31 && ! T.pit( k.d, k.u ) && T.pit( k.d + 2.6, k.u ) ) i.drift = true; // (a hole, and no way round it now: hopped)
		if ( ! k.ground && ! fly && k.big && ! k.slide ) { const under = T.floor( k.d + v * 0.4, k.u, k.h ) ?? 0, left = ( k.vh + sqrt( max( 0, k.vh * k.vh + 2 * G * max( 0, k.h - under ) ) ) ) / G; i.drift = bold && skill > 0.3 && k.trick < 0.05 && left > FLIP + 0.12 && ! k.was; }
		i.steer = k.slide ? k.slide * arcFor( rate * k.slide, k.tune.turn ) : i.drift && ! sea && k.ground ? sign( sharp ) : rate / max( 0.3, turnRate( v ) * k.tune.turn );
		i.steer = max( - 1, min( 1, i.steer ) ); i.brake = false; i.gas = 1;
		return i;

	};

}
