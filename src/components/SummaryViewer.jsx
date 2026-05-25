import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText, CheckCircle2, ListFilter, AlignLeft } from 'lucide-react';

/**
 * Simple parser to render basic markdown-style text (paragraphs and bullet points)
 */
function renderContent(text) {
  if (!text) return null;
  
  // Split by double newlines into blocks
  const blocks = text.split('\n\n');
  
  return blocks.map((block, index) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    
    // Check if it's a list
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items = trimmed.split(/\n[-*]\s+/);
      // Clean up the first item if needed
      if (items[0].startsWith('- ') || items[0].startsWith('* ')) {
        items[0] = items[0].substring(2);
      }
      return (
        <ul key={index}>
          {items.map((item, itemIdx) => {
            const cleanItem = item.trim();
            if (!cleanItem) return null;
            return <li key={itemIdx}>{cleanItem}</li>;
          })}
        </ul>
      );
    }
    
    // Default paragraph
    return <p key={index}>{trimmed}</p>;
  });
}

export default function SummaryViewer({ summary }) {
  const [openSections, setOpenSections] = useState({
    takeaways: true,
    // Initialize first custom section as open
    ...((summary?.sections || []).reduce((acc, _, idx) => {
      acc[idx] = idx === 0;
      return acc;
    }, {}))
  });

  if (!summary) return null;

  const toggleSection = (key) => {
    setOpenSections(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  return (
    <div className="summary-container">
      <div className="summary-header-block">
        <h2 className="summary-title">Summary Hub</h2>
        <div className="summary-overview">
          {summary.overview}
        </div>
      </div>

      {/* Key Takeaways Section */}
      <div className="section-card">
        <div className="section-header" onClick={() => toggleSection('takeaways')}>
          <div className="section-header-title">
            <ListFilter className="section-header-icon" size={20} />
            <span>Key Takeaways</span>
          </div>
          {openSections.takeaways ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {openSections.takeaways && (
          <div className="section-content">
            <div className="takeaways-list">
              {summary.keyTakeaways?.map((takeaway, index) => (
                <div key={index} className="takeaway-item">
                  <div className="takeaway-bullet">
                    <CheckCircle2 size={16} />
                  </div>
                  <div className="takeaway-body">
                    <h4 className="takeaway-title">{takeaway.title}</h4>
                    <p className="takeaway-detail">{takeaway.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Detailed Sections Accordions */}
      {summary.sections?.map((section, index) => {
        const isOpen = !!openSections[index];
        return (
          <div key={index} className="section-card">
            <div className="section-header" onClick={() => toggleSection(index)}>
              <div className="section-header-title">
                <AlignLeft className="section-header-icon" size={20} />
                <span>{section.title}</span>
              </div>
              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
            {isOpen && (
              <div className="section-content">
                {renderContent(section.content)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
