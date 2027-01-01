// Who can drive (drawn in render/drivers.js). helm: where the kart's steering wheel is for them, m; fur: the things of theirs that can be another colour: [ which, its name ]
export const CHARACTERS = {
	snailcat: { name: 'Snailcat', helm: [ 0, 0.85, 0.66 ], fur: [ [ 'fur', 'Shell' ], [ 'fur3', 'Shell swirl' ], [ 'fur2', 'Fur' ] ] },
	monkey: { name: 'Monkey', helm: [ 0, 0.84, 0.36 ], fur: [ [ 'fur', 'Fur' ], [ 'fur2', 'Face, belly, hands and feet' ] ] }
};
export const known = ( id ) => ( Object.hasOwn( CHARACTERS, id ?? '' ) ? id : 'snailcat' );
