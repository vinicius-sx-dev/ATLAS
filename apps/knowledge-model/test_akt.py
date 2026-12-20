import unittest

import torch

from akt import AKT


class AktSmoke(unittest.TestCase):
    def test_optimizes_next_outcomes_on_engineering_fixture(self):
        torch.manual_seed(7)
        torch.set_num_threads(1)
        model = AKT(2, 3, width=12, heads=3)
        skills = torch.tensor([[0, 0, 1], [0, 0, -1]])
        questions = torch.tensor([[0, 1, 2], [1, 0, -1]])
        outcomes = torch.tensor([[0, 0, 1], [0, 0, -1]])
        optimizer = torch.optim.Adam(model.parameters(), lr=0.02)
        initial = model.prediction_loss(skills, questions, outcomes).item()
        for _ in range(20):
            optimizer.zero_grad()
            loss = model.prediction_loss(skills, questions, outcomes)
            loss.backward()
            optimizer.step()
        self.assertLess(model.prediction_loss(skills, questions, outcomes).item(), initial)
        self.assertTrue(model(skills, questions, outcomes).isfinite().all())

    def test_current_and_future_responses_cannot_leak_into_predictions(self):
        model = AKT(2, 2, width=8, heads=2).eval()
        skills = torch.tensor([[0, 1, 0]])
        questions = torch.tensor([[0, 1, 0]])
        original = torch.tensor([[1, 1, 1]])
        modified = torch.tensor([[1, 0, 0]])
        torch.testing.assert_close(model(skills, questions, original)[:, :2], model(skills, questions, modified)[:, :2])
