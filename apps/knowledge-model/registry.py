"""Offline candidate registry. Active is *shadow-inference only*, never serving mastery."""
import argparse
import fcntl
import json
import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from pipeline import digest, load_candidate

IDENTIFIER = re.compile(r"^[A-Za-z0-9._-]{1,120}$")


def utc():
    return datetime.now(timezone.utc).isoformat()


class Registry:
    def __init__(self, root):
        self.root = Path(root)
        self.root.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.state = self.root / "registry.json"

    def change(self, operation):
        with (self.root / ".lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            data = json.loads(self.state.read_text()) if self.state.exists() else {
                "schema": 1, "active_shadow": None, "candidates": {}, "history": []
            }
            result = operation(data)
            with tempfile.NamedTemporaryFile(mode="w", dir=self.root, delete=False) as file:
                path = file.name
                json.dump(data, file, indent=2, allow_nan=False)
                file.flush()
                os.fsync(file.fileno())
            os.replace(path, self.state)
            return result

    def register(self, candidate):
        candidate = Path(candidate).resolve(strict=True)
        _, manifest = load_candidate(candidate)
        identifier = digest(candidate / "manifest.json")
        def op(data):
            record = {"path": str(candidate), "weights_sha256": manifest["weights_sha256"],
                      "synthetic": manifest["synthetic"], "kind": manifest["kind"]}
            if identifier in data["candidates"]:
                if data["candidates"][identifier] != record:
                    raise ValueError("Candidate identity collision")
                return identifier
            data["candidates"][identifier] = record
            data["history"].append({"operation": "register", "id": identifier, "at": utc()})
            return identifier
        return self.change(op)

    @staticmethod
    def validated(data, identifier):
        record = data["candidates"].get(identifier)
        if record is None:
            raise ValueError("Unregistered candidate")
        path = Path(record["path"])
        if digest(path / "manifest.json") != identifier:
            raise ValueError("Manifest changed")
        model, manifest = load_candidate(path)
        if manifest["weights_sha256"] != record["weights_sha256"]:
            raise ValueError("Weights changed")
        return model, manifest

    def activate(self, identifier, review_path):
        """Human-reviewed shadow activation only, not production gate promotion."""
        review_path = Path(review_path)
        review = json.loads(review_path.read_text())
        review_hash = digest(review_path)

        def op(data):
            _, manifest = self.validated(data, identifier)
            if manifest["synthetic"]:
                raise ValueError("Synthetic corpus cannot be promoted")
            # A review is an operator-controlled attestation, not cryptographic
            # proof of identity. Files must be stored under restricted access.
            required = {"candidate", "review_id", "reviewer", "dataset_owner",
                        "rights_verified", "bias_reviewed", "calibration_reviewed",
                        "min_learners_per_split", "max_ece", "max_omitted_fraction", "decision"}
            if set(review) != required or review["candidate"] != identifier or review["decision"] != "approve_shadow":
                raise ValueError("Independent review required")
            if any(not isinstance(review[k], str) or not IDENTIFIER.fullmatch(review[k])
                   for k in ("review_id", "reviewer", "dataset_owner")) or review["reviewer"] == review["dataset_owner"]:
                raise ValueError("Independent reviewer required")
            if any(review[k] is not True for k in ("rights_verified", "bias_reviewed", "calibration_reviewed")):
                raise ValueError("Missing reviewer attestations")
            n = review["min_learners_per_split"]
            max_ece = review["max_ece"]
            omitted = review["max_omitted_fraction"]
            if type(n) is not int or n < 100 or type(max_ece) not in (float, int) or not 0 < max_ece <= 0.1 or type(omitted) not in (float, int) or not 0 <= omitted <= 0.1:
                raise ValueError("Review criteria below engineering safety floor")
            if min(manifest["learner_counts"].values()) < n:
                raise ValueError("Insufficient learner count")
            for part in ("validation", "test"):
                evaluation = manifest["evaluation"][part]
                neural, bkt = evaluation["neural"], evaluation["bkt"]
                if not neural["n"] or neural["ece_10"] > max_ece or neural["log_loss"] > bkt["log_loss"] or neural["brier"] > bkt["brier"]:
                    raise ValueError("Candidate failed comparative metrics")
                if evaluation["omitted_targets"] / (neural["n"] + evaluation["omitted_targets"]) > omitted:
                    raise ValueError("Candidate failed coverage")
            previous = data["active_shadow"]
            data["active_shadow"] = identifier
            data["history"].append({"operation": "activate_shadow", "id": identifier,
                                    "previous": previous, "review_sha256": review_hash,
                                    "review_id": review["review_id"], "at": utc()})
            return identifier
        return self.change(op)

    def rollback_to_bkt(self, reason):
        if not isinstance(reason, str) or not reason.strip() or len(reason) > 500:
            raise ValueError("Rollback reason required")
        def op(data):
            previous = data["active_shadow"]
            data["active_shadow"] = None
            data["history"].append({"operation": "rollback_to_bkt", "previous": previous,
                                    "reason": reason, "at": utc()})
        self.change(op)

    def load_shadow(self):
        """Integrity-checked experiment replay; never used in API decisions."""
        if not self.state.exists():
            return None
        data = json.loads(self.state.read_text())
        identifier = data["active_shadow"]
        return self.validated(data, identifier) if identifier else None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("registry")
    sub = parser.add_subparsers(dest="operation", required=True)
    sub.add_parser("register").add_argument("candidate")
    activation = sub.add_parser("activate-shadow")
    activation.add_argument("candidate_id")
    activation.add_argument("review")
    sub.add_parser("rollback").add_argument("reason")
    args = parser.parse_args()
    registry = Registry(args.registry)
    if args.operation == "register":
        print(registry.register(args.candidate))
    elif args.operation == "activate-shadow":
        print(registry.activate(args.candidate_id, args.review))
    else:
        registry.rollback_to_bkt(args.reason)
        print("BKT fallback recorded")
