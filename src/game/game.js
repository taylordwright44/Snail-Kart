// The game: my kart, everyone else's, the camera, the laps. The race (race.js) says what time it is; my kart is only ever moved
// here, so it answers at once. Alone, the others are driven here too; online, the CPUs are, by whoever runs the race ( crew ).
import * as THREE from 'three/webgpu';
import { growTrackView } from '../render/track-view.js';
import { createWayView } from '../render/way-view.js';
import { createCourseView, createItemView } from '../render/course-view.js';
import { createCaves, createCaps, createFireflies, createSpores } from '../render/cave.js';
import { growWorld } from '../render/world.js';
import { growFairView } from '../render/fair-view.js';
import { growCanyon } from '../render/canyon-view.js';
import { growCasino } from '../render/casino-view.js';
import { growHaunted } from '../render/haunted-view.js';
import { growDeep } from '../render/deep-view.js';
import { growPalace } from '../render/palace-view.js';
import { growTemple } from '../render/temple-view.js';
import { growPark } from '../render/park-view.js';
import { createWindView } from '../render/wind-view.js';
import { createSpaceView, growTunnels } from '../render/space-view.js';
import { createKartView } from '../render/kart-view.js';
import { createFx } from '../render/fx.js';
import { THEMES } from '../render/themes.js';
import { createReady } from '../render/ready.js';
import { createPortal } from '../render/portal.js';
import { TRACKS, LATER, getTrack } from './tracks.js';
import { createRoute } from './route.js';
import { RIVALS, ALONE, MOST } from './rivals.js';
import { watched } from './watch.js';
import { newKart, stepKart, createDriver, bump, draft, give, putBack, TOW, lapOf, speedAlong, speedOver, DT, TOP } from './kart.js';
import { createRace, ranked, READY, SPEEDS, isLate } from './race.js';
import { createRev } from './rev.js';
import { COLORS, hex } from './colors.js';
import { CHARACTERS } from './characters.js';
import { sound } from './audio.js';
import { createItems, ITEMS, GUNS } from './items.js';
import { createFoes, BEAM, DASH, BLASTS, SWEEP, WAVE } from './mech.js';
import { tuned, PRESETS } from './tune.js';
import { clock as world, FALL, WARN } from './course.js';
import { saved, save } from './name.js';

const SPARKS = [ [ 0xffffff ], [ 0x4fc3ff, 0xffffff ], [ 0xff9a2e, 0xffe27a ], [ 0xff5fd0, 0xffffff ] ];
const { damp } = THREE.MathUtils;

export function createGame( { engine, input, me } ) {

	const { scene, camera } = engine, rush = engine.speedFx, mine = createKartView( scene ), views = new Map();
	let net = null, title = true, raced = 0, R = null, laid = '';
	const members = () => ( net ? net.session.members.map( ( m ) => ( { id: m.id, active: m.id === net.session.me || !! net.session.status.get( m.id )?.active } ) ) : [ { id: 'me', active: true } ] );
	/** colours nobody has first, then the rest */
	const spare = ( had ) => [ ...COLORS.filter( ( c ) => ! had.includes( c ) ), ...COLORS.filter( ( c ) => had.includes( c ) ) ];
	const myId = () => net?.session.me ?? 'me', M = createRace( { roster: members, tracks: TRACKS.length, later: LATER, wait: 25, colors: () => ( net ? spare( net.session.members.map( ( m ) => ( m.id === myId() ? me.color : m.look?.color ) ) ).slice( 0, MOST ) : [] ), color: ( id ) => hex( net?.gone.get( id )?.color ) ?? spare( members().map( ( m ) => net?.others.get( m.id )?.color ) )[ 0 ] } ), act = ( a ) => ( net ? net.act( a ) : M.act( 'me', a, { ownerId: 'me' } ) );

	const pushed = { t: 0, way: 0 }, horns = new Map(); let late = false, taken = '', asked = false, wantsIn = 0, bagged = '', bagAt = 0, stood = new Set(), seenAt = 0, honked = false, quiet = 0; // (late: only watching; seenAt: how far along whoever the picture follows is)
	 let k = newKart(), prev = { d: 0, u: 0, h: 0, a: 0 }, bots = [], acc = 0, key = '', phase = '', beep = 9, lap = 1, lapT = 0, laps = [], done = null, slung = 0, start = '', wrong = 0, puff = 0, shook = 0, jolt = 0, was = 0, order = [], auto = null, wants = null, had = false, swapped = false, beeps = 0, threat = null, nth = 0, over1 = false, over0 = 0, pops = 0, roll = 0, trigger = false, cool = 0, note = { text: '', t: - 9 };
	const fuses = new Map(), told = saved( 'told', {} ), tip = { key: '', t: 0 };
	const rev = createRev();
	const cam = { watch: null, on: new THREE.Vector3( 0, 0, 1 ), up: new THREE.Vector3( 0, 1, 0 ), snap: true, back: 0, orbit: 0 }, gate = createPortal( engine );
	// ---- the worlds: each track with its land, in a group of its own; one shown at a time (and another through a portal)
	// (built a bit at a time, each when it's wanted: ready.js)
	function* grow( i ) {

		const T = getTrack( i ), home = new THREE.Group(), theme = THEMES[ T.theme ], o = T.at( 0 ); home.visible = false; scene.add( home ); yield;
		yield* growTrackView( home, T ); createWayView( home, T ); yield; const caves = T.theme === 'space' ? yield* growTunnels( home, T ) : T.theme === 'bay' ? null : createCaves( home, T ); yield; const caps = createCaps( home, T ); if ( theme.lume ) { createSpores( home ); createFireflies( home, T ); } yield; const course = createCourseView( home, T, theme ), drops = createItemView( home ); yield;
		const w = { i, T, home, course, caves, caps, drops, wind: createWindView( home, T, theme ), fx: createFx( home, 420 ), tint: T.def.tint ?? 0xffffff, sun: new THREE.Vector3( o.x, o.y, o.z ) }; yield; w.land = yield* growWorld( home, T, theme ); yield; w.fair = yield* growFairView( home, T, w.land.land ); yield; w.space = T.theme === 'space' ? createSpaceView( home, T ) : null; w.canyon = T.theme === 'canyon' ? yield* growCanyon( home, T, w.land.land ) : null; w.casino = T.theme === 'casino' ? yield* growCasino( home, T ) : null; w.haunted = T.theme === 'haunted' ? yield* growHaunted( home, T, w.land.land ) : null; w.deep = T.theme === 'bay' ? yield* growDeep( home, T, w.land.land ) : null; w.palace = T.theme === 'peaks' ? yield* growPalace( home, T ) : null; w.park = T.def.mood !== undefined ? yield* growPark( home, T, w.land.land, w.land.stood ) : null; w.temple = T.theme === 'jungle' ? yield* growTemple( home, T, theme ) : null; return w;

	}
	// (what's wanted: in the lobby the track that's picked, then those its portals would lead to; in a race, its own)
	const calm = () => title || M.state.phase === 'lobby', needs = () => [ ...new Set( calm() ? [ M.state.opts.track, ...( title ? [] : M.state.next ) ] : [ ...M.state.route, ...( M.state.phase === 'final' ? M.state.next : [] ) ] ) ];
	const ready = createReady( { engine, grow, needs: () => needs(), before: ( w ) => { if ( ! main ) { for ( const v of extras ) w.home.add( v.root ); gate.put( w.home, w.T ); w.home.add( mine.root ); mine.at = w; } } } ), { worlds } = ready, worldOf = ( i ) => worlds.get( i );
	let extras = [], toldOf = '', toldAt = 0;
	/** everyone's told once the next race's tracks are here (or this one's) */
	const loaded = ( now ) => { if ( title ) return; const S = M.state, r = S.phase === 'ready' ? S.route : S.next, key = r.join(); if ( S.phase === 'race' || S.players[ myId() ]?.has === key || ( toldOf === key && now - toldAt < 700 ) || r.some( ( i ) => ! worlds.has( i ) && ! ready.broken.has( i ) ) ) return; toldOf = key; toldAt = now; act( { type: 'loaded', key } ); };
	const at = ( d ) => worldOf( R.route[ R.leg( d ).i ] ), dwell = ( v, d ) => { const w = at( d ); v.armed = ! title && F.arms( d ); if ( v.at !== w ) { v.at = w; w.home.add( v.root ); } };
	const show = ( w ) => { for ( const o of worlds.values() ) o.home.visible = o === w; engine.theme( w.T.theme ); engine.light( w.sun.x, w.sun.y, w.sun.z ); };
	const lay = ( route ) => { const s = route.join(); if ( laid === s ) return true; if ( route.some( ( i ) => ! worlds.has( i ) ) ) return false; laid = s; R = createRoute( route.map( getTrack ) ); R.route = route; key = ''; return true; };
	// ---- what's picked up and thrown (items.js), and what's said about it
	const say = ( text ) => { note = { text, t: performance.now() }; }, nameOf = ( id ) => ( id === myId() ? 'you' : bots.find( ( b ) => b.id === id )?.name ?? net?.others.get( id )?.name ?? 'someone' ), teach = ( key ) => { if ( done !== null || late || auto || told[ key ] || tip.t > 0 ) return; told[ key ] = 1; save( 'told', told ); tip.key = key; tip.t = 5; }; // (each thing once, ever)
	const BY = { banana: 'Slipped!', mine: 'Boom!', shell: 'Shelled!', seeker: 'Shelled!', star: 'Flattened!', slime: 'Slimed!', cross: 'Ouch!', salt: 'Salted!', roll: 'Bowled over!', stomp: 'Squashed!', bomb: 'Bombed!', wall: 'Smack!', swan: 'Honk!', train: 'Choo choo!', crossing: 'Choo choo!', wheel: 'Clonk!', car: 'Beep beep!', die: 'Bad roll!', orb: 'Clack!', slot: 'No luck!', comet: 'Comet!', laser: 'Blasted!', beam: 'Zapped!', blast: 'Boom!', wave: 'Shocked!', ghost: 'Boo!', waltz: 'Boo!', axe: 'Chopped!', hand: 'Grabbed!', bat: 'Batted!', coffin: 'Dead end!', swing: 'Clang!', clam: 'Snapped up!', rune: 'Incinerated!', jelly: 'Stung!', arm: 'Slammed!', fire: 'Fireball!', bite: 'Chomped!' }, TINT = { shell: [ 0x37b24d, 0xb2f2bb ], seeker: [ 0xe8362f, 0xffffff ], banana: [ 0xffd21f, 0xfff3b0 ], mine: [ 0xffe27a, 0xff8a1f, 0x3a4152 ], slime: [ 0x8ce04a, 0xd3ff9e ], star: [ 0xffd23f, 0xffffff ], decoy: [ 0xff9a2e, 0xfff4e0 ], salt: [ 0xffffff, 0xdfe9f5 ], laser: [ 0x4dff7a, 0xeafff0 ] };
	const hurt = ( by ) => { sound.ouch(); jolt = 1; mine.hit(); say( R.leg( k.d ).T.def.by?.[ by ] ?? BY[ by ] ?? 'Ouch!' ); }, who = { get id() { return myId(); }, get k() { return k; }, place: 1, of: 1, hold: 1 };
	// (what fights back: the mech in space's great tube, the eye over hell: mech.js. foe: which of them is there where I'm looking)
	const foe = () => { const q = F.seen( seenAt ); return q && ( q.kind === 'mech' || q.on || q.view.down && q.view.fell < 6 ) ? q : null; }, F = createFoes( { tell: ( m ) => net?.tell( { ...m, n: M.state.n & 65535, t: M.clock() } ), said( what, q, x, f ) {

		const V = f.view, eye = f.kind === 'eye', w = V && [ ...worlds.values() ].find( ( o ) => o.T === V.T ), here = f.in( seenAt ), body = w && ( eye ? w.park?.eye : w.space );
		if ( what === 'struck' ) { spray( q.k.d, q.k.u, q.k.h + 0.6, { n: 26, speed: 7, up: 4, size: 0.14, life: 0.7, colors: [ 0xff5fc8, 0xffe27a, 0xffffff ] } ); if ( q === who ) hurt( x ); }
		else if ( what === 'dent' ) { body?.dent(); if ( here ) w?.fx.burst( ...V.T.place( V.s - 2, V.u, V.h ), { n: 8, speed: 9, up: 1, size: 0.22, life: 0.45, g: 1, colors: TINT.laser } ); if ( x === myId() ) sound.dent(); }
		else if ( what === 'down' ) { body?.down(); if ( here ) { sound.boom( 0.7 ); sound.boost(); sound.goal(); jolt = 1; w?.fx.burst( ...V.T.place( V.s, V.u, V.h ), { n: 120, speed: 22, up: 4, size: 0.5, life: 1.6, g: 2, colors: [ 0xff8a1f, 0xffe27a, 0xffffff, 0x7a4dff ] } ); } }
		else if ( what === 'back' ) { if ( here ) say( eye ? 'It\'s back!' : 'The mech is back!' ); }
		else if ( what === 'wakes' ) { if ( eye && here && ! title ) { say( 'The Eye has seen you' ); sound.roar(); jolt = 1; } }
		else if ( what === 'attack' && here && ! title ) { sound.charge( ( { beam: BEAM.warn, sweep: SWEEP.warn, blast: 0.5, wave: WAVE.warn, dash: DASH.warn } )[ x ] / pace() ); if ( x === 'dash' ) sound.roar(); teach( eye ? 'eye' : 'mech' ); }

	} } );
	const W = createItems( { foe: F, most: () => ( M.state.opts.salted ? M.state.opts.salts : Infinity ), tell: ( m ) => net?.tell( { ...m, n: M.state.n & 65535, t: M.clock() } ), said( what, q, x, by ) {

		const me = q === who, at = q?.k ?? x, near = Math.max( 0, 1 - Math.abs( ( at?.d ?? 0 ) - seenAt ) / 60 );
		if ( what === 'coin' ) { if ( me ) { pops ++; sound.coin( k.coins ); spray( k.d + 1, k.u, k.h + 0.8, { n: 5, speed: 3, up: 2, size: 0.09, life: 0.4, colors: [ 0xffd23f, 0xfff3b0 ] } ); } }
		else if ( what === 'box' ) { if ( near ) spray( q.k.d + 1, q.k.u, q.k.h + 1, { n: 22, speed: 6, up: 3, size: 0.13, life: 0.6, colors: COLORS } ); if ( me ) sound.box(); }
		else if ( what === 'got' ) { if ( me ) { sound.got(); teach( 'item' ); } }
		else if ( what === 'armed' && ! x ) { if ( me ) { sound.knock( 4 ); sound.box(); teach( 'rockets' ); } }
		else if ( what === 'dropped' ) { if ( me ) { sound.knock( 2 ); trigger = false; } }
		else if ( what === 'shield' ) { const v = me ? mine : bots.find( ( b ) => b.id === q.id )?.view ?? views.get( q.id ); v?.guard( by ); if ( me ) { jolt = Math.max( jolt, 0.3 ); if ( by === 1 ) say( 'Shield low!' ); } if ( me || x.by === myId() ) sound.ward( by, me ? 1 : 0.6 * near ); }
		else if ( what === 'charged' ) { if ( me && R.leg( k.d ).T.blasters.length ) { sound.shield(); mine.guard( 3 ); } }
		else if ( what === 'used' && x === 'rockets' ) return;
		else if ( what === 'broke' && x.kind === 'rocket' ) { if ( x.live > 0 && near ) { spray( x.d, x.u, x.h, { n: 20, speed: 13, up: 2, size: 0.3, life: 0.45, g: 3, colors: [ 0xffc02e, 0xff7a1a, 0xff3a10, 0x4a3a40 ] } ); sound.boom( 0.14 * near ); } }
		else if ( what === 'armed' ) { spray( x.s + R.leg( q.k.d ).from, x.u, x.h, { n: 18, speed: 6, up: 3, size: 0.13, life: 0.6, colors: TINT.laser } ); if ( me ) { sound.box(); teach( 'blaster' ); } }
		else if ( what === 'used' && x === 'blaster' ) { if ( me ) sound.zap(); else if ( near > 0.5 ) sound.zap( 0.35 * near ); }
		else if ( what === 'broke' && x.kind === 'laser' ) { if ( near && by ) spray( x.d, x.u, x.h, { n: 14, speed: 10, up: 2, size: 0.2, life: 0.4, colors: TINT.laser } ); }
		else if ( what === 'used' ) { if ( me ) { if ( x === 'bubble' ) sound.shield(); else if ( x === 'star' ) sound.gold(); else if ( x.startsWith( 'dash' ) ) sound.boost(); else if ( x === 'salt' ) sound.launch(); else if ( x === 'decoy' ) { sound.shield(); teach( 'guard' ); } else sound.lob(); } else if ( near > 0.3 && ! /dash|bubble|star/.test( x ) ) sound.lob( near * 0.7 ); }
		else if ( what === 'hit' ) { spray( q.k.d, q.k.u, q.k.h + 0.6, { n: 26, speed: 7, up: 4, size: 0.14, life: 0.7, colors: TINT[ x.kind ] } ); if ( me ) hurt( x.kind ); else if ( near ) sound.knock( 6 * near ); }
		else if ( what === 'blocked' ) { if ( me ) { say( 'Blocked!' ); sound.got(); sound.pop(); spray( k.d, k.u, k.h + 0.8, { n: 26, speed: 8, up: 3, size: 0.15, life: 0.6, colors: [ 0xff9a2e, 0xffe9c2, 0xffffff ] } ); } }
		else if ( what === 'broke' ) { if ( x.kind === 'salt' || x.kind === 'mine' ) { if ( near ) { sound.boom( near ); jolt = Math.max( jolt, near * 0.7 ); } spray( x.d, x.u, x.h + 0.5, { n: 90, speed: 14, up: 7, size: 0.2, life: 1.1, colors: TINT[ x.kind ] } ); } if ( near ) spray( x.d, x.u, x.h + 0.5, { n: 16, speed: 6, up: 3, size: 0.12, life: 0.5, colors: TINT[ x.kind ] } ); if ( by && by !== myId() && x.by === myId() ) { say( `Got ${ nameOf( by ) }!` ); sound.got(); } }

	} } );
	const everyone = () => { const l = late ? [] : [ { id: who.id, d: k.d, u: k.u, h: k.h, star: k.star, k } ]; for ( const b of bots ) l.push( { id: b.id, d: b.k.d, u: b.k.u, h: b.k.h, star: b.k.star, k: b.k } ); if ( net ) for ( const q of net.others.values() ) if ( q.shown && q.st.n === ( M.state.n & 65535 ) ) l.push( { id: q.id, d: q.shown.d, u: q.shown.u, h: q.shown.h, vd: q.shown.vd, star: q.st.e & 8, k: { out: q.st.o } } ); return l.filter( ( q ) => ! q.k.out ); };
	/** what's worth being at, or clear of, to a driver of its own */
	const wish = ( q ) => { const a = W.wants( q ); return ( d, u ) => a( d, u ) + F.wants( d, u, q.k.items.some( ( o ) => o.id === 'blaster' ) ); };
	let wet0 = false; // (my eye's under the sea)
	let main = null, beyond = null; // (the world my eye is in; and [ this, that ] where there's a portal between them ahead)
	/** sparks at a place on the road, in the world it's in: up is the road's */
	const GORE = { 0x9fe4ff: 0xe0283c, 0xc9f3ff: 0xe0283c, 0x58dcd2: 0x8f0a1b }, gory = ( d ) => { const l = R.leg( d ), T = l.T; return T.theme === 'haunted' && !! T.inside( T.seas, T.wrap( d - l.from ) ); }, EMBER = { 0x9fe4ff: 0xff7a12, 0xc9f3ff: 0xff7a12, 0x58dcd2: 0xf0480c }, spray = ( d, u, h, how ) => at( d ).fx.burst( ...R.place( d, u, h ), { ...how, ...( how.colors?.some( ( c ) => EMBER[ c ] ) && R.leg( d ).T.theme === 'hell' ? { colors: how.colors.map( ( c ) => EMBER[ c ] ?? 0xffd23a ) } : {} ), ...( how.colors?.some( ( c ) => GORE[ c ] ) && gory( d ) ? { colors: how.colors.map( ( c ) => GORE[ c ] ?? 0xff7a78 ) } : {} ), over: R.frame( d, u, spot ).n } ), spot = {}; // (there it's a river of blood)
	/** one of the game's own drivers, on the grid; its view, if there's one already */
	const rival = ( i, id, color, slot, view = null ) => { const [ name, skill, pace, who, tune ] = RIVALS[ i ], g = R.grid( slot ), b = { id, i, name, color, pace, skill, k: newKart( g.d, g.u, tuned( PRESETS[ tune ][ 1 ] ) ), drive: createDriver( { skill, lane: ( i % 6 - 2 ) * 1.3 } ), view: view ?? createKartView( scene, who ), done: null, best: null, lapT: 0, lap: 1, hold: 2 }; b.view.color = color; b.wants = wish( b ); return b; };
	/** a kart as it was last heard of ( st: pack.js; at: where it's got to since ), its coins and items kept in p: gone on with from here */
	const goOn = ( k, st, at, p ) => {

		const v = at.vd / pace(), u = at.vu / pace(), c = Math.cos( at.a ), s = Math.sin( at.a );
		Object.assign( k, { d: at.d, s: R.wrap( at.d ), u: at.u, h: at.h, a: at.a, v: v * c + u * s, w: u * c - v * s, vh: st.vh / pace(), ground: !! st.g, mode: at.mode, wings: at.mode === 2, steer: st.st, boost: st.b ? 0.6 : 0, turns: st.k >> 3, flip: st.k & 7, dizzy: st.e & 2 ? 0.5 : 0, bubble: st.e & 4 ? 4 : 0, star: st.e & 8 ? 3 : 0, coins: p.c ?? 0, items: ( p.i ?? [] ).filter( ( [ id ] ) => Object.hasOwn( ITEMS, id ) ).map( ( [ id, uses ] ) => ( { id, uses, wait: 0 } ) ) } );
		if ( st.o ) putBack( R, k, k.d ); return k;

	};
	/** online, the CPUs: driven here if I run the race, from where whoever did it before had got to with them; let go when someone else does */
	const crew = () => {

		const { players, phase, n } = M.state, mineNow = M.running && phase !== 'lobby', now = performance.now();
		for ( const b of [ ...bots ] ) if ( ! mineNow || ! Object.hasOwn( players, b.id ) ) { bots.splice( bots.indexOf( b ), 1 ); if ( Object.hasOwn( players, b.id ) ) { const o = net.rival( b.id ); Object.assign( o, { st: { ...poseOf( b.k ), n: n & 65535, t: M.clock() }, at: now, fresh: false, shown: null } ); views.set( b.id, b.view ); } else b.view.dispose(); }
		if ( mineNow ) for ( const id in players ) { const p = players[ id ]; if ( p.cpu === undefined || bots.some( ( b ) => b.id === id ) ) continue;

			const o = net.others.get( id ) ?? net.gone.get( p.was ), b = rival( p.cpu, id, p.color, p.slot ?? p.cpu, views.get( id ) ?? null ); views.delete( id ); net.others.delete( id );
			if ( o?.st && o.st.n === ( n & 65535 ) ) goOn( b.k, o.st, o.shown ?? o.st, p ); Object.assign( b, { done: p.done, best: p.best, lapT: p.at ?? 0, lap: Math.max( 1, lapOf( R, b.k ) ) } ); bots.push( b );

		}

	};
	/** let into the race, in a CPU's place: with all it had, from where it was */
	const seat = ( p ) => {

		const b = bots.find( ( q ) => q.id === p.took ), o = net.others.get( p.took ), st = b ? poseOf( b.k ) : o?.st; k = newKart( 0, 0, tuned( me.tune ) ); if ( st ) goOn( k, st, b ? st : o.shown ?? st, p ); else putBack( R, k, 0 );
		Object.assign( k, { ghost: 1.8, dizzy: 0 } ); Object.assign( prev, { d: k.d, u: k.u, h: k.h, a: k.a } ); lap = Math.max( 1, lapOf( R, k ) ); lapT = p.at ?? 0; laps = []; done = null; auto = null; cam.watch = null; cam.snap = true; seenAt = k.d; rev.reset(); sound.got(); say( 'You\'re driving!' );

	};
	/** ask for the place of the CPU I'm watching */
	const take = () => { if ( hud.take && performance.now() - wantsIn > 600 ) { wantsIn = performance.now(); act( { type: 'take', n: M.state.n, id: cam.watch } ); } };
	const line = () => { // (everyone to the start, all of them the same way round)

		const S0 = M.state, ids = net ? [ ...net.session.members ].sort( ( a, b ) => a.order - b.order ).map( ( m ) => m.id ) : [ 'me' ], slot = net ? S0.players[ myId() ]?.slot ?? Math.max( 0, ids.indexOf( myId() ) ) : ALONE, g = R.grid( slot );
		k = newKart( g.d, g.u, tuned( me.tune ) ); Object.assign( prev, { d: k.d, u: k.u, h: 0, a: 0 } ); lap = 1; lapT = 0; laps = []; done = null; slung = 0; tip.t = 0; start = ''; note = { text: '', t: - 9 }; W.start( R ); F.start( R, pace() ); wants = wish( who ); over0 = 0; rev.reset(); wrong = 0; cam.snap = true; cam.watch = null; seenAt = k.d; auto = null; rush.update( 9, 0, false );
		for ( const b of bots ) b.view.dispose(); bots = [];
		if ( ! net && ! title && M.state.phase !== 'lobby' ) { const free = COLORS.filter( ( c ) => c !== me.color ); bots = RIVALS.slice( 0, ALONE ).map( ( _, i ) => rival( i, `bot${ i }`, free[ i * 2 % free.length ], i ) ); }

	};
	const hud = { phase: 'title', place: 1, of: 1, lap: 1, laps: 3, time: 0, speed: 0, level: 0, charge: 0, wrong: false, order: [] };
	// (how fast it's all driven: a kart's own steps are made that much longer, so every line, jump and drift is the same, only sooner)
	const pace = () => ( title ? 1 : SPEEDS[ M.state.opts.speed ?? 1 ][ 1 ] );
	const poseOf = ( q, d = q.d, u = q.u, h = q.h, a = q.a ) => ( { d, u, h, a, vd: speedAlong( q ) * pace(), vu: speedOver( q ) * pace(), vh: q.vh * pace(), w: q.w, st: q.steer, s: q.slide, l: q.level, g: q.ground ? 1 : 0, b: q.boost ? 1 : 0, o: q.out ? 1 : 0, mode: q.mode, dip: q.dip, e: ( q.mode === 2 ? 1 : 0 ) | ( q.dizzy ? 2 : 0 ) | ( q.bubble ? 4 : 0 ) | ( q.star ? 8 : 0 ) | ( q.slime ? 16 : 0 ), k: ( q.turns & 31 ) << 3 | q.flip } );
	/** how its nose points, on whatever it's on */
	const rising = ( q ) => { if ( ! q.ground ) return 0; const a = R.floor( q.d - 0.8, q.u, q.h + 0.5 ), b = R.floor( q.d + 0.8, q.u, q.h + 0.5 ); return a === null || b === null ? 0 : - Math.max( - 0.5, Math.min( 0.5, ( b - a ) / 1.6 ) ); };
	const v3 = new THREE.Vector3(), eye = new THREE.Vector3(), go = new THREE.Vector3(), o = {}, side = new THREE.Vector3();

	const lean = ( dt ) => cam.up.lerp( v3.fromArray( o.n ).lerp( THREE.Object3D.DEFAULT_UP, 0.4 * ( 1 - o.ride ) ), 1 - Math.exp( - ( 5 + 4 * o.ride ) * pace() * dt ) ).normalize(), m4 = new THREE.Matrix4();
	/** through a portal: what the camera remembers goes along */
	const crossed = ( a, b, v = mine, p = k ) => { gate.map( a.T, b.T, m4 ); cam.on.transformDirection( m4 ); cam.up.transformDirection( m4 ); v.up.transformDirection( m4 ); if ( done === null || v !== mine ) { if ( v === mine && b.T.theme === 'hell' ) sound.scratch(); else sound.warp(); spray( p.d + 1, p.u, p.h + 0.6, { n: 40, speed: 9, up: 3, size: 0.13, life: 0.7, colors: [ b.tint, 0xffffff ] } ); } };

	/** someone's horn: heard from where they are, and seen */
	const honk = ( id, p, near ) => { let n = 0; for ( const c of String( id ) ) n = ( n * 31 + c.charCodeAt( 0 ) ) % 997; sound.horn( near, 0.84 + 0.34 * n / 997 ); spray( p.d + 1.2, p.u, p.h + 1.1, { n: 7, speed: 4, up: 2.5, size: 0.12, life: 0.5, g: 1, colors: [ 0xffd23f, 0xffffff ] } ); };
	/** one of a track's own mines, under someone (not one that was dropped: items.js) */
	const blown = ( q ) => { const l = R.leg( q.d ), near = Math.max( 0, 1 - Math.abs( q.d - seenAt ) / 90 ); if ( at( q.d ).fair?.boom( q.d - l.from, q.u ) && near ) { sound.boom( near * 0.8 ); spray( q.d, q.u, q.h + 0.5, { n: 60, speed: 12, up: 7, size: 0.2, life: 0.9, colors: [ 0xffe27a, 0xff8a1f, 0x3a4152 ] } ); } };
	function step( inp, others, free, hit ) {

		Object.assign( prev, { d: k.d, u: k.u, h: k.h, a: k.a } );
		if ( ! free ) return;
		const level = k.level, dry = ! k.out, turns = k.turns; stepKart( R, k, auto ? auto( R, k, done === null ? wants : null ) : inp, DT * pace() ); if ( k.turns !== turns ) pushed.t = 0;
		if ( k.linked ) { sound.spark( Math.max( 1, k.level ) ); spray( k.d, k.u, k.h + 0.2, { n: 14, speed: 5, up: 1.5, life: 0.45, colors: SPARKS[ Math.max( 1, k.level ) ] } ); }
		if ( dry && k.out ) { input.pad.hit( 0.75 ); const w = at( k.d ), [ x, , z ] = R.place( k.d, k.u, - 3 ), l = w.land.land, wet = l.water !== undefined ? l.heightAt( x, z ) < l.water : l.lake( x, z ) < 1; sound.fall(); if ( wet ) { sound.splash(); spray( k.d, k.u, - 1.2, { n: 70, speed: 6, up: 8, size: 0.2, life: 1.2, g: 16, colors: [ 0xffffff, 0x9fe4ff, 0x35b6e6 ] } ); } }
		if ( k.turns !== turns ) { sound.flip(); spray( k.d, k.u, k.h + 0.7, { n: 10, speed: 4, up: 0, size: 0.1, life: 0.4, g: 1, colors: [ 0xffffff, 0x9fe4ff, 0xffe27a ] } ); }
		if ( k.did ) { sound.tricks( k.did ); sound.boost(); if ( k.did > 1 ) say( [ 'Double flip!', 'Triple flip!', 'Unreal!' ][ Math.min( 2, k.did - 2 ) ] ); spray( k.d, k.u, k.h + 0.3, { n: 16 + 8 * k.did, speed: 7, up: 3, size: 0.13, life: 0.6, colors: [ 0xffd23f, 0x4fc3ff, 0xff5fd0, 0xffffff ] } ); }
		if ( k.botched ) { sound.botch(); jolt = Math.max( jolt, 0.6 ); }
		if ( k.sprung ) { const l = R.leg( k.d ); at( k.d ).caps?.bounce( k.d - l.from, k.u ); sound.spring( Math.min( 12, k.sprung * 0.6 ) ); spray( k.d, k.u, k.h, { n: 14, speed: 5, up: 3, life: 0.5, colors: [ 0xffffff, 0xffe27a ] } ); }
		if ( k.leapt ) { sound.jump( true ); sound.splash(); spray( k.d, k.u, k.h, { n: 34, speed: 5, up: 7, size: 0.16, life: 0.8, g: 14, colors: [ 0xffffff, 0x9fe4ff, 0x58dcd2 ] } ); }
		if ( k.big && ! k.ground && k.mode !== 2 && over0 !== 1 ) teach( 'flip' ); over0 = k.big && ! k.ground ? 1 : 0;
		if ( k.burst ) { sound.boom( 0.2 ); spray( k.d, k.u, 2.4, { n: 60, speed: 11, up: 5, size: 0.24, life: 1, colors: [ 0xff5fa2, 0x2fa8e8, 0xffb52e, 0xffffff ] } ); }
		if ( k.holed ) { sound.holed(); sound.boost(); say( 'Clean through!' ); }
		if ( k.paid ) { sound.holed(); sound.boost(); say( 'JACKPOT!' ); spray( k.d + 2, k.u, 2, { n: 50, speed: 9, up: 7, size: 0.2, life: 1, g: 9, colors: [ 0xffd23f, 0xffb52e, 0xfff3b0 ] } ); }
		const over2 = k.mode === 2 && !! R.leg( k.d ).T.air( k.d - R.leg( k.d ).from + 110 )?.land; if ( over2 && ! over1 ) { tip.t = 0; teach( 'land' ); } over1 = over2; // (a road ahead under them: theirs to take)
		if ( k.ramped ) { sound.spring( 8 ); sound.boost(); say( R.leg( k.d ).T.theme === 'canyon' ? 'Train hop!' : 'Truck ramp!' ); }
		if ( k.flung ) { sound.spring( 9 ); jolt = 1; say( 'Flipped!' ); }
		if ( k.dinged ) { sound.ding(); spray( k.d, k.u, k.h + 1, { n: 14, speed: 7, up: 3, size: 0.14, life: 0.4, colors: [ 0xff5fc8, 0x35d6ff, 0xffe14a ] } ); }
		if ( k.wheeled ) { sound.holed(); sound.boost(); say( 'Through the wheel!' ); }
		if ( k.hurt === 'swan' || k.hurt === 'train' || k.hurt === 'crossing' || k.hurt === 'car' ) { if ( R.leg( k.d ).T.theme === 'canyon' ) sound.whistle( 1 ); else sound.honk(); } if ( k.hurt === 'ghost' || k.hurt === 'waltz' ) sound.boo(); if ( k.hurt === 'swing' && R.leg( k.d ).T.theme === 'haunted' ) sound.bell( 1 ); if ( k.hurt === 'mine' ) blown( k );
		if ( k.hurt ) { hurt( k.hurt ); spray( k.d, k.u, k.h + 0.6, { n: 20, speed: 7, up: 4, size: 0.13, life: 0.6, colors: [ 0xffd23f, 0xffffff ] } ); }
		if ( k.turned ) { // (a boat, a plane, a kart again)

			sound.change( k.mode ); if ( k.mode === 2 ) teach( 'fly' ); else if ( k.mode === 1 ) teach( 'sea' );
			spray( k.d, k.u, k.h + 0.4, k.mode === 1 ? { n: 40, speed: 5, up: 5, size: 0.16, life: 0.8, g: 14, colors: [ 0xffffff, 0x9fe4ff, 0x58dcd2 ] } : { n: 22, speed: 5, up: 2, life: 0.5, size: 0.12, colors: [ 0xffffff, 0xffe27a ] } ); if ( k.mode === 1 ) sound.splash();

		}
		if ( k.fired ) { sound.flame(); spray( k.d + 1, k.u, k.h + 0.8, { n: 46, speed: 9, up: 3, size: 0.17, life: 0.7, g: 1, colors: [ 0xff4a12, 0xffa21f, 0xfff0a0 ] } ); }
		if ( k.hooped ) { sound.hoop(); sound.boost(); spray( k.d + 1, k.u, k.h + 0.8, { n: 26, speed: 7, up: 1, size: 0.13, life: 0.6, g: 2, colors: [ 0xffd23f, 0xffffff ] } ); }
		if ( k.level > level ) sound.spark( k.level );
		if ( k.gave ) { sound.boost(); }
		if ( k.padded && ! was ) sound.pad(); was = k.padded;
		if ( k.hit > 3 ) { sound.knock( Math.min( 9, k.hit ) ); jolt = Math.max( jolt, Math.min( 1, k.hit / 16 ) ); spray( k.d, k.u + Math.sign( k.u ) * 0.8, k.h + 0.5, { n: 8, speed: 5 } ); if ( k.hit > 7 ) mine.hit(); }
		if ( k.landed > 5 && k.mode === 1 ) { sound.splash(); spray( k.d, k.u, k.h + 0.1, { n: 30, speed: 6, up: 4, size: 0.15, g: 14, colors: [ 0xffffff, 0x9fe4ff ] } ); } else if ( k.landed > 5 ) { sound.knock( 3 ); spray( k.d, k.u, k.h + 0.1, { n: 8, speed: 4, up: 1, colors: [ 0xf0e6c8, 0xffffff ] } ); }
		draft( R, k, others, DT * pace() ); if ( k.slung ) { sound.sling(); slung = 1.1; }
		if ( hit ) for ( const q of others ) { const h = bump( R, k, q ); if ( h > 2 ) { sound.slam( h ); jolt = Math.max( jolt, Math.min( 0.8, 0.25 + h * 0.05 ) ); spray( ( k.d + q.d ) / 2, ( k.u + q.u ) / 2, k.h + 0.7, { n: 8 + Math.min( 20, h * 3 ), speed: 7, up: 3, size: 0.12, life: 0.45, colors: [ 0xffffff, 0xffe27a, 0xff9a2e ] } ); }
			if ( k.shoved ) { if ( k.shoved >= 3 ) mine.hit(); if ( k.shoved >= 3 ) spray( k.d, k.u, k.h + 0.8, { n: 10, speed: 5, up: 6, size: 0.13, life: 0.8, colors: [ 0xffd23f ] } ); k.shoved = 0; } if ( k.won ) { if ( k.won >= 3 ) { pops ++; sound.coin( k.coins ); } if ( k.bashed > 1.15 ) sound.boost(); k.won = false; } }

	}

	function frame( dt, now ) {

		const S = M.state, paused = net ? net.session.authority === null : false; if ( ! title ) M.update( dt, paused );
		const inp0 = input.read(); ready.pump(); loaded( now ); late = ! title && !! net && isLate( S, myId() );
		const laidOut = lay( calm() ? [ S.opts.track ] : S.route ), first = TRACKS[ calm() ? S.opts.track : S.route[ 0 ] ].name;
		hud.prep = laidOut ? null : { name: first, done: ready.done, broken: ready.broken.has( S.opts.track ) }; hud.hold = calm() || ( laidOut && ! S.hold ) ? null : { name: first, who: laidOut && net ? net.session.members.filter( ( m ) => m.id !== myId() && S.players[ m.id ]?.has !== S.route.join() && net.session.status.get( m.id )?.active ).map( ( m ) => m.name ) : [], done: ready.done, broken: S.route.some( ( i ) => ready.broken.has( i ) ) };
		if ( ! laidOut && ! calm() ) { if ( net ) net.frame( now, dt, M.clock(), null, R ); Object.assign( hud, { phase: 'ready', t: 0, rev: null, order: [], items: [], mech: null, threat: null, paused, note: '', done: null } ); return; } // (it's begun, and my tracks aren't here yet: what there was stays to be looked at)
		const at = `${ title }:${ S.n }:${ net ? net.session.members.length && S.phase === 'lobby' && net.session.members.length : '' }`; if ( at !== key ) { key = at; line(); taken = bagged = ''; stood.clear(); }
		if ( net ) { const p = S.players[ myId() ]; if ( p?.took && taken !== p.took ) { taken = p.took; seat( p ); } crew(); if ( late && inp0.drift && ! asked ) take(); asked = !! inp0.drift;
			// (someone left, and a CPU goes on for them: said once, by those who saw them)
			for ( const id in S.players ) { const q = S.players[ id ], o = q.was && net.gone.get( q.was ); if ( o && ! stood.has( q.was ) ) { stood.add( q.was ); api.said?.( `${ RIVALS[ q.cpu ][ 0 ] } drives on for ${ o.name }` ); } }
			// (what I have, told now and then: for whoever would go on with my kart)
			if ( S.phase === 'race' && done === null && ! late && now - bagAt > 1000 ) { const i = k.items.filter( ( q ) => ! q.wait ).map( ( q ) => [ q.id, q.uses ] ), b = JSON.stringify( [ k.coins, i ] ); if ( b !== bagged ) { bagged = b; bagAt = now; act( { type: 'bag', n: S.n, c: k.coins, i } ); } } }
		if ( S.phase !== phase ) { if ( S.phase === 'race' && phase === 'ready' ) { sound.go(); const s = rev.start(); start = s.name; give( k, s.boost ); k.spin = s.spin; if ( s.boost ) sound.boost(); for ( const b of bots ) if ( Math.random() < 0.65 * b.skill ) give( b.k, Math.random() < 0.3 * b.skill ? 2.3 : 1.4 ); } if ( S.phase === 'ready' ) beep = 3; phase = S.phase; }
		if ( S.phase === 'ready' && ! title ) { const n = Math.ceil( READY - S.t ); if ( n <= 3 && n < beep + 1 && n > 0 ) { sound.tick(); beep = n - 1; } }
		if ( S.phase === 'race' ) raced = M.clock(); const clock = title ? 0 : S.phase === 'final' ? raced + M.clock() : M.clock(), age = title || S.phase === 'lobby' ? now / 1000 : clock, /* (the results' own clock begins again at 0: whoever's still out is timed by the race's) */ racing = ! title && ( S.phase === 'race' || S.phase === 'final' ), inp = inp0, playing = done === null && ! late;
		tip.t = Math.max( 0, tip.t - dt ); slung = Math.max( 0, slung - dt );
		if ( S.phase === 'ready' && ! title ) rev.update( dt, input.touch ? inp.drift : inp.gas > 0.3 ); // (by thumbs the gas is always on: they rev with the other button)

		// ---- what they have, used: once for each press
		who.place = order.findIndex( ( q ) => q.id === who.id ) + 1; who.of = order.length; for ( const b of bots ) { b.place = order.findIndex( ( q ) => q.id === b.id ) + 1; b.of = order.length; }
		if ( racing && playing && ! paused ) { // (a blaster fires for as long as it's held; what's under it waits for another press)
			cool -= dt; const gun = GUNS.has( k.items[ 0 ]?.id ); if ( ! inp.item ) trigger = false; else if ( ! had || ( ( trigger || k.items[ 0 ]?.id === 'rockets' ) && gun && cool <= 0 ) ) { W.use( who, everyone(), inp.brake || inp.look ); trigger = gun; cool = k.items[ 0 ]?.id === 'rockets' ? 0.2 : 0.16; }
			 if ( inp.swap && ! swapped && W.swap( who ) ) sound.swap(); if ( k.items.some( ( q ) => q.wait ) && ( roll -= dt ) < 0 ) { roll = 0.075; sound.roll(); } } else if ( ! playing ) k.items = []; had = !! inp.item; swapped = !! inp.swap;
		threat = racing && playing && ! paused ? W.threat( who ) : null; if ( threat ) { if ( ! threat.soft ) teach( 'warn' ); if ( threat.soft ) { if ( ! beeps ) sound.warn( 0 ); beeps = 0.3; } else if ( ( beeps -= dt ) < 0 ) { const close = 1 - Math.min( 1, threat.m / 90 ); beeps = 0.6 - 0.45 * close; sound.warn( close ); } } else beeps = 0;

		quiet -= dt; if ( inp.honk && ! honked && quiet <= 0 && ! title && ! late && ! paused ) { quiet = 0.35; honk( myId(), k, 1 ); net?.tell( { k: 'honk', n: S.n & 65535, t: M.clock() } ); } honked = !! inp.honk;

		// ---- everyone moved, 120 steps a second
		const solid = []; if ( net && racing ) for ( const q of net.others.values() ) if ( q.shown && q.st.n === ( S.n & 65535 ) && ! q.away && ! q.st.o ) solid.push( { ...q.shown, m: q.tune.mass, b: q.st.b, vd: q.shown.vd / pace(), vu: q.shown.vu / pace() } );
		// (CPUs keep within reach of the people in it: about the middle of them)
		const people0 = [ ...late ? [] : [ k.d ], ...( net ? [ ...net.others.values() ].filter( ( q ) => ! q.cpu && q.shown && q.st.n === ( S.n & 65535 ) && ! isLate( S, q.id ) ).map( ( q ) => q.shown.d ) : [] ) ], lead = people0.length ? people0.reduce( ( a, b ) => a + b, 0 ) / people0.length : null;
		acc = Math.min( acc + dt, 0.1 );
		const all = racing && ! paused ? everyone() : null, body = ( q ) => ( { d: q.d, u: q.u, h: q.h, vd: speedAlong( q ), vu: speedOver( q ), m: q.tune.mass, b: q.boost > 0 } );
		if ( inp.trick ) { pushed.t = 0.14; pushed.way = inp.trick; } // (a push still counts for a moment: just off the ramp, or as the last flip ends)
		for ( ; acc >= DT; acc -= DT ) {

			world.t = ( age - acc ) * pace();
			if ( all && nth ++ % 2 === 0 ) { // (what's lying about, thrown, picked up: 60 a second)

				for ( const q of all ) if ( q.k.v !== undefined ) Object.assign( q, { d: q.k.d, u: q.k.u, h: q.k.h, star: q.k.star } ); else q.d += q.vd * DT * 2;
				F.step( DT * 2 * pace(), playing ? [ who, ...bots ] : bots, all, world.t ); W.step( DT * 2 * pace(), playing ? [ who, ...bots ] : bots, all ); for ( const b of bots ) if ( b.done === null ) W.think( b, all, DT * 2 * pace(), b.skill ); if ( auto && done === null ) W.think( who, all, DT * 2 * pace() );

			}
			if ( k.popped ) { k.popped = false; sound.pop(); }
			const mineAs = body( k );
			inp.trick = ( pushed.t = Math.max( 0, pushed.t - DT ) ) ? pushed.way : 0;
			step( inp, [ ...solid, ...bots.filter( ( b ) => ! b.k.out ).map( ( b ) => body( b.k ) ) ], racing && ! paused && ! late, S.opts.collide );
			for ( const q of solid ) q.d += q.vd * DT * pace();
			const were = bots.map( ( b ) => body( b.k ) ); // (as they are before any of them is moved: both of two that meet see the same)
			if ( racing && ! paused ) for ( const b of bots ) {

				Object.assign( b, { pd: b.k.d, pu: b.k.u, ph: b.k.h, pa: b.k.a } );
				b.k.pace = b.pace + ( b.done === null ? Math.max( - 0.05, Math.min( 0.035, ( ( lead ?? b.k.d ) - b.k.d ) / 1200 ) ) : - 0.2 ); stepKart( R, b.k, b.drive( R, b.k, b.wants ), DT * pace() ); if ( b.k.hurt === 'mine' ) blown( b.k );
				draft( R, b.k, [ ...late ? [] : [ mineAs ], ...solid, ...bots.filter( ( c ) => c !== b ).map( ( c ) => ( { d: c.k.d, u: c.k.u, h: c.k.h, vd: speedAlong( c.k ) } ) ) ], DT * pace() );
				if ( S.opts.collide ) { if ( ! late ) bump( R, b.k, mineAs ); for ( const q of solid ) bump( R, b.k, q ); bots.forEach( ( c, i ) => { if ( c !== b && ! c.k.out ) bump( R, b.k, were[ i ] ); } ); }

			}

		}
		world.t = age * pace(); const f = racing && ! paused ? acc / DT : 1, mix = ( a, b ) => a + ( b - a ) * f, turn = ( a, b ) => a + Math.atan2( Math.sin( b - a ), Math.cos( b - a ) ) * f, jump = Math.abs( k.d - prev.d ) > 3;
		const own = jump ? poseOf( k ) : poseOf( k, mix( prev.d, k.d ), k.u - R.across( k.d, k.u - prev.u ) * ( 1 - f ), mix( prev.h, k.h ), turn( prev.a, k.a ) ); let my = own, speed = Math.hypot( my.vd, my.vu ), felt = speed / pace();

		// ---- laps, and who's where
		if ( racing ) {

			while ( playing && done === null && lapOf( R, k ) > lap ) { const t = clock - lapT; laps.push( t ); lapT = clock; act( { type: 'lap', n: S.n, t } ); if ( lap >= S.opts.laps ) { done = clock; act( { type: 'done', n: S.n, t: clock } ); auto = createDriver( { skill: 0.6 } ); k.pace = 0.8; sound.goal(); spray( k.d, k.u, 2, { n: 90, speed: 9, up: 7, size: 0.16, life: 1.8, colors: COLORS } ); } else { lap ++; sound.lap(); } }
			for ( const b of bots ) while ( b.done === null && lapOf( R, b.k ) > b.lap && ! ( net && S.phase !== 'race' ) ) { const t = clock - b.lapT; b.best = Math.min( b.best ?? Infinity, t ); b.lapT = clock; if ( net ) M.act( b.id, { type: 'lap', n: S.n, t } ); if ( b.lap >= S.opts.laps ) { b.done = clock; if ( net ) M.act( b.id, { type: 'done', n: S.n, t: clock } ); } else b.lap ++; }
			// (for whoever has to go on with them)
			if ( net ) for ( const b of bots ) { const p = S.players[ b.id ]; if ( p ) Object.assign( p, { at: b.lapT, c: b.k.coins, i: b.k.items.filter( ( q ) => ! q.wait ).map( ( q ) => [ q.id, q.uses ] ) } ); }

		}
		const people = [ ...late ? [] : [ { id: myId(), d: k.d, done: S.players[ myId() ]?.done ?? done, best: S.players[ myId() ]?.best ?? null } ], ...bots.map( ( b ) => ( { id: b.id, d: b.k.d, done: net ? S.players[ b.id ]?.done ?? null : b.done, best: b.best } ) ) ]; if ( net ) for ( const q of net.others.values() ) if ( ! isLate( S, q.id ) ) people.push( { id: q.id, d: q.st?.n === ( S.n & 65535 ) ? q.shown?.d ?? - 99 : - 99, done: S.players[ q.id ]?.done ?? null, best: S.players[ q.id ]?.best ?? null } );
		order = ranked( people );
		wrong = racing && playing && my.vd < - 2 ? wrong + dt : 0;

		// ---- everyone drawn
		const rise = rising( k ); mine.color = me.color; mine.character = me.character; mine.fur = me.fur; mine.fur2 = me.fur2; mine.fur3 = me.fur3; mine.stripe = me.stripe; mine.visible = ! late && ( ! k.ghost || Math.floor( now / 90 ) % 2 === 0 ); const from = mine.at; dwell( mine, my.d ); if ( from && from !== mine.at && ! cam.snap && racing && ! cam.watch ) crossed( from, mine.at );
		mine.update( R, { ...my, rise }, dt, title ? Math.sin( now / 2600 ) > 0.5 : done !== null );
		for ( const b of bots ) { const q = b.k, m = b.pd === undefined || Math.abs( q.d - b.pd ) > 3 ? poseOf( q ) : poseOf( q, mix( b.pd, q.d ), q.u - R.across( q.d, q.u - b.pu ) * ( 1 - f ), mix( b.ph, q.h ), turn( b.pa, q.a ) ); const was = b.view.at; dwell( b.view, m.d ); b.seen = m; if ( b.id === cam.watch && was && was !== b.view.at && ! cam.snap ) crossed( was, b.view.at, b.view, m ); b.view.update( R, { ...m, rise: rising( q ) }, dt, b.done !== null ); }
		if ( net ) {

			net.frame( now, dt, M.clock(), { ...poseOf( k ), n: S.n & 65535, t: M.clock(), mute: late }, R, racing || S.phase === 'ready' ? bots.map( ( b ) => [ b.i, { ...poseOf( b.k ), n: S.n & 65535, t: M.clock() } ] ) : [] );
			for ( const [ id, v ] of views ) if ( ! net.others.has( id ) ) { v.dispose(); views.delete( id ); }
			for ( const q of net.others.values() ) { let v = views.get( q.id ); if ( ! v ) views.set( q.id, v = createKartView( scene ) ); v.visible = !! q.shown && ! isLate( S, q.id ); if ( ! q.shown ) continue; v.character = q.character; v.color = hex( q.color ) ?? '#cccccc'; v.fur = hex( q.fur ); v.fur2 = hex( q.fur2 ); v.fur3 = hex( q.fur3 ); v.stripe = hex( q.stripe ); const was = v.at; dwell( v, q.shown.d ); if ( q.id === cam.watch && was && was !== v.at && ! cam.snap ) crossed( was, v.at, v, q.shown ); v.update( R, { ...q.st, ...q.shown }, dt, S.players[ q.id ]?.done != null ); }

		}
		// ---- whom the picture follows: me; and once I'm in, or if I came too late to be in it, whoever's still at it, one or another of them
		let view = mine, q = k, others = 0; {

			const all = net && racing && ( late || ( done !== null && S.phase === 'race' && clock - done > 3 ) ) ? [ ...[ ...net.others.values() ].filter( ( o ) => o.shown && o.st.n === ( S.n & 65535 ) && views.get( o.id )?.at && ! isLate( S, o.id ) ), ...bots.filter( ( b ) => b.seen && b.view.at ).map( ( b ) => ( { id: b.id, order: 100 + b.i, cpu: true, st: b.seen, shown: b.seen, view: b.view } ) ) ].sort( ( a, b ) => a.order - b.order ) : [], still = all.filter( ( o ) => ! o.away && S.players[ o.id ]?.done === null );
			const on = still.length ? still : late ? all : [], free = late && S.opts.fill && S.phase === 'race' ? order.find( ( q ) => on.some( ( o ) => o.cpu && o.id === q.id ) )?.id : null, w = on.length ? watched( on, cam.watch ?? free, cam.watch ? inp.pick : 0 ) : null; others = on.length;
			if ( ( w?.id ?? null ) !== cam.watch ) { cam.watch = w?.id ?? null; cam.snap = true; }
			if ( w ) { const t = w.st, p = w.shown; view = w.view ?? views.get( w.id ); my = { ...t, ...p }; speed = Math.hypot( p.vd, p.vu ); felt = speed / pace(); q = { d: p.d, u: p.u, h: p.h, slide: t.s, level: t.l, steer: t.st, w: t.w, ground: t.g, dizzy: t.e & 2, boost: t.b, out: t.o, mode: p.mode, charge: 0, draft: 0 }; }
			seenAt = my.d;

		}
		// ---- bombs near by, falling and going off (each told by the clock: the same for everyone)
		if ( ! title && ! paused ) { const l = R.leg( my.d ), T = l.T; for ( const q of T.hazards ) if ( q.kind === 'bomb' ) { const m = Math.abs( T.gap( q.s, my.d - l.from ) ); if ( m > 130 ) continue; const now = T.where( q, world.t, spot ).t, then = fuses.get( q ) ?? now, near = 1 - m / 130; fuses.set( q, now ); if ( now < then ) { if ( near > 0.4 ) sound.falls( near ); } else if ( then < FALL && now >= FALL && now < FALL + 0.5 ) { sound.boom( near * 0.7 ); if ( m < 40 ) jolt = Math.max( jolt, 0.7 * ( 1 - m / 40 ) ); worldOf( R.route[ l.i ] ).fx.burst( ...T.place( q.s, q.u, 0.6 ), { n: 34, speed: 13, up: 8, size: 0.24, life: 0.9, colors: [ 0xffe27a, 0xff8a1f, 0xffffff, 0x3a4152 ] } ); } } }
		// ---- runes near by, going off: one heard at a time
		if ( ! title && ! paused ) { const l = R.leg( my.d ), T = l.T; let loud = 0; for ( const q of T.hazards ) if ( q.kind === 'rune' ) { const m = Math.abs( T.gap( q.s, my.d - l.from ) ); if ( m > 80 ) continue; const now = T.where( q, world.t, spot ).t, then = fuses.get( q ) ?? now; fuses.set( q, now ); if ( then < WARN && now >= WARN && now < WARN + 0.3 ) { loud = Math.max( loud, 1 - m / 80 ); if ( m < 12 ) jolt = Math.max( jolt, 0.35 * ( 1 - m / 12 ) ); } } if ( loud ) sound.erupt( loud ); }
		// ---- trains: a whistle as one comes near, head on; a bell at a crossing with one on its way
		if ( ! title && ! paused ) { const l = R.leg( my.d ), T = l.T, s = my.d - l.from; if ( T.theme === 'canyon' ) for ( const q of T.hazards ) if ( ! q.car && ( q.kind === 'train' || q.kind === 'crossing' ) ) { const o = T.where( q, world.t, spot ), m = T.gap( o.s, s ), cross = q.kind === 'crossing', near = m > ( cross ? 0 : 8 ) && m < ( cross ? 110 : 85 ) && o.on && ( cross ? Math.abs( o.u ) < 46 : Math.abs( o.u - my.u ) < 5 ); if ( ! near ) { fuses.set( q, 0 ); continue; } const k = 0.35 + 0.65 * ( 1 - m / 110 ); if ( cross ) { if ( clock - ( fuses.get( q ) || 0 ) > 0.45 ) { fuses.set( q, clock ); sound.bell( k ); } } else if ( ! fuses.get( q ) ) { fuses.set( q, 1 ); sound.whistle( k ); } } }
		// ---- the mech's attacks, as each goes off: heard, felt, and sparks where a beam runs along the wall
		const V = F.seen( my.d )?.view; if ( V && ! title && ! paused ) for ( const p of V.shots ) {

			const e = V.t - p.t, ray = p.kind === 'beam' ? BEAM : p.kind === 'sweep' ? SWEEP : null, s = my.d - R.leg( my.d ).from;
			if ( ray && e > ray.warn && e < ray.warn + ray.on ) {

				if ( ! p.heard ) { p.heard = true; sound.beam( ray.on / pace() ); jolt = Math.max( jolt, 0.55 ); }
				if ( Math.random() < dt * 60 ) for ( const u of p.us ) { const z = s - 4 + Math.random() * Math.max( 6, V.s - s ); view.at?.fx.burst( ...V.T.place( z, u + ( p.way ?? 0 ) * ( p.turn ?? SWEEP.turn ) * ( e - ray.warn ), 0.3 ), { n: 3, speed: 9, up: 6, size: 0.17, life: 0.4, g: 12, over: V.T.frame( z, u, spot ).n, colors: [ 0xfff3b0, 0xff8a1f, 0xff3b20 ] } ); }

			}
			if ( p.kind === 'wave' && ! p.heard && e > WAVE.warn ) { p.heard = true; sound.beam( 0.5 ); }
			if ( p.kind === 'blast' ) for ( const q of p.at ) if ( ! q.heard && e > q.t ) { q.heard = true; const m = Math.hypot( V.T.gap( q.s, s ), V.T.across( s, q.u - my.u ) ); if ( e < q.t + BLASTS.on && m < 60 ) sound.boom( 0.45 * ( 1 - m / 60 ) ); }

		}
		// ---- rockets, as they leave somebody's launcher
		for ( const t of W.things ) if ( t.kind === 'rocket' && ! t.gone ) { t.gone = true; const near = Math.max( 0, 1 - Math.abs( t.d - seenAt ) / 70 ); ( t.by === myId() ? mine : bots.find( ( b ) => b.id === t.by )?.view ?? views.get( t.by ) )?.kick?.(); if ( near && ! title && ! paused ) sound.rocket( t.by === myId() ? 1 : 0.3 * near ); }
		// ---- sparks, flames, dust
		puff -= dt; if ( puff < 0 && ! title ) {

			puff = 0.035; const all = [ ...late ? [] : [ own ], ...bots.map( ( b ) => poseOf( b.k ) ), ...( net ? [ ...net.others.values() ].filter( ( q ) => q.shown && ! isLate( S, q.id ) ).map( ( q ) => ( { ...q.st, ...q.shown } ) ) : [] ) ];
			for ( const p of all ) {

				if ( Math.abs( p.d - my.d ) > 90 ) continue; R.at( p.d, o ); const back = ( x, z, h ) => { const c = Math.cos( p.a - p.s * 0 ), s = Math.sin( p.a ); return [ p.d + z * c - x * s, p.u + z * s + x * c, p.h + h ]; };
				const mode = p.mode; if ( p.s && ( p.g || mode === 2 ) ) for ( const x of [ - 0.85, 0.85 ] ) spray( ...back( x, - 1, 0.12 ), p.l ? { n: 2, speed: 3.2, up: 1.8, life: 0.35, size: 0.075 + 0.02 * p.l, colors: SPARKS[ p.l ] } : { n: 1, speed: 1.2, up: 0.8, life: 0.4, size: 0.1, g: 1, colors: [ 0xd8dcea ] } );
				if ( p.b ) for ( const x of [ - 0.3, 0.3 ] ) spray( ...back( x, - 1.6, 0.6 ), { n: 1, speed: 1.4, up: 0.3, life: 0.25, size: 0.08, g: 0, colors: [ 0xff7a1f, 0xffe27a, 0xffffff ] } );
				if ( p.e & 8 ) spray( p.d, p.u, p.h + 0.8, { n: 3, speed: 3, up: 1, size: 0.14, life: 0.6, g: 1, colors: [ 0xffd23f, 0xffffff, 0xff5fd0, 0x4fc3ff ] } ); if ( p.e & 16 ) spray( ...back( 0, - 1, 0.2 ), { n: 2, speed: 2, up: 1, size: 0.13, life: 0.5, colors: [ 0x8ce04a, 0xd3ff9e ] } ); if ( p.e & 2 ) spray( p.d, p.u, p.h + 1.7, { n: 1, speed: 2.5, up: 0.5, size: 0.13, life: 0.5, g: 2, colors: [ 0xffd23f ] } );
				// (a wake; the air parted at its wingtips; and in someone's slipstream, that rushing by)
				if ( mode === 1 && p.g && Math.abs( p.vd ) > 5 ) for ( const x of [ - 0.95, 0.95 ] ) spray( ...back( x, - 1.3, 0.1 ), { n: p.s ? 3 : 1, speed: 2 + p.vd * 0.04, up: 2.6, life: 0.55, size: 0.12, g: 9, colors: [ 0xffffff, 0xc9f3ff ] } );
				if ( mode === 2 && p.vd > 15 ) for ( const x of [ - 2.5, 2.5 ] ) spray( ...back( x, - 0.3, 0.95 ), { n: 1, speed: 0.15, up: 0, life: 0.7, size: 0.075, g: 0, colors: [ 0xffffff ] } );
				if ( p === own && k.tow > 0.3 ) for ( const x of [ - 1.3, 1.3 ] ) spray( ...back( x * ( 0.8 + Math.random() * 0.5 ), 2.5 + Math.random() * 4, 0.4 + Math.random() * 1.3 ), { n: 1, speed: 0.3, up: 0, life: 0.3, size: 0.07, g: 0, colors: [ 0xffffff, 0x9fe4ff ] } );
				if ( ! mode && p.g && Math.abs( p.u ) > o.w + 0.3 && p.vd > 6 ) spray( ...back( 0, - 1.1, 0.1 ), { n: 2, speed: 2.4, up: 2, life: 0.5, colors: [ 0x5cc040, 0x8f6a3a ] } );

			}
			// (what homes leaves a trail)
			for ( const t of W.things ) if ( t.kind === 'rocket' && Math.abs( t.d - my.d ) < 130 ) { spray( t.d - 1.6, t.u, t.h, { n: 1, speed: 0.6, up: 0.2, life: 0.22, size: 0.2, g: 0, colors: [ 0xffd23f, 0xff8a1f ] } ); spray( t.d - 2.6, t.u, t.h, { n: 1, speed: 1, up: 0.4, life: 0.65, size: 0.19, g: - 1, colors: [ 0x9a8c8e, 0x746a70, 0x5a5058 ] } ); }
			for ( const t of W.things ) if ( t.kind === 'salt' && Math.abs( t.d - my.d ) < 160 ) spray( t.d - Math.sign( t.vd ) * 1.4, t.u, t.h + 0.7, { n: 5, speed: 1.6, up: 0.4, life: 0.6, size: 0.22, g: 1, colors: [ 0xffffff, 0xdfe9f5, 0xff9a2e ] } );

		}
		for ( const w of worlds.values() ) w.fx.update( dt );
		const revving = S.phase === 'ready' && ! title; sound.engine( title ? 0 : revving ? rev.at * 1.15 : speed / TOP, title || paused ? 0 : 1, q.mode ); input.flying = racing && k.mode === 2;
		if ( revving && rev.at > 0.15 && Math.random() < dt * 30 ) for ( const x of [ - 0.3, 0.3 ] ) spray( k.d - 1.6, k.u + x, 0.55, { n: rev.at > 0.6 ? 2 : 1, speed: 1 + rev.at, up: 0.6, life: 0.35, size: 0.1 + 0.06 * rev.at, g: 0, colors: rev.at > 0.92 ? [ 0x3a3a48, 0x5a5a68 ] : rev.at > 0.6 ? [ 0xff7a1f, 0xffe27a ] : [ 0xd8dcea ] } ); sound.skid( ! racing || title || paused || ! q.ground ? 0 : q.slide || q.dizzy ? Math.min( 1, speed / 18 ) : Math.min( 0.7, Math.max( 0, Math.abs( q.w ) - 5 ) * 0.14 ), q.slide ? q.steer * q.slide : 0, q.slide ? q.level : 0, q.mode !== 0 || q.rough ); sound.wind( racing ? Math.max( q.blown ? 0.8 : 0, felt / TOP - 0.95, Math.abs( R.gale( q.d ) ) * 0.08 ) * 1.2 : 0 );

		// ---- the camera: behind the way it's going, over the road
		const pos = view.pos, leg = R.leg( my.d ); R.frame( my.d, my.u, o ); const way = my.vd > 3 ? Math.atan2( my.vu, my.vd ) * 0.65 + my.a * 0.35 : my.a, c = Math.cos( way ), s = Math.sin( way ); go.set( ...[ 0, 1, 2 ].map( ( i ) => o.f[ i ] * c + o.r[ i ] * s ) );
		if ( title || S.phase === 'lobby' || S.phase === 'final' || ( ! playing && ! cam.watch ) ) {

			cam.orbit += dt * 0.35; const a = title ? 2.5 + Math.sin( now / 6000 ) * 0.4 : cam.orbit, r = title ? 5 : 6.5, h = title ? 1.6 : 2.6; if ( cam.snap ) cam.up.fromArray( o.n ); lean( dt ); side.crossVectors( cam.up, go ); eye.copy( pos ).addScaledVector( go, Math.cos( title ? a - 2 : a ) * r ).addScaledVector( side, Math.sin( title ? a - 2 : a ) * r ).addScaledVector( cam.up, h );
			// (between the walls, and off the ground)
			if ( o.ride < 0.5 ) eye.y = Math.max( eye.y, Math.max( view.at.land.land.heightAt( eye.x, eye.z ), o.y < - 2 ? - 99 : view.at.land.land.water ?? - 99 ) + 1.2 ); camera.position.lerp( eye, cam.snap ? 1 : 1 - Math.exp( - 4 * dt ) ); camera.up.copy( cam.up ); camera.lookAt( v3.copy( pos ).addScaledVector( camera.up, 0.9 ) ); cam.on.copy( go );

		} else {

			const sweep = S.phase === 'ready' ? ( 1 - Math.min( 1, S.t / ( READY - 1.4 ) ) ) ** 3 : 0; if ( cam.snap ) { cam.on.copy( go ); cam.up.fromArray( o.n ); }
			cam.on.lerp( go, 1 - Math.exp( - ( q.slide ? 5 : 7 ) * pace() * dt ) ).normalize(); lean( dt );
			cam.back = damp( cam.back, q.boost ? 0.9 : 0, 4, dt ); const behind = inp.look && ! sweep && ! q.out && ! ( R.portal( leg.i ) && leg.from + leg.T.L - my.d < 9 ), way = behind ? - 1 : 1, far = behind ? 5 : 5.4 + cam.back + sweep * 16, high = 2.5 + sweep * 9; side.crossVectors( cam.up, cam.on );
			eye.copy( pos ).addScaledVector( cam.on, - way * far * Math.cos( sweep * 1.6 ) ).addScaledVector( side, far * Math.sin( sweep * 1.6 ) ).addScaledVector( cam.up, high ); if ( q.out ) eye.set( ...R.place( my.d, my.u, 6 ) ).addScaledVector( cam.on, - 6 ); // (fallen: looking down after them)
			if ( ! sweep && ! q.out ) { const dq = my.d - way * far * 0.9, uq = o.bend ? my.u - s * far * 0.9 * way : 0, q = leg.T.frame( dq - leg.from, uq, spot ); if ( q.bend ) [ q.x, q.y, q.z ] = leg.T.place( dq - leg.from, uq, 0 ); const up = ( eye.x - q.x ) * q.n[ 0 ] + ( eye.y - q.y ) * q.n[ 1 ] + ( eye.z - q.z ) * q.n[ 2 ], across = ( eye.x - q.x ) * q.r[ 0 ] + ( eye.y - q.y ) * q.r[ 1 ] + ( eye.z - q.z ) * q.r[ 2 ], low = 1.3 + ( R.floor( dq, uq + across, my.h + 1.5 ) ?? 0 ); if ( up < low ) eye.addScaledVector( v3.fromArray( q.n ), low - up ); } // (off the road behind it, however that lies)
			camera.position.copy( eye ); camera.up.copy( cam.up ); camera.lookAt( v3.copy( pos ).addScaledVector( cam.on, way * 3.5 ).addScaledVector( cam.up, 1.05 ) );

		}
		cam.snap = false; if ( jolt > shook + 0.04 && ! cam.watch ) input.pad.hit( jolt ); shook = jolt *= Math.exp( - 6 * dt ); // (a gamepad feels what shakes the picture: blows with its heavy motor, speed with its light one)
		rush.update( dt, title || ( ! playing && ! cam.watch ) || ! racing ? 0 : felt * ( 1 + ( pace() - 1 ) * 0.35 ) + Math.min( 1, q.draft ) * 7, racing && ( cam.watch ? q.boost > 0 : playing && k.boost > 0 ) ); rush.shake( camera ); input.pad.hum = title || ! racing || paused || cam.watch ? 0 : rush.rush ** 2; if ( jolt > 0.02 ) { const j = jolt * jolt * 0.04; camera.rotation.x += Math.sin( now * 0.071 ) * j; camera.rotation.z += Math.sin( now * 0.053 + 1 ) * j; }
		if ( title ) camera.setViewOffset( innerWidth, innerHeight, innerWidth > 800 ? - innerWidth * 0.17 : 0, innerWidth > 800 ? 0 : innerHeight * 0.24, innerWidth, innerHeight ); else if ( camera.view?.enabled ) camera.clearViewOffset();
		view.at.sun.copy( pos ).addScaledVector( cam.on, title ? 0 : 12 );
		// ---- which world my eye is in. All of that was in my kart's: just through a portal, my eye is still this side of it
		engine.settle(); main = view.at; beyond = null; const i = leg.i, half = my.d - leg.from - leg.T.L * 0.5; // (the ring's not there till they're half way round: they start, and come in, at that same line)
		if ( R.portal( i - 1 ) && my.d - leg.from < 40 && gate.ahead( leg.T, camera.position ) > 0.35 ) { const w = worldOf( R.route[ i - 1 ] ); gate.move( camera, gate.map( leg.T, w.T, m4 ) ); beyond = [ w, main, 0 ]; main = w; }
		else if ( R.portal( i ) && ! title && S.phase !== 'lobby' && half > 0 ) beyond = [ main, worldOf( R.route[ i + 1 ] ), leg.from + leg.T.L - my.d ];
		if ( beyond ) gate.put( beyond[ 0 ].home, beyond[ 0 ].T, beyond[ 1 ].tint, beyond[ 2 ] ? THREE.MathUtils.smoothstep( half, 0, 40 ) : 1 ); else gate.put( null );
		const soon = R.portal( i ) && half > 0 && half < 80;
		Object.assign( hud, { rev: S.phase === 'ready' && ! title ? rev.at : null, start, late, watch: cam.watch ? nameOf( cam.watch ) : null, take: late && S.opts.fill && S.phase === 'race' && cam.watch && S.players[ cam.watch ]?.cpu !== undefined && S.players[ cam.watch ].done === null ? nameOf( cam.watch ) : null, others, tip: tip.t > 0 && k.mode !== 2 === ( tip.key !== 'fly' && tip.key !== 'land' ) ? tip.key : null, items: k.items, shield: ! title && ! cam.watch && leg.T.blasters.length ? k.shield : null, mech: title ? null : foe()?.view ?? null, threat, coins: k.coins, pops, note: now - note.t < 1500 ? note.text : '', slung: slung > 0, draft: q.draft / TOW.full, next: soon ? leg.T !== R.laps[ i + 1 ] && R.laps[ i + 1 ].name : null, arrived: R.portal( i - 1 ) ? leg.T.name : null, phase: title ? 'title' : S.phase, t: S.t, clock, time: cam.watch ? Math.max( 0, clock ) : done ?? Math.max( 0, clock ), lapTime: clock - lapT, last: laps.at( - 1 ) ?? null, lap: cam.watch ? Math.max( 1, Math.min( S.opts.laps, lapOf( R, q ) ) ) : lap, laps: S.opts.laps, place: order.findIndex( ( q ) => q.id === ( cam.watch ?? myId() ) ) + 1, mine: order.findIndex( ( q ) => q.id === myId() ) + 1, of: order.length, order, speed, level: q.level, charge: q.charge, slide: q.slide, wrong: wrong > 0.8, out: !! k.out, done, paused, left: S.end - S.t, boost: k.boost } );

	}
	/** how late it is on lap i, where a place has that: on a race's last, sunset, and night from half way round */
	const lateness = ( i, here ) => ( R.legs.length < 2 || i < R.legs.length - 1 ? 0 : i > here.i ? 0.5 : 0.5 + 0.5 * THREE.MathUtils.smoothstep( ( seenAt - here.from ) / here.T.L, 0.28, 0.49 ) );
	const api = {
		said: null, /* ( text ): something for the chat */ M, act, frame, hud, take, camera, cam, input, views, mine, get kart() { return k; }, get bots() { return bots; }, get track() { return R.leg( seenAt ).T; }, /** how far along that */ get along() { return seenAt - R.leg( seenAt ).from; }, get route() { return R; }, get main() { return main; },
		/** where someone is, on the map of the track I'm on, or null */
		spot( d ) { const l = R.leg( d ); return l.T === R.leg( seenAt ).T ? R.at( d ) : null; },
		/** the picture: what's through the portal, if there's one to be seen, then all the rest */
		draw() {

			const here = R.leg( seenAt ), dress = ( w, p, i ) => { if ( w.palace ) { engine.mood( w.palace.update( p, title || M.state.phase === 'lobby' ? 0 : lateness( i, here ) ) ); const s = w.sun; engine.light( s.x, s.y, s.z ); w.land.root.visible = p.y < w.T.def.clouds + 4; } if ( w.temple ) engine.mood( w.temple.update( p ) ); if ( w.deep ) { const k = w.deep.update( p ); engine.dive( k ); w.land.show( k < 1 || p.y > - 4 ); } w.caves?.update( p ); w.caps?.update( p ); w.wind?.update( p ); w.fair?.update( p ); w.canyon?.update( p ); if ( w.park ) { const f = title ? null : F.all.find( ( q ) => q.kind === 'eye' && q.view?.T === w.T ); w.park.update( p, f?.view.down || f?.on ? f.view : null, GUNS.has( k.items[ 0 ]?.id ) && W.lined( who, [] ) === 'mech' ); const m = w.park.light(); if ( m ) { engine.mood( m ); w.land.show( p.y > - 60 ); } } w.casino?.update( p ); w.haunted?.update( p ); w.space?.update( p, ! title && F.seen( seenAt )?.view.T === w.T ? F.seen( seenAt ).view : null, GUNS.has( k.items[ 0 ]?.id ) && W.lined( who, [] ) === 'mech' ); w.course.update( p, title || M.state.phase === 'lobby' ? null : W.gone( w.T ) ); w.drops.update( w.T, W.things.flatMap( ( t ) => { const l = R.leg( t.d ); return l.T === w.T ? { ...t, d: t.d - l.from } : []; } ) ); };
			const e = beyond && gate.aim( camera, beyond[ 0 ].T, beyond[ 1 ].T, beyond[ 2 ] );
			if ( e ) { show( beyond[ 1 ] ); beyond[ 1 ].land.update( e.position ); dress( beyond[ 1 ], e.position, beyond[ 2 ] ? here.i + 1 : here.i ); gate.root.visible = false; engine.through( e, gate.rect ); gate.root.visible = true; }
			show( main ); main.land.update( camera.position ); dress( main, camera.position, beyond && ! beyond[ 2 ] ? here.i - 1 : here.i ); { const in1 = main.deep?.in ?? 0, now = in1 > 0.5; if ( now !== wet0 && ! title && main.deep && Math.abs( R.at( seenAt ).y ) < 45 ) { sound.splash(); spray( k.d + 2, k.u, k.h + 1, { n: 70, speed: 9, up: 8, size: 0.2, life: 0.9, g: 14, colors: [ 0xffffff, 0x9fe4ff, 0x58dcd2 ] } ); } wet0 = now; sound.under( title ? 0 : in1 ); } engine.render();

		},
		gate, worlds, ready, mech: F, hear: ( m, late = 0 ) => { F.hear( m ); W.hear( m, late ); }, get things() { return W.things; }, get net() { return net; }, get title() { return title; }, get myId() { return myId(); }, set auto( d ) { auto = d; },
		/** back on the road, facing the right way, stood still */
		reset() { if ( M.state.phase !== 'race' || done !== null || late || k.out ) return; putBack( R, k, k.d, 0 ); Object.assign( prev, { d: k.d, u: k.u, h: 0, a: 0 } ); cam.snap = true; },
		play( link = null ) { net = link; if ( net ) net.heard = ( from, m ) => { if ( m?.n === ( M.state.n & 65535 ) && net.others.has( from ) ) { if ( m.k === 'honk' ) { const p = net.others.get( from ).shown, t = performance.now(), near = p ? 1 - Math.abs( p.d - seenAt ) / 110 : 0; if ( near > 0 && t - ( horns.get( from ) ?? 0 ) > 250 ) { horns.set( from, t ); honk( from, p, near ); } return; } F.hear( m ); W.hear( m, M.clock() - m.t ); } }; title = false; key = ''; phase = ''; if ( ! net ) M.start( null ); },
		stopped() { M.stop(); title = true; key = ''; for ( const v of views.values() ) v.dispose(); views.clear(); for ( const b of bots ) b.view.dispose(); bots = []; net = null; },
		/** the first track, and all that's in every one of them, behind the loading screen */
		async warm( say ) {

			extras = Object.keys( CHARACTERS ).map( ( id ) => createKartView( scene, id ) ); ready.slice = 60; rush.update( 9, 99, true ); say( `Building ${ TRACKS[ 0 ].name }` );
			const tell = setInterval( () => say( `${ ready.done < 0.35 ? 'Building' : 'Painting' } ${ TRACKS[ 0 ].name }: ${ Math.round( ready.done * 100 ) }%` ), 100 ); try { await ready.pump(); } finally { clearInterval( tell ); }
			if ( ready.broken.size ) throw new Error( 'the track could not be built' );
			for ( const v of extras ) v.dispose(); extras = []; gate.put( null ); lay( [ 0 ] ); line(); frame( 0.016, performance.now() ); show( main ); engine.render(); await engine.renderer.backend.device?.queue?.onSubmittedWorkDone();
			rush.update( 9, 0, false ); ready.slice = 7;

		}
	};
	return api;

}
