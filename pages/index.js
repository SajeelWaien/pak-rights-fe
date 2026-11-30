import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ChatComposer from '../components/chat/ChatComposer';
import ChatHeader from '../components/chat/ChatHeader';
import ConversationHistory from '../components/chat/ConversationHistory';
import QuestionBubble from '../components/chat/QuestionBubble';
import ChatStreamer from '../components/ChatStreamer';
import { Button } from '../components/ui/button';

export default function Home() {
  const router = useRouter();
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(null);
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
    if (!router.isReady) {
      return;
    }
    if (!conversationId) {
      setLoadingHistory(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const historyUrl = `${apiUrl.replace(/\/+$/, '')}/conversations/${encodeURIComponent(
      conversationId
    )}/messages`;

    setLoadingHistory(true);
    setHistoryError(null);
    fetch(historyUrl, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
      },
      signal: controller.signal,
    })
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
        if (active) {
          setHistory(responseHistory.messages);
        }
      })
      .catch((error) => {
        if (active && error.name !== 'AbortError') {
          setHistoryError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingHistory(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [router.isReady]);

  const showFixedComposer = history.length > 0 || Boolean(answer);
  const hasConversation = Boolean(
    conversationId || submittedQuestion || history.length || answer
  );

  const archiveCurrentExchange = () => {
    if (submittedQuestion && answer && !error) {
      setHistory((previousHistory) => [
        ...previousHistory,
        { role: 'user', content: submittedQuestion },
        { role: 'assistant', content: answer },
      ]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (question.trim()) {
      archiveCurrentExchange();
      setSubmittedQuestion(question.trim());
      setQuestion('');
    }
  };

  const handleNewChat = () => {
    setAnswer('');
    setQuestion('');
    setSubmittedQuestion('');
    setHistory([]);
    setLoadingHistory(false);
    setHistoryError(null);
    router.push('/');
  };

  return (
    <>
      <ChatHeader aside={showFixedComposer} />

      <main
        className={`mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-8 px-4 pt-12 sm:px-6 ${showFixedComposer ? 'pb-40' : 'pb-12'
          }`}
      >
        {hasConversation && (
          <Button
            type="button"
            variant="outline"
            className="fixed right-4 top-4 z-50 shadow-md"
            onClick={handleNewChat}
          >
            + New chat
          </Button>
        )}

        {!historyError && (
          <ChatComposer
            question={question}
            onQuestionChange={setQuestion}
            onSubmit={handleSubmit}
            fixed={showFixedComposer}
            disabled={loadingHistory}
            submitDisabled={!question.trim() || loadingHistory}
          />)
        }

        <ConversationHistory
          messages={history}
          loading={loadingHistory}
          error={historyError}
          hasActiveQuestion={Boolean(submittedQuestion)}
          onNewChat={handleNewChat}
        />

        {submittedQuestion && (
          <section aria-label="Current question and answer" className="space-y-4">
            <QuestionBubble question={submittedQuestion} />
            <ChatStreamer
              answer={answer}
              setAnswer={setAnswer}
              setHistoryError={setHistoryError}
              question={submittedQuestion}
              error={error}
              setError={setError}
            />
          </section>
        )}
      </main>
    </>
  );
}
