import { getPlaces } from "./ListingSearchBar";

test("lists each city and state once, with coordinates as numbers", () => {
    const spot = { country: "United States", lat: "32.7", lng: "-117.1" };
    const places = getPlaces([
        { ...spot, city: "San Diego", state: "California" },
        { ...spot, city: "San Diego", state: "California" },
        { ...spot, city: "Big Bear", state: "California" },
    ]);

    expect(places.map((p) => p.description)).toEqual([
        "San Diego, California, United States",
        "California, United States",
        "Big Bear, California, United States",
    ]);
    expect(places[0].latLng).toEqual({ lat: 32.7, lng: -117.1 });
    expect(places[1].locationData).toEqual({ state: "California", country: "United States" });
});
