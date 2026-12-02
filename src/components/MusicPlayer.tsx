import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'

interface LocalTrack {
  path: string
  name: string
  url: string
}

const MUSIC_FILES = import.meta.glob<string>(
  '../assets/music/*.{mp3,MP3,wav,WAV,ogg,OGG,m4a,M4A,aac,AAC,flac,FLAC,opus,OPUS,webm,WEBM}',
  { eager: true, import: 'default', query: '?url' },
)

const tracks: LocalTrack[] = Object.entries(MUSIC_FILES)
  .map(([path, url]) => ({
    path,
    name: path.split('/').at(-1) ?? path,
    url,
  }))
  .sort((a, b) => a.name.localeCompare(b.name))

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [trackPath, setTrackPath] = useState(tracks[0]?.path ?? '')
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const track = tracks.find((entry) => entry.path === trackPath) ?? null

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !track) return

    audio.play().catch(() => {
      setError('Autoplay was blocked by your browser. Select Play to start the music.')
    })
  }, [track])

  function chooseTrack(path: string) {
    audioRef.current?.pause()
    if (audioRef.current) audioRef.current.currentTime = 0
    setTrackPath(path)
    setPlaying(false)
    setError(null)
  }

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio || !track) return
    setError(null)
    if (!audio.paused) {
      audio.pause()
      return
    }
    try {
      await audio.play()
    } catch {
      setError('This audio file could not be played by your browser.')
    }
  }

  function stopPlayback() {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setPlaying(false)
    setError(null)
  }

  return (
    <div className="music-player" role="group" aria-label="Background music player">
      <span className="music-note" aria-hidden="true"><Icon name="music" size={17} /></span>
      {tracks.length > 0 ? (
        <select
          className="music-track-select"
          value={trackPath}
          aria-label="Choose background music"
          onChange={(event) => chooseTrack(event.currentTarget.value)}
        >
          {tracks.map((entry) => <option key={entry.path} value={entry.path}>{entry.name}</option>)}
        </select>
      ) : (
        <span className="music-track-name" title="Add audio files to src/assets/music">
          Add music files to src/assets/music
        </span>
      )}
      <audio
        ref={audioRef}
        src={track?.url}
        muted={muted}
        loop
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false)
          setError('This audio file could not be loaded.')
        }}
      />
      <button
        className={`music-control${playing ? ' is-playing' : ''}`}
        type="button"
        onClick={() => void togglePlayback()}
        disabled={!track}
        aria-label={playing ? 'Pause music' : 'Play music'}
      >
        <span className="music-equalizer" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span>{playing ? 'Pause' : 'Play'}</span>
      </button>
      <button
        className="music-control"
        type="button"
        onClick={stopPlayback}
        disabled={!track}
        aria-label="Stop music"
      >
        Stop
      </button>
      <button
        className="music-control"
        type="button"
        onClick={() => setMuted((value) => !value)}
        aria-pressed={muted}
        aria-label={muted ? 'Unmute music' : 'Mute music'}
      >
        {muted ? 'Unmute' : 'Mute'}
      </button>
      {error && <span className="music-error" role="status">{error}</span>}
    </div>
  )
}
