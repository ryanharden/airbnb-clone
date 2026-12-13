// Real Express app over HTTP, with a throwaway in-memory database and a fake
// photo store. Set up before app.js loads: it reads these when required.
process.env.NODE_ENV = "development";
process.env.DB_FILE = ":memory:";
process.env.JWT_SECRET = "test-only";
process.env.JWT_EXPIRES_IN = "3600";
process.env.BLOB_READ_WRITE_TOKEN = "test-only";

const uploads = [];
const blobPath = require.resolve("@vercel/blob");
require.cache[blobPath] = {
    id: blobPath,
    filename: blobPath,
    loaded: true,
    exports: {
        put: async (name) => {
            uploads.push(name);
            return { url: `https://photos.test/${uploads.length}-${name}` };
        }
    }
};

const app = require("../app");
const db = require("../db/models");

let server;
let base;

const start = async () => {
    db.sequelize.options.logging = false;
    await db.sequelize.sync({ force: true });
    await new Promise((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
    base = `http://127.0.0.1:${server.address().port}`;
};

const stop = async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await db.sequelize.close();
};

// A browser-like client: keeps its cookies and sends the CSRF header
class Client {
    cookies = new Map();

    async request(method, path, body) {
        const headers = { Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ") };
        if (method !== "GET") headers["XSRF-Token"] = this.csrf;
        if (body && !(body instanceof FormData)) {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(body);
        }
        // Fails a request that never gets an answer, instead of hanging the run
        const res = await fetch(base + path, { method, headers, body, signal: AbortSignal.timeout(5000) });
        for (const cookie of res.headers.getSetCookie()) {
            const [pair] = cookie.split(";");
            const at = pair.indexOf("=");
            this.cookies.set(pair.slice(0, at), pair.slice(at + 1));
        }
        return { status: res.status, body: await res.json() };
    }

    static async signUp(username) {
        const client = new Client();
        client.csrf = (await client.request("GET", "/api/csrf/restore")).body["XSRF-Token"];
        const { body } = await client.request("POST", "/api/users", {
            username, email: `${username}@example.com`, password: "password", firstName: "Test", lastName: "User"
        });
        client.user = body.user;
        return client;
    }
}

const spotData = (changes) => ({
    address: "1 Main St", city: "Bend", state: "Oregon", country: "United States",
    lat: 44, lng: -121, name: "Cabin", description: "A cabin", price: 100, category: "Cabin",
    guests: 2, bedrooms: 1, beds: 1, bathrooms: 1,
    wifi: true, parking: true, kitchen: true, pets: false, washer: false, dryer: false,
    ...changes
});

module.exports = { start, stop, Client, db, uploads, spotData };
