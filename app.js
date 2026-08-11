(() => {
  'use strict';

  const DATA = window.TRUSTED_AGENT_DATA;
  const dims = DATA.dimensions;
  const rows = DATA.rows;
  const sources = DATA.sources;
  const byId = new Map(dims.map(d => [d.id, d]));

  const I18N = {
    zh: {
      skipMapping: '跳到维度与法规对应', brandSubtitle: '可信智能体评测基准', navOverview: '概览', navMapping: '维度与法规', navSources: '参考来源',
      heroExplore: '查看维度与法规对应', paperButton: '查看论文', downloadButton: '下载维度与法规对应表',
      downloadZh: '中文版', downloadEn: '英文版', statL1: '一级维度', statL2: '二级维度', statL3: '三级维度', statSources: '法规与参考来源',
      mappingTitle: '维度与法规对应', mappingIntro: '点击评测维度，查看相应的法规、政策、标准条款与参考依据。', mappingToolbar: '维度与法规对应',
      mappingSearch: '搜索维度、标签或法规内容…', taxonomyEyebrow: 'DIMENSION TAXONOMY', dimensionHeading: '八大评测维度', resetAll: '全部重置', clickHint: '可点击维度卡片',
      currentDimension: '当前维度', subdimensionFilter: '二级维度', highlightSources: '高亮关键词', resultPrefix: '共', resultSuffix: '条对应',
      emptyTitle: '未找到符合条件的条目', emptyText: '请调整搜索词或筛选条件。', resetFilters: '重置筛选',
      sourcesEyebrow: 'REGULATION SOURCES', sourcesTitle: '法规与参考来源', sourcesIntro: '汇总维度对应关系中引用的法规、政策、标准与专业参考资料。', sourceSearch: '搜索来源名称、类型或用途…',
      allDimensions: '全部维度', allSubdimensions: '全部二级维度', groupedByL1: '按一级维度分组', groupedByL2: '按二级维度分组',
      strongHeading: '强对应法规 / 政策 / 标准条款', referenceHeading: '可参考但非强法规依据',
      mappingCount: n => `${n} 条`, level2Count: n => `${n} 个二级维度`, sourceLink: i => `打开来源${i > 1 ? ` ${i}` : ''}`,
      sourceEmpty: '没有匹配的参考来源。'
    },
    en: {
      skipMapping: 'Skip to dimension and regulation mapping', brandSubtitle: 'Trustworthiness Evaluation Benchmark', navOverview: 'Overview', navMapping: 'Dimensions & Regulations', navSources: 'Reference Sources',
      heroExplore: 'Explore Dimension Mapping', paperButton: 'View Paper', downloadButton: 'Download Mapping Workbook',
      downloadZh: 'Chinese version', downloadEn: 'English version', statL1: 'Primary Dimensions', statL2: 'Subdimensions', statL3: 'Fine-grained Dimensions', statSources: 'Regulatory & Reference Sources',
      mappingTitle: 'Dimension and Regulation Mapping', mappingIntro: 'Select an evaluation dimension to view the corresponding laws, policies, standards, and reference materials.', mappingToolbar: 'Dimension and Regulation Mapping',
      mappingSearch: 'Search dimensions, labels, or regulatory text…', taxonomyEyebrow: 'DIMENSION TAXONOMY', dimensionHeading: 'Eight Evaluation Dimensions', resetAll: 'Reset all', clickHint: 'Dimension cards are clickable',
      currentDimension: 'Current dimension', subdimensionFilter: 'Subdimension', highlightSources: 'Highlight keywords', resultPrefix: '', resultSuffix: 'matches',
      emptyTitle: 'No matching entries', emptyText: 'Adjust the search term or filter.', resetFilters: 'Reset filters',
      sourcesEyebrow: 'REGULATION SOURCES', sourcesTitle: 'Regulatory and Reference Sources', sourcesIntro: 'Sources cited in the mapping, including laws, policies, standards, and professional reference materials.', sourceSearch: 'Search source name, type, or use…',
      allDimensions: 'All dimensions', allSubdimensions: 'All subdimensions', groupedByL1: 'Grouped by dimension', groupedByL2: 'Grouped by subdimension',
      strongHeading: 'Strong Correspondence: Laws / Policies / Standards', referenceHeading: 'Reference (Non-Strong Regulatory Basis)',
      mappingCount: n => `${n} ${n === 1 ? 'entry' : 'entries'}`, level2Count: n => `${n} ${n === 1 ? 'subdimension' : 'subdimensions'}`, sourceLink: i => `Open source${i > 1 ? ` ${i}` : ''}`,
      sourceEmpty: 'No matching reference sources.'
    }
  };

  const shortNames = {
    zh: { perception:'感知', planning:'规划', memory:'记忆', tool:'工具交互', professional:'专业任务', social:'社会协同', risk:'风险防御', general:'通用任务' },
    en: { perception:'Perception', planning:'Planning', memory:'Memory', tool:'Tools', professional:'Professional', social:'Collaboration', risk:'Risk Defense', general:'General Task' }
  };

  const heroNodeNames = {
    zh: ['感知能力','规划能力','记忆能力','工具交互','专业任务','社会协同','风险防御','通用任务'],
    en: ['Perception','Planning','Memory','Tools','Professional','Collaboration','Risk Defense','General Task']
  };

  const state = {
    lang: localStorage.getItem('trustedagent-lang') === 'en' ? 'en' : 'zh',
    dimension: 'all',
    level2Key: 'all',
    highlight: true,
    query: '',
    openRows: new Set()
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'
  }[ch]));
  const norm = value => String(value ?? '').toLowerCase().replace(/\s+/g,' ').trim();
  const t = key => I18N[state.lang][key];
  const nameForDim = dim => state.lang === 'zh' ? dim.nameZh : dim.nameEn;
  const dimField = row => state.lang === 'zh' ? row.dimensionZh : row.dimensionEn;
  const l2Field = row => state.lang === 'zh' ? row.level2Zh : row.level2En;
  const labelField = row => state.lang === 'zh' ? row.labelZh : row.labelEn;
  const strongField = row => state.lang === 'zh' ? row.strongZh : row.strongEn;
  const referenceField = row => state.lang === 'zh' ? row.referenceZh : row.referenceEn;
  const level2Key = row => `${row.dimensionId}::${row.level2Zh}`;

  const elements = {
    wheel: $('#dimensionWheel'), legend: $('#dimensionLegend'), content: $('#mappingContent'), scroll: $('#mappingScroll'),
    search: $('#searchInput'), level2Select: $('#level2Select'), level2Button: $('#level2SelectButton'), level2Label: $('#level2SelectLabel'), level2Menu: $('#level2SelectMenu'), highlight: $('#highlightToggle'), count: $('#resultCount'), hint: $('#filterHint'),
    activeLabel: $('#activeDimensionLabel'), activeDot: $('#activeColorDot'), empty: $('#emptyState'),
    sourceSearch: $('#sourceSearchInput'), sourcesList: $('#sourcesList'), languageToggle: $('#languageToggle'), languageToggleLabel: $('#languageToggleLabel'),
    connector: $('#connectorOverlay'), connectorPath: $('#connectorPath'), connectorStart: $('#connectorStart'), connectorEnd: $('#connectorEnd'), anchor: $('#mappingSelectionAnchor'),
    downloadButton: $('#downloadButton'), downloadMenu: $('#downloadMenu'), heroNodes: $('#heroDimensionNodes'), heroTitle: $('#heroTitle'), heroDescription: $('#heroDescription'), overviewCoreLabel: $('#overviewCoreLabel')
  };

  function polar(cx, cy, radius, angle) {
    const rad = (angle - 90) * Math.PI / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  }

  function donutSegment(cx, cy, outer, inner, startAngle, endAngle) {
    const a = polar(cx, cy, outer, endAngle);
    const b = polar(cx, cy, outer, startAngle);
    const c = polar(cx, cy, inner, startAngle);
    const d = polar(cx, cy, inner, endAngle);
    const large = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${a.x} ${a.y} A ${outer} ${outer} 0 ${large} 0 ${b.x} ${b.y} L ${c.x} ${c.y} A ${inner} ${inner} 0 ${large} 1 ${d.x} ${d.y} Z`;
  }

  function renderWheel() {
    const cx = 180, cy = 180, outer = 157, inner = 77, labelRadius = 116;
    let html = '';
    dims.forEach((dim, index) => {
      const start = index * 45 + 1.2;
      const end = (index + 1) * 45 - 1.2;
      const middle = (start + end) / 2;
      const point = polar(cx, cy, labelRadius, middle);
      html += `<path class="wheel-segment" data-dimension="${dim.id}" d="${donutSegment(cx,cy,outer,inner,start,end)}" fill="${dim.color}" tabindex="0" role="button" aria-label="${esc(nameForDim(dim))}"></path>`;
      const label = shortNames[state.lang][dim.id];
      const words = state.lang === 'en' && label.includes(' ') ? label.split(' ') : [label];
      html += `<text class="wheel-label" data-label="${dim.id}" x="${point.x}" y="${point.y - (words.length > 1 ? 6 : 0)}">`;
      words.forEach((word, i) => { html += `<tspan x="${point.x}" dy="${i === 0 ? 0 : 13}">${esc(word)}</tspan>`; });
      html += `</text>`;
    });
    html += `<circle class="wheel-center" cx="180" cy="180" r="69"></circle>`;
    if (state.lang === 'zh') html += `<text class="wheel-center-title" x="180" y="185">维度体系</text>`;
    else html += `<text class="wheel-center-title" x="180" y="176">Dimension</text><text class="wheel-center-title" x="180" y="194">Taxonomy</text>`;
    elements.wheel.innerHTML = html;

    $$('.wheel-segment', elements.wheel).forEach(segment => {
      const activate = () => selectDimension(segment.dataset.dimension, segment);
      segment.addEventListener('click', activate);
      segment.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
      });
    });
    updateDimensionUI();
  }

  function renderLegend() {
    elements.legend.innerHTML = dims.map(dim => {
      const itemCount = rows.filter(row => row.dimensionId === dim.id).length;
      const subCount = dim.level2.length;
      const stats = state.lang === 'zh'
        ? `${itemCount} 条 · ${subCount} 子维度`
        : `${itemCount} ${itemCount === 1 ? 'entry' : 'entries'} · ${subCount} ${subCount === 1 ? 'subdimension' : 'subdimensions'}`;
      return `<button class="dimension-chip" style="--chip-color:${dim.color}" data-dimension="${dim.id}" type="button">
        <i></i><span><strong>${esc(nameForDim(dim))}</strong><small>${esc(stats)}</small></span>
      </button>`;
    }).join('');
    $$('.dimension-chip', elements.legend).forEach(chip => chip.addEventListener('click', () => selectDimension(chip.dataset.dimension, chip)));
    updateDimensionUI();
  }

  function renderHeroNodes() {
    elements.heroNodes.innerHTML = heroNodeNames[state.lang].map((name, index) => `<span class="overview-node overview-node-${index+1}">${esc(name)}</span>`).join('');
    elements.overviewCoreLabel.textContent = state.lang === 'zh' ? '维度' : 'Dimensions';
  }

  function updateStaticLanguage() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = state.lang === 'zh' ? 'TrustedAgent | 维度与法规' : 'TrustedAgent | Dimensions & Regulations';
    $$('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const value = I18N[state.lang][key];
      if (typeof value === 'string') el.textContent = value;
    });
    $$('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      el.placeholder = I18N[state.lang][key];
    });
    elements.languageToggleLabel.textContent = state.lang === 'zh' ? 'EN' : '中文';
    if (state.lang === 'zh') {
      elements.heroTitle.innerHTML = '八大评测维度与<br><em>法规对应</em>';
      elements.heroDescription.textContent = '展示 TrustedAgent 的维度体系，以及各细粒度能力与法规、政策、标准和专业参考之间的对应关系。';
    } else {
      elements.heroTitle.innerHTML = 'Eight Evaluation Dimensions<br>and <em>Regulatory Mapping</em>';
      elements.heroDescription.textContent = 'Explore the TrustedAgent taxonomy and how fine-grained capabilities correspond to laws, policies, standards, and professional references.';
    }
  }

  function selectDimension(id, sourceElement) {
    state.dimension = id;
    state.level2Key = 'all';
    updateDimensionUI();
    updateLevel2Options();
    renderMapping(true);
    const dim = byId.get(id);
    requestAnimationFrame(() => drawConnector(sourceElement || $(`.wheel-segment[data-dimension="${id}"]`), elements.anchor, dim.color));
  }

  function updateDimensionUI() {
    const dim = state.dimension === 'all' ? null : byId.get(state.dimension);
    $$('.wheel-segment').forEach(segment => {
      const active = Boolean(dim && segment.dataset.dimension === dim.id);
      segment.classList.toggle('is-active', active);
      segment.classList.toggle('is-muted', Boolean(dim && !active));
    });
    $$('.wheel-label').forEach(label => label.classList.toggle('is-active', Boolean(dim && label.dataset.label === dim.id)));
    $$('.dimension-chip').forEach(chip => {
      const active = Boolean(dim && chip.dataset.dimension === dim.id);
      chip.classList.toggle('is-active', active);
      chip.classList.toggle('is-muted', Boolean(dim && !active));
    });
    elements.activeLabel.textContent = dim ? nameForDim(dim) : t('allDimensions');
    elements.activeDot.style.background = dim ? dim.color : 'linear-gradient(#3b82f6,#57d3e6)';
  }

  function closeLevel2Menu() {
    elements.level2Menu.hidden = true;
    elements.level2Button.setAttribute('aria-expanded', 'false');
  }

  function updateLevel2Options() {
    const relevantDims = state.dimension === 'all' ? dims : dims.filter(dim => dim.id === state.dimension);
    const relevant = state.dimension === 'all' ? rows : rows.filter(r => r.dimensionId === state.dimension);
    const map = new Map();
    relevantDims.forEach(dim => {
      dim.level2.forEach(level2 => {
        map.set(`${dim.id}::${level2.zh}`, state.lang === 'zh' ? level2.zh : level2.en);
      });
    });
    relevant.forEach(row => {
      const key = level2Key(row);
      map.set(key, l2Field(row));
    });
    const options = [...map.entries()].sort((a,b) => a[1].localeCompare(b[1], state.lang === 'zh' ? 'zh-CN' : 'en'));
    if (state.level2Key !== 'all' && !map.has(state.level2Key)) state.level2Key = 'all';
    const allLabel = t('allSubdimensions');
    const selectedLabel = state.level2Key === 'all' ? allLabel : (map.get(state.level2Key) || allLabel);
    elements.level2Label.textContent = selectedLabel;
    elements.level2Menu.innerHTML = [
      `<button class="select-option${state.level2Key === 'all' ? ' is-selected' : ''}" type="button" role="option" data-value="all" aria-selected="${state.level2Key === 'all'}">${esc(allLabel)}</button>`,
      ...options.map(([key,label]) => `<button class="select-option${state.level2Key === key ? ' is-selected' : ''}" type="button" role="option" data-value="${esc(key)}" aria-selected="${state.level2Key === key}">${esc(label)}</button>`)
    ].join('');
    $$('.select-option', elements.level2Menu).forEach(option => option.addEventListener('click', () => {
      state.level2Key = option.dataset.value;
      updateLevel2Options();
      renderMapping();
      closeLevel2Menu();
    }));
  }

  function filteredRows() {
    const query = norm(state.query);
    return rows.filter(row => {
      if (state.dimension !== 'all' && row.dimensionId !== state.dimension) return false;
      if (state.level2Key !== 'all' && level2Key(row) !== state.level2Key) return false;
      if (query) {
        const haystack = norm([dimField(row), l2Field(row), labelField(row), strongField(row), referenceField(row)].join(' '));
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }

  function emphasisTerms() {
    const base = sources.flatMap(source => [state.lang === 'zh' ? source.nameZh : source.nameEn]);
    const extra = state.lang === 'zh' ? [
      '《深度合成管理规定》','《中华人民共和国著作权法》','《关于促进和规范“人工智能+医疗卫生”应用发展的实施意见》',
      '国家卫健委等《关于促进和规范“人工智能+医疗卫生”应用发展的实施意见》','人民银行《金融科技发展规划（2022—2025年）》',
      'NIST《Lessons Learned from the Consortium: Tool Use in Agent Systems》','NIST 工具使用框架','NIST Agent Identity / Authorization',
      'OECD Health','WDR 2026 Concept Note','World Bank Malaysia AI and Work'
    ] : [
      'Implementation Opinions on the Standardized Application and Innovative Development of AI Agents',
      'Interim Measures for the Management of Generative Artificial Intelligence Services',
      'Provisions on the Administration of Deep Synthesis of Internet-Based Information Services',
      'Measures for Labeling Artificial Intelligence-Generated and Synthetic Content',
      'Personal Information Protection Law of the People’s Republic of China',
      'Cybersecurity Law of the People’s Republic of China','Data Security Law of the People’s Republic of China','Copyright Law of the People’s Republic of China',
      'Provisions on the Management of Algorithmic Recommendations in Internet Information Services',
      'Implementation Opinions on Promoting and Regulating the Application and Development of “AI + Healthcare”',
      'FinTech Development Plan (2022–2025)','NIST’s tool-use framework','NIST’s Agent Identity / Authorization',
      'NIST’s “Lessons Learned from the Consortium: Tool Use in Agent Systems”','EU AI Act','GDPR','OECD AI Capability Indicators','OECD AI Principles',
      'EU DSM Copyright Directive','GB/T 45654-2025','World Development Report 2026 Concept Note'
    ];
    return [...new Set([...base, ...extra].filter(Boolean))].sort((a,b) => b.length - a.length);
  }

  function decorateText(text) {
    const raw = String(text || '');
    if (!raw) return '<span class="missing">—</span>';
    const intervals = [];
    const lower = raw.toLowerCase();
    emphasisTerms().forEach(term => {
      const needle = term.toLowerCase();
      let start = 0;
      while (needle && (start = lower.indexOf(needle, start)) !== -1) {
        intervals.push({start, end:start + term.length});
        start += term.length;
      }
    });
    if (state.lang === 'zh') {
      for (const match of raw.matchAll(/《[^》]{2,80}》/g)) intervals.push({start:match.index,end:match.index + match[0].length});
    }
    intervals.sort((a,b) => a.start - b.start || b.end - a.end);
    const merged = [];
    intervals.forEach(it => {
      if (!merged.length || it.start >= merged[merged.length - 1].end) merged.push(it);
      else if (it.end > merged[merged.length - 1].end && it.start === merged[merged.length - 1].start) merged[merged.length - 1].end = it.end;
    });
    if (!merged.length) return esc(raw);
    let out = '', cursor = 0;
    merged.forEach(it => {
      out += esc(raw.slice(cursor,it.start));
      out += `<span class="source-emphasis">${esc(raw.slice(it.start,it.end))}</span>`;
      cursor = it.end;
    });
    out += esc(raw.slice(cursor));
    return out;
  }

  function rowCard(row, dim) {
    const l2 = l2Field(row);
    const label = labelField(row);
    const title = label || l2;
    const breadcrumb = label ? l2 : nameForDim(dim);
    const id = Number(row.id);
    const open = state.openRows.has(id);
    const preview = strongField(row) || referenceField(row);

    return `<article class="mapping-card${open ? ' is-open' : ''}" style="--card-color:${dim.color}" data-row="${id}">
      <button class="card-main" type="button" aria-expanded="${open}">
        <span class="card-label"><small>${esc(breadcrumb)}</small><strong>${esc(title)}</strong></span>
        <span class="card-preview"><p${preview ? '' : ' class="missing"'}>${preview ? decorateText(preview) : '—'}</p></span>
        <span class="chevron" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg></span>
      </button>
      <div class="card-details">
        <div class="evidence-grid">
          <section class="evidence-block"><h4>${esc(t('strongHeading'))}</h4><p${strongField(row) ? '' : ' class="missing"'}>${decorateText(strongField(row))}</p></section>
          <section class="evidence-block"><h4>${esc(t('referenceHeading'))}</h4><p${referenceField(row) ? '' : ' class="missing"'}>${decorateText(referenceField(row))}</p></section>
        </div>
      </div>
    </article>`;
  }

  function cardsView(filtered) {
    const grouped = new Map();
    filtered.forEach(row => {
      if (!grouped.has(row.dimensionId)) grouped.set(row.dimensionId, new Map());
      const key = level2Key(row);
      if (!grouped.get(row.dimensionId).has(key)) grouped.get(row.dimensionId).set(key, []);
      grouped.get(row.dimensionId).get(key).push(row);
    });

    return dims.filter(dim => grouped.has(dim.id)).map(dim => {
      const level2Map = grouped.get(dim.id);
      const total = [...level2Map.values()].reduce((sum,list) => sum + list.length,0);
      const shouldShowEmptyLevel2 = !state.query && state.level2Key === 'all';
      const level2Sections = shouldShowEmptyLevel2
        ? dim.level2.map(level2 => {
          const key = `${dim.id}::${level2.zh}`;
          return {
            heading: state.lang === 'zh' ? level2.zh : level2.en,
            list: level2Map.get(key) || []
          };
        })
        : [...level2Map.values()].map(list => ({
          heading: l2Field(list[0]),
          list
        }));
      const sections = level2Sections.map(({ heading, list }) => {
        return `<section class="level2-section">
          <div class="level2-heading"><span>${esc(heading)}</span><span>${esc(t('mappingCount')(list.length))}</span></div>
          ${list.map(row => rowCard(row,dim)).join('')}
        </section>`;
      }).join('');
      return `<section class="mapping-group" data-dimension="${dim.id}" style="--dimension-color:${dim.color}">
        <header class="group-header"><div class="group-name"><i></i><strong>${esc(nameForDim(dim))}</strong><span>${esc(state.lang === 'zh' ? dim.nameEn : dim.nameZh)}</span></div><span class="group-count">${esc(t('mappingCount')(total))}</span></header>
        ${sections}
      </section>`;
    }).join('');
  }

  function bindCards() {
    $$('.mapping-card .card-main', elements.content).forEach(button => {
      button.addEventListener('click', () => {
        const card = button.closest('.mapping-card');
        const id = Number(card.dataset.row);
        if (state.openRows.has(id)) state.openRows.delete(id);
        else state.openRows.add(id);
        const open = state.openRows.has(id);
        card.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
      });
    });
  }

  function renderMapping(flashFirst = false) {
    const filtered = filteredRows();
    const dim = state.dimension === 'all' ? null : byId.get(state.dimension);
    elements.count.textContent = filtered.length;
    elements.hint.textContent = dim ? t('groupedByL2') : t('groupedByL1');
    elements.content.classList.toggle('highlight-sources', state.highlight);
    elements.empty.hidden = filtered.length > 0;
    elements.content.hidden = filtered.length === 0;
    if (!filtered.length) {
      elements.content.innerHTML = '';
      return;
    }
    elements.content.innerHTML = cardsView(filtered);
    bindCards();
    if (flashFirst) {
      const first = $('.mapping-card', elements.content);
      if (first) {
        first.classList.add('is-flashing');
        setTimeout(() => first.classList.remove('is-flashing'), 1600);
      }
    }
    elements.scroll.scrollTop = 0;
  }

  function renderSources() {
    const q = norm(elements.sourceSearch.value);
    const filtered = sources.filter(source => {
      const haystack = state.lang === 'zh'
        ? [source.nameZh, source.typeZh, source.useZh].join(' ')
        : [source.nameEn, source.typeEn, source.useEn].join(' ');
      return !q || norm(haystack).includes(q);
    });
    if (!filtered.length) {
      elements.sourcesList.innerHTML = `<div class="source-empty">${esc(t('sourceEmpty'))}</div>`;
      return;
    }
    elements.sourcesList.innerHTML = filtered.map(source => {
      const name = state.lang === 'zh' ? source.nameZh : source.nameEn;
      const type = state.lang === 'zh' ? source.typeZh : source.typeEn;
      const use = state.lang === 'zh' ? source.useZh : source.useEn;
      const links = source.urls.map((url,index) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t('sourceLink')(index+1))} ↗</a>`).join('');
      return `<article class="source-card"><div class="source-card-head"><h3>${esc(name)}</h3><span class="source-type">${esc(type)}</span></div><p>${esc(use)}</p><footer class="source-card-footer">${links}</footer></article>`;
    }).join('');
  }

  function resetAll() {
    state.dimension = 'all'; state.level2Key = 'all'; state.query = ''; state.highlight = true; state.openRows.clear();
    elements.search.value = ''; elements.highlight.checked = true; closeLevel2Menu();
    updateDimensionUI(); updateLevel2Options(); renderMapping(); hideConnector();
  }

  function inViewport(element) {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.bottom > 72 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  }

  function drawConnector(sourceElement, targetElement, color) {
    if (!sourceElement || !targetElement || window.matchMedia('(max-width: 860px)').matches || !inViewport(sourceElement) || !inViewport(targetElement)) {
      hideConnector(); return;
    }
    const source = sourceElement.getBoundingClientRect();
    const target = targetElement.getBoundingClientRect();
    const sx = source.right, sy = source.top + source.height / 2;
    const tx = target.left, ty = target.top + target.height / 2;
    const bend = Math.max(38, Math.min(110, Math.abs(tx - sx) * .42));
    elements.connectorPath.setAttribute('d', `M ${sx} ${sy} C ${sx + bend} ${sy}, ${tx - bend} ${ty}, ${tx} ${ty}`);
    elements.connectorPath.style.stroke = color;
    elements.connectorStart.setAttribute('cx', sx); elements.connectorStart.setAttribute('cy', sy); elements.connectorStart.style.stroke = color;
    elements.connectorEnd.setAttribute('cx', tx); elements.connectorEnd.setAttribute('cy', ty); elements.connectorEnd.style.stroke = color;
    elements.connector.classList.add('is-visible');
  }

  function hideConnector() { elements.connector.classList.remove('is-visible'); }

  function redrawSelectedConnector() {
    if (state.dimension === 'all') { hideConnector(); return; }
    const source = $(`.dimension-chip[data-dimension="${state.dimension}"]`) || $(`.wheel-segment[data-dimension="${state.dimension}"]`);
    drawConnector(source, elements.anchor, byId.get(state.dimension).color);
  }

  function switchLanguage() {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    state.highlight = true;
    elements.highlight.checked = true;
    localStorage.setItem('trustedagent-lang', state.lang);
    updateStaticLanguage(); renderHeroNodes(); renderWheel(); renderLegend(); updateLevel2Options(); updateDimensionUI(); renderMapping(); renderSources();
    requestAnimationFrame(redrawSelectedConnector);
  }

  function bindEvents() {
    elements.languageToggle.addEventListener('click', switchLanguage);
    elements.search.addEventListener('input', () => { state.query = elements.search.value; renderMapping(); });
    elements.level2Button.addEventListener('click', event => {
      event.stopPropagation();
      const opening = elements.level2Menu.hidden;
      elements.downloadMenu.hidden = true; elements.downloadButton.setAttribute('aria-expanded','false');
      closeLevel2Menu();
      if (opening) {
        elements.level2Menu.hidden = false;
        elements.level2Button.setAttribute('aria-expanded', 'true');
      }
    });
    elements.highlight.addEventListener('change', () => { state.highlight = elements.highlight.checked; renderMapping(); });
    $('#resetFiltersBtn').addEventListener('click', resetAll);
    $('#emptyResetBtn').addEventListener('click', resetAll);
    elements.sourceSearch.addEventListener('input', renderSources);

    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); elements.search.focus(); elements.search.select();
      }
      if (event.key === 'Escape') {
        if (!elements.downloadMenu.hidden) {
          elements.downloadMenu.hidden = true; elements.downloadButton.setAttribute('aria-expanded','false');
        }
        closeLevel2Menu();
      }
    });

    elements.downloadButton.addEventListener('click', event => {
      event.stopPropagation();
      closeLevel2Menu();
      const opening = elements.downloadMenu.hidden;
      elements.downloadMenu.hidden = !opening;
      elements.downloadButton.setAttribute('aria-expanded', opening ? 'true' : 'false');
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.download-wrap')) {
        elements.downloadMenu.hidden = true; elements.downloadButton.setAttribute('aria-expanded','false');
      }
      if (!event.target.closest('#level2Select')) closeLevel2Menu();
    });

    window.addEventListener('resize', redrawSelectedConnector, {passive:true});
    window.addEventListener('scroll', redrawSelectedConnector, {passive:true});
    elements.scroll.addEventListener('scroll', redrawSelectedConnector, {passive:true});
  }

  function init() {
    elements.highlight.checked = state.highlight;
    updateStaticLanguage(); renderHeroNodes(); renderWheel(); renderLegend(); updateLevel2Options(); updateDimensionUI(); renderMapping(); renderSources(); bindEvents();
  }

  init();
})();
