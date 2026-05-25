import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, MessageSquare } from 'lucide-react';

export default function DocumentChat({ documentText, messages, setMessages, activeFile }) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll chat to the bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;

    const userMessage = { role: 'user', content: input.trim() };
    const currentInput = input;
    setInput('');
    setIsSending(true);

    // Append user message immediately
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentText: documentText,
          messages: updatedMessages, // Send full history
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to connect to the assistant.');
      }

      const data = await response.json();
      setMessages([...updatedMessages, { role: 'assistant', content: data.reply }]);
    } catch (error) {
      console.error('Q&A Error:', error);
      setMessages([
        ...updatedMessages,
        {
          role: 'assistant',
          content: `⚠️ Error: ${error.message || 'Could not communicate with Groq AI. Please check that the backend is running.'}`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="chat-pane">
      <div className="chat-header">
        <MessageSquare size={18} className="section-header-icon" />
        <h3 className="chat-header-title">Document Chat</h3>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-welcome">
            <Bot size={40} className="chat-welcome-icon" />
            <h4>Ask anything about this document</h4>
            <p style={{ marginTop: '8px' }}>
              Query key findings, methodology, conclusions, or specific details. The AI reads your document directly.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`message ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className="message-bubble">
                {msg.content.split('\n').map((line, lineIdx) => {
                  const trimmedLine = line.trim();
                  
                  // Simple markdown bullet points parsing in chat
                  if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
                    return (
                      <ul key={lineIdx} style={{ margin: '4px 0 4px 16px' }}>
                        <li>{trimmedLine.substring(2)}</li>
                      </ul>
                    );
                  }
                  
                  return <p key={lineIdx}>{line}</p>;
                })}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="message assistant">
            <div className="message-avatar">
              <Bot size={14} />
            </div>
            <div className="message-bubble" style={{ display: 'flex', alignItems: 'center' }}>
              <div className="typing-indicator">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <form onSubmit={handleSubmit} className="chat-input-form">
          <input
            type="text"
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about "${activeFile}"...`}
            disabled={isSending}
          />
          <button
            type="submit"
            className="chat-submit-btn"
            disabled={!input.trim() || isSending}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
