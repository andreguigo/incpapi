const fs = require('fs');
const cloudinary = require('../config/cloudinary');

async function uploadToCloudinary(filePath, filename) {
  try {
    return await cloudinary.uploader.upload(filePath, {
      folder: 'usuarios',
      public_id: filename,
      resource_type: 'image',
      allowed_formats: ['jpg', 'png', 'gif', 'webp'],
      overwrite: false,
      unique_filename: false,
      transformation: [
        { width: 256, height: 256, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  } finally {
    await fs.promises.unlink(filePath).catch(() => {});
  }
}

module.exports = uploadToCloudinary;
