import { describe, it, expect, vi } from 'vitest';
import {
  hasLiveAudioTrack,
  isStaleRecordingAttempt,
  detachAndStopSpeechRecognition,
} from '@/lib/audio/recordingState';

describe('Sécurisation du réenregistrement vocal (InterviewRoom)', () => {
  it('détecte si un flux MediaStream contient une piste audio active ou expirée (ended)', () => {
    expect(hasLiveAudioTrack(null)).toBe(false);
    expect(hasLiveAudioTrack({ getAudioTracks: () => [] })).toBe(false);
    expect(hasLiveAudioTrack({ getAudioTracks: () => [{ readyState: 'ended' }] })).toBe(false);
    expect(hasLiveAudioTrack({ getAudioTracks: () => [{ readyState: 'live' }] })).toBe(true);
    expect(
      hasLiveAudioTrack({ getAudioTracks: () => [{ readyState: 'ended' }, { readyState: 'live' }] })
    ).toBe(true);
  });

  it('invalide toute transcription asynchrone obsolète après clic sur Réenregistrer', () => {
    expect(isStaleRecordingAttempt(1, 1, false)).toBe(false);
    expect(isStaleRecordingAttempt(1, 2, false)).toBe(true);
    expect(isStaleRecordingAttempt(2, 2, true)).toBe(true);
  });

  it('détache tous les handlers Web Speech avant abort ou stop pour éviter les redémarrages fantômes', () => {
    const abort = vi.fn();
    const stop = vi.fn();
    const rec = {
      onresult: () => {},
      onerror: () => {},
      onend: () => {},
      abort,
      stop,
    };

    detachAndStopSpeechRecognition(rec, 'abort');
    expect(rec.onresult).toBeNull();
    expect(rec.onerror).toBeNull();
    expect(rec.onend).toBeNull();
    expect(abort).toHaveBeenCalledTimes(1);

    const rec2 = {
      onresult: () => {},
      onerror: () => {},
      onend: () => {},
      abort,
      stop,
    };
    detachAndStopSpeechRecognition(rec2, 'stop');
    expect(rec2.onend).toBeNull();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
