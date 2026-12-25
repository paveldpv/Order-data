'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Tooltip, message } from 'antd';
import { CloseCircleFilled, InboxOutlined } from '@ant-design/icons';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '@/types';

interface Props {
  files: File[];                    // контролируемый список снаружи
  onChange: (files: File[]) => void;
  max?: number;                     // лимит количества (по умолчанию 10)
  label?: string;
}

/**
 * Dropzone: drag & drop + кнопка «Обзор» + вставка из буфера Ctrl+V.
 *
 * Как работает Ctrl+V (главное):
 * Браузер слёт событие `paste` с объектом ClipboardData.
 * В нём лежат items — либо текст, либо файлы. Файл достанем через
 * item.getAsFile(). Буфер живёт пока страница активна, поэтому
 * обрабатываем синхронно — до любого await.
 */
export function FileDropzone({ files, onChange, max = 10, label }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  /** Общая проверка и добавление файлов */
  const addFiles = useCallback((incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const valid: File[] = [];

    for (const f of list) {
      if (!ALLOWED_MIME_TYPES.includes(f.type)) {
        message.error(`«${f.name}»: формат не поддерживается (jpg/png/webp/gif/pdf)`);
        continue;
      }
      if (f.size > MAX_FILE_SIZE) {
        message.error(`«${f.name}»: файл больше 10 МБ`);
        continue;
      }
      valid.push(f);
    }

    const merged = [...files, ...valid].slice(0, max);
    if (files.length + valid.length > max) {
      message.warning(`Максимум ${max} файлов — лишние отброшены`);
    }
    onChange(merged);
  }, [files, max, onChange]);

  // ── Ctrl+V / Cmd+V вставка файла из буфера ────────────────
  // Слушаем paste на документе, когда зона видна (mounted).
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items || items.length === 0) return;

      const pastedFiles: File[] = [];
      for (const item of items) {
        // kind === 'file' — это файл/скриншот, а не текст
        if (item.kind === 'file') {
          const file = item.getAsFile();
          // Скриншоты Windows приходят как "image.png" без имени — дадим имя
          if (file && !file.name) {
            pastedFiles.push(new File([file], `screenshot_${Date.now()}.png`, { type: file.type }));
          } else if (file) {
            pastedFiles.push(file);
          }
        }
      }

      if (pastedFiles.length > 0) {
        e.preventDefault(); // буфер занят файлом — не вставляем текст
        addFiles(pastedFiles);
        message.success(`Вставлено файлов: ${pastedFiles.length}`);
      }
    }

    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [addFiles]);

  return (
    <div>
      <div
        className={`ant-upload ant-upload-drag ${dragOver ? 'ant-upload-drag-hover' : ''}`}
        style={{ 
          padding: 20, 
          border: '2px dashed #d9d9d9',
          borderRadius: 8,
          background: dragOver ? '#e6f7ff' : '#fafafa',
          cursor: 'pointer',
          transition: 'all 0.3s'
        }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <p className="ant-upload-drag-icon"><InboxOutlined /></p>
        <p className="ant-upload-text">
          {label ?? 'Перетащи файлы или нажми для выбора'}
        </p>
        <p className="ant-upload-hint">
          Можно вставить из буфера <b>Ctrl+V</b> · до {max} шт · до 10 МБ · jpg/png/webp/gif/pdf
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.gif,.pdf"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = ''; // чтобы можно было выбрать тот же файл снова
        }}
      />

      {/* Список с крестиками и счётчиком */}
      <div style={{ marginTop: 8 }}>
        <span style={{ color: '#888', fontSize: 13 }}>{files.length}/{max}</span>
        {files.map((f, i) => (
          <div key={`${f.name}_${i}`} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '2px 0' }}>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {f.name} <span style={{ color: '#aaa' }}>({(f.size / 1024).toFixed(0)} КБ)</span>
            </span>
            <Tooltip title="Убрать">
              <Button size="small" type="text" danger icon={<CloseCircleFilled />}
                onClick={() => onChange(files.filter((_, j) => j !== i))} />
            </Tooltip>
          </div>
        ))}
      </div>
    </div>
  );
}