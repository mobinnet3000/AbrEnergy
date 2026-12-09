import json
from django.core.management.base import BaseCommand
from apps.calculator.psh_zones import sync_city_zones


class Command(BaseCommand):
    help = "Audit and safely assign official Phase 20.2 PSH zones to City records."

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Apply official zone assignments to unassigned cities (dry-run by default).",
        )
        parser.add_argument(
            "--fix-conflicts",
            action="store_true",
            help="Also update cities whose existing zone conflicts with their PSH classification (requires --apply).",
        )
        parser.add_argument(
            "--json",
            action="store_true",
            help="Output full audit/sync report as JSON.",
        )

    def handle(self, *args, **options):
        apply_changes = options["apply"]
        fix_conflicts = options["fix_conflicts"]
        report = sync_city_zones(apply=apply_changes, overwrite_conflicts=fix_conflicts)

        if options["json"]:
            self.stdout.write(json.dumps(report, ensure_ascii=False, indent=2))
            return

        mode = "APPLY" if apply_changes else "DRY-RUN AUDIT"
        self.stdout.write(f"[{mode}] Provinces: {report['total_provinces']}, Cities: {report['total_cities']}")
        self.stdout.write(
            f"  Consistent: {report['already_consistent']} | "
            f"Unassigned: {report['unassigned_count']} | "
            f"Assigned: {report['assigned_count']} | "
            f"Conflicts: {report['conflicts_count']} (Resolved: {report['conflicts_resolved_count']}) | "
            f"Invalid PSH: {report['unresolved_invalid_psh_count']}"
        )
        self.stdout.write(f"  Zone distribution: {report['zone_distribution']}")
