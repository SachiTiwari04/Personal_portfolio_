import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  FaPlay,
  FaPause,
  FaVolumeHigh,
  FaVolumeLow,
  FaVolumeXmark,
  FaRotateLeft,
  FaChevronDown,
} from "react-icons/fa6";
import "./styles/Soundtrack.css";

const START_TIME = 135; // 2:15 in seconds
const TARGET_VOLUME = 0.35; // Comfortable ambient level
const FADE_DURATION = 1500; // 1.5s fade-in

const Soundtrack: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [showAutoplayPrompt, setShowAutoplayPrompt] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(187); // ~3:07 default duration
  const [volume, setVolume] = useState<number>(TARGET_VOLUME);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [prevVolume, setPrevVolume] = useState<number>(TARGET_VOLUME);

  // Smooth Volume Fade-In
  const fadeIn = useCallback((targetVol = TARGET_VOLUME, durationMs = FADE_DURATION) => {
    if (!audioRef.current) return;
    const audio = audioRef.current;
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);

    audio.volume = 0;
    const stepTime = 50;
    const totalSteps = durationMs / stepTime;
    const volumeStep = targetVol / totalSteps;
    let currentStep = 0;

    fadeIntervalRef.current = window.setInterval(() => {
      currentStep++;
      if (audio && currentStep <= totalSteps) {
        audio.volume = Math.min(targetVol, currentStep * volumeStep);
      } else {
        if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      }
    }, stepTime);
  }, []);

  // Format seconds to mm:ss
  const formatTime = (secs: number): string => {
    if (isNaN(secs) || secs < 0) return "00:00";
    const minutes = Math.floor(secs / 60);
    const remainingSeconds = Math.floor(secs % 60);
    return `${minutes < 10 ? "0" : ""}${minutes}:${
      remainingSeconds < 10 ? "0" : ""
    }${remainingSeconds}`;
  };

  // Attempt initial playback from 2:15
  const startIntroPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.currentTime < START_TIME || audio.currentTime === 0) {
      audio.currentTime = START_TIME;
    }
    audio.volume = 0;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setShowAutoplayPrompt(false);
          fadeIn(TARGET_VOLUME, FADE_DURATION);
        })
        .catch(() => {
          // Autoplay blocked by browser policy — show interactive prompt and listen for first interaction
          setShowAutoplayPrompt(true);

          const unlockPlay = () => {
            if (audioRef.current && audioRef.current.paused) {
              audioRef.current.currentTime = START_TIME;
              audioRef.current.play().then(() => {
                setIsPlaying(true);
                setShowAutoplayPrompt(false);
                fadeIn(TARGET_VOLUME, FADE_DURATION);
              }).catch(() => {});
            }
            window.removeEventListener("pointerdown", unlockPlay);
            window.removeEventListener("keydown", unlockPlay);
            window.removeEventListener("touchstart", unlockPlay);
            window.removeEventListener("scroll", unlockPlay);
          };

          window.addEventListener("pointerdown", unlockPlay, { once: true });
          window.addEventListener("keydown", unlockPlay, { once: true });
          window.addEventListener("touchstart", unlockPlay, { once: true });
          window.addEventListener("scroll", unlockPlay, { once: true });
        });
    }
  }, [fadeIn]);

  // Initial load: always attempt autoplay from 2:15 on every site visit/refresh
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = false;

    // Immediate attempt as soon as component mounts
    startIntroPlayback();

    // Secondary attempt once loaded
    const onCanPlay = () => {
      if (audio.paused) {
        startIntroPlayback();
      }
    };
    audio.addEventListener("canplay", onCanPlay, { once: true });

    return () => {
      audio.removeEventListener("canplay", onCanPlay);
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    };
  }, [startIntroPlayback]);

  // Audio Event Listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    // Track finishes: stop and do NOT loop or auto-replay
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (audio) {
        audio.currentTime = 0;
        audio.pause();
      }
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  // Handle Autoplay Prompt Click
  const handleAutoplayPromptClick = () => {
    setShowAutoplayPrompt(false);
    startIntroPlayback();
  };

  // Toggle Play / Pause
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.warn("Playback error:", err);
      });
    }
  };

  // Replay from 2:15 drop
  const restartFromDrop = () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = START_TIME;
    setCurrentTime(START_TIME);
    if (!isPlaying) {
      audio.play().then(() => {
        setIsPlaying(true);
        fadeIn(volume, 800);
      }).catch(console.warn);
    }
  };

  // Seek bar change
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseFloat(e.target.value);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = targetTime;
      setCurrentTime(targetTime);
    }
  };

  // Volume slider change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
    }
    if (newVol > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  // Mute / Unmute toggle
  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isMuted) {
      const restoreVol = prevVolume || TARGET_VOLUME;
      setVolume(restoreVol);
      audio.volume = restoreVol;
      setIsMuted(false);
    } else {
      setPrevVolume(volume);
      setVolume(0);
      audio.volume = 0;
      setIsMuted(true);
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/chill-day.mp3"
        preload="auto"
      />

      {/* Autoplay Fallback Prompt */}
      {showAutoplayPrompt && (
        <div className="soundtrack-prompt-wrap">
          <button
            className="soundtrack-prompt-btn"
            onClick={handleAutoplayPromptClick}
            aria-label="Enter with sound"
            data-cursor="pointer"
          >
            <span className="soundtrack-prompt-note">♪</span>
            <span className="soundtrack-prompt-text">Enter with sound</span>
            <div className="soundtrack-prompt-pulse"></div>
          </button>
        </div>
      )}

      {/* Main Music Widget Container */}
      <div className="soundtrack-widget-container">
        {/* Collapsed Vertical Edge Tab */}
        {!isExpanded && (
          <button
            className={`soundtrack-vertical-tab ${isPlaying ? "playing" : ""}`}
            onClick={() => setIsExpanded(true)}
            aria-label="Open Soundtrack Player"
            data-cursor="pointer"
          >
            <span className="soundtrack-tab-note">♪</span>
            <span className="soundtrack-tab-text">SOUNDTRACK</span>
            {isPlaying ? (
              <div className="soundtrack-tab-bars">
                <span className="tab-bar"></span>
                <span className="tab-bar"></span>
                <span className="tab-bar"></span>
              </div>
            ) : (
              <div className="soundtrack-tab-dot"></div>
            )}
          </button>
        )}

        {/* Expanded Custom Player */}
        {isExpanded && (
          <div className="soundtrack-player-card">
            {/* Header */}
            <div className="soundtrack-card-header">
              <div className="soundtrack-card-status">
                <span className="soundtrack-status-dot"></span>
                <span className="soundtrack-status-text">
                  {isPlaying ? "NOW PLAYING" : "SOUNDTRACK"}
                </span>
              </div>
              <button
                className="soundtrack-card-close"
                onClick={() => setIsExpanded(false)}
                aria-label="Minimize Player"
                data-cursor="pointer"
              >
                <FaChevronDown />
              </button>
            </div>

            {/* Track Info & Visualizer */}
            <div className="soundtrack-track-row">
              <div className="soundtrack-track-meta">
                <h4 className="soundtrack-track-title">Chill Day</h4>
                <p className="soundtrack-track-artist">LAKEY INSPIRED</p>
              </div>

              {/* Animated Waveform Equalizer */}
              <div className={`soundtrack-visualizer ${isPlaying ? "active" : ""}`}>
                <span className="eq-bar bar-1"></span>
                <span className="eq-bar bar-2"></span>
                <span className="eq-bar bar-3"></span>
                <span className="eq-bar bar-4"></span>
                <span className="eq-bar bar-5"></span>
              </div>
            </div>

            {/* Seek Bar & Timers */}
            <div className="soundtrack-progress-section">
              <div className="soundtrack-slider-container">
                <input
                  type="range"
                  min="0"
                  max={duration || 100}
                  step="0.1"
                  value={currentTime}
                  onChange={handleSeek}
                  className="soundtrack-seek-range"
                  aria-label="Seek track"
                  style={{
                    background: `linear-gradient(to right, var(--accentColor) ${progressPercent}%, rgba(255, 255, 255, 0.15) ${progressPercent}%)`,
                  }}
                />
              </div>
              <div className="soundtrack-time-labels">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls Section */}
            <div className="soundtrack-controls-row">
              {/* Jump to 2:15 / Restart button */}
              <button
                className="soundtrack-btn-secondary"
                onClick={restartFromDrop}
                title="Restart from 2:15 Drop"
                aria-label="Restart from 2:15"
                data-cursor="pointer"
              >
                <FaRotateLeft />
                <span className="soundtrack-drop-tag">2:15</span>
              </button>

              {/* Main Play / Pause Button */}
              <button
                className="soundtrack-btn-primary"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause music" : "Play music"}
                data-cursor="pointer"
              >
                {isPlaying ? <FaPause /> : <FaPlay className="play-icon-offset" />}
              </button>

              {/* Volume & Mute Section */}
              <div className="soundtrack-volume-wrap">
                <button
                  className="soundtrack-btn-secondary"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  data-cursor="pointer"
                >
                  {isMuted || volume === 0 ? (
                    <FaVolumeXmark />
                  ) : volume < 0.5 ? (
                    <FaVolumeLow />
                  ) : (
                    <FaVolumeHigh />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="soundtrack-volume-slider"
                  aria-label="Volume slider"
                  style={{
                    background: `linear-gradient(to right, var(--accentColor) ${(isMuted ? 0 : volume) * 100}%, rgba(255, 255, 255, 0.2) ${(isMuted ? 0 : volume) * 100}%)`,
                  }}
                />
              </div>
            </div>

            {/* Attribution */}
            <div className="soundtrack-attribution">
              <span>Music: “Chill Day” — </span>
              <a
                href="https://soundcloud.com/lakeyinspired"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="disable"
              >
                LAKEY INSPIRED
              </a>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Soundtrack;
