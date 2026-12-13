/**
 * 应用路由、状态与页面模板。
 * 使用原生 DOM 字符串模板渲染页面，hashchange 驱动无服务端跳转；
 * 学习状态只写入浏览器 localStorage，所有展示内容来自本地 pinyin 数据模块。
 */
import {
  CATEGORIES,
  ENTRY_MAP,
  FINAL_GROUPS,
  PINYIN_ENTRIES,
  REGULAR_SYLLABLE_COLOR,
  getCategory,
  getDefaultTip,
  getEntriesByCategory,
  getEntryColor,
} from './data/pinyin';
import type { CategoryId, CategoryInfo, PinyinEntry } from './data/pinyin';

/** 已学会 id 数组的 localStorage 键；v1 后缀用于未来数据结构升级时隔离旧记录。 */
const LEARNED_STORAGE_KEY = 'pinyin-notebook-learned-v1';
/** 最近浏览拼音 id 的 localStorage 键，用于首页“继续学习”入口。 */
const LAST_STORAGE_KEY = 'pinyin-notebook-last-v1';

/**
 * 路由判别联合类型。
 * 分类和详情路由直接携带已验证的数据对象，后续模板无需再次处理无效 id。
 */
type Route =
  | { name: 'home' }
  | { name: 'category'; category: CategoryInfo }
  | { name: 'detail'; entry: PinyinEntry }
  | { name: 'not-found' };

/**
 * 获取唯一应用挂载节点。
 * 立即执行函数在初始化时验证 #app；若入口 HTML 被误改则尽早抛出明确错误，而不是静默空白。
 */
const app = (() => {
  /** HTML 中实际取得的挂载元素，可能为 null。 */
  const element = document.getElementById('app');
  if (!element) {
    throw new Error('找不到应用挂载节点 #app');
  }
  return element;
})();

/** 当前会话的已学会集合；Set 自动去重，初值来自经过本地数据校验的存储记录。 */
const learnedEntries = new Set<string>(readLearnedEntries());
/** 最近浏览的拼音 id；详情页渲染时更新，首页据此生成继续学习卡片。 */
let lastViewedId = readLastViewed();

/**
 * 读取已学会记录。
 * 将 JSON 解析结果先视为 unknown，再确认是数组并过滤掉非字符串和已不存在的拼音 id；
 * localStorage 被禁用、JSON 损坏或数据格式不符时返回空数组，保证页面仍能学习。
 */
function readLearnedEntries(): string[] {
  try {
    /** 原始 JSON 字符串；首次访问或键被清除时为 null。 */
    const stored = window.localStorage.getItem(LEARNED_STORAGE_KEY);
    if (!stored) {
      return [];
    }

    /** 不直接信任存储内容，先以 unknown 接收解析结果，再进行运行时类型检查。 */
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is string => typeof item === 'string' && ENTRY_MAP.has(item));
  } catch {
    return [];
  }
}

/** 读取并校验最近学习 id；空值、失效 id 或存储访问异常统一回退为 null。 */
function readLastViewed(): string | null {
  try {
    /** 最近学习 id 的原始字符串，随后通过 ENTRY_MAP 验证仍属于本地拼音表。 */
    const stored = window.localStorage.getItem(LAST_STORAGE_KEY);
    return stored && ENTRY_MAP.has(stored) ? stored : null;
  } catch {
    return null;
  }
}

/**
 * 安全写入单个本地存储值。
 * 隐私模式或容量限制导致的写入失败只影响持久化，不阻断当前会话内的状态更新。
 */
function writeLocalValue(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 隐私模式或存储空间不足时，保留当前会话内的学习状态。
  }
}

/**
 * 将当前 location.hash 解析为受支持的路由。
 * 支持空地址首页、#/category/{id} 分类页、#/detail/{id} 详情页；
 * 多余路径段、未知分类、未知拼音和非法编码均进入 not-found，无需服务端 rewrite。
 */
function getRoute(): Route {
  /** 去掉开头的 #、可选斜杠以及末尾斜杠，得到规范化路径。 */
  const path = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
  if (!path) {
    return { name: 'home' };
  }

  /** 以斜杠拆分路径，只有规定的两段式分类和详情地址会被接受。 */
  const parts = path.split('/');
  if (parts.length === 2 && parts[0] === 'category') {
    /** 解码并验证分类 id；验证失败时由条件表达式选择 404。 */
    const category = getCategory(decodeRoutePart(parts[1]));
    return category ? { name: 'category', category } : { name: 'not-found' };
  }

  if (parts.length === 2 && parts[0] === 'detail') {
    /** 从只读 Map 中查找解码后的拼音 id，例如 %C3%BC 会还原为 ü。 */
    const entry = ENTRY_MAP.get(decodeRoutePart(parts[1]));
    return entry ? { name: 'detail', entry } : { name: 'not-found' };
  }

  return { name: 'not-found' };
}

/** 解码 hash 路径片段；undefined、空字符串和畸形百分号编码都安全回退为空字符串。 */
function decodeRoutePart(part: string | undefined): string {
  if (!part) {
    return '';
  }

  try {
    return decodeURIComponent(part);
  } catch {
    return '';
  }
}

/** 生成详情页 hash 链接；encodeURIComponent 确保 ü 等非 ASCII 拼音可直接复制和刷新。 */
function entryHref(id: string): string {
  return `#/detail/${encodeURIComponent(id)}`;
}

/** 生成指定分类的列表页 hash 链接。 */
function categoryHref(id: CategoryId): string {
  return `#/category/${id}`;
}

/** 返回内联箭头 SVG；direction 决定使用右箭头还是左箭头，aria-hidden 避免重复朗读装饰。 */
function arrowIcon(direction: 'left' | 'right' = 'right'): string {
  /** SVG path 的线段指令，只改变方向，不复制两份完整 SVG。 */
  const path = direction === 'right' ? 'M5 12h14M13 6l6 6-6 6' : 'M19 12H5m6 6-6-6 6-6';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
}

/** 返回详情页“常用例字”使用的本地内联书本 SVG，不发起图片请求。 */
function bookIcon(): string {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z"/></svg>';
}

/**
 * 渲染公共页眉。
 * activeCategory 用于标记当前分类导航；progress 将已学数量换算为百分比角度，供进度圆环保留扩展。
 */
function renderHeader(activeCategory?: CategoryId): string {
  /** 全局学习完成百分比，四舍五入为整数。 */
  const progress = Math.round((learnedEntries.size / PINYIN_ENTRIES.length) * 100);
  return `
    <header class="site-header">
      <div class="header-inner">
        <a class="brand" href="#/" aria-label="拼音小练习首页">
          <span class="brand-mark" aria-hidden="true"><span>p</span><i></i><b></b></span>
          <span class="brand-name">拼音小练习<small>PINYIN NOTEBOOK</small></span>
        </a>
        <nav class="main-nav" aria-label="主导航">
          <a href="#/" ${!activeCategory ? 'aria-current="page"' : ''}>首页</a>
          ${CATEGORIES.map((category) => `
            <a href="${categoryHref(category.id)}" ${activeCategory === category.id ? 'aria-current="page"' : ''}>${category.shortTitle}</a>
          `).join('')}
        </nav>
        <a class="header-progress" href="#/" aria-label="已学会 ${learnedEntries.size} 个，共 ${PINYIN_ENTRIES.length} 个">
          <span class="progress-ring" style="--progress: ${progress * 3.6}deg"><span>${learnedEntries.size}</span></span>
          <span>我的进度<small>共 ${PINYIN_ENTRIES.length} 个</small></span>
        </a>
      </div>
    </header>
  `;
}

/** 渲染公共页脚，展示品牌口号、条目总量以及“本地学习、无需登录”的隐私说明。 */
function renderFooter(): string {
  return `
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-brand"><span class="footer-grid" aria-hidden="true">拼</span><span>一声一调，认真练好。</span></div>
        <p>63 个基础拼音 · 本地学习 · 无需登录</p>
      </div>
    </footer>
  `;
}

/** 用统一站点外壳、页眉、main 和页脚包裹路由页面内容，保证所有页面导航一致。 */
function renderPage(content: string, activeCategory?: CategoryId): string {
  return `
    <div class="site-shell">
      ${renderHeader(activeCategory)}
      <main id="main-content" class="main-content">${content}</main>
      ${renderFooter()}
    </div>
  `;
}

/**
 * 渲染分类首页。
 * 首屏提供学习入口和 ā/阿 示例；有最近记录时插入继续学习卡，随后展示三类目录和学习方法。
 */
function renderHome(): string {
  /** 从最近 id 还原完整条目；无效 id 已在读取阶段过滤。 */
  const lastViewed = lastViewedId ? ENTRY_MAP.get(lastViewedId) : undefined;
  /** 首页主体模板；例字总数实时从本地数组汇总，避免硬编码造成数据漂移。 */
  const content = `
    <section class="home-hero page-width">
      <div class="hero-copy">
        <p class="eyebrow"><span></span> 汉语拼音启蒙练习册</p>
        <h1>听清一个音，<br><em>写好一个字。</em></h1>
        <p class="hero-description">从声母、韵母到整体认读音节，在四线三格里读准拼音，在田字格里认识汉字。</p>
        <div class="hero-actions">
          <a class="button button-primary" href="${categoryHref('shengmu')}">从声母开始 ${arrowIcon()}</a>
          <a class="text-link" href="${categoryHref('yunmu')}">先看看韵母 <span>↗</span></a>
        </div>
        <div class="hero-note"><span class="note-line"></span><span>63 个基础拼音</span><i></i><span>${PINYIN_ENTRIES.reduce((total, item) => total + item.examples.length, 0)} 个常用例字</span></div>
      </div>
      <div class="hero-practice" aria-label="拼音 a 和汉字阿的书写示例">
        <div class="paper-tab">单韵母 · 01</div>
        <div class="paper-caption"><span>跟我读</span><b>ā · á · ǎ · à</b></div>
        <div class="demo-pinyin four-lines"><span>ā</span></div>
        <div class="demo-character character-grid"><span>阿</span></div>
        <div class="paper-word">阿姨 <span>ā yí</span></div>
        <span class="paper-corner" aria-hidden="true"></span>
        <span class="pencil" aria-hidden="true"><i></i></span>
      </div>
    </section>

    ${lastViewed ? renderContinueLearning(lastViewed) : ''}

    <section id="learning-categories" class="category-section page-width" aria-labelledby="category-title">
      <div class="section-heading">
        <div><p class="section-kicker">LEARNING DIRECTORY</p><h2 id="category-title">今天，想学哪一类？</h2></div>
        <p>选择一类，打开拼音小卡片。</p>
      </div>
      <div class="category-grid">
        ${CATEGORIES.map((category, index) => renderCategoryCard(category, index)).join('')}
      </div>
    </section>

    <section class="method-section">
      <div class="page-width">
        <div class="section-heading method-heading">
          <div><p class="section-kicker">A LITTLE PRACTICE</p><h2>每天三个小步骤</h2></div>
          <p>不着急，读准一个就是一个。</p>
        </div>
        <ol class="method-list">
          <li><span class="method-number">01</span><div class="method-icon method-icon-read" aria-hidden="true">a</div><h3>看一看</h3><p>认准拼音的字形，记住它的专属颜色。</p></li>
          <li><span class="method-number">02</span><div class="method-icon method-icon-speak" aria-hidden="true">ā</div><h3>读一读</h3><p>看清四线三格里的声调，把音读完整。</p></li>
          <li><span class="method-number">03</span><div class="method-icon method-icon-write" aria-hidden="true">字</div><h3>认一认</h3><p>把拼音和田字格里的汉字对应起来。</p></li>
        </ol>
      </div>
    </section>
  `;
  return renderPage(content);
}

/** 渲染首页“上次学到”卡片，使用条目固定色、类别名称、发音提示和详情链接。 */
function renderContinueLearning(entry: PinyinEntry): string {
  return `
    <section class="continue-panel page-width" aria-label="继续学习">
      <div class="continue-label"><span></span>上次学到</div>
      <a href="${entryHref(entry.id)}" class="continue-entry" style="--entry-color: ${getEntryColor(entry, true)}">
        <strong>${entry.id}</strong>
        <span><b>${getCategory(entry.category)?.title}</b><small>${getDefaultTip(entry)}</small></span>
        <i>继续学习 ${arrowIcon()}</i>
      </a>
    </section>
  `;
}

/**
 * 渲染首页单个分类目录卡。
 * entries 提供真实拼音预览，learnedCount 根据全局 Set 统计该类已学数量，index 生成 01/02/03 序号。
 */
function renderCategoryCard(category: CategoryInfo, index: number): string {
  /** 当前分类的全部本地条目。 */
  const entries = getEntriesByCategory(category.id);
  /** 当前分类中已存在于学习集合的条目数。 */
  const learnedCount = entries.filter((item) => learnedEntries.has(item.id)).length;
  return `
    <a class="category-card category-card-${category.id}" href="${categoryHref(category.id)}">
      <span class="category-topline"><i>0${index + 1}</i><b>${category.count} 个</b></span>
      <span class="category-icon" aria-hidden="true">${index === 0 ? 'b' : index === 1 ? 'a' : 'zhi'}</span>
      <strong>${category.title}</strong>
      <span class="category-description">${category.description}</span>
      <span class="category-preview">
        ${entries.slice(0, category.id === 'zhengti' ? 4 : 6).map((item) => `<i style="--entry-color: ${getEntryColor(item)}">${item.id}</i>`).join('')}
        <i class="preview-more">···</i>
      </span>
      <span class="category-bottom"><i>${learnedCount > 0 ? `已学会 ${learnedCount} 个` : '开始学习'}</i><b>${arrowIcon()}</b></span>
    </a>
  `;
}

/**
 * 渲染分类列表页。
 * 统计本类学习进度；韵母调用 renderGroupedFinals 分四组，声母和整体认读音节按原表顺序平铺。
 */
function renderCategoryPage(category: CategoryInfo): string {
  /** 当前分类条目，供卡片和进度共同使用。 */
  const entries = getEntriesByCategory(category.id);
  /** 本类已学会数量。 */
  const learnedCount = entries.filter((item) => learnedEntries.has(item.id)).length;
  /** 本类完成百分比，用于文字、ARIA 属性和进度条宽度。 */
  const progress = Math.round((learnedCount / entries.length) * 100);
  /** 分类页主体模板。 */
  const content = `
    <div class="page-width inner-page">
      ${renderBreadcrumb([{ label: '首页', href: '#/' }, { label: category.title }])}
      <section class="category-header">
        <div>
          <p class="eyebrow"><span></span> PINYIN COLLECTION</p>
          <h1>${category.title}<sup>${category.count}</sup></h1>
          <p>${category.detail}</p>
        </div>
        <div class="category-progress-card">
          <span>本类学习进度</span>
          <strong>${learnedCount}<small> / ${category.count}</small></strong>
          <div class="linear-progress" role="progressbar" aria-label="${category.title}学习进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width: ${progress}%"></i></div>
          <p>${progress === 100 ? '这一类全部学完啦' : progress > 0 ? `已经完成 ${progress}%` : '点击拼音，开始第一课'}</p>
        </div>
      </section>
      ${category.id === 'yunmu' ? renderGroupedFinals(entries) : `
        <section class="pinyin-section" aria-labelledby="all-${category.id}">
          <div class="list-section-heading"><h2 id="all-${category.id}">${category.id === 'shengmu' ? '声母表' : '整体认读音节表'}</h2><span>按拼音表顺序排列</span></div>
          <div class="pinyin-grid">${entries.map((item, index) => renderPinyinCard(item, index)).join('')}</div>
        </section>
      `}
      <div class="list-footnote"><span>i</span><p>每个声母和韵母都有固定颜色。点击卡片，进入它的专属练习页。</p></div>
    </div>
  `;
  return renderPage(content, category.id);
}

/**
 * 将韵母按单、复、前鼻、后鼻四组渲染。
 * groupedEntries 筛选当前组，offset 取该组在完整韵母表中的起始下标，保证卡片序号连续。
 */
function renderGroupedFinals(entries: readonly PinyinEntry[]): string {
  return FINAL_GROUPS.map((group) => {
    /** 当前细分组的韵母条目。 */
    const groupedEntries = entries.filter((item) => item.group === group.id);
    /** 当前组首项在完整韵母表中的下标，供后续序号保持全表连续。 */
    const offset = entries.indexOf(groupedEntries[0]);
    return `
      <section class="pinyin-section" aria-labelledby="group-${group.id}">
        <div class="list-section-heading"><h2 id="group-${group.id}">${group.title}<sup>${group.count}</sup></h2><span>${getFinalGroupNote(group.id)}</span></div>
        <div class="pinyin-grid">${groupedEntries.map((item, index) => renderPinyinCard(item, offset + index)).join('')}</div>
      </section>
    `;
  }).join('');
}

/**
 * 获取韵母分组右侧的口型提示。
 * notes 是分组的静态文案索引；未知分组返回空字符串，避免在页面显示 undefined。
 */
function getFinalGroupNote(group: string): string {
  /** 分组 id 与发音说明的对应表。 */
  const notes: Readonly<Record<string, string>> = {
    single: '一个元音，口形保持不变',
    compound: '两个音紧密结合，自然滑动',
    'front-nasal': '舌尖抵住上齿龈，收鼻音 n',
    'back-nasal': '舌根抬起，收鼻音 ng',
  };
  return notes[group] || '';
}

/**
 * 渲染列表页单个拼音卡。
 * isLearned 同时控制状态类、状态文字和 aria-label；index 从 0 转为补零的两位教学序号。
 */
function renderPinyinCard(entry: PinyinEntry, index: number): string {
  /** 当前拼音是否已记录为学会。 */
  const isLearned = learnedEntries.has(entry.id);
  return `
    <a class="pinyin-card${isLearned ? ' is-learned' : ''}" href="${entryHref(entry.id)}" style="--entry-color: ${getEntryColor(entry)}" aria-label="学习 ${entry.id}${isLearned ? '，已学会' : ''}">
      <span class="pinyin-card-number">${String(index + 1).padStart(2, '0')}</span>
      <strong>${entry.id}</strong>
      <span class="pinyin-card-status">${isLearned ? '<i></i>已学会' : `${entry.examples.length} 个例字`}</span>
      <span class="pinyin-card-arrow">${arrowIcon()}</span>
    </a>
  `;
}

/**
 * 渲染面包屑导航。
 * items 中带 href 的项输出可点击链接，最后一项通常无 href，因此以 aria-current 标识当前位置。
 */
function renderBreadcrumb(items: readonly { label: string; href?: string }[]): string {
  return `<nav class="breadcrumb" aria-label="面包屑">${items.map((item, index) => `
    ${index > 0 ? '<span aria-hidden="true">/</span>' : ''}
    ${item.href ? `<a href="${item.href}">${item.label}</a>` : `<span aria-current="page">${item.label}</span>`}
  `).join('')}</nav>`;
}

/**
 * 渲染拼音专属详情页。
 * 包含当前大类校验、同类前后导航、固定色目标拼音、发音提示、学习标记、带调例字和田字格；
 * 每个例字直接使用本地 examples 映射，单例字条目自动添加 single-example 布局。
 */
function renderDetailPage(entry: PinyinEntry): string {
  /** 当前拼音所属分类；数据异常时回退 404，而不是渲染残缺页面。 */
  const category = getCategory(entry.category);
  if (!category) {
    return renderNotFound();
  }

  /** 同分类条目与当前位置，用于计算类内序号及前后导航。 */
  const categoryEntries = getEntriesByCategory(entry.category);
  const currentIndex = categoryEntries.indexOf(entry);
  /** 当前类别中的上一个、下一个条目；数组边界自然得到 undefined。 */
  const previous = categoryEntries[currentIndex - 1];
  const next = categoryEntries[currentIndex + 1];
  /** 当前按钮和卡片所需的已学会状态。 */
  const isLearned = learnedEntries.has(entry.id);
  /** 当前目标色：声母/韵母读固定色板，整体认读音节使用主题橙。 */
  const currentColor = getEntryColor(entry, true);
  /** 详情页主体模板。 */
  const content = `
    <div class="page-width inner-page detail-page">
      <div class="detail-topbar">
        ${renderBreadcrumb([{ label: '首页', href: '#/' }, { label: category.title, href: categoryHref(category.id) }, { label: entry.id }])}
        <a class="back-list" href="${categoryHref(category.id)}">${arrowIcon('left')} 返回${category.title}表</a>
      </div>
      <section class="detail-hero" style="--entry-color: ${currentColor}">
        <div class="detail-bookmark"><span>正在学习</span><b>${String(currentIndex + 1).padStart(2, '0')} / ${categoryEntries.length}</b></div>
        <div class="detail-symbol-wrap">
          <span class="detail-category-label">${category.title}${entry.group ? ` · ${FINAL_GROUPS.find((group) => group.id === entry.group)?.title}` : ''}</span>
          <h1>${entry.id}</h1>
          <span class="detail-underline" aria-hidden="true"></span>
        </div>
        <div class="detail-intro">
          <p class="detail-tip-label">发音小提示</p>
          <p class="detail-tip">${getDefaultTip(entry)}</p>
          <div class="detail-meta"><span>${bookIcon()} ${entry.examples.length} 个常用例字</span><span>带声调注音</span></div>
        </div>
        <button class="learned-button${isLearned ? ' is-learned' : ''}" type="button" data-action="toggle-learned" data-id="${entry.id}" aria-pressed="${isLearned}">
          <span class="check-icon" aria-hidden="true">${isLearned ? '✓' : '+'}</span>
          <span>${isLearned ? '已经学会了' : '标记为已学会'}</span>
        </button>
      </section>

      <section class="examples-section" aria-labelledby="examples-title">
        <div class="section-heading examples-heading">
          <div><p class="section-kicker">READ & RECOGNIZE</p><h2 id="examples-title">读拼音，认汉字</h2></div>
          <p><span class="tone-sample">ā á ǎ à</span> 看清声调再开口</p>
        </div>
        <div class="examples-grid${entry.examples.length === 1 ? ' single-example' : ''}">
          ${entry.examples.map((item, index) => `
            <article class="example-card">
              <div class="example-card-top"><span>例字 ${String(index + 1).padStart(2, '0')}</span><i>${item.pinyin}</i></div>
              <div class="example-four-lines four-lines" aria-label="拼音 ${item.pinyin}"><span>${item.pinyin}</span></div>
              <div class="example-character character-grid" aria-label="汉字 ${item.character}"><span>${item.character}</span></div>
              <p class="example-word"><span>${item.word}</span><i>词语</i></p>
            </article>
          `).join('')}
        </div>
        <div class="writing-note"><span class="writing-note-icon" aria-hidden="true">i</span><p>四线三格中读准带调拼音，田字格中认清汉字字形。拼音与汉字要一一对应。</p></div>
      </section>

      <nav class="detail-pagination" aria-label="拼音前后导航">
        ${previous ? renderPaginationLink(previous, 'previous') : `<a class="pagination-link pagination-back" href="${categoryHref(category.id)}">${arrowIcon('left')}<span><small>返回列表</small><strong>${category.title}表</strong></span></a>`}
        ${next ? renderPaginationLink(next, 'next') : `<a class="pagination-link pagination-next pagination-back" href="${categoryHref(category.id)}"><span><small>已到最后一个</small><strong>回到${category.title}表</strong></span>${arrowIcon()}</a>`}
      </nav>
    </div>
  `;
  return renderPage(content, category.id);
}

/**
 * 渲染详情页上一个/下一个拼音链接。
 * isNext 控制箭头方向、文字对齐和 pagination-next 修饰类，条目仍使用自己的固定颜色。
 */
function renderPaginationLink(entry: PinyinEntry, direction: 'previous' | 'next'): string {
  /** 是否为前进方向的“下一个拼音”。 */
  const isNext = direction === 'next';
  return `
    <a class="pagination-link ${isNext ? 'pagination-next' : ''}" href="${entryHref(entry.id)}" style="--entry-color: ${getEntryColor(entry)}">
      ${!isNext ? arrowIcon('left') : ''}
      <span><small>${isNext ? '下一个拼音' : '上一个拼音'}</small><strong>${entry.id}</strong></span>
      ${isNext ? arrowIcon() : ''}
    </a>
  `;
}

/** 渲染非法路由兜底页，保留公共导航并提供明确的返回首页按钮。 */
function renderNotFound(): string {
  /** 404 主体仍通过公共页眉页脚包裹，用户可从任意无效地址继续导航。 */
  const content = `
    <section class="not-found page-width">
      <div class="not-found-grid character-grid" aria-hidden="true"><span>?</span></div>
      <p class="section-kicker">PAGE NOT FOUND</p>
      <h1>这张拼音卡片不存在</h1>
      <p>也许是地址写错了，回到首页重新选一张吧。</p>
      <a class="button button-primary" href="#/">返回首页 ${arrowIcon()}</a>
    </section>
  `;
  return renderPage(content);
}

/** 根据路由生成浏览器标签标题，使分类、拼音和 404 页面在书签及历史记录中可辨识。 */
function getPageTitle(route: Route): string {
  if (route.name === 'category') {
    return `${route.category.title} · 拼音小练习`;
  }
  if (route.name === 'detail') {
    return `${route.entry.id} · ${getCategory(route.entry.category)?.title || '拼音'} · 拼音小练习`;
  }
  if (route.name === 'not-found') {
    return '页面未找到 · 拼音小练习';
  }
  return '拼音小练习 · 听清一个音，写好一个字';
}

/**
 * 渲染当前 hash 对应的完整页面。
 * 详情路由同步记录最近学习项；shouldScroll 仅在真正切换 hash 时回到顶部，
 * 学习标记重渲染传 false，并由点击处理器恢复原滚动位置。
 */
function renderRoute(shouldScroll = false): void {
  /** 每次渲染都从 location 重新解析，确保前进、后退和手动修改 hash 均生效。 */
  const route = getRoute();
  if (route.name === 'detail') {
    lastViewedId = route.entry.id;
    writeLocalValue(LAST_STORAGE_KEY, route.entry.id);
  }

  /** 同步页面标题，并按路由判别字段选择对应模板替换 #app 内容。 */
  document.title = getPageTitle(route);
  if (route.name === 'home') {
    app.innerHTML = renderHome();
  } else if (route.name === 'category') {
    app.innerHTML = renderCategoryPage(route.category);
  } else if (route.name === 'detail') {
    app.innerHTML = renderDetailPage(route.entry);
  } else {
    app.innerHTML = renderNotFound();
  }

  /** 将普通音节灰色暴露为全局 CSS 变量，供 SVG 或样式扩展统一使用。 */
  document.documentElement.style.setProperty('--regular-syllable', REGULAR_SYLLABLE_COLOR);
  if (shouldScroll) {
    window.scrollTo(0, 0);
  }
}

/**
 * 学习标记按钮的委托点击处理。
 * 使用事件委托是因为每次路由渲染都会替换 innerHTML；closest 支持点击按钮内文字或图标。
 * 更新 Set 后持久化整个数组，再重渲染当前页并恢复滚动位置，避免用户跳回页面顶部。
 */
app.addEventListener('click', (event: MouseEvent) => {
  /** 原始事件目标可能是文本节点之外的任意元素，先通过 Element 类型守卫。 */
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  /** 找到最近的学习标记按钮；点击普通导航链接时直接交还浏览器默认行为。 */
  const button = target.closest<HTMLButtonElement>('[data-action="toggle-learned"]');
  if (!button) {
    return;
  }

  /** 读取并校验 data-id，防止缺失或被篡改的属性污染学习记录。 */
  const id = button.dataset.id;
  if (!id || !ENTRY_MAP.has(id)) {
    return;
  }

  /** 保存重渲染前滚动位置，再切换当前 id 在 Set 中的存在状态。 */
  const scrollPosition = window.scrollY;
  if (learnedEntries.has(id)) {
    learnedEntries.delete(id);
  } else {
    learnedEntries.add(id);
  }
  writeLocalValue(LEARNED_STORAGE_KEY, JSON.stringify(Array.from(learnedEntries)));
  renderRoute(false);
  window.scrollTo(0, scrollPosition);
});

/** 监听浏览器前进、后退、hash 链接和手动地址修改，切换页面后回到顶部。 */
window.addEventListener('hashchange', () => renderRoute(true));

/** 应用公开初始化入口：由 src/index.ts 调用，执行首次路由渲染，不自动修改浏览器地址。 */
export function initApp(): void {
  renderRoute(false);
}
