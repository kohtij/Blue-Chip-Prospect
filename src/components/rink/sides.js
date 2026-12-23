import { createContext } from 'react';

// Who's on the ice, { mine, theirs }, each a sweater from utils/kits. Everyone
// a game or a play card draws takes his colours from it. With nobody given,
// yours are blue and theirs are red.
const plain = (main) => ({ body: main, trim: '#f4f6fa', second: '#f4f6fa', ring: '#f4f6fa', ink: '#fff', mark: main, pants: '#1f2430', helmet: main, line: 'rgba(0,0,0,0.6)', crests: [] });
export const Sides = createContext({ mine: plain('#2456b8'), theirs: plain('#b91c1c') });
