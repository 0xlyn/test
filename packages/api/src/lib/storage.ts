import { Storage } from "@google-cloud/storage";
import { logger } from "./logger.js";

const BUCKET_NAME =
  process.env.REPLIT_STORAGE_BUCKET ?? process.env.GCS_BUCKET ?? "";

let storage: Storage | null = null;

function getStorage(): Storage {
  if (!storage) {
    storage = new Storage();
  }
  return storage;
}

export async function generatePresignedUploadUrl(
  objectPath: string,
  contentType: string
): Promise<string> {
  const bucket = getStorage().bucket(BUCKET_NAME);
  const file = bucket.file(objectPath);

  const [url] = await file.getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + 15 * 60 * 1000,
    contentType,
  });

  return url;
}

export async function getPublicUrl(objectPath: string): Promise<string> {
  return `https://storage.googleapis.com/${BUCKET_NAME}/${objectPath}`;
}

export async function readObject(objectPath: string): Promise<Buffer> {
  const bucket = getStorage().bucket(BUCKET_NAME);
  const file = bucket.file(objectPath);
  const [contents] = await file.download();
  return contents;
}

export async function listObjects(prefix: string): Promise<string[]> {
  const bucket = getStorage().bucket(BUCKET_NAME);
  const [files] = await bucket.getFiles({ prefix });
  return files.map((f) => f.name);
}

export function isStorageConfigured(): boolean {
  return BUCKET_NAME !== "";
}
