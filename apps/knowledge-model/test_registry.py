import json
import tempfile
import unittest
from pathlib import Path

from pipeline import train
from registry import Registry


class RegistryTest(unittest.TestCase):
    def test_real_artifact_integrity_synthetic_rejection_and_fallback(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            corpus = root / "fixture.json"
            corpus.write_text(json.dumps({
                "source": "isolated engineering fixture", "rights": "test-only", "synthetic": True,
                "events": [{"learner": learner, "skill": "s", "item": "item",
                            "at": start+i, "correct": i % 2}
                           for learner,start in (("a",0),("b",100),("c",200)) for i in range(4)]
            }))
            candidate = root / "candidate"
            train(corpus,candidate,100,200,epochs=1)
            registry = Registry(root / "registry")
            identifier = registry.register(candidate)
            self.assertEqual(registry.register(candidate),identifier)
            review = root / "review.json"
            review.write_text("{}")
            with self.assertRaisesRegex(ValueError,"Synthetic corpus"):
                registry.activate(identifier,review)
            self.assertIsNone(registry.load_shadow())
            registry.rollback_to_bkt("No eligible candidate from smoke data")
            history = json.loads(registry.state.read_text())["history"]
            self.assertEqual([h["operation"] for h in history],["register","rollback_to_bkt"])
            self.assertIsNone(registry.load_shadow())
            with (candidate / "manifest.json").open("a") as stream:
                stream.write(" ")
            with self.assertRaisesRegex(ValueError,"Manifest changed"):
                registry.activate(identifier,review)
