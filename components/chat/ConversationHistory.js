import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '../ui/alert';
import { Card, CardAction, CardContent } from '../ui/card';
import { Spinner } from '../ui/spinner';
import { Button } from '../ui/button';
import QuestionBubble from './QuestionBubble';

export default function ConversationHistory({
  messages,
  loading,
  error,
  hasActiveQuestion,
  onNewChat,
}) {
  return (
    <>
      {loading && !hasActiveQuestion && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <Spinner />
          Loading history…
        </div>
      )}

      {error && !hasActiveQuestion && (
        <Alert variant="destructive">
          <AlertTitle>Unable to load conversation history</AlertTitle>
          <AlertDescription className="py-2">{error}</AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="outline"
              size="default"
              className="mt-3 "
              onClick={onNewChat}
            >
              + New chat
            </Button>
          </AlertAction>
        </Alert>
      )}

      {messages.length > 0 && (
        <section aria-label="Conversation history" className="space-y-6">
          {messages.map((message, index) => (
            <div key={index} className="space-y-4">
              {message.role === 'user' ? (
                <QuestionBubble question={message.content} />
              ) : (
                <Card>
                  <CardContent>
                    {message.content ? (
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">
                        No answer was received.
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
