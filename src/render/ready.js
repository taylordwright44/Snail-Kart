// Getting tracks ready while the game goes on: each is built, its shaders compiled (many at once, off to the side), and all of it
// drawn once out of sight, a little at a time. Only what's needed now or next, what's needed first before the rest.
//
//   const P = createReady( { engine, grow, needs } )
//        grow( i )    a generator: builds track i, a bit between one yield and the next → { home, T, fx, … }, its home not to be seen yet
//        needs()      the tracks wanted, the most pressing first
//   P.worlds          Map i → what grow gave, once it can be shown without a hitch
//   P.pump()          each frame: sees to it. Its promise: when nothing's left to do
//   P.done            0 … 1: how far the one it's at has come;  P.broken: Set of those that failed
const turn = () => new Promise( ( r ) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage( 0 ); } ); // (not setTimeout: a page that's out of sight waits a second for each)
const frame = () => ( document.hidden ? turn() : new Promise( ( r ) => { requestAnimationFrame( r ); setTimeout( r, 50 ); } ) );
const SLICE = 7, PART = 0.35; // ms at a time, while there's something to see; how much of it all the building is

export function createReady( { engine, grow, needs, before = () => {} } ) {

	const worlds = new Map(), making = new Map(), broken = new Set(), { scene, camera, renderer } = engine;
	const P = { worlds, broken, done: 0, slice: SLICE, pump };
	/** drawn with nothing but this world in the scene ( draw: all that's done at once ) */
	const alone = ( w, draw ) => { const seen = scene.children.filter( ( o ) => o !== w.home && o.isGroup && o.visible ); for ( const o of seen ) o.visible = false; w.home.visible = true; engine.theme( w.T.theme ); engine.light( w.sun.x, w.sun.y, w.sun.z ); try { return draw(); } finally { w.home.visible = false; for ( const o of seen ) o.visible = true; } };
	async function* make( i ) {

		P.done = 0; const g = grow( i ); let w, n = 0; for ( let r = g.next(); ! ( w = r.value ) || ! r.done; r = g.next() ) { P.done = PART * ( 1 - Math.exp( - ++ n / 60 ) ); yield; }
		before( w ); w.fx.burst( 0, 3, 0, { life: 1e6 } );
		const was = [], all = []; w.home.traverse( ( q ) => { was.push( [ q, q.visible, q.frustumCulled ] ); q.visible = true; q.frustumCulled = false; if ( q.isMesh || q.isPoints || q.isLine || q.isSprite ) all.push( q ); } ); w.home.visible = false;
		yield;
		// (by layers, a few at a time: or the pictures wait for all the card's given to do. Behind the loading screen, all at once)
		const only = ( some, draw ) => { for ( const q of some ) q.layers.enable( 1 ); const mask = camera.layers.mask; camera.layers.set( 1 ); try { return alone( w, draw ); } finally { camera.layers.mask = mask; for ( const q of some ) q.layers.disable( 1 ); } };
		const few = P.slice > SLICE ? all.length : 12; for ( let a = 0; a < all.length; a += few ) { await only( all.slice( a, a + few ), () => engine.compile( camera, ( e ) => { P.done = PART + ( 0.9 - PART ) * ( a + few * e.loaded / Math.max( 1, e.total ) ) / all.length; } ) ); if ( few < all.length ) await frame(); yield; }
		// (what's drawn puts its shapes in the card's memory, and its shadow has shaders too)
		for ( let a = 0, n = 6; a < all.length; ) {

			const some = all.slice( a, a + n ), t = performance.now(); only( some, () => engine.through( camera, { x: 0, y: 0, w: 8, h: 8 } ) );
			a += some.length; const ms = performance.now() - t; n = Math.max( 1, Math.min( 400, Math.round( n * Math.min( 3, P.slice / Math.max( 0.5, ms ) ) ) ) ); P.done = 0.9 + 0.1 * a / all.length; yield;

		}
		await renderer.backend.device?.queue?.onSubmittedWorkDone();
		for ( const [ q, v, c ] of was ) { q.visible = v; q.frustumCulled = c; } w.home.visible = false; w.fx.update( 2e6 );
		return w;

	}
	const next = () => needs().find( ( i ) => ! worlds.has( i ) && ! broken.has( i ) );
	let going = null;
	function pump() { return going ??= next() === undefined ? null : run().finally( () => { going = null; } ); }
	async function run() {

		let t = performance.now();
		for ( let i; ( i = next() ) !== undefined; ) { // (asked anew each time: whoever changes their mind isn't kept waiting for the last one)

			if ( ! making.has( i ) ) making.set( i, make( i ) );
			try { const r = await making.get( i ).next(); if ( r.done ) { worlds.set( i, r.value ); making.delete( i ); } } catch ( e ) { console.error( e ); making.delete( i ); broken.add( i ); }
			if ( performance.now() - t > P.slice ) { await turn(); t = performance.now(); }

		}

	}
	return P;

}
