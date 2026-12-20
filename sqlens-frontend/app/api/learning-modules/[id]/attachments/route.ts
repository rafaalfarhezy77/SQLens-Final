import { NextResponse } from "next/server";
import { toSafeBffError } from "@/lib/api/server/errors";
import { uploadMaterialAttachmentForCurrentUser } from "@/lib/api/server/materials";
import { requireDosenApiSession } from "@/lib/auth/guards";
import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/learning/material-links";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }

  const { id } = await params;
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { code: "INVALID_REQUEST", message: "Format unggahan file tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { code: "INVALID_ATTACHMENT", message: "File lampiran wajib dipilih." },
      { status: 400 },
    );
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_ATTACHMENT_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  );
  if (!hasAllowedExt) {
    return NextResponse.json(
      {
        code: "INVALID_ATTACHMENT_TYPE",
        message: "Format lampiran harus PDF, DOCX, atau PPTX.",
      },
      { status: 400 },
    );
  }

  if (file.size <= 0) {
    return NextResponse.json(
      { code: "INVALID_ATTACHMENT", message: "File lampiran kosong." },
      { status: 400 },
    );
  }

  if (file.size > MAX_ATTACHMENT_BYTES) {
    return NextResponse.json(
      {
        code: "ATTACHMENT_TOO_LARGE",
        message: "Ukuran file lampiran melebihi batas maksimal 10 MB.",
      },
      { status: 413 },
    );
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const dataBase64 = Buffer.from(arrayBuffer).toString("base64");
    const attachment = await uploadMaterialAttachmentForCurrentUser(id, {
      fileName: file.name,
      contentType: file.type || undefined,
      dataBase64,
    });
    return NextResponse.json(attachment, { status: 201 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
