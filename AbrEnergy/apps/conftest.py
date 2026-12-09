import shutil
import tempfile
from pathlib import Path

import pytest


pytest_plugins = []


def pytest_sessionfinish(session, exitstatus):
    """Remove temporary test MEDIA_ROOT created by config.settings.test."""
    from django.conf import settings

    media_root = getattr(settings, "MEDIA_ROOT", None)
    if not media_root:
        return
    media_path = Path(media_root).resolve()
    temp_root = Path(tempfile.gettempdir()).resolve()
    if media_path != temp_root and temp_root in media_path.parents and media_path.name.startswith("abrenv_test_media_"):
        shutil.rmtree(media_path, ignore_errors=True)
