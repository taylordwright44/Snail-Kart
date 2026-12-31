// The drivers the game brings along: five or six of them alone, as many as the host likes online (there, whoever runs the race drives
// them: game.js; what the others need to go on from there is in race.js and pack.js). No three.js.
export const RIVALS = [ [ 'Slimothy', 1, 0.985, 'snailcat', 0 ], [ 'Shelldon', 0.95, 0.965, 'snailcat', 4 ], [ 'Bananza', 0.9, 0.95, 'monkey', 3 ], [ 'Escarglow', 0.7, 0.93, 'snailcat', 1 ], [ 'Sluggernaut', 0.6, 0.92, 'snailcat', 2 ], [ 'Chimpion', 0.45, 0.91, 'monkey', 5 ],
	[ 'Snailvester', 0.97, 0.975, 'snailcat', 3 ], [ 'Apricot', 0.85, 0.95, 'monkey', 1 ], [ 'Goopert', 0.75, 0.94, 'snailcat', 5 ], [ 'Peelix', 0.65, 0.93, 'monkey', 0 ], [ 'Trailblazer', 0.55, 0.92, 'snailcat', 4 ] ]; // (how good, how fast, who, tuned how: tune.js)
export const ALONE = 6, MOST = RIVALS.length;
export const cpuId = ( i ) => `cpu${ i }`;
