// What does what, and the player's to change: a few slots for each action. Shared by the gamepad ( pad.js ) and the keys and mouse ( keys.js ).
//   const b = createBinds( { actions: { gas: [ 'Go', [ 'KeyW', 'ArrowUp' ] ], … }, slots, valid( code ), key: 'keys', saved, save, past } )
//   b.all → { gas: [ … ], … }     b.of( code ) → 'gas' | undefined     b.assign( 'gas', 0, 'KeyI' )     b.usual()
export function createBinds( { actions, slots, valid, key, saved, save, past = [] } ) {

	const names = Object.keys( actions ), usual = () => Object.fromEntries( names.map( ( a ) => [ a, [ ...actions[ a ][ 1 ] ] ] ) );
	// (what was kept: only what's known, nothing twice; an action that's new since then gets its own, if they're free)
	const clean = ( kept ) => {

		if ( ! kept || typeof kept !== 'object' || past.includes( JSON.stringify( kept ) ) ) return usual(); // (past: what used to be usual; never changed, so it's what is now)
		const had = new Set(), out = {}, take = ( l ) => ( Array.isArray( l ) ? l : [] ).filter( ( c ) => valid( c ) && ! had.has( c ) && had.add( c ) ).slice( 0, slots );
		for ( const a of names ) if ( a in kept ) out[ a ] = take( kept[ a ] );
		for ( const a of names ) out[ a ] ??= take( actions[ a ][ 1 ] );
		return out;

	};
	let all = clean( saved( key ) );
	return {
		names, get all() { return all; }, of: ( c ) => names.find( ( a ) => all[ a ].includes( c ) ),
		/** it takes this action's place; whoever had it gets the old one. The same one again: cleared */
		assign( a, slot, c ) {

			if ( ! valid( c ) || ! all[ a ] ) return false; const own = all[ a ], old = own[ slot ];
			if ( old === c ) own.splice( slot, 1 );
			else { const from = names.find( ( n ) => all[ n ].includes( c ) ); if ( from ) { const l = all[ from ], i = l.indexOf( c ); if ( old ) l[ i ] = old; else l.splice( i, 1 ); } own[ Math.min( slot, own.length ) ] = c; }
			save( key, all ); return true;

		},
		usual() { all = usual(); save( key, null ); }
	};

}
