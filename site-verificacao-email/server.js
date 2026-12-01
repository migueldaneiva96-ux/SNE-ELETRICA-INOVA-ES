const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Armazena códigos em memória (apenas para exemplo).
// Em produção use um banco de dados e defina expiração adequada.
const verificationCodes = new Map();

// ---------------------------------------------------------------------------
// Configuração do transporte de email
// ---------------------------------------------------------------------------
// Para testes reais, preencha as variáveis de ambiente no arquivo .env:
// EMAIL_HOST=smtp.gmail.com
// EMAIL_PORT=587
// EMAIL_USER=seu-email@gmail.com
// EMAIL_PASS=sua-senha-de-app
// EMAIL_FROM=seu-email@gmail.com
//
// Se não preencher, o servidor cria uma conta de teste do Ethereal automaticamente.
async function createTransporter() {
  if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  // Conta de teste Ethereal (apenas desenvolvimento)
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
}

let transporter;
createTransporter().then((t) => {
  transporter = t;
  console.log('Transporte de email pronto.');
});

// ---------------------------------------------------------------------------
// Rota: solicitar código de verificação
// ---------------------------------------------------------------------------
app.post('/api/send-verification', async (req, res) => {
  const { email } = req.body;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'Email inválido.' });
  }

  // Gera código de 6 dígitos
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const id = uuidv4();
  const expiresAt = Date.now() + 10 * 60 * 1000; // expira em 10 minutos

  verificationCodes.set(id, { email, code, expiresAt, verified: false });

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Verificação" <noreply@exemplo.com>',
      to: email,
      subject: 'Seu código de verificação',
      text: `Olá! Seu código de verificação é: ${code}. Este código expira em 10 minutos.`,
      html: `
        <div style="font-family:sans-serif; max-width:600px; margin:auto;">
          <h2>Verificação de email</h2>
          <p>Olá! Seu código de verificação é:</p>
          <div style="font-size:32px; font-weight:bold; letter-spacing:4px; padding:20px; background:#f4f4f4; text-align:center; border-radius:8px;">
            ${code}
          </div>
          <p>Este código expira em 10 minutos.</p>
        </div>
      `,
    });

    console.log('Email enviado:', nodemailer.getTestMessageUrl(info));

    return res.json({
      ok: true,
      message: 'Código enviado com sucesso.',
      verificationId: id,
      // Em ambiente de teste (Ethereal), expõe o código para você não precisar checar o email:
      ...(process.env.NODE_ENV === 'development' ? { code } : {}),
    });
  } catch (err) {
    console.error('Erro ao enviar email:', err);
    return res.status(500).json({ ok: false, message: 'Falha ao enviar email.' });
  }
});

// ---------------------------------------------------------------------------
// Rota: verificar código
// ---------------------------------------------------------------------------
app.post('/api/verify-email', (req, res) => {
  const { verificationId, code } = req.body;

  if (!verificationId || !code) {
    return res.status(400).json({ ok: false, message: 'Dados incompletos.' });
  }

  const record = verificationCodes.get(verificationId);

  if (!record) {
    return res.status(404).json({ ok: false, message: 'Solicitação de verificação não encontrada.' });
  }

  if (record.verified) {
    return res.json({ ok: true, message: 'Email já verificado.' });
  }

  if (Date.now() > record.expiresAt) {
    verificationCodes.delete(verificationId);
    return res.status(410).json({ ok: false, message: 'Código expirado. Solicite um novo.' });
  }

  if (record.code !== code) {
    return res.status(400).json({ ok: false, message: 'Código incorreto.' });
  }

  record.verified = true;
  return res.json({ ok: true, message: 'Email verificado com sucesso!' });
});

// ---------------------------------------------------------------------------
// Rota: reenviar código
// ---------------------------------------------------------------------------
app.post('/api/resend-verification', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ ok: false, message: 'Email é obrigatório.' });
  }

  // Invalida códigos anteriores para este email
  for (const [id, record] of verificationCodes.entries()) {
    if (record.email === email) {
      verificationCodes.delete(id);
    }
  }

  // Redireciona para a lógica de envio
  req.body = { email };
  return app.handle(req, res);
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
