import React from 'react';
import { X, Download, Share2, Camera } from 'lucide-react';

interface PhotoViewerModalProps {
  photoUrl: string | null;
  caption?: string;
  onClose: () => void;
}

export const PhotoViewerModal: React.FC<PhotoViewerModalProps> = ({
  photoUrl,
  caption,
  onClose,
}) => {
  if (!photoUrl) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md select-none animate-in fade-in duration-150">
      <div className="relative max-w-3xl w-full flex flex-col items-center">
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="w-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-black max-h-[75vh] flex items-center justify-center">
          <img
            src={photoUrl}
            alt={caption || 'Survey Photo'}
            referrerPolicy="no-referrer"
            className="w-full h-full max-h-[75vh] object-contain"
          />
        </div>

        {caption && (
          <div className="mt-3 px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 max-w-lg text-center">
            {caption}
          </div>
        )}
      </div>
    </div>
  );
};
