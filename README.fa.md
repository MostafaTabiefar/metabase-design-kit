<div dir="rtl">

<div align="center">

# دیزاین‌کیت داشبوردهای Metabase

**یک سیستم طراحی برای داشبوردهای Metabase. شامل این‌هاست: توکن‌های رنگی که برای حالت روشن و تیره و برای کوررنگی بررسی شده‌اند، استانداردهای طراحی، یک «رسپی» برای هر نوع سؤال، چیدمان خودکار روی گرید ۲۴ ستونی و یک linter طراحی. شما فقط می‌نویسید هر کارت چه چیزی نشان می‌دهد؛ نوع نمودار، رنگ، فرمت عدد، اتصال فیلترها و جای کارت را کیت تعیین می‌کند.**

[![Metabase](https://img.shields.io/badge/Metabase-66%2B%2C%20open%20source-509EE3?logo=metabase&logoColor=white)](docs/metabase-limits.md)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B%2C%20no%20dependencies-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Tests](https://img.shields.io/badge/tests-18%20passing-2EA44F)](tests/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[English](README.md) · **فارسی**

<img src="assets/screenshots/demo-light.png" alt="داشبورد دموی کیت روی Sample Database در حالت روشن: چهار KPI، روند درآمد ماهانه با خط هدف، درآمد بر اساس دسته، سهم سفارش‌ها بر اساس منبع مشتری، فروشنده‌های برتر، جدول محصولات و کارت تعریف‌ها" width="900">

</div>

---

## چرا دیزاین‌کیت؟

در Metabase هر نمودار در چند ثانیه ساخته می‌شود و داشبوردی که از چنین نمودارهایی تشکیل شده این را نشان می‌دهد. هر کارت یک آبی متفاوت دارد، قرمز برای یک دسته‌ی معمولی به کار رفته، محور دوم و گیج دیده می‌شود، نصف گرید خالی است و هیچ‌جا نوشته نشده «درآمد» یعنی چه. نسخه‌ی اوپن‌سورس تم سراسری ندارد، پس رنگ را باید کارت‌به‌کارت تنظیم کرد. هر کاربر هم خودش حالت روشن یا تیره را انتخاب می‌کند، بنابراین هر رنگ باید در **هر دو** حالت خوانا باشد.

این کیت قواعد طراحی را به کد تبدیل می‌کند. شما یا مدل هوش مصنوعی یک **فایل طراحی** می‌نویسید: ردیف‌هایی از کارت که هر کدام SQL خودش و یک رسپی مثل `kpi_trend` یا `ranked` دارد. builder از این فایل spec داشبورد را می‌سازد و linter جلوی هر چیزی را که استانداردها ممنوع کرده‌اند می‌گیرد. spec از طریق ریپوی [metabase-dashboard-workflow](../../../metabase-dashboard-workflow) به Metabase می‌رسد. آن ریپو همه‌ی کوئری‌ها را بررسی می‌کند و قبل از هر تغییری یک پیش‌نمایش برای تأیید می‌سازد.

<div dir="ltr">

```
design file ─► build/build.mjs ─► spec + design lint ─► workflow: lint ─► check ─► stage [PREVIEW] ─► promote --approved
```

</div>

<img src="assets/screenshots/demo-dark.png" alt="همان داشبورد در حالت تیره‌ی Metabase با همان رنگ‌ها" width="900">

*همان داشبورد در حالت تیره. Metabase برای هر سری فقط یک رنگ نگه می‌دارد، برای همین هر توکن روی هر دو زمینه‌ی کارت بررسی شده است.*

## امکانات

| | امکان | توضیح |
|---|---|---|
| 🎨 | **توکن‌های رنگی بررسی‌شده** | یک رنگ اصلی (آبی)، خاکستری برای مقایسه، رنگ‌های وضعیت (خوب، هشدار، بد)، ۶ رنگ دسته‌ای و یک طیف ترتیبی. کنتراست و تفکیک برای سه نوع کوررنگی روی زمینه‌ی سفید و سرمه‌ای بررسی شده است (`tools/check_tokens.mjs`) |
| 🧩 | **۱۰ رسپی** | `kpi`، `kpi_trend`، `progress`، `trend`، `compare`، `ranked`، `composition`، `bridge`، `funnel` و `table`: هر کدام برای یک نوع سؤال ([docs/recipes.md](docs/recipes.md)) |
| 📐 | **چیدمان ۲۴ ستونی** | هر ردیف تا لبه‌ی گرید پر می‌شود. تیتر، یادداشت و تب هم پشتیبانی می‌شود و کارت «تعریف‌ها» خودکار از توضیح کارت‌ها ساخته می‌شود |
| 🔗 | **اتصال فیلترها** | فیلترهای مشترک به هر کارتی که SQL آن از تگ مربوط استفاده کند وصل می‌شوند |
| 🧹 | **linter طراحی** | خطا برای گیج، محور دوم، میله‌ای که از صفر شروع نشود، رنگ خارج از توکن‌ها، رنگ وضعیت برای سری و کارت بدون تعریف. هشدار برای پای‌چارت، area انباشته، HTML در متن، رتبه‌بندی مرتب‌نشده و موارد دیگر |
| 📏 | **استانداردها** | ۱۵ قاعده‌ی SQLBI به زبان Metabase، انتخاب نمودار، قواعد کارت، رنگ و دسترس‌پذیری ([docs/standards/](docs/standards/)) |
| ⚠️ | **محدودیت‌های Metabase** | کارهایی که نسخه‌ی اوپن‌سورس انجام نمی‌دهد (تم، نمودار سفارشی، HTML) و راه‌حل کیت برای هر کدام ([docs/metabase-limits.md](docs/metabase-limits.md)) |
| 🤖 | **هر ابزار هوش مصنوعی** | یک `AGENTS.md` مشترک برای Claude Code، Codex، Gemini CLI، Cursor و Copilot، یک اسکیل، و فایل‌های تک‌فایلی برای اپ‌های چت |

## شروع سریع

<div dir="ltr">

```bash
cd metabase-design-kit
node build/build.mjs examples/demo.design.json examples/demo.spec.json
node tools/check_tokens.mjs
node --test tests/*.test.mjs
```

</div>

تنها پیش‌نیاز Node.js 22 به بالاست و هیچ پکیجی نصب نمی‌شود. برای گذاشتن دمو روی Metabase، که روی **Sample Database** همراه هر نصب Metabase ساخته شده، از ریپوی ورک‌فلو کنار همین ریپو استفاده کنید:

<div dir="ltr">

```bash
cd ../metabase-dashboard-workflow
node tools/workflow.mjs prepare ../metabase-design-kit/examples/demo.spec.json "Design kit demo"
node tools/workflow.mjs check --cases ../metabase-design-kit/examples/demo.cases.json
node tools/workflow.mjs stage
```

</div>

یک نمونه پرامپت برای Claude Code یا Codex، وقتی هر دو ریپو باز هستند:

<div dir="ltr">

```text
Design a Metabase dashboard for the sales team on the "Sample Database" with the design kit: revenue and
orders vs last month, average order value and revenue vs a $250k plan as KPIs, revenue by month against
a $20k target, revenue by category and top vendors, and a product table. Order date and category filters.
Build it, check it with the workflow, stage a preview and send me screenshots in light and dark mode.
```

</div>

پرامپت را فارسی هم می‌توانید بنویسید.

## پرسش‌های رایج

### چرا از تم Metabase استفاده نمی‌کنیم؟

تنظیم رنگ سراسری و نمودارهای سفارشی فقط در نسخه‌های پولی هست. کیت فقط از امکانات نسخه‌ی اوپن‌سورس استفاده می‌کند: رنگ روی هر سری، نمودارهای داخلی و متن Markdown. روی نسخه‌های پولی هم کار می‌کند.

### داشبوردی را که از قبل وجود دارد می‌شود استاندارد کرد؟

بله. با ورک‌فلو export بگیرید، `node tools/lint_design.mjs work/base.spec.json` را اجرا کنید و موارد گزارش‌شده را در spec اصلاح کنید. راه دیگر این است که داشبورد را با همان keyها دوباره به‌صورت فایل طراحی بنویسید.

### فارسی را پشتیبانی می‌کند؟

تیترها، عنوان‌ها و توضیحات کارت‌ها می‌توانند فارسی باشند. ولی Metabase گرید و محور زمان را همیشه از چپ به راست می‌چیند. توضیح بیشتر در [dashboard-design.md](docs/standards/dashboard-design.md) آمده است.

## مجوز

تحت [مجوز MIT](LICENSE) منتشر شده است. منابع استانداردها در [docs/references.md](docs/references.md) آمده‌اند.

</div>
