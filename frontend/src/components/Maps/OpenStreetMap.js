import React, { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import { getCustomMarkerIcon } from './markerIcon';

const DEFAULT_CENTER = { lat: 38.3332, lng: -123.0481 };

// zIndex 0 keeps Leaflet's own layers below the app's modals and menus
const containerStyle = { width: '100%', height: '100%', zIndex: 0 };

// MapContainer only reads center and zoom once, so later changes are applied here
const Recenter = ({ lat, lng, zoom }) => {
    const map = useMap();
    useEffect(() => {
        map.setView([lat, lng], zoom);
    }, [map, lat, lng, zoom]);
    return null;
};

const OpenStreetMap = ({ spots = [], center, zoom, spot = null }) => {
    const navigate = useNavigate();
    // A nest's page renders once before its data arrives, with NaN coordinates
    const hasCenter = center && Number.isFinite(center.lat) && Number.isFinite(center.lng);
    const { lat, lng } = hasCenter ? center : DEFAULT_CENTER;
    const pins = (spot ? [spot] : spots).filter((s) => Number.isFinite(parseFloat(s.lat)) && Number.isFinite(parseFloat(s.lng)));

    return (
        <MapContainer center={[lat, lng]} zoom={zoom} style={containerStyle}>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Recenter lat={lat} lng={lng} zoom={zoom} />
            {pins.map((s) => (
                <Marker
                    key={s.id}
                    position={[parseFloat(s.lat), parseFloat(s.lng)]}
                    icon={L.icon({
                        iconUrl: getCustomMarkerIcon(`$${s.price}`),
                        iconSize: [50, 30],
                        iconAnchor: [25, 30],
                    })}
                    alt={`${s.name}, $${s.price} a night`}
                    eventHandlers={{ click: () => navigate(`/spots/${s.id}`) }}
                />
            ))}
        </MapContainer>
    );
};

export default OpenStreetMap;
