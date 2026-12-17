import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertCircle, AlertTriangle, Ban, CheckCircle2, Info, LogOut, X } from 'lucide-react';
import { hapticTap } from '../../lib/native';

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  icon?: 'warning' | 'logout';
}

export interface PromptOptions {
  title: string;
  description?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  presets?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
}

export interface ToastOptions {
  message: string;
  tone?: 'error' | 'success' | 'info';
}

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
  toast: (options: ToastOptions) => void;
}

type ActiveDialog =
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: 'prompt'; options: PromptOptions; resolve: (value: string | null) => void };

interface ActiveToast {
  id: number;
  message: string;
  tone: 'error' | 'success' | 'info';
}

const DialogContext = createContext<DialogContextValue | null>(null);

declare global {
  interface Window {
    __ILSA_ADMIN_DIALOG__?: DialogContextValue;
  }
}

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<ActiveDialog | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const closeDialog = useCallback(() => {
    setDialog((prev) => {
      if (!prev) return null;
      if (prev.kind === 'confirm') prev.resolve(false);
      else prev.resolve(null);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDialog();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, closeDialog]);

  useEffect(() => {
    if (dialog?.kind === 'prompt') {
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [dialog]);

  const confirm = useCallback((options: ConfirmOptions) => {
    hapticTap();
    return new Promise<boolean>((resolve) => {
      setDialog({ kind: 'confirm', options, resolve });
    });
  }, []);

  const prompt = useCallback((options: PromptOptions) => {
    hapticTap();
    setPromptValue(options.defaultValue ?? '');
    return new Promise<string | null>((resolve) => {
      setDialog({ kind: 'prompt', options, resolve });
    });
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const id = Date.now() + Math.random();
    const tone = options.tone ?? 'info';
    setToasts((prev) => [...prev.slice(-2), { id, message: options.message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleConfirmSubmit = () => {
    if (!dialog || dialog.kind !== 'confirm') return;
    hapticTap(true);
    const { resolve } = dialog;
    setDialog(null);
    resolve(true);
  };

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialog || dialog.kind !== 'prompt') return;
    hapticTap(true);
    const { resolve } = dialog;
    const finalVal = promptValue.trim();
    setDialog(null);
    resolve(finalVal);
  };

  const valueRef = useRef<DialogContextValue>({ confirm, prompt, toast });
  valueRef.current = { confirm, prompt, toast };

  useEffect(() => {
    const bridge: DialogContextValue = {
      confirm: (opts) => valueRef.current.confirm(opts),
      prompt: (opts) => valueRef.current.prompt(opts),
      toast: (opts) => valueRef.current.toast(opts),
    };
    window.__ILSA_ADMIN_DIALOG__ = bridge;
    return () => {
      if (window.__ILSA_ADMIN_DIALOG__ === bridge) {
        delete window.__ILSA_ADMIN_DIALOG__;
      }
    };
  }, []);

  return (
    <DialogContext.Provider value={{ confirm, prompt, toast }}>
      {children}

      {/* ================================================================= */}
      {/* Custom Confirm / Prompt Modal (Bottom Sheet on Mobile, Center PC) */}
      {/* ================================================================= */}
      {dialog && (
        <div
          onClick={closeDialog}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
        >
          {dialog.kind === 'confirm' ? (
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-white/[0.11] bg-[#18191d] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-4"
            >
              <div className="flex items-start gap-3.5">
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    dialog.options.tone === 'primary'
                      ? 'border-[#2bb673]/30 bg-[#2bb673]/12 text-[#4cc38a]'
                      : 'border-[#e5484d]/30 bg-[#e5484d]/12 text-[#f07175]'
                  }`}
                >
                  {dialog.options.icon === 'logout' ? (
                    <LogOut className="w-5 h-5" strokeWidth={1.7} />
                  ) : (
                    <AlertTriangle className="w-5 h-5" strokeWidth={1.7} />
                  )}
                </span>

                <div className="min-w-0 flex-1 pt-0.5">
                  <h3 className="text-[15px] font-semibold text-white leading-snug">
                    {dialog.options.title}
                  </h3>
                  {dialog.options.description && (
                    <p className="mt-1 text-xs text-[#9fa1aa] leading-relaxed">
                      {dialog.options.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeDialog}
                  aria-label="Close dialog"
                  className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-lg text-[#74767e] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="flex-1 sm:flex-none h-9 rounded-xl border border-white/[0.1] bg-[#212328] hover:bg-[#2a2c33] px-4 text-xs font-medium text-[#d4d5dc] transition-colors cursor-pointer"
                >
                  {dialog.options.cancelLabel || 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  className={`flex-1 sm:flex-none h-9 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                    dialog.options.tone === 'primary'
                      ? 'bg-[#2bb673] hover:bg-[#34c780] text-[#0e1411]'
                      : 'bg-[#e5484d] hover:bg-[#ef5b60] text-white'
                  }`}
                >
                  {dialog.options.confirmLabel || 'Confirm'}
                </button>
              </div>
            </div>
          ) : (
            <form
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handlePromptSubmit}
              className="w-full max-w-sm rounded-2xl border border-white/[0.11] bg-[#18191d] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-4"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d99b38]/30 bg-[#d99b38]/12 text-[#eab354]">
                  <Ban className="w-5 h-5" strokeWidth={1.7} />
                </span>

                <div className="min-w-0 flex-1 pt-0.5">
                  <h3 className="text-[15px] font-semibold text-white leading-snug">
                    {dialog.options.title}
                  </h3>
                  {dialog.options.description && (
                    <p className="mt-1 text-xs text-[#9fa1aa] leading-relaxed">
                      {dialog.options.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeDialog}
                  aria-label="Close dialog"
                  className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-lg text-[#74767e] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>

              {dialog.options.presets && dialog.options.presets.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {dialog.options.presets.map((preset) => {
                    const active = promptValue.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          hapticTap();
                          setPromptValue(preset);
                        }}
                        className={`h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#ededed] bg-[#ededed] text-[#111214]'
                            : 'border-white/[0.08] bg-[#121316] text-[#a1a1a6] hover:text-white'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              )}

              <div>
                {dialog.options.label && (
                  <label className="block text-xs text-[#a1a1a6] mb-1.5">
                    {dialog.options.label}
                  </label>
                )}
                <input
                  ref={inputRef}
                  type="text"
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  placeholder={dialog.options.placeholder || 'Enter reason...'}
                  className="w-full h-10 rounded-xl border border-white/[0.1] bg-[#111214] px-3 text-sm text-[#ededed] placeholder:text-[#74767e] focus:border-white/[0.28] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="flex-1 sm:flex-none h-9 rounded-xl border border-white/[0.1] bg-[#212328] hover:bg-[#2a2c33] px-4 text-xs font-medium text-[#d4d5dc] transition-colors cursor-pointer"
                >
                  {dialog.options.cancelLabel || 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-none h-9 rounded-xl bg-[#ededed] hover:bg-white px-4 text-xs font-semibold text-[#111214] transition-colors cursor-pointer"
                >
                  {dialog.options.confirmLabel || 'Save'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* Sleek Floating Toast Stack (replaces ugly native alert() popups)  */}
      {/* ================================================================= */}
      {toasts.length > 0 && (
        <div className="fixed top-4 inset-x-4 z-[80] flex flex-col items-center gap-2 pointer-events-none safe-top">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex w-full max-w-sm items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-[0_14px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl ${
                t.tone === 'error'
                  ? 'border-[#e5484d]/35 bg-[#221416]/95 text-[#f7b6b8]'
                  : t.tone === 'success'
                    ? 'border-[#2bb673]/35 bg-[#122019]/95 text-[#b5f2d2]'
                    : 'border-white/[0.12] bg-[#191b1f]/95 text-[#ededed]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {t.tone === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#e5484d]" strokeWidth={1.8} />
                ) : t.tone === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2bb673]" strokeWidth={1.8} />
                ) : (
                  <Info className="w-4 h-4 shrink-0 text-[#a1a1a6]" strokeWidth={1.8} />
                )}
                <span className="leading-snug">{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                aria-label="Dismiss notification"
                className="h-6 w-6 shrink-0 inline-flex items-center justify-center rounded-md opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.8} />
              </button>
            </div>
          ))}
        </div>
      )}
    </DialogContext.Provider>
  );
}

const fallbackDialog: DialogContextValue = {
  confirm: (opts) => {
    if (typeof window !== 'undefined' && window.__ILSA_ADMIN_DIALOG__) {
      return window.__ILSA_ADMIN_DIALOG__.confirm(opts);
    }
    return Promise.resolve(false);
  },
  prompt: (opts) => {
    if (typeof window !== 'undefined' && window.__ILSA_ADMIN_DIALOG__) {
      return window.__ILSA_ADMIN_DIALOG__.prompt(opts);
    }
    return Promise.resolve(null);
  },
  toast: (opts) => {
    if (typeof window !== 'undefined' && window.__ILSA_ADMIN_DIALOG__) {
      window.__ILSA_ADMIN_DIALOG__.toast(opts);
    }
  },
};

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  return ctx ?? fallbackDialog;
}
