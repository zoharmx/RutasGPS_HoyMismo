'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';

// Custom vehicle marker icon
const createVehicleIcon = () => {
  return L.divIcon({
    className: 'custom-vehicle-icon',
    html: `
      <div style="
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
        border-radius: 50%;
        border: 3px solid rgba(255, 255, 255, 0.3);
        box-shadow: 0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(139, 92, 246, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        animation: pulse 2s infinite;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
          <circle cx="7" cy="17" r="2" />
          <path d="M9 17h6" />
          <circle cx="17" cy="17" r="2" />
        </svg>
      </div>
      <style>
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(139, 92, 246, 0.3);
          }
          50% {
            transform: scale(1.1);
            box-shadow: 0 0 30px rgba(59, 130, 246, 0.7), 0 0 60px rgba(139, 92, 246, 0.5);
          }
        }
      </style>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

// Custom start marker icon
const createStartIcon = () => {
  return L.divIcon({
    className: 'custom-start-icon',
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
        border-radius: 50%;
        border: 3px solid rgba(255, 255, 255, 0.3);
        box-shadow: 0 0 15px rgba(34, 197, 94, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2v20M2 12h20"/>
        </svg>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
};

// Custom end marker icon
const createEndIcon = () => {
  return L.divIcon({
    className: 'custom-end-icon',
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        border-radius: 50%;
        border: 3px solid rgba(255, 255, 255, 0.3);
        box-shadow: 0 0 15px rgba(239, 68, 68, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
};

interface LeafletMapProps {
  coords: [number, number][];
  currentIndex: number;
}

export default function LeafletMap({ coords, currentIndex }: LeafletMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const startMarkerRef = useRef<L.Marker | null>(null);
  const endMarkerRef = useRef<L.Marker | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!mapContainerRef.current || coords.length === 0 || initializedRef.current) return;

    // Initialize map only once
    mapRef.current = L.map(mapContainerRef.current, {
      center: coords[0],
      zoom: 13,
      zoomControl: false,
    });

    // Add zoom control to bottom right
    L.control
      .zoom({
        position: 'bottomright',
      })
      .addTo(mapRef.current);

    // Add tile layer with dark theme
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution: '',
    }).addTo(mapRef.current);

    // Create gradient polyline
    polylineRef.current = L.polyline([], {
      color: '#3b82f6',
      weight: 4,
      opacity: 0.9,
      smoothFactor: 1,
    }).addTo(mapRef.current);

    // Create vehicle marker with custom icon
    markerRef.current = L.marker(coords[0], {
      icon: createVehicleIcon(),
    }).addTo(mapRef.current);

    // Create start marker
    startMarkerRef.current = L.marker(coords[0], {
      icon: createStartIcon(),
    }).addTo(mapRef.current);

    // Create end marker (initially at same position, will be updated)
    endMarkerRef.current = L.marker(coords[coords.length - 1], {
      icon: createEndIcon(),
    }).addTo(mapRef.current);

    // Add popup to vehicle marker
    markerRef.current.bindTooltip('Vehículo en movimiento', {
      permanent: false,
      direction: 'top',
      offset: [0, -25],
      className: 'custom-tooltip',
    });

    // Add popups to start/end markers
    startMarkerRef.current.bindPopup('🚀 Punto de Inicio', {
      closeButton: false,
      offset: [0, -15],
    });

    endMarkerRef.current.bindPopup('🏁 Punto de Destino', {
      closeButton: false,
      offset: [0, -15],
    });

    // Initialize polyline and fit bounds
    polylineRef.current.setLatLngs(coords);
    setTimeout(() => {
      if (mapRef.current && polylineRef.current) {
        mapRef.current.fitBounds(polylineRef.current.getBounds(), {
          padding: [50, 50],
          animate: true,
          duration: 1,
        });
      }
    }, 100);

    initializedRef.current = true;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        initializedRef.current = false;
      }
    };
  }, [coords]);

  // Update marker position when currentIndex changes
  useEffect(() => {
    if (!mapRef.current || !markerRef.current || coords.length === 0) return;

    const currentLatlng = coords[currentIndex];
    if (!currentLatlng) return;

    // Update marker position
    markerRef.current.setLatLng(currentLatlng);

    // Update tooltip with current position info
    markerRef.current.setTooltipContent(
      `📍 Punto: ${currentIndex + 1}/${coords.length}`
    );

    // Pan map to follow vehicle smoothly
    mapRef.current.panTo(currentLatlng, {
      animate: true,
      duration: 0.3,
    });
  }, [currentIndex, coords]);

  // Update polyline when coords change
  useEffect(() => {
    if (!polylineRef.current || coords.length === 0) return;

    polylineRef.current.setLatLngs(coords);

    // Update end marker position
    if (endMarkerRef.current) {
      endMarkerRef.current.setLatLng(coords[coords.length - 1]);
    }

    // Fit bounds when data changes
    setTimeout(() => {
      if (mapRef.current && polylineRef.current) {
        mapRef.current.fitBounds(polylineRef.current.getBounds(), {
          padding: [50, 50],
          animate: true,
          duration: 1,
        });
      }
    }, 100);
  }, [coords]);

  return (
    <div 
      ref={mapContainerRef} 
      className="w-full h-full"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' }}
    />
  );
}
