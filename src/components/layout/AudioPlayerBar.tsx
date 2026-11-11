import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Disc, FileAudio, ExternalLink, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDuration } from '../../utils/musicCalculations';
import { musicSynth } from '../../utils/audioGenerator';

export const AudioPlayerBar: React.FC = () => {
  const { currentAudioSong, isPlayingAudio, playSongAudio, pauseSongAudio, toggleSongAudio } = useApp();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(198);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (currentAudioSong) {
      setDuration(currentAudioSong.durationSeconds || 180);
      setCurrentTime(0);
    }
  }, [currentAudioSong]);

  useEffect(() => {
    if (currentAudioSong && isPlayingAudio) {
      // 1. Play real audio synthesizer with chords and rhythm
      musicSynth.setVolume(isMuted ? 0 : volume);
      musicSynth.play(
        {
          bpm: currentAudioSong.bpm || 128,
          genre: currentAudioSong.genreName,
          durationSeconds: currentAudioSong.durationSeconds || 180,
          title: currentAudioSong.title,
        },
        (curr) => setCurrentTime(curr),
        () => pauseSongAudio()
      );

      // 2. Also try HTML audio element if valid media source is available
      if (audioRef.current && currentAudioSong.audioUrl && !currentAudioSong.audioUrl.includes('drive.google.com')) {
        audioRef.current.play().catch(() => {});
      }
    } else {
      musicSynth.stop();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }

    return () => {
      musicSynth.stop();
    };
  }, [isPlayingAudio, currentAudioSong, volume, isMuted, pauseSongAudio]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    musicSynth.setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
    setIsMuted(val === 0);
  };

  const toggleMute = () => {
    if (isMuted) {
      const newVol = volume || 0.8;
      musicSynth.setVolume(newVol);
      if (audioRef.current) audioRef.current.volume = newVol;
      setIsMuted(false);
    } else {
      musicSynth.setVolume(0);
      if (audioRef.current) audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  if (!currentAudioSong) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 text-slate-100 px-4 py-2.5 shadow-2xl">
      <audio
        ref={audioRef}
        src={currentAudioSong.audioUrl || 'https://actions.google.com/sounds/v1/water/rain_heavy.ogg'}
        onTimeUpdate={handleTimeUpdate}
        onEnded={pauseSongAudio}
      />
      
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Track Info */}
        <div className="flex items-center gap-3 w-full md:w-1/4 min-w-0">
          <div className="relative w-11 h-11 rounded-lg bg-gradient-to-br from-blue-600/30 to-purple-600/30 border border-blue-500/30 flex items-center justify-center shrink-0 overflow-hidden">
            <Disc className={`w-6 h-6 text-cyan-400 ${isPlayingAudio ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{currentAudioSong.title}</p>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <span>{currentAudioSong.artistName}</span>
              <span>•</span>
              <span className="text-cyan-400">{currentAudioSong.genreName}</span>
            </div>
          </div>
          {currentAudioSong.driveFileId && (
            <span
              title={`Google Drive ID: ${currentAudioSong.driveFileId}`}
              className="hidden lg:flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/60"
            >
              <FileAudio className="w-3 h-3 text-emerald-400" />
              Drive
            </span>
          )}
        </div>

        {/* Center Controls & Scrubber */}
        <div className="flex flex-col items-center gap-1 w-full md:w-2/4">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleSongAudio}
              className="w-9 h-9 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center transition shadow-lg shadow-cyan-500/20 active:scale-95"
              aria-label={isPlayingAudio ? 'Pause preview' : 'Play preview'}
            >
              {isPlayingAudio ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <span className="text-xs text-slate-400 font-mono">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
            {/* Animated Equalizer Waveform indicator */}
            <div className="flex items-end gap-0.5 h-3">
              {[40, 90, 60, 100, 75, 45, 80].map((h, i) => (
                <span
                  key={i}
                  className="w-1 bg-cyan-400 rounded-full transition-all duration-300"
                  style={{
                    height: isPlayingAudio ? `${h}%` : '20%',
                    opacity: isPlayingAudio ? 0.9 : 0.4,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="w-full flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Volume & Close */}
        <div className="flex items-center justify-end gap-3 w-full md:w-1/4">
          <button
            onClick={toggleMute}
            className="text-slate-400 hover:text-white transition"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-20 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
          />
          <button
            onClick={pauseSongAudio}
            className="text-slate-500 hover:text-slate-300 p-1"
            title="Close Preview Bar"
            aria-label="Close Preview Player"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
