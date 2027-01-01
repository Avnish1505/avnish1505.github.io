---
title: The fix that worked once
date: 2026-09-30
project: Cancer Fusion AI
summary: A quick change lifted my classifier from 0.653 to 0.704 on outside images. I repeated it 20 times, and the typical gain was 0.013.
sources:
  - label: Tried and rejected, in the README
    href: https://github.com/Avnish1505/cancer-fusion-ai/blob/28ab3a931b67a927352a47e9fc21cf0f9a39dc0d/README.md#L252
  - label: The full write-up
    href: https://avnish1505.github.io/Cancer-Fusion-AI-blog/
---

## Problem

My skin-lesion classifier scored a balanced accuracy of 0.722 on its own test set and 0.653 on the official ISIC 2018 images. I wanted those seven points back without training a new model.

## Context

The classifier sorts images into seven diagnoses, and most of the images are harmless moles. Balanced accuracy averages the recall of each class, so it rewards a model that doesn't neglect the rare ones.

## What I tried

The cheapest fix leaves the model alone and changes how its scores become decisions. I fitted one small offset per class on the validation set, with a rule that melanoma recall could not go down.

It worked. On the outside images, balanced accuracy went from 0.653 to 0.704.

## What failed

It worked once. I fitted the same offsets again on 20 random resamples of the validation set. The typical gain was 0.013. The worst run lost 0.012 and the best gained 0.056. My first try had landed near the top of that range.

The offsets also cost about five points of accuracy and seven points of melanoma precision.

## How I debugged it

The resampling gave the answer, and the reason is simple. Offsets decide which mistakes a model makes. They can't change how well it ranks a melanoma above a mole. AUC measures that ranking, and moving a threshold can't move it. If the ranking is the limit, no decision rule will fix it.

## Solution

I didn't ship the offsets. I rebuilt the model instead: a stronger backbone at a higher resolution, colours corrected for the camera and lighting, and class weights that don't overreact to rare classes. Version 2 scores 0.782 on the same outside images. The paired interval on the gain runs from 0.088 to 0.171.

It has been trained once to completion, so I still can't say how much of that would move with a different random seed.

## What I learned

One good run is an anecdote. Refitting 20 times took no new training, and it saved me from publishing luck.

If a fix only changes the threshold, check whether the threshold was the problem.
