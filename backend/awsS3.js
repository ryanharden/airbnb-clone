const AWS = require("aws-sdk");
// name of your bucket here
const NAME_OF_BUCKET = "nomad-nest";

const multer = require("multer");
const { put } = require("@vercel/blob");

//  make sure to set environment variables in production for:
//  AWS_ACCESS_KEY_ID
//  AWS_SECRET_ACCESS_KEY
//  and aws will automatically use those environment variables

const s3 = new AWS.S3({ apiVersion: "2006-03-01" });

// --------------------------- Public UPLOAD ------------------------

const singlePublicFileUpload = async (file) => {
	const { originalname, mimetype, buffer } = await file;
	const path = require("path");
	// name of the file in your S3 bucket will be the date in ms plus the extension name
	const Key = new Date().getTime().toString() + path.extname(originalname);

	// On Vercel, uploads go to the project's Blob store; elsewhere, to S3
	if (process.env.BLOB_READ_WRITE_TOKEN) {
		const blob = await put(Key, buffer, {
			access: "public",
			contentType: mimetype,
			addRandomSuffix: true,
		});
		return blob.url;
	}

	const uploadParams = {
		Bucket: NAME_OF_BUCKET,
		Key,
		Body: buffer,
		ACL: "public-read",
	};
	const result = await s3.upload(uploadParams).promise();

	// save the name of the file in your bucket as the key in your database to retrieve for later
	return result.Location;
};

const multiplePublicFileUpload = async (files) => {
	return await Promise.all(
		files.map((file) => {
			return singlePublicFileUpload(file);
		})
	);
};

// --------------------------- Prviate UPLOAD ------------------------

const singlePrivateFileUpload = async (file) => {
	const { originalname, mimetype, buffer } = await file;
	const path = require("path");
	// name of the file in your S3 bucket will be the date in ms plus the extension name
	const Key = new Date().getTime().toString() + path.extname(originalname);
	const uploadParams = {
		Bucket: NAME_OF_BUCKET,
		Key,
		Body: buffer,
	};
	const result = await s3.upload(uploadParams).promise();

	// save the name of the file in your bucket as the key in your database to retrieve for later
	return result.Key;
};

const multiplePrivateFileUpload = async (files) => {
	return await Promise.all(
		files.map((file) => {
			return singlePrivateFileUpload(file);
		})
	);
};

const retrievePrivateFile = (key) => {
	let fileUrl;
	if (key) {
		fileUrl = s3.getSignedUrl("getObject", {
			Bucket: NAME_OF_BUCKET,
			Key: key,
		});
	}
	return fileUrl || key;
};

// --------------------------- Storage ------------------------

const storage = multer.memoryStorage({
	destination: function (req, file, callback) {
		callback(null, "");
	},
});

const singleMulterUpload = (nameOfKey) =>
	multer({ storage: storage }).single(nameOfKey);

// Vercel refuses request bodies over 4.5 MB, so one photo can't be larger
const MAX_PHOTO_MB = 4;

const PHOTO_SIGNATURES = {
	"image/jpeg": ["ffd8ff"],
	"image/jpg": ["ffd8ff"],
	"image/png": ["89504e470d0a1a0a"],
	"image/gif": ["474946383761", "474946383961"],
};

const badUpload = (message) =>
	Object.assign(new Error(message), {
		status: 400,
		title: "Bad request.",
		errors: [message],
	});

// The browser names the file's type; its first bytes show what it really is
const isPhoto = ({ mimetype, buffer }) =>
	PHOTO_SIGNATURES[mimetype].some((signature) =>
		buffer.toString("hex", 0, 8).startsWith(signature)
	);

// Reads up to maxCount photos into req.files; anything else is a 400
const photoUpload = (nameOfKey, maxCount) => {
	const readFiles = multer({
		storage,
		limits: { fileSize: MAX_PHOTO_MB * 1024 * 1024, files: maxCount },
		fileFilter: (_req, file, callback) =>
			Object.hasOwn(PHOTO_SIGNATURES, file.mimetype)
				? callback(null, true)
				: callback(badUpload("Photos must be JPEG, PNG or GIF files")),
	}).array(nameOfKey);

	return (req, res, next) =>
		readFiles(req, res, (err) => {
			if (err?.code === "LIMIT_FILE_SIZE") {
				return next(badUpload(`Each photo must be ${MAX_PHOTO_MB} MB or smaller`));
			}
			if (err?.code === "LIMIT_FILE_COUNT") {
				return next(badUpload(`A spot can have a max of ${maxCount} images`));
			}
			// multer leaves req.files unset when the request isn't a file upload
			if (err || !req.files) {
				return next(err?.status ? err : badUpload("The photos couldn't be read"));
			}
			if (!req.files.every(isPhoto)) {
				return next(badUpload("Photos must be JPEG, PNG or GIF files"));
			}
			return next();
		});
};

module.exports = {
	s3,
	singlePublicFileUpload,
	multiplePublicFileUpload,
	singlePrivateFileUpload,
	multiplePrivateFileUpload,
	retrievePrivateFile,
	singleMulterUpload,
	photoUpload,
	badUpload,
};
