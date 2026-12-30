// Everything on the page over the game: the title, the lobby, place, lap and clock, the map, results, the menu, chat, name tags.
import * as THREE from 'three/webgpu';
import { GAME_NAME, MAX_PLAYERS, saved, save } from '../game/name.js';
import { TRACKS } from '../game/tracks.js';
import { COLORS } from '../game/colors.js';
import { CHARACTERS } from '../game/characters.js';
import { MUSIC } from '../game/music.js';
import { READY, LAPS, SPEEDS } from '../game/race.js';
import { GOOD, BEST, RED } from '../game/rev.js';
import { ITEMS } from '../game/items.js';
import { STATS, POINTS, MOST, PRESETS, spent, called } from '../game/tune.js';
import { ICONS, CANS, COIN } from './icons.js';
import { createChatLog } from './chatlog.js';
import { createFinderPanel } from './finder.js';

const esc = ( s ) => String( s ).replace( /[&<>"']/g, ( c ) => `&#${ c.charCodeAt( 0 ) };` ), safe = ( c ) => ( /^#[0-9a-f]{6}$/i.test( c ?? '' ) ? c : '#cccccc' );
const time = ( t ) => `${ Math.floor( t / 60 ) }:${ ( Math.floor( t * 100 ) / 100 % 60 ).toFixed( 2 ).padStart( 5, '0' ) }`, nth = ( n ) => [ 'th', 'st', 'nd', 'rd' ][ n % 100 >> 3 ^ 1 && n % 10 ] || 'th';

const TURNED = [ 'S climbs, W dives', 'Thumb down to climb, up to dive' ];
const TIPS = { guard: [ 'Your guard shell takes the next hit for you', 'Your guard shell takes the next hit for you' ], warn: [ 'C looks back. Hold S and click to drop an item behind you', 'Hold the eye to look back; Brake and the item drops it' ], fly: [ 'W climbs, S dives', 'Thumb up or down to climb or dive' ], flip: [ 'Tap Space to flip! Steer as you tap to dodge that way', 'Tap Drift to flip! Steer as you tap to dodge that way' ], sea: [ 'Hold Space, let go to leap off a wave', 'Hold Drift, let go to leap off a wave' ] };

export function createUI( { me, on } ) {

	const root = document.createElement( 'div' ); root.id = 'ui';
	root.innerHTML = `
	<section id="title" hidden><h1>${ esc( GAME_NAME ).replace( /(?<=[a-z])(?=[A-Z])/, '<br>' ) }</h1>
		<div class="who"><div class="name"><input id="pname" maxlength="18" placeholder="Your name" autocomplete="off" spellcheck="false" aria-label="Your name"></div><div class="picks"></div><div class="swatches"></div><button class="alt tuner" data-a="garage"></button></div>
		<div class="go"><button class="big" data-a="solo">Play solo</button><button class="big alt" data-a="host">Host a game</button><button data-a="quick">Quick race</button><button class="alt" data-a="find">Find a game</button></div>
		<form class="join"><input id="code" maxlength="8" placeholder="Code" autocomplete="off" spellcheck="false" aria-label="Game code"><button class="alt">Join</button></form><p class="status" role="status"></p></section>
	<section id="lobby" hidden></section>
	<div id="hud" hidden><div class="alert" hidden></div><div class="place"><b></b><sup></sup><small></small></div><div class="laps"></div><div class="times"></div><svg class="map" aria-hidden="true"></svg><ol class="board"></ol><div class="speed"><b></b><small>km/h</small><i></i></div><div class="coins">${ COIN }<b>0</b></div><div class="item"><i></i><u></u></div><div class="next"><i></i><u></u></div><div class="warn" hidden><b>!</b><i></i><small></small></div></div>
	<div id="note" aria-live="polite"></div><div id="tip" aria-live="polite"></div>
	<div id="rev" hidden><small></small><div style="--good:${ GOOD * 100 }%; --best0:${ BEST[ 0 ] * 100 }%; --best1:${ BEST[ 1 ] * 100 }%; --red:${ RED * 100 }%"><i></i></div></div>
	<div id="shout" aria-live="polite"></div><section id="results" hidden></section><div id="tags"></div>
	<div id="chat"><div class="log"></div><input maxlength="200" placeholder="Say something" hidden aria-label="Chat message"></div>
	<div id="thumbs" hidden><button data-h="brake">Brake</button><button data-h="item" aria-label="Use the item"></button><button data-h="drift">Drift</button><button data-h="swap" aria-label="Swap items"></button><button data-h="look" aria-label="Look back">👁</button></div>
	<button id="talk" hidden></button><div id="asks"></div><button id="chat-btn" hidden aria-label="Chat">💬</button><button id="reset-btn" hidden data-a="reset" aria-label="Back on the road">↺</button><button id="menu-btn" aria-label="Menu">☰</button>
	<section id="menu" hidden><div class="card"><h2></h2><button data-a="resume" class="big">Back to the game</button>
		<div class="code" hidden><small>Game code</small><b></b><button class="alt" data-a="copy">Copy invite link</button></div><div id="mlist"></div>
		<label>Music <input type="range" id="music" min="0" max="1" step="0.05"></label><label>Sound effects <input type="range" id="vol" min="0" max="1" step="0.05"></label>
		<label class="voice">Microphone <select id="mic"><option value="ptt">Hold T to talk</option><option value="open">Always on</option><option value="off">Off</option></select></label><label class="voice">Voices <input type="range" id="voices" min="0" max="2" step="0.1"></label>
		<label>Picture <select id="res"><option value="1">Sharp</option><option value="0.75">Balanced</option><option value="0.5">Fast</option></select></label><label>Speed effects <select id="rush"><option value="1">On</option><option value="0">Off</option></select></label><label>Flying up and down <select id="invert"><option value="0">Normal</option><option value="1">Inverted</option></select></label>
		<label class="full" hidden>Full screen <select id="full"><option value="1">On</option><option value="0">Off</option></select></label>
		<button data-a="again" class="alt host">Restart the race</button><button data-a="lobby" class="alt host">Back to the lobby</button><button data-a="leave" class="alt game">Leave</button><button data-a="end" class="alt" hidden>End the game for everyone</button></div></section>
	<section id="garage" hidden></section>
	<section id="over" hidden><div class="card"><h2>That's all</h2><p></p><button class="big" data-a="title">Back to the title</button></div></section>`;
	document.body.append( root );
	const $ = ( s ) => root.querySelector( s ), html = ( e, h ) => { if ( e.was !== h ) { e.was = h; e.innerHTML = h; } }, text = ( e, t ) => { if ( e.was !== t ) { e.was = t; e.textContent = t; } };
	let managed = null, garage = false, input = null, titled = null, resets = false, lobbyOn = false;
	root.addEventListener( 'click', ( e ) => { const a = e.target.closest( '[data-a]' ); if ( ! a || a.disabled ) return; if ( a.dataset.a === 'find' ) { finder.open(); return; } if ( a.dataset.a === 'dye' ) { dye = a.dataset.v === '1'; ui.redraw(); return; } if ( a.dataset.a === 'garage' ) { garage = ! garage; a.blur(); return; } if ( a.dataset.a === 'manage' ) { managed = managed === a.dataset.v ? null : a.dataset.v; return; } if ( [ 'kick', 'ban', 'pass' ].includes( a.dataset.a ) ) managed = null; on[ a.dataset.a ]?.( a.dataset.v, a ); a.blur(); } );
	for ( const b of root.querySelectorAll( '[data-h]' ) ) { b.addEventListener( 'pointerdown', ( e ) => { e.preventDefault(); b.setPointerCapture( e.pointerId ); input?.hold( b.dataset.h, true ); } ); for ( const t of [ 'pointerup', 'pointercancel', 'lostpointercapture' ] ) b.addEventListener( t, () => input?.hold( b.dataset.h, false ) ); }
	const name = $( '#pname' ), code = $( '#code' ); name.value = me.name ?? ''; name.addEventListener( 'input', () => { me.name = name.value.trim(); save( 'name', me.name ); } );
	$( '.join' ).addEventListener( 'submit', ( e ) => { e.preventDefault(); on.join( code.value ); } );
	// (what the colours are for: the kart, or who drives it; those can be as they are, too)
	let dye = false; const swatches = () => { const [ part ] = CHARACTERS[ me.character ].fur, own = dye ? me.fur : me.color; return `<div class="seg">${ [ 'Kart', part ].map( ( n, i ) => `<button data-a="dye" data-v="${ i }" class="${ !! i === dye ? 'on' : '' }" aria-pressed="${ !! i === dye }">${ n }</button>` ).join( '' ) }${ dye ? `<button data-a="fur" data-v="" class="plain ${ me.fur ? '' : 'on' }" aria-pressed="${ ! me.fur }">Natural</button>` : '' }</div>` + COLORS.map( ( c ) => `<button data-a="${ dye ? 'fur' : 'color' }" data-v="${ c }" style="--c:${ c }" class="${ c === own ? 'on' : '' }" aria-label="${ dye ? part : 'Kart' } color ${ c }"></button>` ).join( '' ); };
	const picks = () => Object.entries( CHARACTERS ).map( ( [ id, c ] ) => `<button data-a="character" data-v="${ id }" class="${ id === me.character ? 'on' : '' }" aria-pressed="${ id === me.character }" title="${ c.name }"><img src="${ import.meta.env.BASE_URL }models/${ id }.webp" alt=""><span>${ c.name }</span></button>` ).join( '' );
	const calm = matchMedia( '(prefers-reduced-motion: reduce)' ).matches, coarse = matchMedia( '(hover: none) and (pointer: coarse)' ).matches;
	for ( const [ id, k, d, f ] of [ [ '#music', 'music', MUSIC, ( v ) => on.music( + v ) ], [ '#vol', 'volume', 0.6, ( v ) => on.volume( + v ) ], [ '#voices', 'voices', 1, ( v ) => on.voices( + v ) ], [ '#mic', 'mic', 'ptt', ( v ) => on.mic( v ) ], [ '#res', 'scale', coarse ? 0.75 : 1, ( v ) => on.scale( + v ) ], [ '#rush', 'rush', ! calm, ( v ) => on.rush( v === '1' ) ], [ '#invert', 'invert', false, ( v ) => on.invert( v === '1' ) ] ] ) { const e = $( id ), v = saved( k, d ); e.value = typeof v === 'boolean' ? + v : v; e.addEventListener( e.tagName === 'SELECT' ? 'change' : 'input', () => { f( e.value ); if ( e.tagName === 'SELECT' ) e.blur(); } ); }
	$( '#full' ).addEventListener( 'change', ( e ) => on.full( e.target.value === '1' ) );
	const talk = $( '#talk' ), typing = ( e ) => e.target.closest?.( 'input, textarea, select' );
	addEventListener( 'keydown', ( e ) => { if ( typing( e ) || e.repeat || e.ctrlKey || e.metaKey || e.altKey ) return; if ( e.code === 'KeyT' ) on.talk( true ); if ( e.code === 'KeyR' && resets ) on.reset(); if ( e.key === 'Enter' && on.online() && ! e.target.closest?.( 'button' ) ) { openChat( true ); e.preventDefault(); } if ( e.key === 'Escape' && garage ) { garage = false; return; } if ( e.key === 'Escape' && titled === false && $( '#over' ).hidden ) ui.menu(); } );
	addEventListener( 'keyup', ( e ) => { if ( e.code === 'KeyT' ) on.talk( false ); } ); addEventListener( 'blur', () => on.talk( false ) );
	talk.addEventListener( 'pointerdown', ( e ) => { e.preventDefault(); talk.setPointerCapture?.( e.pointerId ); on.talk( true ); } ); for ( const t of [ 'pointerup', 'pointercancel', 'lostpointercapture' ] ) talk.addEventListener( t, () => on.talk( false ) );

	// ---- chat: closed, its last few words, fading; open, all of it
	const log = $( '#chat .log' ), words = $( '#chat input' ), kept = createChatLog( { saved, save } );
	const openChat = ( v ) => { if ( v === ! words.hidden ) return; words.hidden = ! v; $( '#chat' ).classList.toggle( 'open', v ); log.scrollTop = log.scrollHeight; if ( v ) words.focus(); else words.blur(); };
	const put = ( who, said, color, old ) => { const d = document.createElement( 'div' ); d.classList.toggle( 'old', !! old ); if ( who ) { const n = document.createElement( 'b' ); n.style.color = safe( color ); n.textContent = who + ' '; d.append( n ); } d.append( said ); log.append( d ); while ( log.children.length > kept.KEPT ) log.firstChild.remove(); log.scrollTop = log.scrollHeight; if ( ! old ) setTimeout( () => d.classList.add( 'old' ), 9000 ); };
	words.addEventListener( 'keydown', ( e ) => { e.stopPropagation(); if ( e.key === 'Enter' ) { if ( words.value.trim() ) on.chat( words.value ); words.value = ''; } if ( e.key === 'Enter' || e.key === 'Escape' ) openChat( false ); } );
	addEventListener( 'pointerdown', ( e ) => { if ( ! words.hidden && ! e.target.closest?.( '#chat, #chat-btn' ) ) openChat( false ); } ); $( '#chat-btn' ).addEventListener( 'click', () => openChat( true ) );
	$( '#menu-btn' ).addEventListener( 'click', () => ui.menu() );

	// ---- the map
	let mapped = null, fit = null; const map = $( '.map' ), dots = new Map();
	const drawMap = ( T ) => { mapped = T; const P = T.S.map( ( q ) => [ - q.p[ 0 ], - q.p[ 2 ] ] ), x0 = Math.min( ...P.map( ( p ) => p[ 0 ] ) ), y0 = Math.min( ...P.map( ( p ) => p[ 1 ] ) ), w = Math.max( ...P.map( ( p ) => p[ 0 ] ) ) - x0, h = Math.max( ...P.map( ( p ) => p[ 1 ] ) ) - y0, d = 'M' + P.filter( ( _, i ) => i % 6 === 0 ).map( ( p ) => p.map( ( v ) => v.toFixed( 1 ) ) ).join( 'L' ) + 'Z', o = T.at( 0 ); fit = Math.max( w, h ) / 170; map.setAttribute( 'viewBox', `${ x0 - 12 * fit } ${ y0 - 12 * fit } ${ w + 24 * fit } ${ h + 24 * fit }` ); map.innerHTML = `<path d="${ d }" fill="none" stroke="#14213d" stroke-width="${ 13 * fit }" stroke-linejoin="round"/><path d="${ d }" fill="none" stroke="#fffdf5" stroke-width="${ 7 * fit }" stroke-linejoin="round"/>${ T.shorts.map( ( q ) => { let l = []; for ( let s = q.from; s <= q.to; s += 5 ) { const [ x, , z ] = T.place( s, q.u( s ), 0 ); l.push( `${ ( - x ).toFixed( 1 ) },${ ( - z ).toFixed( 1 ) }` ); } l = 'M' + l.join( 'L' ); return `<path d="${ l }" fill="none" stroke="#14213d" stroke-width="${ 8 * fit }"/><path d="${ l }" fill="none" stroke="#ffc21f" stroke-width="${ 4.5 * fit }"/>`; } ).join( '' ) }<path d="M${ - o.x - o.r[ 0 ] * 9 * fit },${ - o.z - o.r[ 2 ] * 9 * fit }L${ - o.x + o.r[ 0 ] * 9 * fit },${ - o.z + o.r[ 2 ] * 9 * fit }" stroke="#14213d" stroke-width="${ 4 * fit }"/>`; dots.clear(); };
	const v = new THREE.Vector3(), tags = new Map(); let shout = '';
	const people = ( G ) => { const s = G.net?.session, list = s ? s.members.map( ( m ) => ( { id: m.id, name: m.name, color: safe( m.id === s.me ? me.color : G.net.others.get( m.id )?.color ), me: m.id === s.me, host: m.id === s.ownerId, away: m.id !== s.me && ! s.status.get( m.id )?.active } ) ) : [ { id: 'me', name: me.name || 'You', color: me.color, me: true } ]; return [ ...list, ...G.bots.map( ( b ) => ( { id: b.id, name: b.name, color: b.color } ) ) ]; };
	const roster = ( G, list ) => { const s = G.net.session, vc = on.voice(), hear = vc && vc.state !== 'none' && vc.state !== 'unavailable'; return `<ul class="players">${ list.map( ( p ) => `<li data-id="${ esc( p.id ) }" style="--c:${ p.color }"><i></i><span>${ esc( p.name ) }${ p.me ? ' <em>you</em>' : '' }${ p.host ? ' <em>host</em>' : '' }${ p.away ? ' <em>away</em>' : '' }</span>${ ( hear || s?.config.public ) && ! p.me ? `<button class="kick" data-a="mute" data-v="${ esc( p.id ) }" aria-label="Mute or unmute ${ esc( p.name ) }">${ vc.muted( p.id ) ? '🔇' : '🔊' }</button>` : '' }${ s.isOwner && ! p.me ? `<button class="kick" data-a="manage" data-v="${ esc( p.id ) }" aria-label="Host's options for ${ esc( p.name ) }">•••</button>` : '' }</li>${ s.isOwner && managed === p.id ? `<li class="manage"><button data-a="pass" data-v="${ esc( p.id ) }">Make host</button><button data-a="kick" data-v="${ esc( p.id ) }">Kick</button><button data-a="ban" data-v="${ esc( p.id ) }">Ban</button></li>` : '' }` ).join( '' ) }${ s.isOwner ? s.bans.map( ( b ) => `<li class="banned"><span>${ esc( b.name ) } <em>banned</em></span><button class="kick" data-a="unban" data-v="${ esc( b.tag ) }">Let back in</button></li>` ).join( '' ) : '' }</ul>`; };

	const finder = createFinderPanel( { root, words: { quick: 'Quick race', busy: 'Racing' }, on } );
	// (what the host calls it: kept as it's typed; the panel around it isn't drawn anew meanwhile)
	const lobbyEl = $( '#lobby' ), naming = () => document.activeElement?.id === 'room'; lobbyEl.addEventListener( 'input', ( e ) => { if ( e.target.id === 'room' ) on.room( e.target.value ); } ); lobbyEl.addEventListener( 'keydown', ( e ) => { if ( e.target.id === 'room' && e.key === 'Enter' ) e.target.blur(); } );
	const named = () => { const e = $( '#room' ); if ( e && ! e.placeholder ) { e.placeholder = me.name ? `${ me.name }'s game` : 'Open game'; e.value = saved( 'room', '' ); } };

	const ui = {
		finder,
		say( who, said, color = '#fff' ) { put( who, said, color ); kept.add( who, said, color ); }, chatOf( c ) { log.innerHTML = ''; for ( const l of kept.open( c ) ) put( ...l, true ); },
		status( t ) { $( '#title .status' ).textContent = t; }, busy( b ) { for ( const x of root.querySelectorAll( '#title button' ) ) x.disabled = b; }, set code( c ) { code.value = c; },
		menu( open = $( '#menu' ).hidden ) { $( '#menu' ).hidden = ! open; }, over( why ) { $( '#over p' ).textContent = why; $( '#over' ).hidden = false; ui.menu( false ); },
		redraw() { html( $( '#title .swatches' ), swatches() ); html( $( '#title .picks' ), picks() ); }, clearAsks() { $( '#asks' ).innerHTML = ''; },
		ask( who, yes, no ) { const d = document.createElement( 'div' ); d.innerHTML = '<span></span><button>Let in</button><button class="alt">No</button>'; d.firstChild.textContent = `${ who } wants to join`; const [ a, b ] = d.querySelectorAll( 'button' ); a.onclick = () => { yes(); d.remove(); }; b.onclick = () => { no(); d.remove(); }; $( '#asks' ).append( d ); },
		update( G ) {

			const h = G.hud, S = G.M.state, title = h.phase === 'title', touch = G.input.touch, host = ! G.net || G.net.session.isOwner, menu = ! $( '#menu' ).hidden, s = G.net?.session; input = G.input;
			if ( titled !== title ) { titled = title; $( '#title' ).hidden = ! title; $( '#menu-btn' ).textContent = title ? '⚙️' : '☰'; if ( title ) { log.innerHTML = ''; ui.clearAsks(); } }
			input.active = ! menu && $( '#over' ).hidden; const list = people( G ), by = new Map( list.map( ( p ) => [ p.id, p ] ) ), inRace = h.phase === 'ready' || h.phase === 'race';
			document.body.classList.toggle( 'touch', touch ); $( '#chat-btn' ).hidden = ! touch || ! s || title; $( '#chat' ).hidden = title;
			resets = h.phase === 'race' && h.done === null && ! menu; $( '#reset-btn' ).hidden = ! touch || ! resets; input.sticks = inRace && h.done === null && ! menu; $( '#thumbs' ).hidden = ! touch || ! inRace || h.done !== null || menu;

			// ---- the lobby
			lobbyOn = h.phase === 'lobby'; $( '#lobby' ).hidden = ! lobbyOn;
			if ( lobbyOn && ! naming() ) {

				const o = S.opts, dis = host ? '' : 'disabled', sw = ( label, act, v ) => `<div class="row"><span>${ label }</span><button role="switch" aria-checked="${ v }" aria-label="${ label }" class="switch ${ v ? 'on' : '' }" data-a="${ act }" ${ dis }><i></i></button></div>`;
				html( $( '#lobby' ), `${ s ? `<div class="code"><small>Game code</small><b>${ esc( s.code ) }</b><button class="alt" data-a="copy">Copy invite link</button></div>${ roster( G, list ) }<small>${ list.length } of ${ MAX_PLAYERS } players</small>` : '<h2>Solo race</h2>' }${ s ? `<div class="row"><span>Public: anyone can find and join</span><button role="switch" aria-checked="${ !! s.config.public }" aria-label="Public: anyone can find and join" class="switch ${ s.config.public ? 'on' : '' }" data-a="pub" ${ dis }><i></i></button></div>${ s.isOwner && s.config.public ? '<label class="row"><span>Listed as</span><input id="room" maxlength="24" autocomplete="off" spellcheck="false"></label>' : '' }` : '' }<div class="picks">${ picks() }</div><div class="swatches">${ swatches() }</div><button class="alt tuner" data-a="garage">Tune your kart <small>${ esc( called( me.tune ) ) }</small></button>
				<h3>Track</h3><div class="courses">${ TRACKS.map( ( t, i ) => `<button data-a="track" data-v="${ i }" ${ dis } class="${ i === o.track ? 'on' : '' }"><b>${ esc( t.name ) }</b><small>${ esc( t.about ?? '' ) }</small></button>` ).join( '' ) }</div>
				<div class="row"><span>Laps</span><span class="seg">${ LAPS.map( ( n ) => `<button data-a="laps" data-v="${ n }" class="${ n === o.laps ? 'on' : '' }" aria-pressed="${ n === o.laps }" ${ dis }>${ n }</button>` ).join( '' ) }</span></div>
				<div class="row"><span>Speed</span><span class="seg">${ SPEEDS.map( ( [ n ], i ) => `<button data-a="speed" data-v="${ i }" class="${ i === o.speed ? 'on' : '' }" aria-pressed="${ i === o.speed }" ${ dis }>${ n }</button>` ).join( '' ) }</span></div>
				${ sw( 'Portals to other tracks', 'portals', o.portals ) }${ sw( 'Karts bump each other', 'collide', o.collide ) }${ s ? sw( 'Voice chat', 'voiceOn', s.config.voice !== false ) : '' }${ s?.isOwner ? sw( 'Ask me before letting people in', 'auto', ! s.autoAccept ) : '' }
				${ host ? '<button class="big" data-a="start">Start</button>' : '<p class="wait">Waiting for the host to start.</p>' }<dl class="keys">${ ( touch ? [ [ 'Left thumb', 'steer; it drives by itself' ], [ 'Drift', 'hold it round a bend: steer in to tighten, out to widen, let go for a boost. A tap at the edge hops a hole' ], [ 'In the air', 'tap Drift to flip, and land it for a boost' ], [ 'At sea', 'hold Drift, let go to leap off a wave' ], [ 'Flying', 'thumb up and down to climb and dive' ], [ 'Item', 'tap its picture; with Brake held it goes behind you' ], [ 'Second item', 'tap it to swap them' ], [ 'Eye', 'hold it to look back' ] ] : [ [ 'W A S D', 'drive; flying, W and S climb and dive' ], [ 'Space', 'hold it round a bend to drift: steer in to tighten, out to widen, let go for a boost. A tap at the edge hops a hole' ], [ '', 'high in the air, tap to flip' ], [ '', 'at sea, hold, and let go to leap off a wave' ], [ 'Click, E', 'use your item (with S or C held: behind you)' ], [ 'Q', 'swap your two items' ], [ 'C', 'look back' ], [ 'R', 'back on the road' ], ...( s ? [ [ 'T, Enter', 'talk, chat' ] ] : [] ) ] ).map( ( [ k, w ] ) => `<dt>${ k }</dt><dd>${ w }</dd>` ).join( '' ) }</dl><small>Rev before the start and be in the green at "Go!". Coins make you faster, "?" boxes give you an item, and staying close behind someone pulls you along.</small>` ); named();

			}
			// ---- tuning
			if ( ! title && ! lobbyOn ) garage = false; $( '#garage' ).hidden = ! garage; if ( title ) html( $( '#title .tuner' ), `Tune your kart <small>${ esc( called( me.tune ) ) }</small>` );
			if ( garage ) { const l = me.tune, left = POINTS - spent( l ); html( $( '#garage' ), `<div class="card"><h2>Tune your kart</h2><div class="presets">${ PRESETS.map( ( [ n ], i ) => `<button data-a="preset" data-v="${ i }" class="${ called( l ) === n ? 'on' : '' }" aria-pressed="${ called( l ) === n }">${ n }</button>` ).join( '' ) }</div>
				<ul>${ STATS.map( ( [ n, what ], i ) => `<li><span><b>${ n }</b><small>${ what }</small></span><button data-a="tune" data-v="${ i },-1" ${ l[ i ] ? '' : 'disabled' } aria-label="Less ${ n.toLowerCase() }">−</button><span class="pips" role="img" aria-label="${ l[ i ] } of ${ MOST }">${ Array.from( { length: MOST }, ( _, k ) => `<i class="${ k < l[ i ] ? 'on' : '' }"></i>` ).join( '' ) }</span><button data-a="tune" data-v="${ i },1" ${ left > 0 && l[ i ] < MOST ? '' : 'disabled' } aria-label="More ${ n.toLowerCase() }">+</button></li>` ).join( '' ) }</ul>
				<p class="left ${ left ? 'some' : '' }"><b>${ left }</b> ${ left === 1 ? 'point' : 'points' } left${ left ? '' : '. Take one off something to add it elsewhere' }</p><button class="big" data-a="garage">Done</button></div>` ); }
			// ---- the menu
			if ( menu ) { text( $( '#menu h2' ), title ? 'Settings' : 'Menu' ); text( $( '#menu [data-a=resume]' ), title ? 'Done' : 'Back to the game' ); for ( const b of root.querySelectorAll( '#menu .host' ) ) b.hidden = title || ! host || h.phase === 'lobby' || ( b.dataset.a === 'again' && !! s ); $( '#menu .game' ).hidden = title; $( '#menu .code' ).hidden = ! s; if ( s ) text( $( '#menu .code b' ), s.code ); html( $( '#mlist' ), s ? roster( G, list ) : '' ); const heir = s?.isOwner ? s.member( s.heir() ) : null; text( $( '#menu .game' ), heir ? `Leave (${ heir.name } becomes host)` : 'Leave' ); $( '#menu [data-a=end]' ).hidden = ! heir; const f = G.full; $( '#menu .full' ).hidden = ! touch || ! f?.can; if ( f && document.activeElement !== $( '#full' ) ) $( '#full' ).value = f.on ? '1' : '0'; }
			const vc = on.voice(), vs = vc?.state ?? 'none', voiced = !! vc && vs !== 'none' && vs !== 'unavailable'; for ( const l of root.querySelectorAll( '#menu .voice' ) ) l.hidden = ! voiced;
			talk.hidden = title || ! voiced || vc.input === 'off'; if ( ! talk.hidden ) { text( talk, vs === 'denied' ? '🎤 Microphone blocked' : vs === 'asking' ? '🎤 Allow the microphone' : vc.input === 'open' ? '🎤 Mic on' : vc.transmitting ? '🎤 Talking' : touch ? '🎤 Hold to talk' : '🎤 Hold T to talk' ); talk.classList.toggle( 'live', vc.transmitting ); }

			// ---- racing
			$( '#hud' ).hidden = ! inRace; if ( mapped !== G.track && G.track ) drawMap( G.track );
			if ( inRace ) {

				text( $( '.place b' ), h.place ); text( $( '.place sup' ), nth( h.place ) ); text( $( '.place small' ), `of ${ h.of }` ); text( $( '#hud .laps' ), `Lap ${ Math.min( h.lap, h.laps ) }/${ h.laps }` ); text( $( '#hud .times' ), time( h.time ) );
				text( $( '#hud .speed b' ), Math.round( h.speed * 3.6 ) ); $( '#hud .speed i' ).className = h.slide ? `l${ h.level }` : h.draft > 0.05 ? 'tow' : ''; $( '#hud .speed i' ).style.setProperty( '--f', h.slide ? `${ Math.min( 100, h.charge / 2.9 * 100 ) }%` : `${ Math.min( 100, h.draft * 100 ) }%` );
				text( $( '#hud .coins b' ), h.coins ); const cn = $( '#hud .coins' ); if ( cn.n !== h.pops ) { cn.n = h.pops; cn.classList.remove( 'pop' ); void cn.offsetWidth; cn.classList.add( 'pop' ); } cn.classList.toggle( 'full', h.coins >= 100 );
				const [ it, it2 ] = h.items, ids = Object.keys( ICONS ), see = ( q, o = 0 ) => ( q && ! q.wait && q.id === 'dash3' ? CANS[ q.uses ] ?? CANS[ 3 ] : q ? ICONS[ q.wait ? ids[ ( Math.floor( performance.now() / 80 ) + o ) % ids.length ] : q.id ] : '' ), num = ( q ) => ( q && ! q.wait && q.uses > 1 ? `×${ q.uses }` : '' ), pic = see( it ), many = num( it );
				for ( const [ e, bare ] of [ [ $( '#hud .next' ) ], [ $( '[data-h=swap]' ), true ] ] ) { if ( bare ) { html( e, see( it2, 4 ) ); e.hidden = ! it2; } else { html( e.firstChild, see( it2, 4 ) ); text( e.lastChild, num( it2 ) ); e.className = `next${ it2 ? it2.wait ? ' roll' : ' has' : '' }`; } }
				const th = h.threat, we = $( '#hud .warn' ); we.hidden = ! th; const al = $( '#hud .alert' ); al.hidden = ! th || !! th.soft; if ( th ) { const close = Math.max( 0, 1 - th.m / 90 ); al.classList.toggle( 'ahead', th.ahead ); al.classList.toggle( 'near', th.m < 35 ); al.style.setProperty( '--k', ( 0.65 + 0.35 * close ).toFixed( 2 ) ); al.style.setProperty( '--at', `${ 50 + Math.max( - 1, Math.min( 1, th.u / 8 ) ) * 35 }%` ); html( we.children[ 1 ], ICONS[ th.kind ] ); text( we.lastChild, `${ Math.round( th.m ) } m ${ th.ahead ? 'ahead' : 'behind' }` ); we.classList.toggle( 'near', th.m < 35 && ! th.soft ); we.classList.toggle( 'soft', !! th.soft ); we.style.setProperty( '--x', `${ Math.max( - 1, Math.min( 1, th.u / 8 ) ) * 90 }px` ); }
				html( $( '#hud .item i' ), pic ); text( $( '#hud .item u' ), many ); $( '#hud .item' ).className = `item${ it ? it.wait ? ' roll' : ' has' : '' }`; html( $( '[data-h=item]' ), pic + ( many ? `<u>${ many }</u>` : '' ) ); $( '[data-h=item]' ).classList.toggle( 'has', !! it && ! it.wait );
				html( $( '#hud .board' ), h.order.length < 2 ? '' : h.order.map( ( q ) => { const p = by.get( q.id ); return p ? `<li data-id="${ esc( p.id ) }" style="--c:${ p.color }" class="${ p.me ? 'me' : '' }"><i></i><span>${ esc( p.name ) }</span>${ q.done !== null ? '<em>in</em>' : '' }</li>` : ''; } ).join( '' ) );
				for ( const [ id, e ] of dots ) if ( ! by.has( id ) ) { e.remove(); dots.delete( id ); }
				for ( const q of [ ...h.order ].reverse() ) { const p = by.get( q.id ); if ( ! p ) continue; let e = dots.get( q.id ); if ( ! e ) { e = document.createElementNS( 'http://www.w3.org/2000/svg', 'circle' ); e.setAttribute( 'stroke', '#14213d' ); map.append( e ); dots.set( q.id, e ); } const o = G.spot( q.d ); e.style.display = o ? '' : 'none'; if ( ! o ) continue; e.setAttribute( 'cx', - o.x ); e.setAttribute( 'cy', - o.z ); e.setAttribute( 'r', ( p.me ? 9 : 6.5 ) * fit ); e.setAttribute( 'stroke-width', 2.5 * fit ); e.setAttribute( 'fill', p.color ); if ( p.me && map.lastChild !== e ) map.append( e ); }

			}
			$( '#rev' ).hidden = h.rev === null || h.t < READY - 3.2; if ( h.rev !== null ) { $( '#rev i' ).style.left = `${ h.rev * 100 }%`; text( $( '#rev small' ), touch ? 'Hold Rev: be in the green at Go!' : 'Hold W: be in the green at Go!' ); } text( $( '[data-h=drift]' ), h.rev !== null ? 'Rev' : 'Drift' );
			const said = inRace ? h.note : '', ne = $( '#note' ); if ( ne.was !== said ) { ne.was = said; ne.textContent = said; ne.className = ''; if ( said ) { void ne.offsetWidth; ne.className = 'pop'; } }
			// ---- the big words
			let w = '', sub = '', tip = ''; const n = Math.ceil( READY - h.t );
			if ( h.paused && ! title ) { w = 'Paused'; sub = 'Everyone is tabbed out'; } else if ( h.phase === 'ready' ) w = n > 3 ? G.track.name : n; else if ( h.phase === 'race' && h.t < 0.9 ) { w = 'Go!'; sub = h.start; } else if ( h.phase === 'race' && h.done !== null ) { if ( h.clock - h.done < 3 ) { w = `${ h.place }${ nth( h.place ) }!`; sub = time( h.done ); } } else if ( h.phase === 'race' && h.wrong ) w = 'Wrong way!'; else if ( h.phase === 'race' && h.lap > 1 && h.lapTime < 1.6 ) { w = h.arrived ?? ( h.lap === h.laps ? 'Last lap!' : `Lap ${ h.lap }` ); sub = h.arrived ? `${ h.lap === h.laps ? 'Last lap' : `Lap ${ h.lap }` } · ${ time( h.last ) }` : time( h.last ); } else if ( h.phase === 'race' && h.tip && h.done === null ) { w = ''; tip = h.tip === 'item' && h.items[ 0 ] && ! h.items[ 0 ].wait ? `${ ITEMS[ h.items[ 0 ].id ].name }: ${ touch ? 'tap its picture' : 'click or E uses it' }` : ( h.tip === 'fly' && saved( 'invert', false ) ? TURNED : TIPS[ h.tip ] )?.[ touch ? 1 : 0 ] ?? ''; } else if ( h.phase === 'race' && h.next && h.done === null ) { w = 'Portal ahead'; sub = h.next; } else if ( h.phase === 'race' && h.left < 40 && h.of > 1 && h.done === null ) sub = `${ Math.ceil( h.left ) } s left`;
			text( $( '#tip' ), tip );
			const big = w || sub ? `<b>${ esc( w ) }</b><small>${ esc( sub ) }</small>` : ''; if ( big !== shout ) { const pop = ! shout.startsWith( `<b>${ esc( w ) }</b>` ); shout = big; const e = $( '#shout' ); e.innerHTML = big; if ( pop ) { e.className = ''; void e.offsetWidth; e.className = 'pop'; } }
			// ---- results
			$( '#results' ).hidden = h.phase !== 'final'; if ( h.phase === 'final' ) html( $( '#results' ), `<div class="card"><h2>${ esc( by.get( h.order[ 0 ]?.id )?.name ?? '' ) }${ by.get( h.order[ 0 ]?.id )?.me && ! me.name ? ' win' : ' wins' }!</h2><table><thead><tr><th></th><th>Racer</th><th>Time</th><th>Best lap</th></tr></thead><tbody>${ h.order.map( ( q, i ) => { const p = by.get( q.id ); return p ? `<tr class="${ p.me ? 'me' : '' }" style="--c:${ p.color }"><td>${ i + 1 }${ nth( i + 1 ) }</td><td><i></i>${ esc( p.name ) }</td><td>${ q.done === null ? 'Not in' : time( q.done ) }</td><td>${ q.best === null ? '' : time( q.best ) }</td></tr>` : ''; } ).join( '' ) }</tbody></table>${ host ? '<div class="go"><button class="big" data-a="start">Race again</button><button class="big alt" data-a="lobby">Back to the lobby</button></div>' : '<p>The host picks what\'s next.</p>' }</div>` );

			// ---- who's talking
			for ( const e of root.querySelectorAll( '.players [data-id], .board [data-id]' ) ) e.classList.toggle( 'talking', !! ( e.dataset.id === s?.me ? vc?.transmitting : vc?.talking( e.dataset.id ) ) );

			// ---- names over the karts
			const box = $( '#tags' ), over = [ ...G.bots.map( ( b ) => [ b.id, b.name, b.color, b.view ] ), ...( G.net ? [ ...G.net.others.values() ].map( ( q ) => [ q.id, q.name, q.color, G.views.get( q.id ) ] ) : [] ) ];
			for ( const [ id, e ] of tags ) if ( ! over.some( ( q ) => q[ 0 ] === id ) ) { e.remove(); tags.delete( id ); }
			for ( const [ id, called, color, kv ] of over ) { let e = tags.get( id ); if ( ! e ) { e = document.createElement( 'span' ); box.append( e ); tags.set( id, e ); } if ( ! kv?.visible || kv.at !== G.main || h.phase === 'final' ) { e.hidden = true; continue; } const d = kv.pos.distanceTo( G.camera.position ); v.copy( kv.pos ).addScaledVector( kv.up, 2 ); v.project( G.camera ); e.hidden = v.z > 1 || d > 32 || Math.abs( v.x ) > 1.1 || Math.abs( v.y ) > 1.1; text( e, called ); e.style.borderColor = safe( color ); e.classList.toggle( 'talking', !! vc?.talking( id ) ); e.style.transform = `translate(${ ( v.x * 0.5 + 0.5 ) * innerWidth }px, ${ ( 0.5 - v.y * 0.5 ) * innerHeight }px) translate(-50%, -100%)`; }

		}
	};
	ui.redraw(); return ui;

}
