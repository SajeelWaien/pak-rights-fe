import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ChatStreamer from '../components/ChatStreamer';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import logo from '../assets/logo.svg';
import { Spinner } from '@/components/ui/spinner';

function QuestionBubble({ question }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground">
        {question}
      </p>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [answer, setAnswer] = useState('');
  const [question, setQuestion] = useState('');
  const [submittedQuestion, setSubmittedQuestion] = useState('');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const conversationId =
    typeof router.query.conversation_id === 'string'
      ? router.query.conversation_id
      : null;

  useEffect(() => {
    if (!router.isReady || !conversationId) {
      return;
    }

    const controller = new AbortController();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const historyUrl = `${apiUrl.replace(/\/+$/, '')}/conversations/${encodeURIComponent(conversationId)}/messages`;

    setLoadingHistory(true);
    setHistoryError(null);
    fetch(historyUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
      })
      .then((responseHistory) => {
        if (!Array.isArray(responseHistory?.messages)) {
          throw new Error('Received invalid conversation history from the server.');
        }
        setHistory(responseHistory?.messages || []);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setHistoryError(error.message);
        }
      })
      .finally(() => {
        setLoadingHistory(false);
      });

    return () => {
      setLoadingHistory(false);
      controller.abort()
    };
  }, [router.isReady, conversationId]);

  const isQuestionChanged = submittedQuestion.trim() !== question.trim();

  const archiveCurrentExchange = () => {
    if (submittedQuestion) {
      setHistory((previousHistory) => [
        ...previousHistory,
        { role: 'user', content: submittedQuestion },
        { role: 'assistant', content: answer }
      ]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (question.trim()) {
      archiveCurrentExchange();
      setSubmittedQuestion(question.trim());
    }
  };

  const handleReset = () => {
    archiveCurrentExchange();
    setSubmittedQuestion('');
    setQuestion('');
    setAnswer('');
  };

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-8 px-4 py-12 sm:px-6">
      <header className="flex flex-col items-center gap-2 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white p-2">
            <Image
              src={logo}
              alt="Pak Rights logo"
              width={48}
              height={48}
              className="size-12 object-contain"
              priority
            />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-primary">Pak Rights</h1>
        </div>
        <p className="text-muted-foreground">
          Ask a question about your rights.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          rows={4}
          aria-label="Legal question"
          placeholder="Enter your legal question…"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={loadingHistory || historyError !== null}
        />
        <Button type="submit" disabled={!isQuestionChanged}>
          Ask
        </Button>
      </form>

      {loadingHistory && !submittedQuestion && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          {loadingHistory && <Spinner />}
          {loadingHistory ? 'Loading history…' : 'No conversation history'}
        </div>
      )}
      {historyError && !submittedQuestion && (
        <Alert variant="destructive">
          <AlertTitle>Unable to load conversation history</AlertTitle>
          <AlertDescription>{historyError}</AlertDescription>
        </Alert>
      )}

      {history.length > 0 && (
        <section aria-label="Conversation history" className="space-y-6">
          {history.map((exchange, index) => (
            <div key={`${index}`} className="space-y-4">
              {exchange.role === 'user' ? (
                <QuestionBubble question={exchange.content} />
              ) : (
                <Card>
                  <CardContent>
                    {exchange.content ? (
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {exchange.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">
                        No answer was received.
                      </p>
                    )}
                  </CardContent>
                </Card>
              )
              }
            </div>
          ))}
        </section>
      )}

      {submittedQuestion && (
        <section aria-label="Current question and answer" className="space-y-4">
          <QuestionBubble question={submittedQuestion} />
          <ChatStreamer
            answer={answer}
            setAnswer={setAnswer}
            question={submittedQuestion}
            onReset={handleReset}
            disabled={loadingHistory || historyError !== null}
          />
        </section>
      )}
    </main>
  );
}
