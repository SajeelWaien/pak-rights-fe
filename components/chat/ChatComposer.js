import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';

export default function ChatComposer({
  question,
  onQuestionChange,
  onSubmit,
  fixed,
  disabled,
  submitDisabled,
  sidebarExpanded,
}) {
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && event.ctrlKey) {
      event.preventDefault();
      if (!disabled && !submitDisabled) {
        event.currentTarget.form?.requestSubmit();
      }
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className={
        fixed
          ? `fixed bottom-4 right-4 z-40 mx-auto max-w-3xl rounded-2xl border bg-background/100 p-4 shadow-lg ${
              sidebarExpanded ? 'left-72' : 'left-16'
            }`
          : 'space-y-3'
      }
    >
      <div
        className={
          fixed
            ? 'mx-auto flex w-full max-w-5xl items-end gap-3'
            : 'flex flex-col items-center space-y-3'
        }
      >
        {!fixed && (
          <p className="text-2xl text-muted-foreground mb-6">Know your rights as a citizen of Pakistan</p>
        )}
        <div className={fixed ? 'relative min-w-0 flex-1' : 'relative w-full max-w-3xl'}>
          <Textarea
            rows={fixed ? 1 : 4}
            className={`w-full resize-y pr-24 ${
              fixed ? 'max-h-32 min-h-12 bg-background/100' : 'pb-12'
            }`}
            aria-label="Legal question"
            placeholder="Enter your legal question…"
            value={question}
            onChange={(event) => onQuestionChange(event.target.value)}
            disabled={disabled}
            onKeyDown={handleKeyDown}
          />
          <Button
            type="submit"
            className="absolute bottom-2 right-2"
            disabled={submitDisabled}
          >
            Ask
          </Button>
        </div>
      </div>
    </form>
  );
}
