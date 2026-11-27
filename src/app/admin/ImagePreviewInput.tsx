'use client';

import React, { useState, useRef } from 'react';
import styles from './admin.module.css';

async function convertFileToWebpDataUrl(file: File, maxDim = 600, quality = 0.88): Promise<{ dataUrl: string; sizeKb: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas indisponível'));
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/webp', quality);
      const base64Length = dataUrl.split(',')[1]?.length || 0;
      const sizeKb = Math.round((base64Length * 0.75) / 1024);
      resolve({ dataUrl, sizeKb });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Falha ao ler arquivo de imagem'));
    };
    img.src = objectUrl;
  });
}

export default function ImagePreviewInput({ defaultValue = '' }: { defaultValue?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [webpDataUrl, setWebpDataUrl] = useState('');
  const [webpInfo, setWebpInfo] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, sizeKb } = await convertFileToWebpDataUrl(file);
      setWebpDataUrl(dataUrl);
      setWebpInfo(`Convertido automaticamente para WebP leve (${sizeKb} KB)`);
      setError(false);
      if (!url) {
        setUrl('https://upload-interno.supabase.co/auto.webp');
      }
    } catch {
      setError(true);
      setWebpInfo('Não foi possível converter este arquivo.');
    }
  };

  const previewSrc = webpDataUrl || url;

  return (
    <div className={styles.formGroup}>
      <label>Arte da Insígnia (Upload WebP Automático ou URL)</label>
      <input type="hidden" name="image_webp_data" value={webpDataUrl} />
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-accent"
          style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem' }}
          onClick={() => fileRef.current?.click()}
        >
          📁 Escolher Imagem do PC (Auto-WebP)
        </button>
        {webpDataUrl && (
          <button
            type="button"
            className="btn"
            style={{ padding: '0.45rem 0.75rem', fontSize: '0.75rem' }}
            onClick={() => {
              setWebpDataUrl('');
              setWebpInfo(null);
              if (url === 'https://upload-interno.supabase.co/auto.webp') setUrl(defaultValue);
              if (fileRef.current) fileRef.current.value = '';
            }}
          >
            ✕ Usar URL manual
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      <div className={styles.imageInputRow}>
        <input
          type="text"
          name="image_url"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setWebpDataUrl(''); setWebpInfo(null); setError(false); }}
          className="input"
          required={!webpDataUrl}
          readOnly={!!webpDataUrl}
          placeholder="Ou cole um link HTTPS direto (ex: https://i.postimg.cc/...)"
          style={{ flex: 1, opacity: webpDataUrl ? 0.6 : 1 }}
        />
        {previewSrc && (
          <div className={styles.imageThumb}>
            {error ? (
              <span className={styles.imageThumbError}>⚠</span>
            ) : (
              <img
                src={previewSrc}
                alt="Preview"
                onError={() => setError(true)}
                onLoad={() => setError(false)}
                className={styles.imageThumbImg}
              />
            )}
          </div>
        )}
      </div>
      <small className={styles.hint} style={webpInfo ? { color: '#6fcf79' } : undefined}>
        {webpInfo || 'Recomendado: envie do PC para converter em WebP rápido no Supabase Storage, ou cole uma URL HTTPS.'}
      </small>
    </div>
  );
}
