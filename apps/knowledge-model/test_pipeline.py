import json
import tempfile
import unittest
from pathlib import Path

from pipeline import corpus, cohorts, train, load_candidate, evaluate, metrics


class PipelineTest(unittest.TestCase):
    def test_disjoint_temporal_cohorts_and_offline_replay(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            events=[]
            for learner,start in [("training",0),("validation",100),("test",200),("crossing",98)]:
                for i in range(4):
                    events.append({"learner":learner,"skill":"s"+str(i%2),"item":"q"+str(i%2),"at":start+i,"correct":i%2})
            path=root/"fixture.json"
            path.write_text(json.dumps({"source":"engineering fixture","rights":"author-generated for tests","synthetic":True,"events":events}))
            _,groups=corpus(path)
            split,excluded=cohorts(groups,100,200)
            self.assertEqual(excluded,1)
            self.assertEqual([len(v) for v in split.values()],[1,1,1])
            for kind in ("dkt","akt"):
                output=root/kind
                manifest=train(path,output,100,200,kind,epochs=2)
                self.assertEqual(manifest["status"],"candidate_not_approved")
                self.assertIn("synthetic_corpus",manifest["promotion_blockers"])
                self.assertEqual(manifest["evaluation"]["test"]["neural"]["n"],3)
                model,loaded=load_candidate(output)
                replay=evaluate(model,split["test"],loaded["skills"],loaded["items"],kind)
                self.assertEqual(replay,manifest["evaluation"]["test"])
                self.assertEqual(replay["bkt"],manifest["evaluation"]["validation"]["bkt"])
                with (output/"weights.pt").open("ab") as f:
                    f.write(b"tampered")
                with self.assertRaises(ValueError):
                    load_candidate(output)

    def test_calibration_and_empty_cohort(self):
        result=metrics([0.25,0.75],[0,1])
        self.assertEqual(result["brier"],0.0625)
        self.assertEqual(result["ece_10"],0.25)
        with self.assertRaises(ValueError):
            cohorts({},100,200)
