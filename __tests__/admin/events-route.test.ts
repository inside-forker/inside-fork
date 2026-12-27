import { NextRequest } from "next/server";

jest.mock("@/lib/auth/session", () => ({
  getSession: jest.fn().mockResolvedValue({ userId: "admin-1" }),
}));

jest.mock("@/lib/cities/admin", () => ({
  getAdminCity: jest.fn().mockResolvedValue(null),
  adminCityCondition: jest.fn().mockReturnValue(null),
  NO_CITY_FOR_CREATE: "Pick a city first.",
}));

jest.mock("@/lib/sentry/captureRouteError", () => ({
  captureRouteError: jest.fn(),
}));

const mockQuery = jest.fn();
jest.mock("@/lib/db", () => ({
  query: (...args: unknown[]) => mockQuery(...args),
}));

import { GET } from "@/app/api/admin/events/route";

const baseEventRow = (overrides: Record<string, unknown> = {}) => ({
  event_id: "101",
  event_name: "Karachi Night Market",
  event_slug: "karachi-night-market",
  event_description: null,
  start_time: "2026-12-30T18:00:00Z",
  end_time: "2026-12-30T23:00:00Z",
  event_status: "published",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  category_id: "5",
  max_capacity: 500,
  is_featured: false,
  featured_rank: null,
  is_commission_based: false,
  commission_rate: null,
  require_guest_details: false,
  organizer_id: "org-1",
  organizer_name: "Inside",
  organizer_avatar: null,
  location_name: "Clifton",
  address: null,
  latitude: "24.8138",
  longitude: "67.0299",
  scanning_mode: "single",
  total_gates: "2",
  ...overrides,
});

describe("Admin Events API (GET /api/admin/events)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("defaults limit to 200 and enriches events with poster, tickets_sold, and gross_sales", async () => {
    mockQuery.mockImplementation((sql: string) => {
      if (sql.includes("FROM profiles")) {
        return Promise.resolve({ rows: [{ role: "admin" }] });
      }
      if (sql.includes("SELECT COUNT(*)")) {
        return Promise.resolve({ rows: [{ count: "2" }] });
      }
      if (sql.includes("FROM events_with_details")) {
        expect(sql).toContain("LIMIT $1 OFFSET $2");
        return Promise.resolve({
          rows: [
            baseEventRow({ event_id: "101", event_name: "Event A" }),
            baseEventRow({ event_id: "102", event_name: "Event B" }),
          ],
        });
      }
      if (sql.includes("FROM event_images")) {
        return Promise.resolve({
          rows: [{ event_id: "101", url: "https://cdn.example.com/101.jpg" }],
        });
      }
      if (sql.includes("SUM(total_amount)")) {
        return Promise.resolve({
          rows: [{ event_id: "101", gross_sales: "17500" }],
        });
      }
      if (sql.includes("SUM(bi.quantity)")) {
        return Promise.resolve({
          rows: [{ event_id: "101", tickets_sold: "7" }],
        });
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const req = new NextRequest("http://localhost:3000/api/admin/events");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.pagination.limit).toBe(200);
    expect(json.data.events).toHaveLength(2);

    expect(json.data.events[0]).toMatchObject({
      event_id: 101,
      primary_image_url: "https://cdn.example.com/101.jpg",
      tickets_sold: 7,
      gross_sales: 17500,
    });
    expect(json.data.events[1]).toMatchObject({
      event_id: 102,
      primary_image_url: null,
      tickets_sold: 0,
      gross_sales: 0,
    });
  });

  it("omits LIMIT/OFFSET when limit=all and returns single-page pagination metadata", async () => {
    mockQuery.mockImplementation((sql: string) => {
      if (sql.includes("FROM profiles")) {
        return Promise.resolve({ rows: [{ role: "admin" }] });
      }
      if (sql.includes("SELECT COUNT(*)")) {
        return Promise.resolve({ rows: [{ count: "1" }] });
      }
      if (sql.includes("FROM events_with_details")) {
        expect(sql).not.toContain("LIMIT");
        expect(sql).not.toContain("OFFSET");
        return Promise.resolve({
          rows: [baseEventRow({ event_id: "200" })],
        });
      }
      return Promise.resolve({ rows: [] });
    });

    const req = new NextRequest("http://localhost:3000/api/admin/events?limit=all");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 1,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    });
  });

  it("skips enrichment queries when no events match", async () => {
    mockQuery.mockImplementation((sql: string) => {
      if (sql.includes("FROM profiles")) {
        return Promise.resolve({ rows: [{ role: "admin" }] });
      }
      if (sql.includes("SELECT COUNT(*)")) {
        return Promise.resolve({ rows: [{ count: "0" }] });
      }
      if (sql.includes("FROM events_with_details")) {
        return Promise.resolve({ rows: [] });
      }
      throw new Error(`Unexpected enrichment query: ${sql}`);
    });

    const req = new NextRequest("http://localhost:3000/api/admin/events?limit=all");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.events).toEqual([]);
    expect(mockQuery).toHaveBeenCalledTimes(3);
  });
});
