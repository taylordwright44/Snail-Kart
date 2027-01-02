// Full screen on a phone or a tablet, and a phone's picture held wide: the browser's bars and the phone's own away. It takes a tap, so the
// first one anywhere does it, and the buttons that start things; whoever leaves it (a swipe) isn't pulled back in by just playing on: a button in the corner does it. An iPhone's
// Safari has none for a page: there it opens without bars from the Home Screen (index.html, manifest.webmanifest), and sideways.js alone makes it wide.
//   full.can     could it go full screen here?   full.on   is it, as far as can be told?   full.home   an iPhone that isn't running it from there: worth a word
//   full.install   'ask' (the browser would put it on the phone: full.add(), from a tap), 'menu' (only its own menu can), or null (it's there, or no phone)
//   full.wanted = v   the player's own say, kept
import { outerPage } from './outer.js';

const GO = 'solo, host, quick, joinGame, start, again, next, resume, fold'.split( ', ' ).map( ( a ) => `[data-a=${ a }]` ).join() + ',.join button';

/** the way up to hold the picture, from how it's now: that one alone. ('landscape' would let it turn over whenever the phone's tipped past flat.)
    Upright it's as the frame lies in it: sideways.js */
export const wayUp = ( type ) => ( /^landscape-/.test( type ?? '' ) ? type : 'landscape-primary' );

export function createFullscreen( { isTouch, saved, save } ) {

	// (in the sideways frame it's the outer page that goes full screen: the frame stays as it lies until the phone has turned)
	const outer = outerPage() ?? window, doc = outer.document;
	const el = doc.documentElement, ask = el.requestFullscreen ?? el.webkitRequestFullscreen, leave = doc.exitFullscreen ?? doc.webkitExitFullscreen;
	const on = () => !! ( doc.fullscreenElement ?? doc.webkitFullscreenElement ), mode = outer.matchMedia( '(display-mode: standalone), (display-mode: fullscreen)' );
	// (asked each time: a page in full screen, or loaded again just out of it, looks like the app too)
	const app = () => ! on() && ( mode.matches || outer.navigator.standalone === true );
	// The browser's word isn't enough: after the back button, or the phone shut and opened, the bars can be there and it still says it's full.
	// So it's lost too once the picture's smaller than it was, or the page has been away: then the button's there, and starts it afresh.
	let best = {}, lost = false, away = false, soon = 0;
	const look = () => {

		if ( doc.hidden || /^(INPUT|SELECT|TEXTAREA)$/.test( document.activeElement?.tagName ) ) return; // (a keyboard takes room too)
		const w = outer.innerWidth, h = outer.innerHeight, s = outer.screen, lie = w > h, was = best[ lie ] ?? [ 0, 0 ];
		if ( on() ) { best[ lie ] = [ Math.max( w, was[ 0 ] ), Math.max( h, was[ 1 ] ) ]; lost = w < was[ 0 ] - 16 || h < was[ 1 ] - 16; }
		else { best = {}; lost = Math.min( w, h ) < Math.min( s.width, s.height ) - 60 || Math.max( w, h ) < Math.max( s.width, s.height ) - 60; }

	};
	const later = () => { clearTimeout( soon ); soon = setTimeout( look, 700 ); }, back = () => { if ( ! doc.hidden && on() ) away = true; later(); };
	let wanted = saved( 'full', true ), left = false;
	let up = null; // (the same one each time)
	const wide = async () => { if ( outer.sideways ) for ( const way of [ up ??= wayUp( outer.screen.orientation?.type ), 'landscape' ] ) try { await outer.screen.orientation.lock( way ); return; } catch { /* (can't: the frame lies on its side) */ } };
	// (run as an app there's no going full screen to do it at: right away, and at the first tap if that's too soon)
	if ( app() ) { wide(); addEventListener( 'click', wide, { once: true, capture: true } ); }
	const go = async ( afresh = false ) => { if ( ! ask || ( on() || app() ) && ! ( afresh && ( lost || away ) ) ) return; try { if ( on() ) await leave.call( doc ); } catch { /* (it wasn't, whatever it said) */ } try { await ask.call( el, { navigationUI: 'hide' } ); await wide(); } catch { /* (not let: it plays on as it is) */ } };
	const full = {
		get can() { return !! ask && ( ! app() || lost ); },
		home: ! ask && ! app() && /iPhone|iPod/.test( navigator.userAgent ),
		get install() { return app() || outer.installed ? null : outer.installer ? 'ask' : /Android/.test( navigator.userAgent ) ? 'menu' : null; },
		async add() { const e = outer.installer; if ( ! e ) return; outer.installer = null; try { await e.prompt(); } catch { /* (it can be asked just once: the browser hands out another) */ } },
		get on() { return on() && ! lost && ! away; },
		get wanted() { return wanted; },
		set wanted( v ) { wanted = v; save( 'full', v ); if ( v ) go( true ); else if ( on() ) Promise.resolve( leave.call( doc ) ).catch( () => {} ); }
	};
	const changed = () => { if ( ! on() ) left = true; best = {}; lost = away = false; later(); };
	for ( const [ to, e, f ] of [ [ doc, 'fullscreenchange', changed ], [ doc, 'webkitfullscreenchange', changed ], [ doc, 'visibilitychange', back ], [ outer, 'resize', later ], [ outer, 'pageshow', back ] ] ) { to.addEventListener( e, f ); addEventListener( 'pagehide', ( q ) => { if ( ! q.persisted ) to.removeEventListener( e, f ); } ); }
	later();
	addEventListener( 'click', ( e ) => { if ( wanted && isTouch() && ( e.target.closest?.( GO ) || ! left && ! e.target.closest?.( 'input, select, label, #full, #full-btn' ) ) ) go(); }, true );
	addEventListener( 'pointerup', ( e ) => { if ( wanted && ! left && e.pointerType === 'touch' && e.target.tagName === 'CANVAS' ) go(); } );
	return full;

}
