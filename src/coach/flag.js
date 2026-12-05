// The coaching variant is on only when Vite runs in coach mode (npm run
// dev:coach). Everywhere else, the built game included, it's switched off.
export const COACH = import.meta.env.MODE === 'coach';
