import hashlib
from django.db import migrations, models


def hash_existing_tokens_and_update_achievement(apps, schema_editor):
    EnergyCardShareToken = apps.get_model("calculator", "EnergyCardShareToken")
    for obj in EnergyCardShareToken.objects.all():
        raw = getattr(obj, "token", "") or ""
        obj.token_hash = hashlib.sha256(raw.encode("utf-8")).hexdigest()
        obj.save(update_fields=["token_hash"])

    Achievement = apps.get_model("calculator", "Achievement")
    Achievement.objects.filter(code="energy_card_shared").update(
        title_fa="انتشار کارت عمومی",
        title_en="Public Card Publisher",
        title_ar="ناشر بطاقة الطاقة العامة",
        description_fa="کارت انرژی خود را با رضایت صریح منتشر کرده و لینک عمومی فعال بسازید (اعطا هنگام انتشار عمومی).",
        description_en="Publish your Energy Card with explicit consent and activate a public link (awarded upon publishing).",
        description_ar="انشر بطاقة الطاقة الخاصة بك بموافقة صريحة وفعّل رابطاً عاماً (تُمنح عند النشر العام).",
    )


class Migration(migrations.Migration):

    dependencies = [
        ("calculator", "0007_achievement_energycard_energycardsharetoken_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="energycardsharetoken",
            name="token_hash",
            field=models.CharField(max_length=64, null=True),
        ),
        migrations.RunPython(
            hash_existing_tokens_and_update_achievement,
            migrations.RunPython.noop,
        ),
        migrations.RemoveField(
            model_name="energycardsharetoken",
            name="token",
        ),
        migrations.AlterField(
            model_name="energycardsharetoken",
            name="token_hash",
            field=models.CharField(db_index=True, max_length=64, unique=True),
        ),
    ]
