#!/usr/bin/env python3
"""Records Santa's lines in a deep, warm, jolly voice: writes line-0.wav ... line-6.wav for make.py --voice-dir.

1. A reference voice: an older man reading a short Christmas passage, spoken by Kokoro-82M (Apache-2.0, voice bm_george)
   and made a little deeper and warmer with ffmpeg.
2. Each line is then spoken by Chatterbox (Resemble AI, MIT licence) in that voice, with its expressiveness turned up
   (exaggeration 0.9) and slower pacing (cfg 0.3), and a fixed seed so a re-run gives the same takes.
3. Every take is lowered by 1.5 semitones (pitch and body together) and warmed up, so Santa sounds big and old.

Needs, in one Python environment: chatterbox-tts, torch and torchaudio (CPU builds are fine), onnxruntime, numpy;
plus ffmpeg and espeak-ng, and the Kokoro files described in make.py (--kokoro).

Usage: python3 tools/sounds/santa_voice.py --kokoro /path/to/kokoro --out /tmp/santa
       python3 tools/sounds/make.py --kokoro /path/to/kokoro --voice-dir /tmp/santa
"""
import argparse, json, os, subprocess, sys, wave
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import make  # the line list, and Kokoro's phonemes

REFERENCE = ('Well now, my dear friends! Every Christmas Eve I climb into my sleigh, check my list twice, and fly over the '
             'snowy rooftops with a big sack full of presents for every good boy and girl.')
EXAGGERATION, CFG, TEMPERATURE, SEED = 0.9, 0.3, 0.8, 7
DEEPER = 0.917          # 1.5 semitones down
WARM = 'equalizer=f=140:t=q:w=1:g=3,equalizer=f=4500:t=q:w=1.5:g=-2'


def kokoro_reference(kokoro, path):
    import onnxruntime as ort
    vocab = json.load(open(os.path.join(kokoro, 'tokenizer.json')))['model']['vocab']
    sess = ort.InferenceSession(os.path.join(kokoro, 'model.onnx'), providers=['CPUExecutionProvider'])
    names = [i.name for i in sess.get_inputs()]
    styles = np.fromfile(os.path.join(kokoro, 'voices', 'bm_george.bin'), dtype=np.float32).reshape(-1, 1, 256)
    ids = [vocab[c] for c in make.phonemes(REFERENCE) if c in vocab]
    audio = sess.run(None, {names[0]: np.array([[0] + ids + [0]], dtype=np.int64), names[1]: styles[len(ids)],
                            names[2]: np.array([0.88], dtype=np.float32)})[0].reshape(-1)
    raw = path[:-4] + '-raw.wav'
    make.write_wav(raw, audio, 24000)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'asetrate=24000*0.89,aresample=24000,atempo={1 / 0.89:.5f},{WARM}', path], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kokoro', required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    ref = os.path.join(a.out, 'reference.wav')
    kokoro_reference(a.kokoro, ref)
    import torch, torchaudio
    from chatterbox.tts import ChatterboxTTS
    model = ChatterboxTTS.from_pretrained(device='cpu')
    for i, text in enumerate(make.LINES):
        torch.manual_seed(SEED)
        wav = model.generate(text, audio_prompt_path=ref, exaggeration=EXAGGERATION, cfg_weight=CFG, temperature=TEMPERATURE)
        take = os.path.join(a.out, f'take-{i}.wav')
        torchaudio.save(take, wav, model.sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', take, '-af',
                        f'asetrate={model.sr}*{DEEPER},aresample={model.sr},atempo={1 / DEEPER:.5f},{WARM}',
                        os.path.join(a.out, f'line-{i}.wav')], check=True)
        print('line', i, repr(text), flush=True)


if __name__ == '__main__':
    main()
