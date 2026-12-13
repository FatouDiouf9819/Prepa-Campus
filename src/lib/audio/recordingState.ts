/**
 * Helpers purs pour sécuriser le cycle de vie d'enregistrement et de réenregistrement vocal.
 */

export interface AudioTrackLike {
  readyState?: string;
}

export interface MediaStreamLike {
  getAudioTracks: () => AudioTrackLike[];
}

/**
 * Vérifie qu'un MediaStream possède au moins une piste audio encore active ('live').
 */
export function hasLiveAudioTrack(stream: MediaStreamLike | null | undefined): boolean {
  if (!stream || typeof stream.getAudioTracks !== 'function') {
    return false;
  }
  const tracks = stream.getAudioTracks();
  return tracks.some((track) => track.readyState === undefined || track.readyState === 'live');
}

/**
 * Vérifie si un retour asynchrone de transcription correspond encore à la tentative active.
 * Empêche une ancienne requête Whisper/WebSpeech d'écraser un nouvel enregistrement.
 */
export function isStaleRecordingAttempt(
  startedAttemptId: number,
  currentAttemptId: number,
  isRecordingNow: boolean
): boolean {
  return startedAttemptId !== currentAttemptId || isRecordingNow;
}

export interface SpeechRecognitionLike {
  onresult: unknown;
  onerror: unknown;
  onend: unknown;
  stop?: () => void;
  abort?: () => void;
}

/**
 * Détache tous les callbacks d'une instance SpeechRecognition avant de l'arrêter ou l'annuler,
 * afin d'éviter tout redémarrage fantôme ou conflit Chrome lors d'un réenregistrement.
 */
export function detachAndStopSpeechRecognition(
  recognition: SpeechRecognitionLike | null | undefined,
  mode: 'abort' | 'stop' = 'abort'
): void {
  if (!recognition) return;
  try {
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    if (mode === 'stop' && typeof recognition.stop === 'function') {
      recognition.stop();
    } else if (typeof recognition.abort === 'function') {
      recognition.abort();
    }
  } catch {
    // Ignorer les erreurs si la session Web Speech est déjà fermée
  }
}
