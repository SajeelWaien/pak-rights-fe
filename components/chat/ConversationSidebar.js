import Image from 'next/image';
import { MessageSquare, PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';
import logo from '../../assets/logo.svg';
import { Button } from '../ui/button';

export default function ConversationSidebar({
  conversations,
  activeConversationId,
  expanded,
  onToggle,
  onSelect,
  onNewChat,
  error,
}) {
  return (
    <aside
      className={`sticky top-0 flex h-svh shrink-0 flex-col border-r bg-background transition-[width] duration-200 ${
        expanded ? 'w-72' : 'w-16'
      }`}
    >
      <div className={`flex items-center gap-3 p-3 ${expanded ? '' : 'justify-center'}`}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white p-1.5">
          <Image
            src={logo}
            alt="Pak Rights logo"
            width={28}
            height={28}
            className="size-7 object-contain"
            priority
          />
        </span>
        {expanded && (
          <span className="truncate text-lg font-semibold tracking-tight text-primary">
            Pak Rights
          </span>
        )}
      </div>

      <div className="px-2 pb-3">
        <Button
          type="button"
          variant="outline"
          className={`w-full ${expanded ? 'justify-start' : ''}`}
          aria-label="Start a new chat"
          title="Start a new chat"
          onClick={onNewChat}
        >
          <Plus />
          {expanded && <span>New chat</span>}
        </Button>
      </div>

      {error && (
        <p
          className={`px-3 pb-3 text-xs text-destructive ${expanded ? '' : 'text-center'}`}
          role="alert"
          aria-label={expanded ? undefined : error}
          title={expanded ? undefined : error}
        >
          {expanded ? error : '!'}
        </p>
      )}

      <nav aria-label="Saved conversations" className="min-h-0 flex-1 overflow-y-auto px-2">
        {expanded && conversations.length === 0 && (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            Your conversations will appear here.
          </p>
        )}
        <ul className="space-y-1">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Button
                type="button"
                variant={activeConversationId === conversation.id ? 'secondary' : 'ghost'}
                className={`w-full overflow-hidden ${
                  expanded ? 'justify-start text-left' : ''
                }`}
                aria-label={conversation.title}
                aria-current={activeConversationId === conversation.id ? 'page' : undefined}
                title={conversation.title}
                onClick={() => onSelect(conversation.id)}
              >
                <MessageSquare />
                {expanded && (
                  <span className="truncate">{conversation.title}</span>
                )}
              </Button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t p-3">
        <Button
          type="button"
          variant="ghost"
          className={`w-full ${expanded ? 'justify-start' : ''}`}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={expanded}
          onClick={onToggle}
        >
          {expanded ? <PanelLeftClose /> : <PanelLeftOpen />}
          {expanded && <span>Collapse sidebar</span>}
        </Button>
      </div>
    </aside>
  );
}
