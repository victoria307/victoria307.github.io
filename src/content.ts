import type content from './content.json'
export type Site = typeof content
export type Snapshot = { live: Site; draft?: Site; revision: number }
export async function request<T>(method: string, value?: unknown): Promise<T> {
  const uploading = value instanceof File
  const r = await fetch('/api/' + method, {
    method: value === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers:
      value === undefined
        ? {}
        : { 'X-Xiaoyi-Editor': '1', 'Content-Type': uploading ? value.type : 'application/json' },
    signal: AbortSignal.timeout(uploading ? 60000 : value === undefined ? 4500 : 12000),
    body: value === undefined ? undefined : uploading ? value : JSON.stringify(value),
  })
  if (!r.headers.get('Content-Type')?.includes('application/json')) throw Error('后台未连接')
  const result = await r.json()
  if (!r.ok) throw Error(result.error || '请求失败')
  return result
}
