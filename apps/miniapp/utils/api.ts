/**
 * Uni-App 统一 API 配置（支持动态域名切换，默认指向 aikstar.cn）
 */
export const API_BASE = process.env.VITE_API_BASE || 'https://api.aikstar.cn';

export function requestApi<T = any>(path: string, method: 'GET' | 'POST' = 'GET', data?: any): Promise<T> {
  return new Promise((resolve, reject) => {
    // @ts-ignore uni global
    uni.request({
      url: `${API_BASE}${path}`,
      method,
      data,
      header: { 'Content-Type': 'application/json' },
      success: (res: any) => resolve(res.data),
      fail: reject
    });
  });
}
