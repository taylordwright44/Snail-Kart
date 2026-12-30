// Who can drive. size: of the model, to fit the kart; seat: where it goes, m; sits: it stands when it's asked to do nothing, so its
// legs and arms are put to the pedals and the wheel (render/kart-view.js), its hips at the seat; fur: what can be another colour, by
// name, and how bright that is in its picture
export const CHARACTERS = {
	snailcat: { name: 'Snailcat', size: 1.75, seat: [ 0, 0.46, - 0.1 ], neck: 'Neck', head: 'Head', fur: [ 'Shell', 0.62 ] },
	monkey: { name: 'Monkey', size: 1.5, seat: [ 0, 0.68, - 0.3 ], neck: 'mixamorigNeck', head: 'mixamorigHead', sits: true, fur: [ 'Fur', 0.82 ] }
};
export const known = ( id ) => ( Object.hasOwn( CHARACTERS, id ?? '' ) ? id : 'snailcat' );
