"use client";

import { useState } from "react";
import { Download, ExternalLink, Eye, EyeOff, FileText, Paperclip } from "lucide-react";
import type { MaterialAttachment } from "@/lib/api/contracts/lecturer";
import {
  formatFileSize,
  getAttachmentExtensionLabel,
} from "@/lib/learning/material-links";

interface MaterialAttachmentsViewerProps {
  materialId: string;
  attachments: MaterialAttachment[];
}

export function MaterialAttachmentsViewer({
  materialId,
  attachments,
}: MaterialAttachmentsViewerProps) {
  const [previewId, setPreviewId] = useState<string | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h3 className="font-black text-base uppercase text-[#111111] flex items-center gap-2">
        <Paperclip size={18} />
        <span>Lampiran Materi ({attachments.length})</span>
      </h3>

      <div className="space-y-3">
        {attachments.map((att) => {
          const isPdf = att.contentType === "application/pdf";
          const isPreviewing = previewId === att.id;
          const downloadUrl = `/api/learning-modules/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(att.id)}`;
          const inlineUrl = `${downloadUrl}?inline=1`;
          const extLabel = getAttachmentExtensionLabel(att.fileName);

          return (
            <div
              key={att.id}
              className="border-2 border-[#111111] bg-white p-4 shadow-[3px_3px_0_#111111] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#111111] bg-[#FFF3A3]">
                    <FileText size={18} className="text-[#111111]" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs md:text-sm font-black text-[#111111]">
                      {att.fileName}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-black/60">
                      {extLabel} · {formatFileSize(att.fileSize)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isPdf ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewId((current) =>
                          current === att.id ? null : att.id,
                        )
                      }
                      className="neo-btn neo-btn-white text-xs py-1.5 px-3 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isPreviewing ? <EyeOff size={14} /> : <Eye size={14} />}
                      <span>{isPreviewing ? "Tutup Preview" : "Preview PDF"}</span>
                    </button>
                  ) : null}

                  <a
                    href={downloadUrl}
                    download={att.fileName}
                    className="neo-btn bg-[#FFD600] text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                  >
                    <Download size={14} />
                    <span>Unduh</span>
                  </a>
                </div>
              </div>

              {isPdf && isPreviewing ? (
                <div className="space-y-2 pt-2 border-t border-[#111111]/20">
                  <div className="flex justify-end">
                    <a
                      href={inlineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold underline text-[#111111]"
                    >
                      <ExternalLink size={12} />
                      <span>Buka di Tab Baru</span>
                    </a>
                  </div>
                  <iframe
                    src={inlineUrl}
                    title={att.fileName}
                    className="w-full h-[540px] border-2 border-[#111111] bg-white"
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
