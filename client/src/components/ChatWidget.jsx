import { useState, useRef, useEffect } from 'react';
import api from '../api';
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';

export default function ChatWidget({ sessionId, formType, showChat, setShowChat }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Namaste! ðŸ™ Main aapki madad ke liye hoon. Form ke baare mein koi bhi sawaal puchho!'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const suggestions = [
    'Ye form kahan submit hoga?',
    'Kya documents chahiye?',
    'Agar address change ho gaya toh?',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    if (!text.trim() || isLoading) return;

    const userMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await api.post('/api/chat', {
        sessionId,
        question: text,
        formType
      });
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.answer }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Maaf kijiye, abhi jawab nahi mil paya. Thodi der mein dobara try karein. ðŸ™'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      {!showChat && (
        <button
          onClick={() => setShowChat(true)}
          className="fixed bottom-20 right-4 w-14 h-14 bg-gradient-to-br from-saffron-500 to-saffron-600 rounded-full shadow-lg shadow-saffron-500/40 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform z-50"
        >
          <MessageCircle className="w-6 h-6 text-white" />
        </button>
      )}

      {showChat && (
        <div className="fixed bottom-0 left-0 right-0 z-50 sm:left-auto sm:right-4 sm:bottom-4 sm:w-96">
          <div className="bg-navy-900 border border-white/10 sm:rounded-2xl shadow-2xl flex flex-col h-[70vh] sm:h-[500px]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-saffron-600/10 sm:rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-saffron-400" />
                <span className="text-white font-semibold text-sm">Sahayak Chat</span>
              </div>
              <button
                onClick={() => setShowChat(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4 text-white/50" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 bg-saffron-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-saffron-400" />
                    </div>
                  )}
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                    msg.role === 'user'
                      ? 'bg-saffron-600 text-white rounded-br-md'
                      : 'bg-white/10 text-white/80 rounded-bl-md'
                  }`}>
                    {msg.content}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-7 h-7 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-white/50" />
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 bg-saffron-500/20 rounded-lg flex items-center justify-center">
                    <Bot className="w-4 h-4 text-saffron-400" />
                  </div>
                  <div className="bg-white/10 rounded-2xl px-4 py-3 rounded-bl-md">
                    <div className="flex gap-1">
                      {[0,1,2].map(i => (
                        <div key={i} className="w-2 h-2 bg-saffron-400 rounded-full animate-gentle-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {messages.length <= 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(s)}
                    className="text-xs bg-white/10 text-white/60 px-3 py-1.5 rounded-full hover:bg-white/15 hover:text-white/80 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div className="p-3 border-t border-white/10">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Apna sawaal likhein..."
                  className="flex-1 bg-white/10 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-saffron-500/50 text-sm"
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || isLoading}
                  className="w-11 h-11 bg-saffron-500 rounded-xl flex items-center justify-center hover:bg-saffron-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

