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

const LEARNED_STORAGE_KEY = 'pinyin-notebook-learned-v1';
const LAST_STORAGE_KEY = 'pinyin-notebook-last-v1';

type Route =
  | { name: 'home' }
  | { name: 'category'; category: CategoryInfo }
  | { name: 'detail'; entry: PinyinEntry }
  | { name: 'not-found' };

const app = (() => {
  const element = document.getElementById('app');
  if (!element) {
    throw new Error('找不到应用挂载节点 #app');
  }
  return element;
})();

const learnedEntries = new Set<string>(readLearnedEntries());
let lastViewedId = readLastViewed();

function readLearnedEntries(): string[] {
  try {
    const stored = window.localStorage.getItem(LEARNED_STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is string => typeof item === 'string' && ENTRY_MAP.has(item));
  } catch {
    return [];
  }
}

function readLastViewed(): string | null {
  try {
    const stored = window.localStorage.getItem(LAST_STORAGE_KEY);
    return stored && ENTRY_MAP.has(stored) ? stored : null;
  } catch {
    return null;
  }
}

function writeLocalValue(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 隐私模式或存储空间不足时，保留当前会话内的学习状态。
  }
}

function getRoute(): Route {
  const path = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
  if (!path) {
    return { name: 'home' };
  }

  const parts = path.split('/');
  if (parts.length === 2 && parts[0] === 'category') {
    const category = getCategory(decodeRoutePart(parts[1]));
    return category ? { name: 'category', category } : { name: 'not-found' };
  }

  if (parts.length === 2 && parts[0] === 'detail') {
    const entry = ENTRY_MAP.get(decodeRoutePart(parts[1]));
    return entry ? { name: 'detail', entry } : { name: 'not-found' };
  }

  return { name: 'not-found' };
}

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

function entryHref(id: string): string {
  return `#/detail/${encodeURIComponent(id)}`;
}

function categoryHref(id: CategoryId): string {
  return `#/category/${id}`;
}

function arrowIcon(direction: 'left' | 'right' = 'right'): string {
  const path = direction === 'right' ? 'M5 12h14M13 6l6 6-6 6' : 'M19 12H5m6 6-6-6 6-6';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
}

function bookIcon(): string {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z"/></svg>';
}

function renderHeader(activeCategory?: CategoryId): string {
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

function renderPage(content: string, activeCategory?: CategoryId): string {
  return `
    <div class="site-shell">
      ${renderHeader(activeCategory)}
      <main id="main-content" class="main-content">${content}</main>
      ${renderFooter()}
    </div>
  `;
}

function renderHome(): string {
  const lastViewed = lastViewedId ? ENTRY_MAP.get(lastViewedId) : undefined;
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

function renderCategoryCard(category: CategoryInfo, index: number): string {
  const entries = getEntriesByCategory(category.id);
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

function renderCategoryPage(category: CategoryInfo): string {
  const entries = getEntriesByCategory(category.id);
  const learnedCount = entries.filter((item) => learnedEntries.has(item.id)).length;
  const progress = Math.round((learnedCount / entries.length) * 100);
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

function renderGroupedFinals(entries: readonly PinyinEntry[]): string {
  return FINAL_GROUPS.map((group) => {
    const groupedEntries = entries.filter((item) => item.group === group.id);
    const offset = entries.indexOf(groupedEntries[0]);
    return `
      <section class="pinyin-section" aria-labelledby="group-${group.id}">
        <div class="list-section-heading"><h2 id="group-${group.id}">${group.title}<sup>${group.count}</sup></h2><span>${getFinalGroupNote(group.id)}</span></div>
        <div class="pinyin-grid">${groupedEntries.map((item, index) => renderPinyinCard(item, offset + index)).join('')}</div>
      </section>
    `;
  }).join('');
}

function getFinalGroupNote(group: string): string {
  const notes: Readonly<Record<string, string>> = {
    single: '一个元音，口形保持不变',
    compound: '两个音紧密结合，自然滑动',
    'front-nasal': '舌尖抵住上齿龈，收鼻音 n',
    'back-nasal': '舌根抬起，收鼻音 ng',
  };
  return notes[group] || '';
}

function renderPinyinCard(entry: PinyinEntry, index: number): string {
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

function renderBreadcrumb(items: readonly { label: string; href?: string }[]): string {
  return `<nav class="breadcrumb" aria-label="面包屑">${items.map((item, index) => `
    ${index > 0 ? '<span aria-hidden="true">/</span>' : ''}
    ${item.href ? `<a href="${item.href}">${item.label}</a>` : `<span aria-current="page">${item.label}</span>`}
  `).join('')}</nav>`;
}

function renderDetailPage(entry: PinyinEntry): string {
  const category = getCategory(entry.category);
  if (!category) {
    return renderNotFound();
  }

  const categoryEntries = getEntriesByCategory(entry.category);
  const currentIndex = categoryEntries.indexOf(entry);
  const previous = categoryEntries[currentIndex - 1];
  const next = categoryEntries[currentIndex + 1];
  const isLearned = learnedEntries.has(entry.id);
  const currentColor = getEntryColor(entry, true);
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

function renderPaginationLink(entry: PinyinEntry, direction: 'previous' | 'next'): string {
  const isNext = direction === 'next';
  return `
    <a class="pagination-link ${isNext ? 'pagination-next' : ''}" href="${entryHref(entry.id)}" style="--entry-color: ${getEntryColor(entry)}">
      ${!isNext ? arrowIcon('left') : ''}
      <span><small>${isNext ? '下一个拼音' : '上一个拼音'}</small><strong>${entry.id}</strong></span>
      ${isNext ? arrowIcon() : ''}
    </a>
  `;
}

function renderNotFound(): string {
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

function renderRoute(shouldScroll = false): void {
  const route = getRoute();
  if (route.name === 'detail') {
    lastViewedId = route.entry.id;
    writeLocalValue(LAST_STORAGE_KEY, route.entry.id);
  }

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

  document.documentElement.style.setProperty('--regular-syllable', REGULAR_SYLLABLE_COLOR);
  if (shouldScroll) {
    window.scrollTo(0, 0);
  }
}

app.addEventListener('click', (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  const button = target.closest<HTMLButtonElement>('[data-action="toggle-learned"]');
  if (!button) {
    return;
  }

  const id = button.dataset.id;
  if (!id || !ENTRY_MAP.has(id)) {
    return;
  }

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

window.addEventListener('hashchange', () => renderRoute(true));

export function initApp(): void {
  renderRoute(false);
}
