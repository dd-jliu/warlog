# Swift base Targeted Strike: fitted schedule and recipient limits

Swift's base Targeted Strike family (501500–501505) is distinct from the
exclusive-weapon replacement Targeted Strike II (501540–501545).
The base skill card describes one primary by lowest remaining HP
percentage and a small area of effect. This is not a denominator,
tie, fallback or splash identification for the observed game.

At baseline `2da1c72`, the simulator compiles only exact five-star
base carry 501505. Under the pinned model it has one recipient draw,
positive weight only on opponent slot 4, zero Gorilla weight, and no
separate selection rule. In a synthetic static lineup, both V4 and V4.1
dispatch at 1,350, 2,700 and 4,050 ms. With slot 4 alive the traces
only hit it. With slot 4 depleted on input, the same dispatches still
occur but hit nobody, even with other heroes and a Gorilla available.
These are model regression controls, not proof of game fallback,
target preference or splash reach.

Four previously exposed ordinary v8 PvP reports (suffixes 64544,
06626, 10520 and 94835) contain five regular Swift actors; all carry
501545 in the first skill slot, not the base family. This cohort
therefore cannot resolve base behavior. A useful base witness must
link the exact original carry and P1 primary target with pre-dispatch
HP and eligible recipients; separate any splash P2 hits and don't
backport exclusive-target evidence. A genuine depleted-slot control
needs a battle with no surviving preferred candidate, not an
assumption from the current fitted targeting weights.
