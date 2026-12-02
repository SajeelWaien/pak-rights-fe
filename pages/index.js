import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { getChipsByTrigger, segmentsToPlainText } from 'prompt-area/helpers';
import ChatComposer from '../components/chat/ChatComposer';
import ChatHeader from '../components/chat/ChatHeader';
import ConversationSidebar from '../components/chat/ConversationSidebar';
import ConversationHistory from '../components/chat/ConversationHistory';
import QuestionBubble from '../components/chat/QuestionBubble';
import ChatStreamer from '../components/ChatStreamer';
import { Button } from '../components/ui/button';
import {
  CONVERSATIONS_STORAGE_KEY,
  readSavedConversations,
} from '../components/chat/conversationStorage';
import { Spinner } from '@/components/ui/spinner';

export default function Home() {
  const router = useRouter();
  const conversationsRef = useRef([]);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(null);
  const [questionSegments, setQuestionSegments] = useState([]);
  const [submittedQuestion, setSubmittedQuestion] = useState('');
  const [submittedAudio, setSubmittedAudio] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [storageError, setStorageError] = useState(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const conversationId =
    typeof router.query.conversation_id === 'string'
      ? router.query.conversation_id
      : null;
  const question = segmentsToPlainText(questionSegments);

  useEffect(() => {
    if (!router.isReady) {
      return;
    }

    try {
      const savedConversations = readSavedConversations();
      conversationsRef.current = savedConversations;
      setConversations(savedConversations);
      setStorageError(null);
    } catch (storageReadError) {
      conversationsRef.current = [];
      setConversations([]);
      setStorageError(storageReadError.message);
    }

    setSidebarExpanded(window.matchMedia('(min-width: 768px)').matches);
  }, [router.isReady]);

  const rememberConversation = (id, title) => {
    const existingConversation = conversationsRef.current.find(
      (conversation) => conversation.id === id
    );
    const nextConversation = {
      id,
      title:
        existingConversation && existingConversation.title !== existingConversation.id
          ? existingConversation.title
          : title.trim() || id,
    };
    const updatedConversations = [
      nextConversation,
      ...conversationsRef.current.filter((conversation) => conversation.id !== id),
    ];

    conversationsRef.current = updatedConversations;
    setConversations(updatedConversations);
    try {
      window.localStorage.setItem(
        CONVERSATIONS_STORAGE_KEY,
        JSON.stringify(updatedConversations)
      );
      setStorageError(null);
    } catch (storageWriteError) {
      setStorageError(`Unable to save conversations: ${storageWriteError.message}`);
    }
  };

  useEffect(() => {
    if (router.isReady && conversationId) {
      rememberConversation(conversationId, conversationId);
    }
  }, [router.isReady, conversationId]);

  useEffect(() => {
    if (!router.isReady) {
      return;
    }
    if (!conversationId) {
      setHistory([]);
      setLoadingHistory(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const historyUrl = `${apiUrl.replace(/\/+$/, '')}/conversations/${encodeURIComponent(
      conversationId
    )}/messages`;

    setHistory([]);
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
  }, [router.isReady, conversationId]);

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

  const handleQuestionSegmentsChange = (nextSegments) => {
    const currentModifier = getChipsByTrigger(questionSegments, '/')[0];
    const nextModifiers = getChipsByTrigger(nextSegments, '/');

    if (nextModifiers.length > 1) {
      const selectedModifier =
        nextModifiers.find(
          (modifier) => modifier.value !== currentModifier?.value
        ) || nextModifiers[0];
      setQuestionSegments(
        nextSegments.filter(
          (segment) =>
            segment.type !== 'chip' ||
            segment.trigger !== '/' ||
            segment === selectedModifier
        )
      );
      return;
    }

    setQuestionSegments(nextSegments);
  };

  const handleSubmit = (submittedText) => {
    const normalizedQuestion = submittedText.trim();
    if (normalizedQuestion) {
      archiveCurrentExchange();
      setSubmittedQuestion(normalizedQuestion);
      setSubmittedAudio(null);
      setQuestionSegments([]);
    }
  };

  const handleAudioSubmit = (audio, language) => {
    archiveCurrentExchange();
    setSubmittedQuestion(
      `Voice question (${language === 'ur' ? 'Urdu' : 'English'})`
    );
    setSubmittedAudio({ audio, language });
    setQuestionSegments([]);
  };

  const handleNewChat = () => {
    setAnswer('');
    setError(null);
    setQuestionSegments([]);
    setSubmittedQuestion('');
    setSubmittedAudio(null);
    setHistory([]);
    setLoadingHistory(false);
    setHistoryError(null);
    router.push('/');
  };

  const handleSelectConversation = (id) => {
    setAnswer('');
    setError(null);
    setQuestionSegments([]);
    setSubmittedQuestion('');
    setSubmittedAudio(null);
    router.push(`/c/${encodeURIComponent(id)}`);
  };

  return (
    <div className="flex min-h-svh w-full">
      <ConversationSidebar
        conversations={conversations}
        activeConversationId={conversationId}
        expanded={sidebarExpanded}
        onToggle={() => setSidebarExpanded((expanded) => !expanded)}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        error={storageError}
      />

      <main className="min-w-0 flex-1">
        {loadingHistory && !submittedQuestion ? (
          <div className="h-full inset-0 z-10 flex items-center justify-center bg-background/50">
            <p className="text-lg text-muted-foreground pr-2">Loading conversation history…</p>
            <Spinner className="size-6" />
          </div>
        ) : (
          <div
            className={`mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-8 px-4 pt-12 sm:px-6 ${showFixedComposer ? 'pb-40' : 'pb-12'
              }`}
          >
            <ChatHeader hide={showFixedComposer} />


            <ChatComposer
              segments={questionSegments}
              onSegmentsChange={handleQuestionSegmentsChange}
              onSubmit={handleSubmit}
              onAudioSubmit={handleAudioSubmit}
              fixed={showFixedComposer}
              disabled={loadingHistory}
              submitDisabled={!question.trim() || loadingHistory}
              sidebarExpanded={sidebarExpanded}
            />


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
                  setQuestion={setQuestionSegments}
                  audioFile={submittedAudio?.audio}
                  language={submittedAudio?.language}
                  error={error}
                  setError={setError}
                  onConversationCreated={(id) => rememberConversation(id, submittedQuestion)}
                />
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
