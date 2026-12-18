import { uploadPdfsInBatches } from "@/lib/ticketing/upload-pdfs-in-batches";

const MB = 1024 * 1024;
const pdf = (name: string, size: number) => new File([new Uint8Array(size)], name, { type: "application/pdf" });

function okResponse(count: number, stock: number) {
  return new Response(
    JSON.stringify({
      success: true,
      data: {
        inserted: count,
        skipped: 0,
        quantity_available: stock,
        results: Array.from({ length: count }, (_, i) => ({ filename: `f${i}.pdf`, status: "ok" })),
      },
    }),
    { status: 200 },
  );
}

describe("uploadPdfsInBatches", () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });

  it("splits 20 PDFs into batches under the host limit and adds up the results", async () => {
    const files = Array.from({ length: 20 }, (_, i) => pdf(`t${i}.pdf`, 0.9 * MB));
    const batchSizes: number[] = [];
    let stock = 0;
    global.fetch = jest.fn(async (_url, init) => {
      const n = (init!.body as FormData).getAll("files").length;
      batchSizes.push(n);
      stock += n;
      return okResponse(n, stock);
    }) as typeof fetch;

    const out = await uploadPdfsInBatches({ url: "/x", ticketTypeId: 7, files });

    expect(out.error).toBeNull();
    expect(out.inserted).toBe(20);
    expect(out.results).toHaveLength(20);
    expect(out.quantity_available).toBe(20);
    expect(batchSizes.reduce((a, b) => a + b, 0)).toBe(20);
    expect(Math.max(...batchSizes) * 0.9).toBeLessThanOrEqual(3.5);
  });

  it("explains a plain-text 413 instead of a JSON parse error", async () => {
    global.fetch = jest.fn(async () => new Response("Request Entity Too Large", { status: 413 })) as typeof fetch;

    const out = await uploadPdfsInBatches({ url: "/x", ticketTypeId: 7, files: [pdf("big.pdf", 6 * MB)] });

    expect(out.inserted).toBe(0);
    expect(out.error).toContain("big.pdf is too big to upload");
  });

  it("keeps earlier batches when a later one fails", async () => {
    const files = Array.from({ length: 8 }, (_, i) => pdf(`t${i}.pdf`, 1 * MB));
    let call = 0;
    global.fetch = jest.fn(async (_url, init) => {
      call += 1;
      const n = (init!.body as FormData).getAll("files").length;
      return call === 1
        ? okResponse(n, n)
        : new Response(JSON.stringify({ success: false, error: "Ticket type not found" }), { status: 404 });
    }) as typeof fetch;

    const out = await uploadPdfsInBatches({ url: "/x", ticketTypeId: 7, files });

    expect(out.inserted).toBe(3);
    expect(out.error).toBe("Ticket type not found");
  });
});
