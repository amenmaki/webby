import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { Download, FolderLock, Trash2, UploadCloud } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  STORE_CONSTRAINTS,
  type StoreAppItem,
  type VaultFileRecord,
} from '../types/store';
import {
  formatBytes,
  generateSafeId,
  readFileForCloud,
  triggerBase64Download,
  type EncodedFileResult,
} from '../utils/fileCodec';

interface VaultSectionProps {
  user: User | null;
  vaultFiles: VaultFileRecord[];
  userApps: StoreAppItem[];
  loadingVault: boolean;
  onSignIn: () => void;
  onDownloadApp: (app: StoreAppItem) => void;
  onVaultChanged: (message: string) => void;
}

export function VaultSection({
  user,
  vaultFiles,
  userApps,
  loadingVault,
  onSignIn,
  onDownloadApp,
  onVaultChanged,
}: VaultSectionProps) {
  const [selectedFile, setSelectedFile] = useState<EncodedFileResult | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const encoded = await readFileForCloud(file);
      setSelectedFile(encoded);
    } catch (err) {
      setSelectedFile(null);
      setError(err instanceof Error ? err.message : 'Unable to read file.');
    }
  };

  const handleSaveToVault = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !selectedFile) return;

    const cleanNote = note.trim().slice(0, STORE_CONSTRAINTS.NOTE_MAX);
    const fileId = generateSafeId('vault');
    setSaving(true);
    setError(null);

    try {
      await setDoc(doc(db, 'vaultFiles', fileId), {
        ownerId: user.uid,
        fileName: selectedFile.fileName,
        mimeType: selectedFile.mimeType,
        sizeBytes: selectedFile.sizeBytes,
        sha256: selectedFile.sha256,
        base64Data: selectedFile.base64Data,
        note: cleanNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSelectedFile(null);
      setNote('');
      onVaultChanged(`Saved "${selectedFile.fileName}" to your Firebase Vault.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `vaultFiles/${fileId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVaultFile = async (file: VaultFileRecord) => {
    try {
      await deleteDoc(doc(db, 'vaultFiles', file.id));
      onVaultChanged(`Removed "${file.fileName}" from your Vault.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `vaultFiles/${file.id}`);
    }
  };

  const handleDeletePublishedApp = async (app: StoreAppItem) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'apps', app.id));
      batch.delete(doc(db, 'appFiles', app.id));
      await batch.commit();
      onVaultChanged(`Removed "${app.name}" from HACKERS Store.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `apps/${app.id}`);
    }
  };

  return (
    <section id="vault" className="max-w-7xl mx-auto px-6 py-16 border-t border-black/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111315]">
            Firebase File Vault
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5563] max-w-2xl">
            Save private files, builds, and scripts directly to your Firebase Auth account and manage apps you published to hackers.com.
          </p>
        </div>
        {user && (
          <div className="text-xs font-mono text-[#4B5563] tabular-nums">
            {vaultFiles.length} saved {vaultFiles.length === 1 ? 'file' : 'files'} · {userApps.length} published {userApps.length === 1 ? 'app' : 'apps'}
          </div>
        )}
      </div>

      {!user ? (
        <div className="bg-white border border-black/10 rounded-lg p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-md bg-[#EFEFEA] border border-black/10 flex items-center justify-center shrink-0">
              <FolderLock className="w-5 h-5 text-[#1D4ED8]" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#111315]">
                Sign in to unlock your private Cloud Vault
              </h3>
              <p className="mt-1 text-sm text-[#4B5563] max-w-xl">
                Files saved to your vault are encrypted in transit and accessible only to your authenticated Google account across sessions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveToVault}
            className="lg:col-span-4 bg-white border border-black/10 rounded-lg p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-[#111315]">
              Save File to Cloud
            </h3>
            {error && (
              <div
                role="alert"
                className="px-3 py-2 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
              >
                {error}
              </div>
            )}

            <label className="flex flex-col items-center justify-center px-4 py-6 border border-dashed border-black/25 rounded-md bg-[#F7F7F5] hover:bg-[#EFEFEA] transition-colors cursor-pointer text-center">
              <UploadCloud className="w-5 h-5 text-[#1D4ED8] mb-2" />
              {selectedFile ? (
                <span className="text-xs font-mono font-medium text-[#111315] break-all">
                  {selectedFile.fileName} ({formatBytes(selectedFile.sizeBytes)})
                </span>
              ) : (
                <span className="text-xs text-[#4B5563]">
                  Select any file up to 512 KB to save
                </span>
              )}
              <input
                type="file"
                className="sr-only"
                onChange={(e) => void handleFileChange(e.target.files?.[0])}
              />
            </label>

            <div>
              <label
                htmlFor="vault-note-input"
                className="block text-xs font-semibold text-[#111315] mb-1.5"
              >
                Note (optional)
              </label>
              <input
                id="vault-note-input"
                type="text"
                maxLength={STORE_CONSTRAINTS.NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Build key backup or release config"
                className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedFile || saving}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#111315] rounded-md hover:bg-black/85 disabled:opacity-40 transition-colors cursor-pointer"
            >
              {saving ? 'Saving to Firebase...' : 'Save File'}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-black/10 rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-black/8 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#111315]">
                  Saved Private Files
                </h3>
                <span className="text-xs font-mono text-[#6B7280] tabular-nums">
                  {vaultFiles.length} total
                </span>
              </div>

              {loadingVault ? (
                <div className="p-6 text-sm text-[#6B7280]">Loading your saved files...</div>
              ) : vaultFiles.length === 0 ? (
                <div className="p-6 text-sm text-[#6B7280]">
                  No files saved in your vault yet. Upload a file on the left or save any app from the store.
                </div>
              ) : (
                <ul className="divide-y divide-black/8">
                  {vaultFiles.map((file) => (
                    <li
                      key={file.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111315] font-mono truncate">
                          {file.fileName}
                        </div>
                        <div className="mt-0.5 text-xs text-[#6B7280] flex flex-wrap items-center gap-2">
                          <span className="font-mono tabular-nums">{formatBytes(file.sizeBytes)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{file.sha256.slice(0, 12)}</span>
                          {file.note && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-xs">{file.note}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            triggerBase64Download(file.base64Data, file.fileName, file.mimeType)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteVaultFile(file)}
                          aria-label={`Delete ${file.fileName}`}
                          className="p-2 text-[#6B7280] hover:text-[#DC2626] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {userApps.length > 0 && (
              <div className="bg-white border border-black/10 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-black/8 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#111315]">
                    Your Published Store Apps
                  </h3>
                  <span className="text-xs font-mono text-[#6B7280] tabular-nums">
                    {userApps.length} published
                  </span>
                </div>
                <ul className="divide-y divide-black/8">
                  {userApps.map((app) => (
                    <li
                      key={app.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111315] truncate">
                          {app.name}
                        </div>
                        <div className="mt-0.5 text-xs text-[#6B7280] flex flex-wrap items-center gap-2">
                          <span>{app.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">v{app.version}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{app.downloadCount} downloads</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDownloadApp(app)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#111315] bg-[#F7F7F5] border border-black/15 rounded-md hover:bg-[#EFEFEA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePublishedApp(app)}
                          aria-label={`Remove ${app.name} from store`}
                          className="p-2 text-[#6B7280] hover:text-[#DC2626] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
