import { put, del } from "@vercel/blob";

export interface StoredImageResult {
  url: string;
  pathname: string;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB raw limit

export function isBlobStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

/**
 * Isolated image storage layer (Vercel Blob).
 * To migrate to Cloudflare R2 / S3 later, only this module needs to change.
 */
export async function uploadProductImage(
  file: File
): Promise<StoredImageResult> {
  if (!isBlobStorageConfigured()) {
    throw new Error(
      "尚未配置 BLOB_READ_WRITE_TOKEN（Vercel Blob）。请在 Vercel 控制台开通 Blob 并将令牌写入环境变量。"
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("仅支持 JPG、PNG、WebP 格式的板材图片");
  }

  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("图片大小需在 1B ~ 10MB 之间");
  }

  const ext =
    file.type === "image/webp"
      ? "webp"
      : file.type === "image/png"
        ? "png"
        : "jpg";
  const filename = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const blob = await put(filename, file, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: false,
  });

  return {
    url: blob.url,
    pathname: blob.pathname,
  };
}

export async function deleteProductImage(
  urlOrPathname: string | null | undefined
): Promise<void> {
  if (!urlOrPathname || !isBlobStorageConfigured()) {
    return;
  }
  try {
    await del(urlOrPathname);
  } catch (err) {
    // Do not break DB update/delete if old blob was already removed
    console.warn("Failed to delete old blob image:", err);
  }
}
