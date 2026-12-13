import './SearchBar.css';
import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getSpotsFilterThunk, getSpotsThunk } from "../../store/spots";

const MAX_SUGGESTIONS = 6;

// One entry per city and one per state that has a nest
export const getPlaces = (spots) => {
    const places = new Map();
    spots.forEach(({ city, state, country, lat, lng }) => {
        const latLng = { lat: parseFloat(lat), lng: parseFloat(lng) };
        const add = (description, locationData) => {
            if (!places.has(description)) places.set(description, { description, locationData, latLng });
        };
        add(`${city}, ${state}, ${country}`, { city, state, country });
        add(`${state}, ${country}`, { state, country });
    });
    return [...places.values()];
};

const ListingSearchBar = () => {
    const [query, setQuery] = useState("");
    const [isInputFocused, setIsInputFocused] = useState(false);
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const spots = Object.values(useSelector((state) => state.Spots.allSpots));

    const text = query.trim().toLowerCase();
    const suggestions = text
        ? getPlaces(spots).filter(({ description }) => description.toLowerCase().includes(text)).slice(0, MAX_SUGGESTIONS)
        : [];

    const handleFocus = () => {
        setIsInputFocused(true);
        if (!spots.length) dispatch(getSpotsThunk());
    };

    const handleSelect = async ({ locationData, latLng }) => {
        setQuery("");
        setIsInputFocused(false);
        await dispatch(getSpotsFilterThunk(locationData));
        navigate("/search", { state: { latLng, locationData } });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (suggestions.length) handleSelect(suggestions[0]);
    };

    return (
        <form className='search-bar-wrapper' role="search" onSubmit={handleSubmit}>
            <div className='search-bar-content'>
                <input
                    className='search-bar-input'
                    placeholder="Search destinations"
                    aria-label="Search destinations"
                    autoComplete="off"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setIsInputFocused(true); }}
                    onFocus={handleFocus}
                    onBlur={() => setIsInputFocused(false)}
                />
                <div className='search-icon'>
                    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="presentation" focusable="false" height="12px" width="12px" display="block" stroke="currentcolor" strokeWidth="5.33333" overflow="visible"><g fill="none"><path d="m13 24c6.0751322 0 11-4.9248678 11-11 0-6.07513225-4.9248678-11-11-11-6.07513225 0-11 4.92486775-11 11 0 6.0751322 4.92486775 11 11 11zm8-3 9 9"></path></g></svg>
                </div>
            </div>
            {text && isInputFocused && (
                <div className='search-bar-suggestions'>
                    {suggestions.map((place) => (
                        // mousedown, not click: the input's blur would hide the list first
                        <div className="search-suggestion" key={place.description} onMouseDown={() => handleSelect(place)}>
                            {place.description}
                        </div>
                    ))}
                    {!suggestions.length && <div className="search-suggestion">No nests there yet</div>}
                </div>
            )}
        </form>
    );
};

export default ListingSearchBar;
