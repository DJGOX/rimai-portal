import "server-only";
import { del, issueSignedToken, presignUrl } from "@vercel/blob";

// Client files live in the private store once it is connected (PRIVATE_BLOB_READ_WRITE_TOKEN).
// Until then new uploads keep going to the public store, as before.
const privateToken = () => process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
export const storesPrivately = () => Boolean(privateToken());
const tokenFor = (isPrivate: boolean) => (isPrivate ? privateToken() : process.env.BLOB_READ_WRITE_TOKEN);

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/gif",
  "application/pdf",
  "application/zip",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
];

/** A 10-minute URL to PUT one file straight into this project's folder. Check permissions first. */
export async function uploadUrlFor(projectId: string, name: string) {
  const isPrivate = storesPrivately();
  const safe = name.replace(/[^\w.\-]+/g, "_").slice(-80) || "file";
  const pathname = `projects/${projectId}/${safe}`;
  const validUntil = Date.now() + 10 * 60 * 1000;
  const limits = { allowedContentTypes: TYPES, maximumSizeInBytes: MAX_FILE_BYTES };
  const signed = await issueSignedToken({ pathname, operations: ["put"], validUntil, token: tokenFor(isPrivate), ...limits });
  const { presignedUrl } = await presignUrl(signed, {
    operation: "put",
    pathname,
    access: isPrivate ? "private" : "public",
    validUntil,
    addRandomSuffix: true,
    ...limits,
  });
  return presignedUrl;
}

/** A 5-minute URL to read one private file. Check permissions first. */
export async function readUrlFor(url: string) {
  const pathname = decodeURIComponent(new URL(url).pathname.slice(1));
  const validUntil = Date.now() + 5 * 60 * 1000;
  const signed = await issueSignedToken({ pathname, operations: ["get"], validUntil, token: tokenFor(true) });
  return (await presignUrl(signed, { operation: "get", pathname, access: "private", validUntil })).presignedUrl;
}

export async function deleteBlobs(files: { url: string; private: boolean }[]) {
  for (const isPrivate of [true, false]) {
    const urls = files.filter((f) => f.private === isPrivate && f.url).map((f) => f.url);
    if (urls.length) await del(urls, { token: tokenFor(isPrivate) });
  }
}

/** Whether this URL is a file that our upload put in this project's folder (its store id is in the token). */
export function isProjectFile(url: string, projectId: string) {
  const isPrivate = storesPrivately();
  const storeId = tokenFor(isPrivate)?.split("_")[3]?.toLowerCase();
  const u = new URL(url);
  return (
    u.protocol === "https:" &&
    !!storeId &&
    u.hostname === `${storeId}.${isPrivate ? "private" : "public"}.blob.vercel-storage.com` &&
    u.pathname.startsWith(`/projects/${projectId}/`)
  );
}
