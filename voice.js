// Play a single pulse of the supplied WAV per pair of letters.
const voice = (() => {
  let context,
    sample,
    current,
    muted = false,
    last = -1;
  const rates = { Pio: 1.06, Angel: 1.13, Rus: 0.94, Demon: 0.83 };
  const button = document.getElementById("introSound");
  const source = document.getElementById("sample").src;
  const bytes = fetch(source)
    .then((r) => r.arrayBuffer())
    .catch(() => null);
  function unlock() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      bytes
        .then((b) => b && context.decodeAudioData(b))
        .then((data) => (sample = data))
        .catch(() => {});
    }
    if (context.state === "suspended") context.resume();
  }
  addEventListener("pointerdown", unlock);
  addEventListener("keydown", unlock);
  function stop() {
    if (current) {
      current.stop();
      current = null;
    }
    last = -1;
  }
  button.onclick = () => {
    muted = !muted;
    stop();
    button.textContent = muted ? "Suara mati" : "Suara aktif";
    button.setAttribute("aria-pressed", String(!muted));
    button.blur();
  };
  function pulse(name) {
    const rate = rates[name.split(" ·")[0]];
    if (!rate || muted || !sample || context.state !== "running") return;
    const t = context.currentTime;
    if (t - last < 0.055) return;
    last = t;
    const node = context.createBufferSource(),
      volume = context.createGain();
    node.buffer = sample;
    node.playbackRate.value = rate;
    volume.gain.value = 0.22;
    node.connect(volume).connect(context.destination);
    node.start(t, 0, 0.055);
    current = node;
  }
  function type(element, line, name, delay = 32) {
    stop();
    let timer,
      index = 0;
    element.textContent = "";
    function step() {
      const letter = line[index++];
      element.textContent = line.slice(0, index);
      if (/[a-z0-9]/i.test(letter)) pulse(name);
      if (index < line.length)
        timer = setTimeout(
          step,
          delay + (/[?!,…]|\.(?!\.)/.test(letter) ? 115 : 0),
        );
    }
    timer = setTimeout(step, delay);
    return () => {
      clearTimeout(timer);
      stop();
      element.textContent = line;
    };
  }
  return { type };
})();
