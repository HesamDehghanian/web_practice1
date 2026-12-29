import { API_BASE } from './config.js';

const key = 'monitor:' + API_BASE;
export const token = () => sessionStorage.getItem(key);
export function setToken(value) {
  if (value) sessionStorage.setItem(key, value);
  else sessionStorage.removeItem(key);
}

export async function request(path, method = 'GET', body) {
  const privateRoute = path.startsWith('/urls');
  const headers = { Accept: 'application/json' };
  if (privateRoute) headers.Authorization = 'Bearer ' + token();
  if (body) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(API_BASE.replace(/\/$/, '') + path, {
      method, headers, body: JSON.stringify(body), cache: 'no-store',
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    throw Error('ارتباط با سرور برقرار نشد. آدرس سرور و اتصال شبکه را بررسی کنید.');
  }
  if (privateRoute && response.status === 401) {
    setToken(null);
    window.dispatchEvent(new Event('expired'));
    throw Error('نشست منقضی شده است.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errors = {
      400: 'اطلاعات ارسالی معتبر نیست.',
      401: 'نام کاربری یا گذرواژه اشتباه است.',
      404: 'آدرس پیدا نشد. فهرست را به‌روز کنید.',
      409: path === '/users' ? 'این نام کاربری قبلاً ثبت شده است.' : 'سقف ۲۰ آدرس تکمیل شده است.',
      415: 'قالب درخواست پذیرفته نشد.',
      500: 'خطای داخلی سرور. دوباره تلاش کنید.'
    };
    throw Error(errors[response.status] || data?.message || 'خطای سرور ' + response.status);
  }
  if (!data) throw Error('پاسخ سرور قابل خواندن نیست.');
  return data;
}
