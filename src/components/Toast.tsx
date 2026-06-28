import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';

interface ToastData {
  message: string;
  type?: 'success' | 'error';
}

let showToastFn: ((data: ToastData) => void) | null = null;

export function showToast(data: ToastData) {
  if (showToastFn) showToastFn(data);
}

export default function Toast() {
  const [toast, setToast] = useState<ToastData | null>(null);

  useEffect(() => {
    showToastFn = setToast;
    return () => { showToastFn = null; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  const isSuccess = toast.type !== 'error';

  return (
    <div className={`toast toast-${isSuccess ? 'success' : 'error'}`}>
      {isSuccess ? <CheckCircle size={18} /> : <XCircle size={18} />}
      {toast.message}
      <button
        onClick={() => setToast(null)}
        style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', marginLeft: 8, opacity: 0.7 }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
