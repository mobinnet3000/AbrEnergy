import json
from django.core.management.base import BaseCommand
from apps.calculator.city_import_service import import_iran_cities, DEFAULT_EXCEL_PATH


class Command(BaseCommand):
    help = "Import verified Iranian cities and PSH radiation values from the official Excel dataset."

    def add_arguments(self, parser):
        parser.add_argument(
            "--file",
            type=str,
            default=DEFAULT_EXCEL_PATH,
            help="Path to Iran-Cities - PSH.xlsx",
        )
        parser.add_argument(
            "--assign-zones",
            action="store_true",
            help="Auto-assign cities to active SolarZones based on min/max PSH ranges.",
        )

    def handle(self, *args, **options):
        file_path = options["file"]
        assign_zones = options["assign_zones"]
        self.stdout.write(f"Starting import from: {file_path}")

        try:
            stats = import_iran_cities(excel_path=file_path, auto_assign_preliminary_zones=assign_zones)
            self.stdout.write(self.style.SUCCESS(
                f"Successfully completed import:\n"
                f"- Scanned rows: {stats['total_rows_scanned']}\n"
                f"- Cities created: {stats['cities_created']}\n"
                f"- Cities updated: {stats['cities_updated']}\n"
                f"- Total cities in DB: {stats['total_cities']}\n"
                f"- Provinces in DB: {stats['total_provinces']}\n"
                f"- Rejected rows: {stats['rejected_count']}"
            ))
            if stats["rejected_count"] > 0:
                self.stdout.write(self.style.WARNING(
                    f"Rejected rows detail: {json.dumps(stats['rejected_rows'], ensure_ascii=False)}"
                ))
        except Exception as e:
            self.stderr.write(self.style.ERROR(f"Import failed: {e}"))
            raise
