import { validateNickname } from '../nickname';

describe('validateNickname (FR-002, G16)', () => {
  it.each(['Mia', 'Zoë', 'José', 'Ana-María', 'Leo_2', 'Kai 7', '小明', 'Олег'])('accepts %s', (name) => {
    expect(validateNickname(name)).toEqual({ ok: true, value: name });
  });

  it('trims and collapses spaces', () => {
    expect(validateNickname('  Mia   Rose ')).toEqual({ ok: true, value: 'Mia Rose' });
  });

  it('normalizes decomposed accents (NFC)', () => {
    const decomposed = 'Zoë';
    expect(validateNickname(decomposed)).toEqual({ ok: true, value: 'Zoë' });
  });

  it.each(['', '   '])('rejects empty %j', (name) => {
    expect(validateNickname(name)).toEqual({ ok: false, reason: 'empty' });
  });

  it('allows exactly 12 characters and rejects 13', () => {
    expect(validateNickname('abcdefghijkl').ok).toBe(true);
    expect(validateNickname('abcdefghijklm')).toEqual({ ok: false, reason: 'tooLong' });
  });

  it('counts accented letters as one character', () => {
    expect(validateNickname('ÉÉÉÉÉÉÉÉÉÉÉÉ').ok).toBe(true);
  });

  it.each(['<script>', '🦄🦄', 'Mia🦄', 'a@b', 'hi!', 'http://x'])('rejects symbols/emoji %s', (name) => {
    expect(validateNickname(name)).toEqual({ ok: false, reason: 'badChars' });
  });

  it.each(['fuck', 'FUCK', 'fuuuck', 'sh1t', 'b1tch', 'ass hole'])('rejects profanity %s', (name) => {
    expect(validateNickname(name)).toEqual({ ok: false, reason: 'notAllowed' });
  });

  it.each(['Scunthorpe', 'Cassie', 'Dickens', 'Hannah'])('does not over-block %s', (name) => {
    expect(validateNickname(name).ok).toBe(true);
  });
});
