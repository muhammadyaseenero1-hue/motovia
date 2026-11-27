import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, isValidAdminSession } from "../../lib/admin-auth";

export const dynamic = "force-dynamic";

const endpoint = process.env.MOTOVIA_SHEETS_URL;
const token = process.env.MOTOVIA_SHEETS_TOKEN;
const REQUEST_TIMEOUT_MS = 15_000;

class AppsScriptError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AppsScriptError";
    this.status = status;
  }
}

function upstreamStatus(message: string) {
  if (/^unauthorized\.?$/i.test(message) || /missing sheet tab/i.test(message)) return 503;
  if (/not found|was not found/i.test(message)) return 404;
  if (/required|must be|unsupported|please provide|already exists|return date/i.test(message)) return 400;
  return 502;
}

function isConfigured() {
  if (!endpoint || !token || /^(YOUR_ACTUAL_TOKEN|use-the-same-token-as-the-apps-script-property)$/i.test(token.trim())) return false;
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && url.hostname === "script.google.com" &&
      url.pathname.includes("/macros/s/") && url.pathname.endsWith("/exec") &&
      !/YOUR_DEPLOYMENT_ID|PASTE_DEPLOYMENT_ID/i.test(url.pathname);
  } catch {
    return false;
  }
}

function unavailable() {
  return NextResponse.json({ configured: false, error: "Google Sheets is not configured. Set the deployed Apps Script URL and a matching Script Properties token." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

function json(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, { ...init, headers: { ...init?.headers, "Cache-Control": "no-store" } });
}

function normalizeBooking(value: unknown) {
  if (typeof value === "string") return { id: value, Booking_ID: value };
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const row = value as Record<string, unknown>;
  return {
    ...row,
    id: row.id ?? row.Booking_ID ?? row.bookingId,
    customerId: row.customerId ?? row.Customer_ID,
    pickup: row.pickup ?? row.Pickup_Date,
    returnDate: row.returnDate ?? row.Return_Date,
    pickupLocation: row.pickupLocation ?? row.Pickup_Location,
    returnLocation: row.returnLocation ?? row.Return_Location,
    days: row.days ?? row.Total_Days,
    pricePerDay: row.pricePerDay ?? row.Price_Per_Day,
    total: row.total ?? row.Total_Amount,
    status: row.status ?? row.Booking_Status,
  };
}

function normalizeBookingData(action: string, data: unknown) {
  if (action === "bookings" && Array.isArray(data)) return data.map(normalizeBooking);
  if (action === "booking" || action === "addBooking") return normalizeBooking(data);
  return undefined;
}


async function callAppsScript(
  action: string,
  body?: Record<string, unknown>,
  query?: Record<string, string>
) {
  if (!isConfigured() || !endpoint || !token) {
    throw new Error("Google Sheets API is not configured.");
  }

  const url = new URL(endpoint);

  url.searchParams.set("action", action);

  // GET requests send token in query parameters.
  // POST requests send token inside the JSON body.
  if (!body) {
    url.searchParams.set("token", token);
  }

  for (const [key, value] of Object.entries(query || {})) {
    url.searchParams.set(key, value);
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: body ? "POST" : "GET",

      headers: body
        ? {
            "Content-Type": "text/plain;charset=utf-8",
          }
        : undefined,

      body: body
        ? JSON.stringify({
            ...body,
            action,
            token,
          })
        : undefined,

      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (
      error instanceof DOMException &&
      error.name === "TimeoutError"
    ) {
      throw new Error("Google Sheets request timed out.");
    }

    throw new Error(
      "Could not reach the Google Sheets deployment."
    );
  }

  // Read Apps Script response.
  const responseText = await response.text();

  let data: {
    ok?: unknown;
    success?: unknown;
    error?: unknown;
    message?: unknown;
    data?: unknown;
  } | null = null;

  try {
    data = JSON.parse(responseText);
  } catch {
    throw new AppsScriptError(
      "Invalid response from Google Apps Script. Check deployment URL and permissions.",
      502
    );
  }

  // Accept both Apps Script response formats.
  const isSuccess =
    data?.success === true ||
    data?.ok === true;

  if (!response.ok || !isSuccess) {
    const upstreamMessage =
      typeof data?.error === "string"
        ? data.error
        : typeof data?.message === "string"
          ? data.message
          : "";

    const isUnauthorized =
      /unauthorized|invalid api token|rejected the token/i.test(
        upstreamMessage
      );

    const message = isUnauthorized
      ? "Apps Script rejected the API token. Check Script Properties and .env.local."
      : upstreamMessage ||
        `Google Apps Script returned an invalid response (HTTP ${response.status}).`;

    throw new AppsScriptError(
      message.split(token).join("[redacted]"),
      isUnauthorized ? 503 : upstreamStatus(upstreamMessage)
    );
  }

  return data;
}


export async function GET(request: NextRequest) {
  const action = request.nextUrl.searchParams.get("action") || "cars";
  if (!["cars", "car", "bookings", "booking"].includes(action)) {
    return json({ error: "Unsupported action." }, { status: 400 });
  }
  if (["bookings"].includes(action) && !isValidAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)) {
    return json({ error: "Admin authentication required." }, { status: 401 });
  }
  if (!isConfigured()) return unavailable();
  try {
    let query: Record<string, string> | undefined;
    if (action === "booking") {
      query = {
        id: request.nextUrl.searchParams.get("id") || "",
        phone: request.nextUrl.searchParams.get("phone") || "",
      };
    } else if (action === "car") {
      query = { id: request.nextUrl.searchParams.get("id") || "" };
    }
    const upstream = await callAppsScript(action, undefined, query);
    const data = normalizeBookingData(action, upstream?.data);
    return json({ configured: true, ...upstream, ...(data === undefined ? {} : { data }) });
  } catch (error) {
    const status = error instanceof AppsScriptError ? error.status : 502;
    return json({ configured: true, error: error instanceof Error ? error.message : "Google Sheets is unavailable." }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const requestedAction = String(body.action || "");

    // Customer login illathe booking create cheyyam.
    const publicActions = ["createBooking"];

    // Admin authentication
    if (!publicActions.includes(requestedAction)) {
      const cookie = request.cookies.get(ADMIN_COOKIE)?.value;

      if (!cookie || !isValidAdminSession(cookie)) {
        return NextResponse.json(
          { success: false, error: "Unauthorized. Admin login required." },
          { status: 401 }
        );
      }
    }

    let appsScriptAction = requestedAction;
    let payload: Record<string, unknown> = { ...body };

    // Booking create action mapping
    if (requestedAction === "createBooking") {
      appsScriptAction = "addBooking";

      payload = {
        ...body,
        Customer_ID: body.Customer_ID || body.customerId || "GUEST",
        Car_ID: body.Car_ID || body.carId,
        Pickup_Date: body.Pickup_Date || body.pickupDate,
        Return_Date: body.Return_Date || body.returnDate,
        Pickup_Location:
          body.Pickup_Location || body.pickupLocation || "",
        Return_Location:
          body.Return_Location || body.returnLocation || "",
      };
      // console.log(payload)
    }

    // Booking status update mapping
    if (requestedAction === "updateBookingStatus") {
      appsScriptAction = "updateBooking";

      payload = {
        ...body,
        Booking_ID:
          body.Booking_ID || body.bookingId || body.id,
        Booking_Status:
          body.Booking_Status || body.status,
      };
    }

    const allowedActions = [
      "addBooking",
      "updateBooking",
      "addCar",
      "updateCar",
      "deleteCar",
    ];

    if (!allowedActions.includes(appsScriptAction)) {
      return NextResponse.json(
        { success: false, error: "Invalid action." },
        { status: 400 }
      );
    }

    const result = await callAppsScript(
      appsScriptAction,
      payload
    );

    const data = normalizeBookingData(appsScriptAction, result?.data);
    return NextResponse.json({
      success: true,
      configured: true,
      ...result,
      ...(data === undefined ? {} : { data }),
    });
  } catch (error) {
    console.error("POST /api/sheets error:", error);

    const status =
      error instanceof AppsScriptError
        ? error.status
        : 502;

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Google Sheets API request failed.",
      },
      { status }
    );
  }
}
