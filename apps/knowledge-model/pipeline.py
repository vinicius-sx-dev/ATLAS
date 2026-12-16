"""Offline experiment runner. Never changes the serving BKT policy.

Input: JSON containing source, rights, synthetic, and pseudonymous event IDs
(learner, skill, item, at in UTC seconds, correct 0/1).
No personal data, labels derived from open AI grading, or content text.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
from collections import defaultdict

import torch
from dkt import DKT
from akt import AKT


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def corpus(path):
    data = json.loads(Path(path).read_text())
    if not isinstance(data["synthetic"], bool) or not data["source"].strip() or not data["rights"].strip():
        raise ValueError("Corpus provenance is required")
    groups = defaultdict(list)
    for event in data["events"]:
        if set(event) != {"learner", "skill", "item", "at", "correct"}:
            raise ValueError("Unexpected fields or missing observation")
        if any(not isinstance(event[key], str) or not event[key] for key in ("learner", "skill", "item")):
            raise ValueError("Invalid pseudonymous identity")
        if type(event["at"]) is not int or type(event["correct"]) is not int or event["correct"] not in (0, 1):
            raise ValueError("Invalid timestamp or outcome")
        groups[event["learner"]].append(event)
    for events in groups.values():
        events.sort(key=lambda event: event["at"])
        if len({event["at"] for event in events}) != len(events):
            raise ValueError("Ambiguous ordering within learner")
    return data, groups


def cohorts(groups, validation_start, test_start):
    """Disjoint learners, strict time windows; spanning learners excluded."""
    if validation_start >= test_start:
        raise ValueError("Invalid time boundaries")
    result = {name: [] for name in ("train", "validation", "test")}
    excluded = 0
    for learner in sorted(groups):
        events = groups[learner]
        if len(events) < 2:
            excluded += 1
            continue
        first, last = events[0]["at"], events[-1]["at"]
        part = ("train" if last < validation_start else
                "validation" if first >= validation_start and last < test_start else
                "test" if first >= test_start else None)
        if part is None:
            excluded += 1
        else:
            result[part].append(events)
    if any(not part for part in result.values()):
        raise ValueError("Each disjoint temporal cohort must contain a learner")
    return result, excluded


def vocabulary(training, field):
    return {key: i for i, key in enumerate(sorted({event[field] for history in training for event in history}))}


def encode(history, skills, items):
    # Do not silently map unseen skills/items to trained embeddings.
    # Cut at first unseen item to avoid artificial adjacency in subsequences.
    valid = []
    for event in history:
        if event["skill"] not in skills or event["item"] not in items:
            break
        valid.append(event)
    if len(valid) < 2:
        return None, len(history) - 1
    data = [[skills[e["skill"]] for e in valid], [items[e["item"]] for e in valid], [e["correct"] for e in valid]]
    return tuple(torch.tensor([row], dtype=torch.long) for row in data), len(history) - len(valid)


def baseline(history):
    """Correct-answer probability from same diagnostic BKT policy, before observation."""
    mastery = {}
    predictions = []
    for index, event in enumerate(history):
        p = mastery.get(event["skill"], 0.5)
        q = p * 0.9 + (1 - p) * 0.25
        if index:
            predictions.append(q)
        mastery[event["skill"]] = p * (0.9 if event["correct"] else 0.1) / (q if event["correct"] else 1-q)
    return predictions


def metrics(probabilities, labels):
    if not labels or len(probabilities) != len(labels):
        raise ValueError("No comparable predictions")
    n = len(labels)
    log_loss = -sum(y*math.log(max(1e-7,p))+(1-y)*math.log(max(1e-7,1-p)) for p,y in zip(probabilities,labels))/n
    brier = sum((p-y)**2 for p,y in zip(probabilities,labels))/n
    bins = []
    for i in range(10):
        selected = [(p,y) for p,y in zip(probabilities,labels) if min(9,int(p*10)) == i]
        count = len(selected)
        bins.append({"lower":i/10,"count":count,"prediction":sum(p for p,_ in selected)/count if count else None,
                     "observed":sum(y for _,y in selected)/count if count else None})
    ece = sum(b["count"]*abs(b["prediction"]-b["observed"]) for b in bins if b["count"])/n
    return {"n":n,"log_loss":log_loss,"brier":brier,"ece_10":ece,"calibration_bins":bins}


@torch.inference_mode()
def evaluate(model, histories, skills, items, kind):
    model.eval()
    labels, probabilities, bkt = [], [], []
    omitted = 0
    for history in histories:
        encoded, skipped = encode(history, skills, items)
        omitted += skipped
        if encoded is None:
            continue
        s, q, y = encoded
        if kind == "dkt":
            logits = model(s[:,:-1],y[:,:-1]).gather(-1,s[:,1:].unsqueeze(-1)).squeeze(-1)
        else:
            logits = model(s,q,y)[:,1:]
        selected = y[0,1:].tolist()
        labels.extend(selected)
        probabilities.extend(logits.sigmoid()[0].tolist())
        bkt.extend(baseline(history[:len(selected)+1]))
    return {"neural":metrics(probabilities,labels),"bkt":metrics(bkt,labels),"omitted_targets":omitted}


def train(path, output, validation_start, test_start, kind="dkt", epochs=3, seed=21):
    if kind not in ("dkt","akt") or not 1 <= epochs <= 100:
        raise ValueError("Invalid experiment config")
    data, groups = corpus(path)
    split, excluded = cohorts(groups, validation_start, test_start)
    skills, items = vocabulary(split["train"],"skill"), vocabulary(split["train"],"item")
    torch.manual_seed(seed)
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    model = DKT(len(skills)) if kind == "dkt" else AKT(len(skills),len(items))
    optimizer = torch.optim.Adam(model.parameters(),lr=0.001)
    train_loss = []
    for _ in range(epochs):
        model.train()
        total = 0
        for history in split["train"]:
            encoded, _ = encode(history,skills,items)
            s,q,y = encoded
            optimizer.zero_grad()
            loss = model.next_interaction_loss(s,y) if kind == "dkt" else model.prediction_loss(s,q,y)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(),5.0)
            optimizer.step()
            total += float(loss.detach())
        train_loss.append(total/len(split["train"]))
    evaluations = {part:evaluate(model,split[part],skills,items,kind) for part in ("validation","test")}
    output = Path(output)
    output.mkdir(mode=0o700,parents=True,exist_ok=False)
    weights = output/"weights.pt"
    torch.save(model.state_dict(),weights)
    manifest = {
        "schema":1,"kind":kind,"corpus_sha256":digest(path),"source":data["source"],"rights":data["rights"],
        "synthetic":data["synthetic"],"torch":str(torch.__version__),"seed":seed,"epochs":epochs,
        "validation_start":validation_start,"test_start":test_start,"optimizer":"Adam","lr":0.001,
        "gradient_clip":5.0,"train_loss":train_loss,"learner_counts":{part:len(group) for part,group in split.items()},
        "excluded_learners":excluded,"skills":skills,"items":items,"weights_sha256":digest(weights),
        "code_sha256":{name:digest(Path(__file__).parent/name) for name in ("pipeline.py","dkt.py","akt.py")},
        "evaluation":evaluations,"status":"candidate_not_approved",
        "promotion_blockers":["synthetic_corpus"] if data["synthetic"] else ["independent_review_and_calibration_required"],
    }
    (output/"manifest.json").write_text(json.dumps(manifest,indent=2,allow_nan=False)+"\n")
    return manifest


def load_candidate(path):
    """Integrity-checked offline replay, without pickle execution."""
    path = Path(path)
    manifest = json.loads((path/"manifest.json").read_text())
    if manifest["schema"] != 1 or manifest["kind"] not in ("dkt","akt") or digest(path/"weights.pt") != manifest["weights_sha256"]:
        raise ValueError("Invalid or altered candidate")
    model = DKT(len(manifest["skills"])) if manifest["kind"] == "dkt" else AKT(len(manifest["skills"]),len(manifest["items"]))
    model.load_state_dict(torch.load(path/"weights.pt",map_location="cpu",weights_only=True))
    model.eval()
    return model,manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("corpus")
    parser.add_argument("output")
    parser.add_argument("--validation-start",required=True,type=int)
    parser.add_argument("--test-start",required=True,type=int)
    parser.add_argument("--model",choices=["dkt","akt"],default="dkt")
    parser.add_argument("--epochs",type=int,default=3)
    args=parser.parse_args()
    manifest=train(args.corpus,args.output,args.validation_start,args.test_start,args.model,args.epochs)
    print(json.dumps({k:manifest[k] for k in ("kind","learner_counts","evaluation","status","promotion_blockers")},indent=2))
