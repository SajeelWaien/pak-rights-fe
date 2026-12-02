import { useEffect, useRef, useState } from 'react';
import { Mic, Send, Square, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import { PromptArea } from 'prompt-area/prompt-area';
import { commandTrigger, segmentsToPlainText } from 'prompt-area/helpers';

const modifierOptions = [
  { value: 'brief', label: 'brief', description: 'Keep the answer concise.' },
  { value: 'detail', label: 'detail', description: 'Provide a detailed answer.' },
];

const modifierTrigger = commandTrigger({
  position: 'start',
  chipStyle: 'pill',
  chipClassName: 'border border-primary/30 bg-primary/10 text-primary',
  onSearch: (query) =>
    modifierOptions.filter((option) =>
      option.value.startsWith(query.toLowerCase())
    ),
});

const recordingMimeTypes = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];

export default function ChatComposer({
  segments,
  onSegmentsChange,
  onSubmit,
  onAudioSubmit,
  fixed,
  disabled,
  submitDisabled,
  sidebarExpanded,
}) {
  const [language, setLanguage] = useState('en');
  const [recording, setRecording] = useState(false);
  const [requestingMicrophone, setRequestingMicrophone] = useState(false);
  const [audio, setAudio] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [recordingError, setRecordingError] = useState('');
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const mountedRef = useRef(true);

  const submitPrompt = (promptSegments = segments) => {
    const prompt = segmentsToPlainText(promptSegments);
    if (prompt.trim().length < 4) {
      return;
    }
    onSubmit(prompt);
  };

  useEffect(() => {
    if (!audio) {
      setAudioUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(audio);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [audio]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (recorderRef.current?.state !== 'inactive') {
        recorderRef.current?.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    if (requestingMicrophone || recording) {
      return;
    }

    setRecordingError('');
    setAudio(null);

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof window.MediaRecorder === 'undefined'
    ) {
      setRecordingError('Audio recording is not supported in this browser.');
      return;
    }

    let stream;
    setRequestingMicrophone(true);
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = recordingMimeTypes.find((type) =>
        window.MediaRecorder.isTypeSupported(type)
      );
      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      });
      recorder.addEventListener('stop', () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        if (!mountedRef.current) {
          return;
        }

        setRecording(false);
        const recordedAudio = new Blob(chunksRef.current, {
          type: recorder.mimeType || chunksRef.current[0]?.type || 'audio/webm',
        });
        chunksRef.current = [];
        if (recordedAudio.size === 0) {
          setRecordingError('No audio was recorded. Please try again.');
          return;
        }
        setAudio(recordedAudio);
      });
      recorder.addEventListener('error', () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (mountedRef.current) {
          setRecording(false);
          setRecordingError('Recording failed. Please try again.');
        }
      });

      recorder.start();
      setRecording(true);
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      if (mountedRef.current) {
        setRecordingError(
          error.name === 'NotAllowedError'
            ? 'Microphone access was denied. Allow microphone access and try again.'
            : `Unable to start recording: ${error.message}`
        );
      }
    } finally {
      if (mountedRef.current) {
        setRequestingMicrophone(false);
      }
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const sendAudio = () => {
    if (audio) {
      onAudioSubmit(audio, language);
      setAudio(null);
      setRecordingError('');
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitPrompt();
      }}
      className={
        fixed
          ? `fixed bottom-4 right-4 z-40 mx-auto max-w-3xl rounded-2xl border bg-background/100 p-4 shadow-lg ${
              sidebarExpanded ? 'left-72' : 'left-16'
            }`
          : 'space-y-3'
      }
    >
      {!fixed && (
        <p className="mb-6 text-center text-2xl text-muted-foreground">
          Know your rights as a citizen of Pakistan
        </p>
      )}
      <div
        className={
          fixed
            ? 'mx-auto w-full max-w-5xl space-y-3'
            : 'mx-auto w-full max-w-3xl'
        }
      >
        <div className="relative">
          <PromptArea
            value={segments}
            onChange={onSegmentsChange}
            triggers={[modifierTrigger]}
            onSubmit={
              segmentsToPlainText(segments).trim().length < 4
                ? undefined
                : submitPrompt
            }
            placeholder="Enter your legal question…"
            className={`w-full rounded-lg border border-input bg-background px-2.5 py-2 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
              fixed ? 'max-h-32 min-h-12 pr-24' : 'h-32 min-h-32 pb-12 pr-24'
            }`}
            minHeight={fixed ? 48 : 110}
            maxHeight={fixed ? 110 : 110}
            autoGrow={fixed}
            aria-label="Legal question"
            disabled={disabled}
            
          />
          <Button
            type="submit"
            className="absolute bottom-2 right-2"
            disabled={submitDisabled || segmentsToPlainText(segments).trim().length < 4}
          >
            Ask
          </Button>
        </div>

        <div className="w-max justify-self-end flex flex-wrap items-center justify-end gap-3 mt-2 border rounded-lg p-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Record Question
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              disabled={disabled || recording || requestingMicrophone}
              className="rounded-md border border-input bg-background px-2 py-1.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Audio language"
            >
              <option value="en">English</option>
              <option value="ur">Urdu</option>
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {recording ? (
              <>
                <span className="text-sm text-muted-foreground" role="status">
                  Recording…
                </span>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={stopRecording}
                  aria-label="Stop recording"
                >
                  <Square aria-hidden="true" />
                  Stop
                </Button>
              </>
            ) : audio ? (
              <>
                <audio
                  controls
                  src={audioUrl}
                  aria-label="Recording preview"
                  className="h-9 max-w-48"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAudio(null)}
                  aria-label="Discard recording"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
                <Button type="button" onClick={sendAudio} disabled={disabled}>
                  <Send aria-hidden="true" />
                  Send
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={startRecording}
                disabled={disabled || requestingMicrophone}
              >
                {requestingMicrophone ? (
                  'Requesting microphone…'
                ) : (
                  <>
                    <Mic aria-hidden="true" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
        {recordingError && (
          <p className="text-sm text-destructive" role="alert">
            {recordingError}
          </p>
        )}
      </div>
    </form>
  );
}
