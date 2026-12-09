import json
from django.core.management.base import BaseCommand, CommandError
from apps.calculator.city_import_service import import_iran_cities, DEFAULT_EXCEL_PATH


class Command(BaseCommand):
    help = "Import verified Iranian cities and PSH radiation values from the official Excel dataset (dry-run by default)."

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
            help="Auto-assign cities to active SolarZones based on official PSH thresholds.",
        )
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Persist changes to the database inside a transaction (dry-run by default).",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Preview changes without modifying the database (default behavior).",
        )
        parser.add_argument(
            "--json",
            action="store_true",
            help="Output full import report as JSON.",
        )

    def handle(self, *args, **options):
        if options["apply"] and options["dry_run"]:
            raise CommandError("Cannot specify both --apply and --dry-run.")

        file_path = options["file"]
        assign_zones = options["assign_zones"]
        dry_run = not options["apply"]
        mode = "DRY-RUN" if dry_run else "APPLY"

        if not options["json"]:
            self.stdout.write(f"[{mode}] Starting import from: {file_path}")

        try:
            stats = import_iran_cities(
                excel_path=file_path,
                auto_assign_preliminary_zones=assign_zones,
                dry_run=dry_run,
            )
            if options["json"]:
                self.stdout.write(json.dumps(stats, ensure_ascii=False, indent=2))
                return

            self.stdout.write(self.style.SUCCESS(
                f"[{mode}] Import summary:\n"
                f"- Scanned rows: {stats['total_rows_scanned']}\n"
                f"- Cities {'would create' if dry_run else 'created'}: {stats['cities_created']}\n"
                f"- Cities {'would update' if dry_run else 'updated'}: {stats['cities_updated']}\n"
                f"- Cities unchanged: {stats['cities_unchanged']}\n"
                f"- Zones {'would assign' if dry_run else 'assigned'}: {stats['zones_assigned']}\n"
                f"- Conflicts (zone/duplicate): {stats['conflict_count']}\n"
                f"- Rejected rows (invalid): {stats['rejected_count']}\n"
                f"- Total cities in DB: {stats['total_cities']}\n"
                f"- Provinces in DB: {stats['total_provinces']}"
            ))
            if stats["rejected_count"] > 0:
                self.stdout.write(self.style.WARNING(
                    f"Rejected rows detail: {json.dumps(stats['rejected_rows'], ensure_ascii=False)}"
                ))
            if stats["conflict_count"] > 0:
                self.stdout.write(self.style.WARNING(
                    f"Conflicts detail: zone_conflicts={json.dumps(stats['zone_conflicts'], ensure_ascii=False)}, "
                    f"duplicates={json.dumps(stats['duplicate_rows'], ensure_ascii=False)}"
                ))
        except Exception as e:
            self.stderr.write(self.style.ERROR(f"[{mode}] Import failed: {e}"))
            raise
