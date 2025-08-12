import React, { useState } from 'react';
import FileExplorer from './FileExplorer';
import CodeEditor from '../code/CodeEditor';
import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';

interface LearningDashboardProps {
  projectId: string;
  files: { path: string; content: string }[];
}

export default function LearningDashboard({ projectId, files }: LearningDashboardProps) {
  const [selectedFile, setSelectedFile] = useState<string>(files.length > 0 ? files[0].path : '');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    { role: 'assistant', content: 'Hello! I\'m your AI coding assistant. How can I help you understand this project?' }
  ]);
  const [userMessage, setUserMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFileSelect = (filePath: string) => {
    setSelectedFile(filePath);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userMessage.trim()) return;
    
    const newMessage = { role: 'user' as const, content: userMessage };
    setChatMessages(prev => [...prev, newMessage]);
    setUserMessage('');
    setIsLoading(true);
    
    try {
      // In a real app, you would send the message to your backend
      // For now, we'll use the Gemini API directly
      const response = await fetch('/api/explain-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          code: userMessage,
          projectId: projectId
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to get response');
      }
      
      const data = await response.json();
      setChatMessages(prev => [...prev, { role: 'assistant', content: data.explanation }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error processing your request.' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-grow flex overflow-hidden">
        {/* File Explorer - 1/4 width on larger screens */}
        <div className="w-full md:w-1/4 h-full overflow-hidden">
          <FileExplorer 
            files={files} 
            onFileSelect={handleFileSelect} 
            selectedFile={selectedFile} 
          />
        </div>
        
        {/* Code Editor - 3/4 width on larger screens */}
        <div className="hidden md:block md:w-3/4 h-full overflow-hidden">
          <CodeEditor 
            files={files} 
            currentFile={selectedFile} 
            onFileChange={setSelectedFile} 
          />
        </div>
      </div>
      
      {/* Mobile view for code editor */}
      <div className="md:hidden w-full h-[60vh] overflow-hidden mt-4">
        <CodeEditor 
          files={files} 
          currentFile={selectedFile} 
          onFileChange={setSelectedFile} 
        />
      </div>
      
      {/* Chat button */}
      <div className="fixed bottom-6 right-6 z-10">
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full p-3 shadow-lg"
        >
          <ChatBubbleLeftRightIcon className="h-6 w-6" />
        </button>
      </div>
      
      {/* Chat panel */}
      {isChatOpen && (
        <div className="fixed bottom-20 right-6 w-80 md:w-96 h-96 bg-white dark:bg-gray-800 rounded-lg shadow-xl z-10 flex flex-col border border-gray-200 dark:border-gray-700">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">AI Assistant</h3>
            <button 
              onClick={() => setIsChatOpen(false)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="flex-grow overflow-y-auto p-4 space-y-4">
            {chatMessages.map((message, index) => (
              <div 
                key={index} 
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    message.role === 'user' 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                  }`}
                >
                  <p className="text-sm">{message.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex space-x-2">
              <input
                type="text"
                value={userMessage}
                onChange={(e) => setUserMessage(e.target.value)}
                placeholder="Ask about the code..."
                className="flex-grow rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={isLoading || !userMessage.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
