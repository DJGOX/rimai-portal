import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireProject } from "@/lib/server/auth";

const ALLOWED = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "application/zip",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
];

/** Issues short-lived upload tokens so files go from the browser straight to Vercel Blob. */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const projectId = pathname.split("/")[1] ?? "";
        if (!pathname.startsWith("projects/") || !/^[0-9a-f-]{36}$/.test(projectId)) throw new Error("bad path");
        await requireProject(projectId);
        return {
          allowedContentTypes: ALLOWED,
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        /* the browser registers the file afterwards with registerFileAction */
      },
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "upload_denied" }, { status: 403 });
  }
}
