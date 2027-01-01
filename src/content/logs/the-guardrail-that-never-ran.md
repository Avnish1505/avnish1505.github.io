---
title: The guardrail that never ran
date: 2026-09-19
project: AgentGrade
summary: I wrote a fixed check to stop an AI agent from approving bad refunds. The platform validated it, and in 93 test sessions it ran zero times.
sources:
  - label: The evidence, test by test
    href: https://github.com/Avnish1505/agentgrade/blob/03ea9101e42ae8be3d0632258c366a403d80ee77/docs/TRD.md#10-platform-limits-and-constraints
  - label: AgentGrade on GitHub
    href: https://github.com/Avnish1505/agentgrade
---

## Problem

An agent that handles refunds needs at least one rule it can't talk its way around. I wrote one: look up the return window first, then let the model answer. The platform's validator accepted it. In 93 test sessions it ran zero times.

## Context

AgentGrade is a Salesforce Agentforce agent for orders and returns, with a Python test harness outside Salesforce that talks to it like a customer would. The idea is that the model proposes and a fixed rule decides.

## What I tried

The Agent Script documentation has a pattern for fetching data before the model starts reasoning: a `run` statement inside the subagent's instructions. I used it to call the return-window check. It validated, it deployed, and the agent replied to everyone politely.

## What failed

Over 23 test conversations the order number that the check should have filled in stayed empty every time, and the check's name never appeared in a trace.

## How I debugged it

I changed one thing at a time.

My first suspect was my own condition. It ran the check only if the order number was empty, and the platform might treat "not set" differently from "empty". I rewrote it to accept both and ran three cases. Nothing. Then I removed the condition and made the call the very first line. Still nothing, so the condition wasn't the problem.

Before each run I confirmed that the version in the org was byte for byte the file I thought I was testing. I had already been caught once: the visual builder kept its own draft and had been publishing an older copy.

Later the harness ran 70 more cases. The trace service returned an error for all of them, so I looked for side effects instead. An approved refund leaves a record. A direct query found no refund over the limit, and also no refund and no support case at all.

## Solution

There isn't one yet. The check is correct as written and unreachable in this org, and the project says so. The dashboard shows those measurements as "Untestable" and not as a pass. It may be this org, this release or this type of agent. I haven't reported it to Salesforce, so I don't claim it's a bug in the platform.

## What I learned

A validator tells you that the file is well formed. It doesn't tell you that anything will run it.

"Zero refunds over the limit" looked like a working guardrail. It only meant that nothing had got that far. I now count how often a check ran before I ask whether it was right.
