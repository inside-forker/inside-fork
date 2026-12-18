/**
 * Client helper: sends ticket PDFs to an inventory upload route in small
 * batches. Vercel refuses request bodies over 4.5 MB ("Request Entity Too
 * Large", as plain text), so one request with many PDFs failed before it
 * reached the route. Each batch stays under BATCH_BYTES; a single bigger file
 * goes on its own and gets a clear error if the host still refuses it.
 */

const BATCH_BYTES = 3.5 * 1024 * 1024;
const HOST_LIMIT_MB = 4;

export interface PdfUploadResultRow {
  filename: string;
  status: string;
  message?: string;
  [key: string]: unknown;
}

export interface PdfBatchUploadOutcome {
  inserted: number;
  skipped: number;
  results: PdfUploadResultRow[];
  quantity_available: number | null;
  /** Set when a batch failed; files before it were still uploaded. */
  error: string | null;
}

function toBatches(files: File[]): File[][] {
  const batches: File[][] = [];
  let current: File[] = [];
  let bytes = 0;
  for (const file of files) {
    if (current.length > 0 && bytes + file.size > BATCH_BYTES) {
      batches.push(current);
      current = [];
      bytes = 0;
    }
    current.push(file);
    bytes += file.size;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

export async function uploadPdfsInBatches(opts: {
  url: string;
  ticketTypeId: number | string;
  files: File[];
  /** Only sent when exactly one file is uploaded. */
  externalTicketId?: string;
  onProgress?: (done: number, total: number) => void;
}): Promise<PdfBatchUploadOutcome> {
  const outcome: PdfBatchUploadOutcome = {
    inserted: 0,
    skipped: 0,
    results: [],
    quantity_available: null,
    error: null,
  };
  const batches = toBatches(opts.files);
  let done = 0;
  opts.onProgress?.(0, opts.files.length);

  for (const batch of batches) {
    const form = new FormData();
    form.append("ticket_type_id", String(opts.ticketTypeId));
    for (const file of batch) form.append("files", file);
    if (opts.files.length === 1 && opts.externalTicketId?.trim()) {
      form.append("external_ticket_id", opts.externalTicketId.trim());
    }

    let res: Response;
    try {
      res = await fetch(opts.url, { method: "POST", body: form });
    } catch {
      outcome.error = "Couldn't reach the server. Check your connection and try again.";
      break;
    }

    const text = await res.text();
    let json: { success?: boolean; error?: string; data?: Record<string, unknown> } = {};
    try {
      json = JSON.parse(text);
    } catch {
      // The host answers some errors (like 413) in plain text.
    }

    if (!res.ok || json.success === false) {
      if (res.status === 413) {
        const names = batch.map((f) => f.name).join(", ");
        outcome.error =
          batch.length === 1
            ? `${names} is too big to upload (over ${HOST_LIMIT_MB} MB). Compress it and try again.`
            : `These files are too big to upload together: ${names}.`;
      } else {
        outcome.error = json.error || `Upload failed (${res.status}).`;
      }
      break;
    }

    const data = json.data ?? {};
    outcome.inserted += Number(data.inserted ?? 0);
    outcome.skipped += Number(data.skipped ?? 0);
    outcome.results.push(...((data.results ?? []) as PdfUploadResultRow[]));
    if (data.quantity_available != null) outcome.quantity_available = Number(data.quantity_available);

    done += batch.length;
    opts.onProgress?.(done, opts.files.length);
  }

  return outcome;
}
