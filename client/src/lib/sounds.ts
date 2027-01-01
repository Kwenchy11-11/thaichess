import { makeMove } from '@shared/engine';
import type { ClientGameState, GameState, Position } from '@shared/types';

type SoundName = 'move' | 'capture' | 'check' | 'checkmate' | 'start' | 'lowTime';

type SoundDefinition = {
  url: string;
  gain: number;
  pitchJitter: number;
};

const SOUND_LIBRARY: Record<SoundName, SoundDefinition> = {
  move: { url: '/sounds/piece-move.wav', gain: 1, pitchJitter: 0.05 },
  capture: { url: '/sounds/piece-capture.wav', gain: 0.9, pitchJitter: 0.04 },
  check: { url: '/sounds/piece-check.wav', gain: 0.85, pitchJitter: 0.04 },
  checkmate: { url: '/sounds/piece-checkmate.wav', gain: 0.9, pitchJitter: 0.03 },
  start: { url: '/sounds/piece-start.wav', gain: 0.7, pitchJitter: 0.04 },
  lowTime: { url: '/sounds/time-low.wav', gain: 0.8, pitchJitter: 0.03 },
};

const SOUND_NAMES = Object.keys(SOUND_LIBRARY) as SoundName[];

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

let audioCtx: AudioContext | null = null;
const decoded = new Map<SoundName, AudioBuffer>();
const pending = new Map<SoundName, Promise<AudioBuffer | null>>();
const fallbackPlayers = new Map<SoundName, HTMLAudioElement>();
let outputWarmed = false;

function preferPlaybackAudioSession() {
  try {
    // Safari routes Web Audio through the ambient session, which the iOS ring
    // switch mutes; asking for playback keeps board sounds audible.
    const session = (navigator as unknown as { audioSession?: { type?: string } }).audioSession;
    if (session && session.type !== 'playback') session.type = 'playback';
  } catch {
    // The audio session API is optional and Safari-only.
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor: AudioContextConstructor | undefined = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    preferPlaybackAudioSession();
    try {
      audioCtx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      audioCtx = new Ctor();
    }
  }
  return audioCtx;
}

function loadBuffer(ctx: AudioContext, name: SoundName): Promise<AudioBuffer | null> {
  const ready = decoded.get(name);
  if (ready) return Promise.resolve(ready);
  const inFlight = pending.get(name);
  if (inFlight) return inFlight;

  const request = fetch(SOUND_LIBRARY[name].url)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buffer) => {
      decoded.set(name, buffer);
      pending.delete(name);
      return buffer;
    })
    .catch(() => {
      // Drop the failure so the next move retries instead of staying silent
      // for the rest of the session.
      pending.delete(name);
      return null;
    });

  pending.set(name, request);
  return request;
}

function warmOutput(ctx: AudioContext) {
  if (outputWarmed || ctx.state !== 'running' || typeof ctx.createBuffer !== 'function') return;
  outputWarmed = true;
  try {
    // A one-sample silent tick spins up the output device during the first
    // gesture, so the first real knock is not the one paying the start-up cost.
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Warming is best-effort.
  }
}

function resumeContext(ctx: AudioContext) {
  if (ctx.state !== 'suspended') {
    warmOutput(ctx);
    return;
  }
  void Promise.resolve(ctx.resume())
    .then(() => warmOutput(ctx))
    .catch(() => {});
}

function playFallback(name: SoundName) {
  if (typeof Audio === 'undefined') return;
  try {
    let audio = fallbackPlayers.get(name);
    if (!audio) {
      audio = new Audio(SOUND_LIBRARY[name].url);
      audio.preload = 'auto';
      fallbackPlayers.set(name, audio);
    }
    audio.currentTime = 0;
    audio.volume = Math.min(1, SOUND_LIBRARY[name].gain);
    void Promise.resolve(audio.play()).catch(() => {
      // Autoplay may still be blocked before a user gesture.
    });
  } catch {
    // Audio may be unavailable; ignore playback failures.
  }
}

function startBuffer(ctx: AudioContext, name: SoundName, buffer: AudioBuffer) {
  const { gain, pitchJitter } = SOUND_LIBRARY[name];
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  // A touch of random pitch and level keeps repeated knocks from sounding machine-stamped.
  source.playbackRate.value = 1 + (Math.random() - 0.5) * pitchJitter;
  const amp = ctx.createGain();
  amp.gain.value = gain * (0.9 + Math.random() * 0.2);
  source.connect(amp);
  amp.connect(ctx.destination);
  source.start(0);
}

function playPieceSound(name: SoundName) {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      playFallback(name);
      return;
    }
    resumeContext(ctx);
    const buffer = decoded.get(name);
    if (buffer) {
      startBuffer(ctx, name, buffer);
      return;
    }
    void loadBuffer(ctx, name).then((loaded) => {
      if (loaded) {
        startBuffer(ctx, name, loaded);
        return;
      }
      playFallback(name);
    });
  } catch {
    // Audio may be blocked before a user gesture; ignore playback failures.
  }
}

function primeAudio() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    resumeContext(ctx);
    SOUND_NAMES.forEach((name) => {
      void loadBuffer(ctx, name);
    });
  } catch {
    // Audio may be unavailable; ignore playback failures.
  }
}

if (typeof window !== 'undefined') {
  // Fetch and decode every cue up front, and unlock the audio graph inside the
  // first real gesture, so a move plays straight from memory instead of waiting
  // on the network, the decoder, or an asynchronous resume.
  primeAudio();
  window.addEventListener('pointerdown', primeAudio, { passive: true });
  window.addEventListener('keydown', primeAudio);
  window.addEventListener('touchstart', primeAudio, { passive: true });
}

export function preloadBoardSounds() {
  primeAudio();
}

export function playMoveSound() {
  playPieceSound('move');
}

export type MoveSoundOutcome = {
  captured?: boolean;
  isCheck?: boolean;
  isCheckmate?: boolean;
};

export function playMoveOutcomeSound({ captured, isCheck, isCheckmate }: MoveSoundOutcome) {
  if (isCheckmate) {
    playGameOverSound();
  } else if (isCheck) {
    playCheckSound();
  } else if (captured) {
    playCaptureSound();
  } else {
    playMoveSound();
  }
}

/** Sound for a move the local player has just made, before the server confirms it. */
export function playLocalMoveSound(
  state: Pick<GameState, 'board' | 'turn'> & Partial<ClientGameState>,
  from: Position,
  to: Position,
) {
  const piece = state.board[from.row]?.[from.col];
  if (!piece) return;

  const next = makeMove({ ...state, lastMoveTime: 0 } as GameState, from, to);
  if (!next) return;

  const lastMove = next.moveHistory[next.moveHistory.length - 1];
  playMoveOutcomeSound({
    captured: Boolean(lastMove?.captured ?? lastMove?.capturedPiece),
    isCheck: next.isCheck,
    isCheckmate: next.isCheckmate,
  });
}

export function playCaptureSound() {
  playPieceSound('capture');
}

export function playCheckSound() {
  playPieceSound('check');
}

export function playGameOverSound() {
  playPieceSound('checkmate');
}

export function playGameStartSound() {
  playPieceSound('start');
}

export function playLowTimeSound() {
  playPieceSound('lowTime');
}
