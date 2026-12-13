// Price bubble shown for a nest, shared by the Google and OpenStreetMap maps
export const getCustomMarkerIcon = (price) => {
    const svg = `<svg viewBox="0 0 150 80" xmlns="http://www.w3.org/2000/svg" width="50" height="30">
    <defs>
      <filter id="shadow" x="-20%" y="-20%" width="150%" height="140%">
        <feDropShadow dx="5" dy="5" stdDeviation="2" flood-color="rgba(0, 0, 0, 0.3)" />
      </filter>
    </defs>
      <rect width="150px" height="80px" rx="38" ry="38" fill="white" stroke="white" />
      <text font-family="'Circular', -apple-system, 'BlinkMacSystemFont', 'Roboto', 'Helvetica Neue', sans-serif" x="49%" y="65%" font-size="35" font-weight="bold" text-anchor="middle" fill="black">${price}</text>
    </svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
