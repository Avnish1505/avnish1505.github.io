---
title: The search that scored every passage zero
date: 2026-09-22
project: Startup Success Predictor
summary: I asked my retrieval system "Why do startups fail?" It had a document with that title, and it scored every passage 0.0000.
sources:
  - label: The retrieval evaluation, misses included
    href: https://github.com/Avnish1505/startup-success-predictor/blob/7b3a6e4cc6dff3543bfb66cf5595b401578a6e91/RETRIEVAL_EVAL.md
  - label: The retrieval code
    href: https://github.com/Avnish1505/startup-success-predictor/blob/7b3a6e4cc6dff3543bfb66cf5595b401578a6e91/src/advisor/retrieval.py
---

## Problem

The advisor in my startup predictor answers questions from a small set of documents. I typed the most obvious question there is, "Why do startups fail?" One of the documents is about exactly that. Every passage in the collection scored 0.0000.

## Context

The advisor has no language model. The first version did: it sent the question to Gemini with nothing to ground it, and when that failed it printed the raw error into the chat. I replaced it with retrieval over six documents with sources I had checked, cut into 21 passages.

An embedding model would have been the usual choice. I measured one first. It needed about 367 MB by itself, the rest of the app needed about 321 MB, and the free host starts to throttle near 690. So I used TF-IDF, which matches words and needs almost nothing.

## What I tried

Plain TF-IDF with cosine similarity, straight from scikit-learn.

## What failed

The question says "startups" and "fail". The passages said "startup", "failure" and "failures". To TF-IDF those are unrelated strings. Nothing in the question matched anything in the documents.

## How I debugged it

I found it by using the app by hand, before I had written any evaluation. A score that low is odd. A score of exactly zero on every passage means no words in common, so I compared the words on both sides and the reason was visible at once.

## Solution

A small function that strips common endings, applied to the documents and the question alike. I also edited one document so that it uses "fail" as a verb somewhere in its text.

That brought up a second bug. If endings are stripped first and stop words removed afterwards, some stop words no longer look like themselves and stay in. They're now removed before anything is stripped.

Then I wrote the evaluation: 20 questions, 17 with a known right passage and 3 about things like the weather. The right passage is in the top three for 88% and in the top five for 94%. The off-topic questions all score 0.150 or less and the real ones 0.167 or more, so below 0.15 the advisor says it has nothing on that.

One question still fails. Its wording matches a neighbouring passage better than the one that answers it. An embedding model would probably get it right, and that's the price of fitting on a free host.

## What I learned

Ask the system the most obvious question first. Mine failed it, and no metric would have told me before I had written the metric.

It's also worth testing what the system does with questions it shouldn't answer. That's where the cutoff came from.
