---
title: The score that beat a perfect recommender
date: 2026-09-06
project: CineMind
summary: My recommender scored higher than an oracle that knew every user's real taste. That can't happen, so I went looking for the leak.
sources:
  - label: The fix log, sessions 2 to 4
    href: https://github.com/Avnish1505/cinemind-ai/blob/853ebcf4c2a0e4ece9ad2bee0fb3669f54907243/docs/fix_log.md
  - label: The point-in-time features
    href: https://github.com/Avnish1505/cinemind-ai/blob/853ebcf4c2a0e4ece9ad2bee0fb3669f54907243/feature_store/point_in_time.py
---

## Problem

My two-tower recommender reached a Recall@10 of 0.1844. An oracle that is handed every user's true taste and every film's true popularity scored 0.1610 on the same users. Nothing honest can beat it.

## Context

CineMind began on data I generated: 5,000 users, 2,000 films and 300,000 views. Synthetic data has one real advantage. I know the taste behind every view, so I can compute the best score that any model could reach. For each user the last film they liked is held back, and the model has to put it in its top ten.

## What I tried

Before that, the model was terrible: 0.023, when showing everyone the same ten popular films scores 0.147. The cause was the loss. Other films in a batch serve as the wrong answers, popular films turn up there more often, and the model learns to ignore popularity altogether. I added the standard correction for that, and a learned bias for each film. Recall went from 0.023 to 0.184.

## What failed

The result itself. It was above the oracle.

## How I debugged it

I already had a suspect. The model's inputs include averages, such as a film's mean rating and how active a user is. They were computed over the whole log, and the whole log includes the very view being predicted.

I rebuilt the inputs using only what had happened before each held-back view and scored the same trained model again. 0.1844 fell to 0.1384, below the oracle.

A second check found a different fault. Only 116 of the 2,000 films appeared in anyone's top ten. The model had gone from ignoring popularity to recommending little else, and recall had gone up while it happened.

## Solution

Every input is now computed as of the moment it's used, in training and in evaluation, and tests check it. Trained that way, and scored without removing films already seen, the model gets 0.1086 against 0.1096 for plain popularity and 0.1198 for the oracle. It ties with a very simple baseline, and that's the honest number.

I marked 0.1844 as retracted everywhere it appeared and moved the project to real ratings. On MovieLens-1M the current model does beat its baseline, in all three training runs.

## What I learned

The number had passed three rounds of review, because all of them looked at recall. One comparison with an upper bound caught it.

Real data has no oracle. So on MovieLens every result sits next to a nearest-neighbour baseline, with coverage and the link to popularity reported beside it.
