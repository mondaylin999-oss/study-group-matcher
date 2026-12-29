# Study Group Matcher

**Ideathon by Skill Learners**  
Presentation brief for a local prototype  
Prepared for Monday Lin Paing Kee · 29 December 2026

This document is a local presentation brief. It is not a submission. Do not upload it to Unstop or the Skill Learners portal from this package.

## 1. Title and one-line idea

Study Group Matcher helps a student find classmates who share a subject, overlapping free time, and a compatible study style, then confirm a small group.

## 2. Problem

Students often revise alone because finding the right people takes too many chat messages. A useful group needs more than a shared course name. Members also need a common time slot, a place they can reach, and a study style that will not clash. Without a simple matcher, groups form late, stay uneven, or never meet.

## 3. Who it is for

- College students preparing for the same paper
- Class representatives who want a fair first grouping
- Campus clubs that run weekend problem-set sessions

The prototype uses fictional students at Demo City College. It stores no real campus accounts.

## 4. Proposed solution

The student picks a subject. The app scores every classmate on four local signals:

1. Shared subject
2. Overlapping free slots
3. Same or compatible study style
4. Same campus zone

It then proposes groups of three or four, explains the overlap, and lets a student join a confirmed group. Matching runs on seeded data in the project folder. No paid API key is required.

## 5. How the prototype works

1. Open the local page and review the seeded student list.
2. Choose a subject, for example Data Structures.
3. Run the matcher. Suggested groups show members, shared slots, and a short reason.
4. Confirm a group, or join an open group as a seeded student.
5. Reset the demo data if a reviewer wants a clean start.

## 6. Matching rules

- A candidate must list the chosen subject.
- At least one shared time slot is required.
- Style score: same style scores highest; discussion and problem-sets can still pair; quiet study is kept with quiet or problem-set partners when possible.
- Zone score: same campus zone scores higher.
- Groups are filled from the highest pair scores, with a target size of three and a maximum of four.
- A student already in a confirmed group for that subject is left out of new suggestions.

These rules are deterministic. A reviewer can repeat the same run and see the same groups.

## 7. Technology

- Node.js and Express for the local server
- Plain HTML, CSS, and JavaScript for the page
- JSON seed file in `data/seed.json`
- Runtime progress in `data/runtime.json` after first start

There is no build step and no external model.

## 8. Demo data

Ten fictional students cover three subjects: Data Structures, Organic Chemistry, and Statistics. Each record has year, subjects, free slots, study style, and campus zone.

## 9. Limitations

- The matcher does not read a live timetable or campus login.
- It does not send messages or calendar invites.
- Group quality depends on the seeded slots and styles.
- This package is a local prototype for review, not an Ideathon submission.

## 10. Local run

```bash
cd 20-ideathon-study-group-matcher
npm install
npm start
```

Open http://127.0.0.1:3020

The presentation source is `presentation-brief.md`. The PDF copy is `presentation-brief.pdf`.
