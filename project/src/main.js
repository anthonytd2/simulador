import html2pdf from 'html2pdf.js';

let dadosSimulacao = {};

document.addEventListener('DOMContentLoaded', () => {
  inicializarApp();
});

function inicializarApp() {
  const form = document.getElementById('simulador-form');
  const gerarBtn = document.getElementById('gerarBtn');
  const pdfBtn = document.getElementById('pdfBtn');
  const voltarBtn = document.getElementById('voltarBtn');
  const ajusteDesconto = document.getElementById('ajusteDesconto');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    gerarSimulacao();
  });

  ajusteDesconto.addEventListener('input', () => {
    atualizarCalculos();
  });

  pdfBtn.addEventListener('click', () => {
    gerarPDF();
  });

  voltarBtn.addEventListener('click', () => {
    voltarFormulario();
  });
}

function coletarDadosFormulario() {
  return {
    clienteNome: document.getElementById('clienteNome').value,
    clienteUC: document.getElementById('clienteUC').value,
    descontoBionova: parseFloat(document.getElementById('descontoBionova').value),
    consumoKwh: parseFloat(document.getElementById('consumoKwh').value),
    valorTusd: parseFloat(document.getElementById('valorTusd').value),
    valorTe: parseFloat(document.getElementById('valorTe').value),
    valorBandeira: parseFloat(document.getElementById('valorBandeira').value) || 0,
    valorIluminacao: parseFloat(document.getElementById('valorIluminacao').value) || 0,
    valorOutros: parseFloat(document.getElementById('valorOutros').value) || 0,
  };
}

function validarDados(dados) {
  if (!dados.clienteNome || !dados.clienteUC) {
    alert('Por favor, preencha todos os campos obrigatórios.');
    return false;
  }

  if (dados.consumoKwh <= 0 || dados.valorTusd < 0 || dados.valorTe < 0) {
    alert('Por favor, insira valores válidos para os campos de fatura.');
    return false;
  }

  if (dados.descontoBionova < 0 || dados.descontoBionova > 100) {
    alert('O percentual de desconto deve estar entre 0 e 100.');
    return false;
  }

  return true;
}

function calcularSimulacao(dados) {
  const FATOR_REDUCAO_TUSD = 0.404510222;

  const faturaAtual = dados.valorTusd + dados.valorTe + dados.valorBandeira +
                      dados.valorIluminacao + dados.valorOutros;

  const novoTusd = dados.valorTusd * (1 - FATOR_REDUCAO_TUSD);

  const novaFaturaComSolar = novoTusd + dados.valorIluminacao + dados.valorOutros;

  const economiaBruta = faturaAtual - novaFaturaComSolar;

  const economiaRealCliente = economiaBruta * (dados.descontoBionova / 100);

  const pagamentoUsina = economiaBruta - economiaRealCliente;

  const novoCustoTotal = novaFaturaComSolar + pagamentoUsina;

  return {
    faturaAtual,
    novoTusd,
    novaFaturaComSolar,
    economiaBruta,
    economiaRealCliente,
    pagamentoUsina,
    novoCustoTotal,
    reducaoTusd: dados.valorTusd - novoTusd,
  };
}

function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);
}

function formatarNumero(valor, decimais = 2) {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  }).format(valor);
}

function preencherRelatorio(dados, resultados) {
  document.getElementById('rel-clienteNome').textContent = dados.clienteNome;
  document.getElementById('rel-clienteUC').textContent = dados.clienteUC;

  document.getElementById('rel-consumo-atual').textContent = formatarNumero(dados.consumoKwh) + ' kWh';
  document.getElementById('rel-consumo-novo').textContent = formatarNumero(dados.consumoKwh) + ' kWh';

  document.getElementById('rel-tusd-atual').textContent = formatarMoeda(dados.valorTusd);
  document.getElementById('rel-tusd-novo').textContent = formatarMoeda(resultados.novoTusd);

  document.getElementById('rel-te-atual').textContent = formatarMoeda(dados.valorTe);
  document.getElementById('rel-te-novo').textContent = formatarMoeda(0);

  document.getElementById('rel-bandeira-atual').textContent = formatarMoeda(dados.valorBandeira);
  document.getElementById('rel-bandeira-novo').textContent = formatarMoeda(0);

  document.getElementById('rel-iluminacao-atual').textContent = formatarMoeda(dados.valorIluminacao);
  document.getElementById('rel-iluminacao-novo').textContent = formatarMoeda(dados.valorIluminacao);

  document.getElementById('rel-outros-atual').textContent = formatarMoeda(dados.valorOutros);
  document.getElementById('rel-outros-novo').textContent = formatarMoeda(dados.valorOutros);

  document.getElementById('rel-fatura-distribuidora-atual').textContent = formatarMoeda(resultados.faturaAtual);
  document.getElementById('rel-fatura-distribuidora-novo').textContent = formatarMoeda(resultados.novaFaturaComSolar);

  document.getElementById('rel-pagamento-usina').textContent = formatarMoeda(resultados.pagamentoUsina);

  document.getElementById('rel-total-atual').textContent = formatarMoeda(resultados.faturaAtual);
  document.getElementById('rel-total-novo').textContent = formatarMoeda(resultados.novoCustoTotal);

  document.getElementById('rel-economia-real').textContent = formatarMoeda(resultados.economiaRealCliente);

  document.getElementById('rel-economia-bruta').textContent = formatarMoeda(resultados.economiaBruta);
  document.getElementById('rel-percentual-desconto').textContent = formatarNumero(dados.descontoBionova, 1) + '%';
  document.getElementById('rel-economia-real-calc').textContent = formatarMoeda(resultados.economiaRealCliente);

  document.getElementById('ajusteDesconto').value = dados.descontoBionova;
  document.getElementById('display-desconto').textContent = formatarNumero(dados.descontoBionova, 1) + '%';
}

function gerarSimulacao() {
  const dados = coletarDadosFormulario();

  if (!validarDados(dados)) {
    return;
  }

  const resultados = calcularSimulacao(dados);

  dadosSimulacao = {
    dados,
    resultados,
  };

  preencherRelatorio(dados, resultados);

  document.getElementById('formulario-container').style.display = 'none';
  document.getElementById('relatorio-container').style.display = 'block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function atualizarCalculos() {
  const novoDesconto = parseFloat(document.getElementById('ajusteDesconto').value);

  if (isNaN(novoDesconto) || novoDesconto < 0 || novoDesconto > 100) {
    return;
  }

  dadosSimulacao.dados.descontoBionova = novoDesconto;

  const resultados = calcularSimulacao(dadosSimulacao.dados);
  dadosSimulacao.resultados = resultados;

  document.getElementById('rel-pagamento-usina').textContent = formatarMoeda(resultados.pagamentoUsina);
  document.getElementById('rel-total-novo').textContent = formatarMoeda(resultados.novoCustoTotal);
  document.getElementById('rel-economia-real').textContent = formatarMoeda(resultados.economiaRealCliente);
  document.getElementById('rel-percentual-desconto').textContent = formatarNumero(novoDesconto, 1) + '%';
  document.getElementById('rel-economia-real-calc').textContent = formatarMoeda(resultados.economiaRealCliente);
  document.getElementById('display-desconto').textContent = formatarNumero(novoDesconto, 1) + '%';
}

function gerarPDF() {
  const elemento = document.getElementById('proposta-visual');
  const nomeCliente = dadosSimulacao.dados.clienteNome.replace(/\s+/g, '-');
  const nomeArquivo = `Proposta-Bionova-${nomeCliente}.pdf`;

  const opcoes = {
    margin: 10,
    filename: nomeArquivo,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      letterRendering: true,
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait'
    },
  };

  html2pdf().set(opcoes).from(elemento).save();
}

function voltarFormulario() {
  document.getElementById('relatorio-container').style.display = 'none';
  document.getElementById('formulario-container').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
