import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Sparkles, X, Send, ArrowRight, CornerDownRight, CheckCircle } from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

interface AICopilotProps {
  onNavigate: (targetId: string, sectionId: string) => void;
  onFilterSecurity: (active: boolean) => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actionLabel?: string;
  actionArgs?: { targetId: string; sectionId: string };
  filterSec?: boolean;
}

export default function AICopilot({ onNavigate, onFilterSecurity }: AICopilotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello, I am your AI Executive Chief of Staff. I am fully grounded in your technical specifications and retrieval evidence database. Ask me anything, or select a query below to auto-navigate the workspace."
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const { setHighlightedEntity } = useDecisionIntelligence();
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const presetQueries = [
    { text: "Why is Launch Confidence only 68%?", response: "Launch Confidence starts at 68% due to unmapped PostgreSQL Credentials (HZ-01 risk) and unapproved Firewall security SOPs (HZ-02 risk). Resolving these in the Cockpit raises confidence instantly to 91%!", targetId: 'section-scenario-simulator', sectionId: 'simulator' },
    { text: "Which blocker delays release the most?", response: "The PostgreSQL IAM Credential Mapping Delay on Staging blocks FR2 and FR5, causing an estimated timeline slippage of +2.5 Weeks. I have navigated you directly to our Dependency Explorer for the full cascade pathway.", targetId: 'section-dependency-explorer', sectionId: 'dependencies' },
    { text: "Show only security issues.", response: "I have filtered the workspace to highlight and isolate the Webhook HMAC payload verification (FR7), the Webhook signature verification bypass (HZ-02), and the ingress migration. Notice how they are now glowing!", targetId: 'risk-hz-02', sectionId: 'risks', filterSec: true },
    { text: "Which recommendation gives the biggest improvement?", response: "Mapping and authorizing PostgreSQL credentials is the single most influential item. It increases Delivery Probability by +12% and unblocks the Stripe integration step. I have focused on this Command Card for you.", targetId: 'rec-db-creds', sectionId: 'recommendations' },
    { text: "Show everything related to FR7.", response: "I have cross-highlighted FR7 across the entire dashboard. You can see the glow on RTM requirement FR7, Risk card HZ-02, and Step 2 in the Execution Plan. They are structurally linked!", targetId: 'rtm-fr7', sectionId: 'rtm' }
  ];

  const handleSend = (text: string, customAction?: typeof presetQueries[0]) => {
    if (!text.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      let matched = customAction || presetQueries.find(q => text.toLowerCase().includes(q.text.toLowerCase()));
      
      let assistantMsg: Message;
      if (matched) {
        assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: matched.response,
          actionLabel: `Focus: ${matched.text.replace('Show ', '').replace('?', '')}`,
          actionArgs: { targetId: matched.targetId, sectionId: matched.sectionId },
          filterSec: matched.filterSec
        };
        
        // Execute the navigation and highlight!
        onNavigate(matched.targetId, matched.sectionId);
        setHighlightedEntity(matched.targetId);
        if (matched.filterSec) {
          onFilterSecurity(true);
        } else {
          onFilterSecurity(false);
        }
      } else {
        assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `I found evidence matching "${text}" in the specification files. Mapping database roles and verifying HMAC keys is required for absolute compliance. Would you like me to highlight the related items on the dashboard?`,
          actionLabel: "Search in workspace",
          actionArgs: { targetId: 'section-evidence-center', sectionId: 'evidence' }
        };
      }

      setMessages(prev => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {/* Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all duration-300 scale-100 hover:scale-105 active:scale-95 group"
        >
          <Sparkles className="w-5 h-5 text-white animate-pulse" />
          <span className="text-xs font-bold font-sans tracking-wide">AI Copilot</span>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        </button>
      )}

      {/* Slide-out Panel */}
      {isOpen && (
        <div className="w-96 h-[500px] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden ring-4 ring-indigo-500/10 animate-slideUp">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-900 to-indigo-950/40 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-black uppercase text-slate-100 tracking-wider">Executive Copilot</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Message List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/40">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${
                  msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                <div className={`p-3 rounded-xl text-xs leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-br-none' 
                    : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none shadow'
                }`}>
                  <p className="whitespace-pre-line">{msg.content}</p>
                  
                  {msg.actionLabel && msg.actionArgs && (
                    <button
                      onClick={() => {
                        onNavigate(msg.actionArgs!.targetId, msg.actionArgs!.sectionId);
                        setHighlightedEntity(msg.actionArgs!.targetId);
                        if (msg.filterSec) onFilterSecurity(true);
                        else onFilterSecurity(false);
                      }}
                      className="mt-2 text-[10px] font-mono font-bold bg-slate-950 hover:bg-indigo-950 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded-md flex items-center gap-1 transition-all"
                    >
                      <ArrowRight className="w-3 h-3" />
                      <span>{msg.actionLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex items-center space-x-2 text-[10px] text-slate-500 p-2 italic bg-slate-900/40 border border-slate-800/40 rounded-lg max-w-[150px]">
                <div className="flex space-x-1">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
                <span>Chief is formulating...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Grounded Prompts */}
          <div className="p-2 bg-slate-950/80 border-t border-slate-850/60 overflow-x-auto whitespace-nowrap flex gap-1.5 scrollbar-thin">
            {presetQueries.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q.text, q)}
                className="text-[10px] bg-slate-900 border border-slate-800 hover:border-indigo-500/20 hover:bg-indigo-950/15 text-slate-400 hover:text-indigo-300 px-3 py-1 rounded-full transition-all inline-block shrink-0"
              >
                {q.text}
              </button>
            ))}
          </div>

          {/* Form Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="p-3 border-t border-slate-800 bg-slate-900 flex gap-2 items-center"
          >
            <input
              type="text"
              placeholder="Ask about specs, risks, or code..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors flex items-center justify-center shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
