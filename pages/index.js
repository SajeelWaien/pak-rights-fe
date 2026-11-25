import { useState } from 'react';
import Image from 'next/image';
import ChatStreamer from '../components/ChatStreamer';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import logo from '../assets/logo.svg';

export default function Home() {
  const [answer, setAnswer] = useState('');
  const [question, setQuestion] = useState('');
  const [submittedQuestion, setSubmittedQuestion] = useState('');

  const isQuestionChanged = submittedQuestion.trim() !== question.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (question.trim()) {
      setSubmittedQuestion(question.trim());
    }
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
        />
        <Button type="submit" disabled={!isQuestionChanged}>
          Ask
        </Button>
      </form>

      {submittedQuestion && (
        <ChatStreamer
          answer={answer}
          setAnswer={setAnswer}
          question={submittedQuestion}
          onReset={() => setSubmittedQuestion('')}
        />
      )}
    </main>
  );
}
