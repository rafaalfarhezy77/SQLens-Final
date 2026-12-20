import type { Material } from "@/lib/api/contracts/lecturer";

export const MAX_ATTACHMENTS_PER_MATERIAL = 3;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".pptx",
] as const;

export function buildMaterialPlaygroundUrl(
  material: Pick<Material, "sampleSql" | "datasetType" | "datasetId">,
): string {
  const params = new URLSearchParams({ q: material.sampleSql });
  if (material.datasetType === "shared" && material.datasetId) {
    params.set("shared", material.datasetId);
  } else if (material.datasetType === "study_case" && material.datasetId) {
    params.set("case", material.datasetId);
  }
  return `/dashboard/playground?${params.toString()}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)} KB`;
  }
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function getAttachmentExtensionLabel(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx === -1) return "FILE";
  return fileName.slice(idx + 1).toUpperCase() || "FILE";
}
