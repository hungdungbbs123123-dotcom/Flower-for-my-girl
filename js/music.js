/* Procedural Web Audio API music synthesizer + optional audio file playback, loop, mute, and visibility handling. */
(function (global) {
  'use strict';

  var CFG = global.BQ_CONFIG;

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* Original looping patterns (notes in MIDI numbers, step duration in seconds). */
  var PATTERNS = {
    piano: {
      step: 0.36,
      wave: 'triangle',
      cutoff: 1350,
      decay: 1.5,
      gain: 0.16,
      echo: 0.24,
      notes: [
        [53, 65], [60], [64], [69], [60], [64],
        [50, 62], [57], [62], [65], [57], [69],
        [46, 58], [53], [60], [65], [53], [62],
        [48, 60], [55], [60], [64], [67], [64]
      ]
    },
    musicbox: {
      step: 0.3,
      wave: 'sine',
      cutoff: 3200,
      decay: 1.35,
      gain: 0.14,
      echo: 0.28,
      notes: [
        [72, 60], [76], [79], [72], [76], [79],
        [71, 55], [74], [79], [71], [74], [79],
        [69, 57], [72], [76], [69], [72], [76],
        [65, 53], [69], [72], [67], [71], [74]
      ]
    },
    acoustic: {
      step: 0.28,
      wave: 'triangle',
      cutoff: 1100,
      decay: 1.15,
      gain: 0.17,
      echo: 0.15,
      notes: [
        [43], [50], [55], [59], [62], [59],
        [42], [50], [54], [57], [62], [57],
        [40], [47], [52], [55], [59], [55],
        [48], [55], [60], [62], [64], [62]
      ]
    },
    night: {
      step: 0.54,
      wave: 'sine',
      cutoff: 1200,
      decay: 2.3,
      gain: 0.13,
      echo: 0.35,
      notes: [
        [51, 63], [58], [67], [70],
        [48, 60], [55], [63], [67],
        [44, 56], [51], [60], [63],
        [46, 58], [53], [62], [65]
      ]
    }
  };

  function createMusicController(callbacks) {
    var cb = callbacks || {};
    var trackId = 'none';
    var customUrl = '';
    var muted = false;
    var playing = false;
    var pausedByVisibility = false;
    var autoplayArmed = false;

    var ctx = null;
    var masterGain = null;
    var echoNode = null;
    var wetGainNode = null;
    var schedulerId = null;
    var nextNoteTime = 0;
    var stepIndex = 0;
    var disarmFirstTap = null;

    var audioEl = null;

    function getTrack(id) {
      return CFG.TRACK_MAP[id] || CFG.TRACK_MAP.none;
    }

    function getActiveSrc() {
      var tr = getTrack(trackId);
      if (tr.id === 'custom') return customUrl || null;
      return tr.src || null;
    }

    function ensureContext() {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : 1;

        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2400;

        var delay = ctx.createDelay(1.0);
        delay.delayTime.value = 0.28;
        var fb = ctx.createGain();
        fb.gain.value = 0.24;
        var wet = ctx.createGain();
        wet.gain.value = 0.22;

        delay.connect(fb);
        fb.connect(delay);
        delay.connect(wet);
        wet.connect(masterGain);

        filter.connect(masterGain);
        filter.connect(delay);
        masterGain.connect(ctx.destination);

        echoNode = filter;
        wetGainNode = wet;
      }
      return ctx;
    }

    function scheduleVoice(midi, time, pat) {
      if (!ctx || !echoNode) return;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();

      osc.type = pat.wave;
      osc.frequency.setValueAtTime(midiToFreq(midi), time);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(pat.gain, time + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, time + pat.decay);

      osc.connect(g);
      g.connect(echoNode);
      osc.start(time);
      osc.stop(time + pat.decay + 0.05);

      /* Subtle harmonic shimmer for music box and piano. */
      if (trackId === 'musicbox' || trackId === 'piano') {
        var over = ctx.createOscillator();
        var og = ctx.createGain();
        over.type = 'sine';
        over.frequency.setValueAtTime(midiToFreq(midi + 12), time);
        og.gain.setValueAtTime(0.0001, time);
        og.gain.linearRampToValueAtTime(pat.gain * 0.22, time + 0.012);
        og.gain.exponentialRampToValueAtTime(0.0001, time + pat.decay * 0.55);
        over.connect(og);
        og.connect(echoNode);
        over.start(time);
        over.stop(time + pat.decay * 0.6);
      }
    }

    function stopSynth() {
      if (schedulerId) {
        clearInterval(schedulerId);
        schedulerId = null;
      }
    }

    function stopAudioEl() {
      if (audioEl) {
        try {
          audioEl.pause();
          audioEl.currentTime = 0;
        } catch (_) { }
      }
    }

    function startSynth() {
      stopSynth();
      var pat = PATTERNS[trackId];
      if (!pat) return;
      var ac = ensureContext();
      if (!ac) return;
      if (ac.state === 'suspended') {
        ac.resume().catch(function () { });
      }
      if (echoNode) {
        echoNode.frequency.setTargetAtTime(pat.cutoff, ac.currentTime, 0.03);
      }
      if (wetGainNode) {
        wetGainNode.gain.setTargetAtTime(pat.echo, ac.currentTime, 0.03);
      }
      nextNoteTime = ac.currentTime + 0.05;
      stepIndex = 0;

      schedulerId = setInterval(function () {
        if (!ctx || !playing || muted || document.hidden) return;
        var p = PATTERNS[trackId];
        if (!p) return;
        if (nextNoteTime < ctx.currentTime) {
          nextNoteTime = ctx.currentTime + 0.04;
        }
        while (nextNoteTime < ctx.currentTime + 0.25) {
          var chord = p.notes[stepIndex % p.notes.length];
          for (var i = 0; i < chord.length; i++) {
            scheduleVoice(chord[i], nextNoteTime, p);
          }
          nextNoteTime += p.step;
          stepIndex = (stepIndex + 1) % p.notes.length;
        }
      }, 90);
    }

    function startAudioFile(src) {
      stopSynth();
      if (!src) {
        stop();
        return;
      }
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.loop = true;
        audioEl.preload = 'auto';
        audioEl.addEventListener('error', function () {
          if (playing && getActiveSrc()) {
            playing = false;
            notify();
            if (cb.onError) {
              cb.onError('Không phát được file/link nhạc này. Hãy dùng link trực tiếp (.mp3, .m4a, .ogg) hoặc đặt file vào assets/music/.');
            }
          }
        });
      }
      if (audioEl.src !== src) {
        audioEl.src = src;
      }
      audioEl.muted = muted;
      if (!muted && !document.hidden) {
        audioEl.play().catch(function () { });
      }
    }

    function syncMuteGain() {
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.04);
      }
      if (audioEl) {
        audioEl.muted = muted;
      }
    }

    function notify() {
      if (cb.onStateChange) {
        cb.onStateChange({
          trackId: trackId,
          muted: muted,
          playing: playing
        });
      }
    }

    function play() {
      var tr = getTrack(trackId);
      var src = getActiveSrc();
      if (tr.id === 'none' || (tr.id === 'custom' && !src)) {
        stop();
        return;
      }
      playing = true;
      if (src) {
        startAudioFile(src);
      } else {
        stopAudioEl();
        startSynth();
      }
      syncMuteGain();
      notify();
    }

    function clearFirstTapArm() {
      autoplayArmed = false;
      if (disarmFirstTap) {
        disarmFirstTap();
        disarmFirstTap = null;
      }
    }

    function stop() {
      playing = false;
      clearFirstTapArm();
      stopSynth();
      stopAudioEl();
      notify();
    }

    function setTrack(id, shouldPreview) {
      trackId = getTrack(id).id;
      var src = getActiveSrc();
      if (trackId === 'none' || (trackId === 'custom' && !src)) {
        stop();
      } else if (shouldPreview) {
        muted = false;
        play();
      } else {
        if (playing) {
          play();
        } else {
          notify();
        }
      }
    }

    function setCustomUrl(url, shouldPreview) {
      customUrl = typeof url === 'string' ? url.trim() : '';
      if (trackId === 'custom') {
        if (!customUrl) {
          stop();
        } else if (shouldPreview) {
          muted = false;
          play();
        } else if (playing) {
          play();
        } else {
          notify();
        }
      }
    }

    function hasPlayableTrack() {
      if (trackId === 'none') return false;
      if (trackId === 'custom') return !!customUrl;
      return true;
    }

    function toggleMute() {
      clearFirstTapArm();
      if (hasPlayableTrack() && !playing && !muted) {
        play();
        return;
      }
      muted = !muted;
      if (hasPlayableTrack()) {
        if (!muted && !playing) {
          play();
        } else {
          syncMuteGain();
          if (!muted && ctx && ctx.state === 'suspended') {
            ctx.resume().catch(function () { });
          }
        }
      }
      notify();
    }

    function unlockAndStart() {
      if (!autoplayArmed) return;
      autoplayArmed = false;
      if (hasPlayableTrack() && !muted) {
        play();
      }
    }

    function armFirstTapAutoplay() {
      clearFirstTapArm();
      if (!hasPlayableTrack()) return;
      autoplayArmed = true;
      var handler = function (e) {
        /* If user explicitly clicked the mute button, let toggleMute handle it. */
        if (e.target && e.target.closest && e.target.closest('#mbtn')) {
          clearFirstTapArm();
          return;
        }
        unlockAndStart();
        clearFirstTapArm();
      };
      var EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];
      var cleanup = function () {
        EVENTS.forEach(function (ev) {
          document.removeEventListener(ev, handler, true);
        });
      };
      disarmFirstTap = cleanup;
      /* iOS Safari only unlocks audio inside touchend/click, never pointerdown. */
      EVENTS.forEach(function (ev) {
        document.addEventListener(ev, handler, true);
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (playing) {
          pausedByVisibility = true;
          if (ctx && ctx.state === 'running') {
            ctx.suspend().catch(function () { });
          }
          if (audioEl && !audioEl.paused) {
            audioEl.pause();
          }
        }
      } else if (pausedByVisibility) {
        pausedByVisibility = false;
        if (playing && !muted) {
          if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(function () { });
            nextNoteTime = ctx.currentTime + 0.05;
          }
          var src = getActiveSrc();
          if (src && audioEl) {
            audioEl.play().catch(function () { });
          }
        }
      }
    });

    return {
      setTrack: setTrack,
      setCustomUrl: setCustomUrl,
      getCustomUrl: function () {
        return customUrl;
      },
      getTrackId: function () {
        return trackId;
      },
      hasPlayableTrack: hasPlayableTrack,
      play: play,
      stop: stop,
      toggleMute: toggleMute,
      setMuted: function (nextMuted) {
        muted = !!nextMuted;
        syncMuteGain();
        notify();
      },
      isMuted: function () {
        return muted;
      },
      armFirstTapAutoplay: armFirstTapAutoplay,
      unlockFromUserAction: function () {
        if (hasPlayableTrack() && !muted && !playing) {
          clearFirstTapArm();
          play();
        }
      }
    };
  }

  global.BQ_MUSIC = {
    create: createMusicController
  };
})(window);
