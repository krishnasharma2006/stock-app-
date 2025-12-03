// Debounce utility to prevent rapid-fire function calls
export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// One-time call utility to prevent multiple executions
export function once(func) {
  let called = false
  let result
  return function executedFunction(...args) {
    if (!called) {
      called = true
      result = func(...args)
    }
    return result
  }
}