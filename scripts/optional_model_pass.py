#!/usr/bin/env python3
"""Optional model step. It must not be required for GitHub change detection.

This product does not call a model API. If a key is missing, expired, or the
vendor is down, the step exits 0 after the GitHub scan has already been written.
The key is never printed and never written into the data files.
"""

from __future__ import annotations

import os
import sys


def main() -> int:
    present = bool(os.environ.get("MODEL_API_KEY", "").strip())
    if not present:
        print("model pass skipped: MODEL_API_KEY absent. GitHub scan is already the record.")
        return 0
    print("model pass skipped: this studio does not send facts to a model API.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
