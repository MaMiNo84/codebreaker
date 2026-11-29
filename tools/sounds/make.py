#!/usr/bin/env python3
"""Builds src/sounds.js: the recorded instrument notes the music plays and Santa's spoken lines, as base64 MP3.

Instruments: single notes rendered from the FluidR3 GM sound font (Frank Wen, MIT licence) with fluidsynth.
Voice: Santa's lines, recorded by tools/sounds/santa_voice.py (Chatterbox, MIT licence, in a deep voice made with
Kokoro-82M, Apache-2.0) and packed from its folder with --voice-dir. Without --voice-dir the lines are spoken by Kokoro
alone (voice "am_santa"), the earlier, higher voice.

Needs: fluidsynth and the FluidR3 sound font (Debian/Ubuntu: apt install fluidsynth fluid-soundfont-gm espeak-ng ffmpeg),
python3 with numpy and onnxruntime, and from https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX the files
onnx/model.onnx, tokenizer.json and voices/am_santa.bin, saved in one folder as model.onnx, tokenizer.json, voices/am_santa.bin.

Usage: python3 tools/sounds/make.py --voice-dir /tmp/santa [--out src/sounds.js]
       python3 tools/sounds/make.py --kokoro /path/to/that/folder [--out src/sounds.js]
"""
import argparse, base64, json, os, re, struct, subprocess, tempfile, wave
import numpy as np

SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'

# name, GM program, MIDI channel (9 = drums), recorded pitches, velocity, seconds held, seconds kept, sample rate, kbit/s
INSTRUMENTS = [
    ('mbox', 10, 0, [67, 72, 77, 82], 100, 1.0, 1.5, 32000, 48),     # Christmas melody: music box
    ('clar', 71, 0, [57, 62, 67, 72], 80, 1.9, 2.0, 22050, 32),      # Christmas: the melody an octave down, every second time
    ('bass', 32, 0, [43, 48, 53, 58, 64], 95, 0.9, 1.1, 22050, 32),  # upright bass: Christmas oom-pah and the noir walking bass
    ('pizz', 45, 0, [55, 60, 65], 95, 0.3, 0.7, 22050, 32),          # Christmas: plucked string chords
    ('str', 49, 0, [55, 60, 65], 75, 2.4, 2.6, 22050, 32),           # Christmas: soft string pad
    ('jingle', 0, 9, [83], 90, 0.3, 0.9, 32000, 48),                 # sleigh bells
    ('piano', 0, 0, [50, 55, 60, 65], 58, 1.3, 1.6, 22050, 48),      # noir: piano chords
    ('vibes', 11, 0, [62, 67, 72], 85, 1.6, 1.9, 32000, 48),         # noir: vibraphone melody
    ('brush', 40, 9, [38, 39, 44], 80, 0.2, 0.5, 32000, 48),         # noir brushes: tap, slap, pedal hi-hat
    ('swirl', 40, 9, [40], 70, 0.6, 0.9, 32000, 48),                 # noir brushes: swirl
    ('ride', 40, 9, [51], 75, 0.3, 1.4, 32000, 48),                  # noir: ride cymbal
]
# every line Santa can say (src/app.js: LINES and the scripted visits); a line without a clip shows its bubble silently
LINES = ['Ho ho ho! Merry Christmas!', 'Ho ho ho!', 'Ho ho ho! Have you been good this year?', 'Merry Christmas, everyone!',
         'Ho ho ho! Crack that code!', 'Ho ho ho! Unwrapped!', 'Ho ho ho! You cracked it!']
VOICE, SPEED = 'am_santa', 0.9


def vlq(n):
    b = [n & 0x7F]; n >>= 7
    while n: b.append((n & 0x7F) | 0x80); n >>= 7
    return bytes(reversed(b))


def one_note_midi(path, ch, prog, note, vel, hold):
    tick = lambda s: int(s * 960)  # 120 bpm at 480 ticks a beat
    ev = [(0, bytes([0xC0 | ch, prog])), (tick(.05), bytes([0x90 | ch, note, vel])), (tick(.05 + hold), bytes([0x80 | ch, note, 0]))]
    trk, last = b'', 0
    for t, e in ev: trk += vlq(t - last) + e; last = t
    trk += vlq(tick(4)) + b'\xff\x2f\x00'
    open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(trk)) + trk)


def read_mono(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        return (x.reshape(-1, w.getnchannels()).mean(1) if w.getnchannels() > 1 else x), w.getframerate()


def write_wav(path, x, sr):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def mp3(wav, sr, kbps, extra=None):
    out = wav[:-4] + '.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav] + (extra or []) + ['-ar', str(sr), '-ac', '1', '-b:a', f'{kbps}k', out], check=True)
    return base64.b64encode(open(out, 'rb').read()).decode('ascii')


def render_note(tmp, name, ch, prog, note, vel, hold, keep, sr, kbps):
    mid, wav = f'{tmp}/{name}-{note}.mid', f'{tmp}/{name}-{note}.wav'
    one_note_midi(mid, ch, prog, note, vel, hold)
    subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-R', '0', '-C', '0', '-r', '44100', '-F', wav, SF2, mid], capture_output=True, check=True)
    x, _ = read_mono(wav)
    pk = np.abs(x).max()
    if pk < 1e-4: raise SystemExit(f'{name} {note}: the sound font gave silence')
    on = int(np.argmax(np.abs(x) > pk * 0.02)); x = x[max(0, on - 30):]
    n = min(len(x), int(keep * 44100)); x = x[:n].copy()
    f = int(n * .35); x[n - f:] *= np.linspace(1, 0, f) ** 2  # every tail fades to silence
    write_wav(wav, x / (np.abs(x).max() + 1e-9) * 0.89, 44100)
    return mp3(wav, sr, kbps)


# Kokoro speaks the phoneme set it was trained on; espeak-ng's IPA is mapped onto it the way its own espeak fallback does
E2M = sorted({'a^ɪ': 'I', 'a^ʊ': 'W', 'd^ʒ': 'ʤ', 'e^ɪ': 'A', 'e': 'A', 't^ʃ': 'ʧ', 'ɔ^ɪ': 'Y', 'o^ʊ': 'O', 'ə^ʊ': 'Q', 'r': 'ɹ',
              'x': 'k', 'ç': 'k', 'ɐ': 'ə', 'ɚ': 'əɹ', 'ɝ': 'ɜɹ', 'ɬ': 'l', 'ʲ': '', 'ː': '', 'ɾ': 'T', 'ə^l': 'ᵊl'}.items(),
             key=lambda kv: -len(kv[0]))


def phonemes(text):
    out = ''
    for chunk in re.split(r'([!?.,;:])', text):
        if not chunk.strip(): continue
        if chunk in '!?.,;:': out += chunk; continue
        ipa = subprocess.run(['espeak-ng', '-q', '-v', 'en-us', '--ipa', '--tie=^', chunk], capture_output=True, text=True, check=True).stdout
        ipa = ipa.strip().replace('\n', ' ')
        for a, b in E2M: ipa = ipa.replace(a, b)
        out += (' ' if out else '') + ipa.replace('^', '')
    return out


def speak_all(tmp, kokoro):
    import onnxruntime as ort
    vocab = json.load(open(os.path.join(kokoro, 'tokenizer.json')))['model']['vocab']
    sess = ort.InferenceSession(os.path.join(kokoro, 'model.onnx'), providers=['CPUExecutionProvider'])
    names = [i.name for i in sess.get_inputs()]
    styles = np.fromfile(os.path.join(kokoro, 'voices', VOICE + '.bin'), dtype=np.float32).reshape(-1, 1, 256)
    clips = {}
    for i, text in enumerate(LINES):
        ids = [vocab[c] for c in phonemes(text) if c in vocab]
        feeds = {names[0]: np.array([[0] + ids + [0]], dtype=np.int64), names[1]: styles[len(ids)], names[2]: np.array([SPEED], dtype=np.float32)}
        wav = f'{tmp}/line-{i}.wav'
        write_wav(wav, sess.run(None, feeds)[0].reshape(-1), 24000)
        clips[text] = voice_mp3(wav)
        print('voice', repr(text))
    return clips


def voice_mp3(wav):
    # trim the silence at both ends, even out the loudness, soften the first click
    return mp3(wav, 24000, 56, ['-af', 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.02,areverse,'
                                      'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.08,areverse,'
                                      'loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.008'])


def packed_voice(tmp, folder):
    clips = {}
    for i, text in enumerate(LINES):
        src_wav = os.path.join(folder, f'line-{i}.wav')
        if not os.path.exists(src_wav): raise SystemExit(f'missing {src_wav} (run tools/sounds/santa_voice.py first)')
        wav = f'{tmp}/voice-{i}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src_wav, '-ac', '1', wav], check=True)
        clips[text] = voice_mp3(wav)
        print('voice', repr(text))
    return clips


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kokoro')
    ap.add_argument('--voice-dir')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'sounds.js'))
    a = ap.parse_args()
    if not a.voice_dir and not a.kokoro: ap.error('give --voice-dir (Santa recorded by santa_voice.py) or --kokoro')
    with tempfile.TemporaryDirectory() as tmp:
        inst = {}
        for name, prog, ch, roots, vel, hold, keep, sr, kbps in INSTRUMENTS:
            inst[name] = {'roots': roots, 'data': [render_note(tmp, name, ch, prog, n, vel, hold, keep, sr, kbps) for n in roots]}
            print('instrument', name, roots)
        voice = packed_voice(tmp, a.voice_dir) if a.voice_dir else speak_all(tmp, a.kokoro)
    head = ('// Recorded sounds for Codebreaker, made by tools/sounds/make.py (do not edit by hand). Base64 MP3.\n'
            '// Instrument notes: FluidR3 GM sound font. Copyright (c) 2000-2002, 2008 Frank Wen; (c) 2008 Toby Smithe.\n'
            '// MIT licence: Permission is hereby granted, free of charge, to any person obtaining a copy of this software and\n'
            '// associated documentation files (the "Software"), to deal in the Software without restriction, including without\n'
            '// limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the\n'
            '// Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n'
            '// The above copyright notice and this permission notice shall be included in all copies or substantial portions of\n'
            '// the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT\n'
            '// LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT\n'
            '// SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION\n'
            '// OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER\n'
            '// DEALINGS IN THE SOFTWARE.\n'
            '// Santa\'s voice: ' + ('spoken by Chatterbox (Resemble AI, MIT licence) in a voice made with Kokoro-82M (Apache-2.0).\n'
                                    if a.voice_dir else 'spoken by the Kokoro-82M voice model (Apache-2.0 licence), voice "am_santa".\n'))
    body = 'var SOUNDS = ' + json.dumps({'inst': inst, 'voice': voice}, separators=(',', ':'), ensure_ascii=False) + ';\n'
    open(a.out, 'w').write(head + body)
    print('wrote', os.path.relpath(a.out), round(len(body) / 1024), 'KB')


if __name__ == '__main__':
    main()
