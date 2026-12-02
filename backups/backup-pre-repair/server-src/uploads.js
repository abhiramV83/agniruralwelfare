import multer from "multer";
import mongoose from "mongoose";
import { GridFSBucket, ObjectId } from "mongodb";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const buckets = {};
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 10, fields: 100, fieldSize: 50000 },
});

function bucket(name) {
  if (!mongoose.connection.db) throw Object.assign(new Error("File storage is not connected."), { status: 503 });
  return buckets[name] ||= new GridFSBucket(mongoose.connection.db, { bucketName: name });
}

export async function saveUpload(file, folder, { isPublic = folder === "gallery" } = {}) {
  if (!file) return undefined;
  if (file.size > MAX_FILE_SIZE) throw Object.assign(new Error("Upload must be 5 MB or smaller."), { status: 413 });

  // 1. Gallery folder: requires valid image for public image gallery
  if (folder === "gallery") {
    const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    if (!isImage) {
      throw Object.assign(new Error("Choose a JPEG, PNG or WebP image."), { status: 400 });
    }
    let buffer;
    try {
      buffer = await sharp(file.buffer, { limitInputPixels: 25000000 })
        .rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 86, mozjpeg: true })
        .toBuffer();
    } catch {
      throw Object.assign(new Error("The image could not be decoded."), { status: 400 });
    }
    const bucketName = "publicFiles";
    const filename = `${randomUUID()}.jpg`;
    const id = new ObjectId();
    const uploadStream = bucket(bucketName).openUploadStream(filename, {
      id,
      contentType: "image/jpeg",
      metadata: {
        originalName: path.basename(file.originalname).slice(0, 200),
        visibility: "public",
        category: folder,
      },
    });
    await new Promise((resolve, reject) => {
      uploadStream.once("error", reject);
      uploadStream.once("finish", resolve);
      uploadStream.end(buffer);
    });
    return { fileId: id.toString(), filename: path.basename(file.originalname).slice(0, 200), mimetype: "image/jpeg", size: buffer.length, bucket: bucketName };
  }

  // 2. All other forms & uploads (Registration, Cadets, Volunteers, Interns, EPFO, KYC, Documents):
  // Accept ANY type of valid file as input to complete the form submission
  let buffer = file.buffer;
  let mimetype = file.mimetype || "application/octet-stream";
  let ext = path.extname(file.originalname).toLowerCase();
  if (!ext) {
    if (mimetype === "application/pdf") ext = ".pdf";
    else if (mimetype.startsWith("image/")) ext = ".jpg";
    else ext = ".bin";
  }

  // Prevent disguised / corrupted PDF files
  const isPdf = ext === ".pdf" || file.mimetype === "application/pdf";
  if (isPdf && buffer.subarray(0, 5).toString() !== "%PDF-") {
    throw Object.assign(new Error("The PDF file is corrupted or invalid."), { status: 400 });
  }

  // Optimize standard photos with sharp if possible; fallback seamlessly to raw buffer if not
  if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
    try {
      const optimized = await sharp(file.buffer, { limitInputPixels: 25000000 })
        .rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 86, mozjpeg: true })
        .toBuffer();
      buffer = optimized;
      mimetype = "image/jpeg";
      ext = ".jpg";
    } catch {
      // Retain original buffer on non-fatal decode issues
      buffer = file.buffer;
    }
  }

  const bucketName = isPublic ? "publicFiles" : "privateFiles";
  const filename = `${randomUUID()}${ext}`;
  const id = new ObjectId();
  const uploadStream = bucket(bucketName).openUploadStream(filename, {
    id,
    contentType: mimetype,
    metadata: {
      originalName: path.basename(file.originalname).slice(0, 200),
      visibility: isPublic ? "public" : "private",
      category: folder,
    },
  });
  await new Promise((resolve, reject) => {
    uploadStream.once("error", reject);
    uploadStream.once("finish", resolve);
    uploadStream.end(buffer);
  });
  return { fileId: id.toString(), filename: path.basename(file.originalname).slice(0, 200), mimetype, size: buffer.length, bucket: bucketName };
}

export async function saveBufferAsFile(buffer, originalname, mimetype = "application/pdf", { isPublic = false, category = "id-cards" } = {}) {
  const ext = path.extname(originalname).toLowerCase() || ".pdf";
  const bucketName = isPublic ? "publicFiles" : "privateFiles";
  const filename = `${randomUUID()}${ext}`;
  const id = new ObjectId();
  const uploadStream = bucket(bucketName).openUploadStream(filename, {
    id,
    contentType: mimetype,
    metadata: {
      originalName: originalname.slice(0, 200),
      visibility: isPublic ? "public" : "private",
      category,
    },
  });
  await new Promise((resolve, reject) => {
    uploadStream.once("error", reject);
    uploadStream.once("finish", resolve);
    uploadStream.end(buffer);
  });
  return { fileId: id.toString(), filename: originalname.slice(0, 200), mimetype, size: buffer.length, bucket: bucketName };
}

export async function removeUpload(fileRef) {
  if (!fileRef?.fileId || !["privateFiles", "publicFiles"].includes(fileRef.bucket)) return;
  try { await bucket(fileRef.bucket).delete(new ObjectId(fileRef.fileId)); } catch { /* Cleanup is best effort after a failed document write. */ }
}

export async function getFileInfo(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const objectId = new ObjectId(id);
  for (const name of ["publicFiles", "privateFiles"]) {
    const [file] = await bucket(name).find({ _id: objectId }).limit(1).toArray();
    if (file) return { file, bucketName: name, bucket: bucket(name) };
  }
  return null;
}

export async function getFileBuffer(fileRef) {
  if (!fileRef?.fileId || !["privateFiles", "publicFiles"].includes(fileRef.bucket)) return null;
  const info = await getFileInfo(fileRef.fileId);
  if (!info || info.bucketName !== fileRef.bucket) return null;
  return new Promise((resolve, reject) => {
    const chunks = [];
    const stream = info.bucket.openDownloadStream(info.file._id);
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.once("error", reject);
    stream.once("end", () => resolve(Buffer.concat(chunks)));
  });
}

export function pipeGridFile(info, res) {
  res.set({ "Content-Type": info.file.contentType || "application/octet-stream", "Content-Length": String(info.file.length), "Content-Disposition": `inline; filename="${String(info.file.metadata?.originalName || info.file.filename).replace(/[\r\n"\\]/g, "_")}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": info.bucketName === "privateFiles" ? "private, no-store" : "public, max-age=86400" });
  info.bucket.openDownloadStream(info.file._id).on("error", (error) => { if (!res.headersSent) res.status(404).json({ message: "File not found." }); else res.end(); }).pipe(res);
}
