"""Context-aware attentive knowledge tracing with a strict response mask."""

import math

import torch
from torch import nn


class MonotonicAttention(nn.Module):
    def __init__(self, width: int, heads: int):
        super().__init__()
        if heads < 1 or width % heads:
            raise ValueError("width must be a multiple of heads")
        self.heads = heads
        self.q = nn.Linear(width, width)
        self.k = nn.Linear(width, width)
        self.v = nn.Linear(width, width)
        self.project = nn.Linear(width, width, bias=False)
        self.decay = nn.Parameter(torch.zeros(heads))

    def forward(self, query, key, values, valid, include_current):
        batch, length, width = query.shape
        head_size = width // self.heads

        def split(tensor):
            return tensor.reshape(batch, length, self.heads, head_size).transpose(1, 2)

        logits = split(self.q(query)) @ split(self.k(key)).transpose(-1, -2)
        logits = logits / math.sqrt(head_size)
        positions = torch.arange(length, device=query.device)
        difference = positions[:, None] - positions[None, :]
        causal = difference >= (0 if include_current else 1)
        allowed = causal[None, None] & valid[:, None, None, :] & valid[:, None, :, None]
        masked = logits.masked_fill(~allowed, torch.finfo(logits.dtype).min)
        with torch.no_grad():
            context = masked.softmax(dim=-1).masked_fill(~allowed, 0)
            remaining = (context.sum(dim=-1, keepdim=True) - context.cumsum(dim=-1)).clamp_min(0)
            distance = (remaining * difference.clamp_min(0)).sqrt()
        discount = torch.exp(-nn.functional.softplus(self.decay)[None, :, None, None] * distance)
        attention = (logits * discount).masked_fill(~allowed, torch.finfo(logits.dtype).min)
        attention = attention.softmax(dim=-1).masked_fill(~allowed, 0)
        attended = (attention @ split(self.v(values))).transpose(1, 2).reshape(batch, length, width)
        return self.project(attended)


class AKT(nn.Module):
    def __init__(self, skills: int, questions: int, width: int = 64, heads: int = 4):
        super().__init__()
        if skills < 1 or questions < 1:
            raise ValueError("At least one skill and one question are required")
        self.concept = nn.Embedding(skills + 1, width, padding_idx=0)
        self.concept_variation = nn.Embedding(skills + 1, width, padding_idx=0)
        self.item_difficulty = nn.Embedding(questions + 1, 1, padding_idx=0)
        nn.init.zeros_(self.item_difficulty.weight)
        self.outcome = nn.Embedding(2, width)
        self.question_encoder = MonotonicAttention(width, heads)
        self.response_encoder = MonotonicAttention(width, heads)
        self.retriever = MonotonicAttention(width, heads)
        self.question_norm = nn.LayerNorm(width)
        self.response_norm = nn.LayerNorm(width)
        self.predictor = nn.Sequential(nn.Linear(2 * width, width), nn.GELU(), nn.Linear(width, 1))

    def forward(self, skill_ids, question_ids, outcomes):
        """Zero-based IDs and trailing -1 padding. The output predicts each item before its answer."""
        valid = (skill_ids >= 0) & (question_ids >= 0)
        concept_ids = (skill_ids + 1).clamp_min(0)
        item_ids = (question_ids + 1).clamp_min(0)
        difficulty = self.item_difficulty(item_ids)
        query = self.concept(concept_ids) + difficulty * self.concept_variation(concept_ids)
        interactions = query + self.outcome(outcomes.clamp_min(0).long())
        context = self.question_norm(query + self.question_encoder(query, query, query, valid, True))
        knowledge = self.response_norm(
            interactions + self.response_encoder(interactions, interactions, interactions, valid, True)
        )
        retrieved = self.retriever(context, context, knowledge, valid, False)
        return self.predictor(torch.cat([context, retrieved], dim=-1)).squeeze(-1)

    def prediction_loss(self, skill_ids, question_ids, outcomes, difficulty_penalty: float = 1e-5):
        observed = (skill_ids >= 0) & (question_ids >= 0) & (outcomes >= 0)
        observed[:, 0] = False
        if not observed.any():
            raise ValueError("Batch contains no outcomes with prior context")
        logits = self(skill_ids, question_ids, outcomes)
        likelihood = nn.functional.binary_cross_entropy_with_logits(logits[observed], outcomes[observed].float())
        return likelihood + difficulty_penalty * self.item_difficulty.weight.square().sum()
