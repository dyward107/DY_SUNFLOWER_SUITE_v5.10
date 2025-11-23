import React from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface ImageLightboxProps {
  isOpen: boolean;
  images: Array<{ src: string; caption?: string }>;
  currentIndex: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function ImageLightbox({ isOpen, images, currentIndex, onClose, onPrevious, onNext }: ImageLightboxProps) {
  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex];

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div className="relative max-w-7xl max-h-full mx-4" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-foreground hover:text-muted-foreground transition z-10 bg-black bg-opacity-50 rounded-full p-2"
        >
          <X className="h-6 w-6" />
        </button>

        {/* Previous Button */}
        {images.length > 1 && currentIndex > 0 && (
          <button
            onClick={onPrevious}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 text-foreground hover:text-muted-foreground transition z-10 bg-black bg-opacity-50 rounded-full p-2"
          >
            <ChevronLeft className="h-8 w-8" />
          </button>
        )}

        {/* Next Button */}
        {images.length > 1 && currentIndex < images.length - 1 && (
          <button
            onClick={onNext}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-foreground hover:text-muted-foreground transition z-10 bg-black bg-opacity-50 rounded-full p-2"
          >
            <ChevronRight className="h-8 w-8" />
          </button>
        )}

        {/* Image */}
        <div className="flex flex-col items-center">
          <img
            src={currentImage.src}
            alt={currentImage.caption || 'Image'}
            className="max-w-full max-h-[90vh] object-contain rounded"
            onClick={(e) => e.stopPropagation()}
          />
          
          {/* Caption */}
          {currentImage.caption && (
            <div className="mt-4 px-4 py-2 bg-black bg-opacity-50 rounded text-foreground text-center max-w-2xl">
              <p>{currentImage.caption}</p>
            </div>
          )}

          {/* Image Counter */}
          {images.length > 1 && (
            <div className="mt-2 text-foreground text-sm">
              {currentIndex + 1} / {images.length}
            </div>
          )}
        </div>
      </div>

      {/* Keyboard Navigation */}
      <div
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          if (e.key === 'ArrowLeft' && currentIndex > 0) onPrevious();
          if (e.key === 'ArrowRight' && currentIndex < images.length - 1) onNext();
        }}
        className="absolute inset-0"
        style={{ outline: 'none' }}
      />
    </div>
  );
}

