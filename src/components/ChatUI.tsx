"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat, type UIMessage } from "@ai-sdk/react";
import { TextStreamChatTransport } from "ai";

function getMessageText(message: UIMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export function ChatUI() {
  const [input, setInput] = useState("");
  const [lastUserMessage, setLastUserMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const transport = useMemo(
    () => new TextStreamChatTransport({ api: "/api/ask" }),
    []
  );
  const { messages, sendMessage, status, error } = useChat({
    transport,
  });
  const isLoading = status === "submitted" || status === "streaming";

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, error]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();

    if (!text || isLoading) {
      return;
    }

    setLastUserMessage(text);
    setInput("");
    await sendMessage({ text });
  }

  async function handleRetry() {
    if (!lastUserMessage || isLoading) return;
    await sendMessage({ text: lastUserMessage });
  }

  // Parse the error to show a friendly message
  function getErrorDisplay() {
    if (!error) return null;

    const msg = error.message || "";
    const isOverloaded =
      msg.includes("high demand") ||
      msg.includes("503") ||
      msg.includes("UNAVAILABLE") ||
      msg.includes("overloaded") ||
      msg.includes("MODEL_OVERLOADED");

    if (isOverloaded) {
      return {
        title: "⚡ Model Temporarily Busy",
        message:
          "The AI model is experiencing high demand right now. This is usually temporary — please try again in a few seconds.",
        canRetry: true,
      };
    }

    return {
      title: "Something went wrong",
      message: msg || "An unexpected error occurred. Please try again.",
      canRetry: true,
    };
  }

  const errorDisplay = getErrorDisplay();

  return (
    <div className="flex flex-col h-[80vh] w-full max-w-3xl mx-auto border rounded-xl overflow-hidden bg-card shadow-lg">
      
      {/* Chat Messages Area */}
      <div className="flex-1 p-6 overflow-y-auto space-y-6">
        {messages.length === 0 ? (
          <div className="text-center mt-20 text-muted-foreground">
            <p className="text-xl font-medium mb-2">Welcome to Vakil AI</p>
            <p className="text-sm">Ask any question about Indian Law, IPC, CrPC, etc.</p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${
                m.role === 'user' 
                  ? 'bg-primary text-primary-foreground rounded-br-sm' 
                  : 'bg-muted rounded-bl-sm'
              }`}>
                <p className="whitespace-pre-wrap leading-relaxed">{getMessageText(m)}</p>
              </div>
            </div>
          ))
        )}

        {/* Error Display */}
        {errorDisplay && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-sm">
            <p className="font-semibold text-destructive mb-1">
              {errorDisplay.title}
            </p>
            <p className="text-destructive/80 mb-3">{errorDisplay.message}</p>
            {errorDisplay.canRetry && lastUserMessage && (
              <button
                onClick={handleRetry}
                disabled={isLoading}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors disabled:opacity-50"
              >
                ↻ Try Again
              </button>
            )}
          </div>
        )}
        
        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-muted max-w-[85%] rounded-2xl rounded-bl-sm p-4 shadow-sm animate-pulse flex space-x-2 items-center">
                <div className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                <span className="ml-2 text-sm text-muted-foreground">Analyzing legal texts...</span>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t bg-muted/30 flex gap-3">
        <input 
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="e.g. 'What is the punishment for cheating under IPC?'" 
          className="flex-1 p-4 border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
        />
        <button 
          type="submit" 
          disabled={isLoading || !input.trim()}
          className="bg-primary text-primary-foreground px-8 py-4 rounded-xl font-medium shadow-sm hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
