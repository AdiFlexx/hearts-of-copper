# Hearts of Copper – MIDI mit FluidSynth rendern und mit ffmpeg nachbearbeiten
import os, subprocess, wave, numpy as np

FS = os.environ.get('HOC_FLUIDSYNTH', 'fluidsynth')
SF2 = os.environ.get('HOC_SF2', 'GeneralUser-GS.sf2')
FFMPEG = os.environ.get('HOC_FFMPEG', 'ffmpeg')


def render(mid, wav, gain=0.5, room=0.78, level=0.75, width=0.9, damp=0.35):
    cmd = [FS, '-ni', '-q', '-g', str(gain), '-r', '44100', '-R', '1', '-C', '0',
           '-o', 'synth.reverb.room-size=%s' % room, '-o', 'synth.reverb.level=%s' % level,
           '-o', 'synth.reverb.width=%s' % width, '-o', 'synth.reverb.damp=%s' % damp,
           '-o', 'synth.polyphony=512', '-F', wav, SF2, mid]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def read(wavp):
    with wave.open(wavp) as w:
        n = w.getnframes(); ch = w.getnchannels(); sr = w.getframerate()
        a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    return a.reshape(-1, ch), sr


def write(wavp, a, sr=44100):
    a = np.clip(a, -1, 1)
    with wave.open(wavp, 'wb') as w:
        w.setnchannels(a.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def encode(wav, out, kbps=112, loud=-16, fade_in=0.0, fade_out=0.0, tp=-1.5, mono=False):
    a, sr = read(wav)
    dur = len(a) / sr
    af = ['loudnorm=I=%s:TP=%s:LRA=14' % (loud, tp)]
    if fade_in:
        af.append('afade=t=in:d=%s' % fade_in)
    if fade_out:
        af.append('afade=t=out:st=%s:d=%s' % (max(0, dur - fade_out), fade_out))
    cmd = [FFMPEG, '-y', '-loglevel', 'error', '-i', wav, '-af', ','.join(af), '-ar', '44100']
    if mono:
        cmd += ['-ac', '1']
    cmd += ['-c:a', 'libmp3lame', '-b:a', '%dk' % kbps, out]
    subprocess.run(cmd, check=True)


def trim(wavp, thresh=0.0015, tail=0.05):
    """Stille am Anfang und Ende entfernen."""
    a, sr = read(wavp)
    e = np.abs(a).max(axis=1)
    idx = np.where(e > thresh)[0]
    if not len(idx):
        return
    s, t = max(0, idx[0] - int(0.005 * sr)), min(len(a), idx[-1] + int(tail * sr))
    write(wavp, a[s:t], sr)
