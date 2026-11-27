import React, { useRef, useState } from 'react';
import {
  Bot,
  Calculator,
  CheckCircle2,
  Cpu,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { runAIAnalystQuery } from '../lib/aiAnalyst';
import { AIMessage } from '../types/growth';

const SUGGESTED_PROMPTS = [
  'Which campaign has the lowest cost per attendee?',
  'Why is Paid Instagram Reels underperforming?',
  'Where is the biggest funnel drop-off?',
  'What happens if I increase the ambassador budget by ₹20,000?',
  'Compare paid social with campus ambassadors.',
  'Give me the three highest-impact actions for today.',
  'What are our overdue tasks?',
  'How many registrations are we getting per ₹1,000 spent?',
  'Create tasks for these recommendations.',
  'What is our projected attendance vs target?',
];

export const AIAnalystPage: React.FC = () => {
  const {
    campaigns,
    overview,
    segments,
    strategies,
    experiments,
    tasks,
    targets,
    dailySeries,
    aiMessages,
    appendAiMessage,
    clearAiMessages,
    applyAIProposal,
    dismissAIProposal,
    aiContextCampaignId,
    setAiContextCampaignId,
    geminiApiKey,
  } = useGrowth();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedCalcIds, setExpandedCalcIds] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const contextCampaign = campaigns.find((c) => c.id === aiContextCampaignId);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: AIMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      content: trimmed,
      contextCampaignId: aiContextCampaignId || undefined,
    };
    appendAiMessage(userMsg);
    setInput('');
    setLoading(true);

    try {
      const res = await runAIAnalystQuery({
        query: trimmed,
        campaigns,
        overview,
        segments,
        strategies,
        experiments,
        tasks,
        targets,
        dailySeries,
        history: aiMessages,
        contextCampaignId: aiContextCampaignId,
        geminiApiKey,
      });

      const assistantMsg: AIMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        content: res.structured.answer,
        structured: res.structured,
        proposals: res.proposals,
        mode: res.mode,
      };
      appendAiMessage(assistantMsg);
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7.5rem)] bg-white border border-neutral-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2 bg-neutral-50/70">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-neutral-950 text-[#E62B1E] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-neutral-950">Embedded AI Growth Analyst</h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-neutral-200/80 text-neutral-800">
                <Cpu className="w-3 h-3" />
                {geminiApiKey ? 'Gemini API + Local Fallback' : 'Local Analytics Engine (Live Data)'}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500">
              Answers strictly from live campaigns, funnel, budgets, tasks, and experiments. Proposes actions with confirmation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {contextCampaign && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-xs text-[#E62B1E]">
              Context: <strong>{contextCampaign.name}</strong>
              <button onClick={() => setAiContextCampaignId(null)} className="hover:text-indigo-900">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {aiMessages.length > 0 && (
            <button
              onClick={clearAiMessages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 bg-white text-xs text-neutral-600 hover:bg-neutral-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {aiMessages.length === 0 ? (
          <div className="max-w-3xl mx-auto py-6 space-y-5">
            <div className="text-center space-y-1.5">
              <Bot className="w-9 h-9 text-[#E62B1E] mx-auto" />
              <h3 className="text-sm font-semibold text-neutral-950">Ask RISA GrowthOS Anything About Your Funnel</h3>
              <p className="text-xs text-neutral-500">
                Try a diagnostic question, a budget simulation, or ask for today's top actions. Changes you approve persist immediately.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendQuery(p)}
                  className="text-left p-2.5 rounded-lg border border-neutral-200 hover:border-red-300 hover:bg-red-50/40 text-xs text-neutral-800 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          aiMessages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'user' ? (
                <div className="max-w-xl bg-neutral-950 text-white rounded-xl px-3.5 py-2.5 text-xs">
                  <div>{msg.content}</div>
                  <div className="text-[10px] text-neutral-400 mt-1 text-right">{msg.timestamp}</div>
                </div>
              ) : (
                <div className="max-w-3xl w-full bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-neutral-500">
                    <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#E62B1E]" />
                      AI Growth Analyst
                    </span>
                    <div className="flex items-center gap-2">
                      {msg.structured?.dataClassification && (
                        <span className="px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-[10px]">
                          {msg.structured.dataClassification}
                        </span>
                      )}
                      <span>{msg.timestamp}</span>
                    </div>
                  </div>

                  {msg.structured ? (
                    <div className="space-y-2.5">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E62B1E] mb-0.5">Answer</div>
                        <p className="text-neutral-950 font-medium leading-relaxed">{msg.structured.answer}</p>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">Evidence</div>
                        <ul className="space-y-1 bg-white border border-neutral-200 rounded-lg p-2.5">
                          {msg.structured.evidence.map((ev, i) => (
                            <li key={i} className="text-neutral-800 flex items-start gap-1.5">
                              <span className="text-[#E62B1E] font-bold">•</span>
                              <span>{ev}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="bg-white border border-neutral-200 rounded-lg p-2.5">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-0.5">Diagnosis</div>
                          <p className="text-neutral-800">{msg.structured.diagnosis}</p>
                        </div>
                        <div className="bg-white border border-neutral-200 rounded-lg p-2.5">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-0.5">Recommendation</div>
                          <p className="text-neutral-900 font-medium">{msg.structured.recommendation}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                        <span className="text-emerald-700">
                          <strong>Expected Impact:</strong> {msg.structured.expectedImpact}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-neutral-200 text-neutral-800">
                          Confidence: <strong>{msg.structured.confidence}</strong>
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-neutral-900">{msg.content}</p>
                  )}

                  {/* Action Proposals */}
                  {msg.proposals && msg.proposals.length > 0 && (
                    <div className="pt-2 border-t border-neutral-200 space-y-2">
                      {msg.proposals.map((prop) => (
                        <div key={prop.id} className="bg-white border border-red-200 rounded-lg p-3 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="font-semibold text-neutral-950">{prop.title}</div>
                              <div className="text-neutral-600 mt-0.5">{prop.description}</div>
                            </div>
                            {prop.status === 'applied' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Applied
                              </span>
                            ) : prop.status === 'dismissed' ? (
                              <span className="text-neutral-400 italic">Dismissed</span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => applyAIProposal(prop, msg.id)}
                                  className="px-2.5 py-1.5 rounded-md bg-[#E62B1E] text-white font-medium hover:bg-[#c81e12]"
                                >
                                  Apply Recommendation
                                </button>
                                <button
                                  onClick={() =>
                                    setExpandedCalcIds((prev) => ({ ...prev, [prop.id]: !prev[prop.id] }))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 text-neutral-800 hover:bg-neutral-50"
                                >
                                  <Calculator className="w-3 h-3" />
                                  View Calculation
                                </button>
                                <button
                                  onClick={() => dismissAIProposal(prop.id, msg.id)}
                                  className="px-2 py-1.5 rounded-md text-neutral-500 hover:bg-neutral-100"
                                >
                                  Dismiss
                                </button>
                              </div>
                            )}
                          </div>
                          {expandedCalcIds[prop.id] && (
                            <div className="p-2 rounded bg-neutral-50 border border-neutral-200 font-mono text-[11px] text-neutral-800">
                              {prop.calculationSummary}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        {loading && (
          <div className="text-xs text-neutral-500 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-[#E62B1E]" />
            Analyzing live dataset...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery(input);
        }}
        className="p-3 border-t border-neutral-200 bg-white flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question, simulate a budget change, or request follow-up tasks..."
          className="flex-1 px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E62B1E]/20 focus:border-[#E62B1E]"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E62B1E] text-white text-xs font-medium hover:bg-[#c81e12] disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Ask
        </button>
      </form>
    </div>
  );
};
