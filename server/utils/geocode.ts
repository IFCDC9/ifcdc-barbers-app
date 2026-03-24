interface GeocodeResult {
  latitude: number;
  longitude: number;
}

export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  if (!address || address.trim() === "") {
    return null;
  }

  try {
    const encodedAddress = encodeURIComponent(address);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1`,
      {
        headers: {
          "User-Agent": "IFCDC-Barbers-App/1.0",
        },
      }
    );

    if (!response.ok) {
      console.error("Geocoding request failed:", response.status);
      return null;
    }

    const data = await response.json();
    if (data && data.length > 0) {
      return {
        latitude: parseFloat(data[0].lat),
        longitude: parseFloat(data[0].lon),
      };
    }

    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
}

export function buildAddressString(location: {
  streetAddress?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}): string {
  const parts = [];
  if (location.streetAddress) parts.push(location.streetAddress);
  
  const cityStateZip = [
    location.city,
    location.state,
    location.zip,
  ].filter(Boolean).join(" ");
  
  if (cityStateZip) parts.push(cityStateZip);
  
  return parts.join(", ");
}
