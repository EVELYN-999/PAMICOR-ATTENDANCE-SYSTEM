import { useState, useCallback } from "react";

export const useReverseGeocode = () => {
  const [loading, setLoading] = useState(false);

  const getAddress = useCallback(async (latitude: number, longitude: number): Promise<string | null> => {
    setLoading(true);
    try {
      // Using OpenStreetMap Nominatim API (free, no API key required)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
        {
          headers: {
            'Accept-Language': 'en',
          },
        }
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch address');
      }
      
      const data = await response.json();
      
      if (data.display_name) {
        // Return a shorter address (city, region, country)
        const parts = [];
        if (data.address?.road) parts.push(data.address.road);
        if (data.address?.suburb) parts.push(data.address.suburb);
        if (data.address?.city || data.address?.town || data.address?.village) {
          parts.push(data.address.city || data.address.town || data.address.village);
        }
        if (data.address?.state || data.address?.region) {
          parts.push(data.address.state || data.address.region);
        }
        
        return parts.length > 0 ? parts.join(', ') : data.display_name;
      }
      
      return null;
    } catch (error) {
      console.error('Reverse geocode error:', error);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { getAddress, loading };
};
