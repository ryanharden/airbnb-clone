import React from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { parsePath, useNavigate } from 'react-router-dom';
import { Wrapper } from "@googlemaps/react-wrapper";
import OpenStreetMap from "./OpenStreetMap";
import { getCustomMarkerIcon } from "./markerIcon";

const containerStyle = {
    width: '100%',
    height: '100%',
};

// const center = {
//     lat: 38.3332,
//     lng: -123.0481,
// };


const Maps = ({ mapRef, setNewListingLat, setNewListingLng, spots = [], center, zoom, spot = null }) => {
    const navigate = useNavigate();

    const handleMarkerClick = (spotId) => {
        navigate(`/spots/${spotId}`);
    };

    // const { isLoaded } = useJsApiLoader({
    //     id: 'google-map-script',
    //     googleMapsApiKey: apiKey,
    //     libraries: GOOGLE_MAPS_LIBRARIES,
    // });
    const createMarker = (spot) => (
        <Marker
            key={spot.id}
            position={{ lat: parseFloat(spot.lat), lng: parseFloat(spot.lng) }}
            icon={getCustomMarkerIcon(`$${spot.price}`)}
            onClick={() => handleMarkerClick(spot.id)}
        />
    );
    const markers = spot ? [createMarker(spot)] : spots.map(createMarker);
    return (
        <>
            {/* {isLoaded && ( */}
            <Wrapper apiKey={process.env.REACT_APP_MAPS_API_KEY} libraries={["places"]}>
                <GoogleMap
                    mapContainerStyle={containerStyle}
                    center={center || { lat: 38.3332, lng: -123.0481 }}
                    zoom={zoom}
                // fullscreenControl={false}
                >
                    {markers}
                </GoogleMap>
                {/* )} */}
            </Wrapper>
        </>
    );
};

// Without a Google Maps key, fall back to OpenStreetMap, which needs none
export default React.memo(process.env.REACT_APP_MAPS_API_KEY ? Maps : OpenStreetMap);
