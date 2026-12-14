"use client";

import Image from "next/image";
import { useState } from "react";

export function ImageUpload({ value, onChange, onBusy }: {
  value?: string;
  onChange: (value?: string) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setError("");
    if (file.size > 4 * 1024 * 1024) return setError("Choose an image under 4 MB.");
    setUploading(true);
    onBusy(true);
    try {
      const response = await fetch("/api/admin/images", { method: "POST", body: file });
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || "Upload failed.");
      onChange(result.url);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
      onBusy(false);
    }
  }

  return (
    <div>
      <label className="form-label">Public artwork (optional)
        <small>JPEG, PNG or WebP up to 4 MB. Uploads are public immediately, even for drafts.</small>
        <input type="file" className="form-input" accept="image/jpeg,image/png,image/webp"
          disabled={uploading} onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = "";
          }} />
      </label>
      {uploading && <p role="status">Uploading artwork…</p>}
      {error && <p role="alert">{error}</p>}
      {value && <>
        <Image src={value} width={96} height={96} alt="Uploaded artwork" style={{objectFit:"contain"}} />
        <button type="button" className="button button-ghost" disabled={uploading} onClick={() => onChange()}>Detach image</button>
      </>}
    </div>
  );
}
