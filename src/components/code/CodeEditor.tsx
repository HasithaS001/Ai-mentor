import React, { useState, useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { createPortal } from 'react-dom';
import { LightBulbIcon, SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/react/24/outline';

interface CodeEditorProps {
  files: { path: string; content: string }[];
  currentFile: string;
  onFileChange: (filePath: string) => void;
}

export default function CodeEditor({ files, currentFile, onFileChange }: CodeEditorProps) {
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [selectionRange, setSelectionRange] = useState<{ startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number } | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  
  const editorRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
    
    editor.onDidChangeCursorSelection((e: any) => {
      const selection = e.selection;
      
      if (selection.isEmpty()) {
        setShowTooltip(false);
        setSelectedCode('');
        return;
      }
      
      const selectedText = editor.getModel().getValueInRange(selection);
      if (selectedText.trim().length > 0) {
        setSelectedCode(selectedText);
        setSelectionRange(selection);
        
        // Calculate tooltip position
        const selectionCoords = editor.getScrolledVisiblePosition(selection.getStartPosition());
        const editorDomNode = editor.getDomNode();
        const editorBounds = editorDomNode.getBoundingClientRect();
        
        setTooltipPosition({
          top: editorBounds.top + selectionCoords.top - 40,
          left: editorBounds.left + selectionCoords.left
        });
        
        setShowTooltip(true);
      } else {
        setShowTooltip(false);
      }
    });
  };
  
  const handleExplainCode = async () => {
    if (!selectedCode) return;
    
    setIsLoading(true);
    setExplanation(null);
    setAudioUrl(null);
    
    try {
      // Get text explanation
      const explainResponse = await fetch('/api/explain-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: selectedCode }),
      });
      
      if (!explainResponse.ok) {
        throw new Error('Failed to get code explanation');
      }
      
      const explainData = await explainResponse.json();
      setExplanation(explainData.explanation);
      
      // Get audio narration
      const ttsResponse = await fetch('/api/text-to-speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: explainData.explanation }),
      });
      
      if (!ttsResponse.ok) {
        throw new Error('Failed to convert explanation to speech');
      }
      
      const audioBlob = await ttsResponse.blob();
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      
      // Auto-play audio
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Error explaining code:', error);
      setExplanation('Sorry, there was an error explaining this code.');
    } finally {
      setIsLoading(false);
      setShowTooltip(false);
    }
  };
  
  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };
  
  useEffect(() => {
    // Cleanup audio URL when component unmounts
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);
  
  const currentFileContent = files.find(f => f.path === currentFile)?.content || '';
  
  return (
    <div className="h-full flex flex-col">
      <div className="bg-gray-100 dark:bg-gray-800 p-2 border-b border-gray-200 dark:border-gray-700">
        <select
          value={currentFile}
          onChange={(e) => onFileChange(e.target.value)}
          className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
        >
          {files.map((file) => (
            <option key={file.path} value={file.path}>
              {file.path}
            </option>
          ))}
        </select>
      </div>
      
      <div className="flex-grow relative">
        <Editor
          height="100%"
          defaultLanguage="javascript" // This will be auto-detected based on file extension
          value={currentFileContent}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            fontSize: 14,
            wordWrap: 'on',
          }}
          onMount={handleEditorDidMount}
        />
        
        {showTooltip && createPortal(
          <div 
            className="fixed z-50 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-200 dark:border-gray-700"
            style={{ top: tooltipPosition.top, left: tooltipPosition.left }}
          >
            <button
              onClick={handleExplainCode}
              className="flex items-center px-3 py-1 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900 rounded-full"
            >
              <LightBulbIcon className="h-4 w-4 mr-1" />
              Explain Now
            </button>
          </div>,
          document.body
        )}
      </div>
      
      {explanation && (
        <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Code Explanation</h3>
            {audioUrl && (
              <button
                onClick={toggleAudio}
                className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900 dark:text-indigo-200 dark:hover:bg-indigo-800"
              >
                {isPlaying ? (
                  <>
                    <SpeakerXMarkIcon className="h-4 w-4 mr-1" />
                    Pause Audio
                  </>
                ) : (
                  <>
                    <SpeakerWaveIcon className="h-4 w-4 mr-1" />
                    Play Audio
                  </>
                )}
              </button>
            )}
          </div>
          <div className="prose dark:prose-invert max-w-none">
            <p>{explanation}</p>
          </div>
          {audioUrl && (
            <audio ref={audioRef} src={audioUrl} className="hidden" onEnded={() => setIsPlaying(false)} />
          )}
        </div>
      )}
      
      {isLoading && (
        <div className="absolute inset-0 bg-white/75 dark:bg-gray-900/75 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        </div>
      )}
    </div>
  );
}
