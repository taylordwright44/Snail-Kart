// What a player looks like: their character, each character's own colours, their kart's colour and its stripes.
//   const me = { ...readLooks( saved ) };   me.fur, me.fur2, me.fur3: those of the character they have now ( null: as it is )
import { hex } from './colors.js';
import { CHARACTERS } from './characters.js';

/** saved( key ): what was kept. ( before each had its own, there was one `fur`: it goes to whoever was chosen ) */
export function readLooks( saved, character ) {

	const kept = saved( 'dyes' ) ?? {}, dyes = {}; for ( const id in CHARACTERS ) dyes[ id ] = { fur: hex( kept[ id ]?.fur ?? ( id === character && ! saved( 'dyes' ) ? saved( 'fur' ) : null ) ), fur2: hex( kept[ id ]?.fur2 ), fur3: hex( kept[ id ]?.fur3 ) };
	return { dyes, stripe: hex( saved( 'stripe' ) ) };

}
/** what of a look others are told */
export const lookOf = ( me ) => ( { color: me.color, stripe: me.stripe, fur: me.dyes[ me.character ].fur, fur2: me.dyes[ me.character ].fur2, fur3: me.dyes[ me.character ].fur3, character: me.character, tune: me.tune } );
/** and what they make of it, whatever was sent */
export const heardLook = ( l ) => ( { color: l?.color, stripe: hex( l?.stripe ), fur: hex( l?.fur ), fur2: hex( l?.fur2 ), fur3: hex( l?.fur3 ), character: l?.character } );
