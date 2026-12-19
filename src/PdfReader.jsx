// Protected page-by-page PDF reader (PDF.js). Pages are drawn as images on a canvas:
// no download or print button, no selectable text layer, and a faint name watermark.
// Browser limits: this discourages copying but cannot stop screenshots (see docs/BACKEND_PLAN.md).
import { useEffect, useRef, useState } from 'react';
import { apiBlob } from './api.js';
import { Alert } from './ui.jsx';
import Icon from './icons.jsx';

let pdfjs; // load PDF.js only when a reader opens (keeps the rest of the app fast)
function loadPdfjs() {
  pdfjs ||= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    .then(([lib, worker]) => { lib.GlobalWorkerOptions.workerSrc = worker.default; return lib; });
  return pdfjs;
}

function drawWatermark(canvas, text) {
  if (!text) return;
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, size = Math.max(14, Math.round(w / 32));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 6);
  ctx.font = `600 ${size}px system-ui, sans-serif`; ctx.fillStyle = 'rgba(110, 20, 36, 0.09)'; ctx.textAlign = 'center';
  for (let y = -h; y <= h; y += size * 6) ctx.fillText(text, 0, y);
  ctx.restore();
}

export default function PdfReader({ ebook, startPage = 1, watermark = '', onPage, height = 'min(78vh, 900px)' }) {
  const [doc, setDoc] = useState(null), [pages, setPages] = useState(0), [page, setPage] = useState(1);
  const [err, setErr] = useState(''), [zoom, setZoom] = useState(1), [width, setWidth] = useState(0), [draft, setDraft] = useState('1');
  const box = useRef(null), canvas = useRef(null), task = useRef(null), onPageRef = useRef(onPage);
  onPageRef.current = onPage;

  // open the file through the API (signed-in, Active accounts only); there is never a public file link
  useEffect(() => {
    let alive = true, loading = null; setDoc(null); setErr('');
    (async () => {
      try {
        const [lib, blob] = await Promise.all([loadPdfjs(), apiBlob(`/ebooks/${ebook.id}/file`)]);
        if (!alive) return;
        loading = lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }); // the loading task owns the document
        const loaded = await loading.promise;
        if (!alive) return;
        setDoc(loaded); setPages(loaded.numPages);
        setPage(Math.min(Math.max(1, startPage || 1), loaded.numPages));
      } catch (e) { if (alive) setErr(e?.message?.includes('Invalid PDF') ? 'This file is not a valid PDF.' : e.message || 'Could not open the e-book.'); }
    })();
    return () => { alive = false; task.current?.cancel(); loading?.destroy().catch(() => {}); }; // free the PDF when the reader closes
  }, [ebook.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // fit the page to the reader's width
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => { // draw the current page
    if (!doc || !width || !canvas.current) return;
    let cancelled = false;
    (async () => {
      const p = await doc.getPage(page); if (cancelled) return;
      const base = p.getViewport({ scale: 1 }), scale = Math.min(width - 16, 900) / base.width * zoom;
      const vp = p.getViewport({ scale }), dpr = window.devicePixelRatio || 1, c = canvas.current;
      c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr);
      c.style.width = `${Math.floor(vp.width)}px`; c.style.height = `${Math.floor(vp.height)}px`;
      task.current?.cancel();
      task.current = p.render({ canvas: c, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined });
      try { await task.current.promise; if (!cancelled) drawWatermark(c, watermark); } catch { /* replaced by a newer render */ }
    })();
    return () => { cancelled = true; };
  }, [doc, page, width, zoom, watermark]);

  useEffect(() => { setDraft(String(page)); if (doc) onPageRef.current?.(page, pages); }, [doc, page, pages]);

  useEffect(() => { // no print / save shortcuts while the reader is open
    const block = e => { if ((e.ctrlKey || e.metaKey) && ['p', 's'].includes(e.key.toLowerCase())) e.preventDefault(); };
    window.addEventListener('keydown', block); return () => window.removeEventListener('keydown', block);
  }, []);

  const go = n => setPage(p => Math.min(Math.max(1, n ?? p), pages || 1));
  const keys = e => {
    if (e.target.tagName === 'INPUT') return;
    if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); go(page + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(page - 1); }
  };
  const jump = () => { const n = parseInt(draft, 10); if (Number.isInteger(n)) go(n); else setDraft(String(page)); };

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2 print:hidden">
        <div className="flex items-center gap-2">
          <button type="button" className="btn-t btn-sm gap-1" onClick={() => go(page - 1)} disabled={!doc || page <= 1} aria-label="Previous page"><Icon name="chevronLeft" size={16} /><span className="hidden sm:inline">Previous</span></button>
          <label className="flex items-center gap-1.5 text-sm">Page
            <input className="input min-h-[34px] w-16 px-2 py-1 text-center" inputMode="numeric" aria-label="Current page" value={draft} disabled={!doc}
              onChange={e => setDraft(e.target.value.replace(/\D/g, ''))} onBlur={jump} onKeyDown={e => e.key === 'Enter' && jump()} />
            <span className="whitespace-nowrap">of {pages || '…'}</span></label>
          <button type="button" className="btn-t btn-sm gap-1" onClick={() => go(page + 1)} disabled={!doc || page >= pages} aria-label="Next page"><span className="hidden sm:inline">Next</span><Icon name="chevronRight" size={16} /></button>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="btn-icon h-9 w-9" aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => setZoom(z => Math.max(0.6, +(z - 0.2).toFixed(1)))}><Icon name="zoomOut" size={18} /></button>
          <span className="w-12 text-center text-sm tabular-nums" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" className="btn-icon h-9 w-9" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(z => Math.min(2, +(z + 0.2).toFixed(1)))}><Icon name="zoomIn" size={18} /></button>
        </div>
      </div>
      <div ref={box} tabIndex={0} onKeyDown={keys} aria-label={`${ebook.title}, page ${page} of ${pages || '…'}. Use the left and right arrow keys to turn pages.`}
        className="select-none overflow-auto bg-stone-100 p-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-pink-600 print:hidden" style={{ height }}
        onContextMenu={e => e.preventDefault()} onCopy={e => e.preventDefault()} onDragStart={e => e.preventDefault()}>
        {err ? <div className="mx-auto max-w-md pt-10 text-left"><Alert>{err}</Alert></div>
          : !doc ? <div className="grid h-full place-items-center text-stone-600">Loading e-book…</div>
          : <canvas ref={canvas} role="img" aria-label={`Page ${page} of ${ebook.title}`} className="mx-auto inline-block bg-white shadow" />}
      </div>
      <p className="hidden p-8 text-center print:block">Printing is turned off for protected e-books.</p>
    </div>);
}
