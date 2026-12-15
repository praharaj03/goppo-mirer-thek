// Public artwork only. Keep the provider origin in one place for future migrations.
export const imageOrigin = "https://zkfjxryzzo56eaps.public.blob.vercel-storage.com";

export function artwork(path: string) {
  if (!/^\/(?:images\/(?:people\/)?[\w-]+\.(?:avif|jpe?g|png|webp)|icon(?:-192|-512)?\.(?:png|svg))$/.test(path))
    throw new Error("Invalid artwork path");
  return imageOrigin + path;
}

export const mirPortrait = artwork("/images/mir-loader-portrait.jpg");

export function isUpload(value: string) {
  return value.startsWith(imageOrigin + "/uploads/") &&
    /^[a-f0-9-]{36}\.webp$/.test(value.slice(imageOrigin.length + "/uploads/".length));
}

export function youtubeThumbnail(id?: string) {
  return id && /^[\w-]{11}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
}
