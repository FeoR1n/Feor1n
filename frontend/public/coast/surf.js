// Ocean ambience. A slow swell opens a low-pass filter on stereo noise.
// Only allocate the audio graph in response to a tap. No autoplay or downloads.
(() => {
  let context;
  let button;
  function stop() {
    button?.setAttribute('aria-pressed', 'false');
    if (context) void context.close();
    context = null;
    button = null;
  }

  async function start(target) {
    const ctx = new AudioContext();
    context = ctx;
    button = target;
    await ctx.resume();
    if (ctx !== context) return;
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(2, ctx.sampleRate * 7, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = source.buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.Q.value = -.7;
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, ctx.currentTime);
    level.gain.linearRampToValueAtTime(.19, ctx.currentTime + 1.5);
    source.loop = true;
    source.connect(filter).connect(level).connect(ctx.destination);
    for (const [rate, depth] of [[.115, 480], [.21, 160], [.033, 140]]) {
      const swell = ctx.createOscillator();
      const gain = ctx.createGain();
      swell.frequency.value = rate;
      gain.gain.value = depth;
      swell.connect(gain).connect(filter.frequency);
      swell.start();
    }
    source.start();
    target.setAttribute('aria-pressed', 'true');
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('.shore-audio');
    if (!target) return;
    if (button) stop();
    else start(target).catch(() => {
      stop();
      target.title = '浏览器暂时无法播放声音';
    });
  });
  window.addEventListener('pagehide', stop);
  window.addEventListener('shore-stop', stop);
})();
