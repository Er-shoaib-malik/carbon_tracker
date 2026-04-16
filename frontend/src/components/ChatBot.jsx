import React, { useState, useRef, useEffect } from 'react';
import { chatbotAPI } from '../utils/api';
import toast from 'react-hot-toast';

const MessageBubble = ({ msg }) => {
  const isBot = msg.role === 'assistant';
  return (
    <div style={{
      display: 'flex',
      justifyContent: isBot ? 'flex-start' : 'flex-end',
      marginBottom: '12px',
      animation: 'fadeInUp 0.3s ease',
    }}>
      {isBot && (
        <div style={{
          width: '28px', height: '28px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #10b981, #059669)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.8rem', marginRight: '8px', flexShrink: 0, alignSelf: 'flex-end',
        }}>🌿</div>
      )}
      <div style={{
        maxWidth: '78%',
        padding: '10px 14px',
        borderRadius: isBot ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
        background: isBot
          ? 'rgba(16,185,129,0.08)'
          : 'linear-gradient(135deg, #10b981, #059669)',
        border: isBot ? '1px solid rgba(16,185,129,0.2)' : 'none',
        color: isBot ? 'var(--text-primary)' : '#040d1a',
        fontSize: '0.88rem',
        lineHeight: 1.6,
        wordBreak: 'break-word',
        whiteSpace: 'pre-wrap',
      }}>
        {msg.content}
      </div>
    </div>
  );
};

const TypingIndicator = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
    <div style={{
      width: '28px', height: '28px', borderRadius: '50%',
      background: 'linear-gradient(135deg, #10b981, #059669)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem',
    }}>🌿</div>
    <div style={{
      padding: '10px 16px',
      background: 'rgba(16,185,129,0.08)',
      border: '1px solid rgba(16,185,129,0.2)',
      borderRadius: '4px 16px 16px 16px',
      display: 'flex', gap: '4px', alignItems: 'center',
    }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: '6px', height: '6px', borderRadius: '50%',
          background: 'var(--accent-green)',
          animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
    <style>{`
      @keyframes bounce {
        0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
        40% { transform: translateY(-6px); opacity: 1; }
      }
    `}</style>
  </div>
);

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm EcoMind 🌿, your AI carbon footprint assistant. I can help you understand your emissions, suggest eco-friendly alternatives, and answer any sustainability questions. How can I help you today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    chatbotAPI.getSuggestions()
      .then(res => setSuggestions(res.data.data.slice(0, 4)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 300);
  }, [open]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;

    setInput('');
    setShowSuggestions(false);
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    const history = messages.map(m => ({ role: m.role, content: m.content }));

    try {
      const res = await chatbotAPI.sendMessage({
        message: msg,
        conversationHistory: history,
      });
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.data.message }]);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Sorry, I encountered an error. Please try again.';
      toast.error(errorMsg);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please check your Gemini API key configuration and try again. 🔧",
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: "Chat cleared! How can I help you with your carbon footprint today? 🌱",
    }]);
    setShowSuggestions(true);
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(!open)}
        style={{
          position: 'fixed', bottom: '28px', right: '28px',
          width: '56px', height: '56px',
          background: 'linear-gradient(135deg, #10b981, #059669)',
          border: 'none', borderRadius: '50%',
          cursor: 'pointer', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.4rem',
          boxShadow: '0 4px 24px rgba(16,185,129,0.4)',
          transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
          transform: open ? 'scale(0.9) rotate(10deg)' : 'scale(1)',
          animation: 'pulse-glow 3s ease-in-out infinite',
        }}
        title="Chat with EcoMind AI"
      >
        {open ? '✕' : '🌿'}
      </button>

      {/* Chat window */}
      <div style={{
        position: 'fixed', bottom: '96px', right: '28px',
        width: '380px',
        height: open ? '560px' : '0px',
        opacity: open ? 1 : 0,
        pointerEvents: open ? 'all' : 'none',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-bright)',
        borderRadius: '20px',
        boxShadow: 'var(--shadow-lg), var(--shadow-glow)',
        display: 'flex', flexDirection: 'column',
        transition: 'all 0.35s cubic-bezier(0.4,0,0.2,1)',
        transformOrigin: 'bottom right',
        transform: open ? 'scale(1)' : 'scale(0.9)',
        zIndex: 999,
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
          background: 'linear-gradient(135deg, rgba(16,185,129,0.1), transparent)',
          display: 'flex', alignItems: 'center', gap: '12px',
        }}>
          <div style={{
            width: '38px', height: '38px',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.1rem',
            boxShadow: '0 2px 12px rgba(16,185,129,0.3)',
          }}>🌿</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>EcoMind AI</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-green)', display: 'inline-block' }} />
              Powered by Gemini
            </div>
          </div>
          <button
            onClick={clearChat}
            title="Clear chat"
            style={{
              background: 'transparent', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', fontSize: '0.8rem', padding: '4px 8px',
              borderRadius: '6px', transition: 'color 0.2s',
              fontFamily: 'var(--font-body)',
            }}
          >Clear</button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', scrollbarWidth: 'thin' }}>
          {messages.map((msg, i) => <MessageBubble key={i} msg={msg} />)}
          {loading && <TypingIndicator />}

          {/* Suggestions */}
          {showSuggestions && suggestions.length > 0 && messages.length <= 1 && (
            <div style={{ marginTop: '12px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Suggested Questions</div>
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '8px 12px', marginBottom: '6px',
                    background: 'rgba(16,185,129,0.05)',
                    border: '1px solid rgba(16,185,129,0.15)',
                    borderRadius: '10px',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer', fontSize: '0.82rem',
                    transition: 'all 0.2s ease',
                    fontFamily: 'var(--font-body)',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(16,185,129,0.12)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(16,185,129,0.05)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                >{s}</button>
              ))}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
          <div style={{
            display: 'flex', gap: '8px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '4px 4px 4px 14px',
            transition: 'border-color 0.2s',
          }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your carbon footprint..."
              rows={1}
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'none',
                fontFamily: 'var(--font-body)', padding: '8px 0', lineHeight: 1.5,
                maxHeight: '80px', overflowY: 'auto',
              }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              style={{
                width: '36px', height: '36px', flexShrink: 0, alignSelf: 'flex-end',
                background: (loading || !input.trim()) ? 'rgba(16,185,129,0.2)' : 'var(--accent-green)',
                border: 'none', borderRadius: '8px',
                cursor: (loading || !input.trim()) ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1rem', transition: 'all 0.2s ease',
                color: '#040d1a',
              }}
            >↑</button>
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '6px' }}>
            Enter to send · Shift+Enter for new line
          </div>
        </div>
      </div>
    </>
  );
}
