# مرجع مدل‌های داده (Data Model Reference)

مبنای استخراج: فایل‌های `models.py` و `translation_models.py` در ۱۲ اپلیکیشن `AbrEnergy/apps/`.

---

## ۱. `users` و `core` و `notifications` و `media_manager`
- **`User`** (`users`): `id` (UUID), `email` (unique), `phone_number` (unique, nullable), `full_name`, `role` (۹ نقش), `avatar`, `bio`, `is_active`, `token_version`.
- **`SiteSettings`** (`core`, Singleton `pk=1`): اطلاعات شرکت، لوگو، فاوآیکون، آدرس ساختاریافته، شبکه‌های اجتماعی، سئو، `maintenance_mode`.
- **`ActivityLog`** (`core`): FK به `User` (`SET_NULL`), `action`, `model_name`, `object_id`, `object_repr`, `changes`, `ip_address`, `timestamp`.
- **`SeoKeyword`** (`core`): `keyword`, `locale`, `target_country`, `target_page`, `search_intent`, `priority`, آمار رتبه و کلیک.
- **`MediaFile`** (`media_manager`): `file`, `thumbnail`, `file_type` (`image`/`document`), `mime_type`, `file_size`, `uploaded_by` (`SET_NULL`), `is_temp`.
- **`Notification`** (`notifications`): `recipient` (`CASCADE`), `sender` (`SET_NULL`), `title`, `message`, `notification_type`, `link`, `is_read`, `read_at`.

---

## ۲. `calculator` (ماشین‌حساب، جغرافیا، کارت انرژی، گیمیفیکیشن)
- **`AnonymousSession`**: `token_hash` (SHA-256, unique), `expires_at`, `is_revoked`.
- **`CalculationHistory`**: FK `user` (`SET_NULL`), `session_id`, `daily_consumption`, `city`, `irradiation` (PSH), `battery_type`, `system_type`, `panel_capacity`, `panel_count`, `battery_capacity`, `appliances` (`JSONField`), `autonomy_days`, `calculation_details` (`JSONField`).
- **`ApplianceCategory`** ← **`Appliance`** (`SET_NULL`) ← **`ApplianceVariant`** (`CASCADE`).
- **`SolarZone`** (`code` unique, `psh_value`, `color`, `min_psh`, `max_psh`).
- **`Province`** ← **`City`** (`CASCADE`, `unique_together: [province, name]`, FK `zone -> SolarZone` با `SET_NULL`, `psh`, `latitude`, `longitude`, `average_temperature`, `optimum_tilt`).
- **`SolarPanel`**: `name`, `model_name` (`AE-620M`), `brand`, `rated_power_w` (`620.00`), `efficiency_pct`, FK `product` (`SET_NULL`), `is_default`, `is_active`.
- **`EnergyCard`**: FK `calculation` (`SET_NULL`), FK `user` (`SET_NULL`), `session_id`, فیلدهای اسنپ‌شات مهندسی، `phone_number`, `phone_consent`, `sharing_consent`, `is_public`.
- **`EnergyCardShareToken`**: FK `card` (`CASCADE`), `token_hash` (SHA-256, unique), `is_active` (UniqueConstraint فقط یک توکن فعال به ازای هر کارت).
- **`Achievement`**, **`UserAchievement`** (UniqueConstraint برای `[user, achievement]` و `[session_id, achievement]`), **`UserProgress`** (`total_points`, `level`, شمارنده‌ها).
- **`EnvironmentalFactor`**: `version`, `status` (`VERIFIED`/`PROVISIONAL`/`UNAVAILABLE`), `reference_tree_species` (`Quercus brantii Lindl.`), `reference_tree_age_years` (`15`), `co2_emission_factor_kg_per_kwh`.

---

## ۳. `products`, `articles`, `services`, `projects`, `gallery`, `contacts`, `homepage`
- **`products`**: `ProductCategory` (سلسله‌مراتبی با `CheckConstraint` عدم خودارجاعی), `SlugHistory`, `Product` (`sku` unique, `status`, `visibility`, `is_active`), `ProductImage` (یک کاور یکتا), `ProductDocument`, `ProductAttributeDefinition`, `ProductAttributeValue`, `ProductSpecification`, `ProductPrice` (۶ `CheckConstraint`), `RelatedProduct`, به همراه `ProductTranslation` و `ProductCategoryTranslation`.
- **`articles`**, **`services`**, **`projects`**, **`gallery`**: مدل‌های اصلی به همراه `*Translation` (`unique_together: [parent, language]`).
- **`contacts`**: `ContactRequest` (FK `assigned_to -> User`), `ProjectInquiry` (FK `assigned_admin -> User`).
- **`homepage`**: `HomepageConfig` (Singleton `pk=1`), `HomepageSection`, `HomepageFeaturedProduct`, `HomepageCategory`, `HomepageService`, `HomepageProject`, `HomepageArticle`, `HomepageVisual`.
