/**
 * 本地拼音数据源。
 * 本文件集中维护分类信息、63 个拼音、带调例字、常用词语、发音提示和固定色板；
 * 所有页面都从这里读取内容，运行时不请求远程接口，也不依赖服务端。
 */

/** 三大分类的内部标识：声母、韵母、整体认读音节；同时作为 hash 路由中的分类片段。 */
export type CategoryId = 'shengmu' | 'yunmu' | 'zhengti';
/** 韵母的四种细分组：单韵母、复韵母、前鼻韵母、后鼻韵母。 */
export type FinalGroup = 'single' | 'compound' | 'front-nasal' | 'back-nasal';

/** 一个“拼音—汉字—词语”练习组合，用于详情页的四线三格与田字格卡片。 */
export interface PinyinExample {
  /** 规范常用汉字，显示在田字格中央。 */
  character: string;
  /** 带声调的完整音节，显示在四线三格和例字序号旁。 */
  pinyin: string;
  /** 帮助理解字义的常用词语，显示在田字格下方。 */
  word: string;
}

/** 一个可以独立路由、配色和记录学习状态的拼音条目。 */
export interface PinyinEntry {
  /** 拼音原文与唯一 id，例如 b、ü、zhi；详情地址由它编码生成。 */
  id: string;
  /** 当前拼音所属的三大类别。 */
  category: CategoryId;
  /** 韵母的可选细分组；声母和整体认读音节不设置。 */
  group?: FinalGroup;
  /** 当前拼音对应的常用例字；ri 仅保留一个规范常用例字。 */
  examples: readonly PinyinExample[];
  /** 可选的专项口型、舌位或书写提示；缺省时由 getDefaultTip 提供通用提示。 */
  tip?: string;
}

/** 首页分类卡、分类列表页和面包屑共用的分类元数据。 */
export interface CategoryInfo {
  /** 与 CategoryId 一致的分类标识。 */
  id: CategoryId;
  /** 页面标题使用的完整中文名称。 */
  title: string;
  /** 顶部主导航使用的简短名称。 */
  shortTitle: string;
  /** 当前分类的标准条目数量。 */
  count: number;
  /** 首页分类卡上的一句话说明。 */
  description: string;
  /** 分类列表页标题下方的详细介绍。 */
  detail: string;
}

/** 主题橙色：用于当前学习目标和主要按钮，与普通音节文字形成层级对比。 */
export const THEME_COLOR = '#F27A54';
/** 普通音节文字色：整体认读音节非当前项及其他辅助音节统一使用有效的六位灰度色值。 */
export const REGULAR_SYLLABLE_COLOR = '#666666';

/** 三类导航与首页分类卡的数据源，数组顺序决定导航和卡片的显示顺序。 */
export const CATEGORIES: readonly CategoryInfo[] = [
  {
    id: 'shengmu',
    title: '声母',
    shortTitle: '声母',
    count: 23,
    description: '音节开头的辅音，读得轻而短。',
    detail: '23 个声母，按发音位置分组排列。点击一个声母，看看它藏在哪里。',
  },
  {
    id: 'yunmu',
    title: '韵母',
    shortTitle: '韵母',
    count: 24,
    description: '声母后面的部分，读得响而长。',
    detail: '24 个韵母，分成单韵母、复韵母、前鼻韵母和后鼻韵母。',
  },
  {
    id: 'zhengti',
    title: '整体认读音节',
    shortTitle: '整体认读',
    count: 16,
    description: '不用拼读，直接读出整个音节。',
    detail: '16 个整体认读音节，作为一个整体来认读，不需要拆开拼读。',
  },
];

/**
 * 韵母细分组的展示顺序与标准数量。
 * id 用于匹配 PinyinEntry.group，title 用于分组标题，count 用于标题角标。
 */
export const FINAL_GROUPS: readonly { id: FinalGroup; title: string; count: number }[] = [
  { id: 'single', title: '单韵母', count: 6 },
  { id: 'compound', title: '复韵母', count: 9 },
  { id: 'front-nasal', title: '前鼻韵母', count: 5 },
  { id: 'back-nasal', title: '后鼻韵母', count: 4 },
];

/**
 * 创建一个例字对象。
 * 参数顺序固定为“汉字、带调拼音、词语”，让下方 249 条练习数据保持紧凑且不易错排。
 */
const example = (character: string, pinyin: string, word: string): PinyinExample => ({
  character,
  pinyin,
  word,
});

/**
 * 创建一个拼音条目。
 * id 是详情页唯一标识，category 决定列表归属，examples 提供例字；
 * group 仅韵母使用，tip 可针对特殊发音或拼写规则覆盖默认提示。
 */
const entry = (
  id: string,
  category: CategoryId,
  examples: readonly PinyinExample[],
  group?: FinalGroup,
  tip?: string,
): PinyinEntry => ({ id, category, examples, group, tip });

/**
 * 完整拼音表，顺序严格遵循用户提供的 23 个声母、24 个韵母、16 个整体认读音节。
 * 数组顺序同时决定列表卡序号、详情页“上一个/下一个”导航及首页预览顺序。
 */
export const PINYIN_ENTRIES: readonly PinyinEntry[] = [
  /* 声母（23 个）：每个条目提供四个常用例字，翘舌音与平舌音额外记录专项发音提示。 */
  entry('b', 'shengmu', [example('八', 'bā', '八个'), example('拔', 'bá', '拔河'), example('把', 'bǎ', '一把'), example('爸', 'bà', '爸爸')]),
  entry('p', 'shengmu', [example('趴', 'pā', '趴下'), example('爬', 'pá', '爬行'), example('跑', 'pǎo', '跑步'), example('怕', 'pà', '害怕')]),
  entry('m', 'shengmu', [example('摸', 'mō', '摸一摸'), example('迷', 'mí', '迷人'), example('米', 'mǐ', '大米'), example('木', 'mù', '木头')]),
  entry('f', 'shengmu', [example('飞', 'fēi', '飞机'), example('肥', 'féi', '肥沃'), example('翡', 'fěi', '翡翠'), example('费', 'fèi', '费力')]),
  entry('d', 'shengmu', [example('搭', 'dā', '搭积木'), example('答', 'dá', '回答'), example('打', 'dǎ', '打水'), example('大', 'dà', '大小')]),
  entry('t', 'shengmu', [example('他', 'tā', '他们'), example('塔', 'tǎ', '高塔'), example('踏', 'tà', '踏步'), example('梯', 'tī', '梯子')]),
  entry('n', 'shengmu', [example('拿', 'ná', '拿手'), example('哪', 'nǎ', '哪里'), example('那', 'nà', '那里'), example('你', 'nǐ', '你们')]),
  entry('l', 'shengmu', [example('拉', 'lā', '拉手'), example('梨', 'lí', '梨子'), example('里', 'lǐ', '里面'), example('力', 'lì', '力气')]),
  entry('g', 'shengmu', [example('哥', 'gē', '哥哥'), example('格', 'gé', '方格'), example('古', 'gǔ', '古诗'), example('故', 'gù', '故事')]),
  entry('k', 'shengmu', [example('咖', 'kā', '咖啡'), example('卡', 'kǎ', '卡片'), example('科', 'kē', '科学'), example('客', 'kè', '客人')]),
  entry('h', 'shengmu', [example('喝', 'hē', '喝水'), example('河', 'hé', '小河'), example('虎', 'hǔ', '老虎'), example('画', 'huà', '画画')]),
  entry('j', 'shengmu', [example('鸡', 'jī', '小鸡'), example('级', 'jí', '年级'), example('几', 'jǐ', '几个'), example('记', 'jì', '记住')]),
  entry('q', 'shengmu', [example('七', 'qī', '七天'), example('奇', 'qí', '好奇'), example('起', 'qǐ', '起床'), example('气', 'qì', '空气')]),
  entry('x', 'shengmu', [example('西', 'xī', '东西'), example('习', 'xí', '学习'), example('洗', 'xǐ', '洗手'), example('戏', 'xì', '游戏')]),
  entry('zh', 'shengmu', [example('知', 'zhī', '知道'), example('直', 'zhí', '一直'), example('纸', 'zhǐ', '纸张'), example('志', 'zhì', '志向')], undefined, '舌尖轻轻翘起，抵住硬腭前部，再让气流出来。'),
  entry('ch', 'shengmu', [example('吃', 'chī', '吃饭'), example('迟', 'chí', '迟到'), example('尺', 'chǐ', '尺子'), example('翅', 'chì', '翅膀')], undefined, '舌尖轻轻翘起，送出一股较强的气流。'),
  entry('sh', 'shengmu', [example('诗', 'shī', '古诗'), example('十', 'shí', '十个'), example('始', 'shǐ', '开始'), example('是', 'shì', '不是')], undefined, '舌尖翘起，让气流从窄缝中摩擦出来。'),
  entry('r', 'shengmu', [example('日', 'rì', '红日'), example('人', 'rén', '人们'), example('染', 'rǎn', '染色'), example('热', 'rè', '热心')], undefined, '舌尖翘起，声带振动，读得轻快自然。'),
  entry('z', 'shengmu', [example('扎', 'zā', '扎花'), example('杂', 'zá', '杂草'), example('早', 'zǎo', '早上'), example('字', 'zì', '汉字')], undefined, '舌尖平伸，抵住上门齿背，不送气。'),
  entry('c', 'shengmu', [example('擦', 'cā', '擦手'), example('才', 'cái', '才能'), example('采', 'cǎi', '采花'), example('菜', 'cài', '白菜')], undefined, '发音部位与 z 相似，但要送出较强的气流。'),
  entry('s', 'shengmu', [example('丝', 'sī', '丝巾'), example('洒', 'sǎ', '洒水'), example('色', 'sè', '颜色'), example('松', 'sōng', '松树')], undefined, '舌尖靠近上门齿背，让气流从窄缝中出来。'),
  entry('y', 'shengmu', [example('鸭', 'yā', '小鸭'), example('牙', 'yá', '牙齿'), example('眼', 'yǎn', '眼睛'), example('燕', 'yàn', '燕子')]),
  entry('w', 'shengmu', [example('蛙', 'wā', '青蛙'), example('娃', 'wá', '娃娃'), example('瓦', 'wǎ', '瓦片'), example('袜', 'wà', '袜子')]),

  /* 单韵母（6 个）：发音时口形和舌位基本稳定；ü 的提示同时说明 j、q、x 拼写省点规则。 */
  entry('a', 'yunmu', [example('阿', 'ā', '阿姨'), example('拔', 'bá', '拔草'), example('马', 'mǎ', '小马'), example('大', 'dà', '大山')], 'single', '嘴巴张大，舌位放低，声音响亮。'),
  entry('o', 'yunmu', [example('摸', 'mō', '摸到'), example('伯', 'bó', '伯伯'), example('破', 'pò', '打破'), example('墨', 'mò', '墨水')], 'single', '嘴唇拢圆，舌头后缩，声音圆润。'),
  entry('e', 'yunmu', [example('喝', 'hē', '喝水'), example('河', 'hé', '河水'), example('可', 'kě', '可以'), example('乐', 'lè', '快乐')], 'single', '嘴巴半开，嘴角向两边展开。'),
  entry('i', 'yunmu', [example('衣', 'yī', '衣服'), example('移', 'yí', '移动'), example('椅', 'yǐ', '椅子'), example('义', 'yì', '意义')], 'single', '牙齿对齐，嘴角展开，舌尖抵住下齿背。'),
  entry('u', 'yunmu', [example('乌', 'wū', '乌云'), example('无', 'wú', '无边'), example('五', 'wǔ', '五朵'), example('务', 'wù', '任务')], 'single', '嘴唇撮成小圆孔，舌头向后缩。'),
  entry('ü', 'yunmu', [example('迂', 'yū', '迂回'), example('鱼', 'yú', '小鱼'), example('雨', 'yǔ', '下雨'), example('玉', 'yù', '玉石')], 'single', '保持 i 的舌位，把嘴唇撮圆。与 j、q、x 相拼时，两点省略。'),
  /* 复韵母（9 个）：提示重点为两个元音之间的自然滑动；er 自成音节，不与声母相拼。 */
  entry('ai', 'yunmu', [example('哀', 'āi', '悲哀'), example('挨', 'ái', '挨饿'), example('矮', 'ǎi', '高矮'), example('爱', 'ài', '爱心')], 'compound', '先发 a，再快速滑向 i，两个音连得很紧。'),
  entry('ei', 'yunmu', [example('杯', 'bēi', '水杯'), example('肥', 'féi', '肥土'), example('美', 'měi', '美丽'), example('背', 'bèi', '后背')], 'compound', '先发 e，再向 i 滑动，前面的音响亮。'),
  entry('ui', 'yunmu', [example('堆', 'duī', '土堆'), example('回', 'huí', '回家'), example('水', 'shuǐ', '喝水'), example('桂', 'guì', '桂花')], 'compound', '先发 u，再快速滑向 ei，注意口形变化。'),
  entry('ao', 'yunmu', [example('凹', 'āo', '凹凸'), example('熬', 'áo', '熬夜'), example('袄', 'ǎo', '棉袄'), example('奥', 'ào', '奥秘')], 'compound', '先发 a，再向 o 滑动，嘴唇逐渐收圆。'),
  entry('ou', 'yunmu', [example('都', 'dōu', '都有'), example('猴', 'hóu', '猴子'), example('口', 'kǒu', '门口'), example('豆', 'dòu', '豆子')], 'compound', '先发 o，再向 u 滑动，嘴唇收拢。'),
  entry('iu', 'yunmu', [example('丢', 'diū', '丢失'), example('牛', 'niú', '小牛'), example('柳', 'liǔ', '柳树'), example('六', 'liù', '六个')], 'compound', '先发 i，再向 ou 滑动，读成一个紧凑的音。'),
  entry('ie', 'yunmu', [example('憋', 'biē', '憋气'), example('叠', 'dié', '折叠'), example('写', 'xiě', '写字'), example('谢', 'xiè', '谢谢')], 'compound', '先发 i，再滑向 ê，口形由小变大。'),
  entry('üe', 'yunmu', [example('约', 'yuē', '约定'), example('决', 'jué', '决定'), example('雪', 'xuě', '雪花'), example('月', 'yuè', '月亮')], 'compound', '先发 ü，再滑向 ê；与 j、q、x 相拼时，ü 上两点省略。'),
  entry('er', 'yunmu', [example('儿', 'ér', '儿童'), example('而', 'ér', '而且'), example('耳', 'ěr', '耳朵'), example('二', 'èr', '二月')], 'compound', '发 e 的同时舌尖向后卷起。er 只能自成音节，不与声母相拼。'),
  /* 前鼻韵母（5 个）：例字覆盖不同声调，提示统一强调舌尖位置和鼻音 n 的收尾。 */
  entry('an', 'yunmu', [example('安', 'ān', '平安'), example('寒', 'hán', '寒冷'), example('感', 'gǎn', '感动'), example('看', 'kàn', '看见')], 'front-nasal', '先发 a，再把舌尖抵住上齿龈，让气流从鼻腔出来。'),
  entry('en', 'yunmu', [example('恩', 'ēn', '感恩'), example('门', 'mén', '大门'), example('本', 'běn', '书本'), example('奋', 'fèn', '勤奋')], 'front-nasal', '先发 e，再把舌尖抵住上齿龈，收鼻音 n。'),
  entry('in', 'yunmu', [example('音', 'yīn', '音乐'), example('林', 'lín', '树林'), example('品', 'pǐn', '品味'), example('进', 'jìn', '前进')], 'front-nasal', '先发 i，再把舌尖抵住上齿龈，收鼻音 n。'),
  entry('un', 'yunmu', [example('蹲', 'dūn', '蹲下'), example('轮', 'lún', '车轮'), example('滚', 'gǔn', '滚动'), example('困', 'kùn', '困倦')], 'front-nasal', '先发 u，再向 en 滑动，最后收鼻音 n。'),
  entry('ün', 'yunmu', [example('晕', 'yūn', '头晕'), example('云', 'yún', '白云'), example('允', 'yǔn', '允许'), example('韵', 'yùn', '韵味')], 'front-nasal', '先发 ü，再收前鼻音 n；与 j、q、x 相拼时，两点省略。'),
  /* 后鼻韵母（4 个）：提示统一强调舌根抬起和鼻音 ng，以便与前鼻韵母对照学习。 */
  entry('ang', 'yunmu', [example('帮', 'bāng', '帮忙'), example('长', 'cháng', '长短'), example('讲', 'jiǎng', '讲话'), example('上', 'shàng', '向上')], 'back-nasal', '先发 a，再抬起舌根，让气流从鼻腔出来。'),
  entry('eng', 'yunmu', [example('灯', 'dēng', '电灯'), example('成', 'chéng', '成功'), example('等', 'děng', '等待'), example('凳', 'dèng', '凳子')], 'back-nasal', '先发 e，再抬起舌根，收后鼻音 ng。'),
  entry('ing', 'yunmu', [example('冰', 'bīng', '冰块'), example('明', 'míng', '明亮'), example('景', 'jǐng', '风景'), example('定', 'dìng', '一定')], 'back-nasal', '先发 i，再抬起舌根，收后鼻音 ng。'),
  entry('ong', 'yunmu', [example('东', 'dōng', '东方'), example('同', 'tóng', '同学'), example('孔', 'kǒng', '小孔'), example('动', 'dòng', '运动')], 'back-nasal', '嘴唇拢圆，再抬起舌根，收后鼻音 ng。'),

  /* 整体认读音节（16 个）：每个条目都明确提示“不拼读”，普通列表文字使用 #666666。 */
  entry('zhi', 'zhengti', [example('知', 'zhī', '知识'), example('值', 'zhí', '值日'), example('只', 'zhǐ', '只有'), example('智', 'zhì', '智慧')], undefined, '整体认读，不拼读，直接读出 zhi。'),
  entry('chi', 'zhengti', [example('吃', 'chī', '吃饭'), example('池', 'chí', '水池'), example('齿', 'chǐ', '牙齿'), example('赤', 'chì', '赤诚')], undefined, '整体认读，不拼读，直接读出 chi。'),
  entry('shi', 'zhengti', [example('师', 'shī', '老师'), example('时', 'shí', '时间'), example('史', 'shǐ', '历史'), example('事', 'shì', '事情')], undefined, '整体认读，不拼读，直接读出 shi。'),
  /* ri 在现代汉语中只保留“日”这一个适合启蒙学习的常用例字，不使用生僻字凑数。 */
  entry('ri', 'zhengti', [example('日', 'rì', '日光')], undefined, '整体认读，不拼读，直接读出 ri。'),
  entry('zi', 'zhengti', [example('资', 'zī', '资料'), example('子', 'zǐ', '孩子'), example('字', 'zì', '写字'), example('自', 'zì', '自己')], undefined, '整体认读，不拼读，直接读出 zi。'),
  entry('ci', 'zhengti', [example('词', 'cí', '词语'), example('此', 'cǐ', '从此'), example('次', 'cì', '一次'), example('刺', 'cì', '刺猬')], undefined, '整体认读，不拼读，直接读出 ci。'),
  entry('si', 'zhengti', [example('丝', 'sī', '丝线'), example('思', 'sī', '思考'), example('四', 'sì', '四个'), example('似', 'sì', '似乎')], undefined, '整体认读，不拼读，直接读出 si。'),
  entry('yi', 'zhengti', [example('一', 'yī', '一个'), example('宜', 'yí', '适宜'), example('已', 'yǐ', '已经'), example('易', 'yì', '容易')], undefined, '整体认读，不拼读，直接读出 yi。'),
  entry('wu', 'zhengti', [example('屋', 'wū', '房屋'), example('梧', 'wú', '梧桐'), example('舞', 'wǔ', '跳舞'), example('雾', 'wù', '云雾')], undefined, '整体认读，不拼读，直接读出 wu。'),
  entry('yu', 'zhengti', [example('淤', 'yū', '淤泥'), example('鱼', 'yú', '鱼儿'), example('语', 'yǔ', '语言'), example('遇', 'yù', '遇见')], undefined, '整体认读，不拼读，直接读出 yu。'),
  entry('ye', 'zhengti', [example('椰', 'yē', '椰子'), example('爷', 'yé', '爷爷'), example('也', 'yě', '也许'), example('叶', 'yè', '树叶')], undefined, '整体认读，不拼读，直接读出 ye。'),
  entry('yue', 'zhengti', [example('约', 'yuē', '相约'), example('月', 'yuè', '月亮'), example('乐', 'yuè', '音乐'), example('越', 'yuè', '越过')], undefined, '整体认读，不拼读，直接读出 yue。'),
  entry('yuan', 'zhengti', [example('鸳', 'yuān', '鸳鸯'), example('园', 'yuán', '公园'), example('远', 'yuǎn', '远方'), example('院', 'yuàn', '院子')], undefined, '整体认读，不拼读，直接读出 yuan。'),
  entry('yin', 'zhengti', [example('因', 'yīn', '因为'), example('银', 'yín', '银色'), example('引', 'yǐn', '吸引'), example('印', 'yìn', '脚印')], undefined, '整体认读，不拼读，直接读出 yin。'),
  entry('yun', 'zhengti', [example('晕', 'yūn', '头晕'), example('云', 'yún', '云朵'), example('允', 'yǔn', '应允'), example('运', 'yùn', '运动')], undefined, '整体认读，不拼读，直接读出 yun。'),
  entry('ying', 'zhengti', [example('英', 'yīng', '英雄'), example('迎', 'yíng', '欢迎'), example('影', 'yǐng', '影子'), example('映', 'yìng', '倒映')], undefined, '整体认读，不拼读，直接读出 ying。'),
];

/**
 * 23 个声母的固定文字色表，键为拼音 id，值为可辨识的十六进制颜色。
 * 首页预览、列表卡、继续学习和前后导航都通过 getEntryColor 读取此表，禁止页面单独改色。
 */
const INITIAL_COLORS: Readonly<Record<string, string>> = {
  b: '#D45D79', p: '#8E63CE', m: '#2878B5', f: '#167D8D',
  d: '#C45A28', t: '#3B7D44', n: '#B04F8B', l: '#5B67C9',
  g: '#9B6A22', k: '#00877A', h: '#BF5B5B', j: '#7058B8',
  q: '#CB6B24', x: '#2B7B9B', zh: '#A05C9D', ch: '#497A35',
  sh: '#CE7048', r: '#8A6A45', z: '#377FB8', c: '#AA6178',
  s: '#56725E', y: '#C26832', w: '#5865A9',
};

/**
 * 24 个韵母的独立固定色表，包含带变音符号的 ü、üe、ün 键名。
 * 每个颜色跨所有场景复用，既区分条目，也保持同一韵母的学习记忆一致。
 */
const FINAL_COLORS: Readonly<Record<string, string>> = {
  a: '#E05B47', o: '#337DAE', e: '#7C66B3', i: '#B34F76',
  u: '#3C836D', 'ü': '#9469A8', ai: '#D27732', ei: '#4B78B9',
  ui: '#A7653F', ao: '#5D8D3C', ou: '#B05D65', iu: '#347D87',
  ie: '#8F6BAE', 'üe': '#BF7140', er: '#6B7CBA', an: '#CC5C5C',
  en: '#38816F', in: '#7663B3', un: '#AF6D32', 'ün': '#7B699A',
  ang: '#D0673C', eng: '#40808A', ing: '#9C5E86', ong: '#5C7B46',
};

/**
 * 拼音 id 到完整条目的只读索引。
 * 路由解析、本地记录校验和“继续学习”都通过 Map 快速查找，避免反复遍历 63 项数组。
 */
export const ENTRY_MAP: ReadonlyMap<string, PinyinEntry> = new Map(
  PINYIN_ENTRIES.map((item) => [item.id, item]),
);

/** 按三大类别筛选拼音，并保持 PINYIN_ENTRIES 中的原始教学顺序。 */
export function getEntriesByCategory(category: CategoryId): readonly PinyinEntry[] {
  return PINYIN_ENTRIES.filter((item) => item.category === category);
}

/**
 * 获取条目在指定场景下的颜色。
 * 整体认读音节仅当前目标使用主题橙，其余为灰色；声母/韵母始终读取各自固定色板，
 * 色板缺项时回退主题橙，避免页面出现无效颜色。
 */
export function getEntryColor(item: PinyinEntry, isCurrent = false): string {
  if (item.category === 'zhengti') {
    return isCurrent ? THEME_COLOR : REGULAR_SYLLABLE_COLOR;
  }

  /** 根据类别选择声母或韵母色板；此处已排除整体认读音节分支。 */
  const palette = item.category === 'shengmu' ? INITIAL_COLORS : FINAL_COLORS;
  return palette[item.id] || THEME_COLOR;
}

/** 根据路由中的字符串查找分类元数据；找不到时返回 undefined，由上层展示 404 页面。 */
export function getCategory(category: string): CategoryInfo | undefined {
  return CATEGORIES.find((item) => item.id === category);
}

/**
 * 获取详情页发音提示。
 * 优先使用条目自己的专项提示；未配置时按声母、韵母、整体认读音节返回对应通用说明。
 */
export function getDefaultTip(item: PinyinEntry): string {
  if (item.tip) {
    return item.tip;
  }

  if (item.category === 'shengmu') {
    return '声母要读得轻而短，再和韵母拼成完整的音节。';
  }

  if (item.category === 'yunmu') {
    return '韵母要读得响亮一些，注意口形和舌位的变化。';
  }

  return '整体认读音节不用拼读，要一口气读出整个音节。';
}
