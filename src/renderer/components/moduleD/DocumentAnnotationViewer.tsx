import { useState, useEffect, useRef } from 'react';
import { X, Save, Download, ZoomIn, ZoomOut, RotateCw, Highlighter, 
         FileText, Tag, MessageSquare, Square, Eye, EyeOff, Layers, Settings, Type, Calendar } from 'lucide-react';
import { DiscoveryDocument } from '../../types/Discovery';
import { DocumentAnnotation, AnnotationTool, BatesNumbering, ExportOptions } from '../../types/Annotations';

interface DocumentAnnotationViewerProps {
  document: DiscoveryDocument;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function DocumentAnnotationViewer({ document, isOpen, onClose, onSave }: DocumentAnnotationViewerProps) {
  const [loading, setLoading] = useState(true);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<DocumentAnnotation[]>([]);
  const [currentTool, setCurrentTool] = useState<AnnotationTool>({ type: 'select', active: false });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [batesNumbering, setBatesNumbering] = useState<BatesNumbering>({
    prefix: document.bates_range?.split('-')[0] || 'DOC',
    startNumber: 1,
    currentNumber: 1,
    format: 'PREFIX-0001'
  });
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentDraw, setCurrentDraw] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [showBatesModal, setShowBatesModal] = useState(false);
  const [showAddToChronologyModal, setShowAddToChronologyModal] = useState(false);
  const [tempAnnotation, setTempAnnotation] = useState<Partial<DocumentAnnotation> | null>(null);
  const [textSelectionMode, setTextSelectionMode] = useState(false);
  const [selectedText, setSelectedText] = useState<string>('');
  const documentRef = useRef<HTMLDivElement>(null);
  const pdfIframeRef = useRef<HTMLIFrameElement>(null);

  // === Universal Text-Selection Annotation Support ===

  // New state for context menu
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState<{x: number, y: number} | null>(null);

  // Listen for right-click context menu on window (for non-PDF areas)
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim().length > 0) {
        e.preventDefault();
        setContextMenuPos({ x: e.clientX, y: e.clientY });
        setShowContextMenu(true);
        setSelectedText(selection.toString().trim());
        console.log('Context menu opened with text:', selection.toString().trim());
      }
    };
    
    const handleClick = () => {
      setShowContextMenu(false);
    };
    
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('click', handleClick);
    
    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('click', handleClick);
    };
  }, []);

  // Listen for right-click in PDF iframe
  useEffect(() => {
    if (document.file_type?.toLowerCase() !== 'pdf' || !pdfIframeRef.current) return;
    
    const iframe = pdfIframeRef.current;
    let cleanupFn: (() => void) | null = null;
    
    const setupIframeListener = () => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!iframeDoc) {
          console.log('Cannot access iframe document yet');
          return;
        }
        
        console.log('Setting up PDF iframe context menu listener');
        
        const handleIframeContextMenu = (e: Event) => {
          const mouseEvent = e as MouseEvent;
          console.log('PDF right-click detected!');
          
          // Get selection from iframe
          const iframeWin = iframe.contentWindow;
          const selection = iframeWin?.getSelection();
          console.log('PDF Selection:', selection?.toString());
          
          if (selection && selection.toString().trim().length > 0) {
            e.preventDefault();
            mouseEvent.preventDefault();
            
            // Convert iframe coordinates to viewport coordinates
            const iframeRect = iframe.getBoundingClientRect();
            setContextMenuPos({ 
              x: iframeRect.left + mouseEvent.clientX, 
              y: iframeRect.top + mouseEvent.clientY 
            });
            setShowContextMenu(true);
            setSelectedText(selection.toString().trim());
            console.log('PDF context menu opened with text:', selection.toString().trim());
          }
        };
        
        const handleIframeClick = () => {
          setShowContextMenu(false);
        };
        
        iframeDoc.addEventListener('contextmenu', handleIframeContextMenu);
        iframeDoc.addEventListener('click', handleIframeClick);
        
        cleanupFn = () => {
          iframeDoc.removeEventListener('contextmenu', handleIframeContextMenu);
          iframeDoc.removeEventListener('click', handleIframeClick);
        };
      } catch (err) {
        console.error('Cannot access PDF iframe (likely cross-origin):', err);
      }
    };
    
    // Try to setup immediately and also on load
    iframe.addEventListener('load', setupIframeListener);
    setupIframeListener();
    
    return () => {
      iframe.removeEventListener('load', setupIframeListener);
      if (cleanupFn) cleanupFn();
    };
  }, [filePreview, document.file_type]);

  // Handler for context menu annotation options
  function handleAnnotateSelection(type: 'highlight' | 'note' | 'tag' | 'redaction' | 'whiteout') {
    setTempAnnotation({
      annotation_type: type,
      content: selectedText,
    });
    
    setShowContextMenu(false);
    
    if (type === 'note') {
      setShowNoteModal(true);
    } else if (type === 'tag') {
      setShowTagModal(true);
    } else {
      // For highlight, redaction, whiteout - add immediately
      addAnnotation({
        annotation_type: type,
        content: selectedText,
        coordinates: { x: 0, y: 0, width: 0, height: 0 } // Placeholder coords for text annotations
      });
    }
  }

  useEffect(() => {
    if (isOpen && document) {
      loadDocument();
      loadAnnotations();
    }
  }, [isOpen, document]);

  async function loadDocument() {
    setLoading(true);
    try {
      if (window.electronAPI && document.file_path) {
        console.log('Loading document:', document.file_path, 'Type:', document.file_type);
        const base64 = await (window.electronAPI.fs as any).readFileBinary(document.file_path);
        const fileType = document.file_type?.toLowerCase() || '';
        
        if (fileType === 'pdf') {
          const blob = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          console.log('PDF URL created:', url);
          setFilePreview(url);
        } else if (['jpg', 'jpeg', 'png', 'tiff', 'gif'].includes(fileType)) {
          const url = `data:image/${fileType};base64,${base64}`;
          console.log('Image URL created');
          setFilePreview(url);
        } else {
          console.log('Unsupported file type:', fileType);
        }
      } else {
        console.log('No Electron API or file path');
      }
    } catch (error) {
      console.error('Error loading document:', error);
      alert('Failed to load document: ' + error);
    } finally {
      setLoading(false);
    }
  }

  async function loadAnnotations() {
    try {
      console.log('Loading annotations for document:', document.id);
      if (window.electronAPI && (window.electronAPI as any).database) {
        const savedAnnotations = await (window.electronAPI as any).database.getDocumentAnnotations(document.id);
        console.log('Loaded annotations:', savedAnnotations);
        setAnnotations(savedAnnotations || []);
      }
    } catch (error) {
      console.error('Error loading annotations:', error);
      setAnnotations([]);
    }
  }

  async function saveAnnotations() {
    try {
      if (window.electronAPI && (window.electronAPI as any).database) {
        // Save each annotation to database
        for (const annotation of annotations) {
          await (window.electronAPI as any).database.saveDocumentAnnotation(annotation);
        }
        console.log('Annotations saved successfully');
        alert(`Saved ${annotations.length} annotations successfully!`);
        onSave();
      } else {
        console.warn('Database API not available');
        alert('Cannot save - database not available');
      }
    } catch (error) {
      console.error('Error saving annotations:', error);
      alert('Failed to save annotations: ' + (error instanceof Error ? error.message : String(error)));
    }
  }

  function handleToolSelect(tool: AnnotationTool['type']) {
    setCurrentTool({ type: tool, active: true });
    // Don't disable text selection mode - allow both to work together
    if (!textSelectionMode) {
      setTextSelectionMode(false);
    }
  }
  
  function handleTextSelectionMode() {
    const newMode = !textSelectionMode;
    setTextSelectionMode(newMode);
    if (newMode) {
      // When enabling text mode, keep current tool active
      // This allows text selection with any tool
    }
  }

  function handleZoomIn() {
    setZoom(prev => Math.min(prev + 0.25, 3));
  }

  function handleZoomOut() {
    setZoom(prev => Math.max(prev - 0.25, 0.5));
  }

  function handleRotate() {
    setRotation(prev => (prev + 90) % 360);
  }

  async function handleExport(options: ExportOptions) {
    try {
      // Close the export modal first!
      setShowExportModal(false);
      
      if (annotations.length === 0) {
        const downloadOriginal = confirm('No annotations to export. Would you like to download the original document?');
        if (downloadOriginal && document.file_path && window.electronAPI) {
          const base64 = await (window.electronAPI.fs as any).readFileBinary(document.file_path);
          const blob = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], {
            type: document.file_type === 'pdf' ? 'application/pdf' : 'application/octet-stream'
          });
          
          const url = URL.createObjectURL(blob);
          const a = window.document.createElement('a');
          a.href = url;
          a.download = `${document.document_title}.${document.file_type}`;
          window.document.body.appendChild(a);
          a.click();
          window.document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
        return;
      }
      
      // Wait a moment for modal to close, then show print dialog
      setTimeout(() => {
        const shouldPrint = confirm(
          `📄 PRODUCE PDF WITH ANNOTATIONS?\n\n` +
          `This will open the print dialog where you can:\n\n` +
          `1. Select "Save as PDF" or "Microsoft Print to PDF"\n` +
          `2. Choose a filename and location\n` +
          `3. Save the document\n\n` +
          `✅ All visible annotations will be in the PDF!\n\n` +
          `Click OK to open print dialog, or Cancel to skip.`
        );
        
        if (shouldPrint) {
          // Trigger print dialog
          window.print();
        }
        
        // Optionally download annotation data after print
        setTimeout(() => {
          if (options.includeAnnotations && confirm('Download annotation data (JSON + Summary)?')) {
        // Export annotation data
        const annotationData = {
          document_title: document.document_title,
          document_id: document.id,
          export_date: new Date().toISOString(),
          total_annotations: annotations.length,
          annotations: annotations.map(ann => ({
            id: ann.id,
            type: ann.annotation_type,
            content: ann.content,
            color: ann.color,
            tags: ann.tags,
            created_date: ann.created_date
          }))
        };
        
        const annotationBlob = new Blob([JSON.stringify(annotationData, null, 2)], {
          type: 'application/json'
        });
        
        const annotationUrl = URL.createObjectURL(annotationBlob);
        const annotationLink = window.document.createElement('a');
        annotationLink.href = annotationUrl;
        annotationLink.download = `${document.document_title}_annotations.json`;
        window.document.body.appendChild(annotationLink);
        annotationLink.click();
        window.document.body.removeChild(annotationLink);
        URL.revokeObjectURL(annotationUrl);
        
        // Export summary
        const summary = generateAnnotationSummary();
        const summaryBlob = new Blob([summary], { type: 'text/plain' });
        
        const summaryUrl = URL.createObjectURL(summaryBlob);
        const summaryLink = window.document.createElement('a');
        summaryLink.href = summaryUrl;
        summaryLink.download = `${document.document_title}_annotation_summary.txt`;
        window.document.body.appendChild(summaryLink);
        summaryLink.click();
        window.document.body.removeChild(summaryLink);
        URL.revokeObjectURL(summaryUrl);
            
            alert('✅ Annotation data downloaded!');
          }
        }, 500);
      }, 300);
      
    } catch (error) {
      console.error('Error exporting document:', error);
      alert('Failed to export document: ' + (error instanceof Error ? error.message : String(error)));
    }
  }

  function generateAnnotationSummary(): string {
    let summary = `ANNOTATION SUMMARY\n`;
    summary += `Document: ${document.document_title}\n`;
    summary += `Export Date: ${new Date().toLocaleString()}\n`;
    summary += `Total Annotations: ${annotations.length}\n\n`;
    
    annotations.forEach((ann, index) => {
      summary += `--- ANNOTATION ${index + 1} ---\n`;
      summary += `Type: ${ann.annotation_type.toUpperCase()}\n`;
      if (ann.content) {
        summary += `Content: ${ann.content}\n`;
      }
      if (ann.tags && ann.tags.length > 0) {
        summary += `Tags: ${ann.tags.join(', ')}\n`;
      }
      summary += `Created: ${ann.created_date ? new Date(ann.created_date).toLocaleString() : 'Unknown'}\n\n`;
    });
    
    return summary;
  }

  function addAnnotation(annotation: Partial<DocumentAnnotation>) {
    const newAnnotation: DocumentAnnotation = {
      id: `ann_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      document_id: document.id,
      page_number: 1,
      annotation_type: annotation.annotation_type || currentTool.type as any,
      coordinates: annotation.coordinates || { x: 0, y: 0, width: 100, height: 100 },
      color: annotation.color || currentTool.color || getDefaultColor(annotation.annotation_type || currentTool.type as any),
      tags: annotation.tags || null,
      content: annotation.content || null,
      created_date: new Date().toISOString(),
      modified_date: new Date().toISOString()
    };
    setAnnotations(prev => [...prev, newAnnotation]);
  }

  function getDefaultColor(type: string): string {
    const colors: Record<string, string> = {
      highlight: '#FFFF00',
      redaction: '#000000',
      whiteout: '#FFFFFF',
      note: '#4C8DCA',
      tag: '#6EA072',
      bates: '#9C73C8'
    };
    return colors[type] || '#FFFF00';
  }

  function handleMouseDown(e: React.MouseEvent<HTMLDivElement>) {
    if (textSelectionMode) {
      // Allow text selection when in text mode
      return;
    }
    if (!currentTool.active || currentTool.type === 'select') {
      return;
    }
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setIsDrawing(true);
    setDrawStart({ x, y });
    setCurrentDraw({ x, y, width: 0, height: 0 });
  }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!isDrawing || !drawStart) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    
    const width = currentX - drawStart.x;
    const height = currentY - drawStart.y;
    
    setCurrentDraw({
      x: width < 0 ? currentX : drawStart.x,
      y: height < 0 ? currentY : drawStart.y,
      width: Math.abs(width),
      height: Math.abs(height)
    });
  }

  function handleMouseUp(e: React.MouseEvent<HTMLDivElement>) {
    if (!isDrawing || !drawStart || !currentDraw) return;
    
    setIsDrawing(false);
    
    // Minimum size check
    if (currentDraw.width < 5 || currentDraw.height < 5) {
      setDrawStart(null);
      setCurrentDraw(null);
      return;
    }
    
    const rect = e.currentTarget.getBoundingClientRect();
    
    // Create annotation based on tool type
    if (currentTool.type === 'note' || currentTool.type === 'tag') {
      // For notes and tags, show a modal to get text input
      setTempAnnotation({
        coordinates: {
          x: currentDraw.x,
          y: currentDraw.y,
          width: currentDraw.width,
          height: currentDraw.height,
          pageWidth: rect.width,
          pageHeight: rect.height
        },
        annotation_type: currentTool.type
      });
      
      if (currentTool.type === 'note') {
        setShowNoteModal(true);
      } else {
        setShowTagModal(true);
      }
    } else if (currentTool.type === 'bates') {
      // For Bates, add with current number
      addAnnotation({
        coordinates: {
          x: currentDraw.x,
          y: currentDraw.y,
          width: currentDraw.width,
          height: currentDraw.height,
          pageWidth: rect.width,
          pageHeight: rect.height
        },
        annotation_type: 'bates',
        content: `${batesNumbering.prefix}-${String(batesNumbering.currentNumber).padStart(4, '0')}`,
        color: '#9C73C8'
      });
      setBatesNumbering(prev => ({ ...prev, currentNumber: prev.currentNumber + 1 }));
    } else {
      // For highlight, redaction, whiteout - add immediately
      addAnnotation({
        coordinates: {
          x: currentDraw.x,
          y: currentDraw.y,
          width: currentDraw.width,
          height: currentDraw.height,
          pageWidth: rect.width,
          pageHeight: rect.height
        },
        annotation_type: (currentTool.type === 'select' ? 'highlight' : currentTool.type) as 'highlight' | 'redaction' | 'whiteout' | 'note' | 'tag' | 'bates'
      });
    }
    
    setDrawStart(null);
    setCurrentDraw(null);
  }

  function saveNote(noteText: string) {
    if (tempAnnotation) {
      addAnnotation({
        ...tempAnnotation,
        content: noteText
      });
    }
    setShowNoteModal(false);
    setTempAnnotation(null);
  }

  function saveTags(tags: string[]) {
    if (tempAnnotation) {
      addAnnotation({
        ...tempAnnotation,
        tags: tags,
        content: tags.join(', ')
      });
    }
    setShowTagModal(false);
    setTempAnnotation(null);
  }

  function handleTextSelection() {
    // Get selected text from the document
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      const text = selection.toString().trim();
      setSelectedText(text);
      
      // Get the bounding rect of the selection
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const docRect = documentRef.current?.getBoundingClientRect();
      
      if (docRect) {
        const relativeRect = {
          x: rect.left - docRect.left,
          y: rect.top - docRect.top,
          width: rect.width,
          height: rect.height
        };
        
        // Determine which tool to use
        if (currentTool.active) {
          if (currentTool.type === 'highlight' || currentTool.type === 'redaction' || currentTool.type === 'whiteout') {
            // For direct annotation types, add immediately
            addAnnotation({
              coordinates: {
                x: relativeRect.x,
                y: relativeRect.y,
                width: relativeRect.width,
                height: relativeRect.height,
                pageWidth: docRect.width,
                pageHeight: docRect.height
              },
              annotation_type: currentTool.type,
              content: text
            });
          } else if (currentTool.type === 'note') {
            // For notes, show modal with pre-filled text
            setTempAnnotation({
              coordinates: {
                x: relativeRect.x,
                y: relativeRect.y,
                width: relativeRect.width,
                height: relativeRect.height,
                pageWidth: docRect.width,
                pageHeight: docRect.height
              },
              annotation_type: 'note',
              content: text
            });
            setShowNoteModal(true);
          } else if (currentTool.type === 'tag') {
            // For tags, show modal with text context
            setTempAnnotation({
              coordinates: {
                x: relativeRect.x,
                y: relativeRect.y,
                width: relativeRect.width,
                height: relativeRect.height,
                pageWidth: docRect.width,
                pageHeight: docRect.height
              },
              annotation_type: 'tag',
              content: text
            });
            setShowTagModal(true);
          }
        }
      }
      
      // Clear selection
      selection.removeAllRanges();
    }
  }

  function updateBatesSettings(prefix: string, startNumber: number) {
    setBatesNumbering(prev => ({
      ...prev,
      prefix: prefix,
      startNumber: startNumber,
      currentNumber: startNumber
    }));
    setShowBatesModal(false);
  }

  function deleteAnnotation(id: string) {
    setAnnotations(prev => prev.filter(ann => ann.id !== id));
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.9)' }}>
        <div className="rounded-lg p-8" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)'
        }}>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
          <p className="mt-4 text-center" style={{ color: 'var(--text-brown)' }}>Loading document...</p>
        </div>
      </div>
    );
  }

  // === Helper to check if file type is text and to render highlighted text ===
  const fileTypeIsText = document.file_type && [
    'txt', 'text', 'md', 'rtf', 'json', 'js', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'csv', 'log', 'html']
    .includes(document.file_type.toLowerCase());

  function renderHighlightedText(text: string, anns: DocumentAnnotation[]) {
    let out: JSX.Element[] = [];
    let lastIdx = 0;
    // Only highlight for 'highlight' annotations with .content and with found index
    const highlightAnns = anns.filter(a => a.content && a.annotation_type === 'highlight');
    // Sort by position in text
    let sorted = highlightAnns.map(a => ({...a, idx: text.indexOf(a.content!)})).filter(a => a.idx !== -1).sort((a, b) => a.idx - b.idx);
    sorted.forEach((a, i) => {
      const idx = a.idx;
      if (idx > lastIdx) {
        out.push(<span key={'txt-' + lastIdx}>{text.slice(lastIdx, idx)}</span>);
      }
      out.push(<span key={'hl-' + i} style={{ background: '#ffff00' }}>{text.slice(idx, idx + a.content!.length)}</span>);
      lastIdx = idx + a.content!.length;
    });
    if (lastIdx < text.length) out.push(<span key={'txt-last'}>{text.slice(lastIdx)}</span>);
    return out;
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ 
      background: '#2A2A2A',
      fontFamily: 'var(--font-primary)'
    }}>
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-4 py-3" style={{ 
        background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
        borderBottom: '2px solid #E1DACF'
      }}>
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-brown)' }}>{document.document_title}</h2>
          <span className="px-3 py-1 rounded text-xs font-semibold" style={{
            background: 'rgba(76, 141, 202, 0.15)',
            color: '#2c5f8d',
            border: '1px solid rgba(76, 141, 202, 0.3)'
          }}>
            {document.document_type}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={saveAnnotations}
            disabled={annotations.length === 0}
            className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
            style={{
              background: annotations.length === 0 ? 'rgba(227, 160, 8, 0.3)' : '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00',
              cursor: annotations.length === 0 ? 'not-allowed' : 'pointer',
              opacity: annotations.length === 0 ? 0.5 : 1
            }}
            onMouseOver={(e) => annotations.length > 0 && (e.currentTarget.style.background = '#D99307')}
            onMouseOut={(e) => annotations.length > 0 && (e.currentTarget.style.background = '#E3A008')}
          >
            <Save className="h-4 w-4" />
            Save
          </button>
          <button
            onClick={() => setShowExportModal(true)}
            className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
            onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Annotation Tools */}
        <div className="w-20 flex flex-col items-center gap-3 py-4" style={{ 
          background: '#F7F3E8',
          borderRight: '2px solid #E1DACF'
        }}>
          <ToolButton
            icon={<Highlighter className="h-5 w-5" />}
            label="Highlight"
            active={currentTool.type === 'highlight'}
            onClick={() => handleToolSelect('highlight')}
          />
          <ToolButton
            icon={<Square className="h-5 w-5" />}
            label="Redact"
            active={currentTool.type === 'redaction'}
            onClick={() => handleToolSelect('redaction')}
          />
          <ToolButton
            icon={<Square className="h-5 w-5" />}
            label="Whiteout"
            active={currentTool.type === 'whiteout'}
            onClick={() => handleToolSelect('whiteout')}
          />
          <ToolButton
            icon={<MessageSquare className="h-5 w-5" />}
            label="Note"
            active={currentTool.type === 'note'}
            onClick={() => handleToolSelect('note')}
          />
          <ToolButton
            icon={<Tag className="h-5 w-5" />}
            label="Tag"
            active={currentTool.type === 'tag'}
            onClick={() => handleToolSelect('tag')}
          />
          <ToolButton
            icon={<FileText className="h-5 w-5" />}
            label="Bates"
            active={currentTool.type === 'bates'}
            onClick={() => handleToolSelect('bates')}
          />
          <ToolButton
            icon={<Type className="h-5 w-5" />}
            label="Text"
            active={textSelectionMode}
            onClick={handleTextSelectionMode}
          />
          
          <div className="flex-1" />
          
          <ToolButton
            icon={<Settings className="h-5 w-5" />}
            label="Bates #"
            onClick={() => setShowBatesModal(true)}
          />
          
          <div className="w-full h-px" style={{ background: '#E1DACF' }} />
          
          <ToolButton
            icon={<ZoomIn className="h-5 w-5" />}
            label="Zoom In"
            onClick={handleZoomIn}
          />
          <ToolButton
            icon={<ZoomOut className="h-5 w-5" />}
            label="Zoom Out"
            onClick={handleZoomOut}
          />
          <ToolButton
            icon={<RotateCw className="h-5 w-5" />}
            label="Rotate"
            onClick={handleRotate}
          />
          <ToolButton
            icon={showAnnotations ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            label={showAnnotations ? "Hide" : "Show"}
            active={showAnnotations}
            onClick={() => setShowAnnotations(!showAnnotations)}
          />
        </div>

        {/* Main Document Viewer */}
        <div className="flex-1 overflow-auto flex items-center justify-center" style={{ padding: '2rem' }}>
          {!filePreview ? (
            <div className="flex flex-col items-center justify-center gap-4" style={{ 
              width: '8.5in',
              height: '11in',
              background: 'white',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
              borderRadius: '4px'
            }}>
              <FileText className="h-16 w-16" style={{ color: '#E3A008' }} />
              <p style={{ color: '#7A6E63', fontSize: '1rem' }}>
                {document.file_path ? 'Loading document...' : 'No file path available'}
              </p>
              <p style={{ color: '#7A6E63', fontSize: '0.875rem' }}>
                File type: {document.file_type || 'Unknown'}
              </p>
            </div>
          ) : (
            <div 
              className="relative" 
              style={{ 
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                transition: 'transform 0.2s ease'
              }}
            >
              {/* Context Menu for Text Selection */}
              {showContextMenu && contextMenuPos && (
                <div
                  style={{
                    position: 'fixed',
                    left: contextMenuPos.x,
                    top: contextMenuPos.y,
                    zIndex: 10000,
                    background: '#FFFDF7',
                    border: '2px solid #E1DACF',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    minWidth: '180px',
                    fontFamily: 'var(--font-primary)'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ padding: '8px 0' }}>
                    <ContextMenuItem 
                      icon={<Highlighter className="h-4 w-4" />}
                      label="Highlight" 
                      onClick={() => handleAnnotateSelection('highlight')}
                    />
                    <ContextMenuItem 
                      icon={<MessageSquare className="h-4 w-4" />}
                      label="Add Note" 
                      onClick={() => handleAnnotateSelection('note')}
                    />
                    <ContextMenuItem 
                      icon={<Tag className="h-4 w-4" />}
                      label="Add Tag" 
                      onClick={() => handleAnnotateSelection('tag')}
                    />
                    <div style={{ height: '1px', background: '#E1DACF', margin: '4px 8px' }} />
                    <ContextMenuItem 
                      icon={<Calendar className="h-4 w-4" />}
                      label="Add to Chronology" 
                      onClick={() => {
                        setShowAddToChronologyModal(true);
                        setShowContextMenu(false);
                      }}
                      color="#6EA072"
                    />
                    <div style={{ height: '1px', background: '#E1DACF', margin: '4px 8px' }} />
                    <ContextMenuItem 
                      icon={<Square className="h-4 w-4" />}
                      label="Redact" 
                      onClick={() => handleAnnotateSelection('redaction')}
                    />
                    <ContextMenuItem 
                      icon={<Square className="h-4 w-4" />}
                      label="Whiteout" 
                      onClick={() => handleAnnotateSelection('whiteout')}
                    />
                  </div>
                </div>
              )}
              <div
                ref={documentRef}
                className="relative"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={(e) => {
                  handleMouseUp(e);
                  if (textSelectionMode) {
                    handleTextSelection();
                  }
                }}
                onMouseLeave={() => {
                  if (isDrawing) {
                    setIsDrawing(false);
                    setDrawStart(null);
                    setCurrentDraw(null);
                  }
                }}
                style={{
                  cursor: textSelectionMode ? 'text' : 
                          currentTool.active && currentTool.type !== 'select' ? 'crosshair' : 'default',
                  userSelect: textSelectionMode ? 'text' : 'none'
                }}
              >
                {/* When rendering text-based documents, insert highlights for annotated substrings */}
                {fileTypeIsText && filePreview && (
                  <div
                    ref={documentRef}
                    className="relative z-10 mx-auto p-8 bg-white shadow-xl rounded-md w-full max-w-6xl overflow-auto"
                    style={{ minHeight: '850px', fontSize: '16px', fontFamily: 'monospace', whiteSpace: 'pre-wrap', position: 'relative' }}
                  >
                    {renderHighlightedText(filePreview, annotations)}
                  </div>
                )}
                {document.file_type?.toLowerCase() === 'pdf' ? (
                  <iframe
                    ref={pdfIframeRef}
                    src={filePreview}
                    className="border-0"
                    style={{
                      width: '8.5in',
                      height: '11in',
                      background: 'white',
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                      borderRadius: '4px',
                      pointerEvents: textSelectionMode ? 'auto' : 'none'
                    }}
                    title="PDF Preview"
                  />
                ) : ['jpg', 'jpeg', 'png', 'tiff', 'gif'].includes(document.file_type?.toLowerCase() || '') ? (
                  <img
                    src={filePreview}
                    alt={document.document_title}
                    style={{
                      maxWidth: '8.5in',
                      maxHeight: '11in',
                      background: 'white',
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                      borderRadius: '4px',
                      pointerEvents: textSelectionMode ? 'auto' : 'none'
                    }}
                    onError={() => {
                      console.error('Image failed to load');
                      setFilePreview(null);
                    }}
                    draggable={false}
                  />
                ) : (
                  <div className="flex items-center justify-center" style={{ 
                    width: '8.5in',
                    height: '11in',
                    background: 'white',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                    borderRadius: '4px'
                  }}>
                    <p style={{ color: '#7A6E63' }}>Preview not available for this file type</p>
                  </div>
                )}
                
                {/* Existing Annotations Overlay */}
                {showAnnotations && annotations.map(ann => (
                  <div
                    key={ann.id}
                    className="absolute pointer-events-none"
                    style={{
                      left: `${ann.coordinates.x}px`,
                      top: `${ann.coordinates.y}px`,
                      width: `${ann.coordinates.width}px`,
                      height: `${ann.coordinates.height}px`,
                      background: ann.annotation_type === 'highlight' ? `${ann.color}40` :
                                 ann.annotation_type === 'redaction' ? '#000000' :
                                 ann.annotation_type === 'whiteout' ? '#FFFFFF' :
                                 'transparent',
                      border: ann.annotation_type === 'note' || ann.annotation_type === 'tag' || ann.annotation_type === 'bates'
                        ? `2px solid ${ann.color}` : 'none',
                      borderRadius: '2px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      fontWeight: 'bold',
                      color: ann.annotation_type === 'bates' ? (ann.color && typeof ann.color === 'string' ? ann.color : getDefaultColor(ann.annotation_type)) : 'transparent'
                    }}
                  >
                    {ann.annotation_type === 'bates' && ann.content}
                  </div>
                ))}
                
                {/* Current Drawing Preview */}
                {isDrawing && currentDraw && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: `${currentDraw.x}px`,
                      top: `${currentDraw.y}px`,
                      width: `${currentDraw.width}px`,
                      height: `${currentDraw.height}px`,
                      background: currentTool.type === 'highlight' ? 'rgba(255, 255, 0, 0.3)' :
                                 currentTool.type === 'redaction' ? 'rgba(0, 0, 0, 0.8)' :
                                 currentTool.type === 'whiteout' ? 'rgba(255, 255, 255, 0.9)' :
                                 'transparent',
                      border: currentTool.type === 'note' || currentTool.type === 'tag' || currentTool.type === 'bates'
                        ? `2px dashed ${getDefaultColor(currentTool.type)}` : 'none',
                      borderRadius: '2px'
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Annotations List */}
        <div className="w-80 overflow-y-auto" style={{ 
          background: '#FFFDF7',
          borderLeft: '2px solid #E1DACF'
        }}>
          <div className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Layers className="h-5 w-5" style={{ color: '#E3A008' }} />
              <h3 className="font-bold" style={{ color: 'var(--text-brown)' }}>
                Annotations ({annotations.length})
              </h3>
            </div>
            
            {annotations.length === 0 ? (
              <p className="text-center text-sm py-8" style={{ color: '#7A6E63' }}>
                No annotations yet. Use the tools on the left to add annotations.
              </p>
            ) : (
              <div className="space-y-2">
                {annotations.map(annotation => (
                  <AnnotationListItem
                    key={annotation.id}
                    annotation={annotation}
                    selected={selectedAnnotation === annotation.id}
                    onClick={() => setSelectedAnnotation(annotation.id)}
                    onDelete={() => deleteAnnotation(annotation.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          document={document}
          onClose={() => setShowExportModal(false)}
          onExport={handleExport}
        />
      )}

      {/* Note Modal */}
      {showNoteModal && (
        <NoteModal
          onClose={() => {
            setShowNoteModal(false);
            setTempAnnotation(null);
          }}
          onSave={saveNote}
          initialText={tempAnnotation?.content || ''}
        />
      )}

      {/* Tag Modal */}
      {showTagModal && (
        <TagModal
          onClose={() => {
            setShowTagModal(false);
            setTempAnnotation(null);
          }}
          onSave={saveTags}
          selectedText={tempAnnotation?.content || ''}
        />
      )}

      {/* Bates Settings Modal */}
      {showBatesModal && (
        <BatesSettingsModal
          currentPrefix={batesNumbering.prefix}
          currentStartNumber={batesNumbering.startNumber}
          onClose={() => setShowBatesModal(false)}
          onSave={updateBatesSettings}
        />
      )}

      {/* Add to Chronology Modal */}
      {showAddToChronologyModal && (
        <AddToChronologyModal
          documentId={document.id}
          documentTitle={document.document_title}
          selectedText={selectedText}
          caseId={document.case_id}
          onClose={() => {
            setShowAddToChronologyModal(false);
            setSelectedText('');
          }}
          onSave={() => {
            setShowAddToChronologyModal(false);
            setSelectedText('');
          }}
        />
      )}
    </div>
  );
}

function ContextMenuItem({ icon, label, onClick, color }: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color?: string;
}) {
  const hoverColor = color || '#E3A008';
  const hoverBg = color ? `${color}20` : 'rgba(227, 160, 8, 0.1)';
  
  return (
    <button
      onClick={onClick}
      className="w-full px-4 py-2 flex items-center gap-3 transition text-left"
      style={{
        background: 'transparent',
        border: 'none',
        color: '#574C43',
        fontSize: '0.875rem'
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background = hoverBg;
        e.currentTarget.style.color = hoverColor;
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background = 'transparent';
        e.currentTarget.style.color = '#574C43';
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function ToolButton({ icon, label, active, onClick }: { 
  icon: React.ReactNode; 
  label: string; 
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-14 h-14 rounded flex flex-col items-center justify-center gap-1 transition group relative"
      style={{
        background: active ? 'rgba(227, 160, 8, 0.2)' : 'transparent',
        color: active ? '#E3A008' : '#7A6E63',
        border: active ? '2px solid #E3A008' : '2px solid transparent'
      }}
                onMouseOver={(e) => {
        if (!active) {
          e.currentTarget.style.background = 'rgba(227, 160, 8, 0.1)';
          e.currentTarget.style.color = '#E3A008';
        }
      }}
      onMouseOut={(e) => {
        if (!active) {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = '#7A6E63';
        }
      }}
    >
      {icon}
      <span className="text-xs font-medium leading-tight">{label}</span>
    </button>
  );
}

function AnnotationListItem({ annotation, selected, onClick, onDelete }: {
  annotation: DocumentAnnotation;
  selected: boolean;
  onClick: () => void;
  onDelete: () => void;
}) {
  const typeColors = {
    highlight: { bg: 'rgba(255, 255, 0, 0.15)', border: 'rgba(255, 255, 0, 0.4)', text: '#8b7914' },
    redaction: { bg: 'rgba(0, 0, 0, 0.15)', border: 'rgba(0, 0, 0, 0.4)', text: '#2a2a2a' },
    whiteout: { bg: 'rgba(255, 255, 255, 0.95)', border: 'rgba(200, 200, 200, 0.4)', text: '#5a5a5a' },
    note: { bg: 'rgba(76, 141, 202, 0.15)', border: 'rgba(76, 141, 202, 0.3)', text: '#2c5f8d' },
    tag: { bg: 'rgba(110, 160, 114, 0.15)', border: 'rgba(110, 160, 114, 0.3)', text: '#3d6b40' },
    bates: { bg: 'rgba(156, 115, 200, 0.15)', border: 'rgba(156, 115, 200, 0.3)', text: '#5d3d8b' }
  };

  const colors = typeColors[annotation.annotation_type];

  return (
    <div
      onClick={onClick}
      className="p-3 rounded cursor-pointer transition"
      style={{
        background: selected ? 'rgba(227, 160, 8, 0.1)' : colors.bg,
        border: selected ? '2px solid #E3A008' : `1px solid ${colors.border}`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <p className="text-xs font-semibold capitalize mb-1" style={{ color: colors.text }}>
            {annotation.annotation_type}
          </p>
          {annotation.content && (
            <p className="text-sm" style={{ color: 'var(--text-brown)' }}>
              {annotation.content.substring(0, 100)}{annotation.content.length > 100 ? '...' : ''}
            </p>
          )}
          {annotation.tags && annotation.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {annotation.tags.map((tag, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded text-xs" style={{
                  background: 'rgba(110, 160, 114, 0.15)',
                  color: '#3d6b40',
                  border: '1px solid rgba(110, 160, 114, 0.3)'
                }}>
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="text-sm transition"
          style={{ color: '#C8655D' }}
          onMouseOver={(e) => e.currentTarget.style.color = '#8b3a35'}
          onMouseOut={(e) => e.currentTarget.style.color = '#C8655D'}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function NoteModal({ onClose, onSave, initialText }: {
  onClose: () => void;
  onSave: (text: string) => void;
  initialText?: string;
}) {
  const [noteText, setNoteText] = useState(initialText || '');

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg w-full max-w-md" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Add Note</h2>
          <button onClick={onClose} className="transition" style={{ color: '#7A6E63' }}>
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="space-y-2">
            {initialText && (
              <div className="p-3 rounded" style={{ 
                background: 'rgba(255, 255, 0, 0.1)',
                border: '1px solid rgba(255, 255, 0, 0.3)'
              }}>
                <p className="text-xs font-medium mb-1" style={{ color: '#7A6E63' }}>Selected Text:</p>
                <p className="text-sm" style={{ color: 'var(--text-brown)' }}>"{initialText}"</p>
              </div>
            )}
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="w-full px-3 py-2 rounded focus:outline-none transition resize-none"
              rows={4}
              placeholder={initialText ? "Add your note about this text..." : "Enter your note here..."}
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 px-6 py-4" style={{ borderTop: '1px solid #E1DACF' }}>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (noteText.trim()) {
                onSave(noteText);
                setNoteText('');
              }
            }}
            disabled={!noteText.trim()}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: noteText.trim() ? '#E3A008' : 'rgba(227, 160, 8, 0.3)',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00',
              cursor: noteText.trim() ? 'pointer' : 'not-allowed',
              opacity: noteText.trim() ? 1 : 0.5
            }}
            onMouseOver={(e) => noteText.trim() && (e.currentTarget.style.background = '#D99307')}
            onMouseOut={(e) => noteText.trim() && (e.currentTarget.style.background = '#E3A008')}
          >
            Save Note
          </button>
        </div>
      </div>
    </div>
  );
}

// Comprehensive Tag Library organized by category with colors
const TAG_LIBRARY = {
  'Status/Procedural': {
    color: '#3B82F6',
    tags: ['STATUS-Intake', 'STATUS-Open', 'STATUS-Reviewing', 'STATUS-Discovery', 'STATUS-Motion-filed', 
           'STATUS-Summary-judgment', 'STATUS-Trial-prep', 'STATUS-Closed', 'DEADLINE-Upcoming', 'DEADLINE-Overdue',
           'FEDERAL-Removal', 'STATE-Filing', 'VENUE-Change', 'SERVICE-Issue', 'JURISDICTION-Challenge']
  },
  'Document Type': {
    color: '#8B5CF6',
    tags: ['DOC-Complaint', 'DOC-Answer', 'DOC-Motion-Plaintiff', 'DOC-Motion-Defense', 'DOC-Order', 'DOC-Judgment',
           'DOC-INT-Plaintiff', 'DOC-INT-Defense', 'DOC-RPD-Plaintiff', 'DOC-RPD-Defense', 'DOC-RFA-Plaintiff', 
           'DOC-Medical-Records', 'DOC-Police-Report', 'DOC-Expert-Report', 'DOC-Scene-Photos', 'DOC-Surveillance']
  },
  'Handling': {
    color: '#10B981',
    tags: ['HANDLING-Key-Document', 'HANDLING-Important', 'HANDLING-Produce', 'HANDLING-Withhold-Privileged', 
           'HANDLING-Redact', 'HANDLING-Needs-Review', 'HANDLING-For-Deposition', 'HANDLING-For-Trial',
           'HANDLING-Use-for-Impeachment', 'HANDLING-Use-for-Cross', 'HANDLING-Use-for-Summary-Judgment']
  },
  'Liability': {
    color: '#EF4444',
    tags: ['LIAB-Mechanism-of-Injury', 'LIAB-Causation-Issue', 'LIAB-Comparative-Negligence', 'LIAB-Prior-Injury',
           'LIAB-Prior-Claim', 'LIAB-Inconsistency', 'LIAB-Credibility-Issue', 'LIAB-Impeachment',
           'LIAB-Surveillance-Contradiction', 'LIAB-Third-Party-Fault']
  },
  'Medical': {
    color: '#EC4899',
    tags: ['MED-PCP', 'MED-Orthopedic', 'MED-Neurosurgeon', 'MED-Pain-Management', 'MED-Physical-Therapy',
           'VISIT-Initial', 'VISIT-Follow-Up', 'VISIT-ER', 'TREAT-Surgery-Completed', 'TREAT-Physical-Therapy',
           'CLIN-Gap-in-Treatment', 'CLIN-Non-Compliance', 'CLIN-Pre-Existing', 'CLIN-Needs-IME']
  },
  'Injuries': {
    color: '#F59E0B',
    tags: ['INJ-Cervical-Spine', 'INJ-Lumbar-Spine', 'INJ-Shoulder', 'INJ-Knee', 'INJ-Head', 'INJ-Neck',
           'INJ-Sprain-Strain', 'INJ-Fracture', 'INJ-Herniation', 'INJ-Concussion', 'INJ-TBI',
           'LOC-Left', 'LOC-Right', 'LOC-Bilateral']
  },
  'Damages': {
    color: '#14B8A6',
    tags: ['DAM-Medical-Specials', 'DAM-Wage-Loss', 'DAM-Future-Wage-Loss', 'DAM-Loss-Earning-Capacity',
           'DAM-Pain-and-Suffering', 'DAM-Inflated', 'DAM-Unsupported', 'DAM-Exaggerated']
  },
  'Discovery': {
    color: '#6366F1',
    tags: ['DISC-INT-Vague', 'DISC-INT-Non-Responsive', 'DISC-INT-Incomplete', 'DISC-RPD-Withheld',
           'DISC-RPD-Missing-Pages', 'DISC-RPD-Motion-to-Compel', 'DISC-RFA-Improper-Denial']
  },
  'Strategy': {
    color: '#A855F7',
    tags: ['STRAT-Liability-Strong', 'STRAT-Liability-Weak', 'STRAT-Damages-High', 'STRAT-Settle-Evaluate',
           'STRAT-Mediation-Candidate', 'STRAT-Needs-Expert', 'STRAT-Needs-Surveillance-Review']
  },
  'Actions': {
    color: '#F97316',
    tags: ['ACTION-Draft-Motion', 'ACTION-Draft-Summary', 'ACTION-Add-to-Chronology', 'ACTION-Add-to-Key-Facts',
           'ACTION-Calendar-Deadline', 'ACTION-Request-IME']
  },
  'Privilege': {
    color: '#DC2626',
    tags: ['PRIV-Attorney-Client', 'PRIV-Work-Product', 'PRIV-Protected-Mental-Health', 'PRIV-Confidential-Insured']
  },
  'Production': {
    color: '#059669',
    tags: ['PROD-Produce', 'PROD-Withhold', 'PROD-Redact', 'PROD-Outstanding', 'PROD-Deficient', 'PROD-Motion-to-Compel']
  }
};

function TagModal({ onClose, onSave, selectedText }: {
  onClose: () => void;
  onSave: (tags: string[]) => void;
  selectedText?: string;
}) {
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['Handling', 'Document Type']));

  function toggleTag(tag: string) {
    setTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  }

  function toggleCategory(category: string) {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  }

  function addCustomTag() {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  }

  function removeTag(tag: string) {
    setTags(tags.filter(t => t !== tag));
  }

  // Filter tags based on search
  const filteredLibrary = Object.entries(TAG_LIBRARY).reduce((acc, [category, data]) => {
    if (!searchQuery) {
      acc[category] = data;
    } else {
      const filteredTags = data.tags.filter(tag => 
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );
      if (filteredTags.length > 0) {
        acc[category] = { ...data, tags: filteredTags };
      }
    }
    return acc;
  }, {} as Record<string, { color: string; tags: string[] }>);

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg w-full max-w-5xl max-h-[85vh] flex flex-col" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <div>
            <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Tag Library</h2>
            <p className="text-sm mt-0.5" style={{ color: '#7A6E63' }}>Select tags from organized categories or add custom tags</p>
          </div>
          <button onClick={onClose} className="transition" style={{ color: '#7A6E63' }}>
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {selectedText && (
            <div className="p-3 rounded" style={{ 
              background: 'rgba(110, 160, 114, 0.1)',
              border: '1px solid rgba(110, 160, 114, 0.3)'
            }}>
              <p className="text-xs font-medium mb-1" style={{ color: '#7A6E63' }}>Selected Text:</p>
              <p className="text-sm" style={{ color: 'var(--text-brown)' }}>"{selectedText.length > 150 ? selectedText.substring(0, 150) + '...' : selectedText}"</p>
            </div>
          )}

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search tags..."
            className="w-full px-4 py-2.5 rounded focus:outline-none transition"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)',
              fontSize: '0.9375rem'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          />
          
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addCustomTag()}
              className="flex-1 px-3 py-2 rounded focus:outline-none transition"
              placeholder="Search tags or add custom..."
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
            <button
              onClick={addCustomTag}
              className="px-4 py-2 rounded font-medium transition"
              style={{
                background: '#E3A008',
                color: 'white',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
              onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
            >
              Add Custom
            </button>
          </div>

          {/* Tag Library Categories */}
          <div className="space-y-2 mt-4">
            {Object.entries(filteredLibrary).map(([category, { color, tags: categoryTags }]) => (
              <div key={category} className="rounded border" style={{ 
                border: `1px solid ${color}40`,
                overflow: 'hidden'
              }}>
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full px-4 py-2.5 flex items-center justify-between transition"
                  style={{
                    background: `${color}10`,
                    borderBottom: expandedCategories.has(category) ? `1px solid ${color}40` : 'none'
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div style={{ 
                      width: '10px', 
                      height: '10px', 
                      borderRadius: '50%', 
                      background: color 
                    }} />
                    <span className="font-semibold text-sm" style={{ color: 'var(--text-brown)' }}>
                      {category}
                    </span>
                    <span className="text-xs" style={{ color: '#7A6E63' }}>
                      ({categoryTags.length})
                    </span>
                  </div>
                  <span style={{ color: 'var(--text-brown)', fontSize: '10px' }}>
                    {expandedCategories.has(category) ? '▼' : '▶'}
                  </span>
                </button>
                {expandedCategories.has(category) && (
                  <div className="p-3" style={{ background: 'white' }}>
                    <div className="flex flex-wrap gap-1.5">
                      {categoryTags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className="px-2.5 py-1 rounded text-xs transition font-medium"
                          style={{
                            background: tags.includes(tag) ? color : `${color}15`,
                            color: tags.includes(tag) ? 'white' : color,
                            border: `1px solid ${color}`,
                            cursor: 'pointer'
                          }}
                        >
                          {tags.includes(tag) && '✓ '}
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {tags.length > 0 && (
            <div className="p-3 rounded mt-4" style={{ 
              background: 'rgba(227, 160, 8, 0.1)', 
              border: '1px solid rgba(227, 160, 8, 0.3)' 
            }}>
              <p className="text-xs font-medium mb-2" style={{ color: '#7A6E63' }}>
                Selected Tags ({tags.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag, idx) => {
                  const category = Object.entries(TAG_LIBRARY).find(([_, data]) => data.tags.includes(tag));
                  const color = category ? category[1].color : '#10B981';
                  return (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded text-xs flex items-center gap-1.5 font-medium"
                      style={{
                        background: `${color}20`,
                        color: color,
                        border: `1px solid ${color}40`
                      }}
                    >
                      {tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="transition"
                        style={{ color: color }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4" style={{ 
          borderTop: '1px solid #E1DACF',
          background: '#F7F3E8'
        }}>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: 'white',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = 'white'}
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (tags.length > 0) {
                onSave(tags);
                onClose();
              }
            }}
            disabled={tags.length === 0}
            className="px-5 py-2 rounded font-medium transition flex items-center gap-2"
            style={{
              background: tags.length > 0 ? '#E3A008' : 'rgba(227, 160, 8, 0.3)',
              color: 'white',
              border: '1px solid #B57F00',
              cursor: tags.length > 0 ? 'pointer' : 'not-allowed',
              opacity: tags.length > 0 ? 1 : 0.5
            }}
            onMouseOver={(e) => tags.length > 0 && (e.currentTarget.style.background = '#D99307')}
            onMouseOut={(e) => tags.length > 0 && (e.currentTarget.style.background = '#E3A008')}
          >
            <Tag className="h-4 w-4" />
            Save Tags {tags.length > 0 && `(${tags.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}

function AddToChronologyModal({ documentId, documentTitle, selectedText, caseId, onClose, onSave }: {
  documentId: string;
  documentTitle: string;
  selectedText: string;
  caseId: string;
  onClose: () => void;
  onSave: () => void;
}) {
  const [factDate, setFactDate] = useState(new Date().toISOString().split('T')[0]);
  const [factType, setFactType] = useState<'Liability' | 'Medical' | 'Administrative'>('Liability');
  const [factDescription, setFactDescription] = useState(selectedText || '');
  const [followUpNeeded, setFollowUpNeeded] = useState(false);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (!factDescription.trim()) {
      setError('Description is required');
      return;
    }

    if (!factDate) {
      setError('Date is required');
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.caseFacts.create(caseId, {
          fact_date: factDate,
          fact_description: factDescription,
          fact_type: factType,
          source_document_id: documentId,
          follow_up_needed: followUpNeeded,
          follow_up_notes: followUpNotes || undefined
        }, []);

        if (result && result.success) {
          onSave();
        } else {
          setError('Failed to add fact to chronology');
        }
      }
    } catch (err: any) {
      console.error('Error adding to chronology:', err);
      setError(err?.message || 'Failed to add fact to chronology');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--text-brown)' }}>
              <Calendar className="h-5 w-5" style={{ color: '#6EA072' }} />
              Add to Chronology
            </h2>
            <p className="text-sm mt-1" style={{ color: '#7A6E63' }}>Create a chronology entry from this document</p>
          </div>
          <button onClick={onClose} className="transition" style={{ color: '#7A6E63' }}>
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="px-4 py-3 rounded" style={{ 
              background: 'rgba(200, 101, 93, 0.1)',
              border: '1px solid #C8655D',
              color: '#C8655D'
            }}>
              {error}
            </div>
          )}

          {/* Source Document Info */}
          <div className="p-3 rounded" style={{ 
            background: 'rgba(91, 124, 190, 0.1)',
            border: '1px solid rgba(91, 124, 190, 0.3)'
          }}>
            <p className="text-xs font-medium mb-1" style={{ color: '#7A6E63' }}>Source Document:</p>
            <p className="text-sm font-medium" style={{ color: '#5B7CBE' }}>{documentTitle}</p>
          </div>

          {/* Event Date */}
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Event Date <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <input
              type="date"
              value={factDate}
              onChange={(e) => setFactDate(e.target.value)}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#6EA072'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
          </div>

          {/* Fact Type */}
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Event Type <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <div className="flex gap-2">
              {(['Liability', 'Medical', 'Administrative'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setFactType(type)}
                  className="flex-1 px-4 py-2 rounded font-medium transition"
                  style={{
                    background: factType === type 
                      ? type === 'Liability' ? '#C8655D' 
                        : type === 'Medical' ? '#6EA072' 
                        : '#E3A008'
                      : 'white',
                    color: factType === type ? 'white' : 'var(--text-brown)',
                    border: `1px solid ${
                      type === 'Liability' ? '#C8655D' 
                      : type === 'Medical' ? '#6EA072' 
                      : '#E3A008'
                    }`
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Description <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <textarea
              value={factDescription}
              onChange={(e) => setFactDescription(e.target.value)}
              rows={6}
              maxLength={1000}
              className="w-full px-3 py-2 rounded focus:outline-none transition resize-none"
              placeholder="Describe what happened..."
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#6EA072'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
            <p className="text-xs mt-1" style={{ color: '#7A6E63' }}>
              {factDescription.length} / 1000 characters
            </p>
          </div>

          {/* Follow-up Needed */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="followUp"
              checked={followUpNeeded}
              onChange={(e) => setFollowUpNeeded(e.target.checked)}
              className="w-4 h-4 rounded"
              style={{ accentColor: '#6EA072' }}
            />
            <label htmlFor="followUp" className="text-sm font-medium cursor-pointer" style={{ color: 'var(--text-brown)' }}>
              Follow-up needed?
            </label>
          </div>

          {/* Follow-up Notes */}
          {followUpNeeded && (
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
                Follow-up Notes
              </label>
              <textarea
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                rows={3}
                maxLength={500}
                className="w-full px-3 py-2 rounded focus:outline-none transition resize-none"
                placeholder="What needs to be followed up on..."
                style={{
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: 'var(--text-brown)'
                }}
                onFocus={(e) => e.target.style.borderColor = '#6EA072'}
                onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              />
              <p className="text-xs mt-1" style={{ color: '#7A6E63' }}>
                {followUpNotes.length} / 500 characters
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4" style={{ borderTop: '1px solid #E1DACF', background: '#F7F3E8' }}>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: 'white',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = 'white'}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !factDescription.trim() || !factDate}
            className="px-5 py-2 rounded font-medium transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            style={{
              background: saving || !factDescription.trim() || !factDate ? 'rgba(110, 160, 114, 0.3)' : '#6EA072',
              color: 'white',
              border: '1px solid #5C8E62'
            }}
            onMouseOver={(e) => !saving && factDescription.trim() && factDate && (e.currentTarget.style.background = '#5C8E62')}
            onMouseOut={(e) => !saving && factDescription.trim() && factDate && (e.currentTarget.style.background = '#6EA072')}
          >
            <Calendar className="h-4 w-4" />
            {saving ? 'Adding...' : 'Add to Chronology'}
          </button>
        </div>
      </div>
    </div>
  );
}

function BatesSettingsModal({ currentPrefix, currentStartNumber, onClose, onSave }: {
  currentPrefix: string;
  currentStartNumber: number;
  onClose: () => void;
  onSave: (prefix: string, startNumber: number) => void;
}) {
  const [prefix, setPrefix] = useState(currentPrefix);
  const [startNumber, setStartNumber] = useState(currentStartNumber);

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg w-full max-w-md" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Bates Numbering Settings</h2>
          <button onClick={onClose} className="transition" style={{ color: '#7A6E63' }}>
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Prefix
            </label>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              placeholder="e.g., DOC, PLF, DEF"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Starting Number
            </label>
            <input
              type="number"
              value={startNumber}
              onChange={(e) => setStartNumber(parseInt(e.target.value) || 1)}
              min="1"
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
          </div>

          <div className="rounded p-3" style={{ background: 'rgba(227, 160, 8, 0.1)', border: '1px solid rgba(227, 160, 8, 0.2)' }}>
            <p className="text-sm font-medium mb-1" style={{ color: '#574C43' }}>Preview:</p>
            <p className="text-lg font-bold" style={{ color: '#E3A008' }}>
              {prefix || 'DOC'}-{String(startNumber).padStart(4, '0')}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 px-6 py-4" style={{ borderTop: '1px solid #E1DACF' }}>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(prefix || 'DOC', startNumber)}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
            onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

function ExportModal(props: {
  document: DiscoveryDocument;
  onClose: () => void;
  onExport: (options: ExportOptions) => void;
}) {
  const { onClose, onExport } = props;
  const [options, setOptions] = useState<ExportOptions>({
    includeAnnotations: true,
    includeRedactions: true,
    includeBatesNumbers: true,
    format: 'pdf'
  });

  function handleExport() {
    onExport(options);
    onClose();
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg w-full max-w-md" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Export Options</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
            onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="includeAnnotations"
              checked={options.includeAnnotations}
              onChange={(e) => setOptions(prev => ({ ...prev, includeAnnotations: e.target.checked }))}
              className="w-4 h-4"
            />
            <label htmlFor="includeAnnotations" className="cursor-pointer text-sm font-medium" style={{ color: '#574C43' }}>
              Include Highlights & Notes
            </label>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="includeRedactions"
              checked={options.includeRedactions}
              onChange={(e) => setOptions(prev => ({ ...prev, includeRedactions: e.target.checked }))}
              className="w-4 h-4"
            />
            <label htmlFor="includeRedactions" className="cursor-pointer text-sm font-medium" style={{ color: '#574C43' }}>
              Apply Redactions & Whiteouts
            </label>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="includeBatesNumbers"
              checked={options.includeBatesNumbers}
              onChange={(e) => setOptions(prev => ({ ...prev, includeBatesNumbers: e.target.checked }))}
              className="w-4 h-4"
            />
            <label htmlFor="includeBatesNumbers" className="cursor-pointer text-sm font-medium" style={{ color: '#574C43' }}>
              Include Bates Numbers
            </label>
          </div>

          <div className="pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Export Format</label>
            <select
              value={options.format}
              onChange={(e) => setOptions(prev => ({ ...prev, format: e.target.value as 'pdf' | 'original' }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              <option value="pdf">PDF</option>
              <option value="original">Original Format</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 px-6 py-4" style={{ borderTop: '1px solid #E1DACF' }}>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            className="px-5 py-2 rounded font-medium transition"
            style={{
              background: '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
            onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
          >
            <Download className="h-4 w-4 inline mr-2" />
            Export
          </button>
        </div>
      </div>
    </div>
  );
}

