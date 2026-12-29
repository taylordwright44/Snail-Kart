// A kart driven by itself, with the world's clock going on as in a race
import { newKart, stepKart, createDriver, lapOf, DT } from '../src/game/kart.js';
import { clock } from '../src/game/course.js';
import { mulberry32 } from '../src/render/noise.js';
export function drive( T, { skill = 1, seed = 7, laps = 1, by = 1, most = 200, d = - 7, tune, each = () => {} } = {} ) {

	const k = newKart( d, 0, tune ), go = createDriver( { skill, rand: mulberry32( seed ) } ), n = { t: 0, falls: 0, walls: 0, drifts: 0, flips: 0, hoops: 0, hurt: 0, modes: new Set() }; clock.t = 0;
	while ( lapOf( T, k ) <= laps && n.t < most ) { const was = k.out; clock.t += DT * by; stepKart( T, k, go( T, k ), DT * by ); each( k, n.t ); if ( k.out && ! was ) n.falls ++; if ( k.hit > 4 ) n.walls ++; if ( k.gave ) n.drifts ++; n.flips += k.did; if ( k.hooped ) n.hoops ++; if ( k.hurt ) n.hurt ++; n.modes.add( k.mode ); n.t += DT; }
	return { k, ...n };

}
