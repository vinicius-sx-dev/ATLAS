import unittest

import torch

from dkt import DKT


class DktSmoke(unittest.TestCase):
    def test_training_and_inference_on_engineering_fixture(self):
        torch.manual_seed(13)
        torch.set_num_threads(1)
        model = DKT(2, embedding_size=8, hidden_size=12)
        skills = torch.tensor([[0, 1, 0, 1], [1, 0, 1, -1]])
        outcomes = torch.tensor([[0, 1, 0, 1], [1, 0, 1, 0]])
        optimizer = torch.optim.Adam(model.parameters(), lr=0.04)
        initial = model.next_interaction_loss(skills, outcomes).item()
        for _ in range(30):
            optimizer.zero_grad()
            loss = model.next_interaction_loss(skills, outcomes)
            loss.backward()
            optimizer.step()
        final = model.next_interaction_loss(skills, outcomes).item()
        self.assertLess(final, initial)
        self.assertIsNone(model.predict_next([]))
        probabilities = model.predict_next([(0, 0), (1, 1), (0, 0)])
        self.assertEqual(len(probabilities), 2)
        self.assertTrue(all(0 <= score <= 1 for score in probabilities))
        with self.assertRaises(ValueError):
            model.predict_next([(2, 1)])

    def test_prefix_predictions_do_not_access_future_responses(self):
        model = DKT(2).eval()
        skills = torch.tensor([[0, 1, 0]])
        outcomes = torch.tensor([[0, 1, 1]])
        altered = torch.tensor([[0, 0, 0]])
        torch.testing.assert_close(model(skills, outcomes)[:, 0], model(skills, altered)[:, 0])


if __name__ == "__main__":
    unittest.main()
