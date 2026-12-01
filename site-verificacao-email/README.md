# Site com Verificação de Email

Exemplo simples de frontend + backend para envio e validação de código de verificação por email.

## Estrutura
- `index.html` — página frontend (HTML/CSS/JS puro)
- `server.js` — backend em Node.js/Express
- `package.json` — dependências

## Como rodar localmente

1. Instale as dependências:
```bash
npm install
```

2. (Opcional) Crie um arquivo `.env` com suas credenciais de email real:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app
EMAIL_FROM=seu-email@gmail.com
```

3. Inicie o servidor:
```bash
node server.js
```

4. Abra o `index.html` no navegador (ou sirva com qualquer servidor estático) e aponte o fetch para `http://localhost:3000/api`.

## Como funciona

1. O usuário digita o email no site.
2. O backend gera um código de 6 dígitos, armazena temporariamente (em memória neste exemplo) e envia por email.
3. O usuário digita o código recebido.
4. O backend valida se o código confere e não expirou (10 minutos).

## Importante para produção

- **Não armazene códigos apenas em memória.** Use um banco de dados (Redis, PostgreSQL, MongoDB, etc.) com expiração automática.
- **Use HTTPS** em produção.
- **Proteja contra brute force** (limite de tentativas por email/IP).
- **Use um serviço de email real** (SendGrid, Mailgun, Amazon SES, Gmail com senha de app, etc.) em vez do Ethereal de teste.
- Nunca exponha o código de verificação na resposta da API em produção (o campo `code` está presente aqui apenas para facilitar testes com Ethereal).

## Testando sem email real

Se não configurar `.env`, o servidor cria automaticamente uma conta de teste do Ethereal. O link de visualização da mensagem é impresso no terminal, e o próprio código aparece na resposta da API (apenas em modo desenvolvimento).
