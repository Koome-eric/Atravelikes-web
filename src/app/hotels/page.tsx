// src/app/hotels/page.tsx
import { Suspense } from "react";
import { DestinationGuide } from "@/components/destination-guide";
import { HotelResultCard } from "@/components/hotel-result-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Bed } from "lucide-react";
import type { LiteAPIHotel } from "@/lib/types";
import { limiter, safePrompt } from "@/lib/rateLimiter";

export const dynamic = "force-dynamic";

// ✅ Fetch hotels directly from Makcorps API
async function getHotels(params: {
  destination: string;
  checkInDate: string;
  checkOutDate: string;
  guests: string;
  rooms: string;
}) {
  const { destination, checkInDate, checkOutDate, guests, rooms } = params;

  const url = `https://api.makcorps.com/free/hotels?destination=${destination}&checkIn=${checkInDate}&checkOut=${checkOutDate}&guests=${guests}&rooms=${rooms}`;

  return limiter.enqueue(async () => {
    try {
      return await safePrompt(async () => {
        const response = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Token ${process.env.MAKCORPS_API_KEY}`, // ✅ use API key
            "Content-Type": "application/json",
          },
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`Hotels API returned ${response.status}`);
        }

        const result = await response.json();

        // Makcorps sometimes returns data in `hotels` field
        return result.hotels || [];
      }, {});
    } catch (err) {
      console.error("❌ Error fetching hotels:", err);
      return [];
    }
  });
}

// ✅ Hotels content
async function HotelsContent({
  destination,
  checkIn,
  checkOut,
  adults,
  rooms,
}: {
  destination: string;
  checkIn: string;
  checkOut: string;
  adults: string;
  rooms: string;
}) {
  const hotels = await getHotels({
    destination,
    checkInDate: checkIn,
    checkOutDate: checkOut,
    guests: adults,
    rooms,
  });

  if (!hotels || hotels.length === 0) {
    return (
      <div className="md:col-span-2 lg:col-span-3">
        <Alert>
          <Bed className="h-4 w-4" />
          <AlertTitle>No Hotels Found</AlertTitle>
          <AlertDescription>
            We couldn't find any hotels in {destination} for the selected dates.
            Please try a different location or adjust your dates.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {hotels.map((hotel: any, index: number) => (
        <HotelResultCard
          key={hotel.id || hotel.hotelId || index}
          hotel={{
            hotelId: hotel.id || hotel.hotelId || String(index),
            name: hotel.name,
            price: hotel.price || hotel.min_price || "N/A",
            currency: hotel.currency || "USD",
            ...hotel,
          }}
        />
      ))}
    </div>
  );
}

// ✅ HotelsPage with awaited searchParams
export default async function HotelsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const destination = (params.destination as string) || "your destination";
  const checkInDate = params.checkInDate as string;
  const checkOutDate = params.checkOutDate as string;
  const guests = (params.guests as string) || "2";
  const rooms = (params.rooms as string) || "1";

  if (!checkInDate || !checkOutDate || !destination) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Alert variant="destructive">
          <Bed className="h-4 w-4" />
          <AlertTitle>Missing Information</AlertTitle>
          <AlertDescription>
            Destination, check-in, and check-out dates are required. Please go
            back and complete the search form.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col gap-8">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">
            Hotels in {destination.charAt(0).toUpperCase() + destination.slice(1)}
          </h1>
          <Suspense fallback={<DestinationGuideSkeleton />}>
            <div className="max-w-3xl">
              <DestinationGuide destination={destination} />
            </div>
          </Suspense>
        </div>
        <Suspense fallback={<HotelsSkeleton />}>
          <HotelsContent
            destination={destination}
            checkIn={checkInDate}
            checkOut={checkOutDate}
            adults={guests}
            rooms={rooms}
          />
        </Suspense>
      </div>
    </div>
  );
}

// ✅ Skeletons
function DestinationGuideSkeleton() {
  return (
    <div className="space-y-2 p-4 border rounded-lg bg-card">
      <Skeleton className="h-6 w-1/2 mb-2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
    </div>
  );
}

function HotelsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-6 w-3/4" />
      <div className="flex gap-2">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-12" />
      </div>
      <div className="flex justify-between items-center pt-4">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  );
}
