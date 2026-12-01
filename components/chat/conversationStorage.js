export const CONVERSATIONS_STORAGE_KEY = 'pak-rights:conversations';

export function readSavedConversations() {
  const storedValue = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
  if (!storedValue) {
    return [];
  }

  let conversations;
  try {
    conversations = JSON.parse(storedValue);
  } catch {
    throw new Error('Saved conversation data is not valid JSON.');
  }

  if (
    !Array.isArray(conversations) ||
    !conversations.every(
      (conversation) =>
        conversation &&
        typeof conversation.id === 'string' &&
        conversation.id.trim() &&
        typeof conversation.title === 'string' &&
        conversation.title.trim()
    )
  ) {
    throw new Error('Saved conversation data has an invalid format.');
  }

  return conversations;
}
