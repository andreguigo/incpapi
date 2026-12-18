const { IncomingForm } = require('formidable');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      maxFileSize: 5 * 1024 * 1024,
      maxFiles: 1,
      maxFields: 20,
      maxFieldsSize: 100 * 1024,
      allowEmptyFiles: false,
      keepExtensions: false,
      filter: ({ mimetype }) => ALLOWED_MIME_TYPES.has(mimetype),
    });

    form.parse(req, (err, fields, files) => {
      if (err) return reject(err);
      return resolve({ fields, files });
    });
  });
}

module.exports = parseForm;
