import type { CategoryId, SelectionMap, TraitCategory, VoteCounts } from '../types.ts';

export const VOTING_CATEGORIES: TraitCategory[] = [
  {
    id: 'type',
    label: '角色類型',
    shortLabel: '類型',
    description: '為社群共創主角挑選核心輪廓與起源設定。',
    stepNumber: '01',
    options: [
      {
        id: 'sky_fox',
        name: '天狐行者',
        shortDesc: '雙耳如翼的靈巧快遞員，擅長在屋頂間輕盈飛躍。',
        swatchHex: '#0055D4',
        accentHex: '#F59E0B',
        sampleVotes: 164,
        aiHint: '表情生動、狐耳造型且比例靈巧的天空快遞員，適合平台跳躍動作遊戲',
      },
      {
        id: 'clockwork_bot',
        name: '發條小機器人',
        shortDesc: '友善的黃銅與陶瓷原型街機機器人。',
        swatchHex: '#475569',
        accentHex: '#38BDF8',
        sampleVotes: 141,
        aiHint: '精緻的復古未來風發條機器人吉祥物，配備溫暖生動的表情顯示面罩',
      },
      {
        id: 'cyber_cat',
        name: '賽博貓跑者',
        shortDesc: '俐落的都會短跑好手，耳尖帶有跳動像素造型。',
        swatchHex: '#0B192C',
        accentHex: '#F97316',
        sampleVotes: 129,
        aiHint: '充滿活力的風格化貓咪跑者，專為高速動能跑酷遊戲打造',
      },
      {
        id: 'coastal_kid',
        name: '海港少年快遞',
        shortDesc: '來自陽光海港小鎮的熱血人類小發明家。',
        swatchHex: '#0284C7',
        accentHex: '#FBBF24',
        sampleVotes: 98,
        aiHint: '樂觀開朗的海港小鎮少年主角，擁有活潑鮮明的卡通剪影',
      },
      {
        id: 'reef_frog',
        name: '珊瑚礁探險蛙',
        shortDesc: '擁有彈簧般跳躍雙腿的雜技潛水冒險家。',
        swatchHex: '#0F7653',
        accentHex: '#FDE047',
        sampleVotes: 76,
        aiHint: '迷人的雜技樹蛙探險家，專精垂直高跳與彈性探索',
      },
      {
        id: 'synth_owl',
        name: '合成貓頭鷹技師',
        shortDesc: '披著羽翼斗篷、擅長滑翔的夜市機械師。',
        swatchHex: '#334155',
        accentHex: '#F59E0B',
        sampleVotes: 64,
        aiHint: '聰穎的貓頭鷹飛行員兼發明家，搭配層次分明的幾何羽毛披風',
      },
    ],
  },
  {
    id: 'hairstyle',
    label: '髮型設計',
    shortLabel: '髮型',
    description: '打造即使縮小到 32 像素寬度也一眼就能辨識的頭部輪廓。',
    stepNumber: '02',
    options: [
      {
        id: 'spiky_arcade',
        name: '街機刺刺頭',
        shortDesc: '向後飛揚的動感髮束，致敬經典高速動作遊戲。',
        sampleVotes: 172,
        aiHint: '向後飛揚且充滿速度感的尖銳髮束，在高速移動中依然清晰易辨',
      },
      {
        id: 'twin_rockets',
        name: '雙火箭馬尾',
        shortDesc: '宛如推進器尾翼的高綁雙馬尾造型。',
        sampleVotes: 148,
        aiHint: '充滿朝氣的高綁雙馬尾，外型如同復古火箭穩定翼',
      },
      {
        id: 'wind_bob',
        name: '迎風短鮑伯',
        shortDesc: '順著微風傾斜的層次感不對稱鮑伯短髮。',
        sampleVotes: 118,
        aiHint: '不對稱且帶有微風動感的鮑伯短髮，呈現俐落的現代街機剪影',
      },
      {
        id: 'pixel_wave',
        name: '像素波浪短髮',
        shortDesc: '搭配階梯狀復古輪廓的幾何感短瀏海。',
        sampleVotes: 95,
        aiHint: '帶有階梯幾何線條的俏皮短髮，融合 16-bit 風格瀏海設計',
      },
      {
        id: 'braided_runner',
        name: '疾風編髮',
        shortDesc: '繫上機能髮帶、隨動作飄逸的動感側編髮。',
        sampleVotes: 81,
        aiHint: '俐落有活力的運動風編髮，以亮眼機能髮圈束起',
      },
      {
        id: 'gravity_mohawk',
        name: '重力羽冠',
        shortDesc: '精巧上翹的髮冠造型，戴上頭飾也格外搶眼。',
        sampleVotes: 58,
        aiHint: '大膽緊湊的上翹冠狀髮型，散發俏皮的復古龐克活力',
      },
    ],
  },
  {
    id: 'hairColor',
    label: '髮色配置',
    shortLabel: '髮色',
    description: '選定角色整體配色的主視覺色調。',
    stepNumber: '03',
    options: [
      {
        id: 'cobalt_blue',
        name: '街機鈷藍',
        shortDesc: '高對比深藍色，專為明亮天空關卡打造。',
        swatchHex: '#0055D4',
        accentHex: '#60A5FA',
        sampleVotes: 196,
        aiHint: '鮮明的街機鈷藍色髮色，帶有俐落的天藍色像素高光',
      },
      {
        id: 'marigold_gold',
        name: '金盞琥珀',
        shortDesc: '溫暖的晨光金黃，在深灰石板背景上特別耀眼。',
        swatchHex: '#D99000',
        accentHex: '#FDE047',
        sampleVotes: 132,
        aiHint: '明亮的金盞花金色髮色，映照出溫暖的日照高光',
      },
      {
        id: 'signal_crimson',
        name: '訊號緋紅',
        shortDesc: '源自經典街機按鈕的鮮豔紅色，動能十足。',
        swatchHex: '#BE123C',
        accentHex: '#FB7185',
        sampleVotes: 114,
        aiHint: '充滿活力的訊號緋紅色髮色，靈感來自經典街機大型按鈕',
      },
      {
        id: 'mint_circuit',
        name: '薄荷電路',
        shortDesc: '清爽的復古硬體海沫薄荷綠色。',
        swatchHex: '#0F766E',
        accentHex: '#5EEAD4',
        sampleVotes: 99,
        aiHint: '清新的薄荷海沫綠髮色，呼應復古印刷電路板質感',
      },
      {
        id: 'chalk_silver',
        name: '粉筆銀白',
        shortDesc: '俐落的米白色髮色，能與深色服裝形成強烈對比。',
        swatchHex: '#94A3B8',
        accentHex: '#F1F5F9',
        sampleVotes: 77,
        aiHint: '乾淨俐落的粉筆銀白髮色，與深藍裝備形成高度視覺對比',
      },
      {
        id: 'midnight_plum',
        name: '午夜暮紫',
        shortDesc: '深邃的靛紫藍調，帶有俏皮的黃昏光澤。',
        swatchHex: '#4C1D95',
        accentHex: '#A78BFA',
        sampleVotes: 54,
        aiHint: '深邃的午夜梅紫髮色，點綴細緻的靛藍高光',
      },
    ],
  },
  {
    id: 'eyes',
    label: '眼神表情',
    shortLabel: '眼神',
    description: '決定角色在跳躍、勝利與對話頭像時的核心神韻。',
    stepNumber: '04',
    options: [
      {
        id: 'determined_diamond',
        name: '堅定鑽眸',
        shortDesc: '銳利有稜角的瞳孔，散發滿滿街機專注力。',
        swatchHex: '#0055D4',
        sampleVotes: 156,
        aiHint: '自信且帶有稜角鑽石高光的雙眼，流露出堅定神情',
      },
      {
        id: 'retro_visor',
        name: '復古像素護目鏡',
        shortDesc: '寬幅半透明 LED 護目鏡，顯示俐落像素瞳孔。',
        swatchHex: '#0EA5E9',
        sampleVotes: 144,
        aiHint: '俐落的半透明像素矩陣護目鏡，可呈現生動的動態瞳孔表情',
      },
      {
        id: 'amber_spark',
        name: '琥珀星輝',
        shortDesc: '溫暖的金色雙眸，閃爍明亮星芒反光。',
        swatchHex: '#D99000',
        sampleVotes: 121,
        aiHint: '活潑的金琥珀色雙眼，點綴復古星爆反光高光',
      },
      {
        id: 'playful_crescent',
        name: '俏皮彎月',
        shortDesc: '洋溢樂觀與小淘氣魅力的笑眼弧線。',
        swatchHex: '#0B192C',
        sampleVotes: 102,
        aiHint: '開朗上揚的彎月笑眼，充滿陽光的街機樂觀感',
      },
      {
        id: 'calm_horizon',
        name: '沉穩水平',
        shortDesc: '冷靜半睜的從容目光，適合睿智的策略型角色。',
        swatchHex: '#334155',
        sampleVotes: 84,
        aiHint: '沉穩的水平半闔雙眼，展現冷靜的戰術自信',
      },
      {
        id: 'starlight_sharp',
        name: '星光洞察',
        shortDesc: '明亮敏銳的觀察眼眸，適合解謎與探索發現。',
        swatchHex: '#0F7653',
        sampleVotes: 65,
        aiHint: '睜大且充滿好奇心的翡翠綠雙眼，閃爍探索的光芒',
      },
    ],
  },
  {
    id: 'clothing',
    label: '服裝造型',
    shortLabel: '服裝',
    description: '挑選一套在 2D 橫向捲軸到 3D 視角下都清晰醒目的經典造型。',
    stepNumber: '05',
    options: [
      {
        id: 'tracksuit_bomber',
        name: '運動飛行外套',
        shortDesc: '雙色學院風飛行夾克，搭配動感條紋袖口。',
        swatchHex: '#0055D4',
        accentHex: '#FFFFFF',
        sampleVotes: 168,
        aiHint: '鈷藍與象牙白雙色復古飛行夾克，配有俐落的條紋羅紋袖口',
      },
      {
        id: 'retro_racing',
        name: '復古賽車服',
        shortDesc: '前拉鍊維修團隊上衣，綴有黑白賽車格紋。',
        swatchHex: '#BE123C',
        accentHex: '#F8FAFC',
        sampleVotes: 138,
        aiHint: '經典街機賽車風服裝，領口與腰線點綴俐落方格旗裝飾',
      },
      {
        id: 'harbor_pilot',
        name: '港灣飛行夾克',
        shortDesc: '短版飛行員外套，搭配暖金色金屬扣環。',
        swatchHex: '#1E293B',
        accentHex: '#D99000',
        sampleVotes: 126,
        aiHint: '深藍色短版港灣飛行員夾克，點綴黃銅飛行扣環細節',
      },
      {
        id: 'arcade_hoodie',
        name: '街機連帽衫',
        shortDesc: '寬鬆幾何剪裁帽 T，胸前印有像素山形紋章。',
        swatchHex: '#0F766E',
        accentHex: '#FDE047',
        sampleVotes: 109,
        aiHint: '舒適的復古街頭風連帽衫，胸前帶有乾淨的幾何 V 字標誌',
      },
      {
        id: 'workshop_overalls',
        name: '工坊吊帶褲',
        shortDesc: '機能帆布吊帶工作服，掛滿繪圖與維修工具。',
        swatchHex: '#334155',
        accentHex: '#F59E0B',
        sampleVotes: 78,
        aiHint: '俏皮的機械師吊帶工作服，配備亮眼口袋與工具掛環',
      },
      {
        id: 'windbreaker_poncho',
        name: '乘風斗篷雨衣',
        shortDesc: '會隨氣流翻飛的三角斗篷，專為滑翔跳躍設計。',
        swatchHex: '#0284C7',
        accentHex: '#E0F2FE',
        sampleVotes: 53,
        aiHint: '層次分明的幾何防風斗篷，於半空中能動態隨風飄揚',
      },
    ],
  },
  {
    id: 'accessories',
    label: '專屬配件',
    shortLabel: '配件',
    description: '加上一項標誌性道具，讓玩家一眼記住並樂於二創繪製。',
    stepNumber: '06',
    options: [
      {
        id: 'brass_goggles',
        name: '黃銅頭戴護目鏡',
        shortDesc: '俐落掛在額頭上的厚實飛行員黃銅護目鏡。',
        swatchHex: '#D99000',
        sampleVotes: 184,
        aiHint: '架在額頭上的搶眼黃銅飛行員護目鏡',
      },
      {
        id: 'ribbon_scarf',
        name: '長飄帶圍巾',
        shortDesc: '隨移動速度飄揚的緋紅色長圍巾，兼作速度提示。',
        swatchHex: '#BE123C',
        sampleVotes: 149,
        aiHint: '如速度指示線般在身後飄飛的長版訊號緋紅圍巾',
      },
      {
        id: 'hover_headphones',
        name: '浮空耳罩耳機',
        shortDesc: '專為晶片音樂節拍調校的復古現代風耳罩耳機。',
        swatchHex: '#0055D4',
        sampleVotes: 122,
        aiHint: '帶有發光飾邊的復古現代無線耳罩式錄音室耳機',
      },
      {
        id: 'messenger_satchel',
        name: '迷你郵差側背包',
        shortDesc: '裝滿遊戲卡匣晶片的斜背皮革小包。',
        swatchHex: '#78350F',
        sampleVotes: 92,
        aiHint: '精巧的斜背快遞皮包，裡頭裝滿空白資料卡匣',
      },
      {
        id: 'utility_wristband',
        name: '計時機能手環',
        shortDesc: '能投影跳躍時機提示的厚實像素電子腕錶。',
        swatchHex: '#0F7653',
        sampleVotes: 74,
        aiHint: '厚實的復古數位手環裝備，螢幕顯示清晰的耐力條',
      },
      {
        id: 'pixel_clip',
        name: '像素星形髮夾',
        shortDesc: '俐落階梯造型的復古閃亮金色星形髮夾。',
        swatchHex: '#EAB308',
        sampleVotes: 51,
        aiHint: '簡約階梯狀的 8-bit 星星髮夾，閃耀在瀏海一側',
      },
    ],
  },
  {
    id: 'abilities',
    label: '核心能力',
    shortLabel: '能力',
    description: '定義貫穿所有關卡機關設計的核心遊玩亮點。',
    stepNumber: '07',
    options: [
      {
        id: 'dash_bounce',
        name: '衝刺彈跳加速',
        shortDesc: '在空中反彈牆面與彈跳器，連續銜接高速衝刺。',
        swatchHex: '#0055D4',
        sampleVotes: 175,
        aiHint: '藉由地形與彈跳器連續反彈加速的動能衝刺連鎖機制',
      },
      {
        id: 'soundwave_grapple',
        name: '音波勾索擺盪',
        shortDesc: '以節奏弧線勾住漂浮音響錨點，高速穿梭半空。',
        swatchHex: '#0EA5E9',
        sampleVotes: 146,
        aiHint: '利用音樂音波索鏈在空中漂浮節奏錨點間擺盪移動',
      },
      {
        id: 'time_rewind',
        name: '時光倒轉跳躍',
        shortDesc: '回溯兩秒前的移動軌跡，巧妙破解高難度跳躍。',
        swatchHex: '#D99000',
        sampleVotes: 127,
        aiHint: '短暫兩秒的時間回溯循環，讓玩家串聯巧妙的解謎動作',
      },
      {
        id: 'rhythm_overdrive',
        name: '節奏超頻爆發',
        shortDesc: '配合節拍輸入動作，擴大連擊並解鎖隱藏路線。',
        swatchHex: '#BE123C',
        sampleVotes: 108,
        aiHint: '與背景音樂節拍同步的超頻連擊，強化跳躍並開啟和聲機關門',
      },
      {
        id: 'prism_glide',
        name: '稜鏡滑翔翼',
        shortDesc: '展開幾何光翼，乘著海岸上升氣流自由滑翔。',
        swatchHex: '#0F7653',
        sampleVotes: 68,
        aiHint: '多面半透明稜鏡光翼滑翔，乘著垂直上升氣流翱翔',
      },
      {
        id: 'magnet_pull',
        name: '磁力環牽引',
        shortDesc: '自由吸附周圍代幣與移動鋼鐵平台，開創捷徑。',
        swatchHex: '#475569',
        sampleVotes: 48,
        aiHint: '雙極性磁力脈衝，可牽引收集代幣並拉動鋼製機關橋樑',
      },
    ],
  },
  {
    id: 'personality',
    label: '性格設定',
    shortLabel: '性格',
    description: '賦予主角鮮明的語氣與個性，作為故事與行銷的核心靈魂。',
    stepNumber: '08',
    options: [
      {
        id: 'curious_tinkerer',
        name: '好奇改造狂',
        shortDesc: '看到故障的街機主機就手癢想修好它。',
        sampleVotes: 162,
        aiHint: '溫暖且富創造力的改造家，只要修好被遺忘的舊機器就無比興奮',
      },
      {
        id: 'bold_optimist',
        name: '熱血樂天派',
        shortDesc: '總是帶著笑容與備案一頭栽進冒險現場。',
        sampleVotes: 151,
        aiHint: '無畏又充滿活力的樂天派，總在艱難關卡中替夥伴加油打氣',
      },
      {
        id: 'cool_strategist',
        name: '冷靜策略家',
        shortDesc: '先算清每一條捷徑，再以俐落身手突破難關。',
        sampleVotes: 118,
        aiHint: '冷靜聰穎的策略家，總能以冷面幽默指出最有效率的路線',
      },
      {
        id: 'cheeky_prankster',
        name: '調皮惡作劇家',
        shortDesc: '熱愛花式捷徑、刷新高分並偶爾捉弄對手。',
        sampleVotes: 99,
        aiHint: '愛打破常規又魅力十足的惡作劇高手，台詞機智俏皮',
      },
      {
        id: 'loyal_protector',
        name: '忠誠守護者',
        shortDesc: '堅定守護每位夥伴，確保大家都能平安抵達終點。',
        sampleVotes: 80,
        aiHint: '可靠熱心的守護者，決心幫助小鎮裡的每一位居民',
      },
      {
        id: 'dreamy_explorer',
        name: '浪漫探索家',
        shortDesc: '循著星圖與隱藏旋律，走向地圖之外的未知地平線。',
        sampleVotes: 62,
        aiHint: '充滿想像力的旅人，總被遠方地標與古老傳說所吸引',
      },
    ],
  },
];

export const CATEGORY_MAP: Record<CategoryId, TraitCategory> = VOTING_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, TraitCategory>
);

export function createEmptyVotes(): VoteCounts {
  const counts = {} as VoteCounts;
  for (const cat of VOTING_CATEGORIES) {
    counts[cat.id] = {};
    for (const opt of cat.options) {
      counts[cat.id][opt.id] = 0;
    }
  }
  return counts;
}

export function getCategoryLeaderInfo(
  votes: VoteCounts,
  categoryId: CategoryId
): { topOptionId: string; topCount: number; tiedIds: string[]; hasVotes: boolean } {
  const cat = CATEGORY_MAP[categoryId];
  const bucket = votes[categoryId] ?? {};
  let topCount = 0;
  for (const opt of cat.options) {
    const c = bucket[opt.id] ?? 0;
    if (c > topCount) topCount = c;
  }
  if (topCount === 0) {
    return {
      topOptionId: cat.options[0].id,
      topCount: 0,
      tiedIds: [],
      hasVotes: false,
    };
  }
  const tiedIds = cat.options
    .filter((opt) => (bucket[opt.id] ?? 0) === topCount)
    .map((opt) => opt.id);
  return {
    topOptionId: tiedIds[0],
    topCount,
    tiedIds,
    hasVotes: true,
  };
}

export function getLeadingSelections(votes: VoteCounts): SelectionMap {
  const result = {} as SelectionMap;
  for (const cat of VOTING_CATEGORIES) {
    result[cat.id] = getCategoryLeaderInfo(votes, cat.id).topOptionId;
  }
  return result;
}

export function getCategoryTotal(votes: VoteCounts, categoryId: CategoryId): number {
  const bucket = votes[categoryId];
  if (!bucket) return 0;
  return Object.values(bucket).reduce((sum, n) => sum + n, 0);
}

export function getOptionMeta(categoryId: CategoryId, optionId: string) {
  const cat = CATEGORY_MAP[categoryId];
  if (!cat) return undefined;
  return cat.options.find((o) => o.id === optionId) ?? cat.options[0];
}
