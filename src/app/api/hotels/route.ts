import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const MAKCORPS_CITYSEARCH_URL = 'https://api.makcorps.com/citysearch';
const MAKCORPS_API_KEY = '68bf3734733a5e15784eef53';

const HotelSearchSchema = z.object({
  city: z.string(),
  checkin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkout: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  adults: z.coerce.number().int().min(1),
  rooms: z.coerce.number().int().min(1),
  currency: z.string().default('USD'),
  page: z.coerce.number().int().min(0).default(0),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = HotelSearchSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: 'Invalid search parameters', errors: validation.error.flatten() },
        { status: 400 }
      );
    }

    const { city, checkin, checkout, adults, rooms, currency, page } =
      validation.data;

    if (!MAKCORPS_API_KEY) {
      console.error('MakCorps API key is not configured.');
      return NextResponse.json(
        { message: 'Server configuration error for hotel search.' },
        { status: 500 }
      );
    }

    const url = `${MAKCORPS_CITYSEARCH_URL}/${encodeURIComponent(
      city
    )}/${page}/${currency}/${rooms}/${adults}/${checkin}/${checkout}?api_key=${MAKCORPS_API_KEY}`;

    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ message: 'Non-JSON error from MakCorps API.' }));
      console.error(`MakCorps Error (${response.status}):`, errorData);
      const userMessage =
        errorData?.error?.message ||
        `We're having trouble finding hotels right now. Please try again later.`;
      return NextResponse.json({ message: userMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Hotel API Route Error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'An internal server error occurred.';
    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
