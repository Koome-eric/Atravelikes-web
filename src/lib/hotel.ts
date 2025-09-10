export interface LiteAPIHotel {
  hotelId: string;
  name: string;
  address: string;
  starRating: number;
  hotelImages: { url: string }[];
  rates: { retailRate: { amount: number; currency: string } }[];
  hotelFacilities: string[];
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

/**
 * Fetch a list of hotels by city.
 */
export async function getHotels({
  city,
  checkIn,
  checkOut,
  guests,
  rooms,
  page = 0,
  currency = "USD",
}: {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  page?: number;
  currency?: string;
}): Promise<{ data: LiteAPIHotel[]; error: string | null }> {
  try {
    const response = await fetch(`${baseUrl}/api/hotels`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        city,
        checkin: checkIn,
        checkout: checkOut,
        adults: guests,
        rooms,
        currency,
        page,
      }),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      return { data: [], error: result.message || "Failed to fetch hotels" };
    }

    return { data: result.data || [], error: null };
  } catch (error) {
    return { data: [], error: "Unexpected error fetching hotels" };
  }
}

/**
 * Fetch a single hotel by ID (filters from list).
 */
export async function getHotelDetails({
  id,
  city,
  checkIn,
  checkOut,
  guests,
  rooms,
}: {
  id: string;
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
}): Promise<{ data: LiteAPIHotel | null; error: string | null }> {
  const { data, error } = await getHotels({ city, checkIn, checkOut, guests, rooms });
  if (error) return { data: null, error };

  const hotel = data.find((h) => h.hotelId === id) || null;
  return { data: hotel, error: null };
}
