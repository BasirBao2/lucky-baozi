// 统一断点侦测（移动优先）
// 使用：const { current, isMobile, isTablet, isDesktop } = useBreakpoints()

import { ref, onMounted, onUnmounted, computed } from 'vue'

export function useBreakpoints() {
  const width = ref(typeof window !== 'undefined' ? window.innerWidth : 1920)

  const onResize = () => { width.value = window.innerWidth }

  onMounted(() => {
    window.addEventListener('resize', onResize, { passive: true })
  })
  onUnmounted(() => {
    window.removeEventListener('resize', onResize)
  })

  // 与 _breakpoints.scss 对齐
  const bp = {
    sm: 480,
    md: 768,
    lg: 1024,
    xl: 1280,
  }

  const current = computed(() => {
    const w = width.value
    if (w < bp.sm) return 'xs'
    if (w < bp.md) return 'sm'
    if (w < bp.lg) return 'md'
    if (w < bp.xl) return 'lg'
    return 'xl'
  })

  const isMobile = computed(() => width.value < bp.md)
  const isTablet = computed(() => width.value >= bp.md && width.value < bp.lg)
  const isDesktop = computed(() => width.value >= bp.lg)

  return { width, current, isMobile, isTablet, isDesktop }
}

