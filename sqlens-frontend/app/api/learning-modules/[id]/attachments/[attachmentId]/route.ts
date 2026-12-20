import { NextResponse } from "next/server";
import { toSafeBffError } from "@/lib/api/server/errors";
import {
  deleteMaterialAttachmentForCurrentUser,
  downloadMaterialAttachmentForCurrentUser,
} from "@/lib/api/server/materials";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> },
): Promise<NextResponse> {
  const { id, attachmentId } = await params;
  const { searchParams } = new URL(request.url);
  const inline = searchParams.get("inline") === "1";

  try {
    const upstream = await downloadMaterialAttachmentForCurrentUser(
      id,
      attachmentId,
      inline,
    );
    const contentType =
      upstream.headers.get("content-type") ?? "application/octet-stream";
    const contentDisposition =
      upstream.headers.get("content-disposition") ?? "attachment";
    const data = await upstream.arrayBuffer();

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": contentDisposition,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> },
): Promise<NextResponse> {
  const { id, attachmentId } = await params;
  try {
    await requireDosenApiSession();
    await deleteMaterialAttachmentForCurrentUser(id, attachmentId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
