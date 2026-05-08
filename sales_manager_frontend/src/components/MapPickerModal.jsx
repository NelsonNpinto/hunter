import React, { useState, useEffect, useRef, useMemo } from 'react'
import { X, MapPin } from 'lucide-react'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { btnPrimary, btnGhost, formControl } from '../styles'

// Fix default Leaflet icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// A custom amber marker
const amberIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function LocationMarker({ position, setPosition }) {
  const markerRef = useRef(null)

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current
        if (marker != null) {
          const latLng = marker.getLatLng()
          setPosition([latLng.lat, latLng.lng])
        }
      },
    }),
    [setPosition],
  )

  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng])
    },
  })

  if (!position) return null

  return (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}
      icon={amberIcon}
    />
  )
}

export default function MapPickerModal({ isOpen, onClose, onConfirm, initialLat, initialLng }) {
  // Default to somewhere central if no coords (e.g., India center)
  const defaultPos = [20.5937, 78.9629]
  const [position, setPosition] = useState(
    initialLat && initialLng ? [parseFloat(initialLat), parseFloat(initialLng)] : defaultPos
  )

  useEffect(() => {
    if (isOpen) {
      setPosition(initialLat && initialLng ? [parseFloat(initialLat), parseFloat(initialLng)] : defaultPos)
    }
  }, [isOpen, initialLat, initialLng])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-60 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col h-[80vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <div>
            <h2 className="text-xl font-semibold text-[#1a1a1a]">Pick Location on Map</h2>
            <p className="text-sm text-[#7a7a7a]">Click anywhere or drag the pin to select a precise location</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
            <X size={20} />
          </button>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative bg-gray-100">
          <MapContainer 
            center={position} 
            zoom={initialLat ? 15 : 5} 
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationMarker position={position} setPosition={setPosition} />
          </MapContainer>

          {/* Coordinates Overlay */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-lg border border-gray-200 z-[1000] flex gap-4 text-sm font-medium text-gray-700">
            <div>Lat: <span className="text-[#ef9121]">{position[0]?.toFixed(6) || '—'}</span></div>
            <div>Lng: <span className="text-[#ef9121]">{position[1]?.toFixed(6) || '—'}</span></div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-gray-200 flex justify-end gap-3 flex-shrink-0">
          <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
          <button 
            type="button" 
            onClick={() => {
              if (position) onConfirm(position[0].toFixed(7), position[1].toFixed(7))
            }} 
            className={btnPrimary}
          >
            <MapPin size={16} />
            Confirm Location
          </button>
        </div>

      </div>
    </div>
  )
}
