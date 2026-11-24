import os
import sys
import uuid
import django

os.environ["TEST_DB_NAME"] = "test_abrenv_test"
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.test")
sys.path.insert(0, os.path.abspath("AbrEnergy"))
django.setup()

from rest_framework.test import APIClient
from apps.users.models import User
from apps.users.choices import UserRole
from apps.notifications.models import Notification
from apps.calculator.models import CalculationHistory

from django.conf import settings
if "testserver" not in settings.ALLOWED_HOSTS:
    settings.ALLOWED_HOSTS.append("testserver")

client = APIClient()

# Clean up any leftover synthetic test accounts
User.objects.filter(email__contains="_test@abrenv.com").delete()

# Create synthetic users in transaction/test DB
u_owner = User.objects.create_user(email="owner_test@abrenv.com", password="PassWord123!", full_name="Owner User", role=UserRole.CUSTOMER)
u_attacker = User.objects.create_user(email="attacker_test@abrenv.com", password="PassWord123!", full_name="Attacker User", role=UserRole.CUSTOMER)
u_support = User.objects.create_user(email="support_test@abrenv.com", password="PassWord123!", full_name="Support Staff", role=UserRole.SUPPORT_MANAGER)
u_admin = User.objects.create_user(email="admin_test@abrenv.com", password="PassWord123!", full_name="Super Admin", role=UserRole.SUPER_ADMIN)

notif_owner = Notification.objects.create(
    recipient=u_owner,
    title="Owner Secret Notification",
    message="Confidential notification payload",
    notification_type="system"
)

calc_owner = CalculationHistory.objects.create(
    user=u_owner,
    city="Tehran",
    daily_consumption=15.5,
    irradiation=5.2,
    battery_type="lithium",
    system_type="off_grid",
    panel_capacity=5.0,
    panel_count=10,
    battery_capacity=200.0,
    inverter_power=3.0,
    estimated_cost=150000000,
    roi_years=3.5
)

scenarios = []

def run_test(resource, endpoint, attack, expected_code, actual_code, test_evidence, is_safe):
    res_str = "PASS" if is_safe else "FAIL"
    scenarios.append({
        "resource": resource,
        "endpoint": endpoint,
        "attack": attack,
        "expected": expected_code,
        "actual": actual_code,
        "evidence": test_evidence,
        "result": res_str
    })
    print(f"[{res_str}] {resource} ({attack}): expected {expected_code}, got {actual_code}")

# 1. Anonymous access to notifications
client.force_authenticate(user=None)
resp = client.get("/api/v1/notifications/")
run_test("Notifications", "/api/v1/notifications/", "Anonymous request", 401, resp.status_code, "Unauthenticated request denied", resp.status_code == 401)

# 2. Owner accessing own notifications
client.force_authenticate(user=u_owner)
resp = client.get("/api/v1/notifications/")
run_test("Notifications", "/api/v1/notifications/", "Owner accessing own resource", 200, resp.status_code, f"Returned {resp.data.get('count', len(resp.data))} items", resp.status_code == 200 and resp.data["count"] >= 1)

# 3. Attacker accessing owner's notification read endpoint
client.force_authenticate(user=u_attacker)
resp = client.patch(f"/api/v1/notifications/{notif_owner.id}/read/")
run_test("Notifications", f"/api/v1/notifications/<uuid>/read/", "User accessing another user's notification", 404, resp.status_code, "Filtered by recipient=request.user", resp.status_code == 404)

# 4. Attacker attempting to delete owner's notification
resp = client.delete(f"/api/v1/notifications/{notif_owner.id}/")
run_test("Notifications", f"/api/v1/notifications/<uuid>/", "User deleting another user's notification", 404, resp.status_code, "Filtered by recipient=request.user", resp.status_code == 404)

# 5. Attacker accessing calculation history of owner
resp = client.get("/api/v1/calculator/history/")
calc_ids = [c["id"] for c in resp.data.get("results", resp.data) if isinstance(c, dict) and "id" in c]
run_test("Calculation History", "/api/v1/calculator/history/", "User listing another user's calculations", "0 items of owner", f"{len(calc_ids)} items", "Filtered by user=request.user", str(calc_owner.id) not in calc_ids)

# 6. Attacker attempting privilege escalation on /users/me/
resp = client.patch("/api/v1/users/me/", {"role": "super_admin", "is_staff": True}, format="json")
u_attacker.refresh_from_db()
run_test("User Profile", "/api/v1/users/me/", "Privilege escalation via PATCH role", "role remains customer", f"role={u_attacker.role}", "UserSerializer ignores role field", u_attacker.role == UserRole.CUSTOMER)

# 7. Customer attempting to access admin user management
resp = client.get("/api/v1/admin/users/")
run_test("User Management", "/api/v1/admin/users/", "Customer accessing super_admin endpoint", 403, resp.status_code, "IsSuperAdmin permission denies customer", resp.status_code == 403)

# 8. Support manager accessing user management
client.force_authenticate(user=u_support)
resp = client.get("/api/v1/admin/users/")
run_test("User Management", "/api/v1/admin/users/", "Support Manager accessing super_admin endpoint", 403, resp.status_code, "IsSuperAdmin permission denies non-super-admin", resp.status_code == 403)

# 9. Super admin accessing user management with malformed UUID
client.force_authenticate(user=u_admin)
resp = client.get("/api/v1/admin/users/not-a-valid-uuid/")
run_test("User Management", "/api/v1/admin/users/<uuid:pk>/", "Malformed UUID in path", 404, resp.status_code, "Django URL UUID converter rejects invalid format", resp.status_code == 404)

# 10. Super admin accessing nonexistent UUID
random_uuid = uuid.uuid4()
resp = client.get(f"/api/v1/admin/users/{random_uuid}/")
run_test("User Management", f"/api/v1/admin/users/<uuid:pk>/", "Nonexistent UUID", 404, resp.status_code, "Django get_object_or_404 returns 404", resp.status_code == 404)

# 11. Website Admin attempting to modify Site Settings
u_site_admin = User.objects.create_user(email="site_admin_test@abrenv.com", password="PassWord123!", role=UserRole.WEBSITE_ADMIN)
client.force_authenticate(user=u_site_admin)
resp = client.patch("/api/v1/admin/site-config/", {"site_name": "Hacked"}, format="json")
run_test("Site Settings", "/api/v1/admin/site-config/", "Website Admin attempting to update Site Settings", 403, resp.status_code, "IsSuperAdmin permission denies website_admin", resp.status_code == 403)

# 12. Product Manager attempting to modify Service
u_prod_mgr = User.objects.create_user(email="prod_mgr_test@abrenv.com", password="PassWord123!", role=UserRole.PRODUCT_MANAGER)
client.force_authenticate(user=u_prod_mgr)
resp = client.post("/api/v1/admin/services/", {"name": "Test Service"}, format="json")
run_test("Services", "/api/v1/admin/services/", "Product Manager attempting to create a service", 403, resp.status_code, "IsContentManager permission denies product_manager", resp.status_code == 403)

# 13. Product Manager attempting to modify Project
resp = client.post("/api/v1/admin/projects/", {"name": "Test Project"}, format="json")
run_test("Projects", "/api/v1/admin/projects/", "Product Manager attempting to create a project", 403, resp.status_code, "IsContentManager permission denies product_manager", resp.status_code == 403)

# Cleanup synthetic test records
u_owner.delete()
u_attacker.delete()
u_support.delete()
u_admin.delete()
u_site_admin.delete()
u_prod_mgr.delete()

out_md = os.path.abspath("docs/reports/phase-12.35.2/idor-coverage.md")
with open(out_md, "w", encoding="utf-8") as f:
    f.write("# ممیزی جامع و گزارش شواهد کنترل‌های دسترسی مستقیم شیء (IDOR Audit Coverage)\n\n")
    f.write("**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**\n\n")
    f.write("| منبع داده (Resource) | اندپوینت (Endpoint) | سناریوی حمله / آزمون | رفتار مورد انتظار | رفتار واقعی سامانه | شواهد آزمون عینی | نتیجه ارزیابی |\n")
    f.write("|---|---|---|---|---|---|:---:|\n")
    for s in scenarios:
        f.write(f"| {s['resource']} | `{s['endpoint']}` | {s['attack']} | `{s['expected']}` | `{s['actual']}` | {s['evidence']} | **{s['result']}** |\n")

print(f"IDOR coverage saved to {out_md}")
