<h1 dir="rtl" align="right">داشبورد پایش <span dir="ltr">HTTP</span></h1>

<h2 dir="rtl" align="right">اجرا</h2>



<pre dir="ltr" align="left"><code>npx @stoplight/prism-cli mock http-monitor.yaml</code></pre>


<pre dir="ltr" align="left"><code>python -m http.server 8000 --bind 127.0.0.1 --directory web</code></pre>

<p dir="rtl" align="right">
<a href="http://localhost:8000">صفحهٔ ورود</a> را باز کنید و با نام کاربری <code dir="ltr">hes77</code> و گذرواژهٔ <code dir="ltr">12345678</code> وارد شوید.<br>
تاریخ <code dir="ltr">2026-12-05</code> را برای آدرس اول انتخاب میکنیم تا آمار نمونه را ببینیم.
با تغییر آدرس یا تاریخ، گزارش به‌روز می‌شود.
</p>

<p dir="rtl" align="right">
سرور <span dir="ltr">Prism</span> پاسخ‌های نمونهٔ فایل <span dir="ltr">YAML</span> را برمی‌گرداند.
ممکن است مقادیر پاسخ با ورودی فرم فرق داشته باشند و تغییرات بعد از دریافت مجدد فهرست باقی نمانند.
</p>

<h2 dir="rtl" align="right">تنظیم آدرس سرور</h2>

<p dir="rtl" align="right">
در فایل <code dir="ltr">web/config.js</code> مقدار پیش‌فرض <code dir="ltr">API_BASE</code> برابر با <code dir="ltr">http://localhost:4010</code> است.
برای اتصال به سرور دیگر، همین مقدار را تغییر می دهیم و صفحه را دوباره بارگذاری می کنیم.
</p>

<h2 dir="rtl" align="right">استفاده از هوش مصنوعی</h2>

<p dir="rtl" align="right">
برای بررسی صورت تمرین و نوشتن کد فرم‌ها از هوش مصنوعی کمک گرفته شده است.
</p>
