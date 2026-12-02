import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BlockType,
  CustomFontItem,
  EditorBlock,
  EditorViewMode,
  ExportMode,
  FontTarget,
  ImageSlot,
  PostDocument,
  PostStatus,
  SidebarTab,
  TypographySettings,
} from '@editor/model/editor.model';
import {
  BUILTIN_CODE_FONTS,
  BUILTIN_PROSE_FONTS,
  PENDING_STYLE_KEY,
  editorDocumentService,
} from '@editor/service/editor-document.service';
import { coreStorageService } from '@core/service/core-storage.service';
import { apiClient } from '@shared/service/api-client.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

const AUTOSAVE_MS = 1200;

const docKey = (d: PostDocument) => JSON.stringify(d);

export function useEditorViewModel(
  onNotify: (text: string) => void,
  postId: number | null,
  onPostIdChange: (id: number | null) => void,
) {
  const [doc, setDoc] = useState<PostDocument>(() => editorDocumentService.blankDocument());
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('publish');
  const [saveLabel, setSaveLabel] = useState<string>('○ Sin guardar');

  const [vpPreset, setVpPreset] = useState<string>('760xauto');
  const [vpWidth, setVpWidth] = useState<string>('760px');
  const [vpHeight, setVpHeight] = useState<string>('auto');

  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportMode, setExportMode] = useState<ExportMode>('md');

  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<{
    blockId: string;
    position: 'above' | 'below';
  } | null>(null);

  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [activePreviewEditKey, setActivePreviewEditKey] = useState<string | null>(null);

  // --- estado de guardado (refs: no deben provocar renders ni quedar "viejos" dentro de timers) ---
  const docRef = useRef<PostDocument>(doc);
  const loadedIdRef = useRef<number | null | undefined>(undefined); // id del documento que hay en pantalla
  const savedKeyRef = useRef<string>('');                            // contenido tal como está en el servidor
  const savingRef = useRef<boolean>(false);
  const queuedRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const onPostIdChangeRef = useRef(onPostIdChange);
  const onNotifyRef = useRef(onNotify);
  docRef.current = doc;
  onPostIdChangeRef.current = onPostIdChange;
  onNotifyRef.current = onNotify;

  const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const refreshCategories = useCallback(() => {
    editorDocumentService
      .fetchCategoryNames()
      .then(setCategoryOptions)
      .catch(() => undefined);
  }, []);

  /** Guarda en la API (crea si es nueva, actualiza si ya tiene id). Un guardado a la vez. */
  const saveNow = useCallback(async (explicit?: PostDocument): Promise<boolean> => {
    if (savingRef.current) {
      queuedRef.current = true;
      return false;
    }
    const toSave = explicit ?? docRef.current;
    if (docKey(toSave) === savedKeyRef.current) return true; // nada nuevo que guardar
    savingRef.current = true;
    setSaveLabel('○ Guardando...');
    try {
      const currentId = loadedIdRef.current ?? null;
      const saved = currentId
        ? await editorDocumentService.updatePost(currentId, toSave)
        : await editorDocumentService.createPost(toSave);
      loadedIdRef.current = saved.id;
      savedKeyRef.current = docKey(editorDocumentService.mergeServerResult(toSave, saved));
      setDoc((prev) => {
        const merged = editorDocumentService.mergeServerResult(prev, saved);
        return docKey(merged) === docKey(prev) ? prev : merged;
      });
      setSaveLabel(`● Guardado ${clock()}`);
      if (!currentId) onPostIdChangeRef.current(saved.id);
      refreshCategories();
      return true;
    } catch (e) {
      const msg = apiClient.describe(e);
      setSaveLabel('⚠ No se pudo guardar');
      onNotifyRef.current(`No se pudo guardar: ${msg}`);
      return false;
    } finally {
      savingRef.current = false;
      if (queuedRef.current) {
        queuedRef.current = false;
        void saveNow();
      }
    }
  }, [refreshCategories]);

  /** Pone un documento en pantalla como "ya guardado" (no dispara autoguardado). */
  const adopt = useCallback((next: PostDocument, id: number | null) => {
    // Estilo elegido en Plantillas ("Aplicar en Editor"): se aplica una sola vez
    const pending = coreStorageService.getItem<{ showToc: boolean; typography: Partial<TypographySettings> }>(PENDING_STYLE_KEY);
    savedKeyRef.current = docKey(next);
    loadedIdRef.current = id;
    let shown = next;
    if (pending) {
      shown = { ...next, showToc: pending.showToc, typography: { ...next.typography, ...pending.typography } };
      try {
        window.localStorage.removeItem(PENDING_STYLE_KEY);
      } catch {
        /* se ignora */
      }
    }
    docRef.current = shown; // la referencia debe coincidir YA con lo que se mostrará (evita guardar un borrador fantasma al desmontar)
    setDoc(shown);
    setLoadError('');
    setLoading(false);
    setSaveLabel(id ? '● Guardado' : '○ Sin guardar');
  }, []);

  // Carga la entrada pedida (o una en blanco). Antes guarda lo pendiente de la entrada anterior.
  useEffect(() => {
    if (loadedIdRef.current !== undefined && postId === loadedIdRef.current) return; // ya es la que se muestra
    let cancelled = false;
    (async () => {
      if (loadedIdRef.current !== undefined && docKey(docRef.current) !== savedKeyRef.current) {
        await saveNow();
      }
      if (cancelled) return;
      setLoading(true);
      if (postId === null) {
        adopt(editorDocumentService.blankDocument(docRef.current.typography), null);
        return;
      }
      try {
        const loaded = await editorDocumentService.fetchPost(postId);
        if (!cancelled) adopt(loaded, postId);
      } catch (e) {
        if (cancelled) return;
        setLoadError(apiClient.describe(e));
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [postId, adopt, saveNow]);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  useEffect(() => {
    editorDocumentService.applyTypographyToDom(doc.typography);
  }, [doc.typography]);

  // Autoguardado: tras un momento sin escribir
  useEffect(() => {
    if (loading || loadedIdRef.current === undefined) return;
    if (docKey(doc) === savedKeyRef.current) return;
    setSaveLabel('○ Cambios sin guardar');
    timerRef.current = window.setTimeout(() => void saveNow(), AUTOSAVE_MS);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [doc, loading, saveNow]);

  // Guardar con Ctrl/Cmd+S
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveNow().then((ok) => ok && onNotifyRef.current('Entrada guardada'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saveNow]);

  // Avisa si intentas cerrar la pestaña con cambios sin guardar, y guarda al salir del editor
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (loadedIdRef.current !== undefined && docKey(docRef.current) !== savedKeyRef.current) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (loadedIdRef.current !== undefined && docKey(docRef.current) !== savedKeyRef.current) {
        void saveNow(); // al cambiar de módulo no se pierde lo escrito
      }
    };
  }, [saveNow]);

  const stats = useMemo(() => editorDocumentService.computeStats(doc), [doc]);

  const headings = useMemo(
    () => doc.blocks.filter((b) => (b.type === 'h2' || b.type === 'h3') && (b.text || '').trim()),
    [doc.blocks],
  );

  const allProseFonts = useMemo(() => {
    const custom = (doc.typography.customFonts || [])
      .filter((f) => f.target === 'prose')
      .map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', sans-serif` }));
    return [...BUILTIN_PROSE_FONTS, ...custom];
  }, [doc.typography.customFonts]);

  const allCodeFonts = useMemo(() => {
    const custom = (doc.typography.customFonts || [])
      .filter((f) => f.target === 'code')
      .map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', monospace` }));
    return [...BUILTIN_CODE_FONTS, ...custom];
  }, [doc.typography.customFonts]);

  const exportContent = useMemo(
    () =>
      exportMode === 'md'
        ? editorDocumentService.toMarkdown(doc)
        : JSON.stringify(doc, null, 2),
    [doc, exportMode],
  );

  const updateDoc = useCallback((updater: (prev: PostDocument) => PostDocument) => {
    setDoc(updater);
  }, []);

  const cycleStatus = useCallback(() => {
    const order: PostStatus[] = ['draft', 'review', 'published'];
    setDoc((prev) => {
      const next = order[(order.indexOf(prev.status) + 1) % order.length];
      return { ...prev, status: next };
    });
  }, []);

  /** Publicar = marcar como publicado y guardar YA (el blog público se actualiza al "Publicar blog"). */
  const publishPost = useCallback(async () => {
    const current = docRef.current;
    const next: PostDocument = {
      ...current,
      status: 'published',
      slug: current.slug || sharedUtilsService.slugify(current.title),
    };
    if (!next.title.trim()) {
      onNotifyRef.current('Escribe un título antes de publicar');
      return;
    }
    setDoc(next);
    docRef.current = next;
    // Si hay un guardado en curso, se espera a que termine antes de publicar
    while (savingRef.current) await new Promise((r) => window.setTimeout(r, 50));
    if (await saveNow(next)) {
      onNotifyRef.current('Entrada publicada. Usa "Publicar blog" para actualizar el sitio.');
    }
  }, [saveNow]);

  const createNewBlankPost = useCallback(async () => {
    if (docKey(docRef.current) !== savedKeyRef.current) await saveNow();
    adopt(editorDocumentService.blankDocument(docRef.current.typography), null);
    onPostIdChangeRef.current(null);
    onNotifyRef.current('Nuevo borrador creado');
  }, [adopt, saveNow]);

  // Cover actions
  const setCoverImageUrl = useCallback(
    (url: string, notifyMsg?: string) => {
      setDoc((prev) => ({ ...prev, coverImage: url }));
      if (notifyMsg) onNotify(notifyMsg);
    },
    [onNotify],
  );

  const uploadCoverFile = useCallback(
    async (file: File) => {
      const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
      setDoc((prev) => ({ ...prev, coverImage: dataUrl }));
      onNotify('Imagen de portada cargada');
    },
    [onNotify],
  );

  const clearCoverImage = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverImage: '' }));
    onNotify('Imagen de portada quitada');
  }, [onNotify]);

  const deleteCoverSection = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverEnabled: false, coverImage: '' }));
    onNotify('Sección de portada eliminada');
  }, [onNotify]);

  const restoreCoverSection = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverEnabled: true }));
  }, []);

  // Block actions
  const addBlock = useCallback((type: BlockType, index?: number) => {
    const nextBlock = editorDocumentService.createBlock(type);
    setDoc((prev) => {
      const blocks = [...prev.blocks];
      const targetIndex = typeof index === 'number' ? index : blocks.length;
      blocks.splice(targetIndex, 0, nextBlock);
      return { ...prev, blocks };
    });
    setFocusedBlockId(nextBlock.id);
    return nextBlock.id;
  }, []);

  const updateBlock = useCallback(
    (blockId: string, updater: (block: EditorBlock) => EditorBlock) => {
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
      }));
    },
    [],
  );

  const moveBlock = useCallback((index: number, direction: -1 | 1) => {
    setDoc((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const blocks = [...prev.blocks];
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...prev, blocks };
    });
  }, []);

  const duplicateBlock = useCallback((index: number) => {
    setDoc((prev) => {
      const copy = sharedUtilsService.clone(prev.blocks[index]);
      copy.id = sharedUtilsService.uid('b');
      const blocks = [...prev.blocks];
      blocks.splice(index + 1, 0, copy);
      return { ...prev, blocks };
    });
  }, []);

  const deleteBlock = useCallback(
    (index: number) => {
      setDoc((prev) => {
        if (prev.blocks.length <= 1) {
          onNotify('El artículo debe tener al menos un bloque');
          return prev;
        }
        const blocks = prev.blocks.filter((_, idx) => idx !== index);
        return { ...prev, blocks };
      });
    },
    [onNotify],
  );

  const reorderBlockByDrop = useCallback(
    (sourceId: string, targetId: string, position: 'above' | 'below') => {
      if (!sourceId || sourceId === targetId) return;
      setDoc((prev) => {
        const blocks = [...prev.blocks];
        const fromIdx = blocks.findIndex((b) => b.id === sourceId);
        if (fromIdx === -1) return prev;
        const [moved] = blocks.splice(fromIdx, 1);
        let toIdx = blocks.findIndex((b) => b.id === targetId);
        if (toIdx === -1) return prev;
        if (position === 'below') toIdx += 1;
        blocks.splice(toIdx, 0, moved);
        return { ...prev, blocks };
      });
      onNotify('Sección reordenada');
    },
    [onNotify],
  );

  // Image slot actions inside image blocks
  const addImageSlot = useCallback((blockId: string) => {
    const slot = editorDocumentService.createImageSlot();
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, images: [...(b.images || []), slot] } : b,
      ),
    }));
  }, []);

  const updateImageSlot = useCallback(
    (blockId: string, imageId: string, updater: (slot: ImageSlot) => ImageSlot) => {
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                images: (b.images || []).map((img) =>
                  img.id === imageId ? updater(img) : img,
                ),
              }
            : b,
        ),
      }));
    },
    [],
  );

  const removeImageSlot = useCallback((blockId: string, imageId: string) => {
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const remaining = (b.images || []).filter((img) => img.id !== imageId);
        return {
          ...b,
          images: remaining.length ? remaining : [editorDocumentService.createImageSlot()],
        };
      }),
    }));
  }, []);

  // Tags actions
  const addTag = useCallback((rawTag: string) => {
    const tag = rawTag.trim().toLowerCase().replace(/,/g, '');
    if (!tag) return;
    setDoc((prev) => {
      if (prev.tags.includes(tag)) return prev;
      return { ...prev, tags: [...prev.tags, tag] };
    });
  }, []);

  const removeTag = useCallback((tagIndex: number) => {
    setDoc((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== tagIndex),
    }));
  }, []);

  // Typography & Fonts
  const updateTypography = useCallback(
    (patch: Partial<TypographySettings>) => {
      setDoc((prev) => ({
        ...prev,
        typography: { ...prev.typography, ...patch },
      }));
    },
    [],
  );

  const importGoogleFont = useCallback(
    (rawInput: string, target: FontTarget) => {
      const raw = rawInput.trim();
      if (!raw) return;
      let url = raw;
      let name = raw;
      if (raw.startsWith('http')) {
        const match = raw.match(/family=([^:&]+)/);
        name = match ? decodeURIComponent(match[1]).replace(/\+/g, ' ') : 'CustomFont';
      } else {
        const encoded = encodeURIComponent(raw).replace(/%20/g, '+');
        url = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700&display=swap`;
      }

      const fontItem: CustomFontItem = {
        id: sharedUtilsService.uid('f'),
        name,
        target,
        sourceType: 'google',
        value: url,
      };

      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: [...prev.typography.customFonts, fontItem],
          ...(target === 'code'
            ? { codeFont: `'${name}', monospace` }
            : {
                bodyFont: `'${name}', sans-serif`,
                headingFont: `'${name}', sans-serif`,
              }),
        },
      }));
      onNotify(`Fuente "${name}" importada`);
    },
    [onNotify],
  );

  const importLocalFontFile = useCallback(
    async (file: File, customName: string, target: FontTarget) => {
      const name = (customName.trim() || file.name.replace(/\.[^.]+$/, '')).replace(/['"]/g, '');
      const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
      const fontItem: CustomFontItem = {
        id: sharedUtilsService.uid('f'),
        name,
        target,
        sourceType: 'file',
        value: dataUrl,
      };

      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: [...prev.typography.customFonts, fontItem],
          ...(target === 'code'
            ? { codeFont: `'${name}', monospace` }
            : {
                bodyFont: `'${name}', sans-serif`,
                headingFont: `'${name}', sans-serif`,
              }),
        },
      }));
      onNotify(`Fuente local "${name}" instalada`);
    },
    [onNotify],
  );

  const removeCustomFont = useCallback(
    (fontId: string) => {
      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: prev.typography.customFonts.filter((f) => f.id !== fontId),
        },
      }));
      onNotify('Fuente eliminada');
    },
    [onNotify],
  );

  // Viewport controls
  const applyVpPreset = useCallback((preset: string) => {
    setVpPreset(preset);
    if (preset === 'custom') return;
    const [w, h] = preset.split('x');
    setVpWidth(w.includes('%') || w.includes('px') ? w : `${w}px`);
    setVpHeight(h === 'auto' ? 'auto' : `${h}px`);
  }, []);

  const resetVpPreset = useCallback(() => {
    setVpPreset('760xauto');
    setVpWidth('760px');
    setVpHeight('auto');
  }, []);

  // Export actions
  const copyExport = useCallback(async () => {
    const ok = await sharedUtilsService.copyText(exportContent);
    if (ok) onNotify('Contenido exportado copiado');
  }, [exportContent, onNotify]);

  const downloadExport = useCallback(() => {
    const ext = exportMode === 'md' ? 'md' : 'json';
    const slug = doc.slug || sharedUtilsService.slugify(doc.title);
    sharedUtilsService.downloadFile(exportContent, `${slug}.${ext}`);
  }, [doc.slug, doc.title, exportContent, exportMode]);

  return {
    doc,
    updateDoc,
    viewMode,
    setViewMode,
    sidebarCollapsed,
    setSidebarCollapsed,
    sidebarTab,
    setSidebarTab,
    saveLabel,
    loading,
    loadError,
    categoryOptions,
    saveNow,
    stats,
    headings,
    allProseFonts,
    allCodeFonts,
    vpPreset,
    vpWidth,
    vpHeight,
    setVpPreset,
    setVpWidth,
    setVpHeight,
    applyVpPreset,
    resetVpPreset,
    exportModalOpen,
    setExportModalOpen,
    exportMode,
    setExportMode,
    exportContent,
    copyExport,
    downloadExport,
    draggedBlockId,
    setDraggedBlockId,
    dropHint,
    setDropHint,
    focusedBlockId,
    setFocusedBlockId,
    activePreviewEditKey,
    setActivePreviewEditKey,
    cycleStatus,
    publishPost,
    createNewBlankPost,
    setCoverImageUrl,
    uploadCoverFile,
    clearCoverImage,
    deleteCoverSection,
    restoreCoverSection,
    addBlock,
    updateBlock,
    moveBlock,
    duplicateBlock,
    deleteBlock,
    reorderBlockByDrop,
    addImageSlot,
    updateImageSlot,
    removeImageSlot,
    addTag,
    removeTag,
    updateTypography,
    importGoogleFont,
    importLocalFontFile,
    removeCustomFont,
  };
}
