---
name: rfc-lifecycle
description: Use when drafting, routing, reviewing or deciding a repository RFC (request for comments), or linking implementation to a design decision.
version: 0.1.0
---

# RFC lifecycle

## When to use

Use for a specific proposal or implementation whose design status matters. For a queue of open PRs or issues, use ordinary read-only triage instead. A request for a local draft does not authorize a public PR.

## What this does

Separate three questions: **What is proposed? Who may decide? What evidence says it happened?** The answers belong to the target repository. This skill supplies a procedure, not policy enforcement, credentials, or a new approval role.

## Procedure

1. **Map local policy.** Read the target repository’s contributor guide, applicable instructions and RFC skill, RFC index/template, PR template and required checks. Identify the decision owner, supported states, review route and publication rules from those sources. Use the local paths and vocabulary. If sources conflict or no decision owner is defined, flag exactly what is unknown; a local draft can still proceed.
2. **Decide whether an RFC belongs here.** Check for an existing proposal covering the change. Prefer amending or explicitly superseding it over a duplicate. If the repo does not require a design record for this work, do not impose one. Link to an issue only if local procedure calls for one or the owner opts in; do not manufacture issues or dependencies just for a green check.
3. **Prepare the proposal.** Use the local template. Describe the concrete problem and non-goals, observable contract, alternatives and costs, how to test success or failure, and open decisions with an owner. Distinguish existing behavior from a proposal. Record compatibility and rollback when relevant. For an external adapter, distinguish what the native contract guarantees from what a particular provider can actually verify.
4. **Stage publication deliberately.** Verify the destination, intended audience, affected files and any linked records; use only content authorized for that audience. Run the repo’s public-release checks when applicable. A private source link is not a public citation. Confirm the requested scope before opening a public issue or PR, requesting review, or making any other external change. Existing authorization need not be requested again for the same effect.
5. **Obtain independent review of the exact head.** Record the commit and review evidence. Use the repository’s designated process. If independent review is required but not provided by automation, use a fresh reviewer without the author’s discussion: supply the diff, repo rules and design requirements, not a suggested verdict. Automated tests are not independent review; a supplemental reviewer is not a substitute for a required maintainer approval. Recheck the head before advancing; a new head requires renewed independent review.
6. **Record the decision separately.** Report the head, check outcomes (including skipped, absent or pending checks), review verdict and authorized decider’s disposition. “In main” means the document merged, not that its proposal was accepted unless the local process explicitly says so. “Accepted” does not authorize merge, installation, rollout or access grants. Carry out only effects separately in scope.
7. **Trace implementation and feedback.** Where the repo opts in, link implementation work to the accepted decision and its acceptance checks; record verification and deployment separately. If a local adaptation suggests a change to the shared procedure, propose it through a reviewed organization RFC rather than silently making the exception a rule for other repos.

For handoff, leave one compact record: **proposal and revision | checks run | independent review | decision and source | permitted next action or blocker**. Use “unknown” when no source supports a claim.
