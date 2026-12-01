# Sistema de Verificação de Uso de EPI

Sistema web com interface por abas que utiliza visão computacional para verificar se um trabalhador está usando os Equipamentos de Proteção Individual (EPI).

## O que o sistema faz

Na aba **Verificação**, o usuário pode:
- Enviar uma foto do trabalhador ou capturar pela câmera.
- Receber uma análise automática de cada EPI monitorado.
- Ver o índice de conformidade geral e quais itens estão ou não sendo usados.

## EPIs monitorados

1. Capacete de Segurança
2. Óculos de Segurança
3. Protetor Auricular
4. Máscara / Respirador
5. Luvas de Proteção
6. Botas de Segurança
7. Colete Refletivo

## Como executar

### Pré-requisitos
- Python 3.8 ou superior
- pip

### Instalação

1. Abra o terminal na pasta do projeto:
   ```
   cd sistema_epi_verificacao
   ```

2. Instale as dependências:
   ```
   pip install flask opencv-python --break-system-packages
   ```

3. Execute o servidor:
   ```
   python app.py
   ```

4. Acesse no navegador:
   ```
   http://localhost:5000
   ```

## Como funciona a detecção

O back-end utiliza OpenCV com classificadores Haar Cascades para:
- Detectar faces na imagem (região da cabeça).
- Detectar corpo superior (região do tronco).

A partir dessas regiões, o sistema analisa cores e padrões típicos para inferir o uso de:
- **Capacete**: cores branco, amarelo, azul ou laranja acima da cabeça.
- **Óculos**: regiões escuras na área dos olhos.
- **Máscara**: cobertura azul/brance/preta na boca e queixo.
- **Colete refletivo**: amarelo/lime no tronco.

Itens como protetor auricular, luvas e botas exigem detecção mais específica e, por padrão, aparecem como "Indeterminado" até que um modelo de IA customizado seja integrado.

## Personalização

Se você possui um modelo de IA treinado para detecção de EPI (ex.: YOLO, TensorFlow, PyTorch), basta substituir a função `detectar_epi()` em `app.py` pela sua lógica de inferência, mantendo o mesmo formato de retorno JSON.

## Estrutura de pastas

```
sistema_epi_verificacao/
├── app.py
├── README.md
├── templates/
│   └── index.html
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── main.js
└── uploads/          (criado automaticamente)
```
