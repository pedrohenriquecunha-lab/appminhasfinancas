// ========================================================================
// CONTROLADORES REACT (HOOKS PUROS SEM JSX): APP E PATRIMÔNIO
// Compatível com file://, GitHub Pages, PWA e APK offline
// ========================================================================
function useAppController() {
  const { useState, useEffect, useMemo, useRef } = React;
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('financas_theme') || 'light';
    } catch (e) {
      return 'light';
    }
  });

  useEffect(() => {
    try { localStorage.setItem('financas_theme', theme); } catch (e) {}
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      const targetColor = theme === 'dark' ? '#020617' : '#FFFFF2';
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        m.setAttribute('content', targetColor);
      });
    } catch (e) {}
  }, [theme]);

  // Migração única automática das planilhas 2024 e 2025 (preservando 100% dos lançamentos de 2026+)
  const shouldApplyOds2425Import = (() => {
    try {
      if (localStorage.getItem('financas_ods_24_25_ver') !== ODS_24_25_MIGRATION_VER) {
        localStorage.setItem('financas_ods_24_25_ver', ODS_24_25_MIGRATION_VER);
        return true;
      }
    } catch (e) {}
    return false;
  })();

  const shouldFixHistoricalBtgFee = (() => {
    try {
      if (localStorage.getItem('financas_btg_fee_fix_v1') !== '1') {
        localStorage.setItem('financas_btg_fee_fix_v1', '1');
        return true;
      }
    } catch (e) {}
    return false;
  })();

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_2026_tx');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map((t) => {
            const yr = t.year ?? 2026;
            const descLow = String(t.description || '').trim().toLowerCase();
            let pm = t.paymentMethod || inferPaymentMethod(t.description || '');
            if (
              shouldFixHistoricalBtgFee &&
              yr === 2026 &&
              (t.month === 8 || t.month === 10) &&
              (descLow === 'fatura btg' || descLow === 'fatura cart btg') &&
              Number(t.amount) === 20
            ) {
              pm = 'Pix / Débito';
            }
            return {
              ...t,
              year: yr,
              day: t.day ?? null,
              account: normalizeAccount(t.account),
              paymentMethod: pm
            };
          });
          if (shouldApplyOds2425Import) {
            const keptOtherYears = normalized.filter((t) => t.year !== 2024 && t.year !== 2025);
            return [...buildHistoricalTransactions2024_2025(), ...keptOtherYears];
          }
          return normalized;
        }
        return buildInitialTransactions();
      }
    } catch (e) {}
    return buildInitialTransactions();
  });

  // Migração única automática da posição real do Relatório BTG Pactual (30/11/2026) sem apagar lançamentos mensais, metas ou PIN
  const shouldApplyBtgImport = (() => {
    try {
      if (localStorage.getItem('financas_btg_import_ver') !== BTG_REPORT_MIGRATION_VER) {
        localStorage.setItem('financas_btg_import_ver', BTG_REPORT_MIGRATION_VER);
        return true;
      }
    } catch (e) {}
    return false;
  })();

  const [investments, setInvestments] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_2026_inv');
      const parsed = saved ? JSON.parse(saved) : null;
      if (shouldApplyBtgImport) {
        return {
          ...INITIAL_INVESTMENTS,
          milestones: Array.isArray(parsed?.milestones) && parsed.milestones.length > 0 ? parsed.milestones : DEFAULT_WEALTH_MILESTONES,
          disabledClasses: Array.isArray(parsed?.disabledClasses) ? parsed.disabledClasses : DEFAULT_DISABLED_ALLOC_CLASSES
        };
      }
      if (parsed) return parsed;
    } catch (e) {}
    return INITIAL_INVESTMENTS;
  });

  const [assets, setAssets] = useState(() => {
    const hydrateAssetWithCache = (rawAsset) => {
      const base = {
        dividendYield: 0,
        lastDividendPerShare: 0,
        dividendsReceived: 0,
        lastSync: null,
        lastSyncTs: 0,
        criteriaAnswers: {},
        manualTargetPct: null,
        purchases: rawAsset.purchases || (rawAsset.quantity > 0 ? [{ id: `p-init-${rawAsset.id}`, date: 'Inicial', quantity: rawAsset.quantity, price: rawAsset.paidPrice }] : []),
        sales: rawAsset.sales || [],
        provisionedDividends: Array.isArray(rawAsset.provisionedDividends) ? rawAsset.provisionedDividends : [],
        receivedProvisionKeys: Array.isArray(rawAsset.receivedProvisionKeys) ? rawAsset.receivedProvisionKeys : [],
        ...rawAsset,
        assetClass: normalizeAllocationClass(rawAsset.assetClass)
      };
      const cleanTk = String(base.ticker || '').trim().toUpperCase().replace(/\.SA$/, '');
      const cached = cleanTk ? B3_QUOTE_CACHE.get(cleanTk) : null;
      if (!shouldApplyBtgImport && cached && cached.data && cached.data.price > 0 && (!base.lastSyncTs || cached.ts > base.lastSyncTs)) {
        return {
          ...base,
          currentPrice: cached.data.price,
          dividendYield:
            cached.data.dividendYield !== null && cached.data.dividendYield > 0
              ? cached.data.dividendYield
              : base.dividendYield,
          lastSync: formatB3CacheTimestamp(cached.ts) || base.lastSync,
          lastSyncTs: cached.ts
        };
      }
      return base;
    };
    if (shouldApplyBtgImport) {
      return INITIAL_ASSETS.map(hydrateAssetWithCache);
    }
    try {
      const saved = localStorage.getItem('financas_2026_assets');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed)
          ? parsed.map(hydrateAssetWithCache)
          : INITIAL_ASSETS.map(hydrateAssetWithCache);
      }
    } catch (e) {}
    return INITIAL_ASSETS.map(hydrateAssetWithCache);
  });

  const [loans, setLoans] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_2026_loans');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_LOANS;
  });

  const [budgetTargets, setBudgetTargets] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_2026_targets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          parsed['Custos Fixos'] === 30 &&
          parsed['Conforto'] === 25 &&
          parsed['Metas'] === 15 &&
          parsed['Prazeres'] === 15 &&
          parsed['Liberdade Financeira'] === 10 &&
          parsed['Conhecimento'] === 5
        ) {
          return INITIAL_BUDGET_TARGETS;
        }
        return parsed;
      }
    } catch (e) {}
    return INITIAL_BUDGET_TARGETS;
  });

  const [goals, setGoals] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_2026_goals');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_GOALS;
  });

  const [customYears, setCustomYears] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_years');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return shouldApplyOds2425Import
            ? Array.from(new Set([2024, 2025, ...parsed.map(Number)])).sort((a, b) => a - b)
            : parsed;
        }
      }
    } catch (e) {}
    return [2024, 2025, 2026, 2027, 2028];
  });

  const [cardSettings, setCardSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_card_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          'Banco do Brasil': { ...DEFAULT_CARD_SETTINGS['Banco do Brasil'], ...(parsed['Banco do Brasil'] || {}) },
          'Mercado Pago': { ...DEFAULT_CARD_SETTINGS['Mercado Pago'], ...(parsed['Mercado Pago'] || {}) },
          'BTG': { ...DEFAULT_CARD_SETTINGS['BTG'], ...(parsed['BTG'] || {}) }
        };
      }
    } catch (e) {}
    return DEFAULT_CARD_SETTINGS;
  });

  const [paidInvoices, setPaidInvoices] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_paid_invoices');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {};
  });

  const [cardFeeOverrides, setCardFeeOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_card_fee_overrides');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {};
  });

  const [fixedIncomeTitles, setFixedIncomeTitles] = useState(() => {
    if (shouldApplyBtgImport) {
      return INITIAL_FIXED_INCOME_TITLES;
    }
    try {
      const saved = localStorage.getItem('financas_2026_fixed_income');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return INITIAL_FIXED_INCOME_TITLES;
  });

  const [rfRates, setRfRates] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_rf_rates');
      if (saved) return { ...DEFAULT_RF_RATES, ...JSON.parse(saved) };
    } catch (e) {}
    return DEFAULT_RF_RATES;
  });

  const [quickTemplates, setQuickTemplates] = useState(() => {
    try {
      const saved = localStorage.getItem('financas_quick_templates');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return INITIAL_QUICK_TEMPLATES;
  });

  const [privacyMode, setPrivacyMode] = useState(() => {
    try {
      return localStorage.getItem('financas_privacy_mode') === '1';
    } catch (e) {
      return false;
    }
  });

  // Sincroniza flag global de privacidade antes de renderizar os valores formatados
  PRIVACY_MODE_ENABLED = privacyMode;

  useEffect(() => { try { localStorage.setItem('financas_2026_tx', JSON.stringify(transactions)); } catch (e) {} }, [transactions]);
  useEffect(() => { try { localStorage.setItem('financas_2026_inv', JSON.stringify(investments)); } catch (e) {} }, [investments]);
  useEffect(() => { try { localStorage.setItem('financas_2026_assets', JSON.stringify(assets)); } catch (e) {} }, [assets]);
  useEffect(() => { try { localStorage.setItem('financas_2026_loans', JSON.stringify(loans)); } catch (e) {} }, [loans]);
  useEffect(() => { try { localStorage.setItem('financas_2026_targets', JSON.stringify(budgetTargets)); } catch (e) {} }, [budgetTargets]);
  useEffect(() => { try { localStorage.setItem('financas_2026_goals', JSON.stringify(goals)); } catch (e) {} }, [goals]);
  useEffect(() => { try { localStorage.setItem('financas_years', JSON.stringify(customYears)); } catch (e) {} }, [customYears]);
  useEffect(() => { try { localStorage.setItem('financas_card_settings', JSON.stringify(cardSettings)); } catch (e) {} }, [cardSettings]);
  useEffect(() => { try { localStorage.setItem('financas_paid_invoices', JSON.stringify(paidInvoices)); } catch (e) {} }, [paidInvoices]);
  useEffect(() => { try { localStorage.setItem('financas_card_fee_overrides', JSON.stringify(cardFeeOverrides)); } catch (e) {} }, [cardFeeOverrides]);
  useEffect(() => { try { localStorage.setItem('financas_2026_fixed_income', JSON.stringify(fixedIncomeTitles)); } catch (e) {} }, [fixedIncomeTitles]);
  useEffect(() => { try { localStorage.setItem('financas_rf_rates', JSON.stringify(rfRates)); } catch (e) {} }, [rfRates]);

  // Auto-atualização diária silenciosa da Selic, CDI, IPCA e Tesouro Direto via Banco Central / BrasilAPI
  useEffect(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (rfRates && rfRates.lastSyncDate === todayIso && rfRates.source) return;
    let cancelled = false;
    fetchLiveFixedIncomeAndTesouroRates()
      .then((res) => {
        if (cancelled || !res || !res.ok) return;
        setRfRates((prev) => ({
          ...prev,
          selicAnnual: res.selicAnnual !== null ? res.selicAnnual : prev.selicAnnual,
          cdiAnnual: res.cdiAnnual !== null ? res.cdiAnnual : prev.cdiAnnual,
          ipcaAnnual: res.ipcaAnnual !== null ? res.ipcaAnnual : prev.ipcaAnnual,
          tesouroQuotes: res.tesouroQuotes.length > 0 ? res.tesouroQuotes : (prev.tesouroQuotes || []),
          source: res.source || prev.source || '',
          lastSync: res.lastSync || prev.lastSync || '',
          lastSyncDate: res.lastSyncDate || todayIso
        }));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { try { localStorage.setItem('financas_quick_templates', JSON.stringify(quickTemplates)); } catch (e) {} }, [quickTemplates]);
  useEffect(() => { try { localStorage.setItem('financas_privacy_mode', privacyMode ? '1' : '0'); } catch (e) {} }, [privacyMode]);

  const [activeTab, setActiveTab] = useState('month');
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(11);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPillarFilter, setSelectedPillarFilter] = useState('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('ALL');
  const [selectedBankFilter, setSelectedBankFilter] = useState('ALL');
  const [onlyInstallments, setOnlyInstallments] = useState(false);
  const [selectedInvoiceCard, setSelectedInvoiceCard] = useState(null);
  const [confirmPayCardModal, setConfirmPayCardModal] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showCardSettingsModal, setShowCardSettingsModal] = useState(false);
  const [showExecutiveModal, setShowExecutiveModal] = useState(false);
  const [pinConfig, setPinConfig] = useState(() => loadPinConfig());
  const [isLocked, setIsLocked] = useState(() => {
    const cfg = loadPinConfig();
    return Boolean(cfg.enabled && cfg.pinHash && cfg.requireOnOpen !== false);
  });
  const [showPinSettingsModal, setShowPinSettingsModal] = useState(false);
  const hiddenAtRef = useRef(null);
  const [showYearAddMenu, setShowYearAddMenu] = useState(false);
  const [pwaInstallPrompt, setPwaInstallPrompt] = useState(null);
  const [swWaitingWorker, setSwWaitingWorker] = useState(null);
  const [swUpdateDismissed, setSwUpdateDismissed] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setPwaInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setPwaInstallPrompt(null);
      triggerToast('App instalado na tela inicial!');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  // Registro do Service Worker + detecção de nova versão do PWA
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const isSecureOrigin =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isSecureOrigin) return;

    let activeRegistration = null;
    let isReloading = false;

    const onControllerChange = () => {
      if (isReloading) return;
      isReloading = true;
      window.location.reload();
    };

    const bindRegistration = (reg) => {
      activeRegistration = reg;
      if (reg.waiting && navigator.serviceWorker.controller) {
        setSwWaitingWorker(reg.waiting);
        setSwUpdateDismissed(false);
      }
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setSwWaitingWorker(newWorker);
            setSwUpdateDismissed(false);
          }
        });
      });
    };

    const registerSw = () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then(bindRegistration)
        .catch(() => {});
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }

    const onFocusCheckUpdate = () => {
      if (!document.hidden && activeRegistration) {
        activeRegistration.update().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onFocusCheckUpdate);

    return () => {
      window.removeEventListener('load', registerSw);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onFocusCheckUpdate);
    };
  }, []);

  const handleApplySwUpdate = () => {
    if (!swWaitingWorker) {
      window.location.reload();
      return;
    }
    try {
      swWaitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } catch (e) {
      window.location.reload();
    }
  };

  const handleInstallPwa = async () => {
    if (!pwaInstallPrompt) return;
    try {
      pwaInstallPrompt.prompt();
      const choice = await pwaInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        setPwaInstallPrompt(null);
      }
    } catch (e) {}
  };

  useEffect(() => {
    savePinConfig(pinConfig);
  }, [pinConfig]);

  // Bloqueio automático ao minimizar/sair do app por mais de 15 segundos
  useEffect(() => {
    if (!pinConfig.enabled || !pinConfig.autoLockOnHide) return;
    const onVisibilityChange = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
      } else if (hiddenAtRef.current) {
        const awayMs = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (awayMs >= 15000) {
          setIsLocked(true);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [pinConfig.enabled, pinConfig.autoLockOnHide]);

  const handleQuickLock = () => {
    if (pinConfig.enabled && pinConfig.pinHash) {
      setShowAddModal(false);
      setShowBudgetModal(false);
      setShowCardSettingsModal(false);
      setShowExecutiveModal(false);
      setShowPinSettingsModal(false);
      setIsLocked(true);
    } else {
      setShowPinSettingsModal(true);
    }
  };
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  const requestConfirm = (config) => {
    setConfirmDialog({
      title: 'Confirmar ação',
      message: 'Tem certeza que deseja continuar?',
      detail: '',
      confirmLabel: 'Confirmar',
      cancelLabel: 'Cancelar',
      tone: 'danger',
      ...config
    });
  };

  const triggerToast = (message, type = 'success') => {
    const safeMsg = typeof message === 'string' ? message : String(message ?? '');
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message: safeMsg, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3800);
  };

  const availableYears = useMemo(() => {
    const set = new Set(customYears.map(Number));
    transactions.forEach((t) => { if (t.year) set.add(Number(t.year)); });
    if (set.size === 0) set.add(2026);
    return Array.from(set).sort((a, b) => a - b);
  }, [customYears, transactions]);

  const handleAddPrevYear = () => {
    const prevYear = Math.min(...availableYears) - 1;
    setCustomYears((prev) => Array.from(new Set([prevYear, ...prev])));
    setSelectedYear(prevYear);
    triggerToast(`Ano anterior (${prevYear}) adicionado!`);
  };

  const handleAddNextYear = () => {
    const nextYear = Math.max(...availableYears) + 1;
    setCustomYears((prev) => Array.from(new Set([...prev, nextYear])));
    setSelectedYear(nextYear);
    triggerToast(`Ano ${nextYear} adicionado!`);
  };

  const handleRemoveYear = (yearToRemove) => {
    if (availableYears.length <= 1) {
      triggerToast('É necessário manter pelo menos 1 ano cadastrado.', 'error');
      return;
    }
    const txCount = transactions.filter((t) => (t.year ?? 2026) === yearToRemove).length;
    requestConfirm({
      title: `Remover o ano ${yearToRemove}?`,
      message: 'Esta ação remove o ano e todos os lançamentos vinculados a ele permanentemente.',
      detail: `${txCount} lançamento(s) registrados em ${yearToRemove} serão apagados.`,
      confirmLabel: `Sim, remover ${yearToRemove}`,
      tone: 'danger',
      onConfirm: () => {
        const remaining = availableYears.filter((y) => y !== yearToRemove);
        setCustomYears(remaining);
        setTransactions((prev) => prev.filter((t) => (t.year ?? 2026) !== yearToRemove));
        if (selectedYear === yearToRemove) {
          setSelectedYear(remaining[remaining.length - 1]);
        }
        triggerToast(`Ano ${yearToRemove} removido.`, 'info');
      }
    });
  };

  // Cálculos mensais (inclui mensalidade de cartão caso não seja isento)
  const monthTransactions = useMemo(() => {
    return transactions
      .filter((t) => (t.year ?? 2026) === selectedYear && t.month === selectedMonth)
      .slice()
      .sort((a, b) => (Number(b.day) || 0) - (Number(a.day) || 0));
  }, [transactions, selectedYear, selectedMonth]);

  const monthSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byPillar = {};
    EXPENSE_PILLARS.forEach((p) => (byPillar[p.id] = 0));

    const cards = {
      'Banco do Brasil': {
        id: 'Banco do Brasil',
        short: 'BB',
        dueThisMonthCredit: 0,
        dueCount: 0,
        purchasedCredit: 0,
        pix: 0,
        dueDay: cardSettings['Banco do Brasil']?.dueDay || 5,
        closingDay: cardSettings['Banco do Brasil']?.closingDay || 20,
        hasAnnualFee: Boolean(cardSettings['Banco do Brasil']?.hasAnnualFee),
        monthlyFee: Number(cardSettings['Banco do Brasil']?.monthlyFee) || 0
      },
      'Mercado Pago': {
        id: 'Mercado Pago',
        short: 'MP',
        dueThisMonthCredit: 0,
        dueCount: 0,
        purchasedCredit: 0,
        pix: 0,
        dueDay: cardSettings['Mercado Pago']?.dueDay || 25,
        closingDay: cardSettings['Mercado Pago']?.closingDay || 15,
        hasAnnualFee: Boolean(cardSettings['Mercado Pago']?.hasAnnualFee),
        monthlyFee: Number(cardSettings['Mercado Pago']?.monthlyFee) || 0
      },
      'BTG': {
        id: 'BTG',
        short: 'BTG',
        dueThisMonthCredit: 0,
        dueCount: 0,
        purchasedCredit: 0,
        pix: 0,
        dueDay: cardSettings['BTG']?.dueDay || 10,
        closingDay: cardSettings['BTG']?.closingDay || 22,
        hasAnnualFee: Boolean(cardSettings['BTG']?.hasAnnualFee),
        monthlyFee: Number(cardSettings['BTG']?.monthlyFee) || 0
      }
    };

    let totalCardFees = 0;
    Object.values(cards).forEach((c) => {
      const feeKey = `${selectedYear}-${selectedMonth}-${c.id}`;
      const hasOverride = Object.prototype.hasOwnProperty.call(cardFeeOverrides || {}, feeKey);
      const effFee = getEffectiveCardMonthlyFee(selectedYear, selectedMonth, c.id, cardSettings, cardFeeOverrides);
      c.effectiveMonthlyFee = effFee;
      c.hasMonthlyFeeOverride = hasOverride;
      if (effFee > 0) {
        c.dueThisMonthCredit += effFee;
        c.dueCount += 1;
        totalCardFees += effFee;
      }
    });

    monthTransactions.forEach((t) => {
      if (t.type === 'income') {
        income += t.amount;
      } else {
        expense += t.amount;
        byPillar[t.category] = (byPillar[t.category] || 0) + t.amount;
        const acc = normalizeAccount(t.account);
        if (cards[acc]) {
          const method = t.paymentMethod || inferPaymentMethod(t.description || '');
          if (method === 'Crédito') {
            cards[acc].purchasedCredit += t.amount;
          } else {
            cards[acc].pix += t.amount;
          }
        }
      }
    });

    expense += totalCardFees;
    byPillar['Custos Fixos'] = (byPillar['Custos Fixos'] || 0) + totalCardFees;

    transactions.forEach((t) => {
      if (t.type !== 'expense') return;
      const acc = normalizeAccount(t.account);
      if (!cards[acc]) return;
      const method = t.paymentMethod || inferPaymentMethod(t.description || '');
      if (method !== 'Crédito') return;

      const cycle = getBillingCycleInfo(t.year ?? 2026, t.month, t.day, acc, cardSettings);
      if (cycle.payYear === selectedYear && cycle.payMonth === selectedMonth) {
        cards[acc].dueThisMonthCredit += t.amount;
        cards[acc].dueCount += 1;
      }
    });

    const balance = income - expense;
    const savingsRate = income > 0 ? (balance / income) * 100 : 0;
    const cardList = Object.values(cards).map((c) => {
      const invKey = `${selectedYear}-${selectedMonth}-${c.id}`;
      const paidInfo = paidInvoices[invKey] || null;
      return {
        ...c,
        invoiceKey: invKey,
        isPaid: Boolean(paidInfo),
        paidInfo
      };
    });
    const totalDueThisMonth = cardList.reduce((acc, c) => acc + c.dueThisMonthCredit, 0);
    const totalOpenThisMonth = cardList.reduce((acc, c) => acc + (c.isPaid ? 0 : c.dueThisMonthCredit), 0);
    const totalPurchasedThisMonth = cardList.reduce((acc, c) => acc + c.purchasedCredit, 0);
    return {
      income,
      expense,
      balance,
      savingsRate,
      byPillar,
      cardList,
      totalDueThisMonth,
      totalOpenThisMonth,
      totalPurchasedThisMonth,
      totalCardFees
    };
  }, [monthTransactions, transactions, selectedYear, selectedMonth, cardSettings, cardFeeOverrides, paidInvoices]);

  const filteredMonthTransactions = useMemo(() => {
    if (selectedInvoiceCard) {
      const invoiceItems = transactions
        .filter((t) => {
          if (t.type !== 'expense') return false;
          const acc = normalizeAccount(t.account);
          if (acc !== selectedInvoiceCard) return false;
          const method = t.paymentMethod || inferPaymentMethod(t.description || '');
          if (method !== 'Crédito') return false;
          const cycle = getBillingCycleInfo(t.year ?? 2026, t.month, t.day, acc, cardSettings);
          return cycle.payYear === selectedYear && cycle.payMonth === selectedMonth;
        })
        .slice()
        .sort((a, b) => {
          const aKey = (a.year ?? 2026) * 400 + a.month * 32 + (Number(a.day) || 0);
          const bKey = (b.year ?? 2026) * 400 + b.month * 32 + (Number(b.day) || 0);
          return bKey - aKey;
        });

      const cfg = cardSettings?.[selectedInvoiceCard];
      const effFee = getEffectiveCardMonthlyFee(selectedYear, selectedMonth, selectedInvoiceCard, cardSettings, cardFeeOverrides);
      if (effFee > 0) {
        invoiceItems.unshift({
          id: `fee-${selectedYear}-${selectedMonth}-${selectedInvoiceCard}`,
          year: selectedYear,
          month: selectedMonth,
          day: cfg?.dueDay || 5,
          type: 'expense',
          category: 'Custos Fixos',
          description: `Mensalidade / Anuidade ${selectedInvoiceCard}`,
          amount: effFee,
          account: selectedInvoiceCard,
          paymentMethod: 'Crédito',
          isVirtualFee: true
        });
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        return invoiceItems.filter(
          (t) => t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
        );
      }
      return invoiceItems;
    }

    return monthTransactions.filter((t) => {
      if (selectedTypeFilter !== 'ALL' && t.type !== selectedTypeFilter) return false;
      if (selectedPillarFilter !== 'ALL' && t.category !== selectedPillarFilter) return false;
      if (selectedBankFilter !== 'ALL' && normalizeAccount(t.account) !== selectedBankFilter) return false;
      if (onlyInstallments && !parseInstallmentMeta(t.description)) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        if (
          !t.description.toLowerCase().includes(q) &&
          !t.category.toLowerCase().includes(q) &&
          !(t.account || '').toLowerCase().includes(q) &&
          !(t.paymentMethod || '').toLowerCase().includes(q)
        ) return false;
      }
      return true;
    });
  }, [monthTransactions, transactions, selectedYear, selectedMonth, selectedInvoiceCard, cardSettings, cardFeeOverrides, selectedTypeFilter, selectedPillarFilter, selectedBankFilter, onlyInstallments, searchQuery]);

  // Resumo de gastos parcelados no mês atual e comprometimento nos meses futuros
  const installmentSummary = useMemo(() => {
    const currentYm = selectedYear * 12 + selectedMonth;
    let monthInstallmentCount = 0;
    let monthInstallmentTotal = 0;
    let futureCount = 0;
    let futureTotal = 0;
    const futureMap = new Map();

    transactions.forEach((t) => {
      if (t.type !== 'expense') return;
      const meta = parseInstallmentMeta(t.description);
      if (!meta) return;
      const y = t.year ?? 2026;
      const m = Number(t.month) || 0;
      const ym = y * 12 + m;
      const amt = Number(t.amount) || 0;

      if (ym === currentYm) {
        monthInstallmentCount += 1;
        monthInstallmentTotal += amt;
      } else if (ym > currentYm) {
        futureCount += 1;
        futureTotal += amt;
        const key = `${y}-${String(m).padStart(2, '0')}`;
        const cur = futureMap.get(key) || { year: y, month: m, label: `${SHORT_MONTHS[m]}/${String(y).slice(-2)}`, count: 0, total: 0 };
        cur.count += 1;
        cur.total += amt;
        futureMap.set(key, cur);
      }
    });

    const futureByMonth = Array.from(futureMap.values()).sort(
      (a, b) => a.year * 12 + a.month - (b.year * 12 + b.month)
    );

    return {
      monthInstallmentCount,
      monthInstallmentTotal,
      futureCount,
      futureTotal,
      futureByMonth
    };
  }, [transactions, selectedYear, selectedMonth]);

  // Cálculos anuais (inclui mensalidade recorrente dos cartões com suporte a isenção/ajuste por mês)
  const annualData = useMemo(() => {
    const cardIds = Object.keys(cardSettings || DEFAULT_CARD_SETTINGS);

    const monthly = MONTHS.map((name, idx) => {
      const monthFeeTotal = cardIds.reduce(
        (acc, cid) => acc + getEffectiveCardMonthlyFee(selectedYear, idx, cid, cardSettings, cardFeeOverrides),
        0
      );
      const mTxs = transactions.filter((t) => (t.year ?? 2026) === selectedYear && t.month === idx);
      let income = 0;
      let expense = monthFeeTotal;
      const pillars = {};
      EXPENSE_PILLARS.forEach((p) => (pillars[p.id] = 0));
      pillars['Custos Fixos'] = monthFeeTotal;

      mTxs.forEach((t) => {
        if (t.type === 'income') income += t.amount;
        else {
          expense += t.amount;
          pillars[t.category] = (pillars[t.category] || 0) + t.amount;
        }
      });

      return {
        monthIndex: idx,
        name,
        short: SHORT_MONTHS[idx],
        income: Number(income.toFixed(2)),
        expense: Number(expense.toFixed(2)),
        balance: Number((income - expense).toFixed(2)),
        ...pillars
      };
    });

    const totalIncome = monthly.reduce((acc, m) => acc + m.income, 0);
    const totalExpense = monthly.reduce((acc, m) => acc + m.expense, 0);
    const totalBalance = totalIncome - totalExpense;

    const activeExpenseMonths = Math.max(1, monthly.filter((m) => m.expense > 0).length);
    const pillarTotals = EXPENSE_PILLARS.map((p) => {
      const sum = monthly.reduce((acc, m) => acc + (m[p.id] || 0), 0);
      let peakMonth = null;
      let peakValue = 0;
      monthly.forEach((m) => {
        const v = Number(m[p.id]) || 0;
        if (v > peakValue) {
          peakValue = v;
          peakMonth = m.short;
        }
      });
      const avgActive = sum / activeExpenseMonths;
      return {
        ...p,
        total: sum,
        avg: sum / 12,
        avgActive,
        peakMonth,
        peakValue,
        isSpiky: avgActive > 0 && peakValue >= avgActive * 1.5 && peakValue > 50,
        share: totalExpense > 0 ? (sum / totalExpense) * 100 : 0
      };
    });

    return {
      year: selectedYear,
      monthly,
      activeExpenseMonths,
      totalIncome,
      totalExpense,
      totalBalance,
      avgIncome: totalIncome / 12,
      avgExpense: totalExpense / 12,
      avgBalance: totalBalance / 12,
      pillarTotals
    };
  }, [transactions, selectedYear, cardSettings, cardFeeOverrides]);

  // Consolidado multi-anos
  const multiYearSummary = useMemo(() => {
    const cardIds = Object.keys(cardSettings || DEFAULT_CARD_SETTINGS);

    const byYear = availableYears.map((yr) => {
      let yearlyCardFeeTotal = 0;
      for (let mIdx = 0; mIdx < 12; mIdx++) {
        cardIds.forEach((cid) => {
          yearlyCardFeeTotal += getEffectiveCardMonthlyFee(yr, mIdx, cid, cardSettings, cardFeeOverrides);
        });
      }
      const yrTxs = transactions.filter((t) => (t.year ?? 2026) === yr);
      let income = 0;
      let expense = yearlyCardFeeTotal;
      const pillars = {};
      EXPENSE_PILLARS.forEach((p) => (pillars[p.id] = 0));
      pillars['Custos Fixos'] = yearlyCardFeeTotal;

      yrTxs.forEach((t) => {
        if (t.type === 'income') income += t.amount;
        else {
          expense += t.amount;
          pillars[t.category] = (pillars[t.category] || 0) + t.amount;
        }
      });

      const balance = income - expense;
      const savingsRate = income > 0 ? (balance / income) * 100 : 0;
      return {
        year: yr,
        yearLabel: String(yr),
        txCount: yrTxs.length,
        income: Number(income.toFixed(2)),
        expense: Number(expense.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        savingsRate,
        ...pillars
      };
    });

    const grandIncome = byYear.reduce((acc, y) => acc + y.income, 0);
    const grandExpense = byYear.reduce((acc, y) => acc + y.expense, 0);
    const grandBalance = grandIncome - grandExpense;

    const allPillars = EXPENSE_PILLARS.map((p) => {
      const total = byYear.reduce((acc, y) => acc + (y[p.id] || 0), 0);
      return { ...p, total, share: grandExpense > 0 ? (total / grandExpense) * 100 : 0 };
    });

    return { byYear, grandIncome, grandExpense, grandBalance, allPillars };
  }, [transactions, availableYears, cardSettings, cardFeeOverrides]);

  // Salvar transação (suporta parcelamento cruzando anos)
  const handleSaveTransaction = (payload) => {
    if (editingTx && editingTx.id) {
      setTransactions((prev) => prev.map((t) => (t.id === editingTx.id ? { ...t, ...payload } : t)));
      triggerToast('Lançamento atualizado!');
      setEditingTx(null);
      setShowAddModal(false);
      return;
    }
    if (editingTx) setEditingTx(null);

    const { installments = 1, repeatUntilDec = false, ...base } = payload;
    const baseYear = Number(base.year ?? selectedYear);
    const newItems = [];
    const baseId = Date.now();
    const yearsToEnsure = new Set([baseYear]);

    if (repeatUntilDec) {
      for (let m = base.month; m < 12; m++) {
        newItems.push({ ...base, year: baseYear, id: `tx-${baseId}-${baseYear}-${m}`, month: m });
      }
      triggerToast(`Lançado de ${MONTHS[base.month]} até Dezembro/${baseYear}!`);
    } else if (installments > 1) {
      for (let i = 0; i < installments; i++) {
        const totalOffset = base.month + i;
        const targetYear = baseYear + Math.floor(totalOffset / 12);
        const targetMonth = totalOffset % 12;
        yearsToEnsure.add(targetYear);
        newItems.push({
          ...base,
          year: targetYear,
          id: `tx-${baseId}-${i}`,
          month: targetMonth,
          description: `${base.description} (${i + 1}/${installments})`
        });
      }
      triggerToast(`${installments} parcelas lançadas automaticamente!`);
    } else {
      newItems.push({ ...base, year: baseYear, id: `tx-${baseId}` });
      triggerToast(`Lançamento adicionado em ${MONTHS[base.month]}/${baseYear}!`);
    }

    setCustomYears((prev) => Array.from(new Set([...prev, ...yearsToEnsure])));
    setTransactions((prev) => [...newItems, ...prev]);
    setShowAddModal(false);
  };

  const handleDeleteTransaction = (id) => {
    const targetTx = transactions.find((t) => t.id === id);
    if (!targetTx) return;
    const sign = targetTx.type === 'income' ? '+' : '-';
    requestConfirm({
      title: 'Excluir lançamento?',
      message: 'Tem certeza que deseja apagar esta movimentação?',
      detail: `${targetTx.description} • ${targetTx.category} (${sign} ${formatBRL(targetTx.amount)})`,
      confirmLabel: 'Sim, excluir',
      tone: 'danger',
      onConfirm: () => {
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        triggerToast('Lançamento removido.', 'info');
      }
    });
  };

  const handleCloneFixedCosts = () => {
    let prevYear = selectedYear;
    let prevMonth = selectedMonth - 1;
    if (prevMonth < 0) {
      prevMonth = 11;
      prevYear = selectedYear - 1;
    }

    let prevFixed = transactions.filter(
      (t) => (t.year ?? 2026) === prevYear && t.month === prevMonth && t.type === 'expense' && t.category === 'Custos Fixos'
    );

    let sourceLabel = `${MONTHS[prevMonth]}/${prevYear}`;
    if (prevFixed.length === 0) {
      const fallbackTxs = transactions.filter((t) => t.type === 'expense' && t.category === 'Custos Fixos');
      if (fallbackTxs.length > 0) {
        const sorted = [...fallbackTxs].sort((a, b) => (b.year ?? 2026) * 12 + b.month - ((a.year ?? 2026) * 12 + a.month));
        const latestYr = sorted[0].year ?? 2026;
        const latestMo = sorted[0].month;
        prevFixed = fallbackTxs.filter((t) => (t.year ?? 2026) === latestYr && t.month === latestMo);
        sourceLabel = `${MONTHS[latestMo]}/${latestYr}`;
      }
    }

    const coreKeywords = ['casa', 'internet', 'claro', 'cota app', 'seguro', 'estacio'];
    let candidates = prevFixed.filter((t) => coreKeywords.some((kw) => t.description.toLowerCase().includes(kw)));
    if (candidates.length === 0) candidates = prevFixed;

    if (candidates.length === 0) {
      triggerToast('Nenhum custo fixo encontrado para replicar.', 'info');
      return;
    }

    const existingDescs = new Set(
      monthTransactions.filter((t) => t.category === 'Custos Fixos').map((t) => t.description.toLowerCase().trim())
    );

    const toAdd = candidates
      .filter((c) => !existingDescs.has(c.description.toLowerCase().trim()))
      .map((c, i) => ({
        ...c,
        id: `tx-clone-${Date.now()}-${i}`,
        year: selectedYear,
        month: selectedMonth
      }));

    if (toAdd.length === 0) {
      triggerToast('Os custos fixos base já estão lançados neste mês!', 'info');
      return;
    }

    const totalCloneValue = toAdd.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
    const namesPreview = toAdd.slice(0, 4).map((i) => i.description).join(', ') + (toAdd.length > 4 ? ` +${toAdd.length - 4}` : '');
    requestConfirm({
      title: `Clonar ${toAdd.length} custo(s) fixo(s)?`,
      message: `Os custos fixos de ${sourceLabel} serão adicionados em ${MONTHS[selectedMonth]}/${selectedYear}.`,
      detail: `${namesPreview} • Total: ${formatBRL(totalCloneValue)}`,
      confirmLabel: 'Sim, clonar fixos',
      tone: 'warning',
      onConfirm: () => {
        setTransactions((prev) => [...toAdd, ...prev]);
        triggerToast(`${toAdd.length} custos fixos replicados de ${sourceLabel}!`);
      }
    });
  };

  const buildBackupJsonString = () => {
    const data = {
      version: '1.8',
      exportedAt: new Date().toISOString(),
      transactions,
      investments,
      assets,
      fixedIncomeTitles,
      rfRates,
      loans,
      goals,
      budgetTargets,
      cardSettings,
      cardFeeOverrides,
      paidInvoices,
      quickTemplates,
      customYears: availableYears,
      brapiToken: getSavedBrapiToken()
    };
    return JSON.stringify(data, null, 2);
  };

  const handleExportJSON = async (options = {}) => {
    try {
      const dateTag = new Date().toISOString().slice(0, 10);
      const filename = `financas-backup-${dateTag}.json`;
      const jsonContent = buildBackupJsonString();
      const preferNativeShare = Boolean(options?.preferShare);

      const res = await exportOrShareFile({
        content: jsonContent,
        filename,
        mimeType: 'application/json',
        title: `Backup Finanças ${dateTag}`,
        text: 'Backup completo do app Finanças Pessoal (JSON).',
        preferNativeShare
      });

      if (res.method === 'share') {
        triggerToast(res.sharedAsText ? 'Backup compartilhado como texto!' : 'Backup enviado com sucesso!');
      } else if (res.method === 'download') {
        triggerToast(options?.preferShare ? 'Backup baixado no aparelho (.json)!' : 'Backup JSON baixado!');
      } else if (res.method === 'clipboard') {
        triggerToast('Backup JSON copiado para a área de transferência! Cole no WhatsApp, Drive ou Notas.', 'info');
      } else if (res.method === 'failed') {
        triggerToast('Use o botão "Copiar / Colar Backup" abaixo para salvar neste aparelho.', 'error');
      }
    } catch (err) {
      triggerToast('Erro ao gerar o Backup JSON. Tente "Copiar / Colar Backup".', 'error');
    }
  };

  const handleExportCSV = async (options = {}) => {
    try {
      const header = ['Ano', 'Mês', 'Dia', 'Tipo', 'Pilar/Categoria', 'Descrição', 'Banco', 'Meio', 'Valor'];
      const rows = (transactions || []).map((t) => [
        t.year ?? 2026,
        MONTHS[t.month] || '',
        t.day ? String(t.day).padStart(2, '0') : '',
        t.type === 'income' ? 'Receita' : 'Despesa',
        t.category || '',
        `"${String(t.description || '').replace(/"/g, '""')}"`,
        normalizeAccount(t.account),
        t.paymentMethod || inferPaymentMethod(t.description || ''),
        (Number(t.amount) || 0).toFixed(2).replace('.', ',')
      ]);

      const assetSection = [
        '',
        'CARTEIRA B3 & ATIVOS',
        ['Ticker', 'Classe', 'Quantidade', 'Preço Médio (R$)', 'Cotação Atual (R$)', 'DY 12m (%)', 'Proventos Est./Ano (R$)', 'Total Investido (R$)', 'Posição Atual (R$)', 'Lucro Realizado Vendas (R$)'].join(';'),
        ...(assets || []).map((a) => {
          const qty = Number(a.quantity) || 0;
          const paid = Number(a.paidPrice) || 0;
          const curr = Number(a.currentPrice) || 0;
          const dy = Number(a.dividendYield) || 0;
          const totalPaid = qty * paid;
          const totalCurr = qty * curr;
          const annualDiv = totalCurr * (dy / 100);
          const realizedProfit = (a.sales || []).reduce((acc, s) => acc + (Number(s.realizedProfit) || 0), 0);
          return [
            a.ticker || '',
            a.assetClass || '',
            String(qty).replace('.', ','),
            paid.toFixed(2).replace('.', ','),
            curr.toFixed(2).replace('.', ','),
            dy.toFixed(2).replace('.', ','),
            annualDiv.toFixed(2).replace('.', ','),
            totalPaid.toFixed(2).replace('.', ','),
            totalCurr.toFixed(2).replace('.', ','),
            realizedProfit.toFixed(2).replace('.', ',')
          ].join(';');
        })
      ];

      const rfSection = [
        '',
        'TESOURO DIRETO & RENDA FIXA',
        ['Título', 'Categoria', 'Instituição', 'Taxa Contratada', 'Aplicação', 'Vencimento', 'Valor Aplicado (R$)', 'Valor Atual Est. (R$)', 'Valor Líquido Est. (R$)', 'Projeção Venc. (R$)'].join(';'),
        ...(fixedIncomeTitles || []).map((t) => {
          const ev = evaluateFixedIncomeTitle(t, rfRates);
          return [
            `"${String(t.name || '').replace(/"/g, '""')}"`,
            t.category || '',
            t.institution || 'Outros',
            formatFixedIncomeRate(t),
            formatIsoDateBR(t.startDate),
            formatIsoDateBR(t.maturityDate),
            (Number(ev.invested) || 0).toFixed(2).replace('.', ','),
            (Number(ev.currentValue) || 0).toFixed(2).replace('.', ','),
            (Number(ev.netValue) || 0).toFixed(2).replace('.', ','),
            (Number(ev.projectedMaturityGross) || 0).toFixed(2).replace('.', ',')
          ].join(';');
        })
      ];

      const dateTag = new Date().toISOString().slice(0, 10);
      const filename = `financas-libreoffice-${dateTag}.csv`;
      const csvContent = '\uFEFF' + [header.join(';'), ...rows.map((r) => r.join(';')), ...assetSection, ...rfSection].join('\n');
      const preferNativeShare = Boolean(options?.preferShare);

      const res = await exportOrShareFile({
        content: csvContent,
        filename,
        mimeType: 'text/csv;charset=utf-8;',
        title: `Planilha Finanças ${dateTag} (CSV)`,
        text: 'Exportação CSV compatível com LibreOffice / Excel.',
        preferNativeShare
      });

      if (res.method === 'share') {
        triggerToast('Planilha CSV compartilhada!');
      } else if (res.method === 'download') {
        triggerToast('CSV compatível com LibreOffice exportado!');
      } else if (res.method === 'clipboard') {
        triggerToast('CSV copiado para a área de transferência!', 'info');
      } else if (res.method === 'failed') {
        triggerToast('Não foi possível exportar o arquivo CSV neste aparelho.', 'error');
      }
    } catch (err) {
      triggerToast('Erro ao gerar o CSV.', 'error');
    }
  };

  const handleImportJsonText = (rawText, fileName = 'backup.json') => {
    try {
      const cleaned = String(rawText || '').trim();
      if (!cleaned) {
        triggerToast('Cole ou selecione um backup JSON válido.', 'error');
        return false;
      }
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed.transactions)) {
        const txCount = parsed.transactions.length;
        const assetCount = Array.isArray(parsed.assets) ? parsed.assets.length : 0;
        const rfCount = Array.isArray(parsed.fixedIncomeTitles) ? parsed.fixedIncomeTitles.length : 0;
        const goalCount = Array.isArray(parsed.goals) ? parsed.goals.length : 0;
        const loanCount = Array.isArray(parsed.loans) ? parsed.loans.length : 0;

        const fmtDelta = (incoming, current) => {
          const diff = incoming - current;
          if (diff === 0) return 'igual ao atual';
          return diff > 0 ? `+${diff} vs atual (${current})` : `${diff} vs atual (${current})`;
        };

        let backupDateLabel = 'Data não informada no arquivo';
        let isOlderWarning = false;
        if (parsed.exportedAt) {
          const d = new Date(parsed.exportedAt);
          if (!Number.isNaN(d.getTime())) {
            const datePart = d.toLocaleDateString('pt-BR');
            const timePart = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const ageMs = Date.now() - d.getTime();
            const ageHours = Math.floor(ageMs / 3600000);
            const ageDays = Math.floor(ageMs / 86400000);
            let rel = '';
            if (ageMs < 60000) rel = 'agora';
            else if (ageHours < 1) rel = `há ${Math.max(1, Math.floor(ageMs / 60000))} min`;
            else if (ageDays < 1) rel = `há ${ageHours}h`;
            else rel = `há ${ageDays} dia(s)`;
            backupDateLabel = `${datePart} às ${timePart} (${rel})`;
            if (ageDays >= 1 || txCount < transactions.length) {
              isOlderWarning = true;
            }
          }
        }

        const diffLines = [
          `Origem: ${fileName}${parsed.version ? ` (v${parsed.version})` : ''}`,
          `Data do backup: ${backupDateLabel}`,
          `• Lançamentos: ${txCount} (${fmtDelta(txCount, transactions.length)})`,
          `• Ativos B3: ${assetCount} (${fmtDelta(assetCount, assets.length)})`,
          `• Títulos RF: ${rfCount} (${fmtDelta(rfCount, fixedIncomeTitles.length)})`,
          `• Metas: ${goalCount} (${fmtDelta(goalCount, goals.length)}) • Acertos: ${loanCount}`
        ].join('\n');

        requestConfirm({
          title: 'Restaurar backup JSON?',
          message: isOlderWarning
            ? 'Atenção: confira a data e a diferença abaixo — este backup pode ser mais antigo ou ter menos registros que os dados atuais do celular.'
            : 'Todos os seus dados atuais no aplicativo serão substituídos pelos dados deste backup.',
          detail: diffLines,
          confirmLabel: 'Sim, restaurar backup',
          tone: isOlderWarning ? 'danger' : 'warning',
          onConfirm: () => {
            setTransactions(parsed.transactions.map((t) => ({ ...t, year: t.year ?? 2026 })));
            if (parsed.investments) setInvestments(parsed.investments);
            if (Array.isArray(parsed.assets)) setAssets(parsed.assets);
            if (Array.isArray(parsed.fixedIncomeTitles)) setFixedIncomeTitles(parsed.fixedIncomeTitles);
            if (parsed.rfRates) setRfRates({ ...DEFAULT_RF_RATES, ...parsed.rfRates });
            if (parsed.loans) setLoans(parsed.loans);
            if (Array.isArray(parsed.goals)) setGoals(parsed.goals);
            if (parsed.budgetTargets) setBudgetTargets(parsed.budgetTargets);
            if (parsed.cardSettings) setCardSettings(parsed.cardSettings);
            if (parsed.cardFeeOverrides) setCardFeeOverrides(parsed.cardFeeOverrides);
            if (parsed.paidInvoices) setPaidInvoices(parsed.paidInvoices);
            if (Array.isArray(parsed.quickTemplates)) setQuickTemplates(parsed.quickTemplates);
            if (Array.isArray(parsed.customYears)) setCustomYears(parsed.customYears);
            if (typeof parsed.brapiToken === 'string' && parsed.brapiToken.trim()) {
              saveBrapiToken(parsed.brapiToken);
            }
            triggerToast('Backup restaurado com sucesso!');
          }
        });
        return true;
      }
      triggerToast('Conteúdo JSON inválido para este aplicativo.', 'error');
      return false;
    } catch (err) {
      triggerToast('Erro ao ler o backup JSON. Verifique se o texto está completo.', 'error');
      return false;
    }
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileName = file.name || 'backup.json';
    const reader = new FileReader();
    reader.onload = (ev) => {
      handleImportJsonText(ev.target.result, fileName);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSetCardFeeOverride = (yr, mo, cardId, valueOrNull) => {
    const key = `${yr}-${mo}-${cardId}`;
    setCardFeeOverrides((prev) => {
      const next = { ...(prev || {}) };
      if (valueOrNull === null || valueOrNull === undefined) {
        delete next[key];
      } else {
        const num = Math.max(0, Number(valueOrNull) || 0);
        next[key] = Number(num.toFixed(2));
      }
      return next;
    });
    if (valueOrNull === null || valueOrNull === undefined) {
      triggerToast(`Mensalidade padrão restaurada para ${cardId} em ${SHORT_MONTHS[mo]}/${yr}.`, 'info');
    } else if (Number(valueOrNull) === 0) {
      triggerToast(`${cardId} isento de mensalidade em ${SHORT_MONTHS[mo]}/${yr}!`, 'success');
    } else {
      triggerToast(`Mensalidade ${cardId} ajustada para ${formatBRL(Number(valueOrNull))} em ${SHORT_MONTHS[mo]}/${yr}.`, 'success');
    }
  };

  const handleToggleInvoicePaid = (cardObj) => {
    if (!cardObj) return;
    const key = `${selectedYear}-${selectedMonth}-${cardObj.id}`;
    if (paidInvoices[key]) {
      requestConfirm({
        title: `Reabrir fatura ${cardObj.short}?`,
        message: `A fatura de ${MONTHS[selectedMonth]}/${selectedYear} deixará de constar como paga e voltará para "Em aberto".`,
        detail: `${cardObj.id} • Valor: ${formatBRL(cardObj.dueThisMonthCredit)}`,
        confirmLabel: 'Sim, reabrir fatura',
        tone: 'warning',
        onConfirm: () => {
          setPaidInvoices((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
          triggerToast(`Fatura ${cardObj.short} reaberta como pendente.`, 'info');
        }
      });
    } else {
      setConfirmPayCardModal(cardObj);
    }
  };

  const handleConfirmInvoicePayment = () => {
    if (!confirmPayCardModal) return;
    const cardObj = confirmPayCardModal;
    const key = `${selectedYear}-${selectedMonth}-${cardObj.id}`;
    const todayStr = new Date().toLocaleDateString('pt-BR');
    setPaidInvoices((prev) => ({
      ...prev,
      [key]: {
        paidAt: todayStr,
        amount: cardObj.dueThisMonthCredit
      }
    }));
    triggerToast(`Fatura ${cardObj.short} (${formatBRL(cardObj.dueThisMonthCredit)}) marcada como paga!`);
    setConfirmPayCardModal(null);
  };

  const handleResetToSpreadsheet = () => {
    requestConfirm({
      title: 'Resetar para a planilha original?',
      message: 'Atenção! Esta ação substitui TODOS os seus lançamentos, investimentos, metas, ativos B3, empréstimos, faturas pagas e orçamentos pelos dados iniciais de 2026.',
      detail: 'Essa ação não pode ser desfeita. Recomendamos fazer um Backup JSON antes se quiser guardar seus dados atuais.',
      confirmLabel: 'Sim, resetar tudo',
      tone: 'danger',
      onConfirm: () => {
        setTransactions(buildInitialTransactions());
        setInvestments(INITIAL_INVESTMENTS);
        setAssets(INITIAL_ASSETS);
        setFixedIncomeTitles(INITIAL_FIXED_INCOME_TITLES);
        setRfRates(DEFAULT_RF_RATES);
        setLoans(INITIAL_LOANS);
        setGoals(INITIAL_GOALS);
        setBudgetTargets(INITIAL_BUDGET_TARGETS);
        setPaidInvoices({});
        setCardFeeOverrides({});
        setQuickTemplates(INITIAL_QUICK_TEMPLATES);
        setCustomYears([2024, 2025, 2026, 2027, 2028]);
        triggerToast('Dados originais da planilha restaurados!');
      }
    });
  };

  return {
    theme, setTheme, transactions, investments, setInvestments, assets, setAssets, loans,
    setLoans, budgetTargets, setBudgetTargets, goals, setGoals, setCustomYears, cardSettings, setCardSettings,
    fixedIncomeTitles, setFixedIncomeTitles, rfRates, setRfRates, quickTemplates, setQuickTemplates, privacyMode, setPrivacyMode,
    activeTab, setActiveTab, selectedYear, setSelectedYear, selectedMonth, setSelectedMonth, searchQuery, setSearchQuery,
    selectedPillarFilter, setSelectedPillarFilter, selectedTypeFilter, setSelectedTypeFilter, selectedBankFilter, setSelectedBankFilter, onlyInstallments, setOnlyInstallments,
    selectedInvoiceCard, setSelectedInvoiceCard, confirmPayCardModal, setConfirmPayCardModal, showAddModal, setShowAddModal, editingTx, setEditingTx,
    showBudgetModal, setShowBudgetModal, showCardSettingsModal, setShowCardSettingsModal, showExecutiveModal, setShowExecutiveModal, pinConfig, setPinConfig,
    isLocked, setIsLocked, showPinSettingsModal, setShowPinSettingsModal, showYearAddMenu, setShowYearAddMenu, pwaInstallPrompt, swWaitingWorker,
    swUpdateDismissed, setSwUpdateDismissed, isOnline, handleApplySwUpdate, handleInstallPwa, confirmDialog, setConfirmDialog, toast,
    setToast, fileInputRef, requestConfirm, triggerToast, availableYears, handleAddPrevYear, handleAddNextYear, handleRemoveYear,
    monthTransactions, monthSummary, filteredMonthTransactions, installmentSummary, annualData, multiYearSummary, handleSaveTransaction, handleDeleteTransaction,
    handleCloneFixedCosts, buildBackupJsonString, handleExportJSON, handleExportCSV, handleImportJsonText, handleImportJSON, handleSetCardFeeOverride, handleToggleInvoicePaid, handleConfirmInvoicePayment, handleResetToSpreadsheet
  };
}

function useWealthController({
  investments, setInvestments, assets, setAssets,
  fixedIncomeTitles = [], setFixedIncomeTitles, rfRates = DEFAULT_RF_RATES, setRfRates,
  loans, setLoans, goals, setGoals, annualData, multiYearSummary,
  monthIncome = 0, libFinTargetPct = 25,
  selectedYear, selectedMonth, onAddTransaction,
  onExportJSON, onExportCSV, onOpenExecutive, onOpenPinSettings, pinEnabled = false, privacyMode = false,
  isOnline = true, canInstallPwa = false, onInstallPwa,
  onTriggerImport, onReset, requestConfirm, triggerToast
}) {
  const { useState, useEffect, useMemo, useRef } = React;
  const [editingInv, setEditingInv] = useState(false);
  const [invForm, setInvForm] = useState({
    invested2025: numberToMaskedBRL(investments.invested2025),
    invested2026: numberToMaskedBRL(investments.invested2026),
    invested2027: numberToMaskedBRL(investments.invested2027),
    variableIncome: numberToMaskedBRL(investments.variableIncome),
    fixedIncome: numberToMaskedBRL(investments.fixedIncome)
  });

  const [isSyncingB3, setIsSyncingB3] = useState(false);
  const [syncProgress, setSyncProgress] = useState('');
  const [showB3ApiModal, setShowB3ApiModal] = useState(false);
  const [brapiTokenInput, setBrapiTokenInput] = useState(() => getSavedBrapiToken());
  const [hasBrapiToken, setHasBrapiToken] = useState(() => Boolean(getSavedBrapiToken()));
  const [isTestingB3Api, setIsTestingB3Api] = useState(false);
  const [b3TestResult, setB3TestResult] = useState(null);
  const [b3OfflineReport, setB3OfflineReport] = useState(null);
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [buyTicker, setBuyTicker] = useState('');
  const [buyClass, setBuyClass] = useState('Ações Nacionais');
  const [buyQty, setBuyQty] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [buyDY, setBuyDY] = useState('');
  const [buyAlsoExpense, setBuyAlsoExpense] = useState(true);
  const [buyAccount, setBuyAccount] = useState('BTG');
  const [buyMonth, setBuyMonth] = useState(selectedMonth);
  const [buyYear, setBuyYear] = useState(selectedYear);
  const [buyDay, setBuyDay] = useState(() => new Date().getDate());
  const [expandedAssetId, setExpandedAssetId] = useState(null);
  const [selectedAssetModalId, setSelectedAssetModalId] = useState(null);
  const [selectedRebalanceAssetId, setSelectedRebalanceAssetId] = useState(null);

  const [sellModalAsset, setSellModalAsset] = useState(null);
  const [sellQty, setSellQty] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [sellDate, setSellDate] = useState(() => new Date().toLocaleDateString('pt-BR'));
  const [sellAlsoIncome, setSellAlsoIncome] = useState(true);
  const [sellAccount, setSellAccount] = useState('BTG');
  const [sellCategory, setSellCategory] = useState('Renda extra');
  const [sellMonth, setSellMonth] = useState(selectedMonth);
  const [sellYear, setSellYear] = useState(selectedYear);
  const [sellDay, setSellDay] = useState(() => new Date().getDate());

  // Estados para Avaliação Fundamentalista (-11 a +11) e Rebalanceamento
  const [evalModalAsset, setEvalModalAsset] = useState(null);
  const [evalAnswers, setEvalAnswers] = useState({});
  const [evalLastUpdated, setEvalLastUpdated] = useState('');
  const [isPullingEvalB3, setIsPullingEvalB3] = useState(false);
  const [showRadarModal, setShowRadarModal] = useState(false);
  const [radarTicker, setRadarTicker] = useState('');
  const [radarClass, setRadarClass] = useState('Ações Nacionais');
  const [radarPrice, setRadarPrice] = useState('');
  const [radarAnswers, setRadarAnswers] = useState({});
  const [isFetchingRadar, setIsFetchingRadar] = useState(false);
  const [radarLookupInfo, setRadarLookupInfo] = useState(null);
  const [showScoreGuideModal, setShowScoreGuideModal] = useState(false);
  const [rebalanceBudget, setRebalanceBudget] = useState(() => {
    const suggested = monthIncome > 0 ? (monthIncome * libFinTargetPct) / 100 : 1500;
    return numberToMaskedBRL(Number(suggested.toFixed(2)));
  });
  const [rebalanceMode, setRebalanceMode] = useState('auto'); // 'auto' (por nota -11 a +11) | 'manual'

  const [evolutionScope, setEvolutionScope] = useState('year');

  const [dividendModalAsset, setDividendModalAsset] = useState(null);
  const [divAmount, setDivAmount] = useState('');
  const [divType, setDivType] = useState('Dividendos');
  const [divMonth, setDivMonth] = useState(selectedMonth);
  const [divYear, setDivYear] = useState(selectedYear);
  const [divDay, setDivDay] = useState(() => new Date().getDate());
  const [divAccount, setDivAccount] = useState('BTG');
  const [divAlsoIncome, setDivAlsoIncome] = useState(true);
  const [divSourceProvisionId, setDivSourceProvisionId] = useState(null);

  // Estados para Calendário de Proventos Provisionados (Data Com / Data Pagamento)
  const [showProvisionModal, setShowProvisionModal] = useState(false);
  const [provAssetId, setProvAssetId] = useState('');
  const [provType, setProvType] = useState('Dividendos');
  const [provPerShare, setProvPerShare] = useState('');
  const [provAmount, setProvAmount] = useState('');
  const [provDataCom, setProvDataCom] = useState(() => new Date().toISOString().slice(0, 10));
  const [provPayDate, setProvPayDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().slice(0, 10);
  });
  const [provAccount, setProvAccount] = useState('BTG');
  const [isSyncingDividends, setIsSyncingDividends] = useState(false);
  const [divSyncProgress, setDivSyncProgress] = useState('');
  const [isFetchingSingleProv, setIsFetchingSingleProv] = useState(false);

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalColor, setGoalColor] = useState('#00A933');

  const [depositGoal, setDepositGoal] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositType, setDepositType] = useState('add');
  const [depositAlsoExpense, setDepositAlsoExpense] = useState(true);

  const [newLoanDesc, setNewLoanDesc] = useState('');
  const [newLoanAmount, setNewLoanAmount] = useState('');
  const [newLoanDir, setNewLoanDir] = useState('in');

  // Estados de Tesouro Direto & Renda Fixa Detalhada
  const [showRfRatesPanel, setShowRfRatesPanel] = useState(false);
  const [isSyncingRfRates, setIsSyncingRfRates] = useState(false);

  const handleSyncRfRates = async () => {
    if (isSyncingRfRates) return;
    setIsSyncingRfRates(true);
    try {
      const res = await fetchLiveFixedIncomeAndTesouroRates();
      if (!res || !res.ok) {
        triggerToast('Sem resposta do Banco Central / Tesouro Direto agora. Verifique sua internet.', 'error');
        return;
      }
      setRfRates((prev) => ({
        ...prev,
        selicAnnual: res.selicAnnual !== null ? res.selicAnnual : prev.selicAnnual,
        cdiAnnual: res.cdiAnnual !== null ? res.cdiAnnual : prev.cdiAnnual,
        ipcaAnnual: res.ipcaAnnual !== null ? res.ipcaAnnual : prev.ipcaAnnual,
        tesouroQuotes: res.tesouroQuotes.length > 0 ? res.tesouroQuotes : (prev.tesouroQuotes || []),
        source: res.source || prev.source || '',
        lastSync: res.lastSync || prev.lastSync || '',
        lastSyncDate: res.lastSyncDate || new Date().toISOString().slice(0, 10)
      }));
      const parts = [];
      if (res.selicAnnual !== null) parts.push(`Selic ${res.selicAnnual.toFixed(2).replace('.', ',')}%`);
      if (res.cdiAnnual !== null) parts.push(`CDI ${res.cdiAnnual.toFixed(2).replace('.', ',')}%`);
      if (res.ipcaAnnual !== null) parts.push(`IPCA ${res.ipcaAnnual.toFixed(2).replace('.', ',')}%`);
      if (res.tesouroQuotes.length > 0) parts.push(`${res.tesouroQuotes.length} títulos Tesouro`);
      triggerToast(`Taxas atualizadas (${res.source}): ${parts.join(' • ')}!`);
    } catch (e) {
      triggerToast('Erro ao consultar taxas oficiais online.', 'error');
    } finally {
      setIsSyncingRfRates(false);
    }
  };
  const [showRfModal, setShowRfModal] = useState(false);
  const [editingRfId, setEditingRfId] = useState(null);
  const [rfName, setRfName] = useState('');
  const [rfCategory, setRfCategory] = useState('Tesouro IPCA+');
  const [rfInstitution, setRfInstitution] = useState('BTG');
  const [rfIndexer, setRfIndexer] = useState('IPCA');
  const [rfRateValue, setRfRateValue] = useState('6,50');
  const [rfInvested, setRfInvested] = useState('');
  const [rfManualCurr, setRfManualCurr] = useState('');
  const [rfStartDate, setRfStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rfMaturityDate, setRfMaturityDate] = useState('2029-05-15');
  const [rfTaxExempt, setRfTaxExempt] = useState(false);

  // Estados para Acompanhamento de Marcos Patrimoniais (100 mil -> 500 mil -> 1 milhão...)
  const [editingMilestones, setEditingMilestones] = useState(false);
  const [newMilestoneInput, setNewMilestoneInput] = useState('');

  // Subabas internas da aba Patrimônio + controles de recolher blocos e filtro Custódia/Radar
  const [wealthSubTab, setWealthSubTab] = useState('overview'); // 'overview' | 'portfolio' | 'data'
  const [assetViewFilter, setAssetViewFilter] = useState('custody'); // 'custody' | 'radar' | 'all'
  const [provExpanded, setProvExpanded] = useState(null); // null = auto (expande se houver pagamento próximo <= 7d)
  const [rfTitlesExpanded, setRfTitlesExpanded] = useState(false);
  const [showAllocationConfigModal, setShowAllocationConfigModal] = useState(false);

  const disabledAllocationClasses = useMemo(() => {
    if (Array.isArray(investments?.disabledClasses)) {
      return investments.disabledClasses;
    }
    return DEFAULT_DISABLED_ALLOC_CLASSES;
  }, [investments?.disabledClasses]);

  const customClassTargets = useMemo(() => {
    return investments?.classTargets && typeof investments.classTargets === 'object'
      ? investments.classTargets
      : {};
  }, [investments?.classTargets]);

  const handleToggleAllocationClass = (classId) => {
    setInvestments((prev) => {
      const currentDisabled = Array.isArray(prev?.disabledClasses)
        ? prev.disabledClasses
        : DEFAULT_DISABLED_ALLOC_CLASSES;
      const isCurrentlyDisabled = currentDisabled.includes(classId);
      if (!isCurrentlyDisabled) {
        // Garante que pelo menos 1 classe permaneça ativa
        const activeCount = ALLOCATION_CLASSES.filter((c) => !currentDisabled.includes(c.id)).length;
        if (activeCount <= 1) {
          triggerToast('Mantenha pelo menos uma classe ativa em Onde Aportar?.', 'info');
          return prev;
        }
        return { ...prev, disabledClasses: [...currentDisabled, classId] };
      }
      return { ...prev, disabledClasses: currentDisabled.filter((id) => id !== classId) };
    });
  };

  const handleUpdateClassTargetPct = (classId, rawPct) => {
    const val = rawPct === '' || rawPct === null || rawPct === undefined
      ? 0
      : Math.max(0, Math.min(100, Number(String(rawPct).replace(',', '.')) || 0));
    setInvestments((prev) => ({
      ...prev,
      classTargets: {
        ...(prev?.classTargets && typeof prev.classTargets === 'object' ? prev.classTargets : {}),
        [classId]: Number(val.toFixed(1))
      }
    }));
  };

  const handleResetClassTargets = () => {
    setInvestments((prev) => ({
      ...prev,
      classTargets: {},
      disabledClasses: DEFAULT_DISABLED_ALLOC_CLASSES
    }));
    triggerToast('Metas padrão por classe restauradas!', 'info');
  };

  const handleToggleAssetInRebalance = (assetId) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, excludeFromRebalance: !a.excludeFromRebalance } : a))
    );
  };

  const consolidatedPortfolio = useMemo(
    () => computeConsolidatedPortfolio(investments, assets, fixedIncomeTitles, rfRates),
    [investments, assets, fixedIncomeTitles, rfRates]
  );

  const {
    syncB3Auto,
    syncRFAuto,
    variableIncome: effectiveVariableIncome,
    fixedIncome: effectiveFixedIncome,
    b3VariableTotal,
    b3FixedTotal,
    b3VariableCount,
    rfTitlesCurrentTotal,
    rfTitlesNetTotal,
    rfTitlesInvestedTotal,
    rfTitlesMonthlyYield,
    rfTitlesCount,
    totalInvestedAportes,
    totalCurrentPortfolio,
    portfolioGain
  } = consolidatedPortfolio;

  const wealthMilestoneStats = useMemo(() => {
    const rawList =
      Array.isArray(investments?.milestones) && investments.milestones.length > 0
        ? investments.milestones
        : DEFAULT_WEALTH_MILESTONES;
    const sorted = Array.from(
      new Set(
        rawList
          .map((v) => Math.round(Number(v) || 0))
          .filter((v) => v > 0)
      )
    ).sort((a, b) => a - b);

    const list = sorted.length > 0 ? sorted : DEFAULT_WEALTH_MILESTONES;
    const current = Math.max(0, Number(totalCurrentPortfolio) || 0);
    const nextMilestone = list.find((m) => m > current) || null;
    const completedCount = list.filter((m) => m <= current).length;
    const prevMilestone = completedCount > 0 ? list[completedCount - 1] : 0;

    const targetVal = nextMilestone || list[list.length - 1];
    const overallPct = targetVal > 0 ? Math.min(100, (current / targetVal) * 100) : 100;
    const remaining = nextMilestone ? Math.max(0, nextMilestone - current) : 0;

    // Estimativa aproximada de prazo com base no aporte mensal planejado (pilar Liberdade Financeira) + rendimento médio estimado (~0,75% a.m.)
    const monthlyContrib = monthIncome > 0 ? (monthIncome * (Number(libFinTargetPct) || 25)) / 100 : 0;
    let etaLabel = '';
    if (nextMilestone && remaining > 0 && monthlyContrib > 0) {
      let simVal = current;
      let months = 0;
      const monthlyRate = 0.0075;
      while (simVal < nextMilestone && months < 600) {
        simVal = simVal * (1 + monthlyRate) + monthlyContrib;
        months += 1;
      }
      if (months > 0 && months < 600) {
        const yrs = Math.floor(months / 12);
        const remM = months % 12;
        if (yrs === 0) etaLabel = `~${remM} ${remM === 1 ? 'mês' : 'meses'}`;
        else if (remM === 0) etaLabel = `~${yrs} ${yrs === 1 ? 'ano' : 'anos'}`;
        else etaLabel = `~${yrs}a ${remM}m`;
      }
    }

    return {
      list,
      nextMilestone,
      prevMilestone,
      completedCount,
      overallPct,
      remaining,
      monthlyContrib,
      etaLabel
    };
  }, [investments?.milestones, totalCurrentPortfolio, monthIncome, libFinTargetPct]);

  const handleAddWealthMilestone = (e) => {
    e.preventDefault();
    const val = Math.round(parseMaskedBRL(newMilestoneInput));
    if (val <= 0) {
      triggerToast('Informe um valor válido para o novo marco (ex: 250.000,00).', 'error');
      return;
    }
    setInvestments((prev) => {
      const base = Array.isArray(prev?.milestones) && prev.milestones.length > 0
        ? prev.milestones
        : DEFAULT_WEALTH_MILESTONES;
      const merged = Array.from(new Set([...base, val])).sort((a, b) => a - b);
      return { ...prev, milestones: merged };
    });
    setNewMilestoneInput('');
    triggerToast(`Marco de R$ ${formatMilestoneLabel(val)} adicionado!`);
  };

  const handleRemoveWealthMilestone = (targetVal) => {
    setInvestments((prev) => {
      const base = Array.isArray(prev?.milestones) && prev.milestones.length > 0
        ? prev.milestones
        : DEFAULT_WEALTH_MILESTONES;
      const filtered = base.filter((m) => m !== targetVal);
      if (filtered.length === 0) {
        return { ...prev, milestones: DEFAULT_WEALTH_MILESTONES };
      }
      return { ...prev, milestones: filtered };
    });
  };

  const handleResetWealthMilestones = () => {
    setInvestments((prev) => ({ ...prev, milestones: DEFAULT_WEALTH_MILESTONES }));
    triggerToast('Marcos padrão restaurados (100 mil → 5 milhões)!', 'info');
  };

  const evaluatedRfTitles = useMemo(() => {
    return (fixedIncomeTitles || [])
      .map((t) => ({ ...t, evalData: evaluateFixedIncomeTitle(t, rfRates) }))
      .sort((a, b) => (a.maturityDate || '9999').localeCompare(b.maturityDate || '9999'));
  }, [fixedIncomeTitles, rfRates]);

  const assetsSummary = useMemo(() => {
    let totalPaid = 0;
    let totalCurrent = 0;
    let estimatedAnnualDiv = 0;
    let totalDividendsReceived = 0;
    let totalRealizedProfit = 0;
    let totalProvisionedDividends = 0;
    const provisionedCalendar = [];

    const now = new Date();
    const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    assets.forEach((a) => {
      const q = Number(a.quantity) || 0;
      const paid = Number(a.paidPrice) || 0;
      const curr = Number(a.currentPrice) || 0;
      const dy = Number(a.dividendYield) || 0;
      const posCurr = q * curr;

      totalPaid += q * paid;
      totalCurrent += posCurr;
      estimatedAnnualDiv += posCurr * (dy / 100);
      totalDividendsReceived += Number(a.dividendsReceived) || 0;
      (a.sales || []).forEach((s) => {
        totalRealizedProfit += Number(s.realizedProfit) || 0;
      });
      (a.provisionedDividends || []).forEach((pv) => {
        const amt = Number(pv.amount) || 0;
        if (amt <= 0) return;
        totalProvisionedDividends += amt;
        let daysUntilPay = null;
        let statusLabel = '';
        let isDueSoon = false;
        if (pv.payDate && /^\d{4}-\d{2}-\d{2}$/.test(pv.payDate)) {
          const [yy, mm, dd] = pv.payDate.split('-').map(Number);
          const payMs = new Date(yy, mm - 1, dd).getTime();
          daysUntilPay = Math.round((payMs - todayMs) / 86400000);
          if (daysUntilPay < 0) {
            statusLabel = `há ${Math.abs(daysUntilPay)}d`;
            isDueSoon = true;
          } else if (daysUntilPay === 0) {
            statusLabel = 'Cai HOJE';
            isDueSoon = true;
          } else if (daysUntilPay === 1) {
            statusLabel = 'Amanhã';
            isDueSoon = true;
          } else {
            statusLabel = `em ${daysUntilPay}d`;
            isDueSoon = daysUntilPay <= 7;
          }
        }
        provisionedCalendar.push({
          ...pv,
          amount: amt,
          assetId: a.id,
          ticker: a.ticker,
          assetClass: a.assetClass,
          quantity: q,
          daysUntilPay,
          statusLabel,
          isDueSoon
        });
      });
    });

    provisionedCalendar.sort((a, b) => (a.payDate || '9999-99-99').localeCompare(b.payDate || '9999-99-99'));

    const profit = totalCurrent - totalPaid;
    const profitPct = totalPaid > 0 ? (profit / totalPaid) * 100 : 0;
    return {
      totalPaid,
      totalCurrent,
      profit,
      profitPct,
      estimatedAnnualDiv,
      estimatedMonthlyDiv: estimatedAnnualDiv / 12,
      totalDividendsReceived,
      totalRealizedProfit,
      totalProvisionedDividends,
      provisionedCalendar
    };
  }, [assets]);

  const goalsSummary = useMemo(() => {
    let totalTarget = 0;
    let totalSaved = 0;
    goals.forEach((g) => {
      totalTarget += Number(g.targetAmount) || 0;
      totalSaved += Number(g.savedAmount) || 0;
    });
    const remaining = Math.max(0, totalTarget - totalSaved);
    const pct = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;
    return { totalTarget, totalSaved, remaining, pct };
  }, [goals]);

  const loanStats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    loans.forEach((l) => {
      if (l.direction === 'in') totalIn += Number(l.amount) || 0;
      else totalOut += Number(l.amount) || 0;
    });
    return { totalIn, totalOut, netBalance: totalIn - totalOut };
  }, [loans]);

  const wealthEvolutionSeries = useMemo(() => {
    const baseInvestments = totalCurrentPortfolio > 0 ? totalCurrentPortfolio : assetsSummary.totalCurrent;

    if (evolutionScope === 'all') {
      let runningBalance = 0;
      return multiYearSummary.byYear.map((y) => {
        runningBalance += y.balance;
        const totalWealth = Math.max(0, baseInvestments + runningBalance);
        return {
          label: String(y.year),
          sub: `Saldo: ${formatCompactBRL(y.balance)}`,
          wealth: totalWealth,
          savedDelta: runningBalance
        };
      });
    }

    if (selectedYear === 2026 && Array.isArray(BTG_MONTHLY_HISTORY_2026) && BTG_MONTHLY_HISTORY_2026.length > 0) {
      return BTG_MONTHLY_HISTORY_2026.map((pt, idx) => {
        const isLast = idx === BTG_MONTHLY_HISTORY_2026.length - 1;
        const val = isLast && baseInvestments > 0 ? baseInvestments : pt.wealth;
        const sign = pt.gain >= 0 ? '+' : '';
        return {
          label: pt.label,
          sub: `${pt.name}: ${sign}${formatCompactBRL(pt.gain)} (${sign}${pt.returnPct.toFixed(2).replace('.', ',')}%)`,
          wealth: val,
          savedDelta: pt.gain
        };
      });
    }

    const currentMonthIdx = new Date().getMonth();
    let cumBalance = 0;
    return annualData.monthly.map((m, idx) => {
      cumBalance += m.balance;
      const growthFactor = 0.92 + ((idx + 1) / 12) * 0.08;
      const invEstimate = baseInvestments * (idx <= currentMonthIdx ? growthFactor : 1);
      const totalWealth = Math.max(0, invEstimate + cumBalance);
      return {
        label: m.short,
        sub: `${m.name}: ${m.balance >= 0 ? '+' : ''}${formatCompactBRL(m.balance)}`,
        wealth: totalWealth,
        savedDelta: cumBalance
      };
    });
  }, [evolutionScope, annualData, multiYearSummary, totalCurrentPortfolio, assetsSummary.totalCurrent, selectedYear, privacyMode]);

  const openDividendModal = (asset, prefillProvision = null) => {
    const estMonth = ((Number(asset.quantity) || 0) * (Number(asset.currentPrice) || 0) * ((Number(asset.dividendYield) || 0) / 100)) / 12;
    setDividendModalAsset(asset);
    if (prefillProvision) {
      setDivAmount(numberToMaskedBRL(Number((Number(prefillProvision.amount) || 0).toFixed(2))));
      setDivType(prefillProvision.type || (isRealEstateAssetClass(asset.assetClass) ? 'Rendimentos FII' : 'Dividendos'));
      if (prefillProvision.payDate && /^\d{4}-\d{2}-\d{2}$/.test(prefillProvision.payDate)) {
        const [yy, mm, dd] = prefillProvision.payDate.split('-').map(Number);
        setDivYear(yy);
        setDivMonth(Math.max(0, Math.min(11, mm - 1)));
        setDivDay(Math.max(1, Math.min(31, dd)));
      } else {
        setDivMonth(selectedMonth);
        setDivYear(selectedYear);
        setDivDay(new Date().getDate());
      }
      setDivAccount(prefillProvision.account || 'BTG');
      setDivSourceProvisionId(prefillProvision.id || null);
    } else {
      setDivAmount(estMonth > 0 ? numberToMaskedBRL(Number(estMonth.toFixed(2))) : '');
      setDivType(isRealEstateAssetClass(asset.assetClass) ? 'Rendimentos FII' : 'Dividendos');
      setDivMonth(selectedMonth);
      setDivYear(selectedYear);
      setDivDay(new Date().getDate());
      setDivAccount('BTG');
      setDivSourceProvisionId(null);
    }
    setDivAlsoIncome(true);
  };

  const handleConfirmDividendIncome = (e) => {
    e.preventDefault();
    if (!dividendModalAsset) return;
    const val = parseMaskedBRL(divAmount);
    if (val <= 0) return;

    setAssets((prev) =>
      prev.map((a) => {
        if (a.id !== dividendModalAsset.id) return a;
        const settledProv = divSourceProvisionId
          ? (a.provisionedDividends || []).find((pv) => pv.id === divSourceProvisionId)
          : null;
        const nextReceivedKeys = Array.isArray(a.receivedProvisionKeys) ? [...a.receivedProvisionKeys] : [];
        if (settledProv && settledProv.autoKey && !nextReceivedKeys.includes(settledProv.autoKey)) {
          nextReceivedKeys.push(settledProv.autoKey);
        }
        return {
          ...a,
          dividendsReceived: (Number(a.dividendsReceived) || 0) + val,
          provisionedDividends: divSourceProvisionId
            ? (a.provisionedDividends || []).filter((pv) => pv.id !== divSourceProvisionId)
            : (a.provisionedDividends || []),
          receivedProvisionKeys: nextReceivedKeys.slice(-80)
        };
      })
    );

    if (divAlsoIncome && onAddTransaction) {
      onAddTransaction({
        type: 'income',
        year: Number(divYear),
        month: Number(divMonth),
        day: Number(divDay) || new Date().getDate(),
        amount: val,
        description: `${divType} ${dividendModalAsset.ticker} (${dividendModalAsset.quantity} cotas)`,
        category: 'Renda extra',
        account: divAccount,
        paymentMethod: 'Pix / Débito',
        installments: 1,
        repeatUntilDec: false
      });
    } else {
      triggerToast(`Provento de ${formatBRL(val)} registrado em ${dividendModalAsset.ticker}!`);
    }

    setDivSourceProvisionId(null);
    setDividendModalAsset(null);
  };

  const openProvisionModalFor = (asset = null) => {
    const target = asset || assets.find((a) => (Number(a.quantity) || 0) > 0) || assets[0] || null;
    if (!target) {
      triggerToast('Cadastre pelo menos um ativo na Carteira B3 primeiro.', 'info');
      return;
    }
    setProvAssetId(target.id);
    setProvType(isRealEstateAssetClass(target.assetClass) ? 'Rendimentos FII' : 'Dividendos');
    setProvPerShare('');
    const estMonth = ((Number(target.quantity) || 0) * (Number(target.currentPrice) || 0) * ((Number(target.dividendYield) || 0) / 100)) / 12;
    setProvAmount(estMonth > 0 ? numberToMaskedBRL(Number(estMonth.toFixed(2))) : '');
    const todayIso = new Date().toISOString().slice(0, 10);
    const payD = new Date();
    payD.setDate(payD.getDate() + 10);
    setProvDataCom(todayIso);
    setProvPayDate(payD.toISOString().slice(0, 10));
    setProvAccount('BTG');
    setShowProvisionModal(true);
  };

  const handleProvPerShareChange = (rawVal) => {
    setProvPerShare(rawVal);
    const perShareNum = parseFloat(String(rawVal).replace(',', '.'));
    const targetAsset = assets.find((a) => a.id === provAssetId);
    const qty = Number(targetAsset?.quantity) || 0;
    if (Number.isFinite(perShareNum) && perShareNum > 0 && qty > 0) {
      setProvAmount(numberToMaskedBRL(Number((perShareNum * qty).toFixed(2))));
    }
  };

  const handleSaveProvisionedDividend = (e) => {
    e.preventDefault();
    const targetAsset = assets.find((a) => a.id === provAssetId);
    if (!targetAsset) return;
    const totalVal = parseMaskedBRL(provAmount);
    if (totalVal <= 0) {
      triggerToast('Informe o valor total a receber ou o valor por cota.', 'error');
      return;
    }
    const perShareNum = parseFloat(String(provPerShare).replace(',', '.'));
    const newProv = {
      id: `pv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: provType,
      perShare: Number.isFinite(perShareNum) && perShareNum > 0 ? perShareNum : null,
      amount: Number(totalVal.toFixed(2)),
      dataCom: provDataCom || '',
      payDate: provPayDate || '',
      account: provAccount || 'BTG'
    };

    setAssets((prev) =>
      prev.map((a) =>
        a.id === targetAsset.id
          ? { ...a, provisionedDividends: [...(a.provisionedDividends || []), newProv] }
          : a
      )
    );
    triggerToast(
      `Provento provisionado: ${formatBRL(totalVal)} em ${targetAsset.ticker}${provPayDate ? ` (pag. ${formatIsoDateBR(provPayDate)})` : ''}!`
    );
    setShowProvisionModal(false);
  };

  const handleDeleteProvisionedDividend = (assetId, provId) => {
    setAssets((prev) =>
      prev.map((a) =>
        a.id === assetId
          ? { ...a, provisionedDividends: (a.provisionedDividends || []).filter((pv) => pv.id !== provId) }
          : a
      )
    );
    triggerToast('Provento provisionado removido.', 'info');
  };

  const handleReceiveProvisionedDividend = (item) => {
    const asset = assets.find((a) => a.id === item.assetId);
    if (!asset) return;
    openDividendModal(asset, item);
  };

  const handleSyncProvisionedDividends = async () => {
    if (isSyncingDividends) return;
    const activeAssets = assets.filter((a) => (Number(a.quantity) || 0) > 0);
    if (activeAssets.length === 0) {
      triggerToast('Você precisa ter ativos com quantidade > 0 para sincronizar proventos.', 'info');
      return;
    }
    setIsSyncingDividends(true);
    setDivSyncProgress(`0/${activeAssets.length}`);

    try {
      const resultsByAssetId = new Map();
      const batchSize = hasBrapiToken ? 3 : 2;
      let completed = 0;
      let consultedOk = 0;
      let foundTotalItems = 0;

      for (let i = 0; i < activeAssets.length; i += batchSize) {
        const batch = activeAssets.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (asset) => {
            const res = await fetchB3UpcomingDividends(asset.ticker, asset.assetClass);
            completed += 1;
            setDivSyncProgress(`${completed}/${activeAssets.length}`);
            return { assetId: asset.id, res };
          })
        );
        batchResults.forEach(({ assetId, res }) => {
          if (res && res.ok) {
            consultedOk += 1;
            resultsByAssetId.set(assetId, res);
          }
        });
      }

      if (consultedOk === 0) {
        triggerToast('Sem resposta das fontes de proventos agora. Verifique internet ou configure o token grátis Brapi.', 'error');
        return;
      }

      // Calcula contagem de proventos sincronizados de forma síncrona (evita batching assíncrono do React 18)
      const computedAutoByAssetId = new Map();
      activeAssets.forEach((a) => {
        const fetched = resultsByAssetId.get(a.id);
        if (!fetched) return;
        const qty = Number(a.quantity) || 0;
        if (qty <= 0) return;
        const receivedSet = new Set(Array.isArray(a.receivedProvisionKeys) ? a.receivedProvisionKeys : []);
        const manualEntries = (a.provisionedDividends || []).filter((pv) => !pv.autoSynced);
        const manualKeys = new Set(
          manualEntries.map((pv) => `${pv.type}|${pv.dataCom || ''}|${pv.payDate || ''}`)
        );

        const autoEntries = (fetched.items || [])
          .filter((it) => !receivedSet.has(it.autoKey))
          .filter((it) => !manualKeys.has(`${it.type}|${it.dataCom || ''}|${it.payDate || ''}`))
          .map((it) => ({
            id: `pv-auto-${a.id}-${it.autoKey}`,
            autoKey: it.autoKey,
            autoSynced: true,
            source: it.source || fetched.source || 'B3',
            type: it.type,
            perShare: it.perShare,
            amount: Number((it.perShare * qty).toFixed(2)),
            dataCom: it.dataCom,
            payDate: it.payDate,
            account: 'BTG'
          }));

        foundTotalItems += autoEntries.length;
        computedAutoByAssetId.set(a.id, autoEntries);
      });

      setAssets((prev) =>
        prev.map((a) => {
          if (!computedAutoByAssetId.has(a.id)) return a;
          const manualEntries = (a.provisionedDividends || []).filter((pv) => !pv.autoSynced);
          return {
            ...a,
            provisionedDividends: [...manualEntries, ...computedAutoByAssetId.get(a.id)]
          };
        })
      );

      if (foundTotalItems > 0) {
        triggerToast(`${foundTotalItems} provento(s) provisionado(s) sincronizado(s) da B3 (${consultedOk}/${activeAssets.length} ativos)!`);
      } else {
        triggerToast(`Consultados ${consultedOk}/${activeAssets.length} ativos — nenhum provento futuro anunciado no momento.`, 'info');
      }
    } catch (err) {
      triggerToast('Erro ao sincronizar calendário de proventos.', 'error');
    } finally {
      setIsSyncingDividends(false);
      setDivSyncProgress('');
    }
  };

  const handleFetchSingleProvision = async () => {
    if (isFetchingSingleProv) return;
    const targetAsset = assets.find((a) => a.id === provAssetId);
    if (!targetAsset) return;
    setIsFetchingSingleProv(true);
    try {
      const res = await fetchB3UpcomingDividends(targetAsset.ticker, targetAsset.assetClass);
      if (!res || !res.ok) {
        triggerToast(`Sem resposta online para proventos de ${targetAsset.ticker} agora.`, 'error');
        return;
      }
      if (res.items.length === 0) {
        triggerToast(`${targetAsset.ticker} (${res.source}): nenhum provento futuro anunciado agora.`, 'info');
        return;
      }
      const next = res.items[0];
      const qty = Number(targetAsset.quantity) || 0;
      setProvType(next.type);
      setProvPerShare(String(next.perShare));
      if (qty > 0) {
        setProvAmount(numberToMaskedBRL(Number((next.perShare * qty).toFixed(2))));
      }
      if (next.dataCom) setProvDataCom(next.dataCom);
      if (next.payDate) setProvPayDate(next.payDate);
      triggerToast(
        `${targetAsset.ticker} (${res.source}): ${formatBRL(next.perShare)}/cota${next.payDate ? ` • pag. ${formatIsoDateBR(next.payDate)}` : ''}!`
      );
    } catch (e) {
      triggerToast('Falha ao consultar proventos online.', 'error');
    } finally {
      setIsFetchingSingleProv(false);
    }
  };

  const handleSyncB3Quotes = async () => {
    if (isSyncingB3) return;
    if (assets.length === 0) {
      triggerToast('Cadastre pelo menos um ativo da B3 primeiro.', 'info');
      return;
    }
    setIsSyncingB3(true);
    setSyncProgress(`0/${assets.length}`);
    const nowTime = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const startedAt = Date.now();

    try {
      const quoteById = new Map();
      const batchSize = hasBrapiToken ? 4 : 2;
      let completed = 0;

      for (let i = 0; i < assets.length; i += batchSize) {
        const batch = assets.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (asset) => {
            const quote = await fetchB3QuoteData(asset.ticker, { mode: 'price', forceRefresh: true });
            completed += 1;
            setSyncProgress(`${completed}/${assets.length}`);
            return { id: asset.id, quote };
          })
        );
        batchResults.forEach((r) => {
          if (r.quote && r.quote.price > 0) {
            quoteById.set(r.id, r.quote);
          }
        });
      }

      const updatedCount = quoteById.size;
      const liveCount = Array.from(quoteById.values()).filter((q) => !q.staleCache).length;
      const cachedFallbackCount = updatedCount - liveCount;
      const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1).replace('.', ',');

      if (updatedCount > 0) {
        setAssets((prev) =>
          prev.map((a) => {
            const found = quoteById.get(a.id);
            if (!found) return a;
            const ts = found.cachedAt || Date.now();
            const syncLabel = found.staleCache
              ? formatB3CacheTimestamp(ts) || a.lastSync || nowTime
              : nowTime;
            return {
              ...a,
              currentPrice: found.price,
              dividendYield:
                found.dividendYield !== null && found.dividendYield > 0
                  ? found.dividendYield
                  : a.dividendYield,
              lastSync: syncLabel,
              lastSyncTs: ts
            };
          })
        );
        if (liveCount > 0) {
          const extraParts = [];
          if (cachedFallbackCount > 0) extraParts.push(`${cachedFallbackCount} do cache local`);
          if (updatedCount < assets.length) extraParts.push(`${assets.length - updatedCount} sem resposta`);
          const extraTxt = extraParts.length > 0 ? ` (${extraParts.join(', ')})` : '';
          triggerToast(`${liveCount}/${assets.length} cotação(ões) atualizada(s) em ${elapsedSec}s${extraTxt}!`);
        } else {
          const latestTs = Math.max(...Array.from(quoteById.values()).map((q) => q.cachedAt || 0));
          const latestLabel = latestTs ? ` • últ. ${formatB3CacheTimestamp(latestTs)}` : '';
          triggerToast(`Offline: exibindo ${cachedFallbackCount} cotação(ões) do cache local${latestLabel}.`, 'info');
        }
      } else {
        triggerToast('Sem resposta da B3 agora. Dica: configure um token grátis da Brapi no botão ⚙ ao lado.', 'error');
      }
    } catch (err) {
      triggerToast('Erro ao consultar cotações da B3.', 'error');
    } finally {
      setIsSyncingB3(false);
      setSyncProgress('');
    }
  };

  const handleSaveBrapiToken = (e) => {
    e.preventDefault();
    const clean = brapiTokenInput.trim();
    saveBrapiToken(clean);
    setHasBrapiToken(Boolean(clean));
    clearB3QuoteCache();
    B3_PROXY_COOLDOWN.clear();
    setB3TestResult(null);
    triggerToast(clean ? 'Token Brapi salvo! Consultas B3 ficarão diretas e rápidas.' : 'Token Brapi removido (usando modo gratuito com fallback).', 'info');
  };

  const handleTestB3Connection = async () => {
    if (isTestingB3Api) return;
    setIsTestingB3Api(true);
    setB3TestResult(null);
    // Salva temporariamente o valor digitado antes de testar
    saveBrapiToken(brapiTokenInput.trim());
    setHasBrapiToken(Boolean(brapiTokenInput.trim()));
    deleteB3QuoteCacheEntry('BBAS3');
    try {
      const quote = await fetchB3QuoteData('BBAS3', { mode: 'full', forceRefresh: true, allowStaleFallback: false });
      if (quote) {
        const { filledLabels } = buildAutoCriteriaFromQuote(quote);
        setB3TestResult({
          ok: true,
          ticker: quote.ticker,
          price: quote.price,
          source: quote.source,
          elapsedMs: quote.elapsedMs,
          filledLabels
        });
        triggerToast(`Teste OK: BBAS3 ${formatBRL(quote.price)} em ${(quote.elapsedMs / 1000).toFixed(1).replace('.', ',')}s!`);
      } else {
        setB3TestResult({ ok: false });
        triggerToast('Falha no teste online. Verifique internet ou adicione seu token gratuito da Brapi.', 'error');
      }
    } catch (err) {
      setB3TestResult({ ok: false });
      triggerToast('Erro de rede ao testar conexão B3.', 'error');
    } finally {
      setIsTestingB3Api(false);
    }
  };

  const openBuyModalFor = (existingAsset = null, suggestedQty = null, suggestedPrice = null) => {
    setBuyTicker(existingAsset ? existingAsset.ticker : '');
    setBuyClass(existingAsset ? normalizeAllocationClass(existingAsset.assetClass) : 'Ações Nacionais');
    setBuyQty(suggestedQty && Number(suggestedQty) > 0 ? String(suggestedQty) : '');
    const resolvedPrice =
      suggestedPrice && Number(suggestedPrice) > 0
        ? Number(suggestedPrice)
        : existingAsset && existingAsset.currentPrice > 0
        ? Number(existingAsset.currentPrice)
        : 0;
    setBuyPrice(resolvedPrice > 0 ? numberToMaskedBRL(resolvedPrice) : '');
    setBuyDY(existingAsset ? String(existingAsset.dividendYield || '') : '');
    setBuyAlsoExpense(true);
    setBuyAccount('BTG');
    setBuyMonth(selectedMonth);
    setBuyYear(selectedYear);
    setBuyDay(new Date().getDate());
    setShowBuyModal(true);
  };

  // ======================================================================
  // AVALIAÇÃO FUNDAMENTALISTA (-11 A +11) E CÁLCULO DE REBALANCEAMENTO
  // ======================================================================
  const openEvalModalFor = (asset) => {
    setEvalModalAsset(asset);
    setEvalAnswers({ ...(asset.criteriaAnswers || {}) });
    setEvalLastUpdated(asset.evalUpdatedAt || '');
  };

  const handleAutoFillCriteriaFromB3 = async (tickerToCheck, targetSetter, assetClassOverride = null) => {
    if (isPullingEvalB3) return;
    const clean = (tickerToCheck || '').trim().toUpperCase().replace(/\.SA$/, '');
    if (!clean) {
      triggerToast('Informe o ticker antes de usar o Puxar B3.', 'error');
      return;
    }
    setIsPullingEvalB3(true);
    triggerToast(`Consultando dados de ${clean} na B3...`, 'info');
    try {
      const quote = await fetchB3QuoteData(clean, { mode: 'full', forceRefresh: false });
      const { updates, filledLabels, profile } = buildAutoCriteriaFromQuote(quote, clean, assetClassOverride);

      if (!quote && filledLabels.length === 0) {
        triggerToast(`Sem resposta da API para ${clean} agora. Marque manualmente ou configure o token grátis Brapi.`, 'error');
        return;
      }

      if (filledLabels.length > 0) {
        targetSetter((prev) => ({ ...prev, ...updates }));
      }

      if (quote) {
        const syncTs = quote.cachedAt || Date.now();
        const syncLabel = formatB3CacheTimestamp(syncTs) || new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        setAssets((prev) =>
          prev.map((a) =>
            a.ticker === clean
              ? {
                  ...a,
                  currentPrice: quote.price > 0 ? quote.price : a.currentPrice,
                  dividendYield:
                    quote.dividendYield !== null && quote.dividendYield > 0
                      ? quote.dividendYield
                      : a.dividendYield,
                  lastSync: syncLabel,
                  lastSyncTs: syncTs
                }
              : a
          )
        );
      }

      const cacheNote = quote?.staleCache
        ? ` • cache ${formatB3CacheTimestamp(quote.cachedAt)}`
        : (quote?.elapsedMs ? ` • ${(quote.elapsedMs / 1000).toFixed(1).replace('.', ',')}s` : '');
      const priceText = quote?.price > 0 ? ` (${formatBRL(quote.price)}${cacheNote})` : '';
      if (quote && filledLabels.length > 0) {
        triggerToast(`${clean}${priceText}: ${filledLabels.length} critérios preenchidos! Revise e complete.`);
      } else if (quote) {
        triggerToast(`${clean}${priceText}: cotação obtida; marque os critérios fundamentalistas manualmente.`, 'info');
      } else if (profile) {
        triggerToast(`${profile.name}: ${filledLabels.length} critérios estruturais preenchidos (cotação online indisponível agora).`, 'info');
      }
    } catch (err) {
      triggerToast(`Falha de rede ao consultar ${clean} na B3.`, 'error');
    } finally {
      setIsPullingEvalB3(false);
    }
  };

  const handleAddRadarAsset = async (e) => {
    e.preventDefault();
    if (isFetchingRadar) return;
    const cleanTicker = radarTicker.trim().toUpperCase().replace(/\.SA$/, '');
    if (!cleanTicker) return;
    let price = parseMaskedBRL(radarPrice);
    let fetchedDY = 0;

    if (price <= 0) {
      setIsFetchingRadar(true);
      try {
        const quote = await fetchB3QuoteData(cleanTicker, { mode: 'price', forceRefresh: false });
        if (quote) {
          price = quote.price;
          fetchedDY = quote.dividendYield || 0;
        }
      } catch (err) {
        // Segue com preço manual/zero se offline
      } finally {
        setIsFetchingRadar(false);
      }
    }

    const existing = assets.find((a) => a.ticker === cleanTicker);
    const todayStr = new Date().toLocaleDateString('pt-BR');
    const evalInfo = evaluateAssetScore(radarAnswers, radarClass);

    if (existing) {
      setAssets((prev) =>
        prev.map((a) =>
          a.id === existing.id
            ? {
                ...a,
                currentPrice: price > 0 ? price : a.currentPrice,
                dividendYield: fetchedDY > 0 ? fetchedDY : a.dividendYield,
                criteriaAnswers: { ...(a.criteriaAnswers || {}), ...radarAnswers },
                evalUpdatedAt: todayStr
              }
            : a
        )
      );
      triggerToast(`Critérios e radar de ${cleanTicker} atualizados (${evalInfo.score >= 0 ? `+${evalInfo.score}` : evalInfo.score} pts)!`);
    } else {
      setAssets((prev) => [
        {
          id: `ast-${Date.now()}`,
          ticker: cleanTicker,
          assetClass: radarClass,
          quantity: 0,
          paidPrice: 0,
          currentPrice: price > 0 ? price : 0,
          dividendYield: fetchedDY,
          dividendsReceived: 0,
          lastSync: price > 0 ? new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null,
          criteriaAnswers: radarAnswers,
          evalUpdatedAt: todayStr,
          manualTargetPct: null,
          purchases: [],
          sales: []
        },
        ...prev
      ]);
      triggerToast(`${cleanTicker} adicionada ao radar (${evalInfo.score >= 0 ? `+${evalInfo.score}` : evalInfo.score} pts • ${evalInfo.tier})!`);
    }

    setShowRadarModal(false);
  };

  const handleSaveAssetEvaluation = (e) => {
    e.preventDefault();
    if (!evalModalAsset) return;
    const todayStr = new Date().toLocaleDateString('pt-BR');
    const info = evaluateAssetScore(evalAnswers, evalModalAsset.assetClass);
    setAssets((prev) =>
      prev.map((a) =>
        a.id === evalModalAsset.id
          ? { ...a, criteriaAnswers: evalAnswers, evalUpdatedAt: todayStr }
          : a
      )
    );
    triggerToast(`Nota de ${evalModalAsset.ticker}: ${info.score >= 0 ? `+${info.score}` : info.score} pts (${info.tier})!`);
    setEvalModalAsset(null);
  };

  const handleLookupRadarTicker = async (overrideTicker = null) => {
    if (isFetchingRadar) return;
    const sourceTicker = typeof overrideTicker === 'string' ? overrideTicker : radarTicker;
    const clean = sourceTicker.trim().toUpperCase().replace(/\.SA$/, '');
    if (!clean) {
      triggerToast('Digite um ticker (ex: PETR4, BBAS3, WEGE3) para buscar.', 'error');
      return;
    }
    if (typeof overrideTicker === 'string') {
      setRadarTicker(clean);
    }
    setIsFetchingRadar(true);
    setRadarLookupInfo({ status: 'loading', ticker: clean });

    // Preenche classe se o ticker estiver na base B3 (restrito a Ações e FIIs)
    const allowedStudyClasses = ['Ações Nacionais', 'Ações Internacionais', 'Fundos Imobiliários'];
    const quickProfile = B3_COMPANY_PROFILES[clean] || null;
    const normQuickClass = quickProfile?.assetClass ? normalizeAllocationClass(quickProfile.assetClass) : null;
    if (normQuickClass && allowedStudyClasses.includes(normQuickClass)) {
      setRadarClass(normQuickClass);
    }

    try {
      const quote = await fetchB3QuoteData(clean, { mode: 'full', forceRefresh: false });
      const profile = B3_COMPANY_PROFILES[clean] || null;

      if (quote) {
        if (quote.price > 0) {
          setRadarPrice(numberToMaskedBRL(quote.price));
        }
        const infoPayload = {
          status: 'online',
          ticker: clean,
          name: profile?.name || quote.name || clean,
          sector: profile?.sector || '',
          price: quote.price,
          dividendYield: quote.dividendYield,
          roe: quote.roe,
          cagr: quote.cagr,
          pvp: quote.pvp,
          marketCap: quote.marketCap,
          source: quote.source || 'B3',
          fromCache: Boolean(quote.fromCache),
          staleCache: Boolean(quote.staleCache),
          cachedAt: quote.cachedAt || null,
          elapsedMs: quote.elapsedMs
        };
        setRadarLookupInfo(infoPayload);
        const speedTxt = quote.staleCache
          ? ` (cache ${formatB3CacheTimestamp(quote.cachedAt)})`
          : quote.fromCache
          ? ' (cache)'
          : (quote.elapsedMs ? ` (${(quote.elapsedMs / 1000).toFixed(1).replace('.', ',')}s)` : '');
        triggerToast(
          `${clean}: ${formatBRL(quote.price)}${speedTxt} — responda às 11 perguntas manualmente.`
        );
      } else if (profile) {
        setRadarLookupInfo({
          status: 'profile-only',
          ticker: clean,
          name: profile.name,
          sector: profile.sector,
          price: 0,
          source: 'Base B3 local'
        });
        triggerToast(
          `${profile.name}: informe a cotação atual e responda às 11 perguntas manualmente.`,
          'info'
        );
      } else {
        setRadarLookupInfo({
          status: 'offline',
          ticker: clean,
          name: clean,
          sector: '',
          price: 0,
          source: ''
        });
        triggerToast(`API online indisponível para ${clean} agora. Informe a cotação e responda às perguntas manualmente.`, 'error');
      }
    } catch (e) {
      setRadarLookupInfo({ status: 'offline', ticker: clean, name: clean, price: 0 });
      triggerToast('Falha de rede ao consultar B3.', 'error');
    } finally {
      setIsFetchingRadar(false);
    }
  };

  const rebalancePlan = useMemo(() => {
    const budget = parseMaskedBRL(rebalanceBudget);
    const enriched = assets.map((a) => {
      const normClass = normalizeAllocationClass(a.assetClass);
      const evalInfo = evaluateAssetScore(a.criteriaAnswers, normClass);
      const qty = Number(a.quantity) || 0;
      const currPrice = Number(a.currentPrice) || 0;
      const currentValue = qty * currPrice;
      // Peso automático dentro da classe: empresas/FIIs Bons (+2 a +6) ou Excelentes (+7 a +11)
      let autoWeight = 0;
      if (evalInfo.answeredCount > 0 && evalInfo.score >= 2) {
        autoWeight = evalInfo.score >= 7 ? evalInfo.score * 1.5 : evalInfo.score;
      }
      return {
        ...a,
        assetClass: normClass,
        evalInfo,
        qty,
        currPrice,
        currentValue,
        autoWeight,
        manualWeight: Number(a.manualTargetPct) || 0
      };
    });

    // Soma valores atuais da Renda Fixa Nacional vs Renda Fixa Internacional nos Títulos de RF
    let rfTitlesNational = 0;
    let rfTitlesInternational = 0;
    evaluatedRfTitles.forEach((t) => {
      const val = Number(t?.evalData?.currentValue) || 0;
      if (t.category === 'Renda Fixa Internacional') {
        rfTitlesInternational += val;
      } else {
        rfTitlesNational += val;
      }
    });

    // Calcula valor atual de cada uma das 7 classes alvo (100% total)
    const classCurrentMap = {};
    ALLOCATION_CLASSES.forEach((c) => { classCurrentMap[c.id] = 0; });
    enriched.forEach((a) => {
      if (classCurrentMap[a.assetClass] === undefined) classCurrentMap[a.assetClass] = 0;
      classCurrentMap[a.assetClass] += a.currentValue;
    });

    classCurrentMap['Renda Fixa'] += rfTitlesNational;
    classCurrentMap['Renda Fixa Internacional'] += rfTitlesInternational;

    // Se o usuário ainda não cadastrou títulos detalhados de RF nem ativos na classe RF, considera o campo manual de Renda Fixa do Consolidado
    if (evaluatedRfTitles.length === 0 && classCurrentMap['Renda Fixa'] === 0 && effectiveFixedIncome > 0) {
      classCurrentMap['Renda Fixa'] = effectiveFixedIncome;
    }

    const totalCurrentVal = ALLOCATION_CLASSES.reduce((acc, c) => acc + (classCurrentMap[c.id] || 0), 0);
    const disabledSet = new Set(disabledAllocationClasses || []);
    const getConfiguredClassBasePct = (cls) => {
      if (customClassTargets && Object.prototype.hasOwnProperty.call(customClassTargets, cls.id)) {
        const v = Number(customClassTargets[cls.id]);
        return Number.isFinite(v) && v >= 0 ? v : 0;
      }
      return cls.targetPct;
    };
    const activeClassesMeta = ALLOCATION_CLASSES.filter((c) => !disabledSet.has(c.id));
    const activeBaseTargetSum = activeClassesMeta.reduce((acc, c) => acc + getConfiguredClassBasePct(c), 0);
    const activeCurrentVal = activeClassesMeta.reduce((acc, c) => acc + (classCurrentMap[c.id] || 0), 0);
    const totalProjectedVal = activeCurrentVal + budget;

    // Passo 1: redistribui 100% proporcionalmente entre as classes ATIVAS conforme metas configuradas
    const rawClasses = ALLOCATION_CLASSES.map((cls) => {
      const isActive = !disabledSet.has(cls.id);
      const configuredBasePct = getConfiguredClassBasePct(cls);
      const effectiveTargetPct =
        isActive && activeBaseTargetSum > 0
          ? (configuredBasePct / activeBaseTargetSum) * 100
          : 0;
      const currentValue = classCurrentMap[cls.id] || 0;
      const currentPct = activeCurrentVal > 0 && isActive
        ? (currentValue / activeCurrentVal) * 100
        : totalCurrentVal > 0
        ? (currentValue / totalCurrentVal) * 100
        : 0;
      const idealFutureValue = isActive ? (totalProjectedVal * effectiveTargetPct) / 100 : 0;
      const gapValue = isActive ? Math.max(0, idealFutureValue - currentValue) : 0;
      const classAssets = enriched.filter((a) => a.assetClass === cls.id);
      return {
        ...cls,
        isActive,
        baseTargetPct: configuredBasePct,
        targetPct: effectiveTargetPct,
        currentValue,
        currentPct,
        diffPct: currentPct - effectiveTargetPct,
        idealFutureValue,
        gapValue,
        assetCount: classAssets.length,
        classAssets
      };
    });

    const totalClassGap = rawClasses.reduce((acc, c) => acc + (c.isActive ? c.gapValue : 0), 0);

    const classPlan = rawClasses.map((cls) => {
      const suggestedBudget =
        !cls.isActive || budget <= 0
          ? 0
          : totalClassGap > 0
          ? (cls.gapValue / totalClassGap) * budget
          : (budget * cls.targetPct) / 100;
      return {
        ...cls,
        suggestedBudget
      };
    });

    // Passo 2: dentro de cada classe ATIVA com ativos incluídos, usa % manual definido pelo usuário ou nota manual das 11 perguntas
    const allocations = [];
    let totalAllocatedInShares = 0;
    let totalAllocatedInDirectClasses = 0;

    classPlan.forEach((cls) => {
      if (!cls.isActive) return;
      const list = cls.classAssets.filter((a) => !a.excludeFromRebalance);
      if (list.length === 0) {
        totalAllocatedInDirectClasses += cls.suggestedBudget;
        return;
      }

      const sumManualWeights = list.reduce((acc, a) => acc + a.manualWeight, 0);
      const useManualClassWeights = sumManualWeights > 0;
      const sumScoreWeights = list.reduce((acc, a) => acc + a.autoWeight, 0);

      // Se nenhum ativo da classe tem % manual nem nota >= 2 ainda, divide igualmente entre ativos sem nota negativa
      const fallbackEqualEligible =
        !useManualClassWeights && sumScoreWeights === 0
          ? list.filter((a) => a.evalInfo.answeredCount === 0)
          : [];

      const effectiveWeightOf = (a) => {
        if (useManualClassWeights) return a.manualWeight;
        if (sumScoreWeights > 0) return a.autoWeight;
        return fallbackEqualEligible.some((f) => f.id === a.id) ? 1 : 0;
      };

      const effSum = list.reduce((acc, a) => acc + effectiveWeightOf(a), 0);
      const classProjectedVal = cls.currentValue + cls.suggestedBudget;

      const itemsWithGap = list.map((a) => {
        const w = effectiveWeightOf(a);
        const shareInClassPct = effSum > 0 ? (w / effSum) * 100 : 0;
        const targetPct = (cls.targetPct * shareInClassPct) / 100; // % alvo na carteira ativa
        const currentPct = activeCurrentVal > 0 ? (a.currentValue / activeCurrentVal) * 100 : 0;
        const idealFutureValue = (classProjectedVal * shareInClassPct) / 100;
        const gapValue = Math.max(0, idealFutureValue - a.currentValue);
        return {
          ...a,
          classTargetPct: cls.targetPct,
          classColor: cls.color,
          classShort: cls.short,
          classSuggestedBudget: cls.suggestedBudget,
          shareInClassPct,
          targetPct,
          currentPct,
          idealFutureValue,
          gapValue
        };
      });

      const totalAssetGap = itemsWithGap.reduce((acc, a) => acc + a.gapValue, 0);
      let classRemaining = cls.suggestedBudget;

      const classAllocs = itemsWithGap
        .map((a) => {
          if (cls.suggestedBudget <= 0 || effSum <= 0 || a.currPrice <= 0) {
            return { ...a, suggestedMoney: 0, suggestedShares: 0, actualSpent: 0 };
          }
          const rawMoney =
            totalAssetGap > 0
              ? (a.gapValue / totalAssetGap) * cls.suggestedBudget
              : (a.shareInClassPct / 100) * cls.suggestedBudget;
          const shares = Math.floor(rawMoney / a.currPrice);
          const spent = shares * a.currPrice;
          return { ...a, suggestedMoney: rawMoney, suggestedShares: shares, actualSpent: spent };
        })
        .sort((a, b) => b.evalInfo.score - a.evalInfo.score || b.gapValue - a.gapValue);

      classRemaining -= classAllocs.reduce((acc, a) => acc + a.actualSpent, 0);

      // Aproveita troco dentro da própria classe
      let boughtExtra = true;
      while (boughtExtra && classRemaining > 0) {
        boughtExtra = false;
        for (let i = 0; i < classAllocs.length; i++) {
          const item = classAllocs[i];
          if (item.targetPct > 0 && item.currPrice > 0 && item.currPrice <= classRemaining) {
            item.suggestedShares += 1;
            item.actualSpent += item.currPrice;
            classRemaining -= item.currPrice;
            boughtExtra = true;
          }
        }
      }

      const spentInClass = classAllocs.reduce((acc, a) => acc + a.actualSpent, 0);
      totalAllocatedInShares += spentInClass;
      cls.allocatedInShares = spentInClass;
      cls.remainingInClass = Math.max(0, cls.suggestedBudget - spentInClass);
      allocations.push(...classAllocs);
    });

    allocations.sort(
      (a, b) =>
        b.actualSpent - a.actualSpent ||
        b.evalInfo.score - a.evalInfo.score ||
        b.gapValue - a.gapValue
    );

    const totalAllocated = Number((totalAllocatedInShares + totalAllocatedInDirectClasses).toFixed(2));
    const remainingCash = Math.max(0, Number((budget - totalAllocated).toFixed(2)));

    return {
      budget,
      totalCurrentVal,
      activeCurrentVal,
      totalProjectedVal,
      activeClassesCount: activeClassesMeta.length,
      activeBaseTargetSum,
      classPlan,
      allocations,
      totalAllocated,
      totalAllocatedInShares,
      totalAllocatedInDirectClasses,
      remainingCash
    };
  }, [assets, evaluatedRfTitles, effectiveFixedIncome, rebalanceBudget, disabledAllocationClasses, customClassTargets]);

  const handleSaveInvestments = (e) => {
    e.preventDefault();
    setInvestments((prev) => ({
      ...prev,
      invested2025: parseMaskedBRL(invForm.invested2025),
      invested2026: parseMaskedBRL(invForm.invested2026),
      invested2027: parseMaskedBRL(invForm.invested2027),
      variableIncome: prev.syncB3Auto ? b3VariableTotal : parseMaskedBRL(invForm.variableIncome),
      fixedIncome: prev.syncRFAuto ? Number((rfTitlesCurrentTotal + b3FixedTotal).toFixed(2)) : parseMaskedBRL(invForm.fixedIncome)
    }));
    setEditingInv(false);
    triggerToast('Carteira consolidada atualizada!');
  };

  const handleSyncPortfolioFromB3 = () => {
    if (b3VariableTotal <= 0 && b3FixedTotal <= 0) {
      triggerToast('Cadastre posições com quantidade > 0 na Carteira B3 antes de sincronizar.', 'info');
      return;
    }
    const currentManual = Number(investments.variableIncome) || 0;
    const doSync = () => {
      setInvestments((prev) => ({
        ...prev,
        variableIncome: b3VariableTotal
      }));
      triggerToast(`Renda Variável sincronizada com a Carteira B3 (${formatBRL(b3VariableTotal)})!`);
    };

    if (Math.abs(currentManual - b3VariableTotal) >= 1 && !syncB3Auto) {
      requestConfirm({
        title: 'Sincronizar Renda Variável com a Carteira B3?',
        message: 'O valor manual de Renda Variável será atualizado pela soma atual das suas posições na Carteira B3.',
        detail: `Atual: ${formatBRL(currentManual)} → Carteira B3 (${b3VariableCount} ativo(s)): ${formatBRL(b3VariableTotal)}`,
        confirmLabel: 'Sim, sincronizar',
        tone: 'info',
        onConfirm: doSync
      });
    } else {
      doSync();
    }
  };

  const handleToggleAutoSyncB3 = () => {
    const nextAuto = !syncB3Auto;
    setInvestments((prev) => ({
      ...prev,
      syncB3Auto: nextAuto,
      variableIncome: nextAuto ? b3VariableTotal : prev.variableIncome
    }));
    triggerToast(
      nextAuto
        ? `Sincronização automática ativada! Renda Variável acompanha a B3 em tempo real (${formatBRL(b3VariableTotal)}).`
        : 'Modo manual ativado para Renda Variável.',
      nextAuto ? 'success' : 'info'
    );
  };

  const handleSyncRFFromTitles = () => {
    const targetRf = Number((rfTitlesCurrentTotal + b3FixedTotal).toFixed(2));
    if (targetRf <= 0) {
      triggerToast('Cadastre pelo menos um título de Renda Fixa antes de sincronizar.', 'info');
      return;
    }
    const currentManual = Number(investments.fixedIncome) || 0;
    const doSync = () => {
      setInvestments((prev) => ({
        ...prev,
        fixedIncome: targetRf
      }));
      triggerToast(`Renda Fixa sincronizada com seus títulos (${formatBRL(targetRf)})!`);
    };

    if (Math.abs(currentManual - targetRf) >= 1 && !syncRFAuto) {
      requestConfirm({
        title: 'Sincronizar Renda Fixa com seus Títulos?',
        message: 'O valor manual de Renda Fixa será atualizado pela soma estimada dos seus títulos cadastrados.',
        detail: `Atual: ${formatBRL(currentManual)} → Títulos RF (${rfTitlesCount}): ${formatBRL(targetRf)}`,
        confirmLabel: 'Sim, sincronizar RF',
        tone: 'info',
        onConfirm: doSync
      });
    } else {
      doSync();
    }
  };

  const handleToggleAutoSyncRF = () => {
    const nextAuto = !syncRFAuto;
    const targetRf = Number((rfTitlesCurrentTotal + b3FixedTotal).toFixed(2));
    setInvestments((prev) => ({
      ...prev,
      syncRFAuto: nextAuto,
      fixedIncome: nextAuto ? targetRf : prev.fixedIncome
    }));
    triggerToast(
      nextAuto
        ? `Auto RF ativado! Renda Fixa acompanha seus títulos em tempo real (${formatBRL(targetRf)}).`
        : 'Modo manual ativado para Renda Fixa.',
      nextAuto ? 'success' : 'info'
    );
  };

  const applyRfCategoryPreset = (cat) => {
    setRfCategory(cat);
    if (cat === 'Tesouro Selic') {
      setRfIndexer('SELIC');
      setRfRateValue('0,10');
      setRfTaxExempt(false);
    } else if (cat === 'Tesouro IPCA+') {
      setRfIndexer('IPCA');
      setRfRateValue('6,50');
      setRfTaxExempt(false);
    } else if (cat === 'Tesouro Prefixado') {
      setRfIndexer('PRE');
      setRfRateValue('13,50');
      setRfTaxExempt(false);
    } else if (cat === 'CDB') {
      setRfIndexer('CDI');
      setRfRateValue('105');
      setRfTaxExempt(false);
    } else if (cat === 'LCI / LCA') {
      setRfIndexer('CDI');
      setRfRateValue('92');
      setRfTaxExempt(true);
    }
  };

  const openNewRfModal = () => {
    setEditingRfId(null);
    setRfName('');
    applyRfCategoryPreset('Tesouro IPCA+');
    setRfInstitution('BTG');
    setRfInvested('');
    setRfManualCurr('');
    setRfStartDate(new Date().toISOString().slice(0, 10));
    setRfMaturityDate('2030-05-15');
    setShowRfModal(true);
  };

  const openEditRfModal = (title) => {
    setEditingRfId(title.id);
    setRfName(title.name || '');
    setRfCategory(title.category || 'Tesouro IPCA+');
    setRfInstitution(title.institution || 'BTG');
    setRfIndexer(title.indexer || 'IPCA');
    setRfRateValue(String(title.rateValue ?? '').replace('.', ','));
    setRfInvested(numberToMaskedBRL(title.investedAmount));
    setRfManualCurr(title.manualCurrentValue > 0 ? numberToMaskedBRL(title.manualCurrentValue) : '');
    setRfStartDate(title.startDate || new Date().toISOString().slice(0, 10));
    setRfMaturityDate(title.maturityDate || '2030-05-15');
    setRfTaxExempt(Boolean(title.taxExempt));
    setShowRfModal(true);
  };

  const handleSaveRfTitle = (e) => {
    e.preventDefault();
    const invested = parseMaskedBRL(rfInvested);
    const rateNum = parseFloat(String(rfRateValue || '0').replace(',', '.'));
    const manualVal = parseMaskedBRL(rfManualCurr);

    if (!rfName.trim() || invested <= 0 || isNaN(rateNum) || rateNum < 0) {
      triggerToast('Informe o nome, valor aplicado e taxa contratada válida.', 'error');
      return;
    }

    const payload = {
      name: rfName.trim(),
      category: rfCategory,
      institution: rfInstitution,
      indexer: rfIndexer,
      rateValue: Number(rateNum.toFixed(2)),
      investedAmount: invested,
      manualCurrentValue: manualVal > 0 ? manualVal : null,
      startDate: rfStartDate,
      maturityDate: rfMaturityDate,
      taxExempt: Boolean(rfTaxExempt)
    };

    if (editingRfId) {
      setFixedIncomeTitles((prev) => prev.map((t) => (t.id === editingRfId ? { ...t, ...payload } : t)));
      triggerToast(`Título "${payload.name}" atualizado!`);
    } else {
      setFixedIncomeTitles((prev) => [{ id: `rf-${Date.now()}`, ...payload }, ...prev]);
      triggerToast(`Título "${payload.name}" adicionado à Renda Fixa!`);
    }
    setShowRfModal(false);
  };

  const handleDeleteRfTitle = (title) => {
    const ev = evaluateFixedIncomeTitle(title, rfRates);
    requestConfirm({
      title: `Excluir título "${title.name}"?`,
      message: 'Tem certeza que deseja remover este título da sua carteira de Renda Fixa?',
      detail: `${title.category} • ${formatFixedIncomeRate(title)} • Atual est.: ${formatBRL(ev.currentValue)}`,
      confirmLabel: 'Sim, excluir título',
      tone: 'danger',
      onConfirm: () => {
        setFixedIncomeTitles((prev) => prev.filter((item) => item.id !== title.id));
        triggerToast(`Título "${title.name}" removido.`, 'info');
      }
    });
  };

  const handleRegisterPurchase = (e) => {
    e.preventDefault();
    const qty = parseFloat(String(buyQty).replace(',', '.'));
    const price = parseMaskedBRL(buyPrice);
    const dyVal = parseFloat(String(buyDY).replace(',', '.'));

    if (!buyTicker.trim() || isNaN(qty) || qty <= 0 || price <= 0) return;

    const cleanTicker = buyTicker.trim().toUpperCase();
    const todayStr = new Date().toLocaleDateString('pt-BR');
    const newOrder = { id: `p-${Date.now()}`, date: todayStr, quantity: qty, price };

    setAssets((prev) => {
      const existingIdx = prev.findIndex((a) => a.ticker === cleanTicker);
      if (existingIdx >= 0) {
        return prev.map((a, idx) => {
          if (idx !== existingIdx) return a;
          const oldQty = Number(a.quantity) || 0;
          const oldPaid = Number(a.paidPrice) || 0;
          const totalNewQty = oldQty + qty;
          const weightedAvg = totalNewQty > 0 ? ((oldQty * oldPaid) + (qty * price)) / totalNewQty : price;
          return {
            ...a,
            quantity: Number(totalNewQty.toFixed(6)),
            paidPrice: Number(weightedAvg.toFixed(2)),
            currentPrice: Number(a.currentPrice) > 0 ? a.currentPrice : price,
            dividendYield: !isNaN(dyVal) && dyVal > 0 ? dyVal : a.dividendYield,
            purchases: [newOrder, ...(a.purchases || [])]
          };
        });
      } else {
        return [
          {
            id: `ast-${Date.now()}`,
            ticker: cleanTicker,
            assetClass: buyClass,
            quantity: qty,
            paidPrice: price,
            currentPrice: price,
            dividendYield: !isNaN(dyVal) && dyVal > 0 ? dyVal : 0,
            dividendsReceived: 0,
            lastSync: null,
            criteriaAnswers: {},
            manualTargetPct: null,
            purchases: [newOrder],
            sales: []
          },
          ...prev
        ];
      }
    });

    const totalOrderAmount = Number((qty * price).toFixed(2));
    if (buyAlsoExpense && totalOrderAmount > 0 && onAddTransaction) {
      onAddTransaction({
        type: 'expense',
        year: Number(buyYear),
        month: Number(buyMonth),
        day: Number(buyDay) || new Date().getDate(),
        amount: totalOrderAmount,
        description: `Compra B3: ${qty} ${cleanTicker} (${formatBRLRaw(price)})`,
        category: 'Liberdade Financeira',
        account: buyAccount,
        paymentMethod: 'Pix / Débito',
        installments: 1,
        repeatUntilDec: false
      });
      triggerToast(`Compra de ${qty} ${cleanTicker} (${formatBRL(totalOrderAmount)}) lançada em Liberdade Financeira!`);
    } else {
      triggerToast(`Compra de ${qty} ${cleanTicker} registrada e Preço Médio atualizado!`);
    }
    setShowBuyModal(false);
  };

  const openSellModalFor = (asset) => {
    setSellModalAsset(asset);
    setSellQty('');
    setSellPrice(asset.currentPrice > 0 ? numberToMaskedBRL(asset.currentPrice) : '');
    setSellDate(new Date().toLocaleDateString('pt-BR'));
    setSellAlsoIncome(true);
    setSellAccount('BTG');
    setSellCategory('Renda extra');
    setSellMonth(selectedMonth);
    setSellYear(selectedYear);
    setSellDay(new Date().getDate());
  };

  const handleRegisterSale = (e) => {
    e.preventDefault();
    if (!sellModalAsset) return;
    const qSell = parseFloat(String(sellQty).replace(',', '.'));
    const pSell = parseMaskedBRL(sellPrice);
    const currentQty = Number(sellModalAsset.quantity) || 0;
    const avgPaid = Number(sellModalAsset.paidPrice) || 0;

    if (isNaN(qSell) || qSell <= 0 || qSell > currentQty || pSell <= 0) {
      triggerToast('Verifique a quantidade e o preço da venda.', 'error');
      return;
    }

    const totalSaleAmount = Number((qSell * pSell).toFixed(2));
    const realizedProfit = Number(((pSell - avgPaid) * qSell).toFixed(2));
    const remainingQty = Number((currentQty - qSell).toFixed(6));
    const saleRecord = {
      id: `s-${Date.now()}`,
      date: sellDate || new Date().toLocaleDateString('pt-BR'),
      quantity: qSell,
      sellPrice: pSell,
      avgCost: avgPaid,
      realizedProfit
    };

    setAssets((prev) =>
      prev.map((a) =>
        a.id === sellModalAsset.id
          ? {
              ...a,
              quantity: remainingQty,
              paidPrice: remainingQty === 0 ? 0 : a.paidPrice,
              sales: [saleRecord, ...(a.sales || [])]
            }
          : a
      )
    );

    if (sellAlsoIncome && totalSaleAmount > 0 && onAddTransaction) {
      onAddTransaction({
        type: 'income',
        year: Number(sellYear),
        month: Number(sellMonth),
        day: Number(sellDay) || new Date().getDate(),
        amount: totalSaleAmount,
        description: `Resgate/Venda B3: ${qSell} ${sellModalAsset.ticker} (${formatBRLRaw(pSell)})`,
        category: sellCategory || 'Renda extra',
        account: sellAccount,
        paymentMethod: 'Pix / Débito',
        installments: 1,
        repeatUntilDec: false
      });
      triggerToast(
        `Venda de ${qSell} ${sellModalAsset.ticker} (${formatBRL(totalSaleAmount)}) lançada como Receita (${realizedProfit >= 0 ? 'Lucro' : 'Prejuízo'} ${formatBRL(realizedProfit)})!`
      );
    } else {
      triggerToast(
        `Venda de ${qSell} ${sellModalAsset.ticker}: ${realizedProfit >= 0 ? 'Lucro' : 'Prejuízo'} de ${formatBRL(realizedProfit)}!`
      );
    }
    setSellModalAsset(null);
  };

  const handleQuickUpdateAssetField = (id, field, rawVal) => {
    if (field === 'paidPrice' || field === 'currentPrice') {
      const parsedMoney = parseMaskedBRL(rawVal);
      setAssets((prev) => prev.map((a) => (a.id === id ? { ...a, [field]: parsedMoney } : a)));
      return;
    }
    const parsed = parseFloat(String(rawVal).replace(',', '.'));
    setAssets((prev) => prev.map((a) => (a.id === id ? { ...a, [field]: isNaN(parsed) ? 0 : parsed } : a)));
  };

  const handleDeleteAsset = (id, ticker) => {
    const assetObj = assets.find((a) => a.id === id);
    const qty = Number(assetObj?.quantity) || 0;
    const currVal = qty * (Number(assetObj?.currentPrice) || 0);
    const detailText =
      qty > 0
        ? `${ticker} • ${qty} cota(s) (${formatBRL(currVal)}). Histórico de compras, vendas e nota fundamentalista serão apagados.`
        : `${ticker} (Radar). Critérios e avaliação fundamentalista serão apagados.`;

    requestConfirm({
      title: `Excluir ativo ${ticker}?`,
      message: 'Tem certeza que deseja remover este ativo da sua Carteira B3?',
      detail: detailText,
      confirmLabel: 'Sim, excluir ativo',
      tone: 'danger',
      onConfirm: () => {
        setAssets((prev) => prev.filter((a) => a.id !== id));
        setSelectedAssetModalId((curr) => (curr === id ? null : curr));
        setSelectedRebalanceAssetId((curr) => (curr === id ? null : curr));
        triggerToast(`Ativo ${ticker} removido.`, 'info');
      }
    });
  };

  const handleAddLoan = (e) => {
    e.preventDefault();
    const val = parseMaskedBRL(newLoanAmount);
    if (!newLoanDesc.trim() || val <= 0) return;
    const item = {
      id: `ln-${Date.now()}`,
      date: new Date().toLocaleDateString('pt-BR'),
      person: 'Acerto / Empréstimo',
      description: newLoanDesc.trim(),
      amount: val,
      direction: newLoanDir
    };
    setLoans((prev) => [item, ...prev]);
    setNewLoanDesc('');
    setNewLoanAmount('');
    triggerToast('Movimentação de empréstimo registrada!');
  };

  const openNewGoalModal = () => {
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalSaved('');
    setGoalDeadline('');
    setGoalColor('#00A933');
    setShowGoalModal(true);
  };

  const openEditGoalModal = (g) => {
    setEditingGoalId(g.id);
    setGoalTitle(g.title);
    setGoalTarget(numberToMaskedBRL(g.targetAmount));
    setGoalSaved(numberToMaskedBRL(g.savedAmount));
    setGoalDeadline(g.deadline || '');
    setGoalColor(g.color || '#00A933');
    setShowGoalModal(true);
  };

  const handleSaveGoal = (e) => {
    e.preventDefault();
    const target = parseMaskedBRL(goalTarget);
    const saved = parseMaskedBRL(goalSaved);
    if (!goalTitle.trim() || target <= 0) return;

    if (editingGoalId) {
      setGoals((prev) =>
        prev.map((g) =>
          g.id === editingGoalId
            ? { ...g, title: goalTitle.trim(), targetAmount: target, savedAmount: saved, deadline: goalDeadline.trim(), color: goalColor }
            : g
        )
      );
      triggerToast('Meta atualizada!');
    } else {
      setGoals((prev) => [
        {
          id: `goal-${Date.now()}`,
          title: goalTitle.trim(),
          targetAmount: target,
          savedAmount: saved,
          deadline: goalDeadline.trim(),
          color: goalColor
        },
        ...prev
      ]);
      triggerToast(`Meta "${goalTitle.trim()}" criada!`);
    }
    setShowGoalModal(false);
  };

  const openDepositModal = (goal, type = 'add') => {
    setDepositGoal(goal);
    setDepositType(type);
    setDepositAmount('');
    setDepositAlsoExpense(type === 'add');
  };

  const handleConfirmDeposit = (e) => {
    e.preventDefault();
    if (!depositGoal) return;
    const val = parseMaskedBRL(depositAmount);
    if (val <= 0) return;

    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== depositGoal.id) return g;
        const nextSaved = depositType === 'add'
          ? (Number(g.savedAmount) || 0) + val
          : Math.max(0, (Number(g.savedAmount) || 0) - val);
        return { ...g, savedAmount: Number(nextSaved.toFixed(2)) };
      })
    );

    if (depositType === 'add' && depositAlsoExpense && onAddTransaction) {
      onAddTransaction({
        type: 'expense',
        year: selectedYear,
        month: selectedMonth,
        day: new Date().getDate(),
        amount: val,
        description: `Aporte Meta: ${depositGoal.title}`,
        category: 'Metas',
        account: 'Outros',
        paymentMethod: 'Pix / Débito',
        installments: 1,
        repeatUntilDec: false
      });
    } else {
      triggerToast(
        depositType === 'add'
          ? `+${formatBRL(val)} guardado em "${depositGoal.title}"!`
          : `-${formatBRL(val)} resgatado de "${depositGoal.title}".`
      );
    }

    setDepositGoal(null);
  };

  return {
    editingInv, setEditingInv, invForm, setInvForm, isSyncingB3, syncProgress, showB3ApiModal, setShowB3ApiModal,
    brapiTokenInput, setBrapiTokenInput, hasBrapiToken, isTestingB3Api, b3TestResult, setB3TestResult, b3OfflineReport, setB3OfflineReport,
    showBuyModal, setShowBuyModal, buyTicker, setBuyTicker, buyClass, setBuyClass, buyQty, setBuyQty,
    buyPrice, setBuyPrice, buyDY, setBuyDY, buyAlsoExpense, setBuyAlsoExpense, buyAccount, setBuyAccount,
    buyMonth, setBuyMonth, buyYear, buyDay, setBuyDay, selectedAssetModalId, setSelectedAssetModalId, selectedRebalanceAssetId, setSelectedRebalanceAssetId, sellModalAsset,
    setSellModalAsset, sellQty, setSellQty, sellPrice, setSellPrice, sellDate, setSellDate, sellAlsoIncome,
    setSellAlsoIncome, sellAccount, setSellAccount, sellCategory, setSellCategory, sellMonth, setSellMonth, sellYear,
    sellDay, setSellDay, evalModalAsset, setEvalModalAsset, evalAnswers, setEvalAnswers, evalLastUpdated, isPullingEvalB3,
    showRadarModal, setShowRadarModal, radarTicker, setRadarTicker, radarClass, setRadarClass, radarPrice, setRadarPrice,
    radarAnswers, setRadarAnswers, isFetchingRadar, radarLookupInfo, setRadarLookupInfo, showScoreGuideModal, setShowScoreGuideModal, rebalanceBudget,
    setRebalanceBudget, rebalanceMode, setRebalanceMode, evolutionScope, setEvolutionScope, dividendModalAsset, setDividendModalAsset, divAmount,
    setDivAmount, divType, setDivType, divMonth, setDivMonth, divYear, setDivYear, divDay,
    setDivDay, divAccount, setDivAccount, divAlsoIncome, setDivAlsoIncome, showProvisionModal, setShowProvisionModal, provAssetId,
    setProvAssetId, provType, setProvType, provPerShare, provAmount, setProvAmount, provDataCom, setProvDataCom,
    provPayDate, setProvPayDate, provAccount, setProvAccount, isSyncingDividends, divSyncProgress, isFetchingSingleProv, showGoalModal,
    setShowGoalModal, editingGoalId, goalTitle, setGoalTitle, goalTarget, setGoalTarget, goalSaved, setGoalSaved,
    goalDeadline, setGoalDeadline, goalColor, setGoalColor, depositGoal, setDepositGoal, depositAmount, setDepositAmount,
    depositType, depositAlsoExpense, setDepositAlsoExpense, newLoanDesc, setNewLoanDesc, newLoanAmount, setNewLoanAmount, newLoanDir,
    setNewLoanDir, showRfRatesPanel, setShowRfRatesPanel, isSyncingRfRates, handleSyncRfRates, showRfModal, setShowRfModal, editingRfId,
    setEditingRfId, rfName, setRfName, rfCategory, setRfCategory, rfInstitution, setRfInstitution, rfIndexer,
    setRfIndexer, rfRateValue, setRfRateValue, rfInvested, setRfInvested, rfManualCurr, setRfManualCurr, rfStartDate,
    setRfStartDate, rfMaturityDate, setRfMaturityDate, rfTaxExempt, setRfTaxExempt, editingMilestones, setEditingMilestones, newMilestoneInput,
    setNewMilestoneInput, wealthSubTab, setWealthSubTab, assetViewFilter, setAssetViewFilter, provExpanded, setProvExpanded, rfTitlesExpanded,
    setRfTitlesExpanded, showAllocationConfigModal, setShowAllocationConfigModal, customClassTargets, handleToggleAllocationClass, handleUpdateClassTargetPct, handleResetClassTargets, handleToggleAssetInRebalance, syncB3Auto, syncRFAuto, effectiveVariableIncome, effectiveFixedIncome, b3VariableTotal, b3FixedTotal,
    rfTitlesCurrentTotal, rfTitlesNetTotal, rfTitlesInvestedTotal, rfTitlesMonthlyYield, totalInvestedAportes, totalCurrentPortfolio, portfolioGain, wealthMilestoneStats,
    handleAddWealthMilestone, handleRemoveWealthMilestone, handleResetWealthMilestones, evaluatedRfTitles, assetsSummary, goalsSummary, loanStats, wealthEvolutionSeries,
    openDividendModal, handleConfirmDividendIncome, openProvisionModalFor, handleProvPerShareChange, handleSaveProvisionedDividend, handleDeleteProvisionedDividend, handleReceiveProvisionedDividend, handleSyncProvisionedDividends,
    handleFetchSingleProvision, handleSyncB3Quotes, handleSaveBrapiToken, handleTestB3Connection, openBuyModalFor, openEvalModalFor, handleAutoFillCriteriaFromB3, handleAddRadarAsset,
    handleSaveAssetEvaluation, handleLookupRadarTicker, rebalancePlan, handleSaveInvestments, handleSyncPortfolioFromB3, handleToggleAutoSyncB3, handleSyncRFFromTitles, handleToggleAutoSyncRF,
    applyRfCategoryPreset, openNewRfModal, openEditRfModal, handleSaveRfTitle, handleDeleteRfTitle, handleRegisterPurchase, openSellModalFor, handleRegisterSale,
    handleQuickUpdateAssetField, handleDeleteAsset, handleAddLoan, openNewGoalModal, openEditGoalModal, handleSaveGoal, openDepositModal, handleConfirmDeposit
  };
}
