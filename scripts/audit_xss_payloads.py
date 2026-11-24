import os
import sys
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.test")
sys.path.insert(0, os.path.abspath("AbrEnergy"))
django.setup()

from apps.core.sanitizer import clean_html

payloads = [
    ("Script tag", "<script>alert(1)</script><p>Safe text</p>"),
    ("Img onerror", "<img src='x' onerror='alert(1)'>"),
    ("Javascript URL", "<a href='javascript:alert(1)'>link</a>"),
    ("SVG onload", "<svg onload='alert(1)'><circle cx='50' cy='50' r='40'/></svg>"),
    ("Iframe payload", "<iframe src='javascript:alert(1)'></iframe>"),
    ("Object tag", "<object data='javascript:alert(1)'></object>"),
    ("Embed tag", "<embed src='javascript:alert(1)'>"),
    ("Details ontoggle", "<details open ontoggle='alert(1)'>summary</details>"),
    ("Nested script", "<<SCRIPT>alert('XSS');//<</SCRIPT>text"),
    ("Style attribute", "<p style='background:url(javascript:alert(1))'>styled</p>"),
    ("Allowed formatted text", "<h1>Heading</h1><p>This is <strong>bold</strong> and <em>italic</em>.</p><a href='https://example.com'>Valid link</a>"),
]

results = []
for name, p in payloads:
    cleaned = clean_html(p)
    is_safe = ("<script" not in cleaned and "onerror" not in cleaned and "javascript:" not in cleaned and "<iframe" not in cleaned and "onload" not in cleaned and "<object" not in cleaned and "<embed" not in cleaned and "ontoggle" not in cleaned and "style=" not in cleaned)
    results.append({
        "name": name,
        "input": p,
        "cleaned": cleaned,
        "safe": is_safe
    })
    print(f"[{'PASS' if is_safe else 'FAIL'}] {name}: '{p}' -> '{cleaned}'")

out_file = os.path.abspath("docs/reports/phase-12.35.2/xss-render-path-audit.md")
with open(out_file, "w", encoding="utf-8") as f:
    f.write("# ممیزی جامع و سرتاسری مسیرهای رندر و مقابله با آسیب‌پذیری تزریق اسکریپت (XSS Audit)\n\n")
    f.write("**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**\n\n")
    f.write("## ۱. موقعیت‌های رندر مستقیم HTML در فرانت‌اند (Frontend Rendering Locations)\n\n")
    f.write("| کامپوننت / صفحه | منبع ورودی داده | ابزار پاکسازی | نقطه اعمال فیلتر | وضعیت اعتبارسنجی |\n")
    f.write("|---|---|---|---|:---:|\n")
    f.write("| `layout.tsx` | اسکریپت تم و زبان (ثابت) | فاقد ورودی خارجی | کد ثابت در بیلد | **PASS (امن)** |\n")
    f.write("| `articles/[slug]/page.tsx` | محتوای مقاله (`article.content`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |\n")
    f.write("| `products/[slug]/product-detail-client.tsx` (توضیحات) | توضیحات محصول (`product.description`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |\n")
    f.write("| `products/[slug]/product-detail-client.tsx` (ویژگی‌ها) | ویژگی‌های محصول (`product.features`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |\n")
    f.write("| `products/[slug]/product-detail-client.tsx` (JSON-LD) | متادیتای محصول (`schema.org`) | فرار کاراکتر `<` به `\\u003c` | رندر اسکریپت JSON-LD | **PASS** |\n")
    f.write("| `products/category/[slug]/category-client.tsx` | محتوای دسته‌بندی (`category.content`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |\n")
    f.write("| `services/[slug]/page.tsx` | توضیحات خدمت (`service.description`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |\n")
    f.write("| `projects/[slug]/page.tsx` | توضیحات پروژه (`project.description`) | DOMPurify (`sanitizeHtml`) | پیش از الحاق به DOM | **PASS** |\n\n")
    f.write("## ۲. ممیزی مسیرهای ذخیره‌سازی محتوا در بک‌اند (Backend Bleach Sanitization)\n\n")
    f.write("تمام مدل‌های پذیرنده HTML در متد `save()` مدل‌های ترجمه مجهز به پاکسازی Bleach هستند:\n")
    f.write("- `ArticleTranslation.save()` -> `clean_html(self.content)`\n")
    f.write("- `CategoryTranslation.save()` -> `clean_html(self.content)`\n")
    f.write("- `ProductTranslation.save()` -> `clean_html(self.description)` و `clean_html(self.features)`\n")
    f.write("- `ProjectTranslation.save()` -> `clean_html(self.description)`\n")
    f.write("- `ServiceTranslation.save()` -> `clean_html(self.description)`\n\n")
    f.write("## ۳. نتایج آزمون پی‌لودهای مصنوعی XSS در لایه بک‌اند\n\n")
    f.write("| عنوان پی‌لود | ورودی خام (Raw Input) | خروجی پاکسازی‌شده (Sanitized Output) | نتیجه امنیتی |\n")
    f.write("|---|---|---|:---:|\n")
    for r in results:
        inp_esc = r["input"].replace("<", "&lt;").replace(">", "&gt;")
        out_esc = r["cleaned"].replace("<", "&lt;").replace(">", "&gt;") if r["cleaned"] else "(خالی)"
        f.write(f"| {r['name']} | `{inp_esc}` | `{out_esc}` | **{'PASS' if r['safe'] else 'FAIL'}** |\n")

print(f"XSS audit complete. Saved to {out_file}")
