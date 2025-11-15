/**
 * 符号映射表 - 将数据库中的符号映射为显示文本
 * 符号系统：数字(0-9) + 字母(A-Z) + 特殊符号
 */

// 特殊符号的 Emoji 映射（只有特殊符号需要映射）
export const SYMBOL_EMOJI_MAP = {
  // 普通级
  clover: '🍀',
  cherry: '🍒',
  lemon: '🍋',
  orange: '🍊',
  grape: '🍇',
  watermelon: '🍉',

  // 稀有级
  diamond: '💎',
  fire: '🔥',
  bell: '🔔',
  slot: '🎰',

  // 史诗级
  lightning: '⚡',
  star: '🌟',

  // 传说级
  moneybag: '💰',
  crown: '👑'
}

/**
 * 获取符号的显示文本
 * @param {string} symbol - 数据库中的符号（数字/字母/特殊符号名称）
 * @returns {string} - 显示文本（数字字母直接返回，特殊符号返回 Emoji）
 */
export function getSymbolEmoji(symbol) {
  if (!symbol) return symbol
  
  // 数字和字母直接返回
  if (/^[0-9A-Z]$/.test(symbol)) {
    return symbol
  }
  
  // 特殊符号查找映射
  return SYMBOL_EMOJI_MAP[symbol] || symbol
}

/**
 * 批量转换符号数组
 * @param {Array} symbols - 符号数组
 * @returns {Array} - 转换后的 Emoji 数组
 */
export function convertSymbolsToEmoji(symbols) {
  return symbols.map(symbol => getSymbolEmoji(symbol))
}

/**
 * 判断符号类型
 * @param {string} symbol - 符号
 * @returns {string} - 'number' | 'letter' | 'special'
 */
export function getSymbolType(symbol) {
  if (!symbol) return null
  
  if (/^[0-9]$/.test(symbol)) {
    return 'number'
  }
  
  if (/^[A-Z]$/.test(symbol)) {
    return 'letter'
  }
  
  return 'special'
}

/**
 * 获取符号过滤器（根据模式限制）
 * @param {Object} modeConfig - 模式配置对象，包含 number_count, letter_count, symbol_count
 * @param {Array} selectedCode - 当前已选择的密码
 * @returns {Function} - 过滤函数
 */
export function getSymbolFilter(modeConfig, selectedCode) {
  // 兼容旧版本：如果传入的是字符串（模式名），使用默认配置
  if (typeof modeConfig === 'string') {
    const defaultConfigs = {
      simple: { numbers: 2, letters: 1, specials: 1 },
      easy: { numbers: 2, letters: 1, specials: 1 },
      standard: { numbers: 3, letters: 2, specials: 1 },
      hell: { numbers: 4, letters: 2, specials: 2 }
    }
    const config = defaultConfigs[modeConfig] || defaultConfigs.simple
    modeConfig = { number_count: config.numbers, letter_count: config.letters, symbol_count: config.specials }
  }
  
  const config = {
    numbers: modeConfig.number_count || 0,
    letters: modeConfig.letter_count || 0,
    specials: modeConfig.symbol_count || 0
  }
  
  // 统计已选择的各类型符号数量
  const counts = {
    number: 0,
    letter: 0,
    special: 0
  }
  
  selectedCode.forEach(symbol => {
    if (symbol) {
      const type = getSymbolType(symbol)
      if (type) counts[type]++
    }
  })
  
  // 返回过滤函数
  return (symbol) => {
    const type = getSymbolType(symbol.symbol || symbol)
    
    if (type === 'number') {
      return counts.number < config.numbers
    }
    
    if (type === 'letter') {
      return counts.letter < config.letters
    }
    
    if (type === 'special') {
      return counts.special < config.specials
    }
    
    return false
  }
}

/**
 * 稀有度对应的标签类型
 */
export const RARITY_TAG_TYPE = {
  '普通': '',
  '稀有': 'success',
  '史诗': 'warning',
  '传说': 'danger'
}

/**
 * 稀有度对应的颜色
 */
export const RARITY_COLOR = {
  '普通': '#909399',
  '稀有': '#67C23A',
  '史诗': '#E6A23C',
  '传说': '#F56C6C'
}
