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

export default function ChatComposer({
  segments,
  onSegmentsChange,
  onSubmit,
  fixed,
  disabled,
  submitDisabled,
  sidebarExpanded,
}) {
  const submitPrompt = (promptSegments = segments) => {
    onSubmit(segmentsToPlainText(promptSegments));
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
          <PromptArea
            value={segments}
            onChange={onSegmentsChange}
            triggers={[modifierTrigger]}
            onSubmit={submitPrompt}
            placeholder="Enter your legal question…"
            className={`w-full rounded-lg border border-input bg-background px-2.5 py-2 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
              fixed ? 'max-h-32 min-h-12 pr-24' : 'h-24 min-h-24 pb-12 pr-24'
            }`}
            minHeight={fixed ? 48 : 128}
            maxHeight={fixed ? 128 : undefined}
            autoGrow={fixed}
            aria-label="Legal question"
            disabled={disabled}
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
