---
name: product-research
description: Answer «can my app do X» for a list of user questions or jobs from what a CheckMyApp check actually saw on the app's screens — with the page and its exact words as evidence, the listing claims no screen backs, and where a competitor promises more in its own words. Use for a product gap review, a store-listing review, or when someone asks whether their deployed app really does what its listing says. Needs a walked check of the app (get_review); never judged from code.
---

# Product research from a walked check

A person asks what their app lets a user do: «can a customer pause their
subscription?», «can an admin export the member list?». The honest answer comes
from the screens a check opened, quoted word for word — not from the code, not
from the marketing page, and not from what a page would probably contain.

CheckMyApp gives you the evidence. You make the judgement, by the rules below.

## What you need

- The questions or jobs, one per line, in the person's words.
- Optional: the app's store listing or help-center pages, and competitors'
  listing pages. Fetch them yourself and keep their words exactly as written.
- A finished check of the app. Find its latest with `latest_results`, or start
  one: `start_check{app_id}`, then `wait_for_review{run_id}` until it finishes.

## The evidence in get_review

Call `get_review{run_id}`. These are the only fields an answer stands on:

- `pages[].path`, `pages[].title` — each page the check's walk stood on.
- `pages[].controls[].label`, `pages[].controls[].kind`,
  `pages[].controls[].state`, `pages[].controls[].help`,
  `pages[].controls[].disabled` — every setting and control seen on that page:
  its name as a person reads it, what it is (switch, checkbox, select, field,
  button, tab, disclosure), its state (on, off, mixed, the option chosen,
  selected, expanded or collapsed — a field is only filled or empty), the help
  text beside it, and whether it could be used.
- `journeys[].title`, `journeys[].steps[].label`,
  `journeys[].steps[].attempted`, `journeys[].steps[].observed`,
  `journeys[].steps[].status`, `journeys[].steps[].screenshot_url` — what each
  walk set out to do, what it did and what it saw, step by step, with the
  picture of the step.
- `journeys[].carried`, `journeys[].walked_at` — a journey carried from an
  earlier check was walked on that day, not this one.
- `findings[].title`, `findings[].where`, `findings[].what_happened` — what
  went wrong. Something that exists and is broken is a «partly», never a «yes».
- `coverage.pages_not_opened` — the app's pages this check did not open,
  including its own menu pages no journey walked («Reports (/reports)»).
- `coverage.unverified` — steps the check did not establish.

## The answer, per question

1. **Yes** — a walked page has the control, or a step's `observed` shows it
   done. Quote the page `path`, the control's `label` and `state` (or the
   step's `observed`) exactly, and give the `screenshot_url` when there is one.
2. **Partly** — some of it is on the walked screens and some is not, or it is
   there but disabled, broken or limited. Quote what is there and name what is
   missing.
3. **No** — only when a walked screen says so: its words («Not available on
   your plan»), a control's `help` that says it, or a step's `observed` that
   shows the attempt refused. Quote those words, and name the pages this check
   did not open.
4. **Not seen — walk it** — everything else that is not a yes or a partly:
   - the page where it would live is in `coverage.pages_not_opened`, or no
     journey reached that part of the app;
   - the page was walked but its listed controls do not include it. A missing
     control is never a «no»: a page lists what it showed when the check first
     stood on it, at most 60 controls, and a tab, disclosure or dialog the walk
     did not open hides more;
   - the answer hinges on something the list does not hold (a select's other
     options, a value behind a sign-in the check did not have).

   A page not opened is never a «no». Say which page, and offer one narrow
   check: `start_check{app_id, focus, expects}` with the page and what to read
   on it.

A skipped step or a `coverage.unverified` one is not evidence either way.

## The listing and the competitors

- **Listing claims no screen backs** — each claim, quoted exactly, with the
  answer it gets by the rules above. A claim about a page not opened is «not
  seen — walk it», not a false claim.
- **What the screens do that the listing never says** — controls and steps the
  walked pages show that no line of the listing mentions, quoted from
  `pages[].controls[].label` or `journeys[].steps[].observed`.
- **Where a competitor promises more** — the competitor's sentence in its own
  words, with its page address, beside what this app's walked screens show.
  Never paraphrase a competitor.

## What never goes into an answer

- Anything read from the code, the repository or a guess about what a page
  probably contains.
- A «no» for a page the check did not open: that «no» is never earned.
- A field's value: the evidence says filled or empty, and that is all.
- A fix. Say what the screens show and what the listing claims; what to change
  is the person's decision.

## Worked shape

Question: «Can a team member set different working hours for each weekday?»

- The check walked `/settings/availability`. Its `pages` entry lists a select
  «Schedule» with state «Same hours every day» and a switch «Accept bookings on
  weekends» with state «off». The select's other options are not in the list,
  so per-weekday hours cannot be confirmed from it.
- Answer: **Not seen — walk it.** «Schedule» exists on /settings/availability
  (state «Same hours every day»); whether it offers hours per weekday needs its
  options read. `start_check{app_id, focus: "Open the availability settings and
  read every option the Schedule select offers", expects: ["The Schedule
  options are listed."]}`.
- Listing: «Set your own hours for every day of the week» — not seen — walk it,
  for the same reason.
- Competitor (example.com/listing): «Different hours for every weekday, with
  breaks» — quoted as written, beside the answer above.

The research is only as good as the screens the check saw. Say what it saw,
quote it, and name what it did not.
