/* Sistema de Verificação de EPI - Script Principal */

let imagemSelecionada = null;
let streamAtivo = null;

// --- Abas ---
function abrirAba(evt, nomeAba) {
    // Esconde todas as abas
    document.querySelectorAll('.aba-conteudo').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));

    // Mostra a aba selecionada
    document.getElementById(nomeAba).classList.add('active');
    if (evt) evt.currentTarget.classList.add('active');
}

// --- Seleção de imagem via input ---
const inputImagem = document.getElementById('inputImagem');
inputImagem.addEventListener('change', function (e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;

    const leitor = new FileReader();
    leitor.onload = function (event) {
        imagemSelecionada = event.target.result;
        document.getElementById('imgPreview').src = imagemSelecionada;
        document.getElementById('preview').style.display = 'block';
        document.getElementById('btnAnalisar').disabled = false;
        document.getElementById('resultado').style.display = 'none';
    };
    leitor.readAsDataURL(arquivo);
});

// --- Câmera ---
const btnCamera = document.getElementById('btnCamera');
const containerCamera = document.getElementById('containerCamera');
const video = document.getElementById('video');
const btnCapturar = document.getElementById('btnCapturar');
const btnPararCamera = document.getElementById('btnPararCamera');

btnCamera.addEventListener('click', async () => {
    try {
        streamAtivo = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = streamAtivo;
        containerCamera.style.display = 'flex';
        btnCamera.style.display = 'none';
    } catch (err) {
        alert('Não foi possível acessar a câmera. Verifique as permissões.');
        console.error(err);
    }
});

btnPararCamera.addEventListener('click', () => {
    if (streamAtivo) {
        const tracks = streamAtivo.getTracks();
        tracks.forEach(track => track.stop());
        streamAtivo = null;
    }
    video.srcObject = null;
    containerCamera.style.display = 'none';
    btnCamera.style.display = 'inline-block';
});

btnCapturar.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const contexto = canvas.getContext('2d');
    contexto.drawImage(video, 0, 0);

    imagemSelecionada = canvas.toDataURL('image/jpeg');
    document.getElementById('imgPreview').src = imagemSelecionada;
    document.getElementById('preview').style.display = 'block';
    document.getElementById('btnAnalisar').disabled = false;
    document.getElementById('resultado').style.display = 'none';

    // Para a câmera após capturar
    btnPararCamera.click();
});

// --- Análise da imagem ---
async function analisarImagem() {
    if (!imagemSelecionada) {
        alert('Selecione ou capture uma imagem primeiro.');
        return;
    }

    const btn = document.getElementById('btnAnalisar');
    const textoOriginal = btn.textContent;
    btn.textContent = 'Analisando...';
    btn.disabled = true;

    try {
        // Converte dataURL para Blob para enviar ao Flask
        const resposta = await fetch(imagemSelecionada);
        const blob = await resposta.blob();

        const formData = new FormData();
        formData.append('imagem', blob, 'foto.jpg');

        const respostaApi = await fetch('/verificar', {
            method: 'POST',
            body: formData,
        });

        if (!respostaApi.ok) {
            const erro = await respostaApi.json();
            throw new Error(erro.erro || 'Erro na análise');
        }

        const resultado = await respostaApi.json();
        mostrarResultado(resultado);
    } catch (err) {
        alert('Erro ao analisar imagem: ' + err.message);
        console.error(err);
    } finally {
        btn.textContent = textoOriginal;
        btn.disabled = false;
    }
}

function mostrarResultado(res) {
    if (res.erro) {
        alert(res.erro);
        return;
    }

    // Atualiza resumo
    document.getElementById('spanConformidade').textContent = res.conformidade;
    document.getElementById('spanUsando').textContent = res.usando;
    document.getElementById('spanNaoUsando').textContent = res.nao_usando;
    document.getElementById('spanIndeterminado').textContent = res.indeterminado;
    document.getElementById('spanImagem').textContent = res.imagem;
    document.getElementById('spanDataHora').textContent = res.data_hora;
    document.getElementById('spanPessoa').textContent = res.pessoa_detectada ? 'Sim' : 'Não';

    // Cores do resumo conforme conformidade
    const elConformidade = document.getElementById('spanConformidade');
    elConformidade.className = '';
    if (res.conformidade >= 80) elConformidade.classList.add('ok');
    else if (res.conformidade >= 50) elConformidade.classList.add('aviso');
    else elConformidade.classList.add('erro');

    // Lista detalhada de EPIs
    const lista = document.getElementById('listaDetalhes');
    lista.innerHTML = '';

    const mapeamentoNomes = {
        capacete: { nome: 'Capacete de Segurança', icone: '⛑️' },
        oculos: { nome: 'Óculos de Segurança', icone: '👓' },
        protete_auricular: { nome: 'Protetor Auricular', icone: '🎧' },
        mascara: { nome: 'Máscara / Respirador', icone: '😷' },
        luvas: { nome: 'Luvas de Proteção', icone: '🧤' },
        botas: { nome: 'Botas de Segurança', icone: '👢' },
        colete: { nome: 'Colete Refletivo', icone: '🦺' },
    };

    for (const [id, status] of Object.entries(res.detalhes)) {
        const info = mapeamentoNomes[id] || { nome: id, icone: '❓' };
        let classeStatus = 'status-indeterminado';
        let textoStatus = 'Indeterminado';

        if (status === 'usando') {
            classeStatus = 'status-usando';
            textoStatus = 'Usando';
        } else if (status === 'nao_usando') {
            classeStatus = 'status-nao-usando';
            textoStatus = 'Não detectado';
        }

        const item = document.createElement('div');
        item.className = 'item-epi';
        item.innerHTML = `
            <div class="info-item">${info.icone} <strong>${info.nome}</strong></div>
            <span class="status-badge ${classeStatus}">${textoStatus}</span>
        `;
        lista.appendChild(item);
    }

    document.getElementById('resultado').style.display = 'block';
    document.getElementById('resultado').scrollIntoView({ behavior: 'smooth' });
}
