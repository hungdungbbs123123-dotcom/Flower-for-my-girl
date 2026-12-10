/* Procedural Web Audio API Christmas music synthesizer + external audio playback, loop, mute, and visibility handling. */
(function (global) {
  'use strict';

  var CFG = global.XT_CONFIG;

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* Public-domain Christmas melodies arranged for music-box / bell synthesis (MIDI note chords, step in seconds). */
  var PATTERNS = {
    xmas_jingle: {
      step: 0.28,
      wave: 'triangle',
      cutoff: 2600,
      decay: 1.25,
      gain: 0.14,
      echo: 0.24,
      shimmer: true,
      notes: [
        [64, 48], [64], [64], [55], [64, 48], [64], [64], [55],
        [64, 48], [67], [60], [62], [64, 48], [55], [60], [64],
        [65, 53], [65], [65], [65], [65, 53], [64], [64], [64],
        [64, 55], [62], [62], [64], [62, 55], [59], [67], [55]
      ]
    },
    xmas_silent: {
      step: 0.44,
      wave: 'sine',
      cutoff: 2000,
      decay: 1.9,
      gain: 0.15,
      echo: 0.30,
      shimmer: true,
      notes: [
        [67, 48], [69], [67], [64, 55], [60], [55],
        [67, 48], [69], [67], [64, 55], [60], [55],
        [74, 55], [74], [71, 59], [67], [72, 48], [72], [67, 55], [64],
        [69, 53], [69], [72], [71], [69], [67, 48], [69], [67], [64, 55], [60]
      ]
    },
    xmas_wish: {
      step: 0.30,
      wave: 'triangle',
      cutoff: 2400,
      decay: 1.3,
      gain: 0.14,
      echo: 0.22,
      shimmer: true,
      notes: [
        [62, 50], [67, 55], [67], [69], [67], [66], [64, 52], [64],
        [64], [69, 57], [69], [71], [69], [67], [66, 54], [62],
        [62], [71, 55], [71], [72], [71], [69], [67, 48], [64],
        [62, 50], [62], [64, 57], [69], [66], [67, 55], [62], [55]
      ]
    },
    xmas_bells: {
      step: 0.34,
      wave: 'sine',
      cutoff: 3200,
      decay: 1.55,
      gain: 0.13,
      echo: 0.32,
      shimmer: true,
      notes: [
        [76, 60], [74, 59], [72, 57], [71, 55], [72, 57], [74, 59], [76, 60], [79, 64],
        [77, 53], [76, 52], [74, 50], [72, 48], [74, 55], [76, 59], [72, 60], [67],
        [79, 60], [76, 64], [74, 62], [72, 60], [74, 59], [76, 60], [79, 64], [84, 67],
        [83, 62], [79, 59], [76, 60], [74, 55], [72, 48], [67], [64], [60]
      ]
    }
  };

  function createMusicController(callbacks) {
    var cb = callbacks || {};
    var trackId = 'none';
    var customUrl = '';
    var clipStart = 0;
    var clipEnd = 0;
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
    var clipWatchId = null;

    function getTrack(id) {
      return CFG.TRACK_MAP[id] || CFG.TRACK_MAP.none;
    }

    function getActiveSrc() {
      var tr = getTrack(trackId);
      if (tr.id === 'custom') {
        if (!customUrl) return null;
        return cb.resolveSrc ? cb.resolveSrc(customUrl) : customUrl;
      }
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
      g.gain.linearRampToValueAtTime(pat.gain, time + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, time + pat.decay);

      osc.connect(g);
      g.connect(echoNode);
      osc.start(time);
      osc.stop(time + pat.decay + 0.05);

      if (pat.shimmer) {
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

    function seekToClipStart() {
      if (!audioEl) return;
      var target = Math.max(0, clipStart || 0);
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        if (target >= audioEl.duration) target = 0;
      }
      try {
        if (Math.abs(audioEl.currentTime - target) > 0.25) {
          audioEl.currentTime = target;
        }
      } catch (_) { }
    }

    function startAudioFile(src) {
      stopSynth();
      if (!src) {
        stop();
        return;
      }
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.loop = false;
        audioEl.preload = 'auto';
        /* Precise clip-end watcher: `timeupdate` only fires ~4x/second, so poll more often to loop on time. */
        clipWatchId = setInterval(function () {
          if (!audioEl || !playing || audioEl.paused) return;
          if (clipEnd > clipStart && audioEl.currentTime >= clipEnd) {
            seekToClipStart();
          }
        }, 100);
        audioEl.addEventListener('loadedmetadata', function () {
          if (cb.onDuration && Number.isFinite(audioEl.duration)) {
            cb.onDuration(audioEl.duration);
          }
          if (clipStart > 0) {
            seekToClipStart();
          }
        });
        audioEl.addEventListener('timeupdate', function () {
          if (!playing) return;
          if (clipEnd > clipStart && audioEl.currentTime >= clipEnd) {
            seekToClipStart();
          }
        });
        audioEl.addEventListener('ended', function () {
          if (!playing) return;
          seekToClipStart();
          if (!muted && !document.hidden) {
            audioEl.play().catch(function () { });
          }
        });
        audioEl.addEventListener('error', function () {
          if (playing && getActiveSrc()) {
            playing = false;
            notify();
            if (cb.onError) {
              cb.onError('Không phát được file/link nhạc này. Hãy dùng link trực tiếp (.mp3, .m4a, .ogg) hoặc đưa file vào thư mục assets/music/.');
            }
          }
        });
      }
      var isSame = audioEl.src === src || audioEl.getAttribute('data-raw-src') === src;
      if (!isSame) {
        audioEl.setAttribute('data-raw-src', src);
        audioEl.src = src;
      } else if (clipStart > 0 && audioEl.readyState >= 1) {
        seekToClipStart();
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
      } else if (playing) {
        play();
      } else {
        notify();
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
        if (e.target && e.target.closest && e.target.closest('#mbtn')) {
          clearFirstTapArm();
          return;
        }
        unlockAndStart();
        clearFirstTapArm();
      };
      var cleanup = function () {
        document.removeEventListener('pointerdown', handler, true);
        document.removeEventListener('keydown', handler, true);
      };
      disarmFirstTap = cleanup;
      document.addEventListener('pointerdown', handler, true);
      document.addEventListener('keydown', handler, true);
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

    function setClip(startSec, endSec, shouldSeek) {
      clipStart = Math.max(0, Math.round(Number(startSec) || 0));
      clipEnd = Math.max(0, Math.round(Number(endSec) || 0));
      if (clipEnd > 0 && clipEnd <= clipStart) {
        clipEnd = 0;
      }
      if (shouldSeek && audioEl && trackId === 'custom' && audioEl.readyState >= 1) {
        seekToClipStart();
      }
    }

    function getDuration() {
      return audioEl && Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
    }

    function getCurrentTime() {
      return audioEl && Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
    }

    /* Starts (or restarts) playback from the beginning of the selected clip. Must be called from a user action. */
    function restartClip() {
      if (!hasPlayableTrack()) return;
      muted = false;
      play();
      if (audioEl) seekToClipStart();
    }

    return {
      getDuration: getDuration,
      getCurrentTime: getCurrentTime,
      restartClip: restartClip,
      setTrack: setTrack,
      setCustomUrl: setCustomUrl,
      setClip: setClip,
      getClip: function () {
        return { start: clipStart, end: clipEnd };
      },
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

  global.XT_MUSIC = {
    create: createMusicController
  };
})(window);