import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ArrowUpRight, Download, Search, Upload } from 'lucide-react';
import { AppDetailModal } from './components/AppDetailModal';
import { AppVisualThumb } from './components/AppVisualThumb';
import { Header } from './components/Header';
import { UploadAppModal } from './components/UploadAppModal';
import { VaultSection } from './components/VaultSection';
import { CURATED_APPS } from './data/curatedApps';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  APP_CATEGORIES,
  type AppCategory,
  type FirestoreAppListing,
  type StoreAppItem,
  type VaultFileRecord,
} from './types/store';
import {
  computeSha256Hex,
  formatBytes,
  generateSafeId,
  stringToBase64,
  triggerBase64Download,
  triggerTextDownload,
} from './utils/fileCodec';

type FilterCategory = 'All' | AppCategory;
type SortMode = 'popular' | 'newest';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [communityApps, setCommunityApps] = useState<StoreAppItem[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);

  const [vaultFiles, setVaultFiles] = useState<VaultFileRecord[]>([]);
  const [loadingVault, setLoadingVault] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('popular');

  const [curatedDownloads, setCuratedDownloads] = useState<Record<string, number>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [activeApp, setActiveApp] = useState<StoreAppItem | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [savingVaultId, setSavingVaultId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadCommunityApps = useCallback(async () => {
    setLoadingApps(true);
    const appsPath = 'apps';
    try {
      const q = query(
        collection(db, appsPath),
        where('status', '==', 'published'),
        limit(40)
      );
      const snap = await getDocs(q);
      const items: StoreAppItem[] = snap.docs.map((d) => {
        const data = d.data() as Omit<FirestoreAppListing, 'id'>;
        return {
          id: d.id,
          name: data.name,
          version: data.version,
          category: data.category,
          summary: data.summary,
          description: data.description,
          fileName: data.fileName,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
          sha256: data.sha256,
          authorId: data.authorId,
          authorName: data.authorName,
          downloadCount: data.downloadCount ?? 0,
          createdAtMs: data.createdAt?.toMillis() ?? Date.now(),
          source: 'community',
        };
      });
      setCommunityApps(items);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, appsPath);
    } finally {
      setLoadingApps(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadCommunityApps();
  }, [authReady, loadCommunityApps]);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) {
      setVaultFiles([]);
      setLoadingVault(false);
      return;
    }

    setLoadingVault(true);
    const vaultPath = 'vaultFiles';
    const vaultQuery = query(
      collection(db, vaultPath),
      where('ownerId', '==', uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      vaultQuery,
      (snapshot) => {
        const files: VaultFileRecord[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || ''),
              fileName: String(data.fileName || ''),
              mimeType: String(data.mimeType || 'application/octet-stream'),
              sizeBytes: Number(data.sizeBytes || 0),
              sha256: String(data.sha256 || ''),
              base64Data: String(data.base64Data || ''),
              note: String(data.note || ''),
              createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setVaultFiles(files);
        setLoadingVault(false);
      },
      (error) => {
        setLoadingVault(false);
        handleFirestoreError(error, OperationType.LIST, vaultPath);
      }
    );

    return unsubscribe;
  }, [authReady, user?.uid]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to HACKERS with Firebase Auth.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in was cancelled.';
      showToast(msg);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Signed out of HACKERS.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign out.';
      showToast(msg);
    }
  };

  const allApps = useMemo(() => {
    const mergedCurated = CURATED_APPS.map((item) => ({
      ...item,
      downloadCount: item.downloadCount + (curatedDownloads[item.id] ?? 0),
    }));
    return [...communityApps, ...mergedCurated];
  }, [communityApps, curatedDownloads]);

  const filteredApps = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const list = allApps.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.summary.toLowerCase().includes(term) ||
        item.fileName.toLowerCase().includes(term) ||
        item.authorName.toLowerCase().includes(term);
      return matchesCat && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'newest') {
        return b.createdAtMs - a.createdAtMs;
      }
      return b.downloadCount - a.downloadCount;
    });
  }, [allApps, selectedCategory, searchQuery, sortMode]);

  const userPublishedApps = useMemo(() => {
    if (!user) return [];
    return communityApps.filter((app) => app.authorId === user.uid);
  }, [communityApps, user]);

  const totalDownloads = useMemo(() => {
    return allApps.reduce((sum, item) => sum + item.downloadCount, 0);
  }, [allApps]);

  const handleDownloadApp = async (app: StoreAppItem) => {
    setDownloadingId(app.id);
    try {
      if (app.source === 'curated' && app.bundleContent !== undefined) {
        triggerTextDownload(app.bundleContent, app.fileName, app.mimeType);
        setCuratedDownloads((prev) => ({
          ...prev,
          [app.id]: (prev[app.id] ?? 0) + 1,
        }));
        showToast(`Downloading ${app.fileName}`);
        return;
      }

      const filePath = `appFiles/${app.id}`;
      let payloadSnap;
      try {
        payloadSnap = await getDoc(doc(db, 'appFiles', app.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, filePath);
      }

      if (!payloadSnap.exists()) {
        showToast('Package payload not found in cloud storage.');
        return;
      }

      const payload = payloadSnap.data();
      triggerBase64Download(
        String(payload.base64Data),
        String(payload.fileName || app.fileName),
        String(payload.mimeType || app.mimeType)
      );
      showToast(`Downloading ${app.fileName}`);

      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'apps', app.id), {
            downloadCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          setCommunityApps((prev) =>
            prev.map((item) =>
              item.id === app.id
                ? { ...item, downloadCount: item.downloadCount + 1 }
                : item
            )
          );
          setActiveApp((prev) =>
            prev && prev.id === app.id
              ? { ...prev, downloadCount: prev.downloadCount + 1 }
              : prev
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `apps/${app.id}`);
        }
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSaveAppToVault = async (app: StoreAppItem) => {
    if (!user) {
      await handleSignIn();
      return;
    }

    setSavingVaultId(app.id);
    const vaultId = generateSafeId('vault');
    try {
      let base64Data = '';
      let sizeBytes = app.sizeBytes;
      let sha256 = app.sha256;

      if (app.source === 'curated' && app.bundleContent !== undefined) {
        base64Data = stringToBase64(app.bundleContent);
        const enc = new TextEncoder().encode(app.bundleContent);
        sizeBytes = enc.byteLength;
        sha256 = await computeSha256Hex(
          enc.buffer.slice(enc.byteOffset, enc.byteOffset + enc.byteLength)
        );
      } else {
        let payloadSnap;
        try {
          payloadSnap = await getDoc(doc(db, 'appFiles', app.id));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `appFiles/${app.id}`);
        }
        if (!payloadSnap.exists()) {
          showToast('Unable to locate package data for vault backup.');
          return;
        }
        const data = payloadSnap.data();
        base64Data = String(data.base64Data);
        sizeBytes = Number(data.sizeBytes);
        sha256 = String(data.sha256);
      }

      await setDoc(doc(db, 'vaultFiles', vaultId), {
        ownerId: user.uid,
        fileName: app.fileName.slice(0, 120),
        mimeType: app.mimeType.slice(0, 100),
        sizeBytes,
        sha256,
        base64Data,
        note: `Saved from hackers.com · ${app.name} v${app.version}`.slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      showToast(`Saved "${app.fileName}" to your Firebase Vault.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `vaultFiles/${vaultId}`);
    } finally {
      setSavingVaultId(null);
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#111315]">
      <Header
        user={user}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onOpenUpload={() => setUploadModalOpen(true)}
      />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-10 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 bg-white border border-black/10 rounded-lg p-8 sm:p-10 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-[#1D4ED8] tracking-wide">
                  hackers.com · Independent Software Exchange
                </div>
                <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#111315] leading-[1.08] [text-wrap:balance]">
                  Ship tools fast. Download verified builds.
                </h1>
                <p className="mt-5 text-base text-[#4B5563] leading-relaxed max-w-xl">
                  HACKERS is the developer app store at hackers.com. Publish utilities directly from your browser, verify every release with SHA-256 checksums, and save files to your private Firebase Vault.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#store"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#111315] rounded-md hover:bg-black/85 transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Store
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Upload App
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-lg overflow-hidden border border-black/10 bg-[#EFEFEA] min-h-[280px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_hackers_store_1797570992213.jpg"
                  alt="HACKERS studio workstation showcasing developer tools on hackers.com"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-10 bg-[#EFEFEA]">
                  <div className="text-center">
                    <div className="font-display text-3xl font-bold text-[#111315]">
                      HACKERS
                    </div>
                    <div className="mt-1 font-mono text-sm text-[#4B5563]">
                      hackers.com
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-black/10 rounded-lg px-5 py-4">
              <div className="text-xs text-[#6B7280]">Published Apps</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#111315] tabular-nums">
                {allApps.length}
              </div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg px-5 py-4">
              <div className="text-xs text-[#6B7280]">Total Downloads</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#111315] tabular-nums">
                {totalDownloads.toLocaleString()}
              </div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg px-5 py-4">
              <div className="text-xs text-[#6B7280]">Integrity Standard</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#111315]">
                SHA-256
              </div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg px-5 py-4">
              <div className="text-xs text-[#6B7280]">Cloud File Auth</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#111315]">
                {user ? 'Connected' : 'Firebase'}
              </div>
            </div>
          </div>
        </section>

        {/* Store Catalog Section */}
        <section id="store" className="max-w-7xl mx-auto px-6 py-12 border-t border-black/10">
          <div
            id="categories"
            className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8"
          >
            <div
              role="tablist"
              aria-label="App Categories"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEFEA] rounded-lg w-fit"
            >
              {(['All', ...APP_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#111315] shadow-xs'
                        : 'text-[#4B5563] hover:text-[#111315]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search apps or files..."
                  aria-label="Search apps"
                  className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
                />
              </div>

              <select
                aria-label="Sort apps"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="px-3 py-2 text-sm bg-white border border-black/15 rounded-md focus:outline-2 focus:outline-[#1D4ED8]"
              >
                <option value="popular">Most Downloaded</option>
                <option value="newest">Newest Releases</option>
              </select>
            </div>
          </div>

          {loadingApps && communityApps.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="bg-white border border-black/10 rounded-lg h-80 animate-pulse"
                />
              ))}
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="bg-white border border-black/10 rounded-lg p-12 text-center">
              <h3 className="text-base font-semibold text-[#111315]">
                No matching apps found
              </h3>
              <p className="mt-1 text-sm text-[#6B7280]">
                Try clearing your search filter or upload a new build to HACKERS.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-[#111315] bg-[#EFEFEA] rounded-md hover:bg-black/10 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredApps.map((app) => (
                <article
                  key={app.id}
                  className="group bg-white border border-black/10 rounded-lg overflow-hidden flex flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setActiveApp(app)}
                    className="text-left focus-visible:outline-2 focus-visible:outline-[#1D4ED8] cursor-pointer"
                  >
                    <AppVisualThumb
                      name={app.name}
                      fileName={app.fileName}
                      category={app.category}
                      imageUrl={app.imageUrl}
                    />
                  </button>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280]">
                        <span>{app.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">v{app.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatBytes(app.sizeBytes)}
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold text-[#111315] tracking-tight">
                        <button
                          type="button"
                          onClick={() => setActiveApp(app)}
                          className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                        >
                          {app.name}
                        </button>
                      </h3>

                      <p className="mt-1.5 text-sm text-[#4B5563] line-clamp-2 leading-relaxed">
                        {app.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-black/8 flex items-center justify-between gap-3">
                      <div className="min-w-0 text-xs text-[#6B7280]">
                        <div className="truncate font-medium text-[#111315]">
                          {app.authorName}
                        </div>
                        <div className="font-mono tabular-nums">
                          {app.downloadCount.toLocaleString()} downloads
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveApp(app)}
                          className="px-3 py-2 text-xs font-medium text-[#111315] bg-[#F7F7F5] border border-black/10 rounded-md hover:bg-[#EFEFEA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadApp(app)}
                          disabled={downloadingId === app.id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {downloadingId === app.id ? 'Saving...' : 'Download'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Firebase Auth File Vault Section */}
        <VaultSection
          user={user}
          vaultFiles={vaultFiles}
          userApps={userPublishedApps}
          loadingVault={loadingVault}
          onSignIn={() => void handleSignIn()}
          onDownloadApp={(app) => void handleDownloadApp(app)}
          onVaultChanged={(msg) => {
            showToast(msg);
            void loadCommunityApps();
          }}
        />
      </main>

      <footer className="border-t border-black/10 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B7280]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-[#111315]">
              HACKERS
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">hackers.com</span>
          </div>

          <div className="flex items-center gap-6">
            <a href="#store" className="hover:text-[#111315] transition-colors">
              Store
            </a>
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Upload App
            </button>
            <a href="#vault" className="hover:text-[#111315] transition-colors">
              My Vault
            </a>
          </div>
        </div>
      </footer>

      <AppDetailModal
        app={activeApp}
        isSignedIn={Boolean(user)}
        isDownloading={activeApp ? downloadingId === activeApp.id : false}
        isSavingVault={activeApp ? savingVaultId === activeApp.id : false}
        onClose={() => setActiveApp(null)}
        onDownload={(app) => void handleDownloadApp(app)}
        onSaveToVault={(app) => void handleSaveAppToVault(app)}
      />

      <UploadAppModal
        isOpen={uploadModalOpen}
        user={user}
        onClose={() => setUploadModalOpen(false)}
        onSignIn={() => void handleSignIn()}
        onUploaded={(appName) => {
          showToast(`Published "${appName}" to hackers.com`);
          void loadCommunityApps();
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#111315] text-white px-4 py-3 rounded-md shadow-lg text-xs font-medium border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
