# ممیزی جامع و سرتاسری مسیرهای رندر و مقابله با آسیب‌پذیری تزریق اسکریپت (XSS Audit)

**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**

## ۱. موقعیت‌های رندر مستقیم HTML در فرانت‌اند (Frontend Rendering Locations)

| کامپوننت / صفحه | منبع ورودی داده | ابزار پاکسازی | نقطه اعمال فیلتر | وضعیت اعتبارسنجی |
|---|---|---|---|:---:|
| `layout.tsx` | اسکریپت تم و زبان (ثابت) | فاقد ورودی خارجی | کد ثابت در بیلد | **PASS (امن)** |
| `articles/[slug]/page.tsx` | محتوای مقاله (`article.content`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |
| `products/[slug]/product-detail-client.tsx` (توضیحات) | توضیحات محصول (`product.description`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |
| `products/[slug]/product-detail-client.tsx` (ویژگی‌ها) | ویژگی‌های محصول (`product.features`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |
| `products/[slug]/product-detail-client.tsx` (JSON-LD) | متادیتای محصول (`schema.org`) | فرار کاراکتر `<` به `\u003c` | رندر اسکریپت JSON-LD | **PASS** |
| `products/category/[slug]/category-client.tsx` | محتوای دسته‌بندی (`category.content`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |
| `services/[slug]/page.tsx` | توضیحات خدمت (`service.description`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |
| `projects/[slug]/page.tsx` | توضیحات پروژه (`project.description`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |

## ۲. ممیزی مسیرهای ذخیره‌سازی محتوا در بک‌اند (Backend Bleach Sanitization)

تمام مدل‌های پذیرنده HTML در متد `save()` مدل‌های ترجمه مجهز به پاکسازی Bleach هستند:
- `ArticleTranslation.save()` -> `clean_html(self.content)`
- `CategoryTranslation.save()` -> `clean_html(self.content)`
- `ProductTranslation.save()` -> `clean_html(self.description)` و `clean_html(self.features)`
- `ProjectTranslation.save()` -> `clean_html(self.description)`
- `ServiceTranslation.save()` -> `clean_html(self.description)`

## ۳. نتایج آزمون پی‌لودهای مصنوعی XSS در لایه بک‌اند

| عنوان پی‌لود | ورودی خام (Raw Input) | خروجی پاکسازی‌شده (Sanitized Output) | نتیجه امنیتی |
|---|---|---|:---:|
| Script tag | `&lt;script&gt;alert(1)&lt;/script&gt;&lt;p&gt;Safe text&lt;/p&gt;` | `alert(1)&lt;p&gt;Safe text&lt;/p&gt;` | **PASS** |
| Img onerror | `&lt;img src='x' onerror='alert(1)'&gt;` | `&lt;img src="x"&gt;` | **PASS** |
| Javascript URL | `&lt;a href='javascript:alert(1)'&gt;link&lt;/a&gt;` | `&lt;a&gt;link&lt;/a&gt;` | **PASS** |
| SVG onload | `&lt;svg onload='alert(1)'&gt;&lt;circle cx='50' cy='50' r='40'/&gt;&lt;/svg&gt;` | `(خالی)` | **PASS** |
| Iframe payload | `&lt;iframe src='javascript:alert(1)'&gt;&lt;/iframe&gt;` | `(خالی)` | **PASS** |
| Object tag | `&lt;object data='javascript:alert(1)'&gt;&lt;/object&gt;` | `(خالی)` | **PASS** |
| Embed tag | `&lt;embed src='javascript:alert(1)'&gt;` | `(خالی)` | **PASS** |
| Details ontoggle | `&lt;details open ontoggle='alert(1)'&gt;summary&lt;/details&gt;` | `summary` | **PASS** |
| Nested script | `&lt;&lt;SCRIPT&gt;alert('XSS');//&lt;&lt;/SCRIPT&gt;text` | `&lt;alert('XSS');//&lt;text` | **PASS** |
| Style attribute | `&lt;p style='background:url(javascript:alert(1))'&gt;styled&lt;/p&gt;` | `&lt;p&gt;styled&lt;/p&gt;` | **PASS** |
| Allowed formatted text | `&lt;h1&gt;Heading&lt;/h1&gt;&lt;p&gt;This is &lt;strong&gt;bold&lt;/strong&gt; and &lt;em&gt;italic&lt;/em&gt;.&lt;/p&gt;&lt;a href='https://example.com'&gt;Valid link&lt;/a&gt;` | `&lt;h1&gt;Heading&lt;/h1&gt;&lt;p&gt;This is &lt;strong&gt;bold&lt;/strong&gt; and &lt;em&gt;italic&lt;/em&gt;.&lt;/p&gt;&lt;a href="https://example.com"&gt;Valid link&lt;/a&gt;` | **PASS** |
