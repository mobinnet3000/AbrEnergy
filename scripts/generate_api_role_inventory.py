import os
import sys
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.test")
sys.path.insert(0, os.path.abspath("AbrEnergy"))
django.setup()

from django.urls import get_resolver
from rest_framework.views import APIView
from rest_framework.permissions import OperandHolder, SingleOperandHolder
from apps.users.choices import UserRole

resolver = get_resolver()

def list_urls(patterns, prefix=""):
    routes = []
    for p in patterns:
        if hasattr(p, "url_patterns"):
            routes.extend(list_urls(p.url_patterns, prefix + str(p.pattern)))
        else:
            routes.append((prefix + str(p.pattern), p))
    return routes

def format_perm(p):
    if hasattr(p, "__name__"):
        return p.__name__
    if isinstance(p, OperandHolder):
        op_symbol = "|" if getattr(p, "operator_class", None) and "OR" in str(p.operator_class) else ("&" if getattr(p, "operator_class", None) and "AND" in str(p.operator_class) else str(p.operator_class))
        return f"({format_perm(p.op1_class)} {op_symbol} {format_perm(p.op2_class)})"
    if isinstance(p, SingleOperandHolder):
        return f"(~{format_perm(p.op1_class)})"
    return str(p)

api_routes = [r for r in list_urls(resolver.url_patterns) if r[0].startswith("api/v1/")]

rows = []
for path, entry in sorted(api_routes, key=lambda x: x[0]):
    cb = getattr(entry, "callback", None)
    cls = getattr(cb, "cls", None)
    actions = getattr(cb, "actions", None)
    view_name = cls.__name__ if cls else (cb.__name__ if cb else "unknown")
    
    # Determine HTTP methods
    if actions:
        methods = [k.upper() for k in actions.keys()]
    elif cls:
        methods = [m.upper() for m in ["get", "post", "put", "patch", "delete", "head", "options"] if hasattr(cls, m)]
        if not methods and hasattr(cls, "http_method_names"):
            methods = [m.upper() for m in cls.http_method_names if m not in ["options", "head"]]
    else:
        # Function based view
        methods = ["GET", "POST"] # default for decorated views unless inspected
        view_func = getattr(cb, "view_class", None) or cb
        if hasattr(view_func, "cls"):
            cls = view_func.cls
            methods = [m.upper() for m in ["get", "post", "put", "patch", "delete"] if hasattr(cls, m)]
            view_name = cls.__name__

    # Permissions
    perm_classes = []
    if cls and hasattr(cls, "permission_classes"):
        perm_classes = [format_perm(p) for p in cls.permission_classes]
    elif cls and hasattr(cls, "get_permissions"):
        try:
            # dummy instantiate
            inst = cls()
            if hasattr(inst, "get_permissions"):
                pass
        except Exception:
            pass

    # Dynamic method-level get_permissions in view:
    # Some views like ServiceListView override get_permissions based on request.method
    special_notes = []
    if cls:
        import inspect
        try:
            source = inspect.getsource(cls)
            if "def get_permissions" in source:
                special_notes.append("Dynamic get_permissions() per method")
            if "get_queryset" in source and "request.user" in source:
                special_notes.append("User-filtered Queryset")
            if "has_object_permission" in source:
                special_notes.append("Object-level permission check")
        except Exception:
            pass

    # Authentication
    auth = "JWT / Session"
    if "AllowAny" in perm_classes:
        auth = "Optional (AllowAny)"

    # Object ownership
    ownership = "None (Public / Global)"
    if "User-filtered Queryset" in special_notes or "notifications" in path or "calculator/history" in path or "users/me" in path:
        ownership = "User-owned (Filtered to request.user)"
    elif "admin/users" in path:
        ownership = "Super Admin only"
    elif "admin" in path:
        ownership = "Role-gated Admin object"

    # Sensitive data
    sensitive = "No"
    if "auth" in path or "login" in path or "users" in path:
        sensitive = "Yes (Credentials / PII / JWT)"
    elif "activity-log" in path or "admin/dashboard" in path or "site-config" in path:
        sensitive = "Yes (Audit trails / Admin telemetry)"
    elif "calculator/history" in path:
        sensitive = "Yes (User calculation specs)"
    elif "contact" in path or "inquir" in path:
        sensitive = "Yes (Customer contact info / phone)"

    rows.append({
        "endpoint": "/" + path,
        "methods": ", ".join(methods) if methods else "GET",
        "view": view_name,
        "auth": auth,
        "permissions": ", ".join(perm_classes) if perm_classes else "Default DRF (AllowAny/IsAuthenticated)",
        "ownership": ownership,
        "sensitive": sensitive,
        "notes": "; ".join(special_notes) if special_notes else "-"
    })

print(f"Total API Endpoints: {len(rows)}")

out_path = os.path.abspath("docs/reports/phase-12.35.2/api-endpoint-inventory.md")
with open(out_path, "w", encoding="utf-8") as f:
    f.write("# کامل‌ترین سیاهه و شناسنامه اندپوینت‌های رابط برنامه‌نویسی کاربردی (API Endpoint Inventory)\n\n")
    f.write("**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**\n")
    f.write(f"**تعداد کل اندپوینت‌های فعال ثبت‌شده:** {len(rows)}\n\n")
    f.write("| اندپوینت (Endpoint) | متدهای HTTP | کلاس ویو (View/ViewSet) | وضعیت احراز هویت | کلاس‌های دسترسی (Permissions) | مالکیت شیء (Ownership) | داده حساس | نکات پیاده‌سازی |\n")
    f.write("|---|---|---|---|---|---|:---:|---|\n")
    for r in rows:
        f.write(f"| `{r['endpoint']}` | {r['methods']} | `{r['view']}` | {r['auth']} | `{r['permissions']}` | {r['ownership']} | {r['sensitive']} | {r['notes']} |\n")

print(f"Saved to {out_path}")
