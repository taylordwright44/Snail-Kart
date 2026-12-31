// Between the session (who's here, who runs the race) and the race itself: snapshots, and the others' karts.
//
//   const net = link( session, M )          net.others: Map id → { id, name, color, tune, order, st (their latest), shown }
//                      (a CPU too, where it isn't driven: cpu: true)
//   net.frame( now, dt, clock, pose, T, cpus )   (T: the race's laps, route.js)
//                      sends and receives; the others' karts moved to where they'd be by now, along the road:
//                                           what's guessed goes round the bends with it, and between the walls
//                      pose.mute: only which race and when ( n, t ): I'm not in it, and nothing's sent
//   net.tell( m ), net.heard = ( from, m ) => …   straight from one game to the others (items.js)
//   net.act( a )                            a request to whoever runs the race
import { tuned, PRESETS } from '../game/tune.js';
import { RIVALS, cpuId } from '../game/rivals.js';
const SNAP_MS = 500, POSE_MS = 33;
export function link( session, M ) {

	const others = new Map(), gone = new Map(); // (gone: those who left, as they last were)
	session.provider = () => M.full(); session.currentTick = () => M.tick;
	session.on( 'start', ( snap ) => M.start( snap ) ); session.on( 'stop', () => M.stop() ); session.on( 'snapshot', ( snap ) => M.apply( snap ) );
	session.on( 'action', ( from, a ) => M.act( from, a, { ownerId: session.ownerId } ) );
	const roster = ( members ) => {

		for ( const m of members ) if ( m.id !== session.me ) { const o = others.get( m.id ) ?? { id: m.id, st: null, shown: null }; Object.assign( o, { name: String( m.name ).slice( 0, 24 ), color: m.look?.color, fur: m.look?.fur, character: m.look?.character, tune: tuned( m.look?.tune ), order: m.order } ); others.set( m.id, o ); }
		for ( const id of [ ...others.keys() ] ) if ( ! others.get( id ).cpu && ! members.some( ( m ) => m.id === id ) ) { gone.set( id, others.get( id ) ); others.delete( id ); }

	};
	session.on( 'roster', roster ); roster( session.members );
	session.on( 'look', ( id, look ) => { const o = others.get( id ); if ( o ) { o.color = look?.color; o.fur = look?.fur; o.character = look?.character; o.tune = tuned( look?.tune ); } } );
	const placed = ( id, p ) => { const o = others.get( id ); if ( ! o || o.st && p.n === o.st.n && p.t < o.st.t ) return; o.st = p; o.at = performance.now(); o.fresh = true; };
	session.on( 'pose', placed ); session.on( 'cpus', ( l ) => { if ( ! M.running ) for ( const [ i, p ] of l ) placed( cpuId( i ), p ); } );
	/** a CPU as someone else's kart: driven elsewhere from now on */
	const rival = ( id ) => { const { cpu, color, was } = M.state.players[ id ], left = gone.get( was ), [ name, , , character, tune ] = RIVALS[ cpu ] ?? RIVALS[ 0 ], o = others.get( id ) ?? { id, st: left?.st ?? null, at: left?.at, shown: null }; others.set( id, Object.assign( o, { name, character, color, tune: tuned( PRESETS[ tune ][ 1 ] ), order: 100 + cpu, cpu: true } ) ); return o; };
	session.on( 'game', ( from, m ) => net.heard?.( from, m ) );
	let lastSnap = - Infinity, lastPose = - Infinity;
	const net = {
		others, gone, session, rival, heard: null, tell: ( m ) => session.sendGame( m ), act: ( a ) => session.sendAction( a ),
		frame( now, dt, clock, pose, T, cpus = [] ) {

			const { players } = M.state; for ( const id in players ) if ( players[ id ].cpu !== undefined && ! M.running && ! others.has( id ) ) rival( id );
			for ( const o of [ ...others.values() ] ) if ( o.cpu && ! Object.hasOwn( players, o.id ) ) others.delete( o.id );

			if ( M.running && ( M.changed || now - lastSnap > SNAP_MS ) ) { session.sendSnapshot( M.full(), true, M.changed ); M.changed = false; lastSnap = now; }
			if ( pose && now - lastPose > POSE_MS ) { if ( ! pose.mute ) session.sendPose( pose ); if ( M.running ) session.sendCpus( cpus ); lastPose = now; }
			for ( const o of others.values() ) {

				o.away = ! o.cpu && ! session.status.get( o.id )?.active; if ( ! o.st ) continue;
				const p = o.st, age = Math.min( 0.3, Math.max( 0, p.n === pose?.n && clock > 0 ? clock - p.t : 0, ( now - o.at ) / 1000 ) );
				const d = p.d + p.vd * age, wall = T.wall( d ) - 0.95, past = p.u + p.vu * age * Math.exp( - 2 * age ), u = T.round( d ) ? T.across( d, past ) : Math.max( - wall, Math.min( wall, past ) ), fly = p.e & 1, floor = T.floor( d, u, p.h + 1 ), h = p.g ? floor !== null && Math.abs( floor - p.h ) < 2.5 ? floor : p.h : Math.max( fly ? 0 : floor ?? - 9, Math.min( fly ? T.top( d ) : 24, p.h + p.vh * age - ( fly || p.o ? 0 : 13 * age * age ) ) );
				const s = o.shown ??= { d, u, h, a: p.a, ed: 0, eu: 0, eh: 0, ea: 0 };
				if ( o.fresh ) { o.fresh = false; s.ed = s.d + ( s.vd ?? 0 ) * dt - d; s.eu = T.across( d, s.u + ( s.vu ?? 0 ) * dt - u ); /* (it's from a picture ago: moved on by that much, or it would always lag) */ s.eh = s.h - h; s.ea = Math.atan2( Math.sin( s.a - p.a ), Math.cos( s.a - p.a ) ); if ( Math.abs( s.ed ) > 12 ) s.ed = s.eu = s.eh = s.ea = 0; }
				const k = Math.exp( - 10 * dt ); s.ed *= k; s.eu *= k; s.eh *= k; s.ea *= k;
				Object.assign( s, { d: d + s.ed, u: u + s.eu, h: h + s.eh, a: p.a + s.ea, vd: p.vd, vu: p.vu, mode: fly ? 2 : T.mode( d, u, h ) === 1 ? 1 : 0 } );

			}

		}
	};
	return net;

}
