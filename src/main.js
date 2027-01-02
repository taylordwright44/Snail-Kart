// Starts the page: the picture, the title, then a race alone, hosted, or joined with a code.
// URL: ?join=CODE (fills it in); for tests ?solo=1 or ?host=1 (straight in), name=, character=, t=loop (tabs of one browser, no internet), lag= (ms), webgl
import { createFullscreen } from './ui/fullscreen.js';
import { THEMES, song } from './render/themes.js';
import { createEngine } from './render/engine.js';
import { createGame } from './game/game.js';
import { COLORS, hex, ownColor } from './game/colors.js';
import { keep, liked } from './game/liked.js';
import { lookOf, readLooks } from './game/looks.js';
import { known } from './game/characters.js';
import { clean, point, PRESETS } from './game/tune.js';
import { createInput } from './game/input.js';
import { createAwake } from './ui/awake.js';
import { outerPage } from './ui/outer.js';
import { createUI } from './ui/ui.js';
import { Session } from './net/session.js';
import { NetlibTransport, LoopbackTransport } from './net/transport.js';
import { link } from './net/link.js';
import { createFinder, lobbies, quickest, VERSION } from './net/lobbies.js';
import { TRACKS } from './game/tracks.js';
import { SPEEDS } from './game/race.js';
import { createVoice } from './net/voice.js';
import { GAME_NAME, saved, save } from './game/name.js';
import { unlock, setVolume, loudness } from './game/audio.js';
import { createMusic, MUSIC } from './game/music.js';
import { U } from './render/shade.js';

const q = new URLSearchParams( location.search ), load = document.querySelector( '#load' ), calm = matchMedia( '(prefers-reduced-motion: reduce)' ).matches; document.title = GAME_NAME;
const me = { name: q.get( 'name' ) ?? saved( 'name', '' ), color: saved( 'color' ), character: known( q.get( 'character' ) ?? saved( 'character' ) ), get fur() { return this.dyes[ this.character ].fur; }, get fur2() { return this.dyes[ this.character ].fur2; }, get fur3() { return this.dyes[ this.character ].fur3; }, tune: clean( saved( 'tune' ) ) }; Object.assign( me, readLooks( saved, me.character ) ); if ( ! COLORS.includes( me.color ) ) me.color = COLORS[ Math.floor( Math.random() * COLORS.length ) ];
const look = () => lookOf( me ), myName = () => ( me.name || 'Snail' ).slice( 0, 18 ), say = ( t ) => { load.querySelector( 'p' ).textContent = t; };
// (what a ban goes by: made up here, says nothing about anyone)
let tag = saved( 'tag' ); if ( typeof tag !== 'string' ) save( 'tag', tag = [ ...crypto.getRandomValues( new Uint8Array( 12 ) ) ].map( ( v ) => v.toString( 16 ).padStart( 2, '0' ) ).join( '' ) );

try {

	say( 'Starting' ); const engine = await createEngine( { scale: saved( 'scale', matchMedia( '(hover: none) and (pointer: coarse)' ).matches ? 0.75 : 1 ) } );
	const input = createInput( engine.renderer.domElement ), G = createGame( { engine, input, me } ); input.invert = saved( 'invert', false ); input.tricks = saved( 'tricks', true ); await G.warm( say );
	setVolume( saved( 'volume', 0.6 ) ); engine.speedFx.enabled = saved( 'rush', ! calm ); const music = createMusic(); music.volume = saved( 'music', MUSIC );
	for ( const e of [ 'pointerdown', 'pointerup', 'keydown' ] ) addEventListener( e, () => music.start( unlock() ) );
	const full = G.full = createFullscreen( { isTouch: () => input.touch, saved, save } ), awake = createAwake(), state = () => G.M.state;
	let online = null, voice = null; const transport = () => ( q.get( 't' ) === 'loop' ? new LoopbackTransport( { lag: + ( q.get( 'lag' ) ?? 0 ) } ) : new NetlibTransport() );
	const enter = ( s ) => {

		online = s; s.fit = ( look, members ) => ownColor( look, members, Object.values( state().players ).filter( ( p ) => p.cpu !== undefined ).map( ( p ) => p.color ) ); ui.chatOf( s.code, s.said );
		// (someone had my colour: the host gave me another, for this game; the one I like stays saved)
		const mine = s.member( s.me )?.look?.color, other = COLORS.includes( mine ) && mine !== me.color; if ( other ) { me.color = mine; ui.redraw(); }
		voice = createVoice( { transport: s.t, session: s } ); voice.volume = saved( 'voices', 1 ); voice.input = saved( 'mic', 'ptt' );
		s.on( 'chat', ( id, text ) => { if ( voice?.muted( id ) ) return; const o = G.net?.others.get( id ); ui.say( o?.name ?? '?', text, o?.color ); } ); s.on( 'request', ( id, r ) => ui.ask( r.name, () => s.accept( id ), () => s.deny( id ) ) );
		s.on( 'owner', ( id ) => { ui.clearAsks(); ui.say( '', id === s.me ? 'You\'re the host now' : `${ s.member( id )?.name ?? 'Someone else' } is the host now` ); } );
		s.on( 'mismatch', ( n, whose ) => ui.say( '', whose === 'mine' ? `${ n } couldn't join: this page is an older version than theirs. Reload it and host again` : `${ n } couldn't join: they're on an older version, and have to reload` ) );
		s.on( 'ended', ( why ) => { online = null; voice?.close(); voice = null; G.stopped(); ui.over( why[ 0 ].toUpperCase() + why.slice( 1 ) + '.' ); } );
		let known = new Map( s.members.map( ( m ) => [ m.id, m.name ] ) );
		s.on( 'roster', ( list ) => { const now = new Map( list.map( ( m ) => [ m.id, m.name ] ) ); for ( const [ id, n ] of now ) if ( ! known.has( id ) && id !== s.me ) ui.say( '', `${ n } joined` ); for ( const [ id, n ] of known ) if ( ! now.has( id ) && id !== s.me ) ui.say( '', `${ n } left` ); known = now; } );
		G.play( link( s, G.M ) ); s.setReady(); ui.status( '' ); ui.busy( false ); if ( other ) ui.say( '', 'Someone already has your color, so you got a new one' );

	};
	let retry = ''; // (the code to come back with)
	const failed = ( e ) => { ui.status( e?.message ? e.message[ 0 ].toUpperCase() + e.message.slice( 1 ) + '.' : 'Something went wrong.' ); if ( e?.old ) { retry = e.old; ui.reload(); } ui.busy( false ); };
	const retune = ( l ) => { me.tune = l; save( 'tune', l ); online?.setLook( look() ); };
	const opts = ( o ) => { if ( G.act( { type: 'opts', opts: o } ) !== false && ( ! online || online.isOwner ) ) keep( o, state().opts, TRACKS, { saved, save } ); }, asLiked = () => G.act( { type: 'opts', opts: liked( TRACKS, saved ) } );
	const voiced = ( pub ) => ( pub ? saved( 'voicePublic', false ) : saved( 'voice', true ) ); // (with strangers: off, unless they've turned it on there before)
	const open = async ( pub ) => { const ask = saved( 'ask', false ) === true; enter( await Session.host( { transport: transport(), name: myName(), look: look(), tag, seed: 0, autoAccept: ! ask, config: { public: pub, voice: voiced( pub ), ask } } ) ); asLiked(); advertise(); };
	// into someone's game. (there's an answer soon, or word that the host's been asked, or nobody's there. patient: it may be a slow connection)
	const reach = async ( code, patient ) => {

		const t = transport(); let s; try { s = await Session.join( { transport: t, code, name: myName(), look: look(), tag } ); } catch ( e ) { t.close(); throw e; }
		ui.status( 'Connecting…' );
		await new Promise( ( done, fail ) => {

			let silent = false; const no = ( why ) => { clearTimeout( timer ); s.finish( why ); t.close(); fail( Object.assign( new Error( why ), { old: ( s.outdated === 'mine' || silent ) && code.trim().toUpperCase() } ) ); }, timer = setTimeout( () => { silent = true; no( 'that game isn\'t answering. Reload the page and try again' ); }, patient ? 15000 : 10000 );
			s.on( 'asked', () => { clearTimeout( timer ); ui.status( 'Waiting for the host to let you in…' ); } );
			s.on( 'denied', no ); s.on( 'ended', ( why ) => { if ( online !== s ) no( why ); } ); s.on( 'welcome', ( w ) => { clearTimeout( timer ); G.M.stop(); G.M.apply( w.snap, true ); enter( s ); done(); } );

		} );

	};
	// ---- open games: what mine says of itself, and the list of the others'
	const room = () => saved( 'room', '' ) || ( me.name ? `${ myName() }'s game` : 'Open game' );
	const advertise = () => { if ( ! online?.isOwner ) return; const S = state(); online.advertise( { v: VERSION, name: room(), host: myName(), ...{ where: TRACKS[ S.opts.track ].name, how: `${ SPEEDS[ S.opts.speed ][ 0 ] } · ${ S.opts.laps } lap${ S.opts.laps > 1 ? 's' : '' }` }, busy: S.phase !== 'lobby', ask: ! online.autoAccept } ); };
	setInterval( advertise, 1000 );
	let seen = []; const finder = createFinder( { transport, show: ( r ) => { seen = r?.games ?? []; ui.finder.show( r ); } } );
	const ui = createUI( { me, on: {
		pad: () => input.pad, input: () => input, online: () => !! online, voice: () => voice, solo() { G.play( null ); asLiked(); },
		async host() { ui.busy( true ); ui.status( 'Making a game…' ); try { await open( saved( 'public', false ) === true ); } catch ( e ) { failed( e ); } },
		async join( code ) { if ( ! code.trim() ) { ui.status( 'Type the code your friend gave you.' ); return; } ui.busy( true ); ui.status( 'Joining…' ); try { await reach( code, true ); } catch ( e ) { failed( e ); } },
		reload() { location.assign( `${ location.pathname }?join=${ encodeURIComponent( retry ) }&fresh=${ Date.now() }${ outerPage() ? '&in=1' : '' }` ); }, // (fresh: not a copy the browser kept)
		// ---- open games
		find( v ) { if ( v ) finder.open(); else finder.close(); }, nofind() { ui.finder.close(); },
		async joinGame( code ) { const g = seen.find( ( x ) => x.code === code ); ui.finder.close(); ui.busy( true ); ui.status( 'Joining…' ); try { await reach( code, g?.ask ); } catch ( e ) { failed( e ); } },
		async quick() {

			ui.finder.close(); ui.busy( true ); ui.status( 'Looking for a race…' ); const t = transport();
			try {

				const { games } = await lobbies( t ).finally( () => t.close() );
				for ( const g of quickest( games ) ) { ui.status( 'Joining…' ); try { await reach( g.code ); return; } catch { /* (gone, or full by now: the next) */ } }
				ui.status( 'Starting one…' ); await open( true ); ui.say( '', 'No open games just now, so this is one: others can find it and join.' );

			} catch ( e ) { failed( e ); }

		},
		pub() { const v = ! online.config.public; save( 'public', v ); online.setConfig( { public: v, voice: voiced( v ) } ); advertise(); ui.say( '', v ? `Anyone can find this game now.${ voiced( v ) ? '' : ' Voice chat is off: the switch turns it on' }` : 'Only those with the code can join now' ); },
		room( v ) { save( 'room', v.trim().slice( 0, 24 ) ); advertise(); },
		color( c ) { me.color = c; save( 'color', c ); online?.setLook( look() ); ui.redraw(); },
		dye( v ) { const [ part, c ] = v.split( ',' ); if ( part === 'stripe' ) save( 'stripe', me.stripe = hex( c ) ); else { me.dyes[ me.character ][ part ] = hex( c ); save( 'dyes', me.dyes ); } online?.setLook( look() ); ui.redraw(); },
		character( c ) { me.character = known( c ); save( 'character', me.character ); online?.setLook( look() ); ui.redraw(); },
		tune( v ) { const [ i, by ] = v.split( ',' ).map( Number ); retune( point( me.tune, i, by ) ); }, preset( i ) { retune( clean( PRESETS[ + i ]?.[ 1 ] ) ); },
		async copy( _, b ) { const url = `${ location.origin }${ location.pathname }?join=${ online.code }`; try { await navigator.clipboard.writeText( url ); b.textContent = 'Copied'; } catch { prompt( 'Invite link:', url ); } },
		kick( id ) { online?.kick( id ); }, ban( id ) { online?.kick( id, true ); }, unban( t ) { online?.unban( t ); }, end() { ui.menu( false ); online?.end(); }, pass( id ) { online?.passHost( id ); }, mute( id ) { voice?.mute( id ); }, talk( v ) { voice?.talk( v ); },
		voiceOn() { const v = online.config.voice === false; online.setConfig( { voice: v } ); save( online.config.public ? 'voicePublic' : 'voice', v ); }, auto() { online.autoAccept = ! online.autoAccept; online.setConfig( { ask: ! online.autoAccept } ); save( 'ask', ! online.autoAccept ); },
		mic( v ) { if ( voice ) voice.input = v; save( 'mic', v ); }, voices( v ) { if ( voice ) voice.volume = v; save( 'voices', v ); },
		track( i ) { opts( { track: + i } ); }, laps( n ) { opts( { laps: + n } ); }, speed( i ) { opts( { speed: + i } ); }, portals() { opts( { portals: ! state().opts.portals } ); }, cpus( by ) { opts( { cpus: ( state().opts.cpus ?? 0 ) + + by } ); }, fill() { opts( { fill: ! state().opts.fill } ); }, salted() { opts( { salted: ! state().opts.salted } ); }, salts( by ) { opts( { salts: state().opts.salts + + by } ); }, take() { G.take(); }, collide() { opts( { collide: ! state().opts.collide } ); }, start() { G.act( { type: 'start' } ); }, reset() { G.reset(); },
		again() { G.act( { type: 'lobby' } ); G.act( { type: 'start' } ); ui.menu( false ); }, lobby() { G.act( { type: 'lobby' } ); ui.menu( false ); }, resume() { ui.menu( false ); },
		leave() { ui.menu( false ); if ( online ) online.leave(); else { G.act( { type: 'lobby' } ); G.stopped(); } }, title() { location.assign( location.pathname + ( outerPage() ? '?in=1' : '' ) ); },
		chat( text ) { const t = online?.chat( text ); if ( t ) ui.say( myName(), t, me.color ); return t || ! online ? 0 : online.wait; },
		tricks( v ) { input.tricks = v; save( 'tricks', v ); }, invert( v ) { input.invert = v; save( 'invert', v ); ui.redraw(); }, rush( v ) { engine.speedFx.enabled = v; save( 'rush', v ); }, music( v ) { music.volume = v; save( 'music', v ); }, volume( v ) { setVolume( v ); save( 'volume', v ); }, full( v ) { full.wanted = v; }, scale( v ) { engine.scale = v; engine.resize(); save( 'scale', v ); }
	} } );
	// (the page closed or reloaded: the host's part goes to someone else at once)
	G.said = ( t ) => ui.say( '', t );
	addEventListener( 'pagehide', () => online?.leave( true ) );
	let last = performance.now();
	engine.renderer.setAnimationLoop( () => { const now = performance.now(), dt = Math.min( 0.1, ( now - last ) / 1000 ); last = now; U.time.value = now / 1000; input.pad.poll( now ); if ( input.pad.using && input.pad.any ) music.start( unlock() ); ui.pads.tick( now ); G.frame( dt, now ); voice?.update(); music.update( G.title || state().phase === 'lobby' ? 'title' : G.track.song ? G.track.song( G.along ) : song( G.track.theme ), G.title || state().phase === 'lobby' ? 1 : THEMES[ G.track.theme ]?.slow ); ui.update( G ); awake.on = input.touch && ! G.title; G.draw(); } );
	window.__sk = { G, engine, music, loudness, get session() { return online; } }; load.remove();
	if ( q.get( 'join' ) ) ui.code = q.get( 'join' ); if ( q.has( 'solo' ) ) G.play( null ); if ( q.has( 'host' ) ) document.querySelector( '[data-a=host]' ).click();

} catch ( e ) { console.error( e ); say( e.noGraphics ? 'SnailKart can\'t use this device\'s graphics card. In your browser\'s settings, search for "graphics acceleration" (or "hardware acceleration"), turn it on and restart the browser. If it\'s on already, update the graphics driver, or try another browser.' : `This didn't start: ${ e.message }` ); load.classList.add( 'bad' ); }
