import React from 'react';
import { BookOpen, FileText, Trash2, Plus, Sparkles } from 'lucide-react';

export default function Sidebar({
  files,
  activeFileId,
  onSelectFile,
  onDeleteFile,
  onUploadNewClick
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo-icon">
          <BookOpen size={20} />
        </div>
        <span className="logo-text">DocNotes AI</span>
      </div>

      <div className="sidebar-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="sidebar-section-title">Workspace Documents</span>
          <button
            onClick={onUploadNewClick}
            style={{
              background: 'rgba(139, 92, 246, 0.1)',
              color: '#a78bfa',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              borderRadius: '6px',
              padding: '4px 8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.75rem',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
            title="Upload new document"
          >
            <Plus size={12} />
            <span>Upload</span>
          </button>
        </div>

        <div className="file-list">
          {files.length === 0 ? (
            <div className="empty-files">
              <Sparkles size={16} style={{ color: 'rgba(139, 92, 246, 0.5)', marginBottom: '8px' }} />
              <p>No documents uploaded yet.</p>
            </div>
          ) : (
            files.map((file) => {
              const isActive = file.id === activeFileId;
              return (
                <div
                  key={file.id}
                  className={`file-item ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectFile(file.id)}
                >
                  <div className="file-info">
                    <FileText size={16} style={{ color: isActive ? '#c084fc' : '#94a3b8', flexShrink: 0 }} />
                    <span className="file-name">{file.name}</span>
                  </div>
                  <button
                    className="file-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(file.id);
                    }}
                    title="Remove document"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
          <span>Powered by Groq</span>
        </div>
      </div>
    </aside>
  );
}
