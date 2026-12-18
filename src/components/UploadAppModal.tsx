import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Upload, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  APP_CATEGORIES,
  STORE_CONSTRAINTS,
  type AppCategory,
} from '../types/store';
import {
  formatBytes,
  generateSafeId,
  readFileForCloud,
  type EncodedFileResult,
} from '../utils/fileCodec';

interface UploadAppModalProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onSignIn: () => void;
  onUploaded: (appName: string) => void;
}

export function UploadAppModal({
  isOpen,
  user,
  onClose,
  onSignIn,
  onUploaded,
}: UploadAppModalProps) {
  const [name, setName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [category, setCategory] = useState<AppCategory>('Developer Tools');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [encodedFile, setEncodedFile] = useState<EncodedFileResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const result = await readFileForCloud(file);
      setEncodedFile(result);
      if (!name.trim()) {
        const base = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        setName(base.slice(0, STORE_CONSTRAINTS.NAME_MAX));
      }
    } catch (err) {
      setEncodedFile(null);
      setError(err instanceof Error ? err.message : 'Unable to read selected file.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in with Google to publish an app.');
      return;
    }

    const cleanName = name.trim();
    const cleanVersion = version.trim();
    const cleanSummary = summary.trim();
    const cleanDescription = description.trim();

    if (
      cleanName.length < STORE_CONSTRAINTS.NAME_MIN ||
      cleanName.length > STORE_CONSTRAINTS.NAME_MAX
    ) {
      setError(`App name must be ${STORE_CONSTRAINTS.NAME_MIN}–${STORE_CONSTRAINTS.NAME_MAX} characters.`);
      return;
    }
    if (
      cleanVersion.length < STORE_CONSTRAINTS.VERSION_MIN ||
      cleanVersion.length > STORE_CONSTRAINTS.VERSION_MAX ||
      !STORE_CONSTRAINTS.VERSION_PATTERN.test(cleanVersion)
    ) {
      setError('Version may only contain letters, numbers, dots, underscores, or hyphens.');
      return;
    }
    if (
      cleanSummary.length < STORE_CONSTRAINTS.SUMMARY_MIN ||
      cleanSummary.length > STORE_CONSTRAINTS.SUMMARY_MAX
    ) {
      setError(`Summary must be ${STORE_CONSTRAINTS.SUMMARY_MIN}–${STORE_CONSTRAINTS.SUMMARY_MAX} characters.`);
      return;
    }
    if (
      cleanDescription.length < STORE_CONSTRAINTS.DESCRIPTION_MIN ||
      cleanDescription.length > STORE_CONSTRAINTS.DESCRIPTION_MAX
    ) {
      setError(
        `Description must be ${STORE_CONSTRAINTS.DESCRIPTION_MIN}–${STORE_CONSTRAINTS.DESCRIPTION_MAX} characters.`
      );
      return;
    }
    if (!encodedFile) {
      setError('Please select an app package or file to upload (max 512 KB).');
      return;
    }

    setSubmitting(true);
    setError(null);

    const appId = generateSafeId('app');
    const authorName = (user.displayName || 'Developer')
      .trim()
      .slice(0, STORE_CONSTRAINTS.AUTHOR_NAME_MAX);

    try {
      const batch = writeBatch(db);
      const appRef = doc(db, 'apps', appId);
      const fileRef = doc(db, 'appFiles', appId);

      batch.set(appRef, {
        name: cleanName,
        version: cleanVersion,
        category,
        summary: cleanSummary,
        description: cleanDescription,
        fileName: encodedFile.fileName,
        mimeType: encodedFile.mimeType,
        sizeBytes: encodedFile.sizeBytes,
        sha256: encodedFile.sha256,
        authorId: user.uid,
        authorName,
        downloadCount: 0,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(fileRef, {
        appId,
        ownerId: user.uid,
        fileName: encodedFile.fileName,
        mimeType: encodedFile.mimeType,
        sizeBytes: encodedFile.sizeBytes,
        sha256: encodedFile.sha256,
        base64Data: encodedFile.base64Data,
        isPublic: true,
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      setName('');
      setVersion('1.0.0');
      setSummary('');
      setDescription('');
      setEncodedFile(null);
      onUploaded(cleanName);
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `apps/${appId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div
        className="w-full max-w-xl bg-white border border-black/15 rounded-lg overflow-hidden shadow-xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-black/10 flex items-center justify-between gap-4">
          <div>
            <h2
              id="upload-modal-title"
              className="font-display text-xl font-bold text-[#111315]"
            >
              Upload App to HACKERS
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Publish software packages directly to hackers.com with verified SHA-256 checksums.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-2 text-[#6B7280] hover:text-[#111315] rounded-md hover:bg-[#F7F7F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user ? (
          <div className="p-8 text-center space-y-4">
            <p className="text-sm text-[#374151] max-w-sm mx-auto leading-relaxed">
              Sign in with Firebase Auth to publish apps to the store and keep your uploaded packages linked to your account.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            {error && (
              <div
                role="alert"
                className="px-4 py-3 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
              >
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#111315] mb-1.5">
                Package File (up to 512 KB)
              </label>
              <label className="flex flex-col items-center justify-center px-4 py-5 border border-dashed border-black/25 rounded-md bg-[#F7F7F5] hover:bg-[#EFEFEA] transition-colors cursor-pointer text-center">
                <Upload className="w-5 h-5 text-[#1D4ED8] mb-2" />
                {encodedFile ? (
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium text-[#111315] font-mono">
                      {encodedFile.fileName} · {formatBytes(encodedFile.sizeBytes)}
                    </div>
                    <div className="text-[11px] font-mono text-[#6B7280] truncate max-w-md">
                      SHA-256: {encodedFile.sha256.slice(0, 24)}...
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-[#4B5563]">
                    Click to select .zip, .js, .py, .sh, .html, .json, or installer file
                  </span>
                )}
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => void handleFilePick(e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="app-name-input"
                  className="block text-xs font-semibold text-[#111315] mb-1.5"
                >
                  App Name
                </label>
                <input
                  id="app-name-input"
                  type="text"
                  required
                  maxLength={STORE_CONSTRAINTS.NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Port Scanner Pro"
                  className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
                />
              </div>

              <div>
                <label
                  htmlFor="app-version-input"
                  className="block text-xs font-semibold text-[#111315] mb-1.5"
                >
                  Version
                </label>
                <input
                  id="app-version-input"
                  type="text"
                  required
                  maxLength={STORE_CONSTRAINTS.VERSION_MAX}
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="app-category-select"
                className="block text-xs font-semibold text-[#111315] mb-1.5"
              >
                Category
              </label>
              <select
                id="app-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as AppCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
              >
                {APP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="app-summary-input"
                className="block text-xs font-semibold text-[#111315] mb-1.5"
              >
                Short Summary
              </label>
              <input
                id="app-summary-input"
                type="text"
                required
                maxLength={STORE_CONSTRAINTS.SUMMARY_MAX}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="One-line summary for the store grid"
                className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>

            <div>
              <label
                htmlFor="app-desc-input"
                className="block text-xs font-semibold text-[#111315] mb-1.5"
              >
                Description & Usage
              </label>
              <textarea
                id="app-desc-input"
                rows={3}
                required
                maxLength={STORE_CONSTRAINTS.DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what this app does and how to run it..."
                className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-black/15 rounded-md hover:bg-[#F7F7F5] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting ? 'Publishing...' : 'Publish App'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
