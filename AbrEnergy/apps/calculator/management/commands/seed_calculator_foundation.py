from decimal import Decimal
from django.core.management.base import BaseCommand
from apps.calculator.models import (
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    SolarZone,
    SolarPanel,
)


class Command(BaseCommand):
    help = "Seed initial reference appliance categories, appliances, variants, and preliminary solar zones."

    def handle(self, *args, **options):
        self.stdout.write("Seeding preliminary solar zones...")
        zones_data = [
            {
                "code": "zone_1",
                "name": "زون ۱",
                "display_name": "زون ۱ - تابش خیلی بالا (جنوب و کویر)",
                "psh_value": Decimal("6.50"),
                "color": "#10B981",  # Emerald
                "min_psh": Decimal("6.40"),
                "max_psh": Decimal("7.00"),
                "description": "مناطق کویری، استان‌های یزد، کرمان، جنوب فارس و هرمزگان با پتانسیل تابش حداکثری.",
                "source_info": "Preliminary Handwritten Visual Reference (Requires Owner Confirmation)",
                "display_order": 1,
            },
            {
                "code": "zone_2",
                "name": "زون ۲",
                "display_name": "زون ۲ - تابش بالا (مرکزی و غرب)",
                "psh_value": Decimal("6.50"),
                "color": "#3B82F6",  # Blue
                "min_psh": Decimal("6.10"),
                "max_psh": Decimal("6.39"),
                "description": "فلات مرکزی، اصفهان، سمنان، خراسان و دامنه‌های زاگرس.",
                "source_info": "Preliminary Handwritten Visual Reference (Requires Owner Confirmation)",
                "display_order": 2,
            },
            {
                "code": "zone_3",
                "name": "زون ۳",
                "display_name": "زون ۳ - تابش متوسط (شمال غرب و تهران)",
                "psh_value": Decimal("6.00"),
                "color": "#F59E0B",  # Amber
                "min_psh": Decimal("5.60"),
                "max_psh": Decimal("6.09"),
                "description": "تهران، البرز، آذربایجان شرقی و غربی، زنجان و کردستان.",
                "source_info": "Preliminary Handwritten Visual Reference (Requires Owner Confirmation)",
                "display_order": 3,
            },
            {
                "code": "zone_4",
                "name": "زون ۴",
                "display_name": "زون ۴ - تابش معتدل/کم (حاشیه خزر و کوهستان شمال)",
                "psh_value": Decimal("5.50"),
                "color": "#EF4444",  # Red / Coral
                "min_psh": Decimal("3.50"),
                "max_psh": Decimal("5.59"),
                "description": "گیلان، مازندران، گلستان و مناطق متراکم ابری شمال البرز.",
                "source_info": "Preliminary Handwritten Visual Reference (Requires Owner Confirmation)",
                "display_order": 4,
            },
        ]

        for zd in zones_data:
            z, created = SolarZone.objects.update_or_create(code=zd["code"], defaults=zd)
            action = "Created" if created else "Updated"
            self.stdout.write(f"  {action} zone {z.name} ({z.display_name})")

        self.stdout.write("\nSeeding appliance categories & catalog items...")
        categories_data = [
            {"slug": "lighting", "name": "روشنایی", "name_en": "Lighting", "icon": "Lightbulb", "display_order": 1},
            {"slug": "refrigeration", "name": "برودتی و یخچال", "name_en": "Refrigeration", "icon": "Refrigerator", "display_order": 2},
            {"slug": "cooling-heating", "name": "سرمایشی و گرمایشی", "name_en": "Cooling & Heating", "icon": "Fan", "display_order": 3},
            {"slug": "display-audio", "name": "صوتی و تصویری", "name_en": "Display & Audio", "icon": "Tv", "display_order": 4},
            {"slug": "computers-it", "name": "رایانه و اداری", "name_en": "Computers & IT", "icon": "Laptop", "display_order": 5},
            {"slug": "kitchen-home", "name": "لوازم خانگی و آشپزخانه", "name_en": "Kitchen & Home", "icon": "Coffee", "display_order": 6},
            {"slug": "pumps-machinery", "name": "پمپ و تجهیزات موتوردار", "name_en": "Pumps & Motors", "icon": "Activity", "display_order": 7},
        ]

        cat_map = {}
        for cd in categories_data:
            cat, _ = ApplianceCategory.objects.update_or_create(slug=cd["slug"], defaults=cd)
            cat_map[cd["slug"]] = cat

        # Appliances and variants
        appliances_data = [
            {
                "category": cat_map["lighting"],
                "subcategory": "لامپ و چراغ",
                "name": "لامپ روشنایی",
                "name_en": "Lighting Bulb",
                "icon": "lighting",
                "description": "انواع لامپ‌های ال‌ای‌دی، کم‌مصرف و رشته‌ای خانگی و اداری",
                "default_power_w": Decimal("15.00"),
                "default_daily_hours": Decimal("6.00"),
                "default_quantity": 6,
                "min_daily_hours": Decimal("1.00"),
                "max_daily_hours": Decimal("24.00"),
                "display_order": 1,
                "variants": [
                    {"name": "لامپ ال‌ای‌دی ۱۰ وات", "name_en": "LED Bulb 10W", "model_identifier": "10W LED", "power_w": Decimal("10.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 6},
                    {"name": "لامپ ال‌ای‌دی ۱۵ وات", "name_en": "LED Bulb 15W", "model_identifier": "15W LED", "power_w": Decimal("15.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 6},
                    {"name": "لامپ ال‌ای‌دی ۲۰ وات", "name_en": "LED Bulb 20W", "model_identifier": "20W LED", "power_w": Decimal("20.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 4},
                    {"name": "لامپ کم‌مصرف ۴۰ وات", "name_en": "CFL Bulb 40W", "model_identifier": "40W CFL", "power_w": Decimal("40.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 4},
                    {"name": "لامپ رشته‌ای ۶۰ وات", "name_en": "Incandescent 60W", "model_identifier": "60W Incandescent", "power_w": Decimal("60.00"), "default_daily_hours": Decimal("5.00"), "default_quantity": 4},
                    {"name": "لامپ رشته‌ای ۱۰۰ وات", "name_en": "Incandescent 100W", "model_identifier": "100W Incandescent", "power_w": Decimal("100.00"), "default_daily_hours": Decimal("5.00"), "default_quantity": 2},
                ],
            },
            {
                "category": cat_map["refrigeration"],
                "subcategory": "یخچال و فریزر خانگی",
                "name": "یخچال و فریزر",
                "name_en": "Refrigerator & Freezer",
                "icon": "refrigerator",
                "description": "یخچال، فریزر و کمبوهای خانگی ۲۴ ساعته",
                "default_power_w": Decimal("150.00"),
                "default_daily_hours": Decimal("24.00"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("12.00"),
                "max_daily_hours": Decimal("24.00"),
                "display_order": 2,
                "variants": [
                    {"name": "یخچال هتلی/کوچک (۵ فوت)", "name_en": "Mini Fridge 5ft", "model_identifier": "5ft Mini", "power_w": Decimal("80.00"), "default_daily_hours": Decimal("24.00"), "default_quantity": 1},
                    {"name": "یخچال معمولی تک درب (۱۰ تا ۱۲ فوت)", "name_en": "Standard Single Door", "model_identifier": "Single Door 12ft", "power_w": Decimal("120.00"), "default_daily_hours": Decimal("24.00"), "default_quantity": 1},
                    {"name": "یخچال فریزر دوقلو / کمبو (۱۴ تا ۱۸ فوت)", "name_en": "Combo Fridge-Freezer", "model_identifier": "Combo 16ft", "power_w": Decimal("180.00"), "default_daily_hours": Decimal("24.00"), "default_quantity": 1},
                    {"name": "یخچال ساید‌بای‌ساید بزرگ (۳۰ تا ۳۲ فوت)", "name_en": "Side-by-Side Large", "model_identifier": "Side-by-Side 32ft", "power_w": Decimal("250.00"), "default_daily_hours": Decimal("24.00"), "default_quantity": 1},
                    {"name": "فریزر صندوقی", "name_en": "Chest Freezer", "model_identifier": "Chest Freezer", "power_w": Decimal("200.00"), "default_daily_hours": Decimal("24.00"), "default_quantity": 1},
                ],
            },
            {
                "category": cat_map["display-audio"],
                "subcategory": "نمایشگر و صوت",
                "name": "تلویزیون و صوتی",
                "name_en": "Television & Audio",
                "icon": "tv",
                "description": "انواع تلویزیون‌های LCD و LED و سیستم‌های گیرنده",
                "default_power_w": Decimal("80.00"),
                "default_daily_hours": Decimal("5.00"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("1.00"),
                "max_daily_hours": Decimal("18.00"),
                "display_order": 3,
                "variants": [
                    {"name": "تلویزیون LED ۳۲ اینچ", "name_en": "LED TV 32\"", "model_identifier": "32-inch LED", "power_w": Decimal("50.00"), "default_daily_hours": Decimal("5.00"), "default_quantity": 1},
                    {"name": "تلویزیون LED ۴۳ اینچ", "name_en": "LED TV 43\"", "model_identifier": "43-inch LED", "power_w": Decimal("75.00"), "default_daily_hours": Decimal("5.00"), "default_quantity": 1},
                    {"name": "تلویزیون LED ۵۵ اینچ 4K", "name_en": "LED TV 55\" 4K", "model_identifier": "55-inch LED", "power_w": Decimal("110.00"), "default_daily_hours": Decimal("5.00"), "default_quantity": 1},
                    {"name": "تلویزیون LCD قدیمی", "name_en": "Legacy LCD TV", "model_identifier": "LCD Legacy", "power_w": Decimal("140.00"), "default_daily_hours": Decimal("5.00"), "default_quantity": 1},
                ],
            },
            {
                "category": cat_map["cooling-heating"],
                "subcategory": "سیستم‌های سرمایشی",
                "name": "کولر گازی (اسپلیت)",
                "name_en": "Air Conditioner (Split)",
                "icon": "ac",
                "description": "اسپلیت و کولرهای گازی با ظرفیت‌های مختلف بر حسب BTU",
                "default_power_w": Decimal("1200.00"),
                "default_daily_hours": Decimal("6.00"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("1.00"),
                "max_daily_hours": Decimal("24.00"),
                "display_order": 4,
                "variants": [
                    {"name": "کولر گازی ۸۰۰۰ بی‌تی‌یو", "name_en": "AC 8,000 BTU", "model_identifier": "8,000 BTU", "power_w": Decimal("850.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "کولر گازی ۱۰۰۰۰ بی‌تی‌یو", "name_en": "AC 10,000 BTU", "model_identifier": "10,000 BTU", "power_w": Decimal("1050.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "کولر گازی ۱۲۰۰۰ بی‌تی‌یو", "name_en": "AC 12,000 BTU", "model_identifier": "12,000 BTU", "power_w": Decimal("1250.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "کولر گازی ۱۸۰۰۰ بی‌تی‌یو", "name_en": "AC 18,000 BTU", "model_identifier": "18,000 BTU", "power_w": Decimal("1850.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "کولر گازی ۲۴۰۰۰ بی‌تی‌یو", "name_en": "AC 24,000 BTU", "model_identifier": "24,000 BTU", "power_w": Decimal("2400.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                ],
            },
            {
                "category": cat_map["cooling-heating"],
                "subcategory": "سیستم‌های سرمایشی",
                "name": "کولر آبی",
                "name_en": "Evaporative Cooler",
                "icon": "cooler",
                "description": "کولرهای آبی خانگی با هوادهی مختلف",
                "default_power_w": Decimal("500.00"),
                "default_daily_hours": Decimal("8.00"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("1.00"),
                "max_daily_hours": Decimal("24.00"),
                "display_order": 5,
                "variants": [
                    {"name": "کولر آبی ۳۵۰۰", "name_en": "Cooler 3500 CFM", "model_identifier": "3500 CFM", "power_w": Decimal("350.00"), "default_daily_hours": Decimal("8.00"), "default_quantity": 1},
                    {"name": "کولر آبی ۵۰۰۰", "name_en": "Cooler 5000 CFM", "model_identifier": "5000 CFM", "power_w": Decimal("500.00"), "default_daily_hours": Decimal("8.00"), "default_quantity": 1},
                    {"name": "کولر آبی ۷۰۰۰", "name_en": "Cooler 7000 CFM", "model_identifier": "7000 CFM", "power_w": Decimal("750.00"), "default_daily_hours": Decimal("8.00"), "default_quantity": 1},
                ],
            },
            {
                "category": cat_map["computers-it"],
                "subcategory": "کامپیوتر و اداری",
                "name": "رایانه و لپ‌تاپ",
                "name_en": "Computer & Laptop",
                "icon": "computer",
                "description": "رایانه‌های رومیزی، لپ‌تاپ‌های اداری و گیمینگ",
                "default_power_w": Decimal("120.00"),
                "default_daily_hours": Decimal("6.00"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("1.00"),
                "max_daily_hours": Decimal("24.00"),
                "display_order": 6,
                "variants": [
                    {"name": "لپ‌تاپ معمولی/اداری", "name_en": "Office Laptop", "model_identifier": "Office Laptop", "power_w": Decimal("65.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "لپ‌تاپ گیمینگ/مهندسی", "name_en": "Gaming Laptop", "model_identifier": "Gaming Laptop", "power_w": Decimal("180.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "کیس کامپیوتر رومیزی اداری + مانیتور", "name_en": "Desktop PC Office", "model_identifier": "Desktop PC", "power_w": Decimal("220.00"), "default_daily_hours": Decimal("6.00"), "default_quantity": 1},
                    {"name": "مودم اینترنت ADSL/فیبر", "name_en": "Internet Modem/Router", "model_identifier": "Modem", "power_w": Decimal("15.00"), "default_daily_hours": Decimal("24.00"), "default_quantity": 1},
                ],
            },
            {
                "category": cat_map["kitchen-home"],
                "subcategory": "آشپزخانه",
                "name": "چای‌ساز و کتری برقی",
                "name_en": "Electric Kettle & Tea Maker",
                "icon": "kettle",
                "description": "کتری برقی و سماور برقی خانگی",
                "default_power_w": Decimal("1800.00"),
                "default_daily_hours": Decimal("0.50"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("0.10"),
                "max_daily_hours": Decimal("5.00"),
                "display_order": 7,
                "variants": [
                    {"name": "کتری برقی ۱۵۰۰ وات", "name_en": "Electric Kettle 1500W", "model_identifier": "1500W", "power_w": Decimal("1500.00"), "default_daily_hours": Decimal("0.50"), "default_quantity": 1},
                    {"name": "چای‌ساز روهمی ۲۰۰۰ وات", "name_en": "Tea Maker 2000W", "model_identifier": "2000W", "power_w": Decimal("2000.00"), "default_daily_hours": Decimal("0.50"), "default_quantity": 1},
                ],
            },
            {
                "category": cat_map["kitchen-home"],
                "subcategory": "آشپزخانه",
                "name": "مایکروویو و ماکروفر",
                "name_en": "Microwave Oven",
                "icon": "microwave",
                "description": "مایکروویو خانگی و گرم‌کن برقی غذا",
                "default_power_w": Decimal("1200.00"),
                "default_daily_hours": Decimal("0.30"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("0.10"),
                "max_daily_hours": Decimal("4.00"),
                "display_order": 8,
                "variants": [],
            },
            {
                "category": cat_map["pumps-machinery"],
                "subcategory": "تاسیسات ساختمانی",
                "name": "پمپ آب خانگی",
                "name_en": "Domestic Water Pump",
                "icon": "pump",
                "description": "پمپ‌های تقویت فشار آب و آبرسانی ساختمان و باغ",
                "default_power_w": Decimal("550.00"),
                "default_daily_hours": Decimal("1.00"),
                "default_quantity": 1,
                "min_daily_hours": Decimal("0.20"),
                "max_daily_hours": Decimal("12.00"),
                "display_order": 9,
                "variants": [
                    {"name": "پمپ آب نیم اسب (0.5 HP)", "name_en": "Pump 0.5 HP", "model_identifier": "0.5 HP", "power_w": Decimal("375.00"), "default_daily_hours": Decimal("1.00"), "default_quantity": 1},
                    {"name": "پمپ آب ۱ اسب (1.0 HP)", "name_en": "Pump 1.0 HP", "model_identifier": "1.0 HP", "power_w": Decimal("750.00"), "default_daily_hours": Decimal("1.00"), "default_quantity": 1},
                    {"name": "پمپ شناور چاه ۲ اسب (2.0 HP)", "name_en": "Submersible Pump 2 HP", "model_identifier": "2.0 HP", "power_w": Decimal("1500.00"), "default_daily_hours": Decimal("2.00"), "default_quantity": 1},
                ],
            },
        ]

        for app_data in appliances_data:
            variants = app_data.pop("variants")
            app, _ = Appliance.objects.update_or_create(
                category=app_data["category"],
                name=app_data["name"],
                defaults=app_data,
            )
            for v_data in variants:
                ApplianceVariant.objects.update_or_create(
                    appliance=app,
                    name=v_data["name"],
                    defaults=v_data,
                )
            self.stdout.write(f"  Appliance '{app.name}' ({len(variants)} variants)")

        self.stdout.write("\nSeeding standard solar panels...")
        panels_data = [
            {
                "model_name": "AE-620M",
                "name": "پنل خورشیدی ۶۲۰ وات مونوکریستال AbarEnergy",
                "brand": "AbarEnergy",
                "rated_power_w": Decimal("620.00"),
                "description": "پنل خورشیدی استاندارد مرجع AbarEnergy با راندمان بالا مناسب سیستم‌های منفصل از شبکه و هیبرید.",
                "efficiency_pct": Decimal("21.80"),
                "is_active": True,
                "is_default": True,
                "display_order": 1,
            },
            {
                "model_name": "AE-550M",
                "name": "پنل خورشیدی ۵۵۰ وات مونوکریستال AbarEnergy",
                "brand": "AbarEnergy",
                "rated_power_w": Decimal("550.00"),
                "description": "پنل خورشیدی ۵۵۰ وات مونوکریستال اقتصادی مناسب مصارف ویلایی و مسکونی.",
                "efficiency_pct": Decimal("21.20"),
                "is_active": True,
                "is_default": False,
                "display_order": 2,
            },
        ]

        for p_data in panels_data:
            panel, created = SolarPanel.objects.update_or_create(
                model_name=p_data["model_name"],
                defaults=p_data,
            )
            action = "Created" if created else "Updated"
            self.stdout.write(f"  {action} SolarPanel '{panel.name}' ({panel.rated_power_w}W, default={panel.is_default})")

        self.stdout.write(self.style.SUCCESS("Catalog data foundation seeded successfully."))
