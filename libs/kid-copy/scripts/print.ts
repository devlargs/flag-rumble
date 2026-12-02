// Dumps every player-facing string for the parent/child tone review (SC-006).
import { allStrings } from '../src/index';

for (const [path, text] of allStrings()) console.log(`${path.padEnd(28)} ${text}`);
