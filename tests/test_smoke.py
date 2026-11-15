import unittest

import half_onion


class SmokeTests(unittest.TestCase):
    def test_package_metadata_is_defined(self) -> None:
        self.assertEqual(half_onion.APP_NAME, "Half Onion")
        self.assertEqual(half_onion.TAGLINE, "Dinner from what you already have.")
