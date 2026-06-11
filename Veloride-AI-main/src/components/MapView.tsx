
import React, { useEffect, useState, useRef } from 'react';
import { Ride, RideStatus, ViewMode } from '../types';
import { LocateFixed, Car, Camera, Fingerprint, ShieldCheck, Siren, Lock, Navigation, Flame } from 'lucide-react';
import L from 'leaflet';

interface MapViewProps {
  ride: Ride | null;
  mode?: ViewMode;
  driverVerified?: boolean;
  isVerifying?: boolean;
  isSidebarOpen?: boolean;
  onToggleSOS?: () => void;
  onStartVerification?: () => void;
}

const MapView: React.FC<MapViewProps> = ({
  ride,
  mode = 'RIDER',
  driverVerified = false,
  isVerifying = false,
  isSidebarOpen = true,
  onToggleSOS,
  onStartVerification
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const routeRef = useRef<L.Polyline | null>(null);
  const heatmapLayerRef = useRef<L.LayerGroup | null>(null);

  const [isGpsLocked, setIsGpsLocked] = useState(false);
  const [driverPos, setDriverPos] = useState<[number, number] | null>(null);
  const [userPos, setUserPos] = useState<[number, number]>([12.9716, 77.5946]);

  // Handle Map Resizing when sidebar toggles
  useEffect(() => {
    if (mapRef.current) {
      const resizeObserver = new ResizeObserver(() => {
        mapRef.current?.invalidateSize();
      });
      if (mapContainerRef.current) resizeObserver.observe(mapContainerRef.current);

      const timeout = setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 600);

      return () => {
        resizeObserver.disconnect();
        clearTimeout(timeout);
      };
    }
  }, [isSidebarOpen]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    mapRef.current = L.map(mapContainerRef.current, {
      center: userPos,
      zoom: 14,
      zoomControl: false,
      attributionControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapRef.current);

    userMarkerRef.current = L.marker(userPos, {
      icon: L.divIcon({
        className: 'custom-user-icon',
        html: `<div class="w-5 h-5 bg-blue-500 rounded-full border-2 border-white shadow-[0_0_15px_rgba(59,130,246,0.8)] animate-pulse flex items-center justify-center"><div class="w-1.5 h-1.5 bg-white rounded-full"></div></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      })
    }).addTo(mapRef.current);

    heatmapLayerRef.current = L.layerGroup().addTo(mapRef.current);

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserPos(coords);
        setIsGpsLocked(true);
        if (mapRef.current) {
          mapRef.current.setView(coords, 15);
          userMarkerRef.current?.setLatLng(coords);
        }
      });
    }

    setTimeout(() => mapRef.current?.invalidateSize(), 100);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update Heatmap for Driver Mode
  useEffect(() => {
    if (!mapRef.current || !heatmapLayerRef.current) return;
    heatmapLayerRef.current.clearLayers();

    if (mode === 'DRIVER' && !ride) {
      // Mock demand zones
      const zones: [number, number][] = [
        [userPos[0] + 0.005, userPos[1] + 0.005],
        [userPos[0] - 0.008, userPos[1] + 0.012],
        [userPos[0] + 0.015, userPos[1] - 0.010],
      ];

      zones.forEach(zone => {
        L.circle(zone, {
          radius: 400,
          color: 'transparent',
          fillColor: '#ef4444',
          fillOpacity: 0.15,
          className: 'animate-pulse'
        }).addTo(heatmapLayerRef.current!);
      });
    }
  }, [mode, ride, userPos]);

  // Update Markers and Route on Ride Changes
  useEffect(() => {
    if (!mapRef.current || !ride) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
      if (routeRef.current) {
        routeRef.current.remove();
        routeRef.current = null;
      }
      return;
    }

    if (ride.status === RideStatus.MATCHED || ride.status === RideStatus.PICKUP || ride.status === RideStatus.EN_ROUTE) {
      if (!driverPos) {
        setDriverPos([ride.pickup.lat + 0.005, ride.pickup.lng + 0.005]);
      }

      if (!driverMarkerRef.current && driverPos) {
        driverMarkerRef.current = L.marker(driverPos, {
          icon: L.divIcon({
            className: 'custom-driver-icon',
            html: `<div class="w-8 h-8 bg-emerald-600 rounded-xl border-2 border-white shadow-xl flex items-center justify-center text-white"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg></div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          })
        }).addTo(mapRef.current);
      }
    }

    // Show route line following actual roads using OSRM
    if (ride.pickup && ride.destination && ride.destination.lat && ride.destination.lng) {
      if (routeRef.current) routeRef.current.remove();

      // Fetch route from OSRM (Open Source Routing Machine)
      const fetchRoute = async () => {
        try {
          const url = `https://router.project-osrm.org/route/v1/driving/${ride.pickup.lng},${ride.pickup.lat};${ride.destination.lng},${ride.destination.lat}?overview=full&geometries=geojson`;

          const response = await fetch(url);
          const data = await response.json();

          if (data.routes && data.routes[0] && mapRef.current) {
            // Get coordinates from the route (OSRM returns [lng, lat], Leaflet needs [lat, lng])
            const routeCoords: [number, number][] = data.routes[0].geometry.coordinates.map(
              (coord: number[]) => [coord[1], coord[0]] as [number, number]
            );

            // Color coding: Blue during booking, Green during active ride
            const routeColor = ride.status === RideStatus.EN_ROUTE ? '#10b981' : '#3b82f6';
            const isActiveRide = [RideStatus.MATCHED, RideStatus.PICKUP, RideStatus.EN_ROUTE].includes(ride.status);

            if (routeRef.current) routeRef.current.remove();

            routeRef.current = L.polyline(routeCoords, {
              color: routeColor,
              weight: isActiveRide ? 6 : 5,
              opacity: 0.9,
              lineCap: 'round',
              lineJoin: 'round',
              className: 'animate-route-flow'
            }).addTo(mapRef.current);

            // Fit map to show the route
            const bounds = L.latLngBounds(routeCoords);
            mapRef.current.fitBounds(bounds, { padding: [60, 60] });
          }
        } catch (error) {
          console.error('Failed to fetch route:', error);
          // Fallback to straight line if routing fails
          const points: [number, number][] = [
            [ride.pickup.lat, ride.pickup.lng],
            [ride.destination.lat, ride.destination.lng]
          ];
          if (mapRef.current) {
            routeRef.current = L.polyline(points, {
              color: '#3b82f6',
              weight: 4,
              dashArray: '10, 10'
            }).addTo(mapRef.current);
          }
        }
      };

      fetchRoute();
    }
  }, [ride, driverPos]);

  // GPS Simulation Loop
  useEffect(() => {
    if (!ride || !driverPos) return;

    const interval = setInterval(() => {
      setDriverPos(current => {
        if (!current) return null;

        let target: [number, number] = [ride.pickup.lat, ride.pickup.lng];
        if (ride.status === RideStatus.EN_ROUTE) {
          target = [ride.destination.lat, ride.destination.lng];
        }

        const step = 0.0001;
        const newLat = current[0] + (target[0] > current[0] ? step : -step);
        const newLng = current[1] + (target[1] > current[1] ? step : -step);

        const newPos: [number, number] = [newLat, newLng];
        driverMarkerRef.current?.setLatLng(newPos);
        return newPos;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [ride?.status]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-950">
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      <div className="leaflet-vignette" />

      {/* Driver Verification Prompt */}
      {/* Driver Verification Prompt Removed - Handled Globally */}

      {/* Map HUD Components */}
      <div className="absolute top-6 left-6 z-[40] flex flex-col gap-2 pointer-events-none">
        <div className={`glass-effect p-3 rounded-2xl border ${isGpsLocked ? 'border-emerald-500/30 text-emerald-400' : 'border-white/10 text-slate-500'} flex items-center gap-3 shadow-xl backdrop-blur-md`}>
          <LocateFixed size={18} />
          <div className="flex flex-col">
            <span className="text-[9px] font-black uppercase tracking-widest leading-none">{isGpsLocked ? 'GPS Active' : 'Acquiring GPS...'}</span>
            <span className="text-[6px] font-black uppercase tracking-[0.2em] opacity-40 mt-1">Neural Grid Lock</span>
          </div>
        </div>
        {mode === 'DRIVER' && !ride && (
          <div className="glass-effect p-3 rounded-2xl border border-red-500/30 text-red-400 flex items-center gap-3 shadow-xl backdrop-blur-md animate-in slide-in-from-left-4">
            <Flame size={18} className="animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-widest">High Demand Zones Active</span>
          </div>
        )}
      </div>

      <style>{`
        .animate-route-flow {
          stroke-dashoffset: 100;
          animation: route-flow 2s linear infinite;
        }
        @keyframes route-flow { to { stroke-dashoffset: 0; } }
        .custom-driver-icon { background: none !important; border: none !important; }
        .custom-user-icon { background: none !important; border: none !important; }
        .leaflet-container { width: 100% !important; height: 100% !important; }
      `}</style>
    </div>
  );
};

export default MapView;
