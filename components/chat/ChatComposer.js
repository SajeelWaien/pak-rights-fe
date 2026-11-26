import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';

export default function ChatComposer({
  question,
  onQuestionChange,
  onSubmit,
  fixed,
  disabled,
  submitDisabled,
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
          ? 'fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-4 shadow-lg backdrop-blur'
          : 'space-y-3'
      }
    >
      <div
        className={
          fixed
            ? 'mx-auto flex w-full max-w-5xl items-end gap-3'
            : 'space-y-3'
        }
      >
        <Textarea
          rows={fixed ? 1 : 4}
          className={fixed ? 'max-h-32 min-h-12 flex-1 resize-y' : undefined}
          aria-label="Legal question"
          placeholder="Enter your legal question…"
          value={question}
          onChange={(event) => onQuestionChange(event.target.value)}
          disabled={disabled}
          onKeyDown={handleKeyDown}
        />
        <Button type="submit" disabled={submitDisabled}>
          Ask
        </Button>
      </div>
    </form>
  );
}
