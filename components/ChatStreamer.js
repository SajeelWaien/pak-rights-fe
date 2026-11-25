import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Button } from './ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from './ui/card';
import { Spinner } from './ui/spinner';

/**
 * ChatStreamer
 * Props:
 *   - question: string – the question to send to the backend.
 *   - onReset: () => void – called when stream ends or an error occurs, allowing the parent to clear the question.
 *   - disabled: boolean – whether the chat streamer is disabled.
 */
export default function ChatStreamer({ answer, setAnswer, setHistoryError, question, onReset }) {
  const router = useRouter();
  const [sources, setSources] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const controllerRef = useRef(null);

  useEffect(() => {
    // Abort any previous request
    if (controllerRef.current) {
      controllerRef.current.abort();
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    setAnswer('');
    setSources([]);
    setError(null);
    setLoading(true);
    setHistoryError(null);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const streamUrl = `${apiUrl.replace(/\/+$/, '')}/chat/stream`;
    const conversation_id = router.query.conversation_id || null;

    // FastAPI stream endpoint expects POST with JSON body.
    fetch(streamUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversation_id, question, model: 'paranine/gpt-oss-120b(high)' }),
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        function readChunk() {
          return reader.read().then(({ done, value }) => {
            if (done) {
              // Stream finished without explicit "done" event
              setLoading(false);
              return;
            }
            const chunk = decoder.decode(value, { stream: true });
            buffer += chunk;
            // SSE format: each event ends with a double newline. We split on "\n\n".
            const parts = buffer.split('\n\n');
            // Keep last incomplete part in buffer
            buffer = parts.pop();
            for (const part of parts) {
              // Each part starts with "data: "
              // console.log('Received text chunk:', part);
              const match = part.match(/^data:\s*(.*)$/s);
              if (match) {
                try {
                  const data = JSON.parse(match[1]);
                  if (data.type === 'error') {
                    setError(data.message || 'Error from server');
                    setLoading(false);
                    controller.abort();
                    return;
                  } else if (data.type === 'conversation') {
                    if (
                      typeof data.conversation_id !== 'string' ||
                      !data.conversation_id.trim()
                    ) {
                      setError('Received an invalid conversation ID from the server.');
                      setLoading(false);
                      controller.abort();
                      return;
                    }
                    const conversationPath = `/c/${encodeURIComponent(data.conversation_id)}`;
                    if (router.asPath.split('?')[0] !== conversationPath) {
                      router.push(conversationPath);
                    }
                  } else if (data.type === 'sources') {
                    if (
                      !Array.isArray(data.sources) ||
                      !data.sources.every(
                        (source) =>
                          source &&
                          typeof source.file === 'string' &&
                          source.file.trim() &&
                          Number.isInteger(source.page) &&
                          source.page > 0 &&
                          Number.isFinite(source.score)
                      )
                    ) {
                      setError('Received invalid sources from the server.');
                      setLoading(false);
                      controller.abort();
                      return;
                    }
                    setSources(data.sources);
                  } else if (data.type === 'done') {
                    setLoading(false);
                    // No more data expected; we can abort reading.
                    controller.abort();
                    return;
                  } else {
                    // Assume any other event contains a "content" field with generated text.
                    if (data.text) {
                      setAnswer((prev) => prev + data.text);
                    }
                    // else {
                    //   // Fallback: append raw JSON
                    //   setAnswer((prev) => prev + JSON.stringify(data));
                    // }
                  }
                } catch (e) {
                  // If parsing fails, just append raw text
                  setAnswer((prev) => prev + match[1]);
                }
              }
            }
            return readChunk();
          });
        }
        return readChunk();
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setLoading(false);
        }
      });

    // Cleanup on unmount or when question changes
    return () => {
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
    };
  }, [question]);

  return (
    <Card>
      <CardContent className="space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to get an answer</AlertTitle>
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
          <div
            className="flex items-center gap-2 text-sm text-muted-foreground"
            role="status"
          >
            {loading && <Spinner />}
            {loading ? 'Thinking…' : 'No answer'}
          </div>
        )}

        {sources.length > 0 && (
          <section
            aria-labelledby="answer-sources-heading"
            className="space-y-3 border-t pt-4"
          >
            <h3
              id="answer-sources-heading"
              className="text-sm font-semibold"
            >
              Sources
            </h3>
            <ul className="space-y-2">
              {sources.map((source, index) => (
                <li
                  key={`${source.file}-${source.page}-${index}`}
                  className="rounded-lg border bg-muted/40 p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">{source.file}</span>
                    <span className="text-sm text-muted-foreground">
                      Page {source.page}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* {!loading && (
          <Button variant="outline" onClick={onReset} disabled={disabled}>
            Ask another question
          </Button>
        )} */}
      </CardContent>
    </Card>
  );
}
