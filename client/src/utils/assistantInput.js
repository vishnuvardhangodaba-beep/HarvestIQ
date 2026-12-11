export function normalizeAssistantQuestion(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function assistantHistoryForRequest(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((message) => ['user', 'assistant'].includes(message?.role) && typeof message.content === 'string' && message.content.trim())
    .slice(-12)
    .map(({ role, content }) => ({ role, content: content.slice(0, 3000) }));
}

export function assistantErrorMessage(requestError) {
  return requestError?.response?.data?.message
    || requestError?.response?.data?.detail
    || (requestError?.code === 'ECONNABORTED'
      ? 'The assistant request timed out. Check that Ollama is running and try again.'
      : 'The assistant could not reach its data or AI service. Your question remains in this session.');
}

export function shouldSubmitAssistantQuestion(event) {
  return event?.key === 'Enter' && !event.shiftKey && !event.isComposing;
}
