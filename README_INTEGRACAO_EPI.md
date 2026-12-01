# SNE safe - Integracao da deteccao local de EPI (aba Verificacao)

Este README explica como colocar o site SNE safe com deteccao local de EPI (sem chave de API) para funcionar no seu computador.

## O que foi integrado

Na aba **Verificacao** do site `sne-safe.html`, o botao **Analisar fotos** agora tenta primeiro a deteccao local (OpenCV via servidor Flask na porta 5001) e, so se nao conseguir, avisa que e necessario configurar uma IA externa (Anthropic/Vercel).

Os resultados da deteccao local preenchem automaticamente os EPIs selecionados e o banner de IA da verificacao, usando a mesma interface existente (`iaTagHTML` / `renderIA`).

## Arquivos nesta pasta

- `sne-safe.html` — site integrado com deteccao local de EPI na aba Verificacao.
- `app_epi_api.py` — servidor Flask (porta 5001) com endpoint POST `/detectar` e GET `/status`.
- `README_INTEGRACAO_EPI.md` — este arquivo.

## Como executar

### 1. Instalar dependencias do servidor de deteccao

Abra um terminal na pasta e instale Flask, OpenCV e CORS:

```bash
pip install flask opencv-python flask-cors --break-system-packages
```

### 2. Iniciar o servidor de deteccao local

```bash
python app_epi_api.py
```

O servidor ficara disponível em: `http://localhost:5001`

Para testar se esta online, abra no navegador:

```
http://localhost:5001/status
```

Deve retornar algo como `{"online":true,"servico":"detecao-epi-local"}`.

### 3. Abrir o site

Abra o arquivo `sne-safe.html` diretamente no navegador (duplo clique) ou sirva por qualquer servidor estatico.

Cadastre-se / faça login e acesse a aba **Verificacao**.

### 4. Usar a deteccao de EPI

1. Na aba Verificacao, marque os EPIs que aparecem na foto (chip ativo = verde).
2. Tire uma foto com a câmera ou envie da galeria (max. 3 fotos).
3. Clique em **Analisar fotos**.
4. O sistema chama `http://localhost:5001/detectar` com a imagem e mostra:
   - conformidade percentual,
   - quais EPIs estao usando / nao usando / incertos,
   - um resumo curto em portugues.
5. Se quiser, use o botao **Marcar so o que a IA viu** para sincronizar os chips com o resultado da deteccao.
6. Adicione uma observacao e clique em **Enviar verificacao**.

O almoxarife (usuario do tipo almoxarife) pode revisar, aprovar ou reprovar as verificacoes da equipe na mesma aba.

## Deteccao local vs IA externa

- **Local (padrao)**: usa OpenCV com Haar Cascades e analise de cores HSV. Nao precisa de chave de API e funciona offline depois de instalar as dependencias. Deteccao de: capacete, oculos, mascara, luvas, botas e colete refletivo.
- **Externa (opcional)**: na aba Verificacao, abra **Configurar IA**, escolha o modo **API externa**, informe a chave e o endpoint (Anthropic ou Vercel). O sistema enviara as fotos para analise externa.

Itens como protetor auricular, cinto de seguranca e protetor facial nao sao detetados pela versao local do OpenCV e aparecem como "incerto" ate que um modelo de IA customizado seja integrado.

## Solucao de problemas

- **Erro ao conectar ao servidor local**: certifique-se de que `python app_epi_api.py` esta rodando e que a porta 5001 nao esta bloqueada por firewall. O endpoint usado eh `http://localhost:5001/detectar` (pode ser alterado em Configurar IA).
- **Fotos nao analisam**: adicione pelo menos uma foto antes de clicar em Analisar fotos (max. 3).
- **Tudo aparece incerto**: a deteccao local depende da qualidade da foto e do enquadramento (rosto e tronco visiveis). Tire uma foto mais aberta e bem iluminada.

## Observacao sobre permissao de camera

No navegador, a captura por camera so funciona em contexto seguro (localhost ou HTTPS). Se abrir o arquivo HTML diretamente (file://), a camera pode nao funcionar; use a galeria ou sirva o arquivo por um servidor local.