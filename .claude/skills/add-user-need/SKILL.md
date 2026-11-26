---
name: add-user-need
description: Add or change a user need in docs/user-needs.md with a new N-xx ID. Use before building a feature that no existing need covers.
---

# Add a user need

1. Read `docs/user-needs.md`. Make sure no existing need already covers it; if one nearly does,
   propose rewording that need instead.
2. Take the next free ID (never reuse a removed ID).
3. Write it as: *As a … I need to … so that …*. Describe the user's need, not the feature.
4. Fill in "Implemented in" only once code exists.
5. Add a row to the evidence table. If there is no interview evidence yet, write
   "hypothesis: not yet validated".
6. Tell the user which tests and eval cases the new need will require.
