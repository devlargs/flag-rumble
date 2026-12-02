import { createSeededRng } from '../../rng';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '../constants';
import { generateRoomCode, normalizeRoomCode } from '../roomCode';

describe('B1 room codes', () => {
  it('only uses the safe alphabet, 6 characters', () => {
    const rng = createSeededRng(42);
    for (let i = 0; i < 500; i++) {
      const code = generateRoomCode(rng);
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      for (const ch of code) expect(ROOM_CODE_ALPHABET).toContain(ch);
    }
  });

  it('has no look-alike characters in the alphabet', () => {
    for (const ch of ['I', 'L', 'O', '0', '1']) expect(ROOM_CODE_ALPHABET).not.toContain(ch);
  });

  it('normalizes lowercase, spaces and dashes', () => {
    expect(normalizeRoomCode(' abc 234 ')).toBe('ABC234');
    expect(normalizeRoomCode('abc-234')).toBe('ABC234');
  });

  it('rejects look-alikes, wrong length and other characters', () => {
    expect(normalizeRoomCode('ABC1O4')).toBeNull();
    expect(normalizeRoomCode('ABC23')).toBeNull();
    expect(normalizeRoomCode('ABC2345')).toBeNull();
    expect(normalizeRoomCode('ABC$34')).toBeNull();
    expect(normalizeRoomCode('')).toBeNull();
  });
});
