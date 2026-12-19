export const EXTENSION_LANGUAGE: Record<string, string> = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  ts: 'typescript', mts: 'typescript', cts: 'typescript', tsx: 'typescript',
  py: 'python', pyw: 'python', rb: 'ruby', php: 'php', java: 'java',
  kt: 'kotlin', kts: 'kotlin', scala: 'scala', swift: 'swift',
  go: 'go', rs: 'rust', c: 'c', h: 'c', cc: 'cpp', cpp: 'cpp', cxx: 'cpp',
  hpp: 'cpp', hh: 'cpp', cs: 'csharp',
  sh: 'bash', bash: 'bash', zsh: 'bash', fish: 'bash', bat: 'bash', cmd: 'bash',
  ps1: 'powershell', psd1: 'powershell', psm1: 'powershell',
  json: 'json', jsonc: 'json', json5: 'json',
  xml: 'xml', html: 'xml', htm: 'xml', svg: 'xml',
  yaml: 'yaml', yml: 'yaml', css: 'css', scss: 'scss', less: 'less', sass: 'scss',
  sql: 'sql', diff: 'diff', patch: 'diff',
  md: 'markdown', markdown: 'markdown',
  ini: 'ini', cfg: 'ini', conf: 'ini', env: 'ini', properties: 'ini',
  lua: 'lua', pl: 'perl', pm: 'perl', r: 'r', graphql: 'graphql', gql: 'graphql',
  toml: 'toml', groovy: 'groovy', dart: 'dart',
}

export function codeLanguageFor(name: string): string | undefined {
  const extension = name.split('.').pop()?.toLowerCase()
  return extension ? EXTENSION_LANGUAGE[extension] : undefined
}

export function isMarkdownFilename(filename: string): boolean {
  const extension = filename.split('.').pop()?.toLowerCase()
  return extension === 'md' || extension === 'markdown'
}

/** A file read as writing (Markdown, a plain note) rather than as code. */
export function isProseFilename(filename: string): boolean {
  const extension = filename.split('.').pop()?.toLowerCase()
  return extension === 'txt' || extension === 'text' || isMarkdownFilename(filename)
}
