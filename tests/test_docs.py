import json
import pathlib
import unittest

class RepositorySmokeTest(unittest.TestCase):
    def test_documentation_present(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        readme = (root / "README.md").read_text(encoding="utf-8", errors="replace")
        self.assertTrue(readme.strip(), "README.md must not be empty")
        self.assertIn("#", readme)
        self.assertRegex(readme, r"(?i)install|usage|what")

    def test_license_present(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        self.assertTrue((root / "LICENSE").exists(), "LICENSE required")

if __name__ == "__main__":
    unittest.main()
