import { useId, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, File as FileIcon, Upload, X } from 'lucide-react';
import { formatBytes } from '../utils/download';

interface FileDropzoneProps {
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  files: File[];
  onFilesChange: (files: File[]) => void;
  title?: string;
  hint?: string;
  allowReorder?: boolean;
  error?: string | null;
}

export function FileDropzone({
  accept,
  multiple = false,
  maxSizeMB = 50,
  files,
  onFilesChange,
  title = 'Drop your file here or click to browse',
  hint,
  allowReorder = false,
  error: externalError,
}: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  function validateAndAdd(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);

    const acceptedTokens = accept
      ? accept
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      : [];

    const valid: File[] = [];
    for (const file of Array.from(fileList)) {
      if (file.size > maxSizeMB * 1024 * 1024) {
        setLocalError(`"${file.name}" exceeds the ${maxSizeMB} MB browser limit.`);
        continue;
      }
      if (acceptedTokens.length > 0) {
        const lowerName = file.name.toLowerCase();
        const lowerType = file.type.toLowerCase();
        const ok = acceptedTokens.some((tok) => {
          if (tok.startsWith('.')) return lowerName.endsWith(tok);
          if (tok.endsWith('/*')) return lowerType.startsWith(tok.slice(0, -1));
          return lowerType === tok;
        });
        if (!ok) {
          setLocalError(`Unsupported file type "${file.name}". Expected: ${accept}`);
          continue;
        }
      }
      valid.push(file);
    }

    if (valid.length === 0) return;
    if (multiple) onFilesChange([...files, ...valid]);
    else onFilesChange([valid[0]]);
  }

  function removeAt(idx: number) {
    onFilesChange(files.filter((_, i) => i !== idx));
  }

  function move(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[idx], next[target]] = [next[target], next[idx]];
    onFilesChange(next);
  }

  const displayError = externalError || localError;

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndAdd(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragging
            ? 'border-[#D71920] bg-[#FDF2F2]'
            : 'border-[#D4D4D4] bg-[#F5F5F5] hover:border-[#D71920]/60'
        }`}
      >
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            validateAndAdd(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
        />
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#D71920] shadow-xs">
          <Upload className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-base font-semibold text-[#1A1A1A]">{title}</p>
        <p className="mt-1 text-sm text-[#595959]">
          {hint || `${accept ? `Accepted: ${accept}` : 'Select a file from your device'} · Max ${maxSizeMB} MB`}
        </p>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#D71920] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] whitespace-nowrap"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {multiple && files.length > 0 ? 'Add More Files' : 'Select File'}
          </button>
        </div>
      </div>

      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#D71920]/30 bg-[#FDF2F2] px-4 py-3 text-sm text-[#A50F17]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{displayError}</span>
        </div>
      )}

      {files.length > 0 && (
        <ul className="divide-y divide-[#E5E5E5] rounded-xl border border-[#E5E5E5] bg-white">
          {files.map((file, idx) => (
            <li key={`${file.name}-${idx}-${file.size}`} className="flex items-center gap-3 px-4 py-3">
              <FileIcon className="h-5 w-5 shrink-0 text-[#D71920]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#1A1A1A]">{file.name}</p>
                <p className="text-xs text-[#595959] tabular-nums">{formatBytes(file.size)}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {allowReorder && files.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${file.name} up`}
                      className="rounded-md p-1.5 text-[#595959] hover:bg-[#F5F5F5] disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === files.length - 1}
                      aria-label={`Move ${file.name} down`}
                      className="rounded-md p-1.5 text-[#595959] hover:bg-[#F5F5F5] disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded-md p-1.5 text-[#595959] hover:bg-[#FDF2F2] hover:text-[#D71920]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
