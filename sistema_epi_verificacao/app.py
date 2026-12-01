from flask import Flask, render_template, request, jsonify, send_from_directory
import os
import cv2
import numpy as np
from werkzeug.utils import secure_filename
from datetime import datetime

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Tipos de EPI monitorados pelo sistema
EPI_ITEMS = [
    {'id': 'capacete', 'nome': 'Capacete de Segurança', 'icone': '⛑️'},
    {'id': 'oculos', 'nome': 'Óculos de Segurança', 'icone': '👓'},
    {'id': 'protete_auricular', 'nome': 'Protetor Auricular', 'icone': '🎧'},
    {'id': 'mascara', 'nome': 'Máscara / Respirador', 'icone': '😷'},
    {'id': 'luvas', 'nome': 'Luvas de Proteção', 'icone': '🧤'},
    {'id': 'botas', 'nome': 'Botas de Segurança', 'icone': '👢'},
    {'id': 'colete', 'nome': 'Colete Refletivo', 'icone': '🦺'},
]


def detectar_epi(image_path):
    """
    Analisa uma imagem e verifica o uso de EPI por visão computacional.
    Utiliza detecção de faces (Haar Cascades) para localizar a cabeça
    e detecção de corpo superior para localizar o tronco, avaliando cores
    e regiões típicas de cada equipamento.
    """
    img = cv2.imread(image_path)
    if img is None:
        return {'erro': 'Não foi possível processar a imagem'}

    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Detecção de face para região da cabeça (capacete, óculos, máscara)
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    )
    faces = face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(30, 30))

    # Detecção de corpo superior para região do tronco (colete)
    body_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_upperbody.xml'
    )
    bodies = body_cascade.detectMultiScale(gray, 1.1, 3)

    resultado = {}

    # --- Capacete: região acima da face, cores típicas (branco, amarelo, azul, laranja) ---
    if len(faces) > 0:
        fx, fy, fw, fh = faces[0]
        top = max(0, fy - 90)
        regiao_cabeca = img[top:fy, fx:fx + fw]
        if regiao_cabeca.size > 0:
            hsv_cabeca = cv2.cvtColor(regiao_cabeca, cv2.COLOR_BGR2HSV)
            mask_branco = cv2.inRange(hsv_cabeca, np.array([0, 0, 200]), np.array([180, 60, 255]))
            mask_amarelo = cv2.inRange(hsv_cabeca, np.array([20, 100, 100]), np.array([40, 255, 255]))
            mask_azul = cv2.inRange(hsv_cabeca, np.array([90, 100, 100]), np.array([130, 255, 255]))
            mask_laranja = cv2.inRange(hsv_cabeca, np.array([10, 100, 100]), np.array([25, 255, 255]))
            total_pixels = regiao_cabeca.shape[0] * regiao_cabeca.shape[1]
            epi_detectado = (
                cv2.countNonZero(mask_branco)
                + cv2.countNonZero(mask_amarelo)
                + cv2.countNonZero(mask_azul)
                + cv2.countNonZero(mask_laranja)
            ) > total_pixels * 0.15
            resultado['capacete'] = 'usando' if epi_detectado else 'nao_usando'
        else:
            resultado['capacete'] = 'indeterminado'
    else:
        resultado['capacete'] = 'indeterminado'

    # --- Óculos de segurança: região dos olhos na face ---
    if len(faces) > 0:
        fx, fy, fw, fh = faces[0]
        regiao_olhos = img[fy:fy + fh // 2, fx:fx + fw]
        if regiao_olhos.size > 0:
            hsv_olhos = cv2.cvtColor(regiao_olhos, cv2.COLOR_BGR2HSV)
            mask_escuro = cv2.inRange(hsv_olhos, np.array([0, 0, 0]), np.array([180, 255, 120]))
            total = regiao_olhos.shape[0] * regiao_olhos.shape[1]
            resultado['oculos'] = 'usando' if cv2.countNonZero(mask_escuro) > total * 0.20 else 'nao_usando'
        else:
            resultado['oculos'] = 'indeterminado'
    else:
        resultado['oculos'] = 'indeterminado'

    # --- Máscara / respirador: região abaixo do nariz (boca/queixo) ---
    if len(faces) > 0:
        fx, fy, fw, fh = faces[0]
        regiao_boca = img[fy + fh // 2:fy + fh, fx:fx + fw]
        if regiao_boca.size > 0:
            hsv_boca = cv2.cvtColor(regiao_boca, cv2.COLOR_BGR2HSV)
            mask_azul_cirurgica = cv2.inRange(hsv_boca, np.array([90, 50, 50]), np.array([130, 255, 255]))
            mask_branco = cv2.inRange(hsv_boca, np.array([0, 0, 200]), np.array([180, 60, 255]))
            mask_preto = cv2.inRange(hsv_boca, np.array([0, 0, 0]), np.array([180, 255, 60]))
            total = regiao_boca.shape[0] * regiao_boca.shape[1]
            cobertura = (
                cv2.countNonZero(mask_azul_cirurgica)
                + cv2.countNonZero(mask_branco)
                + cv2.countNonZero(mask_preto)
            )
            resultado['mascara'] = 'usando' if cobertura > total * 0.25 else 'nao_usando'
        else:
            resultado['mascara'] = 'indeterminado'
    else:
        resultado['mascara'] = 'indeterminado'

    # --- Colete refletivo: tronco, cores amarelo/lime/refletivo ---
    if len(bodies) > 0:
        bx, by, bw, bh = bodies[0]
        regiao_trono = img[by:by + bh // 2, bx:bx + bw]
        if regiao_trono.size > 0:
            hsv_trono = cv2.cvtColor(regiao_trono, cv2.COLOR_BGR2HSV)
            mask_amarelo_refletivo = cv2.inRange(hsv_trono, np.array([20, 150, 150]), np.array([40, 255, 255]))
            mask_laranja_refletivo = cv2.inRange(hsv_trono, np.array([10, 150, 150]), np.array([25, 255, 255]))
            total = regiao_trono.shape[0] * regiao_trono.shape[1]
            cobertura = cv2.countNonZero(mask_amarelo_refletivo) + cv2.countNonZero(mask_laranja_refletivo)
            resultado['colete'] = 'usando' if cobertura > total * 0.20 else 'nao_usando'
        else:
            resultado['colete'] = 'indeterminado'
    else:
        resultado['colete'] = 'indeterminado'

    # Itens que dependem de detecção mais específica ficam como indeterminado por ora
    for item in EPI_ITEMS:
        if item['id'] not in resultado:
            resultado[item['id']] = 'indeterminado'

    usando = sum(1 for v in resultado.values() if v == 'usando')
    nao_usando = sum(1 for v in resultado.values() if v == 'nao_usando')
    total = len(resultado)

    return {
        'data_hora': datetime.now().strftime('%d/%m/%Y %H:%M:%S'),
        'imagem': os.path.basename(image_path),
        'total_itens': total,
        'usando': usando,
        'nao_usando': nao_usando,
        'indeterminado': total - usando - nao_usando,
        'conformidade': round((usando / total) * 100, 1) if total > 0 else 0,
        'detalhes': resultado,
        'pessoa_detectada': len(faces) > 0 or len(bodies) > 0,
    }


@app.route('/')
def index():
    return render_template('index.html', epi_items=EPI_ITEMS)


@app.route('/verificar', methods=['POST'])
def verificar():
    if 'imagem' not in request.files:
        return jsonify({'erro': 'Nenhuma imagem enviada'}), 400

    file = request.files['imagem']
    if file.filename == '':
        return jsonify({'erro': 'Nenhum arquivo selecionado'}), 400

    filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f"{timestamp}_{filename}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    resultado = detectar_epi(filepath)
    return jsonify(resultado)


@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
