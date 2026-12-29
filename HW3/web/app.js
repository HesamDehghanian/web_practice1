import { request, token, setToken } from './api.js';

const $ = id => document.getElementById(id);
let registering = false;
let urls = [];
let editing = null;
const versions = {stats: 0, alerts: 0};

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}
function notice(id, text = '', error = false) {
  $(id).textContent = text;
  $(id).className = error ? 'error notice' : (text ? 'notice' : '');
}
function busy(id, state) {
  $(id).querySelectorAll('button,input,select').forEach(node => node.disabled = state);
}

function authMode(signup) {
  registering = signup;
  $('title').textContent = signup ? 'ساخت حساب جدید' : 'ورود به حساب';
  $('submitAuth').textContent = signup ? 'ثبت‌نام' : 'ورود';
  $('switch').textContent = signup ? 'بازگشت به ورود' : 'ساخت حساب جدید';
  $('password').autocomplete = signup ? 'new-password' : 'current-password';
  $('password').value = '';
  notice('authMsg');
}
function logout(expired = false) {
  setToken(null);
  if (expired) sessionStorage.setItem('expired', '1');
  location.reload();
}
$('logout').onclick = () => logout();
window.addEventListener('expired', () => logout(true));
$('switch').onclick = () => authMode(!registering);
$('account').onsubmit = async event => {
  event.preventDefault();
  const username = $('username').value;
  const password = $('password').value;
  if (!/^[a-zA-Z0-9_]{3,32}$/.test(username))
    return notice('authMsg', 'نام کاربری باید ۳ تا ۳۲ حرف انگلیسی، عدد یا زیرخط باشد.', true);
  if ([...password].length < 8 || [...password].length > 64)
    return notice('authMsg', 'گذرواژه باید بین ۸ تا ۶۴ نویسه باشد.', true);
  busy('auth', true);
  notice('authMsg', 'در حال ارسال…');
  try {
    const data = await request(registering ? '/users' : '/login', 'POST', {username, password});
    if (registering) {
      authMode(false);
      notice('authMsg', 'حساب ' + data.username + ' با شناسهٔ ' + data.id + ' ساخته شد. وارد شوید.');
    } else {
      if (!data.access_token) throw Error('توکن ورود دریافت نشد.');
      setToken(data.access_token);
      $('account').reset();
      dashboard();
    }
  } catch (error) {
    notice('authMsg', error.message, true);
  } finally {
    busy('auth', false);
  }
};

function facts(items) {
  const dl = document.createElement('dl');
  for (const [label, value] of items) {
    const group = document.createElement('div');
    const dd = element('dd', value);
    if (String(value).endsWith('UTC')) dd.dir = 'ltr';
    group.append(element('dt', label), dd);
    dl.append(group);
  }
  return dl;
}
function utc(stamp) {
  return new Date(stamp).toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
}
function render(focusId) {
  $('list').replaceChildren();
  $('selected').replaceChildren();
  $('detail').hidden = !urls.length;
  $('add').disabled = urls.length >= 20;
  if (!urls.length) $('list').append(element('p', 'هنوز آدرسی ثبت نشده است.', 'panel'));
  if (urls.length >= 20) $('list').append(element('p', 'سقف ۲۰ آدرس تکمیل شده است.'));
  for (const item of urls) {
    const card = element('article', '', 'panel');
    const head = element('div', '', 'row');
    const actions = element('div', '', 'actions');
    const edit = element('button', 'ویرایش');
    edit.onclick = () => openEditor(item);
    actions.append(element('span', item.status, item.status), edit);
    head.append(element('bdi', item.url), actions);
    card.append(head, facts([
      ['بازهٔ پایش', item.interval_seconds + ' ثانیه'],
      ['آستانهٔ خطا', item.failure_threshold],
      ['خطاهای متوالی', item.consecutive_failures],
      ['کد HTTP', item.last_status_code ?? 'بدون کد'],
      ['آخرین بررسی', item.last_checked_at ? utc(item.last_checked_at) : 'هنوز بررسی نشده']
    ]));
    $('list').append(card);
    $('selected').add(new Option(item.url + '  #' + item.id, item.id));
  }
  if (urls.some(item => item.id === focusId)) $('selected').value = focusId;
  if (urls.length) loadReport();
}
async function refresh() {
  const previous = Number($('selected').value);
  versions.stats++;
  versions.alerts++;
  busy('dashboard', true);
  $('list').replaceChildren();
  $('detail').hidden = true;
  notice('message', 'در حال دریافت آدرس‌ها…');
  try {
    urls = await request('/urls');
    busy('dashboard', false);
    notice('message');
    render(previous);
  } catch (error) {
    $('refresh').disabled = false;
    notice('message', error.message, true);
  }
}
$('refresh').onclick = refresh;

function openEditor(item = null) {
  editing = item;
  $('heading').textContent = item ? 'ویرایش تنظیمات' : 'افزودن آدرس';
  $('url').value = item?.url ?? '';
  $('url').readOnly = Boolean(item);
  $('interval').value = item?.interval_seconds ?? 30;
  $('threshold').value = item?.failure_threshold ?? 3;
  notice('editMsg');
  $('editor').showModal();
}
$('add').onclick = () => openEditor();
$('cancel').onclick = () => $('editor').close();
$('editor').oncancel = event => {
  if ($('cancel').disabled) event.preventDefault();
};
$('settings').onsubmit = async event => {
  event.preventDefault();
  const body = {
    interval_seconds: $('interval').valueAsNumber,
    failure_threshold: $('threshold').valueAsNumber
  };
  if (!editing) {
    const url = $('url').value.trim();
    if (!/^https?:\/\/[^/\s]/.test(url) || /[\s\\]/.test(url) || !URL.canParse(url) || [...url].length > 2048)
      return notice('editMsg', 'آدرس معتبر با http:// یا https:// و حداکثر ۲۰۴۸ نویسه وارد کنید.', true);
    body.url = url;
  }
  busy('settings', true);
  notice('editMsg', 'در حال ذخیره…');
  try {
    const saved = editing ? await request('/urls/' + editing.id, 'PATCH', body)
                          : await request('/urls', 'POST', body);
    const index = urls.findIndex(item => item.id === saved.id);
    if (index === -1) urls.push(saved);
    else urls[index] = saved;
    $('editor').close();
    render(saved.id);
    notice('message', 'پاسخ سرور برای ' + saved.url + ' — بازه ' + saved.interval_seconds +
      ' ثانیه، آستانه ' + saved.failure_threshold + '، وضعیت ' + saved.status);
    $('message').scrollIntoView({block:'nearest'});
  } catch (error) {
    notice('editMsg', error.message, true);
  } finally {
    busy('settings', false);
  }
};

function showStats(data) {
  const box = $('stats');
  box.replaceChildren(element('bdi', data.date + ' UTC · #' + data.url_id));
  box.append(facts([['کل بررسی‌ها', data.total_checks], ['موفق', data.successful_checks], ['ناموفق', data.failed_checks]]));
  if (!data.total_checks) {
    box.append(element('p', 'در این روز بررسی‌ای ثبت نشده است.', 'notice'));
    return;
  }
  const percent = data.successful_checks / data.total_checks * 100;
  const track = element('div', '', 'track');
  const fill = element('div', '', 'fill');
  fill.style.width = percent + '%';
  track.append(fill);
  const legend = element('div', '', 'row');
  legend.append(element('strong', 'موفق ' + percent.toFixed(1) + '٪', 'good'),
                element('strong', 'ناموفق ' + (100 - percent).toFixed(1) + '٪', 'bad'));
  box.append(track, legend);
}
function showAlerts(items) {
  const box = $('alerts');
  box.replaceChildren();
  if (!items.length) box.append(element('p', 'برای این آدرس هشداری ثبت نشده است.'));
  for (const item of items) {
    box.append(facts([['زمان هشدار', utc(item.created_at)], ['تعداد خطا', item.failure_count],
      ['آستانه در آن زمان', item.failure_threshold]]));
  }
}
function loadReport(onlyDate = false) {
  // اگر انتخاب عوض شد پاسخ قبلی را نمایش نمی‌دهیم.
  versions.stats++;
  if (!onlyDate) versions.alerts++;
  const path = '/urls/' + $('selected').value;
  async function load(id, suffix, display) {
    const version = versions[id];
    notice(id, 'در حال دریافت…');
    try {
      const data = await request(path + suffix);
      if (version !== versions[id]) return;
      notice(id);
      display(data);
    } catch (error) {
      if (version === versions[id]) notice(id, error.message, true);
    }
  }
  if (!onlyDate) load('alerts', '/alerts', showAlerts);
  if ($('date').validity.valid)
    load('stats', '/statistics?date=' + encodeURIComponent($('date').value), showStats);
  else notice('stats', 'تاریخ معتبر انتخاب کنید.', true);
}
$('selected').onchange = () => loadReport();
$('date').onchange = () => loadReport(true);
function dashboard() {
  $('auth').hidden = true;
  $('dashboard').hidden = $('logout').hidden = false;
  $('date').value = new Date().toISOString().slice(0, 10);
  refresh();
}
if (token()) dashboard();
else if (sessionStorage.getItem('expired')) {
  sessionStorage.removeItem('expired');
  notice('authMsg', 'نشست شما منقضی شده است. دوباره وارد شوید.', true);
}
