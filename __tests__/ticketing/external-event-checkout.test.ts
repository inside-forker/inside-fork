import { NextRequest } from "next/server";

const mockQuery = jest.fn();
jest.mock("@/lib/db", () => ({
  query: (...args: unknown[]) => mockQuery(...args),
}));
jest.mock("@/lib/auth/session", () => ({
  getSession: jest.fn().mockResolvedValue({ userId: "user-1" }),
}));
jest.mock("@/lib/mobile/auth", () => ({
  requireMobileUser: jest.fn().mockResolvedValue({ user: { id: "user-1" } }),
}));
jest.mock("@/lib/mobile/rate-limit", () => ({
  enforceMobileRateLimit: jest.fn(),
  enforceCheckoutRateLimit: jest.fn(),
}));
jest.mock("@/lib/rate-limiter-distributed", () => ({
  checkCheckoutRateLimit: jest.fn().mockResolvedValue({ success: true }),
  createRateLimitResponse: jest.fn(),
}));
jest.mock("@/lib/sentry/captureRouteError", () => ({
  captureRouteError: jest.fn(),
}));
jest.mock("@/lib/mobile/skip-payment", () => ({
  confirmBookingWithoutPayment: jest.fn(),
  isPaymentSkipEnabled: jest.fn().mockReturnValue(false),
}));
jest.mock("@/lib/ticketing/sellable-quantity", () => ({
  effectiveQuantitySql: () => "quantity_available",
  syncPdfStockForTicketTypes: jest.fn(),
}));

import { POST as appCheckout } from "@/app/api/mobile/v1/checkout/route";
import { POST as ticketsCheckout } from "@/app/api/tickets/checkout/route";

const ticketRow = (ticketing_type: string) => ({
  id: 7,
  event_id: 166,
  quantity_available: 50,
  sale_starts_at: "2020-01-01T00:00:00Z",
  sale_ends_at: "2020-01-02T00:00:00Z",
  max_per_person: 10,
  price: 1000,
  ticketing_type,
});

const request = (path: string) =>
  new NextRequest(`http://localhost${path}`, {
    method: "POST",
    body: JSON.stringify({
      tickets: [{ ticket_type_id: 7, quantity: 1 }],
      customer: {
        name: "Test Buyer",
        email: "buyer@example.com",
        phone: "03000000000",
        cnic: "0000000000000",
      },
    }),
  });

const context = { params: Promise.resolve({}) };
const post = {
  app: () => appCheckout(request("/api/mobile/v1/checkout"), context),
  tickets: () => ticketsCheckout(request("/api/tickets/checkout")),
};

describe("checkout blocks external events (INSID-316)", () => {
  beforeEach(() => mockQuery.mockReset());

  it.each([
    ["app", "external_event"],
    ["tickets", "EXTERNAL_EVENT"],
  ] as const)("%s checkout returns 400 and books nothing", async (route, code) => {
    mockQuery.mockResolvedValue({ rows: [ticketRow("external_social")] });
    const res = await post[route]();
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error_code ?? body.error.code).toBe(code);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  // The closed sale window is the next check, so reaching it means the
  // external-event check let the ticket through.
  it.each([
    ["app", "sale_window_closed"],
    ["tickets", "SALE_WINDOW_CLOSED"],
  ] as const)("%s checkout lets Inside events past the check", async (route, code) => {
    mockQuery.mockResolvedValue({ rows: [ticketRow("inside_native")] });
    const body = await (await post[route]()).json();
    expect(body.error_code ?? body.error.code).toBe(code);
  });
});
