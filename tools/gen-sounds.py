#!/usr/bin/env python3
"""Generates the app's sound effects as small WAV files (original work, no third-party audio).

Soft, cheerful tones only — no buzzers or sad sounds (FR-017). Run: python3 tools/gen-sounds.py
"""
import math, struct, wave, os

RATE = 22050
OUT = os.path.join(os.path.dirname(__file__), '..', 'apps', 'mobile', 'assets', 'sounds')

def note(freq, dur, vol=0.35):
    n = int(RATE * dur)
    out = []
    for i in range(n):
        t = i / RATE
        env = min(1.0, t / 0.01) * math.exp(-4.0 * t / dur)  # quick attack, gentle decay
        s = math.sin(2 * math.pi * freq * t) + 0.3 * math.sin(4 * math.pi * freq * t)
        out.append(vol * env * s / 1.3)
    return out

def write(name, samples):
    os.makedirs(OUT, exist_ok=True)
    with wave.open(os.path.join(OUT, name), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x)) * 32767)) for x in samples))

C5, E5, G5, C6, A4 = 523.25, 659.25, 783.99, 1046.5, 440.0
write('correct.wav', note(E5, 0.12) + note(G5, 0.12) + note(C6, 0.28))
write('reveal.wav', note(A4, 0.35, vol=0.22))               # soft, neutral "here it is"
write('cheer.wav', note(C5, 0.1) + note(E5, 0.1) + note(G5, 0.1) + note(C6, 0.1) + note(G5, 0.1) + note(C6, 0.4))
print('wrote sounds to', os.path.normpath(OUT))
