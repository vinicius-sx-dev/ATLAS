"""Skill-level Deep Knowledge Tracing with next-interaction supervision."""

import torch
from torch import nn


class DKT(nn.Module):
    def __init__(self, skills: int, embedding_size: int = 32, hidden_size: int = 64):
        super().__init__()
        if skills < 1:
            raise ValueError("At least one skill is required")
        self.skills = skills
        self.embedding = nn.Embedding(2 * skills + 1, embedding_size, padding_idx=0)
        self.recurrent = nn.LSTM(embedding_size, hidden_size, batch_first=True)
        self.output = nn.Linear(hidden_size, skills)

    def forward(self, skills: torch.Tensor, correctness: torch.Tensor) -> torch.Tensor:
        """Use -1 for padding and 0-based IDs for observed skills."""
        interaction = torch.where(skills >= 0, 2 * skills + correctness.long() + 1, 0)
        hidden, _ = self.recurrent(self.embedding(interaction))
        return self.output(hidden)

    def next_interaction_loss(
        self, skills: torch.Tensor, correctness: torch.Tensor
    ) -> torch.Tensor:
        previous = skills[:, :-1]
        targets = skills[:, 1:]
        valid = (previous >= 0) & (targets >= 0)
        if not valid.any():
            raise ValueError("Batch contains no consecutive observations")
        logits = self(previous, correctness[:, :-1])
        picked = logits.gather(-1, targets.clamp_min(0).unsqueeze(-1)).squeeze(-1)
        return nn.functional.binary_cross_entropy_with_logits(
            picked[valid], correctness[:, 1:][valid].float()
        )

    @torch.inference_mode()
    def predict_next(self, history: list[tuple[int, int]]) -> list[float] | None:
        if not history:
            return None
        if any(not 0 <= skill < self.skills or correct not in (0, 1) for skill, correct in history):
            raise ValueError("Invalid skill or outcome in history")
        device = self.embedding.weight.device
        skills = torch.tensor([[skill for skill, _ in history]], device=device)
        correctness = torch.tensor([[correct for _, correct in history]], device=device)
        return self(skills, correctness)[0, -1].sigmoid().tolist()
