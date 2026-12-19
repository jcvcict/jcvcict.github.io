import unittest

from provincias import transform


def feature(code="23", name="Jaén", coordinates=None):
    return {
        "properties": {"codigo": code, "provincia": name},
        "geometry": {"type": "Polygon", "coordinates": coordinates or
                     [[[-4.2, 37.5], [-3.1, 38.1], [-4.2, 37.5]]]},
    }


def collection(features):
    return {"crs": {"properties": {"name": "EPSG:4326"}},
            "numberMatched": len(features), "features": features}


class TransformTests(unittest.TestCase):
    def test_bounds_and_sort(self):
        rows = transform(collection([feature(), feature("04", "Almería")]))
        self.assertEqual(rows[0][0], "04")
        self.assertEqual(rows[1][2:], (-4.2, 37.5, -3.1, 38.1))

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            transform(collection([feature(), feature()]))

    def test_invalid_coordinate(self):
        with self.assertRaises(ValueError):
            transform(collection([feature(coordinates=[[[200, 37]]])]))

    def test_reversed_axes(self):
        with self.assertRaises(ValueError):
            transform(collection([feature(coordinates=[[[37.5, -4.2]]])]))

    def test_missing_attributes_and_geometry(self):
        for item in (feature(None), feature(name=None)):
            with self.assertRaises(ValueError):
                transform(collection([item]))
        item = feature()
        item["geometry"] = None
        with self.assertRaises(ValueError):
            transform(collection([item]))

    def test_wrong_crs_and_truncated_response(self):
        data = collection([feature()])
        data["crs"]["properties"]["name"] = "EPSG:3857"
        with self.assertRaises(ValueError):
            transform(data)
        data = collection([feature()])
        data["numberMatched"] = 2
        with self.assertRaises(ValueError):
            transform(data)


if __name__ == "__main__":
    unittest.main()
