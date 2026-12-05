// ========================================================================
// DADOS, CONSTANTES, PLANILHAS (2024-2026), CARTEIRA BTG E CÁLCULOS PUROS
// Compatível com file://, GitHub Pages, PWA e APK offline
// ========================================================================
// ========================================================================
// CONSTANTES E PALETA DA PLANILHA (MODO CLARO = CORES EXATAS DO .ODS)
// ========================================================================
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const SHORT_MONTHS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
];

const EXPENSE_PILLARS = [
  {
    id: 'Custos Fixos',
    label: 'Custos Fixos',
    color: '#55308D',
    badgeLight: 'bg-[#55308D] text-white',
    badgeDark: 'bg-violet-500/20 text-violet-300',
    defaultTarget: 30,
    icon: 'Home'
  },
  {
    id: 'Conforto',
    label: 'Conforto',
    color: '#EAB308',
    badgeLight: 'bg-[#FFFF38] text-slate-950 border border-amber-400',
    badgeDark: 'bg-amber-500/20 text-amber-300',
    defaultTarget: 10,
    icon: 'Sofa'
  },
  {
    id: 'Metas',
    label: 'Metas',
    color: '#4E102D',
    badgeLight: 'bg-[#4E102D] text-white',
    badgeDark: 'bg-pink-500/20 text-pink-300',
    defaultTarget: 20,
    icon: 'Target'
  },
  {
    id: 'Prazeres',
    label: 'Prazeres',
    color: '#5983B0',
    badgeLight: 'bg-[#5983B0] text-white',
    badgeDark: 'bg-blue-500/20 text-blue-300',
    defaultTarget: 10,
    icon: 'Smile'
  },
  {
    id: 'Liberdade Financeira',
    label: 'Liberdade Fin.',
    color: '#00A933',
    badgeLight: 'bg-[#00A933] text-white',
    badgeDark: 'bg-emerald-500/20 text-emerald-300',
    defaultTarget: 25,
    icon: 'ShieldCheck'
  },
  {
    id: 'Conhecimento',
    label: 'Conhecimento',
    color: '#D62E4E',
    badgeLight: 'bg-[#D62E4E] text-white',
    badgeDark: 'bg-rose-500/20 text-rose-300',
    defaultTarget: 5,
    icon: 'BookOpen'
  }
];

const INCOME_CATEGORIES = [
  'Salário líquido',
  'Etapas',
  'Férias',
  'Restituição IR',
  '13º salário',
  'Renda extra',
  'Missão/Outros'
];

const BANKS = [
  {
    id: 'Banco do Brasil',
    short: 'BB',
    brandName: 'Banco do Brasil',
    brandBadge: 'bg-[#FFDF00] text-[#003DA5] border-[#003DA5]/40',
    color: 'bg-[#FFDF00] text-[#003DA5] border-[#003DA5]/40 dark:bg-[#FFDF00]/90 dark:text-[#003DA5] dark:border-[#FFDF00]'
  },
  {
    id: 'Mercado Pago',
    short: 'MP',
    brandName: 'Mercado Pago',
    brandBadge: 'bg-[#009EE3] text-white border-[#007BB5]',
    color: 'bg-[#009EE3] text-white border-[#007BB5] dark:bg-[#009EE3]/90 dark:text-white dark:border-sky-400/60'
  },
  {
    id: 'BTG',
    short: 'BTG',
    brandName: 'BTG Pactual',
    brandBadge: 'bg-[#001E62] text-white border-[#1E3A8A]',
    color: 'bg-[#001E62] text-white border-[#1E3A8A] dark:bg-[#0B2A6B] dark:text-white dark:border-blue-400/50'
  },
  {
    id: 'Outros',
    short: 'Outros',
    brandName: 'Outros',
    brandBadge: 'bg-[#81D41A]/30 text-slate-900 border-lime-500/50',
    color: 'bg-[#81D41A]/30 text-slate-900 border-lime-500/50 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30'
  }
];

const PAYMENT_METHODS = [
  { id: 'Crédito', label: 'Crédito', short: 'Créd.' },
  { id: 'Pix / Débito', label: 'Pix / Débito', short: 'Pix' }
];

const DEFAULT_CARD_SETTINGS = {
  'Banco do Brasil': { closingDay: 20, dueDay: 5, hasAnnualFee: false, monthlyFee: 0 },
  'Mercado Pago': { closingDay: 15, dueDay: 25, hasAnnualFee: false, monthlyFee: 0 },
  'BTG': { closingDay: 22, dueDay: 10, hasAnnualFee: false, monthlyFee: 0 }
};

const INITIAL_QUICK_TEMPLATES = [
  { id: 'qt-combustivel', label: 'Combustível', type: 'expense', description: 'Combustível', category: 'Conforto', account: 'Banco do Brasil', paymentMethod: 'Crédito' },
  { id: 'qt-padaria', label: 'Padaria', type: 'expense', description: 'Padaria', category: 'Prazeres', account: 'Banco do Brasil', paymentMethod: 'Pix / Débito' },
  { id: 'qt-cantina', label: 'Cantina', type: 'expense', description: 'Cantina Afonsos', category: 'Prazeres', account: 'Mercado Pago', paymentMethod: 'Pix / Débito' },
  { id: 'qt-farmacia', label: 'Farmácia', type: 'expense', description: 'Farmácia', category: 'Custos Fixos', account: 'Mercado Pago', paymentMethod: 'Crédito' },
  { id: 'qt-ifood', label: 'iFood', type: 'expense', description: 'iFood', category: 'Prazeres', account: 'Banco do Brasil', paymentMethod: 'Crédito' },
  { id: 'qt-mercado', label: 'Mercado', type: 'expense', description: 'Mercado', category: 'Custos Fixos', account: 'Banco do Brasil', paymentMethod: 'Crédito' },
  { id: 'qt-corte', label: 'Corte cabelo', type: 'expense', description: 'Corte de cabelo', category: 'Prazeres', account: 'Mercado Pago', paymentMethod: 'Pix / Débito' },
  { id: 'qt-estac', label: 'Estacionamento', type: 'expense', description: 'Estacionamento', category: 'Conforto', account: 'Mercado Pago', paymentMethod: 'Pix / Débito' },
  { id: 'qt-salario', label: 'Salário', type: 'income', description: 'Salário líquido', category: 'Salário líquido', account: 'Banco do Brasil', paymentMethod: 'Pix / Débito' }
];

const ALLOCATION_CLASSES = [
  {
    id: 'Ações Internacionais',
    short: 'Ações Int.',
    targetPct: 10,
    color: '#55308D',
    badgeClass: 'bg-[#55308D] text-white dark:bg-violet-500/20 dark:text-violet-300'
  },
  {
    id: 'Ações Nacionais',
    short: 'Ações Nac.',
    targetPct: 15,
    color: '#285280',
    badgeClass: 'bg-[#729FCF] text-slate-950 dark:bg-sky-500/20 dark:text-sky-300'
  },
  {
    id: 'Fundos Imobiliários',
    short: 'FIIs',
    targetPct: 15,
    color: '#00A933',
    badgeClass: 'bg-[#81D41A] text-slate-950 dark:bg-emerald-500/20 dark:text-emerald-300'
  },
  {
    id: 'REITs',
    short: 'REITs',
    targetPct: 5,
    color: '#0D9488',
    badgeClass: 'bg-teal-600 text-white dark:bg-teal-500/20 dark:text-teal-300'
  },
  {
    id: 'Criptomoedas',
    short: 'Cripto',
    targetPct: 5,
    color: '#FF8000',
    badgeClass: 'bg-[#FF8000] text-white dark:bg-amber-500/20 dark:text-amber-300'
  },
  {
    id: 'Renda Fixa',
    short: 'Renda Fixa',
    targetPct: 40,
    color: '#CA8A04',
    badgeClass: 'bg-[#FFFF38] text-slate-950 border border-amber-400 dark:bg-yellow-500/20 dark:text-yellow-300'
  },
  {
    id: 'Renda Fixa Internacional',
    short: 'RF Internac.',
    targetPct: 10,
    color: '#D62E4E',
    badgeClass: 'bg-[#D62E4E] text-white dark:bg-rose-500/20 dark:text-rose-300'
  }
];

const ASSET_CLASSES = ALLOCATION_CLASSES.map((c) => c.id);

function normalizeAllocationClass(rawClass) {
  const s = String(rawClass || '').trim();
  if (!s) return 'Ações Nacionais';
  if (s === 'Ações' || s === 'Ações Nacionais') return 'Ações Nacionais';
  if (s === 'FIIs' || s === 'Fundos Imobiliários') return 'Fundos Imobiliários';
  if (s === 'ETF / BDR' || s === 'Ações Internacionais') return 'Ações Internacionais';
  if (s === 'REITs') return 'REITs';
  if (s === 'Criptomoedas' || s === 'Cripto') return 'Criptomoedas';
  if (s === 'Renda Fixa Internacional') return 'Renda Fixa Internacional';
  if (s === 'Renda Fixa') return 'Renda Fixa';
  return ASSET_CLASSES.includes(s) ? s : 'Ações Nacionais';
}

function isRealEstateAssetClass(assetClass) {
  const norm = normalizeAllocationClass(assetClass);
  return norm === 'Fundos Imobiliários' || norm === 'REITs';
}

function isFixedIncomeAssetClass(assetClass) {
  const norm = normalizeAllocationClass(assetClass);
  return norm === 'Renda Fixa' || norm === 'Renda Fixa Internacional';
}

// ========================================================================
// 11 CRITÉRIOS FUNDAMENTALISTAS (-11 A +11 PONTOS) PARA AVALIAÇÃO B3
// ========================================================================
const FUNDAMENTAL_CRITERIA = [
  {
    id: 'roe',
    code: 'ROE',
    question: 'ROE historicamente maior que 5%? (Considere anos anteriores).'
  },
  {
    id: 'cagr',
    code: 'CAGR',
    question: 'Tem um crescimento de receitas (ou lucro) superior a 5% nos últimos 5 anos?'
  },
  {
    id: 'dividendos',
    code: 'DIVIDENDOS',
    question: 'A empresa tem um histórico de pagamento de dividendos?'
  },
  {
    id: 'tecnologia',
    code: 'TECNOLOGIA E PESQUISA',
    question: 'A empresa investe amplamente em pesquisa e inovação? (Setor Obsoleto = SEMPRE NÃO)'
  },
  {
    id: 'tempoMercado',
    code: 'TEMPO DE MERCADO',
    question: 'Tem mais de 30 anos de mercado? (Fundação)'
  },
  {
    id: 'vantagens',
    code: 'VANTAGENS COMPETITIVAS',
    question: 'É líder nacional ou mundial no setor em que atua? (Só considera se for LÍDER, 1ª colocada)'
  },
  {
    id: 'perenidade',
    code: 'PERENIDADE',
    question: 'O setor em que a empresa atua tem mais de 100 anos?'
  },
  {
    id: 'tamanho',
    code: 'TAMANHO',
    question: 'A empresa é uma BLUE CHIP?'
  },
  {
    id: 'governanca',
    code: 'GOVERNANÇA',
    question: 'A empresa tem uma boa gestão? (Histórico de corrupção = SEMPRE NÃO)'
  },
  {
    id: 'independencia',
    code: 'INDEPENDÊNCIA',
    question: 'É livre de controle ESTATAL ou concentração em cliente único?'
  },
  {
    id: 'endividamento',
    code: 'POUCO ENDIVIDADA',
    question: 'Dív. Líquida/EBITDA é menor que 2 nos últimos 5 anos?'
  }
];

// 11 CRITÉRIOS ESPECÍFICOS PARA FIIs (-11 A +11 PONTOS)
const FII_FUNDAMENTAL_CRITERIA = [
  {
    id: 'fiiVacancia',
    code: 'VACÂNCIA FÍSICA',
    question: 'Vacância física é menor que 10% (ou carteira adimplente em FIIs de papel)?'
  },
  {
    id: 'fiiDiversificacao',
    code: 'MULTI-ATIVO / MULTI-INQUILINO',
    question: 'É multi-ativo e multi-inquilino (ou pulverizado em vários CRIs sem concentração excessiva)?'
  },
  {
    id: 'fiiPvp',
    code: 'P/VP JUSTO',
    question: 'P/VP está menor ou igual a 1,05 (sem pagar ágio exagerado sobre o valor patrimonial)?'
  },
  {
    id: 'fiiEmissoes',
    code: 'EMISSÕES & DILUIÇÃO',
    question: 'Gestão sem histórico de emissões abaixo do Valor Patrimonial (VP)?'
  },
  {
    id: 'fiiPerformance',
    code: 'SEM TAXA DE PERFORMANCE',
    question: 'O fundo é isento de taxa de performance abusiva (sem taxa de performance)?'
  },
  {
    id: 'fiiDividendos',
    code: 'RENDIMENTOS MENSAIS',
    question: 'Possui histórico consistente de distribuição mensal de rendimentos (DY estável)?'
  },
  {
    id: 'fiiLiquidez',
    code: 'LIQUIDEZ NA B3',
    question: 'Liquidez média diária é superior a R$ 1 milhão na B3?'
  },
  {
    id: 'fiiPatrimonio',
    code: 'PATRIMÔNIO LÍQUIDO',
    question: 'Patrimônio líquido relevante (acima de R$ 500 milhões)?'
  },
  {
    id: 'fiiLocalizacao',
    code: 'QUALIDADE DOS ATIVOS',
    question: 'Imóveis bem localizados/padrão AAA (ou CRIs High Grade com garantias sólidas)?'
  },
  {
    id: 'fiiGestao',
    code: 'QUALIDADE DA GESTÃO',
    question: 'Gestora renomada, transparente e com histórico positivo de relatórios gerenciais?'
  },
  {
    id: 'fiiAlavancagem',
    code: 'BAIXA ALAVANCAGEM',
    question: 'Alavancagem controlada (obrigações por aquisição de imóveis < 15% do PL)?'
  }
];

function getCriteriaForAssetClass(assetClass) {
  return isRealEstateAssetClass(assetClass) ? FII_FUNDAMENTAL_CRITERIA : FUNDAMENTAL_CRITERIA;
}

function evaluateAssetScore(criteriaAnswers, assetClass = 'Ações Nacionais') {
  const isFii = isRealEstateAssetClass(assetClass);
  const criteriaList = getCriteriaForAssetClass(assetClass);
  let score = 0;
  let answeredCount = 0;
  criteriaList.forEach((c) => {
    const val = criteriaAnswers?.[c.id];
    if (val === true) {
      score += 1;
      answeredCount += 1;
    } else if (val === false) {
      score -= 1;
      answeredCount += 1;
    }
  });

  let tier = 'Ruim';
  let badgeClass = 'bg-[#FF0000] text-white dark:bg-rose-500/20 dark:text-rose-300';
  if (answeredCount === 0) {
    tier = isFii ? 'Não avaliado' : 'Não avaliada';
    badgeClass = 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
  } else if (score >= 7) {
    tier = 'Excelente';
    badgeClass = 'bg-[#81D41A] text-slate-950 dark:bg-emerald-500/20 dark:text-emerald-300';
  } else if (score >= 2) {
    tier = isFii ? 'Bom' : 'Boa';
    badgeClass = 'bg-[#729FCF] text-slate-950 dark:bg-sky-500/20 dark:text-sky-300';
  }

  return { score, answeredCount, tier, badgeClass, isFii };
}

function normalizeAccount(acc) {
  if (!acc || acc === 'Pix/Débito/Outros') return 'Outros';
  return acc;
}

function inferAccount(desc, explicitAccount) {
  if (explicitAccount) return normalizeAccount(explicitAccount);
  const d = desc.toLowerCase();
  if (d.includes('btg')) return 'BTG';
  if (d.includes(' mp') || d.startsWith('mp ') || d.includes('meli') || d.includes('ml ')) return 'Mercado Pago';
  if (d.includes(' bb') || d.includes('bb ')) return 'Banco do Brasil';
  return 'Outros';
}

function inferPaymentMethod(desc, explicitMethod) {
  if (explicitMethod) return explicitMethod;
  const d = desc.toLowerCase();
  if (d.includes('pix') || d.includes('débito') || d.includes('debito')) return 'Pix / Débito';
  if (d.includes('cred') || d.includes('fatura') || /\d+\s*\/\s*\d+/.test(d)) return 'Crédito';
  return 'Pix / Débito';
}

// ========================================================================
// CICLO DE FATURAMENTO DO CARTÃO DE CRÉDITO (FECHAMENTO -> VENCIMENTO)
// ========================================================================
function getBillingCycleInfo(txYear, txMonth, txDay, bankId, cardSettings) {
  const cfg = cardSettings?.[bankId] || { closingDay: 20, dueDay: 5 };
  const closingDay = Math.min(28, Math.max(1, Number(cfg.closingDay) || 20));
  const dueDay = Math.min(28, Math.max(1, Number(cfg.dueDay) || 5));

  let payMonth = txMonth;
  let payYear = txYear;
  const isAfterClosing = txDay ? Number(txDay) >= closingDay : false;

  if (dueDay < closingDay) {
    payMonth += isAfterClosing ? 2 : 1;
  } else {
    payMonth += isAfterClosing ? 1 : 0;
  }

  while (payMonth > 11) {
    payMonth -= 12;
    payYear += 1;
  }

  return {
    payYear,
    payMonth,
    dueDay,
    closingDay,
    isAfterClosing,
    payLabel: `${SHORT_MONTHS[payMonth]}/${String(payYear).slice(-2)}`,
    dueDateStr: `${String(dueDay).padStart(2, '0')}/${String(payMonth + 1).padStart(2, '0')}`
  };
}

function getEffectiveCardMonthlyFee(year, month, cardId, cardSettings, cardFeeOverrides) {
  const key = `${year}-${month}-${cardId}`;
  if (cardFeeOverrides && Object.prototype.hasOwnProperty.call(cardFeeOverrides, key)) {
    const ov = Number(cardFeeOverrides[key]);
    return Number.isFinite(ov) && ov > 0 ? ov : 0;
  }
  const cfg = cardSettings?.[cardId];
  return cfg?.hasAnnualFee && Number(cfg?.monthlyFee) > 0 ? Number(cfg.monthlyFee) : 0;
}

// ========================================================================
// MÁSCARA MONETÁRIA AUTOMÁTICA (VÍRGULA DESLIZA CONFORME DIGITA)
// ========================================================================
function formatCurrencyInputFromDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  const cents = parseInt(digits, 10);
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function numberToMaskedBRL(num) {
  const val = Number(num);
  if (isNaN(val) || val === 0) return '';
  return val.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function parseMaskedBRL(str) {
  if (typeof str === 'number') return str;
  const digits = String(str || '').replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) / 100;
}

// ========================================================================
// DADOS REAIS DA PLANILHA (2026)
// ========================================================================
const buildInitialTransactions = () => {
  let idCounter = 1;
  const list = [];

  const addInc = (month, category, description, amount, account = 'Banco do Brasil', paymentMethod = 'Pix / Débito', day = 5, year = 2026) => {
    list.push({
      id: `tx-${idCounter++}`,
      year,
      month,
      day,
      type: 'income',
      category,
      description,
      amount: Number(amount),
      account: normalizeAccount(account),
      paymentMethod
    });
  };

  const addExp = (month, category, description, amount, explicitAcc = null, explicitMethod = null, day = 10, year = 2026) => {
    list.push({
      id: `tx-${idCounter++}`,
      year,
      month,
      day,
      type: 'expense',
      category,
      description,
      amount: Number(amount),
      account: inferAccount(description, explicitAcc),
      paymentMethod: inferPaymentMethod(description, explicitMethod)
    });
  };

  // JANEIRO
  addInc(0, 'Salário líquido', 'Salário líquido', 7199.32, 'Banco do Brasil', 'Pix / Débito', 5);
  addInc(0, 'Missão/Outros', 'Empréstimo s/ juros', 700.00, 'Outros', 'Pix / Débito', 10);
  addExp(0, 'Custos Fixos', 'Internet', 100.00);
  addExp(0, 'Custos Fixos', 'Claro', 80.48);
  addExp(0, 'Custos Fixos', 'Cota APP', 67.00);
  addExp(0, 'Custos Fixos', 'Seguro', 352.50);
  addExp(0, 'Custos Fixos', 'Estacio', 130.00);
  addExp(0, 'Custos Fixos', 'Licenciamento Anual', 293.71);
  addExp(0, 'Custos Fixos', 'IPVA 2026', 2525.41);
  addExp(0, 'Prazeres', 'Melimais Fatura', 39.90, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Cota SASAKI PIX', 48.54, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Pizza Pix 99', 55.92, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Pantogar Pix', 70.00, 'Mercado Pago');
  addExp(0, 'Prazeres', '+Milionária Pix', 30.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Fatura BTG', 250.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Corte de cabelo', 25.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Cantina Afonsos pix', 20.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Pix wipe chádebebê', 20.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Sd acidentado dtcea', 20.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Jogo Steam Chained Together', 17.00, 'Mercado Pago');
  addExp(0, 'Prazeres', 'Ifood Fatura', 62.52, 'Banco do Brasil');
  addExp(0, 'Prazeres', 'Rodizio Carne Fatura', 125.36, 'Banco do Brasil');
  addExp(0, 'Prazeres', 'Cantina Fatura Afonsos', 15.80, 'Banco do Brasil');
  addExp(0, 'Prazeres', 'Café Máquina APP', 5.00, 'Banco do Brasil');
  addExp(0, 'Prazeres', 'Padaria Pix', 39.78, 'Banco do Brasil');
  addExp(0, 'Conforto', 'Celular fatura', 83.33, 'Mercado Pago');
  addExp(0, 'Conforto', 'Peso academia Fatura', 339.15, 'Mercado Pago');
  addExp(0, 'Conforto', 'Pantogar Fatura', 184.90, 'Mercado Pago');
  addExp(0, 'Conforto', 'Estacionamento Pix', 7.00, 'Mercado Pago');
  addExp(0, 'Conforto', 'Dipirona Pix', 18.78, 'Mercado Pago');
  addExp(0, 'Conforto', 'Conserto carro Suiço', 400.00, 'Mercado Pago');
  addExp(0, 'Conforto', 'Calço carro', 113.75, 'Mercado Pago');
  addExp(0, 'Conforto', 'Suno', 19.76, 'Mercado Pago');
  addExp(0, 'Conforto', 'Combustível Fatura', 714.63, 'Banco do Brasil');
  addExp(0, 'Conforto', 'Pedágio Fatura', 17.90, 'Banco do Brasil');
  addExp(0, 'Conforto', 'Troca de oleo Fatura', 565.50, 'Banco do Brasil');
  addExp(0, 'Conforto', 'Celular Fatura', 199.14, 'Banco do Brasil');
  addExp(0, 'Conforto', 'Gol lubrificantes 10/10', 161.00, 'Banco do Brasil');
  addExp(0, 'Metas', 'Glock g25 pix', 2000.00, 'Outros');
  addExp(0, 'Liberdade Financeira', 'Adiantamento Fatura', 499.98, 'Mercado Pago');
  addExp(0, 'Conhecimento', 'AUVP 4/5 Fatura', 599.40, 'Banco do Brasil');

  // FEVEREIRO
  addInc(1, 'Salário líquido', 'Salário líquido', 5953.16);
  addInc(1, 'Renda extra', 'Renda extra', 300.00, 'Outros');
  addExp(1, 'Custos Fixos', 'Casa', 300.00);
  addExp(1, 'Custos Fixos', 'Internet', 100.00);
  addExp(1, 'Custos Fixos', 'Claro', 80.48);
  addExp(1, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(1, 'Custos Fixos', 'Seguro', 352.50);
  addExp(1, 'Custos Fixos', 'Estacio', 130.00);
  addExp(1, 'Prazeres', 'Aniversário Vitor Cred', 31.68);
  addExp(1, 'Prazeres', 'Aposta Sasaki pix', 45.00);
  addExp(1, 'Prazeres', 'Adiantamento ML fatura', 57.84, 'Mercado Pago');
  addExp(1, 'Prazeres', 'Ifood Delio despedida', 166.06);
  addExp(1, 'Prazeres', 'Jogo Steam', 117.20);
  addExp(1, 'Prazeres', 'Cantina afonsos', 18.50);
  addExp(1, 'Conforto', 'Gasolina Credito', 496.61);
  addExp(1, 'Conforto', 'Celular 06/12 BB', 199.14, 'Banco do Brasil');
  addExp(1, 'Conforto', 'Teclado Gamer', 366.61);
  addExp(1, 'Conforto', 'Sabonete líquido', 40.01);
  addExp(1, 'Conforto', 'Pão', 2.00);
  addExp(1, 'Liberdade Financeira', 'Adiantamento Fatura', 57.84, 'Mercado Pago');
  addExp(1, 'Conhecimento', 'AUVP 5/5', 599.40);
  addExp(1, 'Conhecimento', 'Estratégia 2/4', 235.91);
  addExp(1, 'Conhecimento', 'Kindle 1/4', 219.25);
  addExp(1, 'Conhecimento', 'Kindle unltd', 9.99);

  // MARÇO
  addInc(2, 'Salário líquido', 'Salário líquido', 5939.66);
  addExp(2, 'Custos Fixos', 'Casa', 300.00);
  addExp(2, 'Custos Fixos', 'Internet', 100.00);
  addExp(2, 'Custos Fixos', 'Claro', 80.48);
  addExp(2, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(2, 'Custos Fixos', 'Seguro', 352.50);
  addExp(2, 'Custos Fixos', 'Estacio', 130.00);
  addExp(2, 'Custos Fixos', 'Consulta médica', 350.00);
  addExp(2, 'Custos Fixos', 'Remédio', 5.00);
  addExp(2, 'Prazeres', 'Kindle 2/4', 219.25);
  addExp(2, 'Prazeres', 'Ifood/99food', 322.72);
  addExp(2, 'Prazeres', 'Jogo Steam', 198.96);
  addExp(2, 'Prazeres', 'Cappuccino APP', 15.00);
  addExp(2, 'Prazeres', 'Salgado na rua', 10.00);
  addExp(2, 'Prazeres', 'Jogo Steam', 9.00);
  addExp(2, 'Prazeres', 'Sacolé', 4.00);
  addExp(2, 'Prazeres', 'Lanche', 51.56);
  addExp(2, 'Conforto', 'Combustível Cred BB', 454.69, 'Banco do Brasil');
  addExp(2, 'Conforto', 'Pedágios Cred BB', 12.75, 'Banco do Brasil');
  addExp(2, 'Conforto', 'Celular BB 7/12', 199.14, 'Banco do Brasil');
  addExp(2, 'Conforto', 'Suno APP', 19.76);
  addExp(2, 'Conforto', 'Estacionamento', 8.00);
  addExp(2, 'Metas', 'GRU Glock', 25.00);
  addExp(2, 'Conhecimento', 'Estratégia 3/4', 235.91);

  // ABRIL
  addInc(3, 'Salário líquido', 'Salário líquido', 5980.16);
  addInc(3, 'Renda extra', 'Betano', 80.00, 'Outros');
  addExp(3, 'Custos Fixos', 'Casa', 300.00);
  addExp(3, 'Custos Fixos', 'Internet', 100.00);
  addExp(3, 'Custos Fixos', 'Claro', 80.48);
  addExp(3, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(3, 'Custos Fixos', 'Seguro', 352.40);
  addExp(3, 'Custos Fixos', 'Estacio', 148.35);
  addExp(3, 'Custos Fixos', 'Laboratório', 323.00);
  addExp(3, 'Custos Fixos', 'Colírio', 113.37);
  addExp(3, 'Custos Fixos', 'Principia', 69.00);
  addExp(3, 'Custos Fixos', 'Farmácia pomada', 15.00);
  addExp(3, 'Prazeres', 'Aposta Sasaki', 44.80);
  addExp(3, 'Prazeres', 'Controle bluetooth mp cred', 59.99, 'Mercado Pago');
  addExp(3, 'Prazeres', 'Meli+', 74.90, 'Mercado Pago');
  addExp(3, 'Prazeres', '99 FOOD BTG CRED', 141.56, 'BTG');
  addExp(3, 'Prazeres', 'Doação live Krieg', 50.00);
  addExp(3, 'Prazeres', 'Capuccino APP', 5.00);
  addExp(3, 'Prazeres', 'Crunchyroll', 20.00);
  addExp(3, 'Prazeres', 'Sshop', 141.01);
  addExp(3, 'Prazeres', 'Lanche no pernoite', 31.00);
  addExp(3, 'Prazeres', 'Churrasco app', 40.00);
  addExp(3, 'Prazeres', 'Minox+finas', 113.80);
  addExp(3, 'Prazeres', 'Betano', 50.00);
  addExp(3, 'Prazeres', 'Dia do churras gastos', 40.00);
  addExp(3, 'Conforto', 'Celular MP 9/12', 83.33, 'Mercado Pago');
  addExp(3, 'Conforto', 'Celular BB 8/12', 199.14, 'Banco do Brasil');
  addExp(3, 'Conforto', 'Aditivo radiador MP', 33.75, 'Mercado Pago');
  addExp(3, 'Conforto', 'Cadeira nova 1/2 MP', 355.02, 'Mercado Pago');
  addExp(3, 'Conforto', 'Gel mata barata MP', 38.91, 'Mercado Pago');
  addExp(3, 'Conforto', 'Combustivel BB', 485.48, 'Banco do Brasil');
  addExp(3, 'Conforto', 'Chave reserva cred', 189.00);
  addExp(3, 'Conforto', 'Dedetização', 350.00);
  addExp(3, 'Conforto', 'Quentinha', 22.17);
  addExp(3, 'Conforto', 'Fechar buraco ar parede', 150.00);
  addExp(3, 'Liberdade Financeira', 'Doação', 30.00);
  addExp(3, 'Conhecimento', 'Estratégia 4/4', 235.91);
  addExp(3, 'Conhecimento', 'Kindle 3/4', 219.25);
  addExp(3, 'Conhecimento', 'UERJ', 100.00);

  // MAIO
  addInc(4, 'Salário líquido', 'Salário líquido', 7246.84);
  addInc(4, 'Restituição IR', 'Restituição IR', 1434.93);
  addExp(4, 'Custos Fixos', 'Casa', 600.00);
  addExp(4, 'Custos Fixos', 'Internet', 100.00);
  addExp(4, 'Custos Fixos', 'Claro', 80.48);
  addExp(4, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(4, 'Custos Fixos', 'Seguro', 352.50);
  addExp(4, 'Custos Fixos', 'Estacio', 148.34);
  addExp(4, 'Custos Fixos', 'Principia', 113.00);
  addExp(4, 'Prazeres', 'Betano', 100.00);
  addExp(4, 'Prazeres', 'Empada monique', 12.00);
  addExp(4, 'Prazeres', 'Lanche pernoite', 142.00);
  addExp(4, 'Prazeres', 'MELI+', 74.90, 'Mercado Pago');
  addExp(4, 'Prazeres', 'Ifood BTG', 139.05, 'BTG');
  addExp(4, 'Prazeres', 'Padaria btg', 30.00, 'BTG');
  addExp(4, 'Prazeres', 'Biscoito jordi', 12.00);
  addExp(4, 'Prazeres', 'Aposta sasaki', 46.67);
  addExp(4, 'Prazeres', 'Aposta caixa', 30.00);
  addExp(4, 'Prazeres', 'CAPUCCINO APP', 5.00);
  addExp(4, 'Prazeres', 'Bolão PJ APP', 50.00);
  addExp(4, 'Prazeres', 'Empada Monique', 12.00);
  addExp(4, 'Prazeres', 'Bolão berna', 100.00);
  addExp(4, 'Prazeres', 'Chaveiro pikachu', 20.00);
  addExp(4, 'Conforto', 'MP celular 10/12', 83.33, 'Mercado Pago');
  addExp(4, 'Conforto', 'Cadeira nova 2/2', 355.01);
  addExp(4, 'Conforto', 'Pasta térmica', 59.90);
  addExp(4, 'Conforto', 'Itens de higiene pessoal', 226.73);
  addExp(4, 'Conforto', 'Silicone+massa parede', 57.80);
  addExp(4, 'Conforto', 'MANUAL', 189.00);
  addExp(4, 'Conforto', 'Combustível BB', 480.56, 'Banco do Brasil');
  addExp(4, 'Conforto', 'Celular BB 9/12', 199.14, 'Banco do Brasil');
  addExp(4, 'Conforto', 'Troca do fluido de freio', 193.10);
  addExp(4, 'Metas', 'Academia', 140.00);
  addExp(4, 'Metas', 'Glock', 2000.00);
  addExp(4, 'Liberdade Financeira', 'Adiantamento MP celular 11/12 e 12/12', 166.66, 'Mercado Pago');
  addExp(4, 'Conhecimento', 'Livro UERJ', 59.90);
  addExp(4, 'Conhecimento', 'KINDLE 4/4', 219.25);

  // JUNHO
  addInc(5, 'Salário líquido', 'Salário líquido', 6014.66);
  addInc(5, 'Missão/Outros', 'Adiantamento fatura MP', 166.66, 'Mercado Pago');
  addExp(5, 'Custos Fixos', 'Casa', 300.00);
  addExp(5, 'Custos Fixos', 'Internet', 100.00);
  addExp(5, 'Custos Fixos', 'Claro', 80.48);
  addExp(5, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(5, 'Custos Fixos', 'Seguro', 352.50);
  addExp(5, 'Custos Fixos', 'Estacio', 148.34);
  addExp(5, 'Prazeres', 'Burger King', 117.70);
  addExp(5, 'Prazeres', 'Gelato', 26.90);
  addExp(5, 'Prazeres', 'Ifood', 46.95);
  addExp(5, 'Prazeres', 'Queijo MATEUS', 90.00);
  addExp(5, 'Prazeres', 'Aposta SASAKI', 46.70);
  addExp(5, 'Prazeres', 'Bolo aniversário guilherme', 20.00);
  addExp(5, 'Prazeres', 'Vinho', 24.99);
  addExp(5, 'Prazeres', 'Café app', 10.00);
  addExp(5, 'Prazeres', 'Betano', 150.00);
  addExp(5, 'Prazeres', 'Cinema', 113.67);
  addExp(5, 'Prazeres', 'Bolo APP', 12.00);
  addExp(5, 'Prazeres', 'Jogo qualquer steam', 8.35);
  addExp(5, 'Prazeres', 'Lanche copa', 55.00);
  addExp(5, 'Prazeres', 'Crunchyroll', 3.90);
  addExp(5, 'Prazeres', 'Mcdonalds', 72.00);
  addExp(5, 'Prazeres', 'Jogo steam', 65.96);
  addExp(5, 'Prazeres', 'Docin morango', 20.00);
  addExp(5, 'Conforto', 'Combustível', 559.72);
  addExp(5, 'Conforto', 'Celular 10/12 BB', 199.14, 'Banco do Brasil');
  addExp(5, 'Conforto', 'Celular MP 11/12', 83.33, 'Mercado Pago');
  addExp(5, 'Conforto', 'Roupa Academia', 129.89);
  addExp(5, 'Conforto', 'Whey,creat e garr', 298.79);
  addExp(5, 'Conforto', 'Persiana e Escova costas', 255.39);
  addExp(5, 'Conforto', 'Resistencia e Delet', 61.79);
  addExp(5, 'Conforto', 'Tira bolinha roupa', 26.09);
  addExp(5, 'Conforto', 'Meli+', 74.90, 'Mercado Pago');
  addExp(5, 'Conforto', 'Sifão', 25.69);
  addExp(5, 'Conforto', 'Válvula', 19.94);
  addExp(5, 'Conforto', 'Itens reforma quarto', 111.64);
  addExp(5, 'Conforto', 'Celular MP 12/12', 83.33, 'Mercado Pago');
  addExp(5, 'Conforto', 'Estacionamento', 23.00);
  addExp(5, 'Conforto', 'CeA roupas', 199.97);
  addExp(5, 'Conforto', 'Boticário lip', 25.11);
  addExp(5, 'Conforto', 'Mesa Tampo 1/2', 675.00);
  addExp(5, 'Conforto', 'Mesa Tampo 2/2', 675.00);
  addExp(5, 'Metas', 'Glock', 1533.33);
  addExp(5, 'Liberdade Financeira', 'Doação', 20.00);
  addExp(5, 'Conhecimento', 'Kindle assinatura', 24.90);
  addExp(5, 'Conhecimento', 'ENEM', 85.00);
  addExp(5, 'Conhecimento', 'Estuda.com', 379.98);

  // JULHO
  addInc(6, 'Salário líquido', 'Salário líquido', 10232.72);
  addExp(6, 'Custos Fixos', 'Internet', 100.00);
  addExp(6, 'Custos Fixos', 'Claro', 82.90);
  addExp(6, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(6, 'Custos Fixos', 'Seguro', 352.50);
  addExp(6, 'Custos Fixos', 'Estacio', 148.34);
  addExp(6, 'Custos Fixos', 'Sabonete líquido', 28.86);
  addExp(6, 'Prazeres', 'Amazon Prime btg', 19.99, 'BTG');
  addExp(6, 'Prazeres', 'Sasaki', 50.40);
  addExp(6, 'Prazeres', 'Meli+', 74.90, 'Mercado Pago');
  addExp(6, 'Prazeres', 'Jogo steam', 35.68);
  addExp(6, 'Prazeres', 'Ifood e 99 btg', 107.84, 'BTG');
  addExp(6, 'Prazeres', 'Pão e bolo', 20.08);
  addExp(6, 'Conforto', 'Estrutura Mesa btg', 697.00, 'BTG');
  addExp(6, 'Conforto', 'Combustível', 649.50);
  addExp(6, 'Conforto', 'Celular 11/12', 199.14);
  addExp(6, 'Conforto', 'Fita dupla face', 34.90);
  addExp(6, 'Conforto', 'Filtro de linha', 28.02);
  addExp(6, 'Conforto', 'Suporte de monitor articulavel', 114.00);
  addExp(6, 'Conforto', 'Organizador de fio 20', 29.90);
  addExp(6, 'Conforto', 'Abraçadeira 50', 19.70);
  addExp(6, 'Metas', 'Glock', 1533.33);
  addExp(6, 'Conhecimento', 'Ficha catálogo', 28.04);

  // AGOSTO
  addInc(7, 'Salário líquido', 'Salário líquido', 10893.66);
  addExp(7, 'Custos Fixos', 'Casa', 400.00);
  addExp(7, 'Custos Fixos', 'Internet', 100.00);
  addExp(7, 'Custos Fixos', 'Claro', 82.90);
  addExp(7, 'Custos Fixos', 'Cota APP', 200.00);
  addExp(7, 'Custos Fixos', 'Seguro', 352.50);
  addExp(7, 'Custos Fixos', 'Estacio', 148.34);
  addExp(7, 'Custos Fixos', 'Sabonete de rosto', 52.99);
  addExp(7, 'Custos Fixos', 'Pomada e Hidratante', 78.90);
  addExp(7, 'Custos Fixos', 'Corte de cabelo', 25.00);
  addExp(7, 'Prazeres', 'Controle 8bit', 359.00);
  addExp(7, 'Prazeres', 'Meli+', 74.90, 'Mercado Pago');
  addExp(7, 'Prazeres', 'Gocase', 269.80);
  addExp(7, 'Prazeres', 'Sasaki', 48.60);
  addExp(7, 'Prazeres', 'Paulo Junior', 80.00);
  addExp(7, 'Prazeres', 'Lanche pernoite', 54.00);
  addExp(7, 'Prazeres', 'Jogo', 11.89);
  addExp(7, 'Prazeres', 'Cookie app', 12.00);
  addExp(7, 'Prazeres', 'Tiro', 3.00);
  addExp(7, 'Prazeres', 'CBLOL', 75.00);
  addExp(7, 'Prazeres', 'Brownie app', 8.00);
  addExp(7, 'Prazeres', 'Churrasco da rapazeada', 35.00);
  addExp(7, 'Prazeres', 'Churrasco da rapazeada', 51.00);
  addExp(7, 'Conforto', 'Combustível', 504.04);
  addExp(7, 'Conforto', 'Celular 12/12 BB', 199.14, 'Banco do Brasil');
  addExp(7, 'Conforto', '10 cuecas', 169.99);
  addExp(7, 'Conforto', 'Óculos baixa pace', 97.00);
  addExp(7, 'Conforto', 'Película celular', 32.90);
  addExp(7, 'Conforto', '2 Calças Jeans', 93.77);
  addExp(7, 'Conforto', 'Mensalidade cartão do nada', 150.00);
  addExp(7, 'Conforto', 'Tarragona Calçados', 844.87);
  addExp(7, 'Conforto', 'Uber', 17.89);
  addExp(7, 'Metas', 'Glock 3/3', 1533.33);
  addExp(7, 'Metas', 'Albendazol', 25.98);
  addExp(7, 'Liberdade Financeira', 'Suno', 118.56);

  // SETEMBRO
  addInc(8, 'Salário líquido', 'Salário líquido', 6028.16);
  addExp(8, 'Custos Fixos', 'Casa', 300.00);
  addExp(8, 'Custos Fixos', 'Internet', 100.00);
  addExp(8, 'Custos Fixos', 'Claro', 82.90);
  addExp(8, 'Custos Fixos', 'Cota APP', 82.40);
  addExp(8, 'Custos Fixos', 'Seguro', 352.45);
  addExp(8, 'Custos Fixos', 'Estacio', 148.34);
  addExp(8, 'Custos Fixos', 'Sabonete e Laminas', 100.47);
  addExp(8, 'Custos Fixos', 'Paels 1 alimentação', 72.22);
  addExp(8, 'Custos Fixos', 'Paels 2 alimentação', 117.80);
  addExp(8, 'Custos Fixos', 'Paels sem 1 casa', 300.00);
  addExp(8, 'Custos Fixos', 'Paels sem 1 carro', 90.00);
  addExp(8, 'Custos Fixos', 'Paels sem 2 carro', 92.33);
  addExp(8, 'Custos Fixos', 'Drogaria paels 2', 24.48);
  addExp(8, 'Prazeres', 'Sasaki', 33.60);
  addExp(8, 'Prazeres', 'Steam', 123.06);
  addExp(8, 'Prazeres', 'World of Warcraft', 243.69);
  addExp(8, 'Prazeres', '99 vida', 146.42);
  addExp(8, 'Prazeres', 'Tiro', 432.50);
  addExp(8, 'Prazeres', 'Kit Limpeza armamento', 115.14);
  addExp(8, 'Prazeres', 'Meli+', 74.90, 'Mercado Pago');
  addExp(8, 'Prazeres', 'Paels sem 1 café', 10.00);
  addExp(8, 'Prazeres', 'Paels sem 2 café', 15.00);
  addExp(8, 'Prazeres', 'Busca busca 1', 426.00);
  addExp(8, 'Prazeres', 'Paels 3 café', 15.00);
  addExp(8, 'Prazeres', 'Busca busca 2', 121.00);
  addExp(8, 'Prazeres', 'Uber paels 2', 47.33);
  addExp(8, 'Prazeres', 'Coca cola', 15.00);
  addExp(8, 'Prazeres', 'Sasaki aposta', 44.80);
  addExp(8, 'Conforto', 'Quentinha', 20.00);
  addExp(8, 'Conforto', 'Combustível cred', 762.17);
  addExp(8, 'Conforto', 'Riachuelo', 299.98);
  addExp(8, 'Conforto', 'Pulseira relógio', 19.99);
  addExp(8, 'Conforto', 'Fatura btg', 20.00, 'BTG', 'Pix / Débito');

  // OUTUBRO
  addInc(9, 'Salário líquido', 'Salário líquido', 7189.16);
  addInc(9, 'Missão/Outros', 'Divisão carro Paels', 117.08);
  addInc(9, 'Missão/Outros', 'Missão Paels 1', 1770.00);
  addInc(9, 'Missão/Outros', 'Missão Paels 2', 1770.00);
  addExp(9, 'Custos Fixos', 'Casa', 300.00);
  addExp(9, 'Custos Fixos', 'Internet', 100.00);
  addExp(9, 'Custos Fixos', 'Claro', 82.90);
  addExp(9, 'Custos Fixos', 'Cota APP', 260.34);
  addExp(9, 'Custos Fixos', 'Seguro', 352.40);
  addExp(9, 'Custos Fixos', 'Estacio', 148.35);
  addExp(9, 'Custos Fixos', 'Corte de cabelo', 25.00);
  addExp(9, 'Custos Fixos', 'Alimentação Paels 1', 559.80);
  addExp(9, 'Custos Fixos', 'Alimentação Paels 2', 500.86);
  addExp(9, 'Custos Fixos', 'Alimentação Paels 3', 246.09);
  addExp(9, 'Custos Fixos', 'Farmácia Paels 1', 165.13);
  addExp(9, 'Custos Fixos', 'Creme para rosto', 64.49);
  addExp(9, 'Custos Fixos', 'Hotel semana 1', 488.84);
  addExp(9, 'Custos Fixos', 'Pedágio Paels 3', 49.00);
  addExp(9, 'Prazeres', 'Graxa, escova', 221.67);
  addExp(9, 'Prazeres', 'Hering', 179.98);
  addExp(9, 'Prazeres', 'Cas mariana', 100.00);
  addExp(9, 'Prazeres', 'Evento LoL', 81.90);
  addExp(9, 'Prazeres', 'Mattiasi patenteia', 200.00);
  addExp(9, 'Prazeres', 'Sasaki', 44.80);
  addExp(9, 'Prazeres', 'Pizza app', 30.40);
  addExp(9, 'Prazeres', 'Ifood', 69.49);
  addExp(9, 'Prazeres', 'Loteria', 34.01);
  addExp(9, 'Conforto', 'Uber Paels', 53.83);
  addExp(9, 'Conforto', 'Troca óleo', 661.20);
  addExp(9, 'Conforto', 'Combustível', 694.58);
  addExp(9, 'Conforto', 'Lavagem carro 1', 225.00);

  // NOVEMBRO
  addInc(10, 'Salário líquido', 'Salário líquido', 6001.16);
  addInc(10, 'Missão/Outros', 'Missão Paels 3', 1770.00);
  addExp(10, 'Custos Fixos', 'Internet', 100.00);
  addExp(10, 'Custos Fixos', 'Claro', 82.90);
  addExp(10, 'Custos Fixos', 'Cota APP', 286.85);
  addExp(10, 'Custos Fixos', 'Seguro', 352.50);
  addExp(10, 'Custos Fixos', 'Estacio', 148.34);
  addExp(10, 'Custos Fixos', 'Farmácia', 260.00);
  addExp(10, 'Custos Fixos', 'Alimentação Paels 3', 266.72);
  addExp(10, 'Custos Fixos', 'Hotel semana 2', 441.67);
  addExp(10, 'Custos Fixos', 'Pedágio Paels 3', 49.00);
  addExp(10, 'Prazeres', 'Aposta sasaki', 45.00);
  addExp(10, 'Prazeres', 'Meli +', 74.90, 'Mercado Pago');
  addExp(10, 'Prazeres', 'Embaralhador', 33.00);
  addExp(10, 'Prazeres', 'Spray anti mofo', 56.90);
  addExp(10, 'Prazeres', 'Evento LoL', 116.00);
  addExp(10, 'Prazeres', 'Restaurante Vikings', 121.77);
  addExp(10, 'Prazeres', 'Riot points', 189.90);
  addExp(10, 'Prazeres', 'Jogo Steam', 42.00);
  addExp(10, 'Prazeres', 'Jogo steam', 242.80);
  addExp(10, 'Prazeres', 'Ifood', 13.13);
  addExp(10, 'Prazeres', 'Ifood', 24.00);
  addExp(10, 'Conforto', 'Limpeza carro 2', 225.00);
  addExp(10, 'Conforto', 'Fatura cart btg', 20.00, 'BTG', 'Pix / Débito');
  addExp(10, 'Conforto', 'Oleo banho', 69.98);
  addExp(10, 'Conforto', 'Pedágio', 21.95);
  addExp(10, 'Conforto', 'Purificador de ar', 1535.00);
  addExp(10, 'Conforto', 'Purificador de ar 2', 610.00);
  addExp(10, 'Conforto', 'Combustível', 581.23);
  addExp(10, 'Conforto', 'Gemini', 23.99);

  // DEZEMBRO
  addInc(11, 'Salário líquido', 'Salário líquido', 8717.41);

  return [...buildHistoricalTransactions2024_2025(), ...list];
};

const ODS_24_25_MIGRATION_VER = 'ods_2024_2025_v1';

// Histórico completo das planilhas Orcamento_Pessoal_2024.ods (224 itens) e Orcamento_Pessoal_2025-PedroPC.ods (246 itens)
const HISTORICAL_ODS_24_25_RAW = [
  [2024,0,'i','Salário líquido','Salario Liquido',5202.68,'P'],
  [2024,0,'e','Custos Fixos','Claro',65.50,'P'],
  [2024,0,'e','Custos Fixos','Mercado',121.70,'P'],
  [2024,0,'e','Prazeres','Ifood',69.96,'P'],
  [2024,0,'e','Custos Fixos','APP',170.00,'P'],
  [2024,0,'e','Prazeres','pizzaria',72.38,'P'],
  [2024,0,'e','Prazeres','Amazon Prime',14.90,'C'],
  [2024,0,'e','Custos Fixos','Farmácia',114.00,'P'],
  [2024,0,'e','Conforto','pedagio',4.00,'C'],
  [2024,0,'e','Conforto','mercado livre',103.78,'C'],
  [2024,0,'e','Conforto','parafuso gabinete e uber',36.08,'C'],
  [2024,0,'e','Conforto','Cartão de débito',341.96,'C'],
  [2024,0,'e','Conhecimento','Cursos',40.66,'P'],
  [2024,0,'e','Conforto','Combustível',522.86,'P'],
  [2024,0,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,0,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,0,'e','Custos Fixos','IPVA e Lic. Anual',1050.79,'P'],
  [2024,0,'e','Conforto','Man. preventiva e peças',686.30,'P'],
  [2024,1,'i','Salário líquido','Salario Liquido',5853.69,'P'],
  [2024,1,'i','Missão/Outros','outros rendimentos',14.50,'P'],
  [2024,1,'e','Custos Fixos','Claro',65.50,'P'],
  [2024,1,'e','Custos Fixos','Guarda Roupas novo',772.63,'P'],
  [2024,1,'e','Custos Fixos','APP',170.00,'P'],
  [2024,1,'e','Prazeres','cabelo',20.00,'P'],
  [2024,1,'e','Custos Fixos','Plano de saúde',300.00,'P'],
  [2024,1,'e','Prazeres','Amazon Prime',14.90,'C'],
  [2024,1,'e','Conforto','PC',746.35,'C'],
  [2024,1,'e','Conforto','Blizzard',39.90,'C'],
  [2024,1,'e','Custos Fixos','Dr. Jones',85.00,'P'],
  [2024,1,'e','Conhecimento','Cursos',42.04,'P'],
  [2024,1,'e','Conforto','Combustível',432.76,'P'],
  [2024,1,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,1,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,1,'e','Custos Fixos','IPVA',858.91,'P'],
  [2024,1,'e','Conforto','limpeza',85.00,'P'],
  [2024,2,'i','Salário líquido','Salario Liquido',7205.56,'P'],
  [2024,2,'i','Missão/Outros','outros rendimentos',100.00,'P'],
  [2024,2,'e','Custos Fixos','Claro',65.50,'P'],
  [2024,2,'e','Custos Fixos','Mercado',50.40,'P'],
  [2024,2,'e','Custos Fixos','Montagem guarda roupas',150.00,'P'],
  [2024,2,'e','Prazeres','Ifood',31.89,'P'],
  [2024,2,'e','Custos Fixos','fio de internet+instalação',161.50,'P'],
  [2024,2,'e','Custos Fixos','app',204.20,'P'],
  [2024,2,'e','Custos Fixos','Saída com amigos',133.89,'P'],
  [2024,2,'e','Prazeres','churrasco niver',200.00,'P'],
  [2024,2,'e','Custos Fixos','cabide',109.94,'P'],
  [2024,2,'e','Custos Fixos','churras app',30.00,'P'],
  [2024,2,'e','Custos Fixos','Plano de saúde',300.00,'P'],
  [2024,2,'e','Prazeres','Amazon Prime',14.90,'C'],
  [2024,2,'e','Conforto','game pass',30.00,'C'],
  [2024,2,'e','Conforto','Blizzard',39.90,'C'],
  [2024,2,'e','Conforto','PC',746.22,'C'],
  [2024,2,'e','Conforto','ENP',68.54,'C'],
  [2024,2,'e','Conforto','Combustível',464.67,'P'],
  [2024,2,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,2,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,2,'e','Custos Fixos','IPVA',858.91,'P'],
  [2024,2,'e','Custos Fixos','limpeza carro',22.00,'P'],
  [2024,3,'i','Salário líquido','Salario Liquido',5773.28,'P'],
  [2024,3,'e','Custos Fixos','Claro',65.50,'P'],
  [2024,3,'e','Custos Fixos','Dr. Jones',134.95,'P'],
  [2024,3,'e','Prazeres','Ifood',93.38,'P'],
  [2024,3,'e','Custos Fixos','APP',170.00,'P'],
  [2024,3,'e','Custos Fixos','Plano de saúde',300.00,'P'],
  [2024,3,'e','Prazeres','Amazon Prime',14.90,'C'],
  [2024,3,'e','Custos Fixos','Farmácia',183.91,'P'],
  [2024,3,'e','Conforto','Outros',17.00,'C'],
  [2024,3,'e','Conforto','Cartão de credito',844.75,'C'],
  [2024,3,'e','Prazeres','jogo steam',60.00,'C'],
  [2024,3,'e','Conforto','Combustível',654.27,'P'],
  [2024,3,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,3,'e','Conhecimento','Passeios',113.00,'P'],
  [2024,3,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,3,'e','Conforto','estacionamento',31.00,'P'],
  [2024,3,'e','Conforto','uber',15.00,'P'],
  [2024,4,'i','Salário líquido','Salario Liquido',5422.28,'P'],
  [2024,4,'e','Custos Fixos','Claro',66.71,'P'],
  [2024,4,'e','Custos Fixos','mãe',500.00,'P'],
  [2024,4,'e','Prazeres','Ifood',143.91,'P'],
  [2024,4,'e','Custos Fixos','APP',170.00,'P'],
  [2024,4,'e','Prazeres','el hariri',18.00,'P'],
  [2024,4,'e','Prazeres','corte cabelo',20.00,'P'],
  [2024,4,'e','Conforto','fatura',1397.75,'C'],
  [2024,4,'e','Conforto','Outros',153.69,'C'],
  [2024,4,'e','Conforto','pulseira relógio',43.62,'C'],
  [2024,4,'e','Conforto','Combustível',686.86,'P'],
  [2024,4,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,4,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,4,'e','Conforto','estacionamento',54.00,'P'],
  [2024,4,'e','Conforto','lavagem',22.00,'P'],
  [2024,5,'i','Salário líquido','Salario Liquido',5827.28,'P'],
  [2024,5,'e','Custos Fixos','Claro',66.71,'P'],
  [2024,5,'e','Custos Fixos','mãe',100.00,'P'],
  [2024,5,'e','Prazeres','Ifood',205.60,'P'],
  [2024,5,'e','Custos Fixos','internet',99.90,'P'],
  [2024,5,'e','Custos Fixos','APP',170.00,'P'],
  [2024,5,'e','Prazeres','Krieg',10.00,'P'],
  [2024,5,'e','Custos Fixos','app',50.00,'P'],
  [2024,5,'e','Conforto','Fatura',1397.75,'C'],
  [2024,5,'e','Conforto','Outros',9.00,'C'],
  [2024,5,'e','Conforto','rivalry',50.00,'C'],
  [2024,5,'e','Conforto','bolão app',30.00,'C'],
  [2024,5,'e','Conforto','ghost of tsus',249.90,'C'],
  [2024,5,'e','Conforto','Combustível',439.54,'P'],
  [2024,5,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,5,'e','Conhecimento','Passeios',44.00,'P'],
  [2024,5,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,5,'e','Conhecimento','uber',92.54,'P'],
  [2024,5,'e','Conforto','lava rápido',24.00,'P'],
  [2024,5,'e','Conforto','estacionamento',50.00,'P'],
  [2024,6,'i','Salário líquido','Salario Liquido',8672.40,'P'],
  [2024,6,'i','Restituição IR','Restituição IR',1682.68,'P'],
  [2024,6,'e','Custos Fixos','Claro',66.71,'P'],
  [2024,6,'e','Custos Fixos','Mercado',15.00,'P'],
  [2024,6,'e','Custos Fixos','mãe',600.00,'P'],
  [2024,6,'e','Prazeres','Ifood',308.17,'P'],
  [2024,6,'e','Custos Fixos','internet',100.00,'P'],
  [2024,6,'e','Custos Fixos','app',170.00,'P'],
  [2024,6,'e','Custos Fixos','montagem mesa',50.00,'P'],
  [2024,6,'e','Prazeres','PJ Mega',90.00,'P'],
  [2024,6,'e','Custos Fixos','limpa contato',15.00,'P'],
  [2024,6,'e','Prazeres','siato',19.00,'P'],
  [2024,6,'e','Custos Fixos','Creatina',103.80,'P'],
  [2024,6,'e','Conforto','fatura',1397.95,'C'],
  [2024,6,'e','Custos Fixos','Farmácia',69.00,'P'],
  [2024,6,'e','Prazeres','jogo steam',17.99,'C'],
  [2024,6,'e','Conforto','mesa L',200.00,'C'],
  [2024,6,'e','Conforto','JUNINA',60.00,'C'],
  [2024,6,'e','Custos Fixos','dr jones',150.57,'P'],
  [2024,6,'e','Conforto','JUNINA comidas',139.00,'C'],
  [2024,6,'e','Conforto','Combustível',621.44,'P'],
  [2024,6,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,6,'e','Conhecimento','Passeios',131.76,'P'],
  [2024,6,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,6,'e','Conhecimento','lotera',24.00,'P'],
  [2024,6,'e','Conforto','limpeza',64.00,'P'],
  [2024,6,'e','Conhecimento','churras app',40.00,'P'],
  [2024,7,'i','Salário líquido','Salario Liquido',5935.28,'P'],
  [2024,7,'i','Renda extra','renda extra',1620.40,'P'],
  [2024,7,'e','Custos Fixos','Claro',73.21,'P'],
  [2024,7,'e','Custos Fixos','Mercado',75.01,'P'],
  [2024,7,'e','Custos Fixos','mãe',300.00,'P'],
  [2024,7,'e','Custos Fixos','Internet',100.00,'P'],
  [2024,7,'e','Custos Fixos','APP',170.00,'P'],
  [2024,7,'e','Custos Fixos','cabelo',20.00,'P'],
  [2024,7,'e','Prazeres','live krieg',10.00,'P'],
  [2024,7,'e','Custos Fixos','PAELS',811.09,'P'],
  [2024,7,'e','Prazeres','ase001',10.00,'P'],
  [2024,7,'e','Conforto','Fatura',1397.75,'C'],
  [2024,7,'e','Custos Fixos','Farmácia',25.00,'P'],
  [2024,7,'e','Conforto','Outros',53.17,'C'],
  [2024,7,'e','Conforto','HP Quidditch',130.00,'C'],
  [2024,7,'e','Conforto','Mercado Livre',629.02,'C'],
  [2024,7,'e','Conforto','loteria',30.00,'C'],
  [2024,7,'e','Conforto','Combustível',422.27,'P'],
  [2024,7,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,7,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,7,'e','Conforto','limpeza',24.00,'P'],
  [2024,8,'i','Salário líquido','Salario Liquido',5422.28,'P'],
  [2024,8,'e','Custos Fixos','Claro',73.21,'P'],
  [2024,8,'e','Custos Fixos','Cota APP',170.00,'P'],
  [2024,8,'e','Prazeres','ifood',113.47,'P'],
  [2024,8,'e','Custos Fixos','Internet',100.00,'P'],
  [2024,8,'e','Conforto','Fatura',1367.76,'C'],
  [2024,8,'e','Conforto','Bolão',100.00,'C'],
  [2024,8,'e','Conforto','notebook',850.00,'C'],
  [2024,8,'e','Conforto','Combustível',346.52,'P'],
  [2024,8,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,8,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,8,'e','Conforto','Pintura',500.00,'P'],
  [2024,8,'e','Conforto','tranporte público',51.00,'P'],
  [2024,9,'i','Salário líquido','Salario Liquido',5440.28,'P'],
  [2024,9,'e','Custos Fixos','Claro',73.21,'P'],
  [2024,9,'e','Custos Fixos','APP',170.00,'P'],
  [2024,9,'e','Custos Fixos','Mãe',300.00,'P'],
  [2024,9,'e','Prazeres','ifood',97.80,'P'],
  [2024,9,'e','Custos Fixos','Internet',100.00,'P'],
  [2024,9,'e','Custos Fixos','app',24.00,'P'],
  [2024,9,'e','Conforto','Fatura',2061.39,'C'],
  [2024,9,'e','Custos Fixos','Farmácia',72.82,'P'],
  [2024,9,'e','Conforto','Combustível',533.49,'P'],
  [2024,9,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,9,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,9,'e','Conhecimento','multa eleitoral',3.51,'P'],
  [2024,9,'e','Conforto','Limpeza',12.00,'P'],
  [2024,10,'i','Salário líquido','Salario Liquido',5233.28,'P'],
  [2024,10,'i','Missão/Outros','outros rendimentos',223.50,'P'],
  [2024,10,'e','Custos Fixos','Claro',73.21,'P'],
  [2024,10,'e','Custos Fixos','Internet',100.00,'P'],
  [2024,10,'e','Prazeres','Ifood',151.43,'P'],
  [2024,10,'e','Custos Fixos','APP',175.00,'P'],
  [2024,10,'e','Prazeres','Quentinha',72.00,'P'],
  [2024,10,'e','Custos Fixos','app guloseimas',8.00,'P'],
  [2024,10,'e','Conforto','Fatura',1879.07,'C'],
  [2024,10,'e','Conforto','CEG',45.00,'C'],
  [2024,10,'e','Conforto','ferretto',378.30,'C'],
  [2024,10,'e','Custos Fixos','dr jones',79.18,'P'],
  [2024,10,'e','Conforto','Combustível',468.15,'P'],
  [2024,10,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,10,'e','Conhecimento','aposta betano',100.00,'P'],
  [2024,10,'e','Custos Fixos','Seguro',352.50,'P'],
  [2024,10,'e','Conhecimento','PJ MEGA',60.00,'P'],
  [2024,10,'e','Conforto','Lavagem',12.00,'P'],
  [2024,10,'e','Conhecimento','matti niver',20.00,'P'],
  [2024,11,'i','Salário líquido','Salario Liquido',8108.07,'P'],
  [2024,11,'i','Missão/Outros','outros rendimentos',959.64,'P'],
  [2024,11,'e','Custos Fixos','Claro',73.21,'P'],
  [2024,11,'e','Custos Fixos','Mercado',67.29,'P'],
  [2024,11,'e','Custos Fixos','Internet',100.00,'P'],
  [2024,11,'e','Prazeres','Ifood e quentinha',225.80,'P'],
  [2024,11,'e','Custos Fixos','APP',170.00,'P'],
  [2024,11,'e','Prazeres','festa DTCEA',50.00,'P'],
  [2024,11,'e','Prazeres','Festa meu tio',114.40,'P'],
  [2024,11,'e','Conforto','Fatura',1321.24,'C'],
  [2024,11,'e','Conforto','Windows',80.91,'C'],
  [2024,11,'e','Conforto','Cyberpunk',167.69,'C'],
  [2024,11,'e','Conforto','Temu',45.18,'C'],
  [2024,11,'e','Custos Fixos','Pele',139.65,'P'],
  [2024,11,'e','Conforto','Mercado Livre',139.92,'C'],
  [2024,11,'e','Conforto','Combustível',394.77,'P'],
  [2024,11,'e','Custos Fixos','Carro',1333.77,'P'],
  [2024,11,'e','Custos Fixos','Seguro',352.45,'P'],
  [2024,11,'e','Conhecimento','Betano',1350.00,'P'],
  [2024,11,'e','Conhecimento','Pj Mega',290.05,'P'],
  [2025,0,'i','Salário líquido','Salario Liquido',7184.33,'P'],
  [2025,0,'i','Renda extra','renda extra',60.00,'P'],
  [2025,0,'e','Custos Fixos','Claro',73.21,'P'],
  [2025,0,'e','Custos Fixos','Mercado',75.32,'P'],
  [2025,0,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,0,'e','Prazeres','Ifood',153.19,'P'],
  [2025,0,'e','Metas','Amortização',1678.63,'P'],
  [2025,0,'e','Custos Fixos','APP',170.00,'P'],
  [2025,0,'e','Prazeres','aniversário Vitor',28.38,'P'],
  [2025,0,'e','Prazeres','Presente Vitor',64.31,'P'],
  [2025,0,'e','Conforto','Fatura',1305.99,'C'],
  [2025,0,'e','Custos Fixos','Farmácia',126.00,'P'],
  [2025,0,'e','Conforto','pickup roller impressora',51.79,'C'],
  [2025,0,'e','Custos Fixos','removedor de gtyson',42.59,'P'],
  [2025,0,'e','Conforto','Gorjeta uslink',20.00,'C'],
  [2025,0,'e','Custos Fixos','Princípia',269.90,'P'],
  [2025,0,'e','Conhecimento','Cursos',133.50,'P'],
  [2025,0,'e','Conforto','Combustível',219.78,'P'],
  [2025,0,'e','Custos Fixos','Carro',1333.77,'P'],
  [2025,0,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,0,'e','Conhecimento','Aniversário Ruan',8.80,'P'],
  [2025,0,'e','Custos Fixos','Licenciamento anual',361.67,'P'],
  [2025,0,'e','Conhecimento','Papelaria',125.03,'P'],
  [2025,0,'e','Custos Fixos','IPVA',853.92,'P'],
  [2025,1,'i','Salário líquido','Salario Liquido',4942.09,'P'],
  [2025,1,'e','Custos Fixos','Claro',73.21,'P'],
  [2025,1,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,1,'e','Metas','Amortização',1246.66,'P'],
  [2025,1,'e','Custos Fixos','APP',75.00,'P'],
  [2025,1,'e','Prazeres','quentinha',22.00,'P'],
  [2025,1,'e','Conforto','Fatura',559.77,'C'],
  [2025,1,'e','Conforto','cabo carregador',39.29,'C'],
  [2025,1,'e','Conforto','lavagem carro',12.00,'C'],
  [2025,1,'e','Conforto','uber cfocbmerj',45.86,'C'],
  [2025,1,'e','Conforto','Meli+',27.99,'C'],
  [2025,1,'e','Conhecimento','Cursos',177.90,'P'],
  [2025,1,'e','Conforto','Combustível',442.40,'P'],
  [2025,1,'e','Conhecimento','Livros',79.98,'P'],
  [2025,1,'e','Custos Fixos','Carro',1333.77,'P'],
  [2025,1,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,1,'e','Conhecimento','prova cfocbmerj',90.00,'P'],
  [2025,1,'e','Custos Fixos','IPVA',853.92,'P'],
  [2025,1,'e','Conhecimento','aposta PJ',30.00,'P'],
  [2025,1,'e','Conforto','Multa',104.12,'P'],
  [2025,2,'i','Salário líquido','Salario Liquido',6577.46,'P'],
  [2025,2,'i','Missão/Outros','presente aniversário',100.00,'P'],
  [2025,2,'e','Custos Fixos','Claro',73.21,'P'],
  [2025,2,'e','Custos Fixos','Mercado',104.55,'P'],
  [2025,2,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,2,'e','Metas','Amortização',2572.34,'P'],
  [2025,2,'e','Custos Fixos','APP',132.00,'P'],
  [2025,2,'e','Custos Fixos','APP 2',5.00,'P'],
  [2025,2,'e','Conforto','Fatura',204.95,'C'],
  [2025,2,'e','Conforto','ML',220.14,'C'],
  [2025,2,'e','Conforto','shopping',38.00,'C'],
  [2025,2,'e','Conforto','lavagem carro',12.00,'C'],
  [2025,2,'e','Custos Fixos','Dr. Jones',65.50,'P'],
  [2025,2,'e','Conforto','oleo',20.00,'C'],
  [2025,2,'e','Conhecimento','Cursos',177.90,'P'],
  [2025,2,'e','Custos Fixos','Carro',1333.77,'P'],
  [2025,2,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,2,'e','Conhecimento','meli+',24.90,'P'],
  [2025,2,'e','Custos Fixos','IPVA',853.92,'P'],
  [2025,2,'e','Conhecimento','Aposta',19.50,'P'],
  [2025,2,'e','Custos Fixos','Deolhonocarro',64.90,'P'],
  [2025,3,'i','Salário líquido','Salario Liquido',6162.28,'P'],
  [2025,3,'i','Missão/Outros','Tablet',150.00,'P'],
  [2025,3,'e','Custos Fixos','Claro',73.21,'P'],
  [2025,3,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,3,'e','Prazeres','Ifood',86.40,'P'],
  [2025,3,'e','Custos Fixos','IPRF',350.00,'P'],
  [2025,3,'e','Custos Fixos','APP',200.00,'P'],
  [2025,3,'e','Prazeres','dom fab',10.00,'P'],
  [2025,3,'e','Conforto','Fatura',1876.88,'C'],
  [2025,3,'e','Custos Fixos','Farmácia',18.00,'P'],
  [2025,3,'e','Conforto','Tablet',300.00,'C'],
  [2025,3,'e','Conforto','corte de cabelo',20.00,'C'],
  [2025,3,'e','Conforto','ML',892.95,'C'],
  [2025,3,'e','Conforto','world of warcraft',94.00,'C'],
  [2025,3,'e','Conhecimento','Cursos',130.00,'P'],
  [2025,3,'e','Conforto','Combustível',267.75,'P'],
  [2025,3,'e','Custos Fixos','Carro',1333.77,'P'],
  [2025,3,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,3,'e','Conhecimento','Aposta',106.25,'P'],
  [2025,3,'e','Conforto','uber',42.84,'P'],
  [2025,3,'e','Conhecimento','shopping',134.00,'P'],
  [2025,3,'e','Conforto','conserto',100.00,'P'],
  [2025,4,'i','Salário líquido','Salario Liquido',5855.22,'P'],
  [2025,4,'i','Missão/Outros','Fabre tablet',662.48,'P'],
  [2025,4,'e','Custos Fixos','Claro',73.21,'P'],
  [2025,4,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,4,'e','Prazeres','Ifood',120.77,'P'],
  [2025,4,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,4,'e','Custos Fixos','APP',213.80,'P'],
  [2025,4,'e','Prazeres','empada',10.00,'P'],
  [2025,4,'e','Conforto','Fatura',1662.28,'C'],
  [2025,4,'e','Custos Fixos','Farmácia',175.44,'P'],
  [2025,4,'e','Conforto','Dia da trilha fail',94.60,'C'],
  [2025,4,'e','Conforto','ML',251.42,'C'],
  [2025,4,'e','Conforto','cemal',21.90,'C'],
  [2025,4,'e','Conforto','meli+',25.00,'C'],
  [2025,4,'e','Conforto','Combustível',220.00,'P'],
  [2025,4,'e','Conhecimento','enem',85.00,'P'],
  [2025,4,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,4,'e','Conhecimento','aposta',235.46,'P'],
  [2025,4,'e','Conforto','Uber',19.73,'P'],
  [2025,4,'e','Conhecimento','Dia das Mães',198.12,'P'],
  [2025,4,'e','Conhecimento','Estácio',130.00,'P'],
  [2025,5,'i','Salário líquido','Salario Liquido',6065.32,'P'],
  [2025,5,'i','Missão/Outros','Fabre tablet',662.48,'P'],
  [2025,5,'e','Custos Fixos','Claro',73.21,'P'],
  [2025,5,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,5,'e','Prazeres','Ifood',101.13,'P'],
  [2025,5,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,5,'e','Custos Fixos','APP',200.00,'P'],
  [2025,5,'e','Conforto','Fatura BB',1798.35,'C'],
  [2025,5,'e','Conforto','Fatura MP',276.19,'C'],
  [2025,5,'e','Prazeres','steam',106.78,'C'],
  [2025,5,'e','Conforto','combustivel',100.00,'P'],
  [2025,5,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,5,'e','Conhecimento','Estácio',130.00,'P'],
  [2025,5,'e','Conhecimento','aposta',299.00,'P'],
  [2025,6,'i','Salário líquido','Salario Liquido',9001.78,'P'],
  [2025,6,'i','Missão/Outros','Fabre tablet',662.48,'P'],
  [2025,6,'e','Custos Fixos','Claro',80.48,'P'],
  [2025,6,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,6,'e','Prazeres','Lanche',226.87,'P'],
  [2025,6,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,6,'e','Custos Fixos','APP',133.00,'P'],
  [2025,6,'e','Conforto','Fatura',1903.83,'C'],
  [2025,6,'e','Conforto','Fatura MP',903.71,'C'],
  [2025,6,'e','Prazeres','steam',71.88,'C'],
  [2025,6,'e','Custos Fixos','Procedimentos',1600.00,'P'],
  [2025,6,'e','Prazeres','jogo',134.99,'C'],
  [2025,6,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,6,'e','Conforto','Estacionamento',30.50,'P'],
  [2025,6,'e','Conhecimento','Estácio',130.00,'P'],
  [2025,7,'i','Salário líquido','Salario Liquido',7175.62,'P'],
  [2025,7,'i','Restituição IR','Restituição IR',1828.96,'P'],
  [2025,7,'i','Missão/Outros','Fabre Tablet',662.48,'P'],
  [2025,7,'e','Custos Fixos','Claro',80.48,'P'],
  [2025,7,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,7,'e','Prazeres','Ifood',128.87,'P'],
  [2025,7,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,7,'e','Custos Fixos','APP',133.00,'P'],
  [2025,7,'e','Custos Fixos','Pix capinha',43.59,'P'],
  [2025,7,'e','Prazeres','Presente pai',400.00,'P'],
  [2025,7,'e','Custos Fixos','pix usb bluetooth',53.44,'P'],
  [2025,7,'e','Prazeres','shopping',110.68,'P'],
  [2025,7,'e','Conforto','Fatura',1533.14,'C'],
  [2025,7,'e','Conforto','Fatura MP',1200.02,'C'],
  [2025,7,'e','Custos Fixos','netshoes',209.89,'P'],
  [2025,7,'e','Prazeres','Steam',10.49,'C'],
  [2025,7,'e','Custos Fixos','drJones',56.89,'P'],
  [2025,7,'e','Conforto','Chip',20.00,'C'],
  [2025,7,'e','Custos Fixos','exitlag',139.65,'P'],
  [2025,7,'e','Conforto','ps5',92.00,'C'],
  [2025,7,'e','Conforto','Combustível',100.00,'P'],
  [2025,7,'e','Conhecimento','gastos passeio laranja',202.46,'P'],
  [2025,7,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,7,'e','Conhecimento','Passeios',51.00,'P'],
  [2025,7,'e','Conforto','estacionamento',8.00,'P'],
  [2025,7,'e','Conhecimento','Estácio',130.00,'P'],
  [2025,7,'e','Conforto','uber',164.76,'P'],
  [2025,7,'e','Conhecimento','laranja',320.00,'P'],
  [2025,8,'i','Salário líquido','Salario Liquido',5727.82,'P'],
  [2025,8,'e','Custos Fixos','Claro',80.48,'P'],
  [2025,8,'e','Custos Fixos','Mercado',8.00,'P'],
  [2025,8,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,8,'e','Prazeres','Ifood',161.66,'P'],
  [2025,8,'e','Custos Fixos','APP',133.00,'P'],
  [2025,8,'e','Custos Fixos','RECARGA',20.00,'P'],
  [2025,8,'e','Prazeres','Meli+',24.90,'P'],
  [2025,8,'e','Conforto','Fatura',360.15,'C'],
  [2025,8,'e','Conforto','Fatura MP',381.45,'C'],
  [2025,8,'e','Conforto','HUOKAN',40.00,'C'],
  [2025,8,'e','Conforto','maquina de lavar',1948.95,'C'],
  [2025,8,'e','Conforto','gorjeta',50.00,'C'],
  [2025,8,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,8,'e','Conforto','estacionamento',7.00,'P'],
  [2025,8,'e','Conhecimento','Estacio',260.00,'P'],
  [2025,8,'e','Conhecimento','aposta',33.00,'P'],
  [2025,9,'i','Salário líquido','Salario Liquido',6830.32,'P'],
  [2025,9,'e','Custos Fixos','Claro',80.48,'P'],
  [2025,9,'e','Prazeres','Claro 2',35.00,'P'],
  [2025,9,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,9,'e','Prazeres','Ifood',247.74,'P'],
  [2025,9,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,9,'e','Custos Fixos','APP',200.00,'P'],
  [2025,9,'e','Liberdade Financeira','INVESTIMENTO',1703.40,'P'],
  [2025,9,'e','Custos Fixos','Controle ps5 app',11.12,'P'],
  [2025,9,'e','Custos Fixos','EMPRESTEI',1000.00,'P'],
  [2025,9,'e','Conforto','Fatura BB',959.54,'C'],
  [2025,9,'e','Conforto','Fatura MP',428.49,'C'],
  [2025,9,'e','Conforto','Coxim do carro',333.03,'C'],
  [2025,9,'e','Conforto','meli+',5.50,'C'],
  [2025,9,'e','Custos Fixos','Dr jones',95.00,'P'],
  [2025,9,'e','Conforto','Combustível',265.50,'P'],
  [2025,9,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,9,'e','Conhecimento','Presente Maurice',100.00,'P'],
  [2025,9,'e','Conforto','coxim conserto',60.00,'P'],
  [2025,9,'e','Conforto','manutenção cambio',1350.00,'P'],
  [2025,9,'e','Conhecimento','Presente dan',32.00,'P'],
  [2025,10,'i','Salário líquido','Salario Liquido',5754.82,'P'],
  [2025,10,'e','Custos Fixos','Claro',80.48,'P'],
  [2025,10,'e','Custos Fixos','Mercado',130.00,'P'],
  [2025,10,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,10,'e','Prazeres','Ifood',9.47,'P'],
  [2025,10,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,10,'e','Custos Fixos','APP',138.00,'P'],
  [2025,10,'e','Liberdade Financeira','Investimento',1438.71,'P'],
  [2025,10,'e','Conforto','Fatura',1343.28,'C'],
  [2025,10,'e','Custos Fixos','Farmácia',23.77,'P'],
  [2025,10,'e','Conforto','Fatura MP',830.79,'C'],
  [2025,10,'e','Conforto','Camisa 10 uni',65.00,'C'],
  [2025,10,'e','Custos Fixos','livro tio augustinho',2.00,'P'],
  [2025,10,'e','Conhecimento','Apostila ALERJ',132.28,'P'],
  [2025,10,'e','Conhecimento','Concurso TJ',100.00,'P'],
  [2025,10,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,10,'e','Conhecimento','Concurso ALERJ',85.00,'P'],
  [2025,10,'e','Custos Fixos','serviço no carro',340.00,'P'],
  [2025,10,'e','Conhecimento','Estacio',130.00,'P'],
  [2025,10,'e','Conhecimento','aposta',178.00,'P'],
  [2025,11,'i','Salário líquido','Salario Liquido',8296.40,'P'],
  [2025,11,'e','Custos Fixos','Claro',80.48,'P'],
  [2025,11,'e','Custos Fixos','Internet',100.00,'P'],
  [2025,11,'e','Prazeres','Ifood',61.64,'P'],
  [2025,11,'e','Custos Fixos','Mãe',300.00,'P'],
  [2025,11,'e','Custos Fixos','APP',90.00,'P'],
  [2025,11,'e','Liberdade Financeira','Investimento',2074.10,'P'],
  [2025,11,'e','Custos Fixos','festa app dia 19',149.00,'P'],
  [2025,11,'e','Custos Fixos','Suno priscila',19.76,'P'],
  [2025,11,'e','Prazeres','passeio são predo',43.60,'P'],
  [2025,11,'e','Conforto','Fatura',1717.14,'C'],
  [2025,11,'e','Custos Fixos','Farmácia',49.99,'P'],
  [2025,11,'e','Conforto','Fatura MP',879.09,'C'],
  [2025,11,'e','Conforto','casamento monteiro',50.00,'C'],
  [2025,11,'e','Conforto','meli+',39.90,'C'],
  [2025,11,'e','Conforto','uber',51.90,'C'],
  [2025,11,'e','Conhecimento','bolao rapazeada',23.00,'P'],
  [2025,11,'e','Conhecimento','aposta',84.00,'P'],
  [2025,11,'e','Custos Fixos','Seguro',352.50,'P'],
  [2025,11,'e','Conhecimento','lotofacil',44.80,'P'],
  [2025,11,'e','Conforto','Troca fluido radiador',150.00,'P'],
  [2025,11,'e','Conhecimento','Estácio',130.00,'P'],
  [2025,11,'e','Conhecimento','Bolão APP',200.00,'P'],
];

const buildHistoricalTransactions2024_2025 = () => {
  return HISTORICAL_ODS_24_25_RAW.map((row, idx) => {
    const [year, month, typeCode, category, description, amount, pmCode] = row;
    const isInc = typeCode === 'i';
    const pm = pmCode === 'C' ? 'Crédito' : 'Pix / Débito';
    return {
      id: `tx-hist-${year}-${idx + 1}`,
      year,
      month,
      day: isInc ? 5 : 10,
      type: isInc ? 'income' : 'expense',
      category,
      description,
      amount: Number(amount),
      account: isInc ? 'Banco do Brasil' : inferAccount(description),
      paymentMethod: isInc ? 'Pix / Débito' : inferPaymentMethod(description, pm)
    };
  });
};

const DEFAULT_WEALTH_MILESTONES = [100000, 500000, 1000000, 2000000, 5000000];
const DEFAULT_DISABLED_ALLOC_CLASSES = ['REITs', 'Renda Fixa Internacional'];

function formatMilestoneLabel(val) {
  const n = Number(val) || 0;
  if (n >= 1000000) {
    const m = n / 1000000;
    const formatted = Number.isInteger(m) ? String(m) : m.toFixed(1).replace('.', ',');
    return `${formatted} ${m === 1 ? 'milhão' : 'milhões'}`;
  }
  if (n >= 1000) {
    const k = n / 1000;
    const formatted = Number.isInteger(k) ? String(k) : k.toFixed(1).replace('.', ',');
    return `${formatted} mil`;
  }
  return formatBRLRaw(n);
}

// Posição consolidada real do Relatório de Performance BTG Pactual / AUVP Capital (12/09/2025 a 30/11/2026)
const BTG_REPORT_MIGRATION_VER = 'btg_2026_11_30_v1';

const BTG_MONTHLY_HISTORY_2026 = [
  { label: 'Dez/25', name: 'Dezembro/25', wealth: 17097.21, gain: 67.26, returnPct: 0.37 },
  { label: 'Jan', name: 'Janeiro/26', wealth: 17501.00, gain: 1043.43, returnPct: 6.71 },
  { label: 'Fev', name: 'Fevereiro/26', wealth: 18753.19, gain: 315.82, returnPct: 1.73 },
  { label: 'Mar', name: 'Março/26', wealth: 21077.07, gain: -181.64, returnPct: -1.07 },
  { label: 'Abr', name: 'Abril/26', wealth: 21188.71, gain: 119.11, returnPct: 0.58 },
  { label: 'Mai', name: 'Maio/26', wealth: 24090.50, gain: -1133.12, returnPct: -4.84 },
  { label: 'Jun', name: 'Junho/26', wealth: 23980.87, gain: -83.32, returnPct: -0.34 },
  { label: 'Jul', name: 'Julho/26', wealth: 29568.66, gain: 1598.12, returnPct: 5.72 },
  { label: 'Ago', name: 'Agosto/26', wealth: 29290.68, gain: -263.53, returnPct: -0.88 },
  { label: 'Set', name: 'Setembro/26', wealth: 34160.12, gain: 1369.45, returnPct: 4.33 },
  { label: 'Out', name: 'Outubro/26', wealth: 36613.91, gain: -3533.10, returnPct: -8.95 },
  { label: 'Nov', name: 'Novembro/26', wealth: 38771.68, gain: 2178.33, returnPct: 6.01 }
];

const INITIAL_INVESTMENTS = {
  invested2025: 16405.21,
  invested2026: 20243.90,
  invested2027: 0,
  variableIncome: 21280.96,
  fixedIncome: 16985.66,
  syncB3Auto: true,
  syncRFAuto: true,
  milestones: DEFAULT_WEALTH_MILESTONES,
  disabledClasses: DEFAULT_DISABLED_ALLOC_CLASSES
};

const FIXED_INCOME_CATEGORIES = [
  'Tesouro Selic',
  'Tesouro IPCA+',
  'Tesouro Prefixado',
  'CDB',
  'LCI / LCA',
  'Renda Fixa Internacional',
  'Outros RF'
];

const DEFAULT_RF_RATES = {
  selicAnnual: 15.00,
  cdiAnnual: 14.90,
  ipcaAnnual: 4.50,
  lastSync: '',
  lastSyncDate: '',
  source: '',
  tesouroQuotes: []
};

// 12 aportes reais de Tesouro Direto (Relatório BTG Pactual em 30/11/2026 — Total Aplicado: R$ 15.799,68 | Bruto: R$ 16.985,66)
const INITIAL_FIXED_INCOME_TITLES = [
  {
    id: 'rf-btg-ltn-01',
    name: 'Tesouro Prefixado 2032 (LTN • 1,00)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.65,
    investedAmount: 451.74,
    manualCurrentValue: 513.23,
    startDate: '2025-09-30',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-02',
    name: 'Tesouro Prefixado 2032 (LTN • 1,00 #2)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.65,
    investedAmount: 451.74,
    manualCurrentValue: 513.23,
    startDate: '2025-09-30',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-03',
    name: 'Tesouro Prefixado 2032 (LTN • 2,68)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.89,
    investedAmount: 1198.63,
    manualCurrentValue: 1375.45,
    startDate: '2025-10-08',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-04',
    name: 'Tesouro Prefixado 2032 (LTN • 3,00)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.57,
    investedAmount: 1379.85,
    manualCurrentValue: 1539.69,
    startDate: '2025-11-06',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-05',
    name: 'Tesouro Prefixado 2032 (LTN • 1,00)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.56,
    investedAmount: 460.66,
    manualCurrentValue: 513.23,
    startDate: '2025-11-10',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-06',
    name: 'Tesouro Prefixado 2032 (LTN • 2,00)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.12,
    investedAmount: 950.80,
    manualCurrentValue: 1026.46,
    startDate: '2025-12-03',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-07',
    name: 'Tesouro Prefixado 2032 (LTN • 1,00)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 13.10,
    investedAmount: 476.37,
    manualCurrentValue: 513.23,
    startDate: '2025-12-05',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-08',
    name: 'Tesouro Prefixado 2032 (LTN • 4,00)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 14.23,
    investedAmount: 1980.96,
    manualCurrentValue: 2052.92,
    startDate: '2026-09-04',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-09',
    name: 'Tesouro Prefixado 2032 (LTN • 3,74)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 12.81,
    investedAmount: 1999.62,
    manualCurrentValue: 1919.48,
    startDate: '2026-10-07',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ltn-10',
    name: 'Tesouro Prefixado 2032 (LTN • 6,26)',
    category: 'Tesouro Prefixado',
    institution: 'BTG',
    indexer: 'PRE',
    rateValue: 15.41,
    investedAmount: 2998.85,
    manualCurrentValue: 3212.81,
    startDate: '2026-10-29',
    maturityDate: '2032-01-01',
    taxExempt: false
  },
  {
    id: 'rf-btg-ntnb-01',
    name: 'Tesouro IPCA+ 2050 (NTNB-P • 1,00)',
    category: 'Tesouro IPCA+',
    institution: 'BTG',
    indexer: 'IPCA',
    rateValue: 7.02,
    investedAmount: 852.41,
    manualCurrentValue: 949.11,
    startDate: '2025-10-06',
    maturityDate: '2050-08-15',
    taxExempt: false
  },
  {
    id: 'rf-btg-ntnb-02',
    name: 'Tesouro IPCA+ 2050 (NTNB-P • 3,01)',
    category: 'Tesouro IPCA+',
    institution: 'BTG',
    indexer: 'IPCA',
    rateValue: 7.52,
    investedAmount: 2598.05,
    manualCurrentValue: 2856.82,
    startDate: '2026-11-17',
    maturityDate: '2050-08-15',
    taxExempt: false
  }
];

function formatIsoDateBR(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return '—';
  const parts = isoStr.split('-');
  if (parts.length !== 3) return isoStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatFixedIncomeRate(title) {
  const val = Number(title?.rateValue) || 0;
  const fmt = val.toFixed(2).replace('.', ',');
  switch (title?.indexer) {
    case 'PRE':
      return `${fmt}% a.a. (Pré)`;
    case 'IPCA':
      return `IPCA + ${fmt}% a.a.`;
    case 'CDI':
      return `${val.toFixed(val % 1 === 0 ? 0 : 1).replace('.', ',')}% do CDI`;
    case 'SELIC':
      return val > 0 ? `Selic + ${fmt}%` : '100% Selic';
    default:
      return `${fmt}% a.a.`;
  }
}

function evaluateFixedIncomeTitle(title, rfRates = DEFAULT_RF_RATES) {
  const rates = { ...DEFAULT_RF_RATES, ...(rfRates || {}) };
  const invested = Math.max(0, Number(title?.investedAmount) || 0);
  const rateVal = Number(title?.rateValue) || 0;

  let effectiveAnnualPct = 0;
  if (title?.indexer === 'PRE') {
    effectiveAnnualPct = rateVal;
  } else if (title?.indexer === 'IPCA') {
    effectiveAnnualPct = ((1 + rates.ipcaAnnual / 100) * (1 + rateVal / 100) - 1) * 100;
  } else if (title?.indexer === 'CDI') {
    effectiveAnnualPct = rates.cdiAnnual * (rateVal / 100);
  } else {
    effectiveAnnualPct = rates.selicAnnual + rateVal;
  }
  effectiveAnnualPct = Math.max(0, Number(effectiveAnnualPct.toFixed(2)));

  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startMs = title?.startDate ? new Date(`${title.startDate}T00:00:00`).getTime() : todayMs;
  const matMs = title?.maturityDate ? new Date(`${title.maturityDate}T00:00:00`).getTime() : todayMs + 365 * 86400000;

  const validStartMs = Number.isFinite(startMs) ? startMs : todayMs;
  const validMatMs = Number.isFinite(matMs) ? matMs : todayMs + 365 * 86400000;

  const elapsedDays = Math.max(0, Math.floor((Math.min(todayMs, validMatMs) - validStartMs) / 86400000));
  const daysToMaturity = Math.ceil((validMatMs - todayMs) / 86400000);
  const totalTermDays = Math.max(1, Math.floor((validMatMs - validStartMs) / 86400000));

  const annualFactor = 1 + effectiveAnnualPct / 100;
  const estimatedGrossValue = Number((invested * Math.pow(annualFactor, elapsedDays / 365)).toFixed(2));
  const hasManualMark = Number(title?.manualCurrentValue) > 0;
  const currentValue = hasManualMark ? Number(title.manualCurrentValue) : estimatedGrossValue;

  const grossProfit = Number((currentValue - invested).toFixed(2));
  const profitPct = invested > 0 ? (grossProfit / invested) * 100 : 0;

  let irRatePct = 0;
  if (!title?.taxExempt) {
    if (elapsedDays <= 180) irRatePct = 22.5;
    else if (elapsedDays <= 360) irRatePct = 20.0;
    else if (elapsedDays <= 720) irRatePct = 17.5;
    else irRatePct = 15.0;
  }

  const irEstimate = grossProfit > 0 ? Number((grossProfit * (irRatePct / 100)).toFixed(2)) : 0;
  const netValue = Number((currentValue - irEstimate).toFixed(2));

  const remainingYears = Math.max(0, daysToMaturity / 365);
  const projectedMaturityGross = hasManualMark
    ? Number((currentValue * Math.pow(annualFactor, remainingYears)).toFixed(2))
    : Number((invested * Math.pow(annualFactor, totalTermDays / 365)).toFixed(2));

  const monthlyRate = Math.pow(annualFactor, 1 / 12) - 1;
  const monthlyYieldEst = daysToMaturity <= 0 ? 0 : Number((currentValue * monthlyRate).toFixed(2));

  return {
    invested,
    effectiveAnnualPct,
    elapsedDays,
    daysToMaturity,
    isMatured: daysToMaturity <= 0,
    isMaturingSoon: daysToMaturity >= 0 && daysToMaturity <= 90,
    hasManualMark,
    estimatedGrossValue,
    currentValue,
    grossProfit,
    profitPct,
    irRatePct,
    irEstimate,
    netValue,
    projectedMaturityGross,
    monthlyYieldEst
  };
}

function computeConsolidatedPortfolio(investments, assets, fixedIncomeTitles = [], rfRates = DEFAULT_RF_RATES) {
  const inv = investments || {};
  const list = Array.isArray(assets) ? assets : [];
  const rfList = Array.isArray(fixedIncomeTitles) ? fixedIncomeTitles : [];
  let b3VariableTotal = 0;
  let b3FixedTotal = 0;
  let b3VariableCount = 0;

  list.forEach((a) => {
    const q = Number(a.quantity) || 0;
    const curr = Number(a.currentPrice) || 0;
    const pos = q * curr;
    if (isFixedIncomeAssetClass(a.assetClass)) {
      b3FixedTotal += pos;
    } else {
      b3VariableTotal += pos;
      if (q > 0) b3VariableCount += 1;
    }
  });

  let rfTitlesCurrentTotal = 0;
  let rfTitlesNetTotal = 0;
  let rfTitlesInvestedTotal = 0;
  let rfTitlesMonthlyYield = 0;
  rfList.forEach((t) => {
    const ev = evaluateFixedIncomeTitle(t, rfRates);
    rfTitlesCurrentTotal += ev.currentValue;
    rfTitlesNetTotal += ev.netValue;
    rfTitlesInvestedTotal += ev.invested;
    rfTitlesMonthlyYield += ev.monthlyYieldEst;
  });

  const syncB3Auto = Boolean(inv.syncB3Auto);
  const syncRFAuto = Boolean(inv.syncRFAuto);
  const manualVariable = Number(inv.variableIncome) || 0;
  const manualFixed = Number(inv.fixedIncome) || 0;

  const variableIncome = syncB3Auto ? Number(b3VariableTotal.toFixed(2)) : manualVariable;
  const fixedIncome = syncRFAuto
    ? Number((rfTitlesCurrentTotal + b3FixedTotal).toFixed(2))
    : syncB3Auto && b3FixedTotal > 0
    ? Number((manualFixed + b3FixedTotal).toFixed(2))
    : manualFixed;

  const totalInvestedAportes =
    (Number(inv.invested2025) || 0) +
    (Number(inv.invested2026) || 0) +
    (Number(inv.invested2027) || 0);

  const totalCurrentPortfolio = Number((variableIncome + fixedIncome).toFixed(2));
  const portfolioGain = Number((totalCurrentPortfolio - totalInvestedAportes).toFixed(2));

  return {
    syncB3Auto,
    syncRFAuto,
    variableIncome,
    fixedIncome,
    manualVariable,
    manualFixed,
    b3VariableTotal: Number(b3VariableTotal.toFixed(2)),
    b3FixedTotal: Number(b3FixedTotal.toFixed(2)),
    b3VariableCount,
    rfTitlesCurrentTotal: Number(rfTitlesCurrentTotal.toFixed(2)),
    rfTitlesNetTotal: Number(rfTitlesNetTotal.toFixed(2)),
    rfTitlesInvestedTotal: Number(rfTitlesInvestedTotal.toFixed(2)),
    rfTitlesMonthlyYield: Number(rfTitlesMonthlyYield.toFixed(2)),
    rfTitlesCount: rfList.length,
    totalInvestedAportes,
    totalCurrentPortfolio,
    portfolioGain
  };
}

// Posição real da Carteira B3 (Relatório BTG Pactual em 30/11/2026 — Total Bruto: R$ 21.280,96 | Aplicado: R$ 22.897,24)
const INITIAL_ASSETS = [
  {
    id: 'ast-btg-bbas3',
    ticker: 'BBAS3',
    assetClass: 'Ações Nacionais',
    quantity: 330,
    paidPrice: 19.51,
    currentPrice: 16.86,
    dividendYield: 9.8,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      roe: true,
      cagr: true,
      dividendos: true,
      tecnologia: true,
      tempoMercado: true,
      perenidade: true,
      tamanho: true,
      independencia: false
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-bbas3', date: 'BTG 2025-2026', quantity: 330, price: 19.51 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-petr4',
    ticker: 'PETR4',
    assetClass: 'Ações Nacionais',
    quantity: 83,
    paidPrice: 35.72,
    currentPrice: 42.14,
    dividendYield: 14.2,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      roe: true,
      cagr: true,
      dividendos: true,
      tecnologia: true,
      tempoMercado: true,
      vantagens: true,
      perenidade: true,
      tamanho: true,
      governanca: false,
      independencia: false,
      endividamento: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-petr4', date: 'BTG 2025-2026', quantity: 83, price: 35.72 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-agro3',
    ticker: 'AGRO3',
    assetClass: 'Ações Nacionais',
    quantity: 200,
    paidPrice: 20.12,
    currentPrice: 17.46,
    dividendYield: 6.5,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      dividendos: true,
      perenidade: true,
      independencia: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-agro3', date: 'BTG 2025-2026', quantity: 200, price: 20.12 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-wizc3',
    ticker: 'WIZC3',
    assetClass: 'Ações Nacionais',
    quantity: 300,
    paidPrice: 8.29,
    currentPrice: 6.36,
    dividendYield: 7.4,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      dividendos: true,
      perenidade: true,
      independencia: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-wizc3', date: 'BTG 2025-2026', quantity: 300, price: 8.29 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-pmll11',
    ticker: 'PMLL11',
    assetClass: 'Fundos Imobiliários',
    quantity: 16,
    paidPrice: 102.09,
    currentPrice: 100.40,
    dividendYield: 9.8,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      multiAtivo: true,
      vacancia: true,
      dyConsistente: true,
      liquidezFii: true,
      localizacao: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-pmll11', date: 'BTG 2026', quantity: 16, price: 102.09 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-unip6',
    ticker: 'UNIP6',
    assetClass: 'Ações Nacionais',
    quantity: 28,
    paidPrice: 60.14,
    currentPrice: 51.70,
    dividendYield: 6.0,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      dividendos: true,
      tempoMercado: true,
      perenidade: true,
      independencia: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-unip6', date: 'BTG 2026', quantity: 28, price: 60.14 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-itsa4',
    ticker: 'ITSA4',
    assetClass: 'Ações Nacionais',
    quantity: 102,
    paidPrice: 11.71,
    currentPrice: 14.09,
    dividendYield: 8.2,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      roe: true,
      cagr: true,
      dividendos: true,
      tempoMercado: true,
      perenidade: true,
      tamanho: true,
      governanca: true,
      independencia: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-itsa4', date: 'BTG 2025-2026', quantity: 102, price: 11.71 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-hapv3',
    ticker: 'HAPV3',
    assetClass: 'Ações Nacionais',
    quantity: 148,
    paidPrice: 8.89,
    currentPrice: 7.15,
    dividendYield: 0,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      perenidade: true,
      independencia: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-hapv3', date: 'BTG 2025-2026', quantity: 148, price: 8.89 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-blau3',
    ticker: 'BLAU3',
    assetClass: 'Ações Nacionais',
    quantity: 100,
    paidPrice: 9.56,
    currentPrice: 9.86,
    dividendYield: 3.2,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      roe: true,
      cagr: true,
      dividendos: true,
      tecnologia: true,
      tempoMercado: true,
      vantagens: false,
      perenidade: true,
      tamanho: false,
      governanca: true,
      independencia: true,
      endividamento: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-blau3', date: 'BTG 2026', quantity: 100, price: 9.56 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-petr3',
    ticker: 'PETR3',
    assetClass: 'Ações Nacionais',
    quantity: 6,
    paidPrice: 33.55,
    currentPrice: 47.36,
    dividendYield: 13.5,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: '30/11 BTG',
    criteriaAnswers: {
      roe: true,
      cagr: true,
      dividendos: true,
      tecnologia: true,
      tempoMercado: true,
      vantagens: true,
      perenidade: true,
      tamanho: true,
      governanca: false,
      independencia: false,
      endividamento: true
    },
    manualTargetPct: null,
    purchases: [{ id: 'p-btg-petr3', date: 'BTG 2025-2026', quantity: 6, price: 33.55 }],
    sales: [],
    provisionedDividends: [],
    receivedProvisionKeys: []
  },
  {
    id: 'ast-btg-tupy3',
    ticker: 'TUPY3',
    assetClass: 'Ações Nacionais',
    quantity: 0,
    paidPrice: 0,
    currentPrice: 0,
    dividendYield: 0,
    lastDividendPerShare: 0,
    dividendsReceived: 0,
    lastSync: 'Encerrada BTG',
    criteriaAnswers: {},
    manualTargetPct: null,
    purchases: [],
    sales: [
      {
        id: 's-btg-tupy3',
        date: '2026 (BTG +41,88%)',
        quantity: 1,
        sellPrice: 1144.05,
        avgCost: 0,
        realizedProfit: 1144.05
      }
    ],
    provisionedDividends: [],
    receivedProvisionKeys: []
  }
];

const INITIAL_GOALS = [
  {
    id: 'goal-1',
    title: 'Reserva de Emergência',
    targetAmount: 15000.00,
    savedAmount: 8500.00,
    deadline: 'Dez/2026',
    color: '#00A933'
  },
  {
    id: 'goal-2',
    title: 'Projeto Glock / Equipamentos',
    targetAmount: 8000.00,
    savedAmount: 6625.00,
    deadline: '2026',
    color: '#4E102D'
  }
];

const INITIAL_LOANS = [
  { id: 'ln-0', date: 'Jan/2026', person: 'Acerto', description: 'Empréstimo s/ juros (ref. Jan)', amount: 700.00, direction: 'in' },
  { id: 'ln-1', date: '03/03/2026', person: 'Mãe', description: 'Empréstimo Mãe recebido', amount: 2000.00, direction: 'in' },
  { id: 'ln-2', date: '20/03/2026', person: 'Mãe', description: 'Devolução parcial 1 (Mãe)', amount: 1000.00, direction: 'out' },
  { id: 'ln-3', date: '22/03/2026', person: 'Mãe', description: 'Devolução parcial 2 (Mãe)', amount: 1000.00, direction: 'out' },
  { id: 'ln-4', date: '30/03/2026', person: 'Mãe', description: 'Novo empréstimo Mãe', amount: 1000.00, direction: 'in' },
  { id: 'ln-5', date: '01/04/2026', person: 'Mãe', description: 'Devolução quitação (Mãe)', amount: 1000.00, direction: 'out' }
];

const INITIAL_BUDGET_TARGETS = {
  'Custos Fixos': 30,
  'Conforto': 10,
  'Metas': 20,
  'Prazeres': 10,
  'Liberdade Financeira': 25,
  'Conhecimento': 5
};

const PRIVACY_MASK = 'R$ •••••';
let PRIVACY_MODE_ENABLED = false;

const formatBRLRaw = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatBRL = (val, opts) => {
  if (PRIVACY_MODE_ENABLED && !(opts && opts.unmasked)) return PRIVACY_MASK;
  return formatBRLRaw(val);
};

const formatCompactBRL = (val, opts) => {
  if (PRIVACY_MODE_ENABLED && !(opts && opts.unmasked)) return PRIVACY_MASK;
  const num = Number(val) || 0;
  if (Math.abs(num) >= 1000) {
    return `R$ ${(num / 1000).toFixed(1).replace('.', ',')}k`;
  }
  return `R$ ${num.toFixed(0)}`;
};
