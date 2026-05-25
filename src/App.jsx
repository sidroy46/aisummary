import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import UploadZone from './components/UploadZone';
import SummaryViewer from './components/SummaryViewer';
import DocumentChat from './components/DocumentChat';
import { BookOpen, Sparkles } from 'lucide-react';
import './App.css';

export default function App() {
  const [files, setFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Handle uploading and parsing a new document
  const handleUpload = async (file) => {
    setIsLoading(true);
    setUploadError('');
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to upload and parse the document.');
      }

      const data = await response.json();
      
      const newFile = {
        id: Date.now().toString(),
        name: data.fileName,
        summary: data.summary,
        extractedText: data.extractedText,
        charCount: data.charCount,
        chatHistory: [] // Keep chat history encapsulated per file
      };

      setFiles(prev => [newFile, ...prev]);
      setActiveFileId(newFile.id);
    } catch (err) {
      console.error('Upload error:', err);
      setUploadError(err.message || 'An error occurred during upload.');
      alert(`Upload Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteFile = (id) => {
    setFiles(prev => {
      const nextFiles = prev.filter(f => f.id !== id);
      // Adjust active file selection if active file is deleted
      if (activeFileId === id) {
        setActiveFileId(nextFiles.length > 0 ? nextFiles[0].id : null);
      }
      return nextFiles;
    });
  };

  const handleSelectFile = (id) => {
    setActiveFileId(id);
    setUploadError('');
  };

  const handleUploadNewClick = () => {
    setActiveFileId(null);
    setUploadError('');
  };

  const updateChatHistory = (fileId, newHistory) => {
    setFiles(prev => prev.map(f => {
      if (f.id === fileId) {
        return { ...f, chatHistory: newHistory };
      }
      return f;
    }));
  };

  // Find active file details
  const activeFile = files.find(f => f.id === activeFileId);

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <Sidebar
        files={files}
        activeFileId={activeFileId}
        onSelectFile={handleSelectFile}
        onDeleteFile={handleDeleteFile}
        onUploadNewClick={handleUploadNewClick}
      />

      {/* Main dashboard content area */}
      <main className="main-content">
        {!activeFileId ? (
          /* Welcome Landing / Upload Screen */
          <div className="welcome-container">
            <div className="welcome-title-group">
              <h1 className="welcome-title">Transform Documents into Clear Insights</h1>
              <p className="welcome-subtitle">
                Upload your PDF or text documents to generate instant notebook-style summaries, bullet points, and chat directly with your files.
              </p>
            </div>
            
            <UploadZone onUpload={handleUpload} isLoading={isLoading} />
            
            {uploadError && (
              <p style={{ color: '#ef4444', fontSize: '0.875rem', marginTop: '12px' }}>
                {uploadError}
              </p>
            )}
          </div>
        ) : (
          /* Summary and Q&A Dashboard view */
          <>
            <header className="main-header">
              <div className="header-doc-title">
                <span className="badge model-badge">Llama 3.3 70B (Groq)</span>
                <span style={{ color: '#94a3b8' }}>/</span>
                <span style={{ fontWeight: 500 }}>{activeFile.name}</span>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <span className="badge">
                  {Math.round(activeFile.charCount / 5)} words
                </span>
                {activeFile.summary?.readingTime && (
                  <span className="badge time-badge">
                    {activeFile.summary.readingTime} min read
                  </span>
                )}
              </div>
            </header>

            <div className="dashboard-grid">
              {/* Left Column: AI Structured Summary */}
              <div className="summary-pane">
                <SummaryViewer summary={activeFile.summary} />
              </div>

              {/* Right Column: Q&A Chat */}
              <DocumentChat
                documentText={activeFile.extractedText}
                messages={activeFile.chatHistory}
                setMessages={(newHistory) => updateChatHistory(activeFile.id, newHistory)}
                activeFile={activeFile.name}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
