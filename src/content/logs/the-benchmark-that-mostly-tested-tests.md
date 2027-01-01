---
title: My benchmark was mostly about tests
date: 2026-12-31
project: OmitBench
summary: OmitBench said an LLM judge beats my detector at spotting missing code. Split by kind of code, the lead turned out to come from test functions.
sources:
  - label: The correction at the top of the README
    href: https://github.com/Avnish1505/Omitbench/blob/6f13b4e6a8b5a17f250447bcf1b0edc44e3821be/README.md#headline-result
  - label: The script that makes the split
    href: https://github.com/Avnish1505/Omitbench/blob/6f13b4e6a8b5a17f250447bcf1b0edc44e3821be/verifier_pilot/split_headline.py
---

## Problem

Since August, OmitBench's headline had been that a mid-tier LLM judge beats my detector at noticing missing code. The interval on the difference excluded zero, so I reported the loss and moved on. I had never asked what kind of code was missing.

## Context

OmitBench takes real merged commits from eight Python libraries, breaks one new function in each, and asks every detector whether it notices. Every function or class that a commit adds counts as one requirement. There are 310 commits. The judge scored a Matthews correlation of 0.701 and my detector 0.499.

## What I tried

I sorted the 310 broken functions by where they live: in the library itself, or in its tests.

## What failed

The claim behind the headline. 254 of the 310 were test functions. One real change often comes with several new tests, and I had counted a new test exactly like a new piece of the library. So the benchmark mostly asked whether a detector notices a missing test.

## How I debugged it

I left the detectors alone and scored the saved answers again in two groups, with the same paired bootstrap as the original.

On library code, 463 requirements of which 121 were missing, my detector scores 0.529 and the judge 0.474. The interval on the difference runs from −0.098 to +0.208, so neither one clearly wins. On test code it's 0.493 against 0.756. All of the judge's lead is there.

## Solution

The correction went above the original numbers in the README, and the original numbers stay as they were. I made this split after seeing the results, so it's labelled exploratory. It explains the headline and can't replace it. That would take a new benchmark with enough library code, decided in advance.

## What I learned

The clue was in my own README. In August, while testing something else, I had written that about 80% of the requirements were names from test files. I treated it as a footnote to that experiment and never held it against the headline.

Now I'd look at what a benchmark is made of before looking at who wins it.
