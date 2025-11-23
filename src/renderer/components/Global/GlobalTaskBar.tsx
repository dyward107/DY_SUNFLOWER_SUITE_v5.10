import React, { useState, useEffect, useRef } from 'react';
import { Clock, Play, Pause, Square, X, Minimize2, Maximize2 } from 'lucide-react';

interface GlobalTaskBarProps {
  taskId: string | null;
  taskTitle: string;
  isRunning: boolean;
  elapsedSeconds: number;
  onStartStop: () => void;
  onClose: () => void;
  onOpenTask: () => void;
}

export function GlobalTaskBar({
  taskId,
  taskTitle,
  isRunning,
  elapsedSeconds,
  onStartStop,
  onClose,
  onOpenTask
}: GlobalTaskBarProps) {
  const [isMinimized, setIsMinimized] = useState(false);

  if (!taskId) return null;

  function formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  return (
    <div
      className="fixed bottom-6 right-6 rounded-lg shadow-lg transition-all z-50"
      style={{
        background: '#FFFDF7',
        border: '2px solid #E1DACF',
        fontFamily: 'var(--font-primary)',
        width: isMinimized ? '280px' : '420px'
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer"
        style={{
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}
        onClick={() => !isMinimized && onOpenTask()}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Clock className="h-4 w-4 flex-shrink-0" style={{ color: '#E3A008' }} />
          <span
            className="font-semibold text-sm truncate"
            style={{ color: 'var(--text-brown)' }}
          >
            {taskTitle}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(!isMinimized);
            }}
            className="p-1 rounded transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.background = '#F7F3E8'}
            onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
          >
            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-1 rounded transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.background = '#F7F3E8'}
            onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="p-4">
          {/* Timer Display */}
          <div className="text-center mb-4">
            <div
              className="text-4xl font-mono font-bold mb-2"
              style={{ color: isRunning ? '#E3A008' : '#7A6E63' }}
            >
              {formatTime(elapsedSeconds)}
            </div>
            <p className="text-xs" style={{ color: '#7A6E63' }}>
              {isRunning ? 'Timer Running' : 'Timer Paused'}
            </p>
          </div>

          {/* Controls */}
          <div className="flex gap-2 justify-center">
            <button
              onClick={onStartStop}
              className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
              style={{
                background: isRunning ? 'rgba(200, 101, 93, 0.15)' : 'rgba(110, 160, 114, 0.15)',
                color: isRunning ? '#8b3a35' : '#3d6b40',
                border: isRunning ? '1px solid rgba(200, 101, 93, 0.3)' : '1px solid rgba(110, 160, 114, 0.3)'
              }}
              onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
              onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
            >
              {isRunning ? (
                <>
                  <Square className="h-4 w-4" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start
                </>
              )}
            </button>
            <button
              onClick={onOpenTask}
              className="px-4 py-2 rounded font-medium transition"
              style={{
                background: '#F7F3E8',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
              onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
            >
              Open Task
            </button>
          </div>
        </div>
      )}

      {/* Minimized View */}
      {isMinimized && (
        <div className="px-4 py-3 flex items-center justify-between">
          <div
            className="text-2xl font-mono font-bold"
            style={{ color: isRunning ? '#E3A008' : '#7A6E63' }}
          >
            {formatTime(elapsedSeconds)}
          </div>
          <button
            onClick={onStartStop}
            className="p-2 rounded transition"
            style={{
              background: isRunning ? 'rgba(200, 101, 93, 0.15)' : 'rgba(110, 160, 114, 0.15)',
              color: isRunning ? '#8b3a35' : '#3d6b40',
              border: isRunning ? '1px solid rgba(200, 101, 93, 0.3)' : '1px solid rgba(110, 160, 114, 0.3)'
            }}
          >
            {isRunning ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        </div>
      )}
    </div>
  );
}

