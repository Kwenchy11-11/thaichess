import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialGameState } from '@shared/engine';

type FakeSource = {
  buffer: unknown;
  playbackRate: { value: number };
  connect: () => void;
  start: (when?: number) => void;
};

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  static requireGesture = false;
  static gestureActive = false;

  state: 'suspended' | 'running' = 'suspended';
  currentTime = 0;
  sampleRate = 48_000;
  destination = {};
  started = 0;
  startedBuffers: unknown[] = [];
  resumeCalls = 0;
  decoded = 0;

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  resume() {
    this.resumeCalls += 1;
    if (FakeAudioContext.requireGesture && !FakeAudioContext.gestureActive) {
      return Promise.reject(new Error('NotAllowedError'));
    }
    this.state = 'running';
    return Promise.resolve();
  }

  decodeAudioData(bytes: ArrayBuffer) {
    this.decoded += 1;
    return Promise.resolve({ duration: 0.2, size: bytes.byteLength } as unknown as AudioBuffer);
  }

  createBufferSource(): FakeSource {
    const ctx = this;
    const source: FakeSource = {
      buffer: null,
      playbackRate: { value: 1 },
      connect: () => {},
      start: () => {
        // The one-sample silent warm-up tick carries no audio and is not a knock.
        if ((source.buffer as { size?: number } | null)?.size) {
          ctx.started += 1;
          ctx.startedBuffers.push(source.buffer);
        }
      },
    };
    return source;
  }

  createGain() {
    return { gain: { value: 1 }, connect: () => {} };
  }

  createBuffer() {
    return { duration: 0, size: 0 } as unknown as AudioBuffer;
  }
}

const SOUND_URLS = [
  '/sounds/piece-move.wav',
  '/sounds/piece-capture.wav',
  '/sounds/piece-check.wav',
  '/sounds/piece-checkmate.wav',
  '/sounds/piece-start.wav',
  '/sounds/time-low.wav',
];

function okResponse(size = 8) {
  return {
    ok: true,
    status: 200,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(size)),
  } as unknown as Response;
}

async function flush() {
  for (let index = 0; index < 6; index += 1) {
    await Promise.resolve();
  }
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function loadSounds() {
  vi.resetModules();
  return import('../lib/sounds');
}

function stubWebAudio() {
  FakeAudioContext.instances = [];
  FakeAudioContext.requireGesture = false;
  FakeAudioContext.gestureActive = false;
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('webkitAudioContext', undefined);
}

describe('sound effects', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation((url: string) => Promise.resolve(okResponse(SOUND_URLS.indexOf(String(url)) + 1)));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('Audio', class {
      currentTime = 0;
      volume = 1;
      preload = '';
      play = () => Promise.resolve();
    });
    stubWebAudio();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches and decodes every cue before the first move', async () => {
    await loadSounds();
    await flush();

    const requested = fetchMock.mock.calls.map(([url]) => url).sort();
    expect(requested).toEqual([...SOUND_URLS].sort());
    expect(FakeAudioContext.instances[0]?.decoded).toBe(SOUND_URLS.length);
  });

  it('plays straight from the decoded buffer without waiting on the network', async () => {
    const sounds = await loadSounds();
    await flush();
    const ctx = FakeAudioContext.instances[0]!;
    const startsBefore = ctx.started;

    sounds.playMoveSound();

    expect(ctx.started).toBe(startsBefore + 1);
    expect(ctx.startedBuffers.at(-1)).toMatchObject({ size: 1 });
  });

  it('retries a cue that failed to load instead of staying silent for the session', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).endsWith('piece-move.wav')) {
        return Promise.resolve({ ok: false, status: 503 } as unknown as Response);
      }
      return Promise.resolve(okResponse());
    });

    const sounds = await loadSounds();
    await flush();
    const ctx = FakeAudioContext.instances[0]!;
    expect(ctx.started).toBe(0);

    sounds.playMoveSound();
    await flush();
    expect(ctx.started).toBe(0);

    fetchMock.mockImplementation(() => Promise.resolve(okResponse()));
    sounds.playMoveSound();
    await flush();

    expect(ctx.started).toBe(1);
  });

  it('unlocks a suspended context inside the first user gesture', async () => {
    FakeAudioContext.requireGesture = true;
    window.addEventListener('pointerdown', () => {
      FakeAudioContext.gestureActive = true;
      setTimeout(() => {
        FakeAudioContext.gestureActive = false;
      }, 0);
    });

    const sounds = await loadSounds();
    await flush();
    const ctx = FakeAudioContext.instances[0]!;
    expect(ctx.state).toBe('suspended');

    // A cue fired from a socket handler cannot unlock the graph on its own.
    sounds.playMoveSound();
    await flush();
    expect(ctx.state).toBe('suspended');

    window.dispatchEvent(new Event('pointerdown'));
    await flush();
    expect(ctx.state).toBe('running');

    sounds.playCaptureSound();
    expect(ctx.startedBuffers.at(-1)).toMatchObject({ size: 2 });
  });

  it('falls back to an audio element when Web Audio is unavailable', async () => {
    const play = vi.fn(() => Promise.resolve());
    const created: string[] = [];
    class FakeAudio {
      currentTime = 0;
      volume = 1;
      preload = '';
      constructor(url: string) {
        created.push(url);
      }
      play = play;
    }
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', undefined);
    vi.stubGlobal('Audio', FakeAudio);

    const sounds = await loadSounds();
    sounds.playMoveSound();

    expect(created).toEqual(['/sounds/piece-move.wav']);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('sounds a capture as soon as the local player plays it', async () => {
    const sounds = await loadSounds();
    await flush();
    const ctx = FakeAudioContext.instances[0]!;

    const state = createInitialGameState(300_000, 300_000);
    // White pawn on (2,4) steps into an empty square: a plain move cue (size 1).
    sounds.playLocalMoveSound(state, { row: 2, col: 4 }, { row: 3, col: 4 });
    expect(ctx.started).toBe(1);
    expect(ctx.startedBuffers.at(-1)).toMatchObject({ size: 1 });

    // Black pawn on (5,4) captures a white pawn on (4,3): the capture cue (size 2).
    const withTarget = {
      ...state,
      board: state.board.map((row) => row.map((piece) => (piece ? { ...piece } : null))),
    };
    withTarget.board[4][3] = { type: 'P', color: 'white' };
    sounds.playLocalMoveSound({ ...withTarget, turn: 'black' }, { row: 5, col: 4 }, { row: 4, col: 3 });
    expect(ctx.started).toBe(2);
    expect(ctx.startedBuffers.at(-1)).toMatchObject({ size: 2 });
  });
});
