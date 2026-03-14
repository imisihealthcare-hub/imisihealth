import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, MessageCircle, Phone, Verified } from "lucide-react";

// Fix default marker icons for Leaflet + bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const typeColorMap: Record<string, string> = {
  hospital: "#2563eb",
  doctor: "#059669",
  lab: "#d97706",
  pharmacy: "#e11d48",
  caregiver: "#7c3aed",
  chemist: "#0d9488",
  others: "#6b7280",
};

function createColoredIcon(type: string) {
  const color = typeColorMap[type] || "#6b7280";
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="
      width: 28px; height: 28px; border-radius: 50% 50% 50% 0;
      background: ${color}; transform: rotate(-45deg);
      border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      display: flex; align-items: center; justify-content: center;
    "><div style="
      width: 10px; height: 10px; background: white; border-radius: 50%;
      transform: rotate(45deg);
    "></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}

interface Provider {
  id: string;
  name: string;
  type: string;
  specialty: string;
  location: string;
  lat: number;
  lng: number;
  phone: string;
  verified: boolean;
  isFromDb?: boolean;
  isAvailableNow: boolean;
  availability: string;
}

interface ProviderMapProps {
  providers: Provider[];
  userLocation: { lat: number; lng: number } | null;
  onConnectNow: (provider: Provider) => void;
}

function FitBounds({ providers, userLocation }: { providers: Provider[]; userLocation: { lat: number; lng: number } | null }) {
  const map = useMap();
  const fitted = useRef(false);

  useEffect(() => {
    if (fitted.current) return;
    const points: [number, number][] = providers
      .filter((p) => p.lat !== 9.082 || p.lng !== 7.4914) // skip default coords
      .slice(0, 200)
      .map((p) => [p.lat, p.lng]);

    if (userLocation) points.push([userLocation.lat, userLocation.lng]);
    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 13 });
      fitted.current = true;
    }
  }, [providers, userLocation, map]);

  return null;
}

const ProviderMap = ({ providers, userLocation, onConnectNow }: ProviderMapProps) => {
  const center: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [9.082, 7.4914]; // Nigeria center

  // Limit markers for performance
  const displayProviders = providers.slice(0, 500);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-border/50 shadow-sm" style={{ height: "70vh", minHeight: 400 }}>
      <MapContainer center={center} zoom={6} className="w-full h-full z-0" scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds providers={displayProviders} userLocation={userLocation} />

        {userLocation && (
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={L.divIcon({
              className: "user-location-marker",
              html: `<div style="
                width: 16px; height: 16px; border-radius: 50%;
                background: hsl(var(--primary)); border: 3px solid white;
                box-shadow: 0 0 0 4px hsla(var(--primary), 0.3), 0 2px 8px rgba(0,0,0,0.2);
              "></div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8],
            })}
          >
            <Popup>
              <div className="text-sm font-medium">📍 Your Location</div>
            </Popup>
          </Marker>
        )}

        {displayProviders.map((provider) => (
          <Marker
            key={provider.id}
            position={[provider.lat, provider.lng]}
            icon={createColoredIcon(provider.type)}
          >
            <Popup maxWidth={280} minWidth={220}>
              <div className="p-1">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="font-semibold text-sm text-foreground leading-tight">{provider.name}</span>
                  {provider.verified && <Verified className="w-3.5 h-3.5 text-primary shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground mb-1">{provider.specialty}</p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="line-clamp-2">{provider.location}</span>
                </div>
                <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full mb-2 ${
                  provider.isAvailableNow
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}>
                  {provider.availability}
                </span>
                <div className="flex gap-1.5 mt-1">
                  <button
                    onClick={() => onConnectNow(provider)}
                    className="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    <MessageCircle className="w-3 h-3" />
                    Connect
                  </button>
                  {provider.phone && (
                    <a
                      href={`tel:${provider.phone}`}
                      className="inline-flex items-center justify-center px-2 py-1.5 rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors"
                    >
                      <Phone className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-card/95 backdrop-blur-sm rounded-xl border border-border/50 shadow-md p-3">
        <p className="text-[10px] font-semibold text-foreground mb-1.5 uppercase tracking-wider">Legend</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {Object.entries(typeColorMap).filter(([k]) => k !== "others").map(([type, color]) => (
            <div key={type} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
              <span className="text-[10px] text-muted-foreground capitalize">{type}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 border-t border-border/50 pt-1.5">
          Showing {displayProviders.length} of {providers.length} providers
        </p>
      </div>
    </div>
  );
};

export default ProviderMap;
