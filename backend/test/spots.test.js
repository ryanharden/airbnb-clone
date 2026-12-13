const { test, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, Client, db, uploads, spotData } = require("./helpers");

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const MB = 1024 * 1024;

const photos = (count, { bytes = PNG, type = "image/png", name = "photo.png" } = {}) => {
    const form = new FormData();
    for (let i = 0; i < count; i++) form.append("images", new Blob([bytes], { type }), name);
    return form;
};

let owner, visitor, spot;

before(async () => {
    await start();
    owner = await Client.signUp("owner");
    visitor = await Client.signUp("visitor");
});
after(stop);

beforeEach(async () => {
    for (const model of [db.Review, db.SpotImage, db.Spot]) await model.destroy({ where: {} });
    uploads.length = 0;
    spot = await db.Spot.create(spotData({ ownerId: owner.user.id }));
});

const addPhotos = (client, form, id = spot.id) => client.request("POST", `/api/spots/${id}/images`, form);

const assertRejected = async (res, status) => {
    assert.equal(res.status, status);
    assert.ok(res.body.message);
    assert.equal(uploads.length, 0, "nothing is uploaded");
    assert.equal(await db.SpotImage.count(), 0, "nothing is saved");
};

test("the owner can add photos, and the first is the preview", async () => {
    const res = await addPhotos(owner, photos(2));
    assert.equal(res.status, 200);
    assert.equal(uploads.length, 2);
    assert.deepEqual(res.body.map((image) => [image.spotId, image.preview]), [[spot.id, true], [spot.id, false]]);
});

test("saving an edit without new photos is fine", async () => {
    // The edit form sends the listing's existing photos as text, not files
    const form = new FormData();
    form.append("images", "[object Object]");
    const res = await addPhotos(owner, form);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
});

test("a signed-out visitor can't add photos", async () => {
    const guest = new Client();
    guest.csrf = (await guest.request("GET", "/api/csrf/restore")).body["XSRF-Token"];
    await assertRejected(await addPhotos(guest, photos(1)), 401);
});

test("a user can't add photos to someone else's listing", async () => {
    await assertRejected(await addPhotos(visitor, photos(1)), 403);
});

test("ownership is checked before the files are read", async () => {
    // A file that would be a 400 for the owner is still a 403 here
    await assertRejected(await addPhotos(visitor, photos(1, { type: "text/html" })), 403);
});

test("photos for a listing that doesn't exist are a 404", async () => {
    await assertRejected(await addPhotos(owner, photos(1), 999999), 404);
});

test("files that aren't photos are refused", async () => {
    await assertRejected(await addPhotos(owner, photos(1, { type: "text/html", name: "page.html" })), 400);
    await assertRejected(await addPhotos(owner, photos(1, { type: "image/svg+xml", name: "x.svg" })), 400);
});

test("a file that only claims to be a photo is refused", async () => {
    await assertRejected(await addPhotos(owner, photos(1, { bytes: Buffer.from("<script>") })), 400);
});

test("a photo over the size limit is refused", async () => {
    await assertRejected(await addPhotos(owner, photos(1, { bytes: Buffer.concat([PNG, Buffer.alloc(4.5 * MB)]) })), 400);
});

test("a request that isn't a file upload is refused", async () => {
    await assertRejected(await addPhotos(owner, { images: ["https://elsewhere.test/a.png"] }), 400);
});

test("more than five photos at once are refused", async () => {
    await assertRejected(await addPhotos(owner, photos(6)), 400);
});

test("a listing never gets more than five photos in total", async () => {
    assert.equal((await addPhotos(owner, photos(4))).status, 200);
    assert.equal((await addPhotos(owner, photos(2))).status, 400);
    assert.equal(uploads.length, 4);
    assert.equal(await db.SpotImage.count(), 4);
});

test("if one photo can't be saved, none are", async () => {
    const create = db.SpotImage.create.bind(db.SpotImage);
    let calls = 0;
    const broken = mock.method(db.SpotImage, "create", async (...args) => {
        if (++calls === 2) throw new Error("database down");
        return create(...args);
    });
    const res = await addPhotos(owner, photos(2)).finally(() => broken.mock.restore());
    assert.equal(res.status, 500);
    assert.equal(await db.SpotImage.count(), 0);
});

test("a new listing always belongs to the signed-in user", async () => {
    const res = await visitor.request("POST", "/api/spots", spotData({
        ownerId: owner.user.id, id: 4242, createdAt: "2001-01-01"
    }));
    assert.equal(res.status, 200);
    assert.equal(res.body.ownerId, visitor.user.id);
    assert.notEqual(res.body.id, 4242);
    assert.ok(!res.body.createdAt.startsWith("2001"));
    const saved = await db.Spot.findByPk(res.body.id);
    // As text: Postgres returns decimals as strings, SQLite as numbers
    for (const [field, value] of Object.entries(spotData())) assert.equal(String(saved[field]), String(value), field);
});

test("my listings: own listings only, with preview photo and rating", async () => {
    await db.Spot.create(spotData({ ownerId: visitor.user.id }));
    const unrated = await db.Spot.create(spotData({ ownerId: owner.user.id }));
    await db.SpotImage.create({ spotId: spot.id, url: "https://photos.test/preview.png", preview: true });
    // These average 2.5 and 5, so the listing is 3.75
    await db.Review.bulkCreate([
        { cleanliness: 5, communication: 4, checkin: 3, accuracy: 2, location: 1, value: 0 },
        { cleanliness: 5, communication: 5, checkin: 5, accuracy: 5, location: 5, value: 5 }
    ].map((scores) => ({ spotId: spot.id, userId: visitor.user.id, review: "ok", ...scores })));

    const res = await owner.request("GET", "/api/spots/current");
    assert.equal(res.status, 200);
    assert.deepEqual(
        res.body.Spots.map(({ id, previewImage, avgRating }) => ({ id, previewImage, avgRating })),
        [
            { id: spot.id, previewImage: "https://photos.test/preview.png", avgRating: 3.75 },
            { id: unrated.id, previewImage: "no preview image found", avgRating: 0 }
        ]
    );
});

test("my listings is empty for a user without any", async () => {
    const res = await visitor.request("GET", "/api/spots/current");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { Spots: [] });
});

test("a database error in my listings is a 500, not a crash", async () => {
    const broken = mock.method(db.Review, "findAll", async () => { throw new Error("database down"); });
    const res = await owner.request("GET", "/api/spots/current").finally(() => broken.mock.restore());
    assert.equal(res.status, 500);
});
