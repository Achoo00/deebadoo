'use client'

import { useState, useEffect } from 'react';
import { Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FileUploadResult {
  success: boolean;
  error?: string;
}

interface TerminalInterfaceProps {
  onFileProcessed: (event: React.ChangeEvent<HTMLInputElement>) => Promise<FileUploadResult>;
  onReset: () => void;
  fileName?: string | null;
}

export function TerminalInterface({ onFileProcessed, onReset, fileName }: TerminalInterfaceProps) {
  const [terminalText, setTerminalText] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error', message: string }>({ type: 'idle', message: '' });

  const terminalCommands = [
    'INITIALIZING NEURAL INTERFACE...',
    'CONNECTING TO HABIT MATRIX...',
    'LOADING BEHAVIORAL PATTERNS...',
    'SYSTEM READY - JACK IN TO BEGIN',
  ];

  useEffect(() => {
    setIsLoaded(true);

    // Terminal typing effect
    let currentCommandIndex = 0;
    let currentCharIndex = 0;
    let isDeleting = false;
    let typingSpeed = 50;

    const typeCommand = () => {
      const currentCommand = terminalCommands[currentCommandIndex];
      
      if (isDeleting) {
        setTerminalText(currentCommand.substring(0, currentCharIndex - 1));
        currentCharIndex--;
        typingSpeed = 30;
      } else {
        setTerminalText(currentCommand.substring(0, currentCharIndex + 1));
        currentCharIndex++;
        typingSpeed = Math.random() * 50 + 50;
      }

      if (!isDeleting && currentCharIndex === currentCommand.length) {
        typingSpeed = 2000; // Pause at end of command
        isDeleting = true;
      } else if (isDeleting && currentCharIndex === 0) {
        isDeleting = false;
        currentCommandIndex = (currentCommandIndex + 1) % terminalCommands.length;
      }

      setTimeout(typeCommand, typingSpeed);
    };

    const timer = setTimeout(typeCommand, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setUploadStatus({ type: 'error', message: 'No file selected' });
      return;
    }

    setUploadStatus({ type: 'loading', message: `Uploading ${file.name}...` });

    try {
      const result = await onFileProcessed(event);
      
      if (result.success) {
        setUploadStatus({ 
          type: 'success', 
          message: `Successfully uploaded ${file.name}` 
        });
        
        // Clear success message after 3 seconds
        setTimeout(() => {
          setUploadStatus(prev => prev.type === 'success' ? { type: 'idle', message: '' } : prev);
        }, 3000);
      } else {
        throw new Error(result.error || 'Failed to process file');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      console.error('File upload error:', error);
      setUploadStatus({ 
        type: 'error', 
        message: `Error: ${errorMessage}` 
      });
    } finally {
      // Reset the input value to allow selecting the same file again
      event.target.value = '';
    }
  };

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center">
      <div className="w-full max-w-2xl rounded-lg border border-gray-800 bg-gray-900/50 p-8 text-center">
        <div className="mb-6">
          <Zap className="mx-auto h-12 w-12 text-cyan-400" />
          <h2 className="mt-4 text-2xl font-bold">v0 Habit Tracker</h2>
          <p className="mt-2 text-gray-400">
            A privacy-first, local habit tracker with analytics and gamification
          </p>
        </div>
        
        <div className="mb-6 min-h-12 rounded bg-black p-4 font-mono text-sm text-green-400">
          {isLoaded ? (
            <div className="flex items-center">
              <span className="mr-2 text-green-600">$</span>
              <span className="terminal-text">
                {terminalText}
                <span className="animate-pulse">|</span>
              </span>
            </div>
          ) : (
            <div className="h-4 w-full animate-pulse bg-gray-800"></div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-400">
              Import Habit Data (JSON)
            </label>
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept=".json"
              onChange={handleFileChange}
            />
            <label
              htmlFor="file-upload"
              className="flex w-full cursor-pointer items-center justify-center rounded-lg border border-gray-700 bg-gray-800 px-4 py-2 text-sm text-gray-200 hover:bg-gray-700"
            >
              <span>Choose a file</span>
            </label>
            
            {/* Upload status message */}
            {uploadStatus.type !== 'idle' && (
              <div className={`mt-2 text-sm ${
                uploadStatus.type === 'error' ? 'text-red-400' : 
                uploadStatus.type === 'success' ? 'text-green-400' : 
                'text-cyan-400'
              }`}>
                {uploadStatus.message}
                {uploadStatus.type === 'loading' && (
                  <span className="ml-2 inline-block h-2 w-2 animate-pulse rounded-full bg-cyan-400"></span>
                )}
              </div>
            )}
          </div>
          
          {fileName && (
            <div className="mt-2 text-sm text-gray-400">
              {fileName}
              <button
                onClick={onReset}
                className="ml-2 text-xs text-red-400 hover:text-red-300"
              >
                (reset)
              </button>
            </div>
          )}
        </div>

        <div className="mt-8">
          <p className="text-sm text-gray-500">
            Your data stays on your device. No accounts, no tracking.
          </p>
        </div>
      </div>
    </div>
  );
}
