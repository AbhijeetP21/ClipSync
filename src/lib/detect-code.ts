// Decide whether pasted or typed text is code, and guess its language.
// It takes two separate signals before calling text code, so ordinary
// sentences that mention "import" or "function" stay text.

function isJson(text: string): boolean {
  const t = text.trim()
  if (!(t.startsWith('{') || t.startsWith('['))) return false
  try {
    JSON.parse(t)
    return true
  } catch {
    return false
  }
}

export function looksLikeCode(text: string): boolean {
  const t = text.trim()
  if (t.length < 4) return false
  if (t.includes('```') || isJson(t)) return true

  const multiline = t.includes('\n')
  let score = 0
  // "import x from 'y'" is unmistakable; a bare "import" or "export" line counts once.
  if (/^\s*import\s.+\sfrom\s+['"]/m.test(t) || /^\s*from\s+[\w.]+\s+import\s/m.test(t)) score += 2
  else if (/^\s*(import|export)\s+[\w{*'"]/m.test(t)) score++
  if (/^\s*(const|let|var|function|def|class|interface|type|fn|func|public|private|package|#include|using)\s+[\w[{]/m.test(t)) score++
  // A line that ends in a function call, like setCount(0) or print("hi").
  if (multiline && /^\s*[\w.$]+(\s*=\s*[\w.$]+)?\([^()]*\)\s*;?\s*$/m.test(t)) score++
  if (/=>|===|!==|\+\+|::|\)\s*\{/.test(t)) score++
  if (multiline && /[{}]\s*$/m.test(t)) score++
  if (multiline && /;\s*$/m.test(t)) score++
  // Markup: two points when the text itself starts with a tag.
  if (/<\/?[a-z][\w-]*(\s[^<>]*)?>/i.test(t) && /<\/[a-z]/i.test(t)) score += t.startsWith('<') ? 2 : 1
  // Terminal commands.
  if (/^\s*(\$ |sudo |npm |npx |pnpm |yarn |git |curl |pip |docker |brew )\S/m.test(t)) score += 2
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER)\s+/m.test(t)) score += 2
  return score >= 2
}

// A best guess from the languages the add box offers; the user can change it.
export function guessLanguage(text: string): string {
  const t = text.trim()
  if (isJson(t)) return 'json'
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|WITH)\s+/im.test(t)) return 'sql'
  if (/^\s*<(!doctype|html|div|span|p|a|section|head|body|svg)\b/i.test(t)) return 'html'
  if (/^\s*(def |from \w+ import |import \w+$|print\()/m.test(t) && !/;\s*$/m.test(t)) return 'python'
  if (/^\s*(\$ |sudo |npm |npx |git |cd |ls |curl |echo )/m.test(t) || t.startsWith('#!')) return 'bash'
  if (/^\s*[.#]?[\w-]+(\s*[,>+~]\s*[.#]?[\w-]+)*\s*\{[^}]*:[^}]*;/m.test(t) && !/function|=>/.test(t)) return 'css'
  if (/^\s*(fn |let mut |use \w+::)/m.test(t)) return 'rust'
  if (/^\s*(func |package \w+)/m.test(t)) return 'go'
  if (/:\s*(string|number|boolean)\b|^\s*interface\s+\w+|^\s*type\s+\w+\s*=/m.test(t)) return 'typescript'
  return 'javascript'
}
