const crypto = require('crypto');
const fs = require('fs');
const router = require('express').Router();
const Customer = require('../models/Customer');
const parseForm = require('../utils/parseForm');
const asString = require('../utils/asString');
const { detectImageExtension } = require('../utils/validateImage');
const { uploadToCloudinary, authJwt, exportCustomers, rateLimit } = require('../middleware');

const adminOnly = [authJwt.verifyToken, authJwt.requireAdmin];
const createLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 });
const exportLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20 });

function parsePagination(req) {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

function isValidDate(value) {
  return !value || !Number.isNaN(Date.parse(value));
}

function validateCustomerFields(fields) {
  const fullName = asString(fields.fullName)?.trim();
  const birthDate = asString(fields.birthDate);
  const phoneCustomer = asString(fields.phoneCustomer)?.trim();
  const baptismDate = asString(fields.baptismDate);
  const selectedMemberDate = asString(fields.selectedMemberDate);
  const selectedVolunteerArea = asString(fields.selectedVolunteerArea);

  if (!fullName || fullName.length > 150) return null;
  if (!birthDate || !isValidDate(birthDate)) return null;
  if (!phoneCustomer || phoneCustomer.length > 30) return null;
  if (!isValidDate(baptismDate)) return null;
  if (selectedMemberDate && selectedMemberDate.length > 50) return null;
  if (selectedVolunteerArea && selectedVolunteerArea.length > 1000) return null;

  return {
    fullName,
    birthDate,
    phoneCustomer,
    selectedVolunteerArea,
    baptismDate: baptismDate || undefined,
    selectedMemberDate,
  };
}

router.get('/export', [exportLimiter, ...adminOnly], async (req, res) => {
  try {
    const customers = await Customer.find().limit(10000).lean();
    return exportCustomers.exportCustomersExcel(req, res, customers);
  } catch (err) {
    console.error('Erro ao exportar clientes:', err);
    return res.status(500).json({ message: 'Não foi possível exportar os cadastros' });
  }
});

router.get('/', adminOnly, async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req);
    const [customers, total] = await Promise.all([
      Customer.find().select('-cloudinaryId -__v').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Customer.countDocuments(),
    ]);

    return res.json({ data: customers, page, limit, total });
  } catch (err) {
    console.error('Erro ao listar clientes:', err);
    return res.status(500).json({ message: 'Não foi possível listar os cadastros' });
  }
});

router.get('/:id', adminOnly, async (req, res) => {
  try {
    const customer = await Customer.findOne({ id: req.params.id }).select('-cloudinaryId -__v').lean();
    if (!customer) return res.status(404).json({ error: 'Não encontrado' });
    return res.json(customer);
  } catch (err) {
    console.error('Erro ao consultar cliente:', err);
    return res.status(500).json({ message: 'Não foi possível consultar o cadastro' });
  }
});

// O cadastro de voluntários continua público, mas com limite de requisições,
// validação dos campos e verificação do conteúdo real da imagem.
router.post('/', createLimiter, async (req, res) => {
  let imageFile;

  try {
    const { fields, files } = await parseForm(req);
    imageFile = Array.isArray(files.image) ? files.image[0] : files.image;

    if (!imageFile?.filepath) {
      return res.status(400).json({ success: false, message: 'Arquivo de imagem não enviado' });
    }

    const customerFields = validateCustomerFields(fields);
    if (!customerFields) {
      return res.status(400).json({ success: false, message: 'Dados do cadastro inválidos' });
    }

    const extension = await detectImageExtension(imageFile.filepath);
    if (!extension) {
      return res.status(400).json({ success: false, message: 'Formato de imagem não permitido' });
    }

    // Não incluir nome nem outros dados pessoais no identificador público.
    const uniqueFilename = `user_${crypto.randomUUID()}.${extension}`;
    const cloudinaryResult = await uploadToCloudinary(imageFile.filepath, uniqueFilename);
    imageFile = null;

    const newCustomer = await Customer.create({
      ...customerFields,
      fileNameUrl: cloudinaryResult.secure_url,
      cloudinaryId: cloudinaryResult.public_id,
    });

    return res.status(201).json({
      success: true,
      message: 'Cliente registrado com sucesso',
      data: {
        id: newCustomer.id,
        fullName: newCustomer.fullName,
        fileNameUrl: newCustomer.fileNameUrl,
      },
    });
  } catch (err) {
    console.error('Erro ao criar cliente:', err);
    return res.status(500).json({ success: false, message: 'Não foi possível concluir o cadastro' });
  } finally {
    if (imageFile?.filepath) {
      await fs.promises.unlink(imageFile.filepath).catch(() => {});
    }
  }
});

module.exports = router;
