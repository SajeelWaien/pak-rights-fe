import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Card, CardContent } from './ui/card';
import { Spinner } from './ui/spinner';

const getRecordingFilename = (mimeType = '') => {
  if (mimeType.includes('ogg')) return 'recording.ogg';
  if (mimeType.includes('mp4')) return 'recording.mp4';
  return 'recording.webm';
};

const getErrorMessage = async (response, fallback) => {
  try {
    const body = await response.json();
    return body.detail || fallback;
  } catch {
    return fallback;
  }
};

export default function ChatStreamer({
  answer,
  setAnswer,
  setHistoryError,
  question,
  setQuestion,
  error,
  setError,
  onConversationCreated,
  audioFile,
  language = 'en',
}) {
  const router = useRouter();
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcribedAudio, setTranscribedAudio] = useState(null);
  const streamControllerRef = useRef(null);

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')
    .replace(/\/+$/, '');
  const conversationId =
    typeof router.query.conversation_id === 'string'
      ? router.query.conversation_id
      : null;

  // Audio hook: transcribe the recording, then put the transcript in the prompt.
  useEffect(() => {
    if (!audioFile) {
      setTranscribedAudio(null);
      setTranscribing(false);
      return undefined;
    }

    const controller = new AbortController();
    setTranscribedAudio(null);
    setTranscribing(true);
    setLoading(false);
    setAnswer('');
    setSources([]);
    setError(null);
    setHistoryError(null);

    const transcribe = async () => {
      try {
        const formData = new FormData();
        formData.append('file', audioFile, getRecordingFilename(audioFile.type));
        formData.append('language', language);

        const response = await fetch(`${apiUrl}/transcribe`, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
          // Leave Content-Type unset so the browser adds the multipart boundary.
        });

        if (!response.ok) {
          throw new Error(
            await getErrorMessage(response, `Transcription failed (HTTP ${response.status}).`),
          );
        }

        const result = await response.json();
        if (typeof result.text !== 'string' || !result.text.trim()) {
          throw new Error('The transcription service returned no text.');
        }

        setTranscribedAudio(audioFile);
        setQuestion([{ type: 'text', text: result.text.trim() }]);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Audio transcription failed.');
        }
      } finally {
        if (!controller.signal.aborted) setTranscribing(false);
      }
    };

    transcribe();
    return () => controller.abort();
  }, [audioFile]);

  // Chat hook: send text (typed or transcribed) to the existing streaming endpoint.
  useEffect(() => {
    streamControllerRef.current?.abort();

    if (audioFile && transcribedAudio !== audioFile) {
      setLoading(false);
      return undefined;
    }

    const chatQuestion = typeof question === 'string' ? question.trim() : '';
    if (!chatQuestion) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    streamControllerRef.current = controller;
    setAnswer('');
    setSources([]);
    setError(null);
    setHistoryError(null);
    setLoading(true);

    const streamChat = async () => {
      try {
        const response = await fetch(`${apiUrl}/chat/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversation_id: conversationId,
            question: chatQuestion,
            model: 'paranine/gpt-oss-120b(high)',
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            await getErrorMessage(response, `Chat request failed (HTTP ${response.status}).`),
          );
        }
        if (!response.body) {
          throw new Error('The server did not return a response stream.');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        const handleEvent = (eventText) => {
          const match = eventText.match(/^data:\s*(.*)$/s);
          if (!match) return false;

          const data = JSON.parse(match[1]);
          if (data.type === 'error') {
            setError(data.message || 'Error from server.');
            setLoading(false);
            controller.abort();
            return true;
          }

          if (data.type === 'conversation') {
            if (typeof data.conversation_id !== 'string' || !data.conversation_id.trim()) {
              throw new Error('Received an invalid conversation ID from the server.');
            }
            onConversationCreated?.(data.conversation_id);
            const path = `/c/${encodeURIComponent(data.conversation_id)}`;
            if (router.asPath.split('?')[0] !== path) void router.push(path);
          } else if (data.type === 'sources') {
            if (!Array.isArray(data.sources)) {
              throw new Error('Received invalid sources from the server.');
            }
            setSources(data.sources);
          } else if (data.type === 'token' && typeof data.text === 'string') {
            setAnswer((previous) => previous + data.text);
          } else if (data.type === 'done') {
            setLoading(false);
            controller.abort();
            return true;
          }

          return false;
        };

        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.replace(/\r\n/g, '\n').split('\n\n');
          buffer = events.pop() || '';

          for (const eventText of events) {
            if (handleEvent(eventText)) return;
          }
        }

        if (buffer.trim()) handleEvent(buffer);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Chat request failed.');
        }
      } finally {
        if (streamControllerRef.current === controller) {
          streamControllerRef.current = null;
          setLoading(false);
        }
      }
    };

    streamChat();
    return () => controller.abort();
  }, [
    question, audioFile, language
  ]);

  return (
    <Card>
      <CardContent className="space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to process question</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : answer ? (
          <div className="markdown-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ node, ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer" />
                ),
                pre: ({ node, ...props }) => <pre {...props} />,
              }}
            >
              {answer}
            </ReactMarkdown>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            {(transcribing || loading) && <Spinner />}
            {transcribing ? 'Transcribing audio…' : loading ? 'Thinking…' : 'No answer'}
          </div>
        )}

        {sources.length > 0 && (
          <section aria-labelledby="answer-sources-heading" className="space-y-3 border-t pt-4">
            <h3 id="answer-sources-heading" className="text-sm font-semibold">
              Sources
            </h3>
            <ul className="space-y-2">
              {sources.map((source, index) => (
                <li
                  key={`${source.file || 'source'}-${source.page || index}-${index}`}
                  className="rounded-lg border bg-muted/40 p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">{source.file || 'Legal document'}</span>
                    {source.page != null && (
                      <span className="text-sm text-muted-foreground">Page {source.page}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  );
}