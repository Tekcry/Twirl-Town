/* Twirl Town - voice: the friend speaks, and repeats what you say in a funny voice.
   Nothing is recorded to disk or sent anywhere: sound stays in memory and is thrown away after it plays. */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx;

  /* ---------- the mouth moves while she talks ---------- */
  let mouthV = 0;
  function setMouth(v) {
    v = Math.max(0, Math.min(1, v));
    if (Math.abs(v - mouthV) < .02 && v !== 0) return;
    mouthV = v;
    document.querySelectorAll('.scene.active .tm').forEach(m => m.setAttribute('transform', `scale(1 ${v.toFixed(2)})`));
  }

  /* ---------- speaking phrases ---------- */
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang) && v.localService !== false);
    const pref = [/samantha/i, /karen/i, /moira/i, /tessa/i, /victoria/i, /zira/i, /female/i, /en-au/i, /en-gb/i, /en-us/i];
    for (const r of pref) { const v = vs.find(x => r.test(x.name) || r.test(x.lang)); if (v) return v; }
    return vs[0] || null;
  }
  if ('speechSynthesis' in window) {
    voice = pickVoice();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); });
  }

  let flapT = 0, speakId = 0;
  function flap(on) {
    clearInterval(flapT);
    if (!on) { setMouth(0); return; }
    let k = 0;
    flapT = setInterval(() => { k++; setMouth(k % 3 === 0 ? .15 : .45 + Math.random() * .55); }, 95);
  }
  // cheerful babble for when the device has no speaking voice
  function babble(text) {
    const syl = Math.max(2, Math.min(18, Math.round(text.replace(/[^a-z]/gi, '').length / 2.6)));
    const base = 520 + Math.random() * 120;
    for (let i = 0; i < syl; i++) Sfx.tone(base * (1 + .25 * Math.sin(i * 1.7) + Math.random() * .12), .075, i % 2 ? 'triangle' : 'sine', .06, i * .09, 1.1);
    return syl * 90 + 120;
  }

  TT.Voice = {
    setMouth,
    get busy() { return !!(TT.Voice.talkBack && TT.Voice.talkBack.playing); },
    // say something out loud; calls done() when finished
    speak(text, done) {
      const id = ++speakId; TT.Voice.speaking = true;
      const finish = () => { if (id !== speakId) return; TT.Voice.speaking = false; flap(false); done && done(); };
      const plain = text.replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200D]/gu, '').trim();
      if (!Sfx.on || !plain) { setTimeout(finish, 900 + text.length * 30); return; }
      if (voice && 'speechSynthesis' in window) {
        try {
          speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(plain);
          u.voice = voice; u.pitch = 1.75; u.rate = 1.04; u.volume = 1;
          let started = false;
          u.onstart = () => { started = true; flap(true); };
          u.onend = u.onerror = finish;
          speechSynthesis.speak(u);
          // some devices never start: fall back to babble
          setTimeout(() => { if (!started && id === speakId) { speechSynthesis.cancel(); flap(true); setTimeout(finish, babble(plain)); } }, 1200);
          setTimeout(finish, 2500 + plain.length * 110);
          return;
        } catch (e) { /* fall through to babble */ }
      }
      flap(true); setTimeout(finish, babble(plain));
    },
    stop() { speakId++; TT.Voice.speaking = false; flap(false); try { 'speechSynthesis' in window && speechSynthesis.cancel(); } catch (e) { } },
  };

  /* ---------- talk-back: listens, then repeats in a silly voice ---------- */
  const VOICES = {
    squeaky: { icon: '🐭', name: 'Squeaky', rate: 1.55 },
    tiny: { icon: '🧚', name: 'Fairy', rate: 1.85, echo: .18 },
    giant: { icon: '🐻', name: 'Giant', rate: .72 },
    robot: { icon: '🤖', name: 'Robot', rate: 1.15, ring: 55 },
    echo: { icon: '🏔️', name: 'Echo', rate: 1.35, echo: .32 },
  };
  TT.TALK_VOICES = VOICES;

  class TalkBack {
    constructor(hooks) { this.h = hooks; this.on = false; this.playing = false; this.voice = 'squeaky'; }
    async start() {
      Sfx.init();
      const ctx = this.ctx = Sfx.ctx;
      if (!ctx || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      this.src = ctx.createMediaStreamSource(this.stream);
      this.proc = ctx.createScriptProcessor(2048, 1, 1);
      this.mute = ctx.createGain(); this.mute.gain.value = 0;
      this.src.connect(this.proc); this.proc.connect(this.mute); this.mute.connect(ctx.destination);
      this.sr = ctx.sampleRate; this.state = 'wait'; this.pre = []; this.chunks = []; this.loud = 0; this.quiet = 0; this.floor = .01;
      this.proc.onaudioprocess = e => this.feed(e.inputBuffer.getChannelData(0));
      this.on = true;
    }
    feed(buf) {
      if (!this.on || this.playing) return;
      if (TT.Voice.speaking) { this.pre = []; this.loud = 0; return; }
      let sum = 0; for (let i = 0; i < buf.length; i += 2) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / (buf.length / 2));
      const copy = new Float32Array(buf);
      const thr = Math.max(.025, this.floor * 3.2);
      const dur = buf.length / this.sr;
      if (this.state === 'wait') {
        this.floor = this.floor * .97 + Math.min(rms, .05) * .03;
        this.pre.push(copy); if (this.pre.length > 4) this.pre.shift();
        this.loud = rms > thr ? this.loud + 1 : 0;
        if (this.loud >= 2) { this.state = 'rec'; this.chunks = this.pre.slice(); this.pre = []; this.quiet = 0; this.h.heard && this.h.heard(); }
        this.h.level && this.h.level(rms / thr);
      } else if (this.state === 'rec') {
        this.chunks.push(copy);
        this.quiet = rms < thr * .6 ? this.quiet + dur : 0;
        this.h.level && this.h.level(rms / thr);
        const total = this.chunks.length * dur;
        if (this.quiet > .75 || total > 7) this.finish();
      }
    }
    finish() {
      const keep = Math.max(1, this.chunks.length - Math.floor(.5 / (2048 / this.sr)));
      const parts = this.chunks.slice(0, keep); this.chunks = [];
      this.state = 'wait';
      const len = parts.reduce((a, p) => a + p.length, 0);
      if (len / this.sr < .35) return;
      const data = new Float32Array(len); let o = 0; parts.forEach(p => { data.set(p, o); o += p.length; });
      // gentle normalise so quiet voices still come out loud enough
      let peak = 0; for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
      const g = peak > 0 ? Math.min(6, .85 / peak) : 1; for (let i = 0; i < data.length; i++) data[i] *= g;
      this.play(data);
    }
    play(data) {
      const ctx = this.ctx, V = VOICES[this.voice] || VOICES.squeaky;
      const b = ctx.createBuffer(1, data.length, this.sr); b.copyToChannel ? b.copyToChannel(data, 0) : b.getChannelData(0).set(data);
      const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = V.rate;
      const an = ctx.createAnalyser(); an.fftSize = 512;
      const out = ctx.createGain(); out.gain.value = Sfx.on ? 1 : 0;
      let last = s;
      if (V.ring) {
        const rm = ctx.createGain(); rm.gain.value = 0; const osc = ctx.createOscillator(); osc.frequency.value = V.ring; osc.connect(rm.gain); osc.start(); s.onended2 = () => osc.stop();
        last.connect(rm); last = rm;
      }
      last.connect(out);
      if (V.echo) { const dl = ctx.createDelay(1); dl.delayTime.value = V.echo; const fb = ctx.createGain(); fb.gain.value = .38; out.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(an); }
      out.connect(an); an.connect(ctx.destination);
      this.playing = true; this.h.talkStart && this.h.talkStart();
      const arr = new Uint8Array(an.fftSize);
      const loop = () => {
        if (!this.playing) return;
        an.getByteTimeDomainData(arr); let m = 0; for (let i = 0; i < arr.length; i++) m = Math.max(m, Math.abs(arr[i] - 128));
        setMouth(m / 60); requestAnimationFrame(loop);
      };
      loop();
      const end = () => { if (!this.playing) return; this.playing = false; s.onended2 && s.onended2(); setMouth(0); try { an.disconnect(); out.disconnect(); } catch (e) { } this.h.talkEnd && this.h.talkEnd(); };
      s.onended = () => setTimeout(end, V.echo ? 700 : 150);
      s.start();
    }
    stop() {
      this.on = false; this.playing = false; setMouth(0);
      try { this.proc && (this.proc.onaudioprocess = null); this.src && this.src.disconnect(); this.proc && this.proc.disconnect(); this.mute && this.mute.disconnect(); } catch (e) { }
      if (this.stream) this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
  }
  TT.TalkBack = TalkBack;
})(window.TT);
