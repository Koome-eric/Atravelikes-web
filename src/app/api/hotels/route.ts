// app/api/hotels/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const MAKCORPS_API_URL = "https://api.makcorps.com/free/hotels";
const MAKCORPS_API_KEY =
  process.env.MAKCORPS_API_KEY || "68bf3734733a5e15784eef53";

// Schema
const HotelSearchSchema = z.object({
  destination: z.string().min(1),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.coerce.number().int().min(1),
  rooms: z.coerce.number().int().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = HotelSearchSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: "Invalid search parameters", errors: validation.error.flatten() },
        { status: 400 }
      );
    }

    const { destination, checkInDate, checkOutDate, guests, rooms } =
      validation.data;

    // ✅ Correct Makcorps free API endpoint
    const url = `${MAKCORPS_API_URL}?destination=${encodeURIComponent(
      destination
    )}&checkIn=${checkInDate}&checkOut=${checkOutDate}&guests=${guests}&rooms=${rooms}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Token ${MAKCORPS_API_KEY}`,
      },
    });

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ message: "Non-JSON error from Makcorps API." }));
      return NextResponse.json(
        { message: errorData?.message || "Failed to fetch hotels." },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({ data });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Internal server error.";
    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
