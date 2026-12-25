'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { authHeaders } from '@/store/auth';
import type { FileDTO, CommentDTO } from '@/types';

/** Загрузка/просмотр файлов и комментариев для карточки. */
export function useInvoiceData(invoiceId: string, kind: 'outgoing' | 'incoming') {
  const [files, setFiles] = useState<FileDTO[]>([]);
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const objectUrlRef = useRef<string | null>(null);

  const loadFiles = useCallback(async () => {
    try {
      const res = await fetch(`/api/${kind}/${invoiceId}`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setFiles([...(data.files ?? []), ...(data.payment_files ?? [])]);
      }
    } catch { /* тихо */ }
  }, [invoiceId, kind]);

  const loadComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/comments?invoice_type=${kind}&invoice_id=${invoiceId}`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setComments(data.items ?? []);
      }
    } catch { /* тихо */ }
  }, [invoiceId, kind]);

  /** Скачивание/просмотр файла через POST + blob (пароль в заголовках). */
  const openFile = useCallback(async (f: FileDTO, mode: 'preview' | 'download' | 'tab') => {
    const res = await fetch(`/api/files/${f._id}`, { method: 'POST', headers: authHeaders() });
    if (!res.ok) return null;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);

    if (mode === 'tab') {
      window.open(url, '_blank');
      return url; // не revoke — вкладка его использует
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = url;
    return url;
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  return { files, comments, loadFiles, loadComments, openFile };
}