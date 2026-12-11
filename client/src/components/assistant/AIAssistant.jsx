import { useEffect, useRef, useState } from 'react';
import api from '../../services/api.js';
import { assistantErrorMessage, assistantHistoryForRequest, normalizeAssistantQuestion, shouldSubmitAssistantQuestion } from '../../utils/assistantInput.js';
import './AIAssistant.css';

const configuredChatTimeout = Number(import.meta.env.VITE_AI_CHAT_TIMEOUT_MS || 140000);
const AI_CHAT_TIMEOUT_MS = Number.isFinite(configuredChatTimeout) && configuredChatTimeout > 0 ? configuredChatTimeout : 140000;

const quickQuestions = [
  'Why is my crop spoiling?',
  'Are my latest storage conditions suitable?',
  'Explain my latest spoilage assessment.',
  'Explain the tomato market forecast.',
  'Will rainfall affect irrigation this week?',
  'What actions should I take to reduce losses?',
];

function loadSession(key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || '[]');
    return Array.isArray(saved) ? saved.filter((item) => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string').slice(-40) : [];
  } catch { return []; }
}

export default function AIAssistant({ sessionKey }) {
  const [messages, setMessages] = useState(() => loadSession(sessionKey));
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    try { sessionStorage.setItem(sessionKey, JSON.stringify(messages.slice(-40))); } catch { /* Session history remains in component state if storage is blocked. */ }
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sessionKey]);

  async function send(value = question) {
    const text = normalizeAssistantQuestion(value);
    if (!text || busy) return;
    const previous = messages;
    const userMessage = { role: 'user', content: text };
    setMessages([...previous, userMessage]);
    setQuestion('');
    setBusy(true);
    setError('');
    try {
      const response = await api.post('/ai/chat', {
        question: text,
        history: assistantHistoryForRequest(previous),
      }, { timeout: AI_CHAT_TIMEOUT_MS });
      setMessages([...previous, userMessage, {
        role: 'assistant',
        content: response.data.answer,
        provider: response.data.provider,
        model: response.data.model || null,
        disclaimer: response.data.disclaimer || '',
        evidence: response.data.evidence || null,
      }]);
    } catch (requestError) {
      setError(assistantErrorMessage(requestError));
    } finally { setBusy(false); }
  }

  function clearChat() {
    setMessages([]);
    setQuestion('');
    setError('');
    try { sessionStorage.removeItem(sessionKey); } catch { /* State is still cleared for this view. */ }
  }

  return <section className="ai-assistant" aria-labelledby="ai-assistant-title">
    <header className="assistant-heading">
      <div><span className="eyebrow">HARVESTIQ DATA ASSISTANT</span><h2 id="ai-assistant-title">Ask about your crops and records</h2><p>Answers use saved HarvestIQ records. Suggestions are identified separately from measurements.</p></div>
      <button type="button" className="outline-button" onClick={clearChat} disabled={busy || !messages.length}>Clear this session</button>
    </header>
    <div className="assistant-trust-note"><b>Data access:</b> crops, batches, recent storage observations, loss assessments, saved market prices, the tomato forecast, and the latest retrieved Open-Meteo location forecast. Weather is model forecast data, not a field sensor reading. API credentials stay on the FastAPI server.</div>
    {error && <div className="alert error" role="alert">{error}</div>}
    <div className="assistant-thread" aria-live="polite" aria-label="Chat history">
      {!messages.length && <div className="assistant-welcome"><span>✳</span><h3>What would you like to understand?</h3><p>Choose a question or ask about your saved HarvestIQ data.</p><div className="assistant-prompts">{quickQuestions.map((prompt) => <button type="button" key={prompt} disabled={busy} onClick={() => send(prompt)}>{prompt}</button>)}</div></div>}
      {messages.map((message, index) => <article className={`assistant-message ${message.role}`} key={`${index}-${message.role}`}>
        <div className="assistant-message-label">{message.role === 'user' ? 'You' : <><span>{message.provider === 'ollama' ? 'AI-generated suggestions · local Ollama' : message.provider === 'openai' ? 'AI-generated suggestions · OpenAI' : 'Data-only fallback'}</span>{message.model && <small>{message.model}</small>}</>}</div>
        <p>{message.content}</p>
        {message.role === 'assistant' && message.evidence && <details className="assistant-evidence"><summary>HarvestIQ records used</summary><div>{Object.entries(message.evidence.recordCounts || {}).map(([name, count]) => <span key={name}>{name.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}: {count}</span>)}</div><small>Tomato forecast: {message.evidence.tomatoForecastStatus}. Location weather forecast: {message.evidence.weatherForecastStatus || 'unavailable'} (external model data, not a farm sensor). Latest storage record: {message.evidence.latestStorageObservation ? new Date(message.evidence.latestStorageObservation).toLocaleString() : 'none'}.</small></details>}
        {message.role === 'assistant' && message.disclaimer && <small className="assistant-disclaimer">{message.disclaimer}</small>}
      </article>)}
      {busy && <div className="assistant-loading" role="status"><span className="assistant-spinner"/>Checking saved records and preparing a response…</div>}
      <div ref={endRef}/>
    </div>
    <div className="assistant-prompts assistant-prompts-compact">{quickQuestions.map((prompt) => <button type="button" key={prompt} disabled={busy} onClick={() => send(prompt)}>{prompt}</button>)}</div>
    <form className="assistant-compose" onSubmit={(event) => { event.preventDefault(); void send(); }}>
      <label className="assistant-compose-label" htmlFor="assistant-question">Your message</label>
      <textarea id="assistant-question" maxLength={2000} rows={3} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (shouldSubmitAssistantQuestion({ key: event.key, shiftKey: event.shiftKey, isComposing: event.nativeEvent.isComposing })) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Ask about storage, spoilage, losses, or market prices…" />
      <button className="button" type="submit" disabled={busy || !question.trim()}>{busy ? 'Working…' : 'Send'}</button>
    </form>
    <p className="assistant-safety">Assistant suggestions do not replace verified measurements or professional agricultural guidance. Missing data is reported as missing.</p>
  </section>;
}
