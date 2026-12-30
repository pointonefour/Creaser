import { useEffect, useRef, useState } from 'react';
import { Save, X } from 'lucide-react';
import {
  ensureJsonExtension,
  sanitizeFileBaseName,
} from '../engine/projectFile';
import { CreaserLogo } from './CreaserLogo';

interface SaveAsModalProps {
  isOpen: boolean;
  initialFileName: string;
  partName: string;
  onClose: () => void;
  onConfirm: (fileName: string) => void;
}

export function SaveAsModal({
  isOpen,
  initialFileName,
  partName,
  onClose,
  onConfirm,
}: SaveAsModalProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const base = sanitizeFileBaseName(
      partName || initialFileName,
      sanitizeFileBaseName(initialFileName, 'Untitled Box')
    );
    setDraft(base);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
    return () => window.clearTimeout(id);
  }, [isOpen, initialFileName, partName]);

  if (!isOpen) return null;

  const resolvedFileName = ensureJsonExtension(
    sanitizeFileBaseName(draft || partName, 'Untitled Box')
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(resolvedFileName);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182139]/40 dark:bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-as-modal-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md pdf-panel border border-[#cbd4e5] dark:border-[#303d56] rounded-xl shadow-xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#e2e9fa] dark:bg-[#131518] border-b border-[#cbd4e5] dark:border-[#303d56] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CreaserLogo
              label="Creaser config file icon"
              className="w-6 h-6 shrink-0"
            />
            <h2
              id="save-as-modal-title"
              className="text-sm font-bold text-[#182139] dark:text-white tracking-tight"
            >
              Save Project Config (.json)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Save As dialog"
            className="p-1 rounded-md text-[#43516a] dark:text-[#e8eef9] hover:bg-[#d4def1] dark:hover:bg-[#293650] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 bg-[#f5f7fc] dark:bg-[#192136]">
          <label className="block">
            <span className="text-xs font-semibold text-[#182139] dark:text-white">File name</span>
            <div className="mt-1.5 flex items-center bg-[#fbfcff] dark:bg-[#202a40] border border-[#a8b6d0] dark:border-[#40506d] rounded-lg focus-within:border-[#304bb6] dark:focus-within:border-[#a5b5ff] focus-within:ring-2 focus-within:ring-[#304bb6]/25 dark:focus-within:ring-[#a5b5ff]/25 overflow-hidden">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="my-packaging-box"
                className="flex-1 h-9 px-3 text-sm font-mono text-[#182139] dark:text-white bg-transparent focus:outline-none"
              />
              <span className="px-2.5 h-9 inline-flex items-center text-xs font-mono font-semibold text-[#43516a] dark:text-[#e8eef9] bg-[#dce4f2] dark:bg-[#263149] border-l border-[#cbd4e5] dark:border-[#40506d]">
                .json
              </span>
            </div>
          </label>

          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#e9eef7] dark:bg-[#202a40] border border-[#cbd4e5] dark:border-[#303d56] text-xs text-[#43516a] dark:text-[#e8eef9]">
            <CreaserLogo
              decorative
              className="w-5 h-5 shrink-0"
            />
            <span className="truncate font-mono font-medium text-[#182139] dark:text-white">
              {resolvedFileName}
            </span>
          </div>

          <p className="text-[11px] text-[#596982] dark:text-[#c4cee2] leading-relaxed">
            Saves box dimensions, glue flap settings, wrap graphics, and insert layouts to a
            portable Creaser config file.
          </p>
        </div>

        <div className="px-4 py-3 bg-[#e9eef7] dark:bg-[#131518] border-t border-[#cbd4e5] dark:border-[#303d56] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold text-[#43516a] dark:text-[#e8eef9] bg-[#f5f7fc] dark:bg-[#202a40] hover:bg-[#ffffff] dark:hover:bg-[#293650] border border-[#cbd4e5] dark:border-[#303d56] rounded-md transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#f3f6fc] dark:text-[#0e1424] bg-[#304bb6] dark:bg-[#7189ed] hover:bg-[#263b94] dark:hover:bg-[#8aa0ff] border border-[#26397e] dark:border-[#a5b5ff] rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            Save .json
          </button>
        </div>
      </form>
    </div>
  );
}
