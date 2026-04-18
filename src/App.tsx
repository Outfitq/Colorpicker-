import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Copy, 
  Image as ImageIcon, 
  X, 
  Palette, 
  MousePointer2,
  RefreshCw,
  LayoutGrid,
  Sun,
  Moon,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink
} from 'lucide-react';

interface ColorPick {
  hex: string;
  pctX: number;
  pctY: number;
}

interface ImageItem {
  id: string;
  url: string;
  name: string;
  picks: ColorPick[];
}

export default function App() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isDark, setIsDark] = useState<boolean>(true);
  const [showFaq, setShowFaq] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
  const [hoverColor, setHoverColor] = useState<{ hex: string; x: number; y: number; visible: boolean }>({
    hex: '',
    x: 0,
    y: 0,
    visible: false,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeImageRef = useRef<HTMLImageElement>(null);

  const activeImage = activeIndex >= 0 ? images[activeIndex] : null;

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle('light');
  };

  const showToast = (message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 2000);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newImages: ImageItem[] = [];
    
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      newImages.push({
        id: Math.random().toString(36).substring(7),
        url,
        name: file.name,
        picks: [],
      });
    });

    setImages(prev => {
      const updated = [...prev, ...newImages];
      if (prev.length === 0 && updated.length > 0) {
        setActiveIndex(0);
      }
      return updated;
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const removeImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== id);
      if (activeIndex >= filtered.length) {
        setActiveIndex(filtered.length - 1);
      }
      return filtered;
    });
  };

  const clearPicks = () => {
    if (activeIndex < 0) return;
    setImages(prev => {
      const updated = [...prev];
      updated[activeIndex] = { ...updated[activeIndex], picks: [] };
      return updated;
    });
  };

  const resetAll = () => {
    images.forEach(img => URL.revokeObjectURL(img.url));
    setImages([]);
    setActiveIndex(-1);
  };

  const rgbToHex = (r: number, g: number, b: number) => {
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const getLuminance = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  };

  const handleImageClick = (e: React.MouseEvent) => {
    if (!activeImageRef.current || !canvasRef.current) return;
    
    const rect = activeImageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const scaleX = activeImageRef.current.naturalWidth / rect.width;
    const scaleY = activeImageRef.current.naturalHeight / rect.height;
    
    const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    
    const px = ctx.getImageData(Math.round(x * scaleX), Math.round(y * scaleY), 1, 1).data;
    const hex = rgbToHex(px[0], px[1], px[2]);
    
    const pctX = (x / rect.width) * 100;
    const pctY = (y / rect.height) * 100;
    
    setImages(prev => {
      const updated = [...prev];
      updated[activeIndex] = {
        ...updated[activeIndex],
        picks: [...updated[activeIndex].picks, { hex, pctX, pctY }]
      };
      return updated;
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!activeImageRef.current || !canvasRef.current) return;
    
    const rect = activeImageRef.current.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      setHoverColor(prev => ({ ...prev, visible: false }));
      return;
    }
    
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const scaleX = activeImageRef.current.naturalWidth / rect.width;
    const scaleY = activeImageRef.current.naturalHeight / rect.height;
    
    const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    
    const px = ctx.getImageData(Math.round(x * scaleX), Math.round(y * scaleY), 1, 1).data;
    const hex = rgbToHex(px[0], px[1], px[2]);
    
    setHoverColor({
      hex,
      x: e.clientX,
      y: e.clientY,
      visible: true
    });
  };

  const copyToClipboard = (hex: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(hex);
    showToast(`Copied ${hex}`);
  };

  useEffect(() => {
    if (activeImageRef.current && canvasRef.current && activeImage) {
      const img = new Image();
      img.src = activeImage.url;
      img.onload = () => {
        if (canvasRef.current) {
          canvasRef.current.width = img.naturalWidth;
          canvasRef.current.height = img.naturalHeight;
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) ctx.drawImage(img, 0, 0);
        }
      };
    }
  }, [activeImage]);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'dark-gradient' : ''}`}>
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col items-center">
        {/* Top bar for icons - positioned at the very top, away from the title */}
        <div className="w-full flex justify-end gap-3 mb-10">
          <button
            onClick={() => setShowFaq(!showFaq)}
            className="p-3 rounded-full bg-surface border border-border text-muted hover:text-accent hover:border-accent transition-all"
            title="Help & FAQ"
          >
            <HelpCircle size={20} />
          </button>
          <button
            onClick={toggleTheme}
            className="p-3 rounded-full bg-surface border border-border text-muted hover:text-accent hover:border-accent transition-all"
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        <header className="w-full flex flex-col items-center mb-16">
          <motion.h1 
            className={`text-5xl md:text-8xl font-extrabold tracking-tighter bg-gradient-to-br transition-all duration-300 ${
              isDark ? 'from-white via-accent to-accent2' : 'from-accent via-accent2 to-accent'
            } bg-clip-text text-transparent`}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            Chroma Gallery
          </motion.h1>
          <motion.p 
            className="font-mono text-muted text-xs mt-4 tracking-[0.4em] uppercase"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Universal Color Extraction
          </motion.p>
        </header>

        {images.length === 0 ? (
          <div className="w-full max-w-2xl flex flex-col items-center">
            <motion.div 
              className="w-full text-center cursor-pointer group relative py-12"
              onDrop={onDrop}
              onDragOver={onDragOver}
              onClick={() => fileInputRef.current?.click()}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                multiple 
                accept="image/*" 
                onChange={(e) => handleFiles(e.target.files)}
              />
              <div className="mb-8 flex justify-center">
                <motion.div 
                  className="w-24 h-24 rounded-full bg-accent/5 flex items-center justify-center text-accent/40 group-hover:bg-accent group-hover:text-white transition-all duration-500"
                  whileHover={{ scale: 1.1, rotate: 90 }}
                >
                  <Plus size={48} />
                </motion.div>
              </div>
              <h2 className="text-3xl font-bold mb-3 tracking-tight">Select your palette's origin</h2>
              <p className="font-mono text-[10px] text-muted uppercase tracking-[0.3em]">Drop images here to begin</p>
            </motion.div>
          </div>
        ) : (
          <div className="w-full grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-12 items-start">
            {/* Sidebar / Gallery */}
            <aside className="space-y-6">
              <div className="flex items-center justify-between text-muted text-xs font-mono uppercase tracking-wider px-2">
                <span className="flex items-center gap-2"><LayoutGrid size={14} /> Library</span>
                <span>{images.length} files</span>
              </div>
              
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                <AnimatePresence mode="popLayout">
                  {images.map((img, idx) => (
                    <motion.div
                      key={img.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className={`relative p-2 rounded-xl border cursor-pointer transition-all ${
                        activeIndex === idx 
                          ? 'bg-accent/10 border-accent' 
                          : 'bg-surface border-border hover:border-muted'
                      }`}
                      onClick={() => setActiveIndex(idx)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-black flex-shrink-0">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-mono truncate">{img.name}</p>
                          <p className="text-[10px] text-accent font-mono">{img.picks.length} picks</p>
                        </div>
                        <button 
                          onClick={(e) => removeImage(img.id, e)}
                          className="p-1.5 rounded-md hover:bg-black/20 text-muted hover:text-red-400 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-4 rounded-xl border border-dashed border-border hover:border-accent hover:bg-accent/5 flex flex-col items-center justify-center gap-2 transition-all mt-4"
                >
                  <Plus size={20} className="text-muted" />
                  <span className="text-[10px] font-mono text-muted uppercase">Add more images</span>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    multiple 
                    accept="image/*" 
                    onChange={(e) => handleFiles(e.target.files)}
                  />
                </button>
              </div>

              <button 
                onClick={resetAll}
                className="w-full py-3 px-4 rounded-xl border border-border bg-surface text-muted text-xs font-mono uppercase hover:text-red-400 hover:border-red-400/30 transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw size={14} /> Start Fresh
              </button>
            </aside>

            {/* Main Workspace */}
            <main className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="px-4 py-2 rounded-full bg-accent/10 border border-accent/20 flex items-center gap-2">
                    <MousePointer2 size={14} className="text-accent" />
                    <span className="text-xs font-mono text-accent">Tap image to extract colors</span>
                  </div>
                  {activeImage && activeImage.picks.length > 0 && (
                    <button 
                      onClick={clearPicks}
                      className="text-xs font-mono text-muted hover:text-text transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 size={14} /> Clear {activeImage.picks.length} picks
                    </button>
                  )}
                </div>
              </div>

              <div 
                className="relative group w-full"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHoverColor(prev => ({ ...prev, visible: false }))}
                onClick={handleImageClick}
                style={{ cursor: 'crosshair' }}
              >
                {activeImage ? (
                  <>
                    <img 
                      ref={activeImageRef}
                      src={activeImage.url} 
                      alt={activeImage.name} 
                      className="w-full h-auto block select-none pointer-events-none"
                    />
                    <canvas ref={canvasRef} className="hidden" />
                    
                    {activeImage.picks.map((pick, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center"
                        style={{ 
                          left: `${pick.pctX}%`, 
                          top: `${pick.pctY}%`, 
                          backgroundColor: pick.hex,
                          transform: 'translate(-50%, -50%)'
                        }}
                        onClick={(e) => copyToClipboard(pick.hex, e)}
                      >
                        <div className="absolute top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 backdrop-blur rounded text-[10px] font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity text-white">
                          {pick.hex}
                        </div>
                      </motion.div>
                    ))}
                  </>
                ) : (
                  <div className="h-[400px] flex items-center justify-center text-muted flex-col gap-4">
                    <ImageIcon size={48} className="opacity-20" />
                    <p className="font-mono text-sm">Select an image to start picking</p>
                  </div>
                )}
              </div>

              {/* Palette Grid */}
              <AnimatePresence>
                {activeImage && activeImage.picks.length > 0 && (
                  <motion.section 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="space-y-4"
                  >
                    <h3 className="text-xs font-mono text-muted uppercase tracking-[0.2em] flex items-center gap-2">
                      <Palette size={14} /> Current Palette
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {activeImage.picks.slice().reverse().map((pick, i) => (
                        <motion.div
                          key={i}
                          whileHover={{ y: -4 }}
                          onClick={() => copyToClipboard(pick.hex)}
                          className="group relative bg-surface border border-border rounded-2xl overflow-hidden cursor-pointer"
                        >
                          <div className="h-16 w-full" style={{ backgroundColor: pick.hex }} />
                          <div className="p-3 flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase">{pick.hex}</span>
                            <Copy size={12} className="text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>
            </main>
          </div>
        )}

        {/* FAQ & Guide Section */}
        <AnimatePresence>
          {showFaq && (
            <motion.section
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full max-w-4xl mt-20 mb-12 overflow-hidden"
            >
              <div className="bg-surface rounded-3xl border border-border p-8 md:p-12">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold flex items-center gap-3">
                    <HelpCircle className="text-accent" /> Guide & FAQ
                  </h2>
                  <button onClick={() => setShowFaq(false)} className="text-muted hover:text-white"><X /></button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <h3 className="font-mono text-xs text-accent uppercase tracking-widest">Quick Start Guide</h3>
                    <div className="space-y-4">
                      <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-bold flex-shrink-0">1</div>
                        <p className="text-sm leading-relaxed text-muted">Upload one or more images using the drop zone or clicking the "+" icon.</p>
                      </div>
                      <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-bold flex-shrink-0">2</div>
                        <p className="text-sm leading-relaxed text-muted">Select an image from the <b>Library</b> in the sidebar to view it in the workspace.</p>
                      </div>
                      <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-bold flex-shrink-0">3</div>
                        <p className="text-sm leading-relaxed text-muted">Move your mouse over the image to preview colors. <b>Click</b> to pin a color to your palette.</p>
                      </div>
                      <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-bold flex-shrink-0">4</div>
                        <p className="text-sm leading-relaxed text-muted">Click any pinned dot or color chip in the <b>Current Palette</b> to copy the hex code.</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h3 className="font-mono text-xs text-accent uppercase tracking-widest">Frequently Asked</h3>
                    <div className="space-y-4 text-sm">
                      <details className="group border-b border-border pb-4">
                        <summary className="list-none cursor-pointer font-bold flex items-center justify-between hover:text-accent transition-colors">
                          How many images can I upload?
                          <ChevronDown size={16} className="group-open:rotate-180 transition-transform" />
                        </summary>
                        <p className="mt-3 text-muted">You can upload as many as your browser memory allows! The gallery handles dozens of images seamlessly.</p>
                      </details>
                      <details className="group border-b border-border pb-4">
                        <summary className="list-none cursor-pointer font-bold flex items-center justify-between hover:text-accent transition-colors">
                          Are images saved offline?
                          <ChevronDown size={16} className="group-open:rotate-180 transition-transform" />
                        </summary>
                        <p className="mt-3 text-muted">Images are processed locally in your browser using <b>Blob URLs</b>. They are lost if you refresh (Start Fresh).</p>
                      </details>
                      <details className="group border-b border-border pb-4">
                        <summary className="list-none cursor-pointer font-bold flex items-center justify-between hover:text-accent transition-colors">
                          What image formats are supported?
                          <ChevronDown size={16} className="group-open:rotate-180 transition-transform" />
                        </summary>
                        <p className="mt-3 text-muted">PNG, JPG, WEBP, and even SVG are supported for color extraction.</p>
                      </details>
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <footer className="w-full mt-auto py-12 border-t border-border flex flex-col md:flex-row items-center justify-between gap-6 text-muted">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold bg-white/10 px-4 py-1.5 rounded-full inline-block">Created by Awudu Outfit</p>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-50 text-center md:text-left">© 2026 Crafted for Creators</p>
          </div>
          
          <div className="flex items-center gap-8 font-mono text-[10px] uppercase tracking-widest">
            <a href="#" className="hover:text-accent transition-colors">Privacy</a>
            <a href="#" className="hover:text-accent transition-colors">Terms</a>
            <a href="#" className="hover:text-accent transition-colors flex items-center gap-1.5">
              Source <ExternalLink size={10} />
            </a>
          </div>
        </footer>
      </div>

      {/* Hover Tip */}
      <AnimatePresence>
        {hoverColor.visible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed pointer-events-none z-[999] px-3 py-1.5 rounded-lg border shadow-xl font-mono text-[10px] flex items-center gap-2"
            style={{ 
              left: hoverColor.x + 15, 
              top: hoverColor.y - 10,
              backgroundColor: hoverColor.hex,
              color: getLuminance(hoverColor.hex) > 0.5 ? '#000' : '#fff',
              borderColor: 'rgba(255,255,255,0.2)'
            }}
          >
            {hoverColor.hex}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast.visible && (
          <motion.div
            initial={{ opacity: 0, y: 40, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 40, x: '-50%' }}
            className="fixed bottom-10 left-1/2 bg-accent text-white px-6 py-2.5 rounded-full font-mono text-sm shadow-2xl z-[1000] border border-white/20"
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
