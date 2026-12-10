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
  const playerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [trackPath, setTrackPath] = useState(tracks[0]?.path ?? '')
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const track = tracks.find((entry) => entry.path === trackPath) ?? null

  useEffect(() => {
    if (!expanded) return
    const onPointerDown = (event: PointerEvent) => {
      if (playerRef.current && !playerRef.current.contains(event.target as Node)) setExpanded(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpanded(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [expanded])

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
    <div className={`music-player${expanded ? ' is-expanded' : ''}${playing ? ' is-playing' : ''}`} ref={playerRef}>
      <button
        className="music-trigger"
        type="button"
        ref={triggerRef}
        aria-label={expanded ? 'Close music controls' : `Open music controls${playing ? ', music is playing' : ''}`}
        aria-expanded={expanded}
        aria-controls="music-controls-panel"
        title={expanded ? 'Close music controls' : 'Music'}
        onClick={() => setExpanded((open) => !open)}
      >
        <Icon name="music" size={19} />
        {playing && <span className="music-playing-mark" aria-hidden="true" />}
      </button>
      <div className="music-panel" id="music-controls-panel" role="group" aria-label="Background music controls" hidden={!expanded}>
        <strong className="music-panel-title">Music</strong>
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
          <span className="music-track-name">No music tracks available</span>
        )}
        <div className="music-panel-controls">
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
          <button className="music-control" type="button" onClick={stopPlayback} disabled={!track} aria-label="Stop music">Stop</button>
          <button className="music-control" type="button" onClick={() => setMuted((value) => !value)} aria-pressed={muted} aria-label={muted ? 'Unmute music' : 'Mute music'}>
            {muted ? 'Unmute' : 'Mute'}
          </button>
        </div>
        {error && <span className="music-error" role="status">{error}</span>}
      </div>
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
    </div>
  )
}
