'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import type { Map as LeafletMap } from 'leaflet';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation } from 'lucide-react';
import type { Coordinates } from '@/lib/geolocation';

// Fix Leaflet icon issue in Next.js
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface MapPickerProps {
  initialPosition?: Coordinates;
  onLocationSelect: (coords: Coordinates) => void;
  onClose: () => void;
}

// Component to handle map clicks
function MapClickHandler({ onPositionChange }: { onPositionChange: (coords: Coordinates) => void }) {
  useMapEvents({
    click: (e) => {
      onPositionChange({
        lat: e.latlng.lat,
        lng: e.latlng.lng
      });
    },
  });
  return null;
}

// Component to handle "Move to Current Location" button
function CurrentLocationButton({ onLocationChange }: { onLocationChange: (coords: Coordinates) => void }) {
  const map = useMap();

  const moveToCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newPos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          onLocationChange(newPos);
          map.setView([newPos.lat, newPos.lng], 15);
        },
        (error) => {
          alert('Unable to get your current location. Please select manually.');
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  return (
    <Button
      onClick={moveToCurrentLocation}
      className="absolute top-4 right-4 z-[1000] bg-white hover:bg-gray-100 text-gray-700 shadow-lg"
      size="icon"
    >
      <Navigation className="w-5 h-5" />
    </Button>
  );
}

export function MapPicker({ initialPosition, onLocationSelect, onClose }: MapPickerProps) {
  const [selectedPosition, setSelectedPosition] = useState<Coordinates>(
    initialPosition || { lat: 24.8607, lng: 67.0011 } // Default: Karachi, Pakistan
  );
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handlePositionChange = (coords: Coordinates) => {
    setSelectedPosition(coords);
  };

  const handleConfirm = () => {
    onLocationSelect(selectedPosition);
    onClose();
  };

  if (!isMounted) {
    return null; // Prevent SSR issues with Leaflet
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b bg-sky-50">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-sky-600" />
            Select Your Location
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Click on the map or drag the marker to select your location
          </p>
        </div>

        <div className="relative flex-1">
          <MapContainer
            center={[selectedPosition.lat, selectedPosition.lng]}
            zoom={13}
            style={{ height: '400px', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker
              position={[selectedPosition.lat, selectedPosition.lng]}
              draggable={true}
              eventHandlers={{
                dragend: (e) => {
                  const marker = e.target;
                  const position = marker.getLatLng();
                  handlePositionChange({
                    lat: position.lat,
                    lng: position.lng
                  });
                },
              }}
            />
            <MapClickHandler onPositionChange={handlePositionChange} />
            <CurrentLocationButton onLocationChange={handlePositionChange} />
          </MapContainer>
        </div>

        <div className="p-4 border-t bg-gray-50 flex gap-3">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1 bg-sky-600 hover:bg-sky-700"
          >
            Confirm Location
          </Button>
        </div>
      </div>
    </div>
  );
}
