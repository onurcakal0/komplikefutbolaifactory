"""Tahmin videosu için telifsiz ses paketi üretir: fon müziği + düdük, gol, tribün. Çıktı: public/sfx/*.mp3
Kullanım: python3 tools/makeAudio.py   (numpy + ffmpeg gerekir)"""
import subprocess, tempfile, wave, os
import numpy as np

SR = 44100
rng = np.random.default_rng(7)
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sfx')
os.makedirs(OUT, exist_ok=True)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    s = 0.0
    for i in range(len(x)):  # tek kutuplu süzgeç
        s = (1 - a) * x[i] + a * s
        y[i] = s
    return y


def bandpass(x, lo, hi):
    return lowpass(x, hi) - lowpass(x, lo)


def save(name, stereo, gain=0.9):
    stereo = stereo / max(1e-9, np.abs(stereo).max()) * gain
    pcm = (np.clip(stereo, -1, 1) * 32767).astype('<i2')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        path = f.name
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-b:a', '128k', os.path.join(OUT, name)], check=True)
    os.remove(path)


def stereo(x, spread=0.0):
    d = int(SR * 0.012 * spread)
    return np.stack([x, np.roll(x, d)], axis=1)


t = lambda dur: np.arange(int(SR * dur)) / SR

# ---------- düdük: hakem düdüğü (üç kısa çıkış, tremolo + hava sesi)
def whistle():
    out = np.zeros(int(SR * 1.5))
    for start, dur in ((0.0, 0.32), (0.42, 0.32), (0.84, 0.55)):
        tt = t(dur)
        f = 2950 + 40 * np.sin(2 * np.pi * 7 * tt)
        ph = 2 * np.pi * np.cumsum(f) / SR
        tone = np.sin(ph) * (0.6 + 0.4 * np.sin(2 * np.pi * 34 * tt)) + 0.35 * np.sin(2 * ph)
        air = bandpass(rng.standard_normal(len(tt)), 2000, 5000) * 0.25
        e = np.minimum(1, tt / 0.015) * np.exp(-np.maximum(0, tt - dur * 0.7) / 0.05)
        i = int(start * SR)
        out[i:i + len(tt)] += (tone + air) * e
    return stereo(out, 0.3)

# ---------- tribün uğultusu / alkış: bant süzülmüş gürültü + yavaş dalgalanma
def crowd(dur=3.2, swell=True):
    tt = t(dur)
    n = rng.standard_normal(len(tt))
    body = bandpass(n, 250, 2600)
    claps = (rng.random(len(tt)) > 0.9985).astype(float)
    claps = lowpass(claps * 30, 4000)
    mod = 0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * tt) * np.sin(2 * np.pi * 0.7 * tt)
    e = np.minimum(1, tt / (0.6 if swell else 0.1)) * np.exp(-np.maximum(0, tt - (dur - 1.2)) / 0.5)
    x = (body * mod + claps * 0.4) * e
    return np.stack([x, np.roll(x, int(SR * 0.009))], axis=1)

# ---------- gol: korna + gürleyen tribün
def goal():
    c = crowd(3.6)[:, 0]
    tt = t(3.6)
    horn = np.zeros_like(tt)
    for f, a in ((233, 1.0), (349, 0.8), (466, 0.7)):
        horn += a * (np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * tt))
    horn = lowpass(horn, 2200)
    he = np.minimum(1, tt / 0.03) * np.exp(-tt / 0.55)
    x = c * 1.0 + horn * he * 0.5
    return np.stack([x, np.roll(x, int(SR * 0.01))], axis=1)

# ---------- fon müziği: 108 bpm, La minör, 8 ölçü döngü (hafif, heyecanlı)
def music():
    bpm = 108
    beat = 60 / bpm
    bars = 8
    dur = bars * 4 * beat
    n = int(SR * dur)
    x = np.zeros(n)
    chords = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]  # Am F C G
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(sig, start):
        i = int(start * SR)
        j = min(n, i + len(sig))
        x[i:j] += sig[:j - i]

    for b in range(bars):
        ch = chords[b % 4]
        t0 = b * 4 * beat
        # pad
        tt = t(4 * beat)
        pad = sum(np.sin(2 * np.pi * hz(m) * tt) + 0.4 * np.sin(2 * np.pi * hz(m) * 2.003 * tt) for m in ch) / 3
        pad *= np.minimum(1, tt / 0.4) * np.minimum(1, (4 * beat - tt) / 0.4) * 0.35
        add(pad, t0)
        for k in range(8):  # sekizlik bas
            ts = t0 + k * beat / 2
            tb = t(beat / 2)
            bass = np.sin(2 * np.pi * hz(ch[0] - 12) * tb) * np.exp(-tb / 0.18) * 0.55
            add(bass, ts)
        for k in range(4):  # yumuşak vuruş
            tk = t(0.22)
            kick = np.sin(2 * np.pi * (110 * np.exp(-tk / 0.04) + 45) * tk) * np.exp(-tk / 0.08) * 0.7
            add(kick, t0 + k * beat)
        for k in range(8):  # hi-hat (ters vuruşlar)
            if k % 2:
                th = t(0.06)
                add(bandpass(rng.standard_normal(len(th)), 6000, 12000) * np.exp(-th / 0.015) * 0.25, t0 + k * beat / 2)
        for k in range(16):  # arp
            m = ch[(k * 2 + (b % 2)) % 3] + 12
            ta = t(beat / 4)
            add(np.sin(2 * np.pi * hz(m) * ta) * np.exp(-ta / 0.07) * 0.22, t0 + k * beat / 4)
    x = lowpass(x, 5200)
    return stereo(x, 0.6)

if __name__ == '__main__':
    save('bed.mp3', music(), 0.8)
    # düdük, gol, alkış gerçek CC0 kayıtlardır (public/sfx/KAYNAKLAR.txt); sentezlenmiş sürümleri kullanılmıyor.
    print('ok', os.listdir(OUT))
